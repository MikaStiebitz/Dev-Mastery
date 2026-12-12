import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import worker from "../src/index";
import type { Env } from "../src/types";

/**
 * The /v1/extras/:app routes end to end, with the harness of `apps-api.test.ts`: real requests
 * through the Worker's exported fetch handler, against every migration applied to an in-memory
 * SQLite. Runs on Node's built-in SQLite (Node 22+); on Node 20 the suite skips itself.
 */

interface SqliteStatement {
    all(...params: unknown[]): Record<string, unknown>[];
    run(...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint };
}
interface SqliteDb {
    exec(sql: string): void;
    prepare(sql: string): SqliteStatement;
}

const MIGRATIONS = [
    "0001_init.sql",
    "0002_stars_and_leaderboard.sql",
    "0003_arcade_boards.sql",
    "0004_classrooms.sql",
    "0005_class_visual_mode.sql",
    "0006_apps.sql",
    "0007_class_rules_and_stats.sql",
    "0008_app_extras.sql",
    "0009_email_oauth_billing.sql",
];

async function openDatabase(): Promise<SqliteDb | null> {
    try {
        const sqliteSpecifier = "node:sqlite";
        const fsSpecifier = "node:fs";
        const sqlite = (await import(/* @vite-ignore */ sqliteSpecifier)) as {
            DatabaseSync: new (path: string) => SqliteDb;
        };
        const fs = (await import(/* @vite-ignore */ fsSpecifier)) as {
            readFileSync: (url: URL, enc: string) => string;
        };
        const database = new sqlite.DatabaseSync(":memory:");
        // D1 enforces foreign keys and cannot be told not to; SQLite needs asking.
        database.exec("PRAGMA foreign_keys = ON");
        for (const file of MIGRATIONS) {
            database.exec(
                fs.readFileSync(
                    new URL(`../migrations/${file}`, (import.meta as unknown as { url: string }).url),
                    "utf8",
                ),
            );
        }
        return database;
    } catch {
        return null;
    }
}

/** Statements that wrote at least one row, for the "a resend costs no writes" assertions. */
let writesRun = 0;

/** Enough of D1 for the whole Worker; see `classroom-api.test.ts` for the reasoning. */
function asD1(database: SqliteDb, refuse?: (sql: string) => Error | null): D1Database {
    const statement = (sql: string, params: unknown[] = []) => {
        const rows = () => {
            const failure = refuse?.(sql);
            if (failure) throw failure;
            const results = database.prepare(sql).all(...params);
            // `changes()` is the rows the last statement wrote; an upsert whose WHERE filtered it out
            // wrote none, and a SELECT leaves it at whatever came before, hence the test on the verb.
            if (/^\s*(INSERT|UPDATE|DELETE)/i.test(sql) && count("SELECT changes()") > 0) writesRun += 1;
            return results;
        };
        return {
            bind: (...next: unknown[]) => statement(sql, next),
            rows,
            all: async () => ({ results: rows(), success: true, meta: { rows_read: 0 } }),
            first: async () => rows()[0] ?? null,
            run: async () => ({ results: rows(), success: true, meta: {} }),
        };
    };
    return {
        prepare: (sql: string) => statement(sql),
        batch: async (statements: { rows: () => Record<string, unknown>[] }[]) => {
            database.exec("BEGIN");
            try {
                const results = statements.map(s => ({ results: s.rows(), success: true, meta: { rows_read: 0 } }));
                database.exec("COMMIT");
                return results;
            } catch (error) {
                database.exec("ROLLBACK");
                throw error;
            }
        },
    } as unknown as D1Database;
}

const sqlite = await openDatabase();

const PEPPER = "test-pepper-value-at-least-16-chars";
const PASSWORD = "correct-horse-battery";
const ORIGIN = "https://gitmastery.me";

function baseEnv(overrides: Partial<Env> = {}): Env {
    return {
        DB: asD1(sqlite!),
        PASSWORD_PEPPER: PEPPER,
        ALLOWED_ORIGINS: ORIGIN,
        SESSION_TTL_DAYS: "90",
        ...overrides,
    };
}

// Responses are checked field by field below, so their bodies are typed loosely.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

interface Reply {
    status: number;
    body: Json;
    headers: Headers;
}

interface CallOptions {
    token?: string;
    body?: unknown;
    /** Sent as is, for bodies that are not JSON. */
    raw?: string;
    env?: Env;
    origin?: string;
}

async function call(method: string, path: string, options: CallOptions = {}): Promise<Reply> {
    const headers: Record<string, string> = { "CF-Connecting-IP": "203.0.113.9" };
    if (options.token) headers.Authorization = `Bearer ${options.token}`;
    if (options.origin) headers.Origin = options.origin;
    let body: string | undefined;
    if (method === "GET") body = undefined;
    else if (options.raw !== undefined) body = options.raw;
    else if (options.body !== undefined) {
        body = JSON.stringify(options.body);
        headers["Content-Type"] = "application/json";
    }
    const response = await worker.fetch(
        new Request(`https://api.gitmastery.test${path}`, { method, headers, body }),
        options.env ?? baseEnv(),
    );
    const text = await response.text();
    return { status: response.status, body: text ? (JSON.parse(text) as Json) : null, headers: response.headers };
}

interface Account {
    id: number;
    username: string;
    token: string;
}

async function register(username: string): Promise<Account> {
    const reply = await call("POST", "/v1/auth/register", { body: { username, password: PASSWORD } });
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    const row = sqlite!.prepare("SELECT id FROM users WHERE username = ?1").all(username)[0];
    return { id: Number(row?.id), username, token: reply.body.token as string };
}

function count(sql: string, ...params: unknown[]): number {
    return Number(Object.values(sqlite!.prepare(sql).all(...params)[0] ?? { n: 0 })[0]);
}

function limiter(refuse: (key: string) => boolean, seen: string[] = []): RateLimit {
    return {
        limit: async ({ key }: { key: string }) => {
            seen.push(key);
            return { success: !refuse(key) };
        },
    } as unknown as RateLimit;
}

const EXAM = {
    passed: true,
    passedAt: "2026-12-01T10:00:00.000Z",
    bestSolved: 4,
    total: 4,
    attempts: 2,
    lastTaskIds: ["a", "b", "c", "d"],
};

const get = (account: Account, app: string) => call("GET", `/v1/extras/${app}`, { token: account.token });
const post = (account: Account, app: string, body: unknown, env?: Env) =>
    call("POST", `/v1/extras/${app}`, { token: account.token, body, env });

describe.skipIf(sqlite === null)("account extras through the Worker", () => {
    let ada: Account;
    let ben: Account;

    beforeAll(async () => {
        ada = await register("ada_extras");
        ben = await register("ben_extras");
    }, 30_000);

    beforeEach(() => {
        sqlite!.exec("DELETE FROM app_extras; DELETE FROM events; DELETE FROM level_stars; DELETE FROM app_progress;");
        writesRun = 0;
    });

    it("needs a session", async () => {
        expect((await call("GET", "/v1/extras/sql")).status).toBe(401);
        expect((await call("POST", "/v1/extras/sql", { body: {} })).status).toBe(401);
    });

    it("answers 404 for an app without extras and for other paths", async () => {
        expect((await get(ada, "nope")).status).toBe(404);
        expect((await get(ada, "__proto__")).status).toBe(404);
        expect((await call("GET", "/v1/extras/sql/more", { token: ada.token })).status).toBe(404);
        expect((await call("DELETE", "/v1/extras/sql", { token: ada.token })).status).toBe(404);
    });

    it("starts empty", async () => {
        const reply = await get(ada, "sql");
        expect(reply.status).toBe(200);
        expect(reply.body).toEqual({
            exams: {},
            certificates: { kept: [], issued: {} },
            shop: { owned: [] },
            arcade: {},
        });
    });

    it("stores what a device sends and answers with the merge", async () => {
        const reply = await post(ada, "sql", {
            exams: { beginner: EXAM },
            certificates: { kept: ["beginner"], issued: { beginner: "2026-12-02" } },
            shop: { owned: ["wide", "zebra"] },
            arcade: { "bug-hunt": { best: 80, plays: 3, paid: true } },
        });
        expect(reply.status, JSON.stringify(reply.body)).toBe(200);
        expect(reply.body.exams.beginner).toEqual(EXAM);
        expect(reply.body.certificates).toEqual({ kept: ["beginner"], issued: { beginner: "2026-12-02" } });
        expect(reply.body.shop.owned).toEqual(["zebra", "wide"]); // in the shop's own order
        expect(reply.body.arcade["bug-hunt"]).toEqual({ best: 80, plays: 3, paid: true });
        expect((await get(ada, "sql")).body).toEqual(reply.body);
        expect((await get(ben, "sql")).body.exams).toEqual({});
    });

    it("only ever grows: a second device with less changes nothing, one with more adds", async () => {
        await post(ada, "sql", {
            exams: { beginner: EXAM },
            shop: { owned: ["zebra", "dusk"] },
            arcade: { "bug-hunt": { best: 80, plays: 3, paid: true } },
        });
        const worse = await post(ada, "sql", {
            exams: { beginner: { ...EXAM, passed: false, bestSolved: 1, attempts: 1, passedAt: undefined } },
            shop: { owned: ["wide"] },
            arcade: { "bug-hunt": { best: 10, plays: 1, paid: false } },
        });
        expect(worse.body.exams.beginner.passed).toBe(true);
        expect(worse.body.exams.beginner.bestSolved).toBe(4);
        expect(worse.body.exams.beginner.passedAt).toBe(EXAM.passedAt);
        expect(worse.body.shop.owned).toEqual(["zebra", "wide", "dusk"]);
        expect(worse.body.arcade["bug-hunt"]).toEqual({ best: 80, plays: 3, paid: true });

        const better = await post(ada, "sql", {
            exams: { beginner: { ...EXAM, passedAt: "2026-11-30T08:00:00.000Z", attempts: 5 } },
            arcade: {
                "bug-hunt": { best: 95, plays: 2, paid: true },
                "clause-order": { best: 30, plays: 1, paid: true },
            },
        });
        expect(better.body.exams.beginner.passedAt).toBe("2026-11-30T08:00:00.000Z");
        expect(better.body.exams.beginner.attempts).toBe(5);
        expect(better.body.arcade["bug-hunt"]).toEqual({ best: 95, plays: 3, paid: true });
        expect(Object.keys(better.body.arcade).sort()).toEqual(["bug-hunt", "clause-order"]);
    });

    it("writes a row only when the sync adds something", async () => {
        const body = { exams: { beginner: EXAM }, shop: { owned: ["zebra"] } };
        await post(ada, "sql", body);
        expect(count("SELECT COUNT(*) FROM app_extras WHERE user_id = ?1", ada.id)).toBe(1);
        writesRun = 0;
        await post(ada, "sql", body);
        await post(ada, "sql", {});
        await get(ada, "sql");
        expect(writesRun).toBe(0);
    });

    it("keeps Git and SQL apart, and each account apart", async () => {
        await post(ada, "git", { exams: { pro: EXAM }, certificates: { kept: ["pro"] } });
        await post(ada, "sql", { exams: { beginner: EXAM } });
        expect(Object.keys((await get(ada, "git")).body.exams)).toEqual(["pro"]);
        expect(Object.keys((await get(ada, "sql")).body.exams)).toEqual(["beginner"]);
        expect((await get(ben, "git")).body.certificates.kept).toEqual([]);
    });

    it("drops ids it does not know and parts the app does not have, but refuses malformed ones", async () => {
        const reply = await post(ada, "git", {
            exams: { pro: EXAM, "sql-advanced": EXAM, __proto__: EXAM },
            shop: { owned: ["zebra"] },
            arcade: { "bug-hunt": { best: 1, plays: 1, paid: true } },
            somethingNew: 1,
        });
        expect(reply.status, JSON.stringify(reply.body)).toBe(200);
        expect(Object.keys(reply.body.exams)).toEqual(["pro"]);
        expect(reply.body.shop.owned).toEqual([]);
        expect(reply.body.arcade).toEqual({});

        for (const bad of [
            { exams: { pro: { ...EXAM, bestSolved: -1 } } },
            { exams: { pro: { ...EXAM, passed: "yes" } } },
            { exams: { pro: { ...EXAM, passedAt: "not a date" } } },
            { exams: { pro: { ...EXAM, lastTaskIds: Array(40).fill("x") } } },
            { exams: [] },
            { certificates: { kept: "pro" } },
            { certificates: { issued: { pro: 5 } } },
            { shop: { owned: [1] } },
        ]) {
            expect((await post(ada, "git", bad)).status, JSON.stringify(bad)).toBe(400);
        }
        expect((await post(ada, "git", [])).status).toBe(400);
        expect((await call("POST", "/v1/extras/git", { token: ada.token, raw: "{nope" })).status).toBe(400);
    });

    it("answers 413 for a body over the limit", async () => {
        const reply = await post(ada, "sql", { exams: {}, pad: "x".repeat(20_000) });
        expect(reply.status).toBe(413);
    });

    it("is covered by the per-account sync limit", async () => {
        const env = baseEnv({ RL_SYNC_USER: limiter(() => true) });
        expect((await post(ada, "sql", {}, env)).status).toBe(429);
    });

    it("goes with the account when it is deleted", async () => {
        const temp = await register("temp_extras");
        await post(temp, "sql", { shop: { owned: ["zebra"] } });
        expect(count("SELECT COUNT(*) FROM app_extras WHERE user_id = ?1", temp.id)).toBe(1);
        const reply = await call("DELETE", "/v1/account", { token: temp.token, body: { password: PASSWORD } });
        expect(reply.status).toBe(204);
        expect(count("SELECT COUNT(*) FROM app_extras WHERE user_id = ?1", temp.id)).toBe(0);
    });

    it("resetting Git forgets the exam results but keeps the certificates; resetting SQL touches nothing", async () => {
        await post(ada, "git", {
            exams: { pro: EXAM },
            certificates: { kept: ["pro"], issued: { pro: "2026-12-02" } },
        });
        await post(ada, "sql", { exams: { beginner: EXAM }, shop: { owned: ["zebra"] } });

        await call("POST", "/v1/apps/sql/reset", { token: ada.token });
        expect((await get(ada, "sql")).body.exams.beginner).toEqual(EXAM);

        expect((await call("POST", "/v1/account/reset", { token: ada.token })).status).toBe(200);
        const git = (await get(ada, "git")).body;
        expect(git.exams).toEqual({});
        expect(git.certificates).toEqual({ kept: ["pro"], issued: { pro: "2026-12-02" } });
        expect((await get(ada, "sql")).body.exams.beginner).toEqual(EXAM);
    });
});
