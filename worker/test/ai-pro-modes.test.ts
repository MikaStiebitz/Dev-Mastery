import { beforeEach, describe, expect, it } from "vitest";

import { buildMessages, isCacheable, isCompleteRound, parseAiRequest, SESSION_TURNS, cacheKey } from "../src/ai";
import type { Env } from "../src/types";
import { baseEnv, call, count, openDatabase, register, type Account } from "./harness";

/**
 * What Pro adds to the tutor: practice rounds, interviews, "I explain, you check", and a look at the
 * learner's own code. What matters: only Pro gets them, a bigger answer counts as more questions, a
 * shared round holds nothing personal and is only kept when it is whole, and spoken answers ask for
 * talking instead of Markdown.
 */

const question = { topic: "HEAD", q: "What is HEAD?", options: ["a", "b", "c", "d"], answer: 1, why: "Because." };
const round = JSON.stringify({ questions: Array.from({ length: 5 }, () => question) });
const level = { title: "Branches", url: "/git/", text: "Create a branch.", level: true };
const base = { app: "git", language: "de" };
const systemOf = (raw: unknown) => buildMessages(parseAiRequest(raw)!)[0]!.content;
const lastOf = (raw: unknown) => buildMessages(parseAiRequest(raw)!).at(-1)!.content;

describe("sessions", () => {
    const answer = (turn: number, kind = "interview") => ({
        ...base,
        mode: "session",
        session: { kind, turn },
        messages: [
            { role: "assistant", content: "What is a commit?" },
            { role: "user", content: "A snapshot." },
        ],
        page: level,
        progress: "Levels done in this app: 3 of 80.",
    });

    it("starts without messages and later needs the learner's answer", () => {
        expect(parseAiRequest({ ...base, mode: "session", session: { kind: "interview", turn: 0 } })).not.toBeNull();
        expect(parseAiRequest({ ...base, mode: "session", session: { kind: "interview", turn: 1 } })).toBeNull();
        expect(parseAiRequest({ ...base, mode: "session", session: { kind: "chess", turn: 0 } })).toBeNull();
        expect(parseAiRequest({ ...base, mode: "session" })).toBeNull();
    });

    it("counts the questions of an interview and ends with feedback, without the page it started on", () => {
        const start = lastOf({ ...answer(0), messages: [] });
        expect(start).toContain("question 1 of 5");
        expect(start).toContain("<progress>");
        expect(start).not.toContain("<page>");
        const second = lastOf(answer(1));
        expect(second).toContain("<answer>\nA snapshot.\n</answer>");
        expect(second).toContain("question 2 of 5");
        expect(second).not.toContain("<progress>");
        const end = lastOf(answer(99));
        expect(end).toContain("my last answer");
        expect(end).toContain("<progress>");
        expect(parseAiRequest(answer(99))!.session!.turn).toBe(SESSION_TURNS.interview);
    });

    it("keeps the tutor's first question, to the last turn", () => {
        const talk = Array.from({ length: SESSION_TURNS.interview }, (_, n) => [
            { role: "assistant", content: `Question ${n + 1}?` },
            { role: "user", content: `Answer ${n + 1}.` },
        ]).flat();
        const sent = buildMessages(parseAiRequest({ ...answer(SESSION_TURNS.interview), messages: talk })!);
        expect(sent.map(({ role }) => role).slice(0, 3)).toEqual(["system", "user", "assistant"]);
        expect(sent[2]!.content).toBe("Question 1?");
        expect(sent).toHaveLength(2 + talk.length);
    });

    it("lets the learner explain the level's idea, with the page to check it against", () => {
        expect(lastOf({ ...answer(0, "teach"), messages: [] })).toContain("the idea this level practises");
        expect(lastOf(answer(1, "teach"))).toContain("<page>");
        expect(systemOf(answer(1, "teach"))).toContain("the roles are swapped");
    });
});

describe("spoken answers", () => {
    it("asks for talking instead of Markdown, only where an answer is a conversation", () => {
        const messages = [{ role: "user", content: "Was ist ein Commit?" }];
        const spoken = systemOf({ ...base, mode: "chat", messages, spoken: true });
        expect(spoken).toContain("out loud");
        expect(spoken).toContain("No Markdown");
        // "I did not get that" is about the conversation, not about the open page.
        const last = (body: object) => buildMessages(parseAiRequest(body)!).at(-1)!.content;
        expect(last({ ...base, mode: "chat", messages, page: level, spoken: true })).toContain("only the background");
        expect(last({ ...base, mode: "chat", messages, page: level })).toContain("My question:");
        expect(systemOf({ ...base, mode: "chat", messages })).not.toContain("out loud");
        expect(parseAiRequest({ ...base, mode: "explain", page: level, spoken: true })!.spoken).toBe(false);
    });
});

describe("own code", () => {
    it("needs code, fences it, and gives no fix for an attempt at a level", () => {
        expect(parseAiRequest({ ...base, mode: "review", code: "  " })).toBeNull();
        const free = lastOf({ ...base, mode: "review", code: "git push --force" });
        expect(free).toContain("<code>\ngit push --force\n</code>");
        expect(free).toContain("corrected snippet");
        expect(free).not.toContain("inside a level");
        const inLevel = lastOf({ ...base, mode: "review", code: "git brnch", page: level });
        expect(inLevel).toContain("give no corrected snippet");
        expect(parseAiRequest({ ...base, mode: "review", code: "x".repeat(9000) })!.code).toHaveLength(6000);
    });
});

describe("practice rounds", () => {
    const inLevel = { ...base, mode: "round", page: level, progress: "Levels done: 3." };

    it("shares a level's round without anything personal, a few variants of it", async () => {
        const first = parseAiRequest(inLevel)!;
        expect(first.progress).toBe("");
        expect(isCacheable(first)).toBe(true);
        const second = parseAiRequest({ ...inLevel, variant: 1 })!;
        expect(await cacheKey(first, "m")).not.toBe(await cacheKey(second, "m"));
        const done = parseAiRequest({ ...inLevel, page: { ...level, location: "Already done before." } })!;
        expect(await cacheKey(done, "m")).toBe(await cacheKey(first, "m"));
        expect(isCacheable(parseAiRequest({ ...inLevel, page: { ...level, attempt: "git branch x" } })!)).toBe(false);
    });

    it("comes from the progress off a level, and is not shared then", () => {
        const personal = parseAiRequest({ ...inLevel, page: { ...level, level: false } })!;
        expect(personal.page).toBeNull();
        expect(isCacheable(personal)).toBe(false);
        expect(lastOf({ ...inLevel, page: null })).toContain("the ones that were hard for me");
        expect(lastOf({ ...base, mode: "round" })).toContain("the basics of the subject");
    });

    it("tells a whole round from a broken one", () => {
        expect(isCompleteRound(round)).toBe(true);
        expect(isCompleteRound(`\`\`\`json\n${round}\n\`\`\``)).toBe(true);
        expect(isCompleteRound(round.slice(0, -40))).toBe(false);
        expect(isCompleteRound(JSON.stringify({ questions: [{ ...question, answer: 7 }] }))).toBe(false);
    });
});

const sqlite = await openDatabase();

describe.skipIf(sqlite === null)("the Pro modes over the API", () => {
    let answer = round;
    let calls: Record<string, unknown>[] = [];
    let fail = false;
    let env: Env;
    let account: Account;
    let n = 0;

    const ask = (body: unknown) => call("POST", "/v1/ai/chat", { env, token: account.token, body });
    const last = (text: string) => JSON.parse(text.trim().split("\n\n").at(-1)!.slice(6)) as Record<string, unknown>;
    const pro = () =>
        sqlite!.prepare("INSERT INTO entitlements (user_id, sku, source) VALUES (?1, 'pro', 'grant')").run(account.id);
    const inLevel = { ...base, mode: "round", page: level };

    beforeEach(async () => {
        answer = round;
        calls = [];
        fail = false;
        const ai = {
            async run(_model: string, input: Record<string, unknown>) {
                calls.push(input);
                if (fail) throw new Error("capacity");
                return new Response(`data: ${JSON.stringify({ response: answer })}\n\ndata: [DONE]\n\n`).body;
            },
        } as unknown as Ai;
        env = baseEnv(sqlite!, { AI: ai, AI_DAILY_MESSAGES_PER_USER: "7", AI_DAILY_MESSAGES_TOTAL: "20" });
        n += 1;
        account = await register(env, sqlite!, `modes${n}`);
        sqlite!.exec("DELETE FROM ai_usage_total; DELETE FROM ai_cache");
    });

    it("are refused on the free trial, without using it up", async () => {
        for (const body of [
            inLevel,
            { ...base, mode: "review", code: "x" },
            { ...base, mode: "session", session: { kind: "teach", turn: 0 } },
        ]) {
            const reply = await ask(body);
            expect(reply.status).toBe(403);
            expect(reply.body.error).toBe("pro_required");
        }
        expect(calls).toHaveLength(0);
        expect(count(sqlite!, "SELECT COUNT(*) FROM ai_trial WHERE user_id = ?1", account.id)).toBe(0);
    });

    it("count as several questions, and never past the allowance", async () => {
        pro();
        expect(last((await ask({ ...base, mode: "round" })).text)).toMatchObject({ remaining: 4 });
        expect(last((await ask({ ...base, mode: "review", code: "x" })).text)).toMatchObject({ remaining: 2 });
        const third = await ask({ ...base, mode: "round" });
        expect(third.status).toBe(429);
        expect(last((await ask({ ...base, mode: "review", code: "x" })).text)).toMatchObject({ remaining: 0 });
        expect(count(sqlite!, "SELECT messages FROM ai_usage_total")).toBe(7);
    });

    it("give everything back when the model fails", async () => {
        pro();
        fail = true;
        expect((await ask({ ...base, mode: "round" })).status).toBe(503);
        expect(count(sqlite!, "SELECT messages FROM ai_usage WHERE user_id = ?1", account.id)).toBe(0);
        expect(count(sqlite!, "SELECT messages FROM ai_usage_total")).toBe(0);
    });

    it("keep a level's whole round for everybody, free the second time, but never a broken one", async () => {
        pro();
        answer = round.slice(0, -40);
        await ask(inLevel);
        expect(count(sqlite!, "SELECT COUNT(*) FROM ai_cache")).toBe(0);
        answer = round;
        await ask(inLevel);
        const again = last((await ask(inLevel)).text);
        expect(again).toMatchObject({ cached: true, remaining: 1 });
        expect(calls).toHaveLength(2);
    });

    it("give a spoken answer a short budget", async () => {
        pro();
        await ask({ ...base, mode: "chat", spoken: true, messages: [{ role: "user", content: "Hi" }] });
        expect(calls[0]!.max_completion_tokens).toBe(240);
    });
});
