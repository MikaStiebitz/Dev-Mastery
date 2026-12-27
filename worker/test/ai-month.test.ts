import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Env } from "../src/types";
import { baseEnv, call, count, openDatabase, register, type Account } from "./harness";

/**
 * The monthly allowance of the Pro tutor, on top of the daily one. What matters: it holds exactly
 * over several days, starts again with the calendar month, and does not apply to Pro bought before
 * the day it came in (those buyers were sold the daily allowance only).
 */

const sqlite = await openDatabase();

function fakeAi(state: { calls: number; fail: boolean }): Ai {
    return {
        async run() {
            state.calls += 1;
            if (state.fail) throw new Error("capacity");
            return new Response(`data: ${JSON.stringify({ response: "Gut!" })}\n\ndata: [DONE]\n\n`).body;
        },
    } as unknown as Ai;
}

const chat = (content: string) => ({ app: "git", mode: "chat", language: "de", messages: [{ role: "user", content }] });
const round = { app: "git", mode: "round", language: "de", progress: "Levels 1 bis 3" };

const done = (text: string) =>
    JSON.parse(
        text
            .split("\n\n")
            .filter(chunk => chunk.startsWith("data: "))
            .at(-1)!
            .slice(6),
    ) as unknown;

describe.skipIf(sqlite === null)("AI tutor, monthly allowance", () => {
    let ai: { calls: number; fail: boolean };
    let env: Env;
    let account: Account;
    let n = 0;

    const ask = (content = "Hilfe") => call("POST", "/v1/ai/chat", { env, token: account.token, body: chat(content) });
    const status = async () => (await call("GET", "/v1/ai/status", { env, token: account.token })).body;
    /** Pro, bought at `at`. */
    const grantPro = (at = "2027-02-01T00:00:00Z") =>
        sqlite!
            .prepare("INSERT INTO entitlements (user_id, sku, source, granted_at) VALUES (?1, 'pro', 'grant', ?2)")
            .run(account.id, Date.parse(at) / 1000);
    const usedOn = (day: string, messages: number) =>
        sqlite!
            .prepare("INSERT INTO ai_usage (user_id, day, messages) VALUES (?1, ?2, ?3)")
            .run(account.id, day, messages);

    beforeEach(async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date("2027-02-15T12:00:00Z"));
        ai = { calls: 0, fail: false };
        env = baseEnv(sqlite!, {
            AI: fakeAi(ai),
            AI_DAILY_MESSAGES_PER_USER: "4",
            AI_MONTHLY_MESSAGES_PER_USER: "6",
            AI_MONTHLY_LIMIT_FROM: "2026-12-31T23:00:00Z",
        });
        n += 1;
        account = await register(env, sqlite!, `month${n}`);
        sqlite!.exec("DELETE FROM ai_usage; DELETE FROM ai_usage_total; DELETE FROM ai_cache");
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("counts what is left of the month where that is less than what is left of the day", async () => {
        grantPro();
        usedOn("2027-02-01", 4);

        expect(await status()).toMatchObject({
            limits: { messages: 4, month: 6 },
            remaining: { messages: 2, month: 2 },
        });
        const reply = await ask();
        expect(done(reply.text)).toEqual({ done: true, remaining: 1 });
    });

    it("refuses once the month is used up, although the day has just begun", async () => {
        grantPro();
        usedOn("2027-02-01", 6);

        const reply = await ask();
        expect(reply.status).toBe(429);
        expect(reply.body.error).toBe("ai_month_exhausted");
        expect(ai.calls).toBe(0);
        expect(await status()).toMatchObject({ remaining: { messages: 0, month: 0 } });
    });

    it("holds the month exactly for an answer that counts as several questions", async () => {
        grantPro();
        usedOn("2027-02-01", 4);

        const reply = await call("POST", "/v1/ai/chat", { env, token: account.token, body: round });
        expect(reply.status).toBe(429);
        expect(reply.body.error).toBe("ai_month_exhausted");
        // Single questions are still left.
        expect((await ask("a")).status).toBe(200);
        expect((await ask("b")).status).toBe(200);
        expect((await ask("c")).body.error).toBe("ai_month_exhausted");
        expect(count(sqlite!, "SELECT SUM(messages) FROM ai_usage WHERE user_id = ?1", account.id)).toBe(6);
    });

    it("still says the day is used up when it is the day", async () => {
        grantPro();
        usedOn("2027-02-15", 4);

        const reply = await ask();
        expect(reply.body.error).toBe("ai_quota_exhausted");
    });

    it("starts again with the calendar month and keeps this month's counts until then", async () => {
        grantPro();
        usedOn("2027-01-31", 6);
        usedOn("2027-02-01", 1);

        // The day's first answer sweeps: January goes, the 1st of February stays.
        expect((await ask()).status).toBe(200);
        const days = sqlite!.prepare("SELECT day FROM ai_usage WHERE user_id = ?1 ORDER BY day").all(account.id);
        expect(days.map(row => row.day)).toEqual(["2027-02-01", "2027-02-15"]);
        expect(await status()).toMatchObject({ remaining: { month: 4 } });
    });

    it("gives the month its question back when the model fails", async () => {
        grantPro();
        ai.fail = true;

        expect((await ask()).status).toBe(503);
        expect(await status()).toMatchObject({ remaining: { month: 6 } });
    });

    it("does not apply to Pro bought before the monthly allowance came in", async () => {
        grantPro("2026-12-24T10:00:00Z");
        usedOn("2027-02-01", 100);

        const body = await status();
        expect(body).toMatchObject({ remaining: { messages: 4 } });
        expect(body.limits).not.toHaveProperty("month");
        expect(body.remaining).not.toHaveProperty("month");
        expect(done((await ask()).text)).toEqual({ done: true, remaining: 3 });
    });

    it("applies to everybody without a starting day, and to nobody with a limit of 0", async () => {
        grantPro("2026-12-24T10:00:00Z");
        usedOn("2027-02-01", 6);

        env = { ...env, AI_MONTHLY_LIMIT_FROM: "" };
        expect((await ask()).body.error).toBe("ai_month_exhausted");

        env = { ...env, AI_MONTHLY_MESSAGES_PER_USER: "0" };
        expect((await ask()).status).toBe(200);
    });
});
