import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import worker from "../src/index";
import type { Env } from "../src/types";

/**
 * Class rules (hints, query builder, per-level deadlines) and class statistics (how a level's first
 * completion went, and the attempts at unsolved levels) for SQL classes, migration 0007, end to end
 * with the harness of `classroom-apps.test.ts`.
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

async function openDatabase(files: string[] = MIGRATIONS): Promise<SqliteDb | null> {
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
        for (const file of files) {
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

/** How many statements the Worker has run, for the "no query per member" assertion. */
let statementsRun = 0;

/**
 * Enough of D1 for the whole Worker.
 *
 * Every call runs the statement to completion with `all()`, as D1 does even for `first()`. `batch()`
 * is synchronous inside BEGIN/COMMIT, so nothing can interleave with it and a failing statement
 * rolls back the ones before it, which is the property `createUser` and `commitBatch` rely on.
 * Values D1 would refuse to bind (undefined) throw here too.
 */
function asD1(database: SqliteDb, refuse?: (sql: string) => Error | null): D1Database {
    const statement = (sql: string, params: unknown[] = []) => {
        const rows = () => {
            const failure = refuse?.(sql);
            if (failure) throw failure;
            statementsRun += 1;
            return database.prepare(sql).all(...params);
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
    ip?: string;
    origin?: string;
}

async function call(method: string, path: string, options: CallOptions = {}): Promise<Reply> {
    const headers: Record<string, string> = { "CF-Connecting-IP": options.ip ?? "203.0.113.7" };
    if (options.token) headers.Authorization = `Bearer ${options.token}`;
    if (options.origin) headers.Origin = options.origin;
    // A GET cannot carry a body; the routes that are GETs never read one.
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
    /** The registration response, for the assertions about it. */
    registered: Json;
}

async function register(username: string, role?: unknown): Promise<Account> {
    const body: Record<string, unknown> = { username, password: PASSWORD };
    if (role !== undefined) body.role = role;
    const reply = await call("POST", "/v1/auth/register", { body });
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    return { id: userId(username), username, token: reply.body.token as string, registered: reply.body };
}

function userId(username: string): number {
    const row = sqlite!.prepare("SELECT id FROM users WHERE username = ?1").all(username)[0];
    return Number(row?.id);
}

function count(sql: string, ...params: unknown[]): number {
    return Number(Object.values(sqlite!.prepare(sql).all(...params)[0] ?? { n: 0 })[0]);
}

const SQL = "?app=sql";
const T1 = "2026-03-02T09:00:00.000Z";

describe.skipIf(sqlite === null)("rules and statistics of SQL classes", () => {
    let teacher: Account;
    let anna: Account;
    let bob: Account;

    beforeAll(async () => {
        teacher = await register("Frau_Rules", "teacher");
        anna = await register("anna_r", "student");
        bob = await register("bob_r", "student");
    }, 30_000);

    beforeEach(() => {
        sqlite!.exec(`DELETE FROM classes;
                      DELETE FROM app_progress;
                      DELETE FROM app_cursor;
                      DELETE FROM app_attempts;`);
    });

    async function newClass(input: Record<string, unknown> = {}) {
        const reply = await call("POST", `/v1/classes${SQL}`, {
            token: teacher.token,
            body: { name: "SQL 9a", ...input },
        });
        expect(reply.status, JSON.stringify(reply.body)).toBe(201);
        return reply.body.class as Json;
    }

    const update = (id: number, body: unknown) =>
        call("POST", `/v1/classes/${id}${SQL}`, { token: teacher.token, body });
    const view = (account: Account, id: number, query = SQL) =>
        call("GET", `/v1/classes/${id}${query}`, { token: account.token });
    const join = (account: Account, code: string) =>
        call("POST", `/v1/classes/join${SQL}`, { token: account.token, body: { code } });
    const attempt = (account: Account, body: unknown) =>
        call("POST", "/v1/apps/sql/attempt", { token: account.token, body });

    describe("rules", () => {
        it("answers the defaults on a new class, and nothing on a Git class", async () => {
            const sql = await newClass();
            expect(sql.rules).toEqual({ hints: "on", builder: true, levels: {} });

            const git = await call("POST", "/v1/classes", {
                token: teacher.token,
                body: { name: "Git", levels: ["intro/1"] },
            });
            expect(git.status).toBe(201);
            expect(git.body.class).not.toHaveProperty("rules");
        });

        it("stores class-wide and per-level rules, and the student sees them", async () => {
            const sql = await newClass({ levels: ["select-all", "pick-columns"] });
            const reply = await update(sql.id, {
                rules: {
                    hints: "after",
                    builder: false,
                    levels: {
                        "select-all": { dueAt: T1, hints: "off" },
                        "pick-columns": { dueAt: null, hints: null },
                    },
                },
            });
            expect(reply.status, JSON.stringify(reply.body)).toBe(200);
            const rules = {
                hints: "after",
                builder: false,
                // An entry that overrides nothing is not stored.
                levels: { "select-all": { dueAt: T1, hints: "off" } },
            };
            expect(reply.body.class.rules).toEqual(rules);
            expect(
                JSON.parse(String(sqlite!.prepare("SELECT rules FROM classes WHERE id = ?1").all(sql.id)[0]!.rules)),
            ).toEqual({
                hints: "after",
                builder: false,
                levels: { "select-all": { dueAt: Date.parse(T1) / 1000, hints: "off" } },
            });

            expect((await join(anna, sql.code)).body.class.rules).toEqual(rules);
            expect((await view(anna, sql.id)).body.class.rules).toEqual(rules);
            const list = await call("GET", `/v1/classes${SQL}`, { token: anna.token });
            expect(list.body.joined[0].rules).toEqual(rules);
        });

        it("leaves the rules alone when a change does not name them", async () => {
            const sql = await newClass({ rules: { hints: "off" } });
            expect(sql.rules.hints).toBe("off");
            const reply = await update(sql.id, { name: "Renamed" });
            expect(reply.body.class.rules.hints).toBe("off");
        });

        it.each([
            ["a policy that does not exist", { hints: "sometimes" }],
            ["a builder that is not a switch", { builder: "no" }],
            ["a level not in the catalog", { levels: { "no-such-level": { hints: "off" } } }],
            ["a Git level", { levels: { "intro/1": { hints: "off" } } }],
            ["an unreadable deadline", { levels: { "select-all": { dueAt: "soon" } } }],
            ["a deadline before 2020", { levels: { "select-all": { dueAt: "2019-12-31T00:00:00Z" } } }],
        ])("refuses %s", async (_name, rules) => {
            const sql = await newClass();
            const reply = await update(sql.id, { rules });
            expect(reply.status).toBe(400);
            expect(reply.body.error).toBe("invalid_rules");
        });

        it("refuses rules that are not an object as malformed", async () => {
            const sql = await newClass();
            expect((await update(sql.id, { rules: "strict" })).body.error).toBe("malformed");
        });
    });

    describe("statistics", () => {
        it("keeps how the first completion went, and a replay does not overwrite it", async () => {
            const sql = await newClass({ levels: ["select-all", "pick-columns"] });
            await join(anna, sql.code);

            const first = await call("POST", "/v1/apps/sql/sync", {
                token: anna.token,
                body: {
                    levels: [{ id: "select-all", stars: 1, at: T1, mistakes: 4, wrong: 2, hinted: true, seconds: 300 }],
                },
            });
            expect(first.status, JSON.stringify(first.body)).toBe(200);
            // The player's own state is unchanged in shape.
            expect(first.body.levels["select-all"]).toEqual({ stars: 1, at: T1 });

            await call("POST", "/v1/apps/sql/sync", {
                token: anna.token,
                body: {
                    levels: [
                        {
                            id: "select-all",
                            stars: 3,
                            at: "2026-03-05T09:00:00Z",
                            mistakes: 0,
                            wrong: 0,
                            hinted: false,
                            seconds: 20,
                        },
                    ],
                },
            });

            const member = (await view(teacher, sql.id)).body.class.members[0];
            expect(member.completed["select-all"]).toEqual({
                at: T1,
                stars: 3,
                mistakes: 4,
                wrong: 2,
                hinted: true,
                seconds: 300,
            });
        });

        it("fills in statistics for a completion first synced without them", async () => {
            const sql = await newClass();
            await join(anna, sql.code);
            await call("POST", "/v1/apps/sql/sync", {
                token: anna.token,
                body: { levels: [{ id: "select-all", stars: 2, at: T1 }] },
            });
            let member = (await view(teacher, sql.id)).body.class.members[0];
            expect(member.completed["select-all"]).toEqual({ at: T1, stars: 2 });

            await call("POST", "/v1/apps/sql/sync", {
                token: anna.token,
                body: {
                    levels: [{ id: "select-all", stars: 2, at: T1, mistakes: 1, wrong: 0, hinted: false, seconds: 90 }],
                },
            });
            member = (await view(teacher, sql.id)).body.class.members[0];
            expect(member.completed["select-all"]).toMatchObject({ mistakes: 1, seconds: 90, hinted: false });
        });

        it("refuses statistics of the wrong type, and clamps absurd ones", async () => {
            const bad = await call("POST", "/v1/apps/sql/sync", {
                token: anna.token,
                body: { levels: [{ id: "select-all", stars: 2, at: T1, mistakes: -1 }] },
            });
            expect(bad.status).toBe(400);
            const sql = await newClass();
            await join(bob, sql.code);
            await call("POST", "/v1/apps/sql/sync", {
                token: bob.token,
                body: { levels: [{ id: "select-all", stars: 1, at: T1, mistakes: 1e9, seconds: 1e9 }] },
            });
            const row = sqlite!.prepare("SELECT mistakes, seconds FROM app_progress WHERE user_id = ?1").all(bob.id)[0];
            expect(row).toEqual({ mistakes: 9999, seconds: 86400 });
        });

        it("shows attempts at unsolved class levels, counters only growing", async () => {
            const sql = await newClass({ levels: ["select-all", "pick-columns"] });
            await join(anna, sql.code);

            const started = "2026-03-02T08:50:00.000Z";
            expect(
                (
                    await attempt(anna, {
                        level: "pick-columns",
                        mistakes: 3,
                        wrong: 1,
                        hinted: false,
                        startedAt: started,
                    })
                ).status,
            ).toBe(204);
            // An older report arriving late lowers nothing.
            await attempt(anna, { level: "pick-columns", mistakes: 1, wrong: 0, hinted: true, startedAt: T1 });

            const member = (await view(teacher, sql.id)).body.class.members[0];
            expect(member.attempts["pick-columns"]).toMatchObject({
                mistakes: 3,
                wrong: 1,
                hinted: true,
                startedAt: started,
            });
        });

        it("writes nothing for a learner outside any class, or for a level the class does not follow", async () => {
            expect((await attempt(bob, { level: "select-all", mistakes: 1, startedAt: T1 })).status).toBe(204);
            const sql = await newClass({ levels: ["select-all"] });
            await join(bob, sql.code);
            expect((await attempt(bob, { level: "pick-columns", mistakes: 1, startedAt: T1 })).status).toBe(204);
            expect(count("SELECT COUNT(*) FROM app_attempts")).toBe(0);

            await attempt(bob, { level: "select-all", mistakes: 1, startedAt: T1 });
            expect(count("SELECT COUNT(*) FROM app_attempts")).toBe(1);
        });

        it("drops an attempt from the dashboard once the level is completed", async () => {
            const sql = await newClass();
            await join(anna, sql.code);
            await attempt(anna, { level: "select-all", mistakes: 2, startedAt: T1 });
            await call("POST", "/v1/apps/sql/sync", {
                token: anna.token,
                body: { levels: [{ id: "select-all", stars: 2, at: T1 }] },
            });
            const member = (await view(teacher, sql.id)).body.class.members[0];
            expect(member.attempts).toBeUndefined();
            expect(member.completed["select-all"]).toBeDefined();
        });

        it("refuses malformed attempts and unknown levels", async () => {
            for (const body of [
                { level: "no-such-level", startedAt: T1 },
                { level: "select-all" },
                { level: "select-all", startedAt: T1, hinted: "yes" },
                [],
            ]) {
                expect((await attempt(anna, body)).status).toBe(400);
            }
        });

        it("forgets attempts when the app's progress is reset", async () => {
            const sql = await newClass();
            await join(anna, sql.code);
            await attempt(anna, { level: "select-all", mistakes: 2, startedAt: T1 });
            await call("POST", "/v1/apps/sql/reset", { token: anna.token });
            expect(count("SELECT COUNT(*) FROM app_attempts WHERE user_id = ?1", anna.id)).toBe(0);
        });
    });
});
