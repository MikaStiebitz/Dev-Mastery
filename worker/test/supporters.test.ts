import { beforeEach, describe, expect, it } from "vitest";

import { isSupporterCode } from "../src/supporterCode";
import type { Env } from "../src/types";
import { baseEnv, call, count, openDatabase, register, type Account } from "./harness";

/**
 * The supporter board. What matters: nobody is on it who did not enter themselves, only Pro members
 * and holders of a real supporter code can, a visitor gets a name and a kind and nothing else, and
 * it works (as an empty board) before migration 0016 is applied.
 */

const sqlite = await openDatabase();

const base64Url = (bytes: Uint8Array) =>
    btoa(String.fromCharCode(...bytes))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replace(/=+$/, "");

describe.skipIf(sqlite === null)("the supporter board", () => {
    let env: Env;
    let account: Account;
    let n = 0;

    const grantPro = (userId: number) =>
        sqlite!.prepare("INSERT INTO entitlements (user_id, sku, source) VALUES (?1, 'pro', 'grant')").run(userId);
    const board = async () => (await call("GET", "/v1/supporters", { env })).body.entries;
    const me = (token: string) => call("GET", "/v1/supporters/me", { env, token });
    const enter = (token: string, body: Record<string, unknown>) =>
        call("POST", "/v1/supporters/me", { env, token, body });
    const leave = (token: string) => call("DELETE", "/v1/supporters/me", { env, token });

    beforeEach(async () => {
        sqlite!.exec("DELETE FROM supporter_wall");
        env = baseEnv(sqlite!);
        n += 1;
        account = await register(env, sqlite!, `board${n}`);
    });

    it("does not list someone for having Pro", async () => {
        grantPro(account.id);
        expect(await board()).toEqual([]);
        expect((await me(account.token)).body).toEqual({ available: true, pro: true, name: null });
    });

    it("lists who entered, in the order they came, with a name and a kind only", async () => {
        grantPro(account.id);
        expect((await enter(account.token, { name: "  Ada   Lovelace " })).body).toEqual({
            name: "Ada Lovelace",
            kind: "pro",
        });
        const second = await register(env, sqlite!, `second${n}`);
        grantPro(second.id);
        await enter(second.token, { name: second.username });
        expect(await board()).toEqual([
            { name: "Ada Lovelace", kind: "pro" },
            { name: second.username, kind: "pro" },
        ]);
    });

    it("turns away an account with neither Pro nor a code", async () => {
        for (const body of [{ name: "Ada" }, { name: "Ada", code: "GM1.eyJ2IjoxfQ.AAAA" }]) {
            const reply = await enter(account.token, body);
            expect(reply.status).toBe(403);
            expect(reply.body.error).toBe("supporters_only");
        }
        expect((await call("POST", "/v1/supporters/me", { env, body: { name: "Ada" } })).status).toBe(401);
    });

    it("keeps a sponsor on the board as a supporter, and shows Pro once they buy it", async () => {
        sqlite!
            .prepare("INSERT INTO supporter_wall (user_id, name, supporter) VALUES (?1, 'Grace', 1)")
            .run(account.id);
        expect(await board()).toEqual([{ name: "Grace", kind: "supporter" }]);
        expect((await enter(account.token, { name: "Grace H." })).body.kind).toBe("supporter");
        grantPro(account.id);
        env = baseEnv(sqlite!);
        expect(await board()).toEqual([{ name: "Grace H.", kind: "pro" }]);
    });

    it("refuses names that have no place on a public page", async () => {
        grantPro(account.id);
        for (const name of ["", "x", "a".repeat(33), "http://spam.example", "Fuck you", "Аda Lovelace", 7, null]) {
            const reply = await enter(account.token, { name });
            expect(reply.status, String(name)).toBe(400);
            expect(reply.body.error).toBe("bad_name");
        }
        expect(await board()).toEqual([]);
    });

    it("drops the entry when it is removed, refunded, hidden by hand or its account deleted", async () => {
        grantPro(account.id);
        await enter(account.token, { name: "Ada" });
        expect((await leave(account.token)).status).toBe(204);
        expect(await board()).toEqual([]);

        await enter(account.token, { name: "Ada" });
        sqlite!.prepare("UPDATE entitlements SET revoked_at = unixepoch() WHERE user_id = ?1").run(account.id);
        env = baseEnv(sqlite!);
        expect(await board()).toEqual([]);
        // No Pro any more, but the entry can still be removed.
        expect((await leave(account.token)).status).toBe(204);

        sqlite!.prepare("UPDATE entitlements SET revoked_at = NULL WHERE user_id = ?1").run(account.id);
        await enter(account.token, { name: "Ada" });
        sqlite!.prepare("UPDATE supporter_wall SET hidden = 1 WHERE user_id = ?1").run(account.id);
        await enter(account.token, { name: "Ada again" });
        expect(await board()).toEqual([]);

        sqlite!.prepare("DELETE FROM users WHERE id = ?1").run(account.id);
        expect(count(sqlite!, "SELECT count(*) FROM supporter_wall")).toBe(0);
    });

    it("is an empty board before the migration, and says entering is not possible yet", async () => {
        grantPro(account.id);
        sqlite!.exec("ALTER TABLE supporter_wall RENAME TO supporter_wall_away");
        try {
            const reply = await call("GET", "/v1/supporters", { env });
            expect(reply.status).toBe(200);
            expect(reply.body).toEqual({ entries: [] });
            expect((await me(account.token)).body.available).toBe(false);
            expect((await enter(account.token, { name: "Ada" })).status).toBe(503);
        } finally {
            sqlite!.exec("ALTER TABLE supporter_wall_away RENAME TO supporter_wall");
        }
    });
});

describe("supporter codes on the Worker", () => {
    it("accepts a signed code and nothing else", async () => {
        const pair = (await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"])) as CryptoKeyPair;
        const publicKey = base64Url(
            new Uint8Array((await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer),
        );
        const code = async (payload: string) => {
            const bytes = new TextEncoder().encode(payload);
            const signature = await crypto.subtle.sign({ name: "Ed25519" }, pair.privateKey, bytes);
            return `GM1.${base64Url(bytes)}.${base64Url(new Uint8Array(signature))}`;
        };
        const genuine = await code('{"v":1}');
        expect(await isSupporterCode(` "${genuine}"\n`, publicKey)).toBe(true);
        // The real key did not sign it.
        expect(await isSupporterCode(genuine)).toBe(false);
        expect(await isSupporterCode(await code('{"v":2}'), publicKey)).toBe(false);
        for (const bad of [undefined, 7, "", "GM1", "GM1..", genuine.slice(0, -4), "x".repeat(500)]) {
            expect(await isSupporterCode(bad, publicKey), String(bad)).toBe(false);
        }
    });
});
