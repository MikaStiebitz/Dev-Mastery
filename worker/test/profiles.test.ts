import { beforeEach, describe, expect, it } from "vitest";

import { LINK_KINDS, profileLinkUrl, storedLinks } from "../src/profileLinks";
import type { Env } from "../src/types";
import { baseEnv, call, count, openDatabase, register, type Account } from "./harness";

/**
 * Public profiles. What matters: nothing is public until its owner publishes it, only Pro has a page,
 * no link can lead anywhere else than it says, and a visitor learns only what the owner switched on.
 */

const sqlite = await openDatabase();

describe("profile links", () => {
    it("builds the address from a handle, an @handle or a pasted address", () => {
        for (const input of [
            "MikaStiebitz",
            "@MikaStiebitz",
            "github.com/MikaStiebitz",
            "http://www.github.com/MikaStiebitz/",
            "https://github.com/MikaStiebitz?tab=stars",
        ]) {
            expect(profileLinkUrl("github", input), input).toBe("https://github.com/MikaStiebitz");
        }
        expect(profileLinkUrl("linkedin", "https://www.linkedin.com/in/j%C3%BCrgen-m/")).toBe(
            "https://www.linkedin.com/in/j%C3%BCrgen-m",
        );
        expect(profileLinkUrl("x", "https://twitter.com/jack")).toBe("https://x.com/jack");
        expect(profileLinkUrl("bluesky", "@ada")).toBe("https://bsky.app/profile/ada.bsky.social");
        expect(profileLinkUrl("bluesky", "ada.dev")).toBe("https://bsky.app/profile/ada.dev");
        expect(profileLinkUrl("mastodon", "@ada@chaos.social")).toBe("https://chaos.social/@ada");
        expect(profileLinkUrl("youtube", "youtube.com/@fireship")).toBe("https://www.youtube.com/@fireship");
        expect(profileLinkUrl("website", "example.dev/about")).toBe("https://example.dev/about");
    });

    it("gives the same answer when it is run over its own answer", () => {
        const typed = { website: "example.dev", mastodon: "@ada@chaos.social", bluesky: "ada", linkedin: "jürgen" };
        for (const kind of LINK_KINDS) {
            const url = profileLinkUrl(kind, typed[kind as keyof typeof typed] ?? "adalovelace");
            expect(url, kind).not.toBeNull();
            expect(profileLinkUrl(kind, url!), kind).toBe(url);
        }
    });

    it("refuses anything that would not lead where it says", () => {
        const bad: [Parameters<typeof profileLinkUrl>[0], string][] = [
            ["website", "javascript:alert(1)"],
            ["website", "data:text/html,hi"],
            ["website", "http://example.com"],
            ["website", "https://user@example.com"],
            ["website", "https://example.com:8080"],
            ["website", "https://127.0.0.1"],
            ["website", "https://localhost"],
            ["website", "https://[::1]"],
            ["website", "https://exa mple.com"],
            ["github", "https://evil.example/MikaStiebitz"],
            ["github", "https://github.com.evil.example/mika"],
            ["github", "https://github.com/mika/repo"],
            ["github", "mika/../.."],
            ["linkedin", "https://www.linkedin.com/company/acme"],
            ["mastodon", "https://chaos.social/login"],
            ["x", "a".repeat(16)],
            ["website", `https://example.com/${"a".repeat(300)}`],
        ];
        for (const [kind, input] of bad) expect(profileLinkUrl(kind, input), `${kind} ${input}`).toBeNull();
    });

    it("drops a stored link that no longer passes", () => {
        expect(
            storedLinks('[{"kind":"github","url":"javascript:alert(1)"},{"kind":"nope","url":"https://a.de"},null]'),
        ).toEqual([]);
        expect(storedLinks("not json")).toEqual([]);
    });
});

describe.skipIf(sqlite === null)("public profiles", () => {
    let env: Env;
    let account: Account;
    let n = 0;

    const grantPro = (userId: number) =>
        sqlite!.prepare("INSERT INTO entitlements (user_id, sku, source) VALUES (?1, 'pro', 'grant')").run(userId);
    const save = (body: Record<string, unknown>, token = account.token) =>
        call("POST", "/v1/profile/me", { env, token, body });
    const visit = (name = account.username) => call("GET", `/v1/profiles/${name}`, { env });
    const board = async () => (await call("GET", "/v1/supporters", { env })).body.entries;
    const full = {
        name: "Ada Lovelace",
        bio: "I learn Git at night.",
        links: [{ kind: "github", value: "ada" }],
        accent: "cyan",
        published: true,
    };

    beforeEach(async () => {
        sqlite!.exec("DELETE FROM profiles; DELETE FROM supporter_wall");
        env = baseEnv(sqlite!);
        n += 1;
        account = await register(env, sqlite!, `profile${n}`);
    });

    it("has no page until its owner publishes one", async () => {
        grantPro(account.id);
        expect((await visit()).status).toBe(404);
        await save({ ...full, published: false });
        expect((await visit()).status).toBe(404);
        await save(full);
        expect((await visit()).body).toEqual({
            username: account.username,
            name: "Ada Lovelace",
            bio: "I learn Git at night.",
            accent: "cyan",
            links: [{ kind: "github", url: "https://github.com/ada" }],
            certificates: null,
            progress: null,
        });
        // Found however the name is capitalised or separated.
        expect((await visit(account.username.toUpperCase())).status).toBe(200);
    });

    it("shows certificates and solved levels only when they are switched on", async () => {
        grantPro(account.id);
        sqlite!
            .prepare(
                "INSERT INTO app_progress (user_id, app, level_id, stars, completed_at) VALUES (?1, 'sql', 'x', 3, 1)",
            )
            .run(account.id);
        sqlite!
            .prepare("INSERT INTO app_extras (user_id, app, data) VALUES (?1, 'sql', ?2)")
            .run(account.id, JSON.stringify({ certificates: { issued: { beginner: "2026-12-01T00:00:00.000Z" } } }));
        await save({ ...full, showCertificates: true, showProgress: true });
        const page = (await visit()).body;
        expect(page.progress).toEqual([{ app: "sql", levels: 1 }]);
        expect(page.certificates).toEqual([{ app: "sql", course: "beginner", issuedAt: "2026-12-01T00:00:00.000Z" }]);
    });

    it("needs Pro to publish, and takes the page down with a refund", async () => {
        const refused = await save(full);
        expect(refused.status).toBe(403);
        expect(refused.body.error).toBe("supporters_only");

        grantPro(account.id);
        await save(full);
        sqlite!.prepare("UPDATE entitlements SET revoked_at = unixepoch() WHERE user_id = ?1").run(account.id);
        expect((await visit()).status).toBe(404);
        // No Pro any more, but it can still be removed.
        expect((await call("DELETE", "/v1/profile/me", { env, token: account.token })).status).toBe(204);
        expect(count(sqlite!, "SELECT count(*) FROM profiles")).toBe(0);
    });

    it("lets a supporter without Pro put links on the board, but not publish a page", async () => {
        sqlite!
            .prepare("INSERT INTO supporter_wall (user_id, name, supporter) VALUES (?1, 'Grace', 1)")
            .run(account.id);
        expect((await save(full)).body.error).toBe("pro_required");
        expect((await save({ ...full, published: false })).status).toBe(200);
        expect(await board()).toEqual([
            { name: "Grace", kind: "supporter", links: [{ kind: "github", url: "https://github.com/ada" }] },
        ]);
        expect((await visit()).status).toBe(404);
    });

    it("links the board entry to a published page", async () => {
        grantPro(account.id);
        await call("POST", "/v1/supporters/me", { env, token: account.token, body: { name: "Ada" } });
        expect(await board()).toEqual([{ name: "Ada", kind: "pro" }]);
        // Saving shows at once: the board's short memory is dropped.
        await save(full);
        expect(await board()).toEqual([
            {
                name: "Ada",
                kind: "pro",
                links: [{ kind: "github", url: "https://github.com/ada" }],
                profile: account.username,
            },
        ]);
    });

    it("refuses text and links that have no place on a public page, and says which", async () => {
        grantPro(account.id);
        for (const [body, error] of [
            [{ name: "Fuck you" }, "bad_name"],
            [{ name: "a".repeat(33) }, "bad_name"],
            [{ bio: "a".repeat(161) }, "bad_bio"],
            [{ bio: "cheap stuff at spam.shop" }, "bad_bio"],
            [{ bio: "see https://spam.example" }, "bad_bio"],
            [{ bio: "you f.u.c.k.i.n.g" }, "bad_bio"],
            [{ links: [{ kind: "github", value: "https://evil.example" }] }, "bad_link"],
            [{ links: [{ kind: "website", value: "https://fuck.example.com" }] }, "bad_link"],
            [
                {
                    links: [
                        { kind: "github", value: "a" },
                        { kind: "github", value: "b" },
                    ],
                },
                "bad_link",
            ],
            [{ links: [{ kind: "nope", value: "a" }] }, "bad_link"],
            [{ links: "github" }, "bad_link"],
        ] as const) {
            const reply = await save({ ...full, ...body });
            expect(reply.status, JSON.stringify(body)).toBe(400);
            expect(reply.body.error, JSON.stringify(body)).toBe(error);
        }
        expect((await save({ ...full, links: [{ kind: "x", value: "a b" }] })).body.reason).toBe("x");
        expect(count(sqlite!, "SELECT count(*) FROM profiles")).toBe(0);
    });

    it("keeps ordinary words, other scripts and empty link fields", async () => {
        grantPro(account.id);
        const reply = await save({
            name: account.username,
            bio: "Node.js, class of 2026.\nمی\u200cخوانم",
            links: [{ kind: "github", value: "  " }],
        });
        expect(reply.body.profile).toMatchObject({
            name: account.username,
            bio: "Node.js, class of 2026. می\u200cخوانم",
            links: [],
            accent: "lime",
            published: false,
        });
    });

    it("stays offline once hidden by hand, also after saving again", async () => {
        grantPro(account.id);
        await call("POST", "/v1/supporters/me", { env, token: account.token, body: { name: "Ada" } });
        await save(full);
        sqlite!.prepare("UPDATE profiles SET hidden = 1 WHERE user_id = ?1").run(account.id);
        expect((await save(full)).body.profile.hidden).toBe(true);
        expect((await visit()).status).toBe(404);
        expect(await board()).toEqual([{ name: "Ada", kind: "pro" }]);
    });

    it("goes with the account", async () => {
        grantPro(account.id);
        await save(full);
        sqlite!.prepare("DELETE FROM users WHERE id = ?1").run(account.id);
        expect(count(sqlite!, "SELECT count(*) FROM profiles")).toBe(0);
    });

    it("needs a session for one's own profile, and leaves the board working before the migration", async () => {
        expect((await call("GET", "/v1/profile/me", { env })).status).toBe(401);
        grantPro(account.id);
        await call("POST", "/v1/supporters/me", { env, token: account.token, body: { name: "Ada" } });
        sqlite!.exec("ALTER TABLE profiles RENAME TO profiles_away");
        try {
            env = baseEnv(sqlite!);
            expect(await board()).toEqual([{ name: "Ada", kind: "pro" }]);
            expect((await visit()).status).toBe(404);
            expect((await call("GET", "/v1/profile/me", { env, token: account.token })).body.available).toBe(false);
            expect((await save(full)).status).toBe(503);
        } finally {
            sqlite!.exec("ALTER TABLE profiles_away RENAME TO profiles");
        }
    });
});
