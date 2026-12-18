import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { LIVE_APPS } from "@mastery/app/registry";

import { GAMES } from "~/lib/games";

import { hubHeaders } from "../../scripts/stage-subpath.mjs";

const repo = resolve(__dirname, "../../../..");
const read = (path: string) => readFileSync(resolve(repo, path), "utf8");
/** wrangler.jsonc allows comments and trailing commas; strip both for JSON.parse. */
const jsonc = (text: string) =>
    JSON.parse(text.replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1")) as {
        name: string;
        routes: { pattern: string; zone_name?: string; custom_domain?: boolean }[];
        assets: { directory: string };
    };

describe("how the games are served under the hub", () => {
    it("every game's link on the hub matches the routes of its hub Worker", () => {
        for (const game of GAMES) {
            const config = jsonc(read(`apps/${game.id}-mastery/wrangler.hub.jsonc`));
            const prefix = game.path.replace(/\/$/, "");
            expect(config.name).toBe(`${game.id}-mastery-hub`);
            expect(config.assets.directory).toBe("./hub-dist");
            expect(config.routes.map(route => route.pattern).sort()).toEqual(
                [`devmastery.org${prefix}`, `devmastery.org${prefix}/*`].sort(),
            );
            for (const route of config.routes) expect(route.zone_name).toBe("devmastery.org");
        }
    });

    it("the hub owns the rest of the domain", () => {
        const config = jsonc(read("apps/hub/wrangler.jsonc"));
        expect(config.routes).toEqual([{ pattern: "devmastery.org", custom_domain: true }]);
    });

    it("the deploy workflow builds each game with the prefix the hub links to", () => {
        const workflow = read(".github/workflows/deploy-hub.yml");
        expect(workflow).toContain("GIT_MASTERY_BASE_PATH: /git");
        expect(workflow).toContain("SQL_MASTERY_BASE_PATH: /sql");
        expect(workflow).toContain("stage-subpath.mjs apps/git-mastery git");
        expect(workflow).toContain("stage-subpath.mjs apps/sql-mastery sql");
        expect(workflow).toContain("FRONTEND_MASTERY_BASE_PATH: /frontend");
        expect(workflow).toContain("stage-subpath.mjs apps/frontend-mastery frontend --indexable");
        expect(workflow).toContain("PYTHON_MASTERY_BASE_PATH: /python");
        expect(workflow).toContain("stage-subpath.mjs apps/python-mastery python --indexable");
        expect(workflow).toContain("AGENTIC_MASTERY_BASE_PATH: /agentic");
        expect(workflow).toContain("stage-subpath.mjs apps/agentic-mastery agentic --indexable");
        expect(workflow).toContain("API_MASTERY_BASE_PATH: /api-mastery");
        expect(workflow).toContain("stage-subpath.mjs apps/api-mastery api-mastery --indexable");
        expect(workflow).toContain("TERMINAL_MASTERY_BASE_PATH: /terminal");
        expect(workflow).toContain("stage-subpath.mjs apps/terminal-mastery terminal --indexable");
        expect(workflow).toContain("RUST_MASTERY_BASE_PATH: /rust");
        expect(workflow).toContain("stage-subpath.mjs apps/rust-mastery rust --indexable");
        expect(workflow).toContain("MATH_MASTERY_BASE_PATH: /math");
        expect(workflow).toContain("stage-subpath.mjs apps/math-mastery math --indexable");
        expect(workflow).toContain("ROBOTICS_MASTERY_BASE_PATH: /robotics");
        expect(workflow).toContain("stage-subpath.mjs apps/robotics-mastery robotics --indexable");
        expect(workflow).toContain("NETWORK_MASTERY_BASE_PATH: /network");
        expect(workflow).toContain("stage-subpath.mjs apps/network-mastery network --indexable");
    });

    // An app without a domain of its own is only reachable here, so its copy must be indexable; the
    // ones with a domain (Git, SQL) send people there. Agentic and API Mastery were once staged noindex
    // while listed in the sitemap: Search Console reported all their pages as excluded.
    it("stages an app indexable exactly when it has no domain of its own", () => {
        const workflow = read(".github/workflows/deploy-hub.yml");
        for (const app of LIVE_APPS) {
            const prefix = app.path.replace(/^\/|\/$/g, "");
            const line = workflow
                .split("\n")
                .find(text => new RegExp(`stage-subpath\\.mjs apps/\\S+ ${prefix}( |$)`).test(text));
            expect(line, `staging line for ${app.id}`).toBeDefined();
            expect(line!.includes("--indexable"), `${app.id} (domain ${app.domain})`).toBe(app.domain === null);
        }
    });

    it("staged headers carry the prefix and keep the copy out of search results", () => {
        const headers = hubHeaders("sql");
        expect(headers).toContain("/sql/_next/static/*");
        expect(headers).toContain("/sql/sw.js");
        expect(headers).toContain("X-Robots-Tag: noindex");
        expect(headers).not.toMatch(/^\/_next/m);
    });

    // Cloudflare puts _headers on the 404 page as well. A long max-age on /_next/static/* made a
    // chunk that 404ed mid-deploy stay broken in the browser for a year (devmastery.org, 2026-12-07).
    it("never lets a browser keep a missing chunk", () => {
        // Every app's own _headers (used on its own domain), found by scanning, so a new app is covered.
        const own = readdirSync(resolve(repo, "apps"))
            .filter(app => existsSync(resolve(repo, `apps/${app}/public/_headers`)))
            .map(app => [`apps/${app}/public/_headers`, read(`apps/${app}/public/_headers`)] as const);
        expect(own.map(([path]) => path)).toEqual(
            expect.arrayContaining(["apps/hub/public/_headers", "apps/api-mastery/public/_headers"]),
        );
        // The copy of every game staged under devmastery.org/<prefix>/ gets its _headers from hubHeaders.
        const staged = [
            "git",
            "sql",
            "python",
            "terminal",
            "frontend",
            "agentic",
            "rust",
            "math",
            "robotics",
            "network",
            "api-mastery",
        ].map(
            prefix =>
                [
                    `hubHeaders(${prefix})`,
                    hubHeaders(prefix, { indexable: ["rust", "math", "robotics", "network"].includes(prefix) }),
                ] as const,
        );
        for (const [name, headers] of [...own, ...staged]) {
            expect(headers, name).not.toMatch(/immutable|max-age=[1-9]/);
            expect(headers, name).toContain("max-age=0, must-revalidate");
        }
    });
});
