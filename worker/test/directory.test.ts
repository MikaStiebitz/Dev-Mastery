import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DIRECTORY } from "../../apps/agentic-mastery/src/content/directory";
import { runDirectoryCheck, type CheckEntry } from "../src/directory/check";
import { resetDirectoryCache } from "../src/directory/routes";
import worker from "../src/index";
import type { Env } from "../src/types";
import { baseEnv, call, openDatabase, type SqliteDb } from "./harness";

const NOW = Date.parse("2026-12-22T12:00:00Z");
const HOUR = 3_600_000;

const DOCS: CheckEntry = { id: "docs", url: "https://docs.example/agent" };
const REPO: CheckEntry = { id: "repo", url: "https://github.com/openai/codex" };
const SUBFOLDER: CheckEntry = { id: "sub", url: "https://github.com/anthropics/skills/tree/main/skills/pdf" };

/** Answers by URL; anything not listed is a 200. */
function web(answers: Record<string, number | string | Error> = {}) {
    return vi.fn(async (input: string, _init?: RequestInit) => {
        const answer = answers[input];
        if (answer instanceof Error) throw answer;
        if (typeof answer === "string") return new Response(answer, { status: 200 });
        return new Response("", { status: answer ?? 200 });
    });
}

const release = (tag: string) => JSON.stringify({ tag_name: tag });
const RELEASE_URL = "https://api.github.com/repos/openai/codex/releases/latest";

describe("the daily link check of the directory", async () => {
    const probe = await openDatabase();
    let db: SqliteDb;
    let env: Env;

    beforeEach(async () => {
        if (!probe) return;
        db = (await openDatabase())!;
        env = baseEnv(db, { FEED_ENABLED: "true" });
        resetDirectoryCache();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    const row = (id: string) =>
        db.prepare("SELECT tried_at, checked_at, ok, version FROM directory_checks WHERE id = ?1").all(id)[0];
    const run = (fetcher: ReturnType<typeof web>, entries: CheckEntry[], now = NOW) =>
        runDirectoryCheck(env, { now, fetcher: fetcher as unknown as typeof fetch, entries });

    it.skipIf(!probe)("looks at three links a run, the longest waiting first", async () => {
        const entries = ["a", "b", "c", "d"].map(id => ({ id, url: `https://docs.example/${id}` }));
        expect(await run(web(), entries)).toEqual({ checked: 3 });
        expect(row("d")).toBeUndefined();
        await run(web(), entries, NOW + HOUR);
        expect(row("d")).toMatchObject({ ok: 1, checked_at: (NOW + HOUR) / 1000 });
    });

    it.skipIf(!probe)("leaves a link alone for most of a day", async () => {
        await run(web(), [DOCS]);
        const again = web();
        expect(await run(again, [DOCS], NOW + 19 * HOUR)).toEqual({ checked: 0 });
        expect(again).not.toHaveBeenCalled();
        expect(await run(again, [DOCS], NOW + 21 * HOUR)).toEqual({ checked: 1 });
    });

    it.skipIf(!probe)("marks a link that is gone", async () => {
        await run(web({ [DOCS.url]: 404 }), [DOCS]);
        expect(row("docs")).toMatchObject({ ok: 0, checked_at: NOW / 1000 });
    });

    it.skipIf(!probe)("keeps the last answer when a site refuses or fails, and waits a day", async () => {
        await run(web(), [DOCS]);
        for (const [step, answer] of [403, 500, new Error("dns")].entries()) {
            const later = NOW + (step + 1) * 24 * HOUR;
            await run(web({ [DOCS.url]: answer }), [DOCS], later);
            expect(row("docs")).toEqual({ tried_at: later / 1000, checked_at: NOW / 1000, ok: 1, version: "" });
        }
    });

    it.skipIf(!probe)("reads the latest release of a repository, and only of a repository", async () => {
        const fetcher = web({ [RELEASE_URL]: release("rust-v0.179.0") });
        await run(fetcher, [REPO, SUBFOLDER, DOCS]);
        expect(row("repo")?.version).toBe("rust-v0.179.0");
        expect(fetcher.mock.calls.map(([url]) => url).filter(url => url.startsWith("https://api."))).toEqual([
            RELEASE_URL,
        ]);
    });

    it.skipIf(!probe)("keeps the version when GitHub does not answer, and drops a strange one", async () => {
        await run(web({ [RELEASE_URL]: release("v1.0.0") }), [REPO]);
        await run(web({ [RELEASE_URL]: 403 }), [REPO], NOW + 24 * HOUR);
        expect(row("repo")?.version).toBe("v1.0.0");
        await run(web({ [RELEASE_URL]: release("<script>") }), [REPO], NOW + 48 * HOUR);
        expect(row("repo")?.version).toBe("v1.0.0");
    });

    it.skipIf(!probe)("checks the entries of the app's directory by default", async () => {
        const fetcher = web();
        await runDirectoryCheck(env, { now: NOW, fetcher: fetcher as unknown as typeof fetch });
        expect(row(DIRECTORY[0]!.id)).toBeDefined();
        expect(fetcher.mock.calls[0]![0]).toBe(DIRECTORY[0]!.url);
    });

    it.skipIf(!probe)("does nothing while switched off or before its migration", async () => {
        env.FEED_ENABLED = "";
        expect(await run(web(), [DOCS])).toBeNull();
        env.FEED_ENABLED = "true";
        db.exec("DROP TABLE directory_checks");
        expect(await run(web(), [DOCS])).toBeNull();
    });

    it.skipIf(!probe)("runs with the feed's cron, also when the feed fails", async () => {
        vi.stubGlobal("fetch", web());
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        vi.spyOn(console, "error").mockImplementation(() => undefined);
        db.exec("DROP TABLE feed_sources; CREATE TABLE feed_sources (other TEXT)");
        env.AI = {} as Ai;
        await worker.scheduled({} as ScheduledController, env);
        expect(db.prepare("SELECT id FROM directory_checks").all()).toHaveLength(3);
    });

    it.skipIf(!probe)("serves what it knows", async () => {
        await run(web({ [DOCS.url]: 410, [RELEASE_URL]: release("v2") }), [DOCS, REPO, SUBFOLDER]);
        db.exec("UPDATE directory_checks SET checked_at = 0 WHERE id = 'sub'");
        const reply = await call("GET", "/v1/directory", { env });
        expect(reply.status).toBe(200);
        expect(reply.headers.get("Cache-Control")).toContain("max-age");
        expect(reply.body).toEqual({
            entries: {
                docs: { checkedAt: new Date(NOW).toISOString(), ok: false, version: "" },
                repo: { checkedAt: new Date(NOW).toISOString(), ok: true, version: "v2" },
            },
        });
    });

    it.skipIf(!probe)("serves an empty list before its migration", async () => {
        db.exec("DROP TABLE directory_checks");
        const reply = await call("GET", "/v1/directory", { env });
        expect(reply.body).toEqual({ entries: {} });
    });
});
