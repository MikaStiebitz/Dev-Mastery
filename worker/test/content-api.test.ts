import { beforeEach, describe, expect, it } from "vitest";

import type { Env } from "../src/types";
import { baseEnv, call, openDatabase, ORIGIN, register, type Account } from "./harness";

/**
 * The paid course packs. What matters: only an account with Pro gets one, the key never leaves the
 * packs folder, and a copy the client already has is not sent again.
 */

const sqlite = await openDatabase();

const PACK = "export default { app: 'rust', course: 'pro' };";

function bucket(objects: Record<string, string>): R2Bucket & { asked: string[] } {
    const asked: string[] = [];
    return {
        asked,
        async get(key: string) {
            asked.push(key);
            const text = objects[key];
            if (text === undefined) return null;
            return { httpEtag: `"v-${text.length}"`, body: new Response(text).body };
        },
    } as unknown as R2Bucket & { asked: string[] };
}

describe.skipIf(sqlite === null)("Pro course packs", () => {
    let env: Env;
    let store: ReturnType<typeof bucket>;
    let account: Account;
    let n = 0;

    const grantPro = (userId: number) =>
        sqlite!.prepare("INSERT INTO entitlements (user_id, sku, source) VALUES (?1, 'pro', 'grant')").run(userId);

    beforeEach(async () => {
        store = bucket({ "packs/rust/pro.js": PACK });
        env = baseEnv(sqlite!, { PRO_CONTENT: store });
        n += 1;
        account = await register(env, sqlite!, `reader${n}`);
    });

    const get = (path: string, token: string | undefined = account.token) => call("GET", path, { env, token });

    it("asks a visitor to sign in", async () => {
        const reply = await call("GET", "/v1/content/rust/pro", { env });
        expect(reply.status).toBe(401);
        expect(store.asked).toEqual([]);
    });

    it("refuses an account without Pro before looking for the file", async () => {
        const reply = await get("/v1/content/rust/pro");
        expect(reply.status).toBe(403);
        expect(reply.body).toEqual({ error: "pro_required" });
        expect(store.asked).toEqual([]);
    });

    it("sends the pack to a Pro account, with its version readable across origins", async () => {
        grantPro(account.id);
        const reply = await get("/v1/content/rust/pro");
        expect(reply.status).toBe(200);
        expect(reply.text).toBe(PACK);
        expect(store.asked).toEqual(["packs/rust/pro.js"]);
        expect(reply.headers.get("ETag")).toBe(`"v-${PACK.length}"`);
        expect(reply.headers.get("Content-Type")).toBe("text/javascript; charset=utf-8");
        expect(reply.headers.get("Cache-Control")).toBe("private, no-store");
        expect(reply.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
        expect(reply.headers.get("Access-Control-Expose-Headers")).toBe("ETag");
    });

    it("says nothing changed when the client already has this version", async () => {
        grantPro(account.id);
        const have = encodeURIComponent(`"v-${PACK.length}"`);
        const reply = await get(`/v1/content/rust/pro?have=${have}`);
        expect(reply.status).toBe(204);
        expect(reply.text).toBe("");
        expect((await get("/v1/content/rust/pro?have=%22older%22")).status).toBe(200);
    });

    it("answers not_found for a course with no pack and for names that are not names", async () => {
        grantPro(account.id);
        expect((await get("/v1/content/rust/nothing")).status).toBe(404);
        store.asked.length = 0;
        for (const path of [
            "/v1/content/rust",
            "/v1/content/rust/pro/x",
            "/v1/content/Rust/pro",
            "/v1/content/a%2Fb/pro",
        ]) {
            expect((await get(path)).status, path).toBe(404);
        }
        expect(store.asked).toEqual([]);
    });

    it("answers content_unavailable without the bucket", async () => {
        grantPro(account.id);
        env = { ...env, PRO_CONTENT: undefined };
        const reply = await get("/v1/content/rust/pro");
        expect(reply.status).toBe(503);
        expect(reply.body).toEqual({ error: "content_unavailable" });
    });

    it("slows down an account that asks too often", async () => {
        grantPro(account.id);
        env = { ...env, RL_CONTENT_USER: { limit: async () => ({ success: false }) } };
        const reply = await get("/v1/content/rust/pro");
        expect(reply.status).toBe(429);
        expect(reply.headers.get("Retry-After")).toBe("30");
    });
});
