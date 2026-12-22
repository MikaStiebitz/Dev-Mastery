import { beforeEach, describe, expect, it } from "vitest";

import type { Env } from "../src/types";
import { baseEnv, call, count, openDatabase, register, type Account } from "./harness";

/**
 * The public certificate page, a Pro perk. What matters: only certificates the account reported as
 * earned can be published, only with Pro, a visitor learns nothing but what the owner released, the
 * page is gone once deleted or refunded, and nothing breaks before migration 0013 is applied.
 */

const sqlite = await openDatabase();

describe.skipIf(sqlite === null)("certificate share pages", () => {
    let env: Env;
    let account: Account;
    let n = 0;

    const grantPro = (userId: number) =>
        sqlite!.prepare("INSERT INTO entitlements (user_id, sku, source) VALUES (?1, 'pro', 'grant')").run(userId);
    const earn = (token: string, course = "beginner") =>
        call("POST", "/v1/extras/git", {
            env,
            token,
            body: { certificates: { kept: [course], issued: { [course]: "2026-11-05T10:00:00.000Z" } } },
        });
    const list = (token: string) => call("GET", "/v1/certificates", { env, token });
    const share = (token: string, body: Record<string, unknown>) =>
        call("POST", "/v1/certificates/share", { env, token, body });
    const unshare = (token: string, body: Record<string, unknown>) =>
        call("DELETE", "/v1/certificates/share", { env, token, body });
    const view = (id: string) => call("GET", `/v1/certificates/public/${id}`, { env });
    const beginner = { app: "git", course: "beginner" };

    beforeEach(async () => {
        env = baseEnv(sqlite!);
        n += 1;
        account = await register(env, sqlite!, `cert${n}`);
    });

    it("lists the certificates the account has earned, and whether it has Pro", async () => {
        await earn(account.token);
        const reply = await list(account.token);
        expect(reply.status).toBe(200);
        expect(reply.body).toEqual({
            pro: false,
            certificates: [{ ...beginner, issuedAt: "2026-11-05T10:00:00.000Z", share: null }],
        });
    });

    it("publishes only with Pro", async () => {
        await earn(account.token);
        const reply = await share(account.token, beginner);
        expect(reply.status).toBe(403);
        expect(reply.body.error).toBe("pro_required");
    });

    it("publishes only an earned certificate", async () => {
        grantPro(account.id);
        const reply = await share(account.token, beginner);
        expect(reply.status).toBe(404);
        expect(reply.body.error).toBe("not_earned");
    });

    it("shows a visitor the course, the date and the released name, nothing else", async () => {
        grantPro(account.id);
        await earn(account.token);
        const created = await share(account.token, { ...beginner, name: "  Ada   Lovelace " });
        expect(created.status).toBe(200);
        expect(created.body.id).toMatch(/^[A-Za-z0-9_-]{20,}$/);

        const page = await view(created.body.id);
        expect(page.status).toBe(200);
        expect(page.body).toEqual({ ...beginner, name: "Ada Lovelace", issuedAt: "2026-11-05T10:00:00.000Z" });
        expect((await list(account.token)).body.certificates[0].share).toEqual({
            id: created.body.id,
            name: "Ada Lovelace",
        });
    });

    it("leaves the name off unless one is given", async () => {
        grantPro(account.id);
        await earn(account.token);
        const { body } = await share(account.token, beginner);
        expect((await view(body.id)).body.name).toBeNull();
    });

    it("keeps the link when the name changes", async () => {
        grantPro(account.id);
        await earn(account.token);
        const first = await share(account.token, { ...beginner, name: "Ada" });
        const second = await share(account.token, { ...beginner, name: "" });
        expect(second.body.id).toBe(first.body.id);
        expect((await view(first.body.id)).body.name).toBeNull();
    });

    it("refuses names that have no place on a public page", async () => {
        grantPro(account.id);
        await earn(account.token);
        for (const name of ["x", "a".repeat(61), "http://spam.example", "Fuck you", "Аda Lovelace", 7]) {
            const reply = await share(account.token, { ...beginner, name });
            expect(reply.status, String(name)).toBe(400);
            expect(reply.body.error).toBe("bad_name");
        }
        for (const name of ["Zoë O'Brien-Müller", "J. R. Dickson", "علی رضایی"]) {
            expect((await share(account.token, { ...beginner, name })).status, name).toBe(200);
        }
    });

    it("is gone once deleted", async () => {
        grantPro(account.id);
        await earn(account.token);
        const { body } = await share(account.token, beginner);
        expect((await unshare(account.token, beginner)).status).toBe(204);
        expect((await view(body.id)).status).toBe(404);
    });

    it("is hidden after a refund, and can still be deleted", async () => {
        grantPro(account.id);
        await earn(account.token);
        const { body } = await share(account.token, beginner);
        sqlite!.prepare("DELETE FROM entitlements WHERE user_id = ?1").run(account.id);
        expect((await view(body.id)).status).toBe(404);
        expect((await unshare(account.token, beginner)).status).toBe(204);
        expect(count(sqlite!, "SELECT COUNT(*) FROM certificate_shares WHERE user_id = ?1", account.id)).toBe(0);
    });

    it("goes with the account", async () => {
        grantPro(account.id);
        await earn(account.token);
        await share(account.token, beginner);
        sqlite!.prepare("DELETE FROM users WHERE id = ?1").run(account.id);
        expect(count(sqlite!, "SELECT COUNT(*) FROM certificate_shares WHERE user_id = ?1", account.id)).toBe(0);
    });

    it("needs a session for everything but the public page", async () => {
        expect((await call("GET", "/v1/certificates", { env })).status).toBe(401);
        expect((await call("POST", "/v1/certificates/share", { env, body: beginner })).status).toBe(401);
        expect((await view("nothing-here-nothing-here")).status).toBe(404);
    });

    it("only publishes nothing before migration 0013", async () => {
        grantPro(account.id);
        await earn(account.token);
        sqlite!.exec("ALTER TABLE certificate_shares RENAME TO certificate_shares_later");
        try {
            expect((await list(account.token)).body.certificates[0].share).toBeNull();
            expect((await share(account.token, beginner)).status).toBe(503);
            expect((await view("nothing-here-nothing-here")).status).toBe(404);
        } finally {
            sqlite!.exec("ALTER TABLE certificate_shares_later RENAME TO certificate_shares");
        }
    });
});
