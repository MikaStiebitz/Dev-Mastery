import { beforeEach, describe, expect, it } from "vitest";

import type { Env } from "../src/types";
import { baseEnv, call, count, openDatabase, register, type Account } from "./harness";

/**
 * The free taste of the tutor: a signed-in account without Pro gets a few answers, once. What
 * matters: the allowance holds exactly and never renews, it has its own daily ceiling so free
 * accounts cannot use up what Pro paid for, and nothing breaks before migration 0011 is applied.
 */

const sqlite = await openDatabase();

function fakeAi(state: { calls: number; fail: boolean }): Ai {
    return {
        async run() {
            state.calls += 1;
            if (state.fail) throw new Error("capacity");
            return new Response(`data: ${JSON.stringify({ response: "Fast!" })}\n\ndata: [DONE]\n\n`).body;
        },
    } as unknown as Ai;
}

const chat = (content: string) => ({ app: "git", mode: "chat", language: "de", messages: [{ role: "user", content }] });

const done = (text: string) =>
    JSON.parse(
        text
            .split("\n\n")
            .filter(chunk => chunk.startsWith("data: "))
            .at(-1)!
            .slice(6),
    ) as unknown;

describe.skipIf(sqlite === null)("AI tutor trial", () => {
    let ai: { calls: number; fail: boolean };
    let env: Env;
    let account: Account;
    let n = 0;

    const ask = (token: string, content = "Hilfe") => call("POST", "/v1/ai/chat", { env, token, body: chat(content) });
    const grantPro = (userId: number) =>
        sqlite!.prepare("INSERT INTO entitlements (user_id, sku, source) VALUES (?1, 'pro', 'grant')").run(userId);

    beforeEach(async () => {
        ai = { calls: 0, fail: false };
        env = baseEnv(sqlite!, { AI: fakeAi(ai), AI_TRIAL_MESSAGES: "2", AI_TRIAL_DAILY_TOTAL: "3" });
        n += 1;
        account = await register(env, sqlite!, `trial${n}`);
        sqlite!.exec("DELETE FROM ai_usage_total; DELETE FROM ai_cache");
    });

    it("answers a free account as often as the trial says, then asks for Pro", async () => {
        const first = await ask(account.token);
        expect(first.status).toBe(200);
        expect(done(first.text)).toEqual({ done: true, remaining: 1 });
        expect(done((await ask(account.token)).text)).toEqual({ done: true, remaining: 0 });
        const third = await ask(account.token);
        expect(third.status).toBe(403);
        expect(third.body.error).toBe("pro_required");
        expect(ai.calls).toBe(2);
    });

    it("does not renew the next day", async () => {
        await ask(account.token);
        await ask(account.token);
        sqlite!.exec("DELETE FROM ai_usage_total");
        expect((await ask(account.token)).status).toBe(403);
    });

    it("gives the free answer back when the model fails", async () => {
        ai.fail = true;
        expect((await ask(account.token)).status).toBe(503);
        expect(count(sqlite!, "SELECT messages FROM ai_trial WHERE user_id = ?1", account.id)).toBe(0);
        expect(count(sqlite!, "SELECT messages + trial_messages FROM ai_usage_total")).toBe(0);
    });

    it("caps all free answers of a day, without touching Pro's", async () => {
        const second = await register(env, sqlite!, `trial${n}b`);
        const paying = await register(env, sqlite!, `trial${n}c`);
        grantPro(paying.id);
        await ask(account.token);
        await ask(account.token);
        expect((await ask(second.token)).status).toBe(200);
        const over = await ask(second.token);
        expect(over.status).toBe(503);
        expect(over.body.error).toBe("ai_busy");
        // The refused answer is not lost, and a paying account is not affected.
        expect(count(sqlite!, "SELECT messages FROM ai_trial WHERE user_id = ?1", second.id)).toBe(1);
        expect((await ask(paying.token)).status).toBe(200);
    });

    it("tells a free account what is left of the trial, and Pro nothing about it", async () => {
        await ask(account.token);
        const free = await call("GET", "/v1/ai/status", { env, token: account.token });
        expect(free.body).toMatchObject({ pro: false, trial: { limit: 2, remaining: 1 } });
        grantPro(account.id);
        const paid = await call("GET", "/v1/ai/status", { env, token: account.token });
        expect(paid.body.pro).toBe(true);
        expect(paid.body.trial).toBeUndefined();
    });

    it("keeps dictation through the Worker for Pro", async () => {
        const reply = await call("POST", "/v1/ai/transcribe?language=de", {
            env,
            token: account.token,
            raw: "a".repeat(4000),
            headers: { "Content-Type": "audio/webm" },
        });
        expect(reply.status).toBe(403);
    });

    it("can be switched off", async () => {
        env = { ...env, AI_TRIAL_MESSAGES: "0" };
        expect((await ask(account.token)).status).toBe(403);
        const status = await call("GET", "/v1/ai/status", { env, token: account.token });
        expect(status.body.trial).toEqual({ limit: 0, remaining: 0 });
    });

    it("behaves like before while migration 0011 is not applied", async () => {
        sqlite!.exec("ALTER TABLE ai_trial RENAME TO ai_trial_missing");
        try {
            expect((await ask(account.token)).status).toBe(403);
            const status = await call("GET", "/v1/ai/status", { env, token: account.token });
            expect(status.status).toBe(200);
            expect(status.body.trial).toEqual({ limit: 0, remaining: 0 });
            grantPro(account.id);
            expect((await ask(account.token)).status).toBe(200);
        } finally {
            sqlite!.exec("ALTER TABLE ai_trial_missing RENAME TO ai_trial");
        }
    });
});
