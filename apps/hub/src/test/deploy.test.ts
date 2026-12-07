import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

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
        expect(workflow).toContain("stage-subpath.mjs apps/agentic-mastery agentic");
        expect(workflow).toContain("API_MASTERY_BASE_PATH: /api-mastery");
        expect(workflow).toContain("stage-subpath.mjs apps/api-mastery api-mastery");
        expect(workflow).toContain("TERMINAL_MASTERY_BASE_PATH: /terminal");
        expect(workflow).toContain("stage-subpath.mjs apps/terminal-mastery terminal --indexable");
        expect(workflow).toContain("RUST_MASTERY_BASE_PATH: /rust");
        expect(workflow).toContain("stage-subpath.mjs apps/rust-mastery rust --indexable");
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
        const files = [
            hubHeaders("sql"),
            hubHeaders("python", { indexable: true }),
            ...["hub", "sql-mastery", "terminal-mastery", "frontend-mastery", "python-mastery", "agentic-mastery"].map(app =>
                read(`apps/${app}/public/_headers`),
            ),
        ];
        for (const headers of files) {
            expect(headers).not.toMatch(/immutable|max-age=[1-9]/);
            expect(headers).toContain("max-age=0, must-revalidate");
        }
    });
});
