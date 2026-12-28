import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { SQL_COURSES, SQL_SECOND_WAVE, SQL_STAGES } from "../src/catalogs/sql";
import worker from "../src/index";
import { resetLeaderboardCache } from "../src/leaderboard";
import type { Env } from "../src/types";

/**
 * `GET /v1/apps/:app/leaderboard` end to end: real requests through the Worker's exported fetch
 * handler, against every migration applied to an in-memory SQLite (the harness of `apps-api.test.ts`).
 *
 * Runs on Node's built-in SQLite, which exists from Node 22; on Node 20 the suite skips itself.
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

const BOARD = "/v1/apps/sql/leaderboard";
const AT = "2026-11-30T09:15:00.000Z";

const sync = (account: Account, levels: { id: string; stars: number }[]) =>
    call("POST", "/v1/apps/sql/sync", { token: account.token, body: { levels: levels.map(l => ({ ...l, at: AT })) } });

describe.skipIf(sqlite === null)("the SQL leaderboard through the Worker", () => {
    let ada: Account;
    let ben: Account;
    let cleo: Account;

    beforeAll(async () => {
        ada = await register("ada_board");
        ben = await register("ben_board");
        cleo = await register("cleo_board");
    }, 30_000);

    beforeEach(() => {
        sqlite!.exec(`DELETE FROM app_progress; DELETE FROM events; UPDATE users SET leaderboard_hidden = 0;`);
        resetLeaderboardCache();
    });

    it("is public, and empty before anyone has played", async () => {
        const reply = await call("GET", BOARD);
        expect(reply.status).toBe(200);
        expect(reply.body).toMatchObject({ app: "sql", top: [], total: 0, me: null });
    });

    it("ranks by points: 10 a level, 5 more for three stars", async () => {
        await sync(ada, [
            { id: "select-all", stars: 3 },
            { id: "pick-columns", stars: 1 },
        ]); // 15 + 10
        await sync(ben, [{ id: "select-all", stars: 2 }]); // 10
        await sync(cleo, [
            { id: "select-all", stars: 3 },
            { id: "where", stars: 3 },
        ]); // 30

        const reply = await call("GET", BOARD);
        expect(reply.body.top.map((e: Json) => [e.rank, e.username, e.score, e.levels])).toEqual([
            [1, "cleo_board", 30, 2],
            [2, "ada_board", 25, 2],
            [3, "ben_board", 10, 1],
        ]);
        expect(reply.body.total).toBe(3);
        // Nothing of the arcade or of Git leaks into this board.
        expect(reply.body).not.toHaveProperty("arcade");
    });

    it("shows each listed player's achievements, and a profile for the dialog", async () => {
        await sync(ada, [{ id: "select-all", stars: 3 }]);
        const reply = await call("GET", BOARD);
        expect(reply.body.top[0].achievements).toEqual(["first-query", "flawless"]);
        expect(reply.body.profiles.ada_board).toMatchObject({
            score: 15,
            levels: 1,
            achievements: ["first-query", "flawless"],
        });
    });

    it("keeps a badge earned before the second wave, going by when the levels were done", async () => {
        const older = (SQL_COURSES.beginner ?? [])
            .flatMap(stage => SQL_STAGES[stage] ?? [])
            .filter(id => !SQL_SECOND_WAVE.levels.includes(id));
        // Written as stored rows: one of the two days is still ahead, and a sync would not take it.
        const insert = sqlite!.prepare(
            `INSERT INTO app_progress (user_id, app, level_id, stars, completed_at) VALUES (?1, 'sql', ?2, 1, ?3)`,
        );
        const wave = Date.parse(SQL_SECOND_WAVE.since) / 1000;
        for (const id of older) {
            insert.run(ada.id, id, wave - 1);
            insert.run(ben.id, id, wave);
        }

        const reply = await call("GET", BOARD);
        expect(reply.body.profiles.ada_board.achievements).toContain("beginner-course");
        expect(reply.body.profiles.ben_board.achievements).not.toContain("beginner-course");
    });

    it("ignores Git's ledger: a Git score does not put anyone on the SQL board", async () => {
        const played = await call("POST", "/v1/sync", {
            token: ben.token,
            body: { events: [{ kind: "level", stage: "intro", level: 1, at: new Date().toISOString() }] },
        });
        expect(played.status).toBe(200);
        const reply = await call("GET", BOARD);
        expect(reply.body.top).toEqual([]);
    });

    it("adds the caller's own live standing when a token is sent", async () => {
        await sync(ada, [{ id: "select-all", stars: 3 }]);
        await sync(ben, [{ id: "select-all", stars: 1 }]);
        await call("GET", BOARD); // fills the cache

        // Cleo plays after the snapshot was cached: her own row counts at once.
        await sync(cleo, [
            { id: "select-all", stars: 3 },
            { id: "where", stars: 3 },
        ]);
        const reply = await call("GET", BOARD, { token: cleo.token });
        expect(reply.body.me).toEqual({ score: 30, levels: 2, hidden: false, rank: 1 });
        expect(reply.body.top.map((e: Json) => e.username)).not.toContain("cleo_board");
    });

    it("leaves out an account that hid itself, with the same switch Git uses", async () => {
        await sync(ada, [{ id: "select-all", stars: 3 }]);
        await sync(ben, [{ id: "select-all", stars: 3 }]);
        const hide = await call("POST", "/v1/account/leaderboard", { token: ada.token, body: { hidden: true } });
        expect(hide.status).toBe(200);
        resetLeaderboardCache();

        const reply = await call("GET", BOARD, { token: ada.token });
        expect(reply.body.top.map((e: Json) => e.username)).toEqual(["ben_board"]);
        expect(reply.body.total).toBe(1);
        expect(reply.body.me).toMatchObject({ hidden: true, rank: null });
    });

    it("ties go to whoever got there first", async () => {
        await call("POST", "/v1/apps/sql/sync", {
            token: ben.token,
            body: { levels: [{ id: "select-all", stars: 3, at: "2026-12-02T10:00:00.000Z" }] },
        });
        await call("POST", "/v1/apps/sql/sync", {
            token: ada.token,
            body: { levels: [{ id: "select-all", stars: 3, at: "2026-12-01T10:00:00.000Z" }] },
        });
        const reply = await call("GET", BOARD);
        expect(reply.body.top.map((e: Json) => [e.rank, e.username])).toEqual([
            [1, "ada_board"],
            [1, "ben_board"],
        ]);
    });

    it("does not answer for Git or for an app that does not exist", async () => {
        for (const app of ["git", "cobol", "__proto__"]) {
            const reply = await call("GET", `/v1/apps/${app}/leaderboard`);
            expect(reply.status, app).toBe(404);
        }
    });

    it("is rate limited per address like Git's board", async () => {
        const env = baseEnv({ RL_LEADERBOARD_IP: { limit: async () => ({ success: false }) } as unknown as RateLimit });
        const reply = await call("GET", BOARD, { env });
        expect(reply.status).toBe(429);
    });

    it("serves the cached board without asking the database again", async () => {
        await sync(ada, [{ id: "select-all", stars: 3 }]);
        await call("GET", BOARD);
        const failing = baseEnv({
            DB: asD1(sqlite!, sql => (/WITH totals/.test(sql) ? new Error("quota") : null)),
            LEADERBOARD_TTL_SECONDS: "60",
        });
        // Inside the cache window the (now failing) database is not asked at all.
        const reply = await call("GET", BOARD, { env: failing });
        expect(reply.status).toBe(200);
        expect(reply.body.top).toHaveLength(1);
    });
});
