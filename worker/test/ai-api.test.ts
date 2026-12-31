import { beforeEach, describe, expect, it } from "vitest";

import type { Env } from "../src/types";
import { baseEnv, call, count, openDatabase, register, type Account } from "./harness";

/**
 * The Pro tutor end to end, with a fake model. What matters: only Pro gets answers, the daily
 * allowance and the total brake hold exactly and are given back when the model fails, a cached
 * explanation is free, and the client's text never becomes the system prompt.
 */

const sqlite = await openDatabase();

interface FakeAi {
    calls: { model: string; input: Record<string, unknown> }[];
    fail: boolean;
    chunks: string[];
    /** Send every event as its own network chunk, with an empty one before [DONE], as Workers AI does. */
    split?: boolean;
}

function fakeAi(state: FakeAi): Ai {
    return {
        async run(model: string, input: Record<string, unknown>) {
            state.calls.push({ model, input });
            if (state.fail) throw new Error("capacity");
            if ("audio" in input) return { text: " hallo welt ", transcription_info: { duration: 2.4 } };
            const parts = state.chunks.map(
                chunk => `data: ${JSON.stringify({ choices: [{ delta: { content: chunk } }] })}\n\n`,
            );
            if (!state.split) return new Response(`${parts.join("")}data: [DONE]\n\n`).body;
            parts.push(`data: ${JSON.stringify({ choices: [{ delta: {} }], usage: { total_tokens: 9 } })}\n\n`);
            parts.push("data: [DONE]\n\n");
            const encoder = new TextEncoder();
            return new ReadableStream<Uint8Array>({
                async pull(controller) {
                    const next = parts.shift();
                    if (next === undefined) controller.close();
                    else controller.enqueue(encoder.encode(next));
                },
            });
        },
    } as unknown as Ai;
}

function grantPro(userId: number): void {
    sqlite!.prepare("INSERT INTO entitlements (user_id, sku, source) VALUES (?1, 'pro', 'grant')").run(userId);
}

function events(text: string): Record<string, unknown>[] {
    return text
        .split("\n\n")
        .filter(chunk => chunk.startsWith("data: "))
        .map(chunk => JSON.parse(chunk.slice(6)) as Record<string, unknown>);
}

const chat = (content: string) => ({ app: "git", mode: "chat", language: "de", messages: [{ role: "user", content }] });
const explain = {
    app: "sql",
    mode: "explain",
    language: "de",
    page: { title: "SELECT", text: "Zeige alle Zeilen.", level: true },
};

describe.skipIf(sqlite === null)("AI tutor", () => {
    let ai: FakeAi;
    let env: Env;
    let account: Account;
    let n = 0;

    beforeEach(async () => {
        ai = { calls: [], fail: false, chunks: ["Gute ", "Frage!"] };
        env = baseEnv(sqlite!, {
            AI: fakeAi(ai),
            AI_DAILY_MESSAGES_PER_USER: "2",
            AI_DAILY_MESSAGES_TOTAL: "3",
        });
        n += 1;
        account = await register(env, sqlite!, `tutor${n}`);
        sqlite!.exec("DELETE FROM ai_usage_total; DELETE FROM ai_cache");
    });

    it("finishes the stream when the model's last chunks carry no text (the 'hung' bug)", async () => {
        grantPro(account.id);
        ai.split = true;
        const reply = await call("POST", "/v1/ai/chat", {
            env,
            token: account.token,
            body: chat("Was ist ein Commit?"),
        });
        expect(reply.status).toBe(200);
        expect(events(reply.text).at(-1)).toEqual({ done: true, remaining: 1 });
    });

    it("refuses without a session, and without Pro once there is no free trial", async () => {
        env = { ...env, AI_TRIAL_MESSAGES: "0" };
        expect((await call("POST", "/v1/ai/chat", { env, body: chat("hi") })).status).toBe(401);
        const reply = await call("POST", "/v1/ai/chat", { env, token: account.token, body: chat("hi") });
        expect(reply.status).toBe(403);
        expect(reply.body.error).toBe("pro_required");
        expect(ai.calls).toHaveLength(0);
    });

    it("streams an answer to Pro, with the server's prompt and thinking off", async () => {
        grantPro(account.id);
        const reply = await call("POST", "/v1/ai/chat", {
            env,
            token: account.token,
            body: chat("Was ist ein Commit?"),
        });
        expect(reply.status).toBe(200);
        expect(reply.headers.get("Content-Type")).toContain("text/event-stream");
        expect(reply.headers.get("Access-Control-Allow-Origin")).toBe("https://devmastery.org");
        const parts = events(reply.text);
        expect(
            parts
                .filter(p => typeof p.d === "string")
                .map(p => p.d)
                .join(""),
        ).toBe("Gute Frage!");
        expect(parts.at(-1)).toEqual({ done: true, remaining: 1 });

        const input = ai.calls[0]!.input as {
            messages: { role: string; content: string }[];
            chat_template_kwargs: unknown;
        };
        expect(input.messages[0]!.role).toBe("system");
        expect(input.messages[0]!.content).toContain("Never give the solution");
        expect(input.chat_template_kwargs).toEqual({ enable_thinking: false });
        expect(ai.calls[0]!.model).toBe("@cf/google/gemma-4-26b-a4b-it");
    });

    it("holds the daily allowance exactly and reports it", async () => {
        grantPro(account.id);
        for (let i = 0; i < 2; i += 1) {
            expect((await call("POST", "/v1/ai/chat", { env, token: account.token, body: chat(`q${i}`) })).status).toBe(
                200,
            );
        }
        const third = await call("POST", "/v1/ai/chat", { env, token: account.token, body: chat("q3") });
        expect(third.status).toBe(429);
        expect(third.body.error).toBe("ai_quota_exhausted");
        expect(ai.calls).toHaveLength(2);

        const status = await call("GET", "/v1/ai/status", { env, token: account.token });
        expect(status.body).toMatchObject({
            enabled: true,
            pro: true,
            remaining: { messages: 0 },
            used: { messages: 2 },
        });
    });

    it("stops everybody at the total brake and gives the account its answer back", async () => {
        grantPro(account.id);
        const other = await register(env, sqlite!, `tutor${n}b`);
        grantPro(other.id);
        await call("POST", "/v1/ai/chat", { env, token: account.token, body: chat("a") });
        await call("POST", "/v1/ai/chat", { env, token: account.token, body: chat("b") });
        await call("POST", "/v1/ai/chat", { env, token: other.token, body: chat("c") });
        const reply = await call("POST", "/v1/ai/chat", { env, token: other.token, body: chat("d") });
        expect(reply.status).toBe(503);
        expect(reply.body.error).toBe("ai_busy");
        expect(count(sqlite!, "SELECT messages FROM ai_usage WHERE user_id = ?1", other.id)).toBe(1);
    });

    it("gives the allowance back when the model fails", async () => {
        grantPro(account.id);
        ai.fail = true;
        const reply = await call("POST", "/v1/ai/chat", { env, token: account.token, body: chat("x") });
        expect(reply.status).toBe(503);
        expect(count(sqlite!, "SELECT messages FROM ai_usage WHERE user_id = ?1", account.id)).toBe(0);
        expect(count(sqlite!, "SELECT COALESCE(SUM(messages), 0) FROM ai_usage_total")).toBe(0);
    });

    it("gives the allowance back when the model says nothing", async () => {
        grantPro(account.id);
        ai.chunks = [];
        const reply = await call("POST", "/v1/ai/chat", { env, token: account.token, body: chat("x") });
        expect(events(reply.text).at(-1)).toEqual({ error: "ai_unavailable" });
        expect(count(sqlite!, "SELECT messages FROM ai_usage WHERE user_id = ?1", account.id)).toBe(0);
    });

    it("answers the same explanation from the cache, free of charge", async () => {
        grantPro(account.id);
        const first = await call("POST", "/v1/ai/chat", { env, token: account.token, body: explain });
        expect(events(first.text).at(-1)).toEqual({ done: true, remaining: 1 });
        const second = await call("POST", "/v1/ai/chat", { env, token: account.token, body: explain });
        expect(events(second.text)[0]).toEqual({ d: "Gute Frage!" });
        expect(events(second.text).at(-1)).toEqual({ done: true, remaining: 1, cached: true });
        expect(ai.calls).toHaveLength(1);

        // Something typed into the page makes it personal: no cache.
        await call("POST", "/v1/ai/chat", {
            env,
            token: account.token,
            body: { ...explain, page: { ...explain.page, attempt: "SELECT" } },
        });
        expect(ai.calls).toHaveLength(2);
    });

    it("refuses malformed requests and oversized bodies", async () => {
        grantPro(account.id);
        const bad = await call("POST", "/v1/ai/chat", {
            env,
            token: account.token,
            body: { app: "git", mode: "chat" },
        });
        expect(bad.status).toBe(400);
        const huge = await call("POST", "/v1/ai/chat", { env, token: account.token, raw: "x".repeat(60 * 1024) });
        expect(huge.status).toBe(413);
    });

    it("answers ai_unavailable without a model binding", async () => {
        grantPro(account.id);
        const reply = await call("POST", "/v1/ai/chat", {
            env: { ...env, AI: undefined },
            token: account.token,
            body: chat("x"),
        });
        expect(reply.status).toBe(503);
        expect(reply.body.error).toBe("ai_unavailable");
    });

    it("transcribes speech for Pro and counts the seconds", async () => {
        grantPro(account.id);
        const audio = "a".repeat(4000);
        const reply = await call("POST", "/v1/ai/transcribe?language=de", {
            env,
            token: account.token,
            raw: audio,
            headers: { "Content-Type": "audio/webm" },
        });
        expect(reply.status).toBe(200);
        expect(reply.body).toMatchObject({ text: "hallo welt", seconds: 3 });
        expect(ai.calls[0]!.model).toBe("@cf/openai/whisper-large-v3-turbo");
        expect((ai.calls[0]!.input as { language?: string }).language).toBe("de");
        expect(count(sqlite!, "SELECT audio_seconds FROM ai_usage WHERE user_id = ?1", account.id)).toBe(3);
    });

    it("rejects non-audio formats before invoking the model", async () => {
        grantPro(account.id);
        const reply = await call("POST", "/v1/ai/transcribe", {
            env,
            token: account.token,
            raw: "a".repeat(4000),
            headers: { "Content-Type": "text/plain" },
        });
        expect(reply.status).toBe(415);
        expect(ai.calls).toHaveLength(0);
    });

    it("lets Whisper find out the language itself, and helps it with the app's terms", async () => {
        grantPro(account.id);
        await call("POST", "/v1/ai/transcribe?app=git", {
            env,
            token: account.token,
            raw: "a".repeat(4000),
            headers: { "Content-Type": "audio/webm" },
        });
        const input = ai.calls[0]!.input as { language?: string; initial_prompt?: string };
        expect(input.language).toBeUndefined();
        expect(input.initial_prompt).toContain("rebase");
    });
});
