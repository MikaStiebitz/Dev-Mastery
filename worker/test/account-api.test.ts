import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import worker from "../src/index";
import { LEVEL_COINS, STAGE_LEVELS, seasonalCoinMultiplierAt, totalLevelCount } from "../src/catalog";
import { resetLeaderboardCache } from "../src/leaderboard";
import { commitBatch } from "../src/db";
import { MAX_UNKNOWN_ROWS, foldEvents, maxLedgerRows } from "../src/ledger";
import type { Env } from "../src/types";
import { MAX_BODY_BYTES, MAX_EVENTS_PER_SYNC } from "../src/validate";

/**
 * The account itself, end to end: signing up, signing in, sessions, Git's sync, the account settings
 * and deleting the account, as real requests through the Worker's exported fetch handler against
 * every migration applied to an in-memory SQLite.
 *
 * The other suites reach these routes only on the way to something else (a class, another app's
 * progress). This one is about what they promise on their own: who may do what, what an attacker
 * with a token or a script can spend, and that every refusal is the same small JSON body.
 *
 * Runs on Node's built-in SQLite, which exists from Node 22; on Node 20 the suite skips itself, like
 * `classroom-api.test.ts`, whose harness this copies.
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

/** Statements that wrote at least one row. */
let writesRun = 0;

/** Enough of D1 for the whole Worker; see `classroom-api.test.ts` for the reasoning. */
function asD1(database: SqliteDb, refuse?: (sql: string) => Error | null): D1Database {
    const statement = (sql: string, params: unknown[] = []) => {
        const rows = () => {
            const failure = refuse?.(sql);
            if (failure) throw failure;
            const results = database.prepare(sql).all(...params);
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
    let parsed: Json = null;
    if (text) {
        try {
            parsed = JSON.parse(text) as Json;
        } catch {
            parsed = { unparsable: text };
        }
    }
    return { status: response.status, body: parsed, headers: response.headers };
}

interface Account {
    id: number;
    username: string;
    token: string;
}

async function register(username: string, password = PASSWORD): Promise<Account> {
    const reply = await call("POST", "/v1/auth/register", { body: { username, password } });
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    const row = sqlite!.prepare("SELECT id FROM users WHERE username = ?1").all(username)[0];
    return { id: Number(row?.id), username, token: reply.body.token as string };
}

const login = (username: string, password = PASSWORD, env?: Env) =>
    call("POST", "/v1/auth/login", { body: { username, password }, env });

function count(sql: string, ...params: unknown[]): number {
    return Number(Object.values(sqlite!.prepare(sql).all(...params)[0] ?? { n: 0 })[0]);
}

/** A rate-limit binding that refuses the keys `refuse` picks, and remembers every key it was asked. */
function limiter(refuse: (key: string) => boolean, seen: string[] = []): RateLimit {
    return {
        limit: async ({ key }: { key: string }) => {
            seen.push(key);
            return { success: !refuse(key) };
        },
    } as unknown as RateLimit;
}

const NOW = () => new Date().toISOString();
/** What a level pays right now: the base, doubled while a seasonal event runs. */
const levelCoins = () => LEVEL_COINS * seasonalCoinMultiplierAt(Date.now());
const levelEvent = (stage: string, level: number) => ({ kind: "level", stage, level, at: NOW() });
const sync = (account: Account, body: unknown, env?: Env) =>
    call("POST", "/v1/sync", { token: account.token, body, env });
/** Sends more events than one request takes the way the game does: batch after batch. */
const syncInBatches = async (account: Account, events: unknown[]) => {
    const accepted: string[] = [];
    let body: Json = null;
    for (let i = 0; i < events.length; i += MAX_EVENTS_PER_SYNC) {
        ({ body } = await sync(account, { events: events.slice(i, i + MAX_EVENTS_PER_SYNC) }));
        accepted.push(...body.accepted);
    }
    return { accepted, body };
};

describe.skipIf(sqlite === null)("the account routes through the Worker", () => {
    let ada: Account;
    let ben: Account;

    // Registration runs real PBKDF2, so the two regulars are made once and their rows cleared per test.
    beforeAll(async () => {
        ada = await register("ada_account");
        ben = await register("ben_account");
    }, 30_000);

    beforeEach(() => {
        sqlite!.exec(`DELETE FROM events;
                      DELETE FROM level_stars;
                      DELETE FROM minigame_best;
                      DELETE FROM login_attempts;
                      UPDATE users SET leaderboard_hidden = 0, suspicion = 0;
                      UPDATE cursor SET stage = 'intro', level = 1, updated_at = unixepoch();`);
        resetLeaderboardCache();
        writesRun = 0;
    });

    describe("signing up", () => {
        it("answers a token, the name, the role and an empty save, and stores neither secret", async () => {
            const reply = await call("POST", "/v1/auth/register", {
                body: { username: "Grace_Hopper", password: PASSWORD },
            });
            expect(reply.status).toBe(201);
            expect(reply.body).toMatchObject({ username: "Grace_Hopper", role: "student" });
            expect(reply.body.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
            expect(Date.parse(reply.body.expiresAt)).toBeGreaterThan(Date.now() + 89 * 24 * 3600 * 1000);
            expect(reply.body.state).toMatchObject({ score: 0, coins: 0, completedLevels: {} });

            const stored = JSON.stringify([
                sqlite!.prepare("SELECT * FROM users WHERE username = 'Grace_Hopper'").all(),
                sqlite!.prepare("SELECT * FROM sessions").all(),
            ]);
            expect(stored).not.toContain(PASSWORD);
            expect(stored).not.toContain(reply.body.token);
        });

        it("refuses a name that is somebody else's in another spelling", async () => {
            for (const username of ["ADA_ACCOUNT", "ada-account", "AdaAccount", "a_d_a_account"]) {
                const reply = await call("POST", "/v1/auth/register", { body: { username, password: PASSWORD } });
                expect(reply.status, username).toBe(409);
                expect(reply.body).toEqual({ error: "username_taken" });
            }
        });

        it("says what is wrong with a name, a password, a role or a body", async () => {
            const post = (body: unknown) => call("POST", "/v1/auth/register", { body });
            expect((await post({ username: "ab", password: PASSWORD })).body).toEqual({
                error: "invalid_username",
                reason: "too_short",
            });
            expect((await post({ username: "admin", password: PASSWORD })).body).toEqual({
                error: "invalid_username",
                reason: "reserved",
            });
            for (const password of ["short", "password123", "aaaaaaaaaaaa", 12345678, null, "x".repeat(257)]) {
                const reply = await post({ username: "new_person", password });
                expect(reply.status, String(password)).toBe(400);
                expect(reply.body).toEqual({ error: "weak_password" });
            }
            expect((await post({ username: "new_person", password: PASSWORD, role: "admin" })).body).toEqual({
                error: "malformed",
            });
            expect((await post([])).status).toBe(400);
            expect((await call("POST", "/v1/auth/register", { raw: "{not json" })).body).toEqual({
                error: "malformed",
            });
            expect(count("SELECT COUNT(*) FROM users WHERE username = 'new_person'")).toBe(0);
        });
    });

    describe("signing in", () => {
        it("answers a fresh token for the right password, in any spelling of the name", async () => {
            const reply = await login("ADA-account");
            expect(reply.status).toBe(200);
            expect(reply.body.username).toBe("ada_account");
            expect(reply.body.token).not.toBe(ada.token);
            expect((await call("GET", "/v1/state", { token: reply.body.token })).status).toBe(200);
        });

        it("answers a wrong password and an unknown name with the same refusal", async () => {
            const wrong = await login("ada_account", "not-the-password");
            const unknown = await login("nobody_here", "not-the-password");
            expect(wrong.status).toBe(401);
            expect(unknown.status).toBe(401);
            expect(wrong.body).toEqual({ error: "invalid_credentials" });
            expect(unknown.body).toEqual(wrong.body);
            for (const body of [{}, { username: "ada_account" }, { username: 7, password: PASSWORD }, "text"]) {
                expect((await call("POST", "/v1/auth/login", { body })).status).toBeLessThan(500);
            }
        });

        // The word lists and the reserved names grow, and an account made before a name was added
        // keeps that name. Signing in must look the account up, not judge its name again.
        it("lets an account in whose name the rules for new names refuse today", async () => {
            const holder = await register("holder_one");
            for (const [username, key] of [
                ["Mastery", "mastery"],
                ["Support", "support"],
            ]) {
                sqlite!
                    .prepare("UPDATE users SET username = ?1, username_key = ?2 WHERE id = ?3")
                    .run(username, key, holder.id);
                const check = await call("POST", "/v1/auth/check-username", { body: { username } });
                expect(check.body).toEqual({ available: false, reason: "reserved" });

                const reply = await login(username!);
                expect(reply.status, JSON.stringify(reply.body)).toBe(200);
                expect(reply.body.username).toBe(username);
            }
            // The shape still decides what can be a name at all.
            expect((await login("no spaces!")).status).toBe(401);
            expect((await login("x")).status).toBe(401);
        });

        it("locks a name after eight failures, for the right password and for unknown names too", async () => {
            for (let attempt = 0; attempt < 8; attempt++) {
                expect((await login("ben_account", `wrong-password-${attempt}`)).status).toBe(401);
                expect((await login("ghost_account", `wrong-password-${attempt}`)).status).toBe(401);
            }
            for (const username of ["ben_account", "ghost_account"]) {
                const locked = await login(username);
                expect(locked.status, username).toBe(429);
                expect(locked.body).toEqual({ error: "rate_limited" });
                expect(Number(locked.headers.get("Retry-After"))).toBeGreaterThan(0);
            }
            // Somebody else's failures lock nobody else out.
            expect((await login("ada_account")).status).toBe(200);
        });

        it("forgets earlier failures once the right password is given", async () => {
            for (let attempt = 0; attempt < 5; attempt++) await login("ada_account", "wrong-password");
            expect((await login("ada_account")).status).toBe(200);
            expect(count("SELECT COUNT(*) FROM login_attempts")).toBe(0);
        });

        it("asks the per-name and the per-address limiter, and refuses when either does", async () => {
            const seen: string[] = [];
            const env = baseEnv({ RL_LOGIN_USER: limiter(() => false, seen), RL_LOGIN_IP: limiter(() => true, seen) });
            const reply = await login("Ada_Account", PASSWORD, env);
            expect(reply.status).toBe(429);
            expect(reply.headers.get("Retry-After")).toBe("60");
            expect(seen.sort()).toEqual(["login:adaaccount", "login:ip:203.0.113.9"]);
        });
    });

    describe("sessions", () => {
        it("refuses a missing, an empty, an oversized and an unknown token alike", async () => {
            for (const token of [undefined, "x".repeat(300), "definitely-not-a-session-token"]) {
                const reply = await call("GET", "/v1/state", { token });
                expect(reply.status).toBe(401);
                expect(reply.body).toEqual({ error: "unauthorized" });
            }
        });

        it("signs out the one device and leaves the others signed in", async () => {
            const phone = (await login("ada_account")).body.token as string;
            expect((await call("POST", "/v1/auth/logout", { token: phone })).status).toBe(204);
            expect((await call("GET", "/v1/state", { token: phone })).status).toBe(401);
            expect((await call("GET", "/v1/state", { token: ada.token })).status).toBe(200);
        });

        it("signs every device out on a password change, and only the new password signs in", async () => {
            const carl = await register("carl_account");
            const second = (await login("carl_account")).body.token as string;

            const weak = await call("POST", "/v1/account/password", {
                token: carl.token,
                body: { newPassword: "password" },
            });
            expect(weak.body).toEqual({ error: "weak_password" });

            const changed = await call("POST", "/v1/account/password", {
                token: carl.token,
                body: { newPassword: "a-brand-new-passphrase" },
            });
            expect(changed.status).toBe(204);
            expect((await call("GET", "/v1/state", { token: carl.token })).status).toBe(401);
            expect((await call("GET", "/v1/state", { token: second })).status).toBe(401);
            expect((await login("carl_account")).status).toBe(401);
            expect((await login("carl_account", "a-brand-new-passphrase")).status).toBe(200);
        });
    });

    describe("syncing Git's progress", () => {
        it("prices a level itself and ignores every number the client sends along", async () => {
            const reply = await sync(ada, {
                events: [{ ...levelEvent("intro", 1), coins: 999_999, score: 999_999, key: "level:intro:2" }],
                coins: 999_999,
                score: 999_999,
            });
            expect(reply.status).toBe(200);
            expect(reply.body.accepted).toEqual(["level:intro:1"]);
            // Coins are doubled while a seasonal event runs; score never is.
            expect(reply.body.state).toMatchObject({ coins: levelCoins(), completedLevels: { intro: [1] } });
            expect(reply.body.state.score).toBe(10);
        });

        it("keeps one account's progress out of another's", async () => {
            await sync(ada, { events: [levelEvent("intro", 1), levelEvent("intro", 2)] });
            const other = await call("GET", "/v1/state", { token: ben.token });
            expect(other.body.username).toBe("ben_account");
            expect(other.body.state).toMatchObject({ score: 0, coins: 0, completedLevels: {} });
            expect(count("SELECT COUNT(*) FROM events WHERE user_id = ?1", ben.id)).toBe(0);
        });

        it("tells a body that is not JSON from one that is too large", async () => {
            for (const raw of ["", "{events:", "<html>"]) {
                const reply = await call("POST", "/v1/sync", { token: ada.token, raw });
                expect(reply.status, raw).toBe(400);
                expect(reply.body).toEqual({ error: "malformed" });
            }
            const large = await call("POST", "/v1/sync", {
                token: ada.token,
                raw: JSON.stringify({ events: [], padding: "x".repeat(MAX_BODY_BYTES) }),
            });
            expect(large.status).toBe(413);
            expect(large.body).toEqual({ error: "payload_too_large" });

            for (const body of [null, [], { events: "all" }, { events: new Array(MAX_EVENTS_PER_SYNC + 1).fill({}) }]) {
                const reply = await sync(ada, body);
                expect(reply.status).toBe(400);
                expect(reply.body).toEqual({ error: "malformed" });
            }
        });

        // A level the site shipped before this Worker heard of it is kept at no reward. Without a
        // bound that would let one account grow its ledger, which every one of its syncs and every
        // leaderboard refresh reads whole, as far as it likes.
        it("keeps only so many rows for content it does not know, however often it is asked", async () => {
            const invented = (batch: number) =>
                Array.from({ length: MAX_EVENTS_PER_SYNC }, (_, i) => levelEvent(`invented-${batch}`, i + 1));

            const first = await sync(ada, { events: [levelEvent("intro", 1), ...invented(1).slice(1)] });
            expect(first.status).toBe(200);
            expect(first.body.accepted).toHaveLength(MAX_EVENTS_PER_SYNC);

            for (let batch = 2; batch <= 4; batch++) {
                const reply = await sync(ada, { events: invented(batch) });
                expect(reply.status).toBe(200);
                for (const rejection of reply.body.rejected) expect(rejection.reason).toBe("unknown_subject");
            }
            expect(count("SELECT COUNT(*) FROM events WHERE user_id = ?1 AND score_delta = 0", ada.id)).toBe(
                MAX_UNKNOWN_ROWS,
            );

            // Real levels are still banked, and paid, whatever else the account holds.
            const real = await sync(ada, { events: [levelEvent("intro", 2)] });
            expect(real.body.accepted).toEqual(["level:intro:2"]);
            expect(real.body.state.coins).toBe(2 * levelCoins());
        });

        // Counting in the Worker is not enough on its own: requests that arrive together all read
        // the ledger before any of them has written. The INSERT counts again, so the bound holds.
        it("holds the bound when many requests fold against the same ledger at once", async () => {
            const database = asD1(sqlite!);
            const batch = (round: number) =>
                foldEvents({
                    existing: [],
                    events: Array.from({ length: MAX_EVENTS_PER_SYNC }, (_, i) => ({
                        kind: "level" as const,
                        stage: `race-${round}`,
                        level: i + 1,
                        at: NOW(),
                    })),
                    now: Date.now(),
                    accountCreatedAt: 0,
                    eggAlreadyAwarded: false,
                    imported: false,
                }).accepted;
            for (let round = 0; round < 6; round++) {
                await commitBatch(database, {
                    userId: ada.id,
                    rows: batch(round),
                    startSeq: round * MAX_EVENTS_PER_SYNC,
                    suspicion: 0,
                    markEggAwarded: false,
                });
            }
            expect(count("SELECT COUNT(*) FROM events WHERE user_id = ?1", ada.id)).toBe(MAX_UNKNOWN_ROWS);

            // Such a ledger still takes, and pays, every real level, and then it is full.
            const everyLevel = Object.entries(STAGE_LEVELS).flatMap(([stage, levels]) =>
                levels.map(level => levelEvent(stage, level)),
            );
            const real = await syncInBatches(ada, everyLevel);
            expect(real.accepted).toHaveLength(totalLevelCount());
            expect(real.body.state.score).toBe(10 * totalLevelCount());
            expect(count("SELECT COUNT(*) FROM events WHERE user_id = ?1", ada.id)).toBeLessThanOrEqual(
                maxLedgerRows(),
            );
        });

        it("spends the account's own sync budget, and says when it is spent", async () => {
            const seen: string[] = [];
            const env = baseEnv({ RL_SYNC_USER: limiter(key => key === `sync:${ada.id}`, seen) });
            const refused = await sync(ada, { events: [] }, env);
            expect(refused.status).toBe(429);
            expect(refused.headers.get("Retry-After")).toBe("10");
            expect((await sync(ben, { events: [] }, env)).status).toBe(200);
            expect(seen).toEqual([`sync:${ada.id}`, `sync:${ben.id}`]);
        });
    });

    describe("the leaderboard", () => {
        it("counts only levels the game has, however many others an account claims", async () => {
            const everyLevel = Object.entries(STAGE_LEVELS).flatMap(([stage, levels]) =>
                levels.map(level => levelEvent(stage, level)),
            );
            await syncInBatches(ada, everyLevel);
            await sync(ben, {
                events: [
                    levelEvent("intro", 1),
                    ...Array.from({ length: 40 }, (_, i) => levelEvent("invented", i + 1)),
                ],
            });

            const board = await call("GET", "/v1/leaderboard", { token: ben.token });
            expect(board.status).toBe(200);
            const row = (name: string) => board.body.top.find((entry: Json) => entry.username === name);
            expect(row("ada_account").levels).toBe(totalLevelCount());
            expect(row("ben_account").levels).toBe(1);
            expect(board.body.profiles.ben_account.levels).toBe(1);
            expect(board.body.me.levels).toBe(1);
            expect(board.body.me.score).toBe(10);
        });
    });

    describe("the account's settings", () => {
        it("renames with the same rules as signing up", async () => {
            const taken = await call("POST", "/v1/account/username", {
                token: ada.token,
                body: { newUsername: "Ben-Account" },
            });
            expect(taken.status).toBe(409);
            expect(taken.body).toEqual({ error: "username_taken" });

            const rude = await call("POST", "/v1/account/username", {
                token: ada.token,
                body: { newUsername: "moderator" },
            });
            expect(rude.body).toEqual({ error: "invalid_username", reason: "reserved" });

            // Its own name in another spelling is a rename, not a collision with itself.
            const recased = await call("POST", "/v1/account/username", {
                token: ada.token,
                body: { newUsername: "Ada_Account" },
            });
            expect(recased.body).toEqual({ username: "Ada_Account" });
            await call("POST", "/v1/account/username", { token: ada.token, body: { newUsername: "ada_account" } });
        });

        // None of these is priced, but each is a written row, and D1's daily write quota is shared by
        // everyone who is saving progress.
        it("throttles every write to the account, per account", async () => {
            const dora = await register("dora_account");
            const seen: string[] = [];
            const env = baseEnv({ RL_CLASS_WRITE: limiter(key => key === `account:write:${dora.id}`, seen) });
            const attempts: [string, string, unknown][] = [
                ["POST", "/v1/account/username", { newUsername: "dora_renamed" }],
                ["POST", "/v1/account/password", { newPassword: "a-brand-new-passphrase" }],
                ["POST", "/v1/account/leaderboard", { hidden: true }],
                ["POST", "/v1/account/reset", {}],
                ["DELETE", "/v1/account", { password: PASSWORD }],
            ];
            writesRun = 0;
            for (const [method, path, body] of attempts) {
                const reply = await call(method, path, { token: dora.token, body, env });
                expect(reply.status, path).toBe(429);
                expect(reply.body).toEqual({ error: "rate_limited" });
                expect(reply.headers.get("Retry-After")).toBe("60");
            }
            expect(writesRun).toBe(0);
            expect(new Set(seen)).toEqual(new Set([`account:write:${dora.id}`]));

            // Another account's budget is its own.
            const other = await call("POST", "/v1/account/leaderboard", {
                token: ada.token,
                body: { hidden: false },
                env,
            });
            expect(other.status).toBe(200);
        });

        it("resets Git's progress for the caller only", async () => {
            await sync(ada, { events: [levelEvent("intro", 1)] });
            await sync(ben, { events: [levelEvent("intro", 1)] });
            const reply = await call("POST", "/v1/account/reset", { token: ada.token });
            expect(reply.status).toBe(200);
            expect(reply.body.state).toMatchObject({ score: 0, coins: 0, completedLevels: {} });
            expect(count("SELECT COUNT(*) FROM events WHERE user_id = ?1", ben.id)).toBe(1);
        });
    });

    describe("checking whether a name is free", () => {
        it("answers for a free, a taken and a refused name", async () => {
            const check = (username: unknown) => call("POST", "/v1/auth/check-username", { body: { username } });
            expect((await check("free_name_here")).body).toEqual({ available: true });
            expect((await check("ADA-ACCOUNT")).body).toEqual({ available: false });
            expect((await check("ab")).body).toEqual({ available: false, reason: "too_short" });
            expect((await check(42)).body).toEqual({ available: false, reason: "charset" });
            expect((await call("POST", "/v1/auth/check-username", { raw: "nonsense" })).status).toBe(200);
        });

        // A class signs up from one school address, and every student's form asks about a name or two
        // while they type. Counted against the same budget, those questions would use up the
        // registrations the limit exists to leave room for.
        it("does not spend the address's registrations", async () => {
            const seen: string[] = [];
            const env = baseEnv({ RL_REGISTER_IP: limiter(key => key.startsWith("check:"), seen) });

            const check = await call("POST", "/v1/auth/check-username", { body: { username: "free_name" }, env });
            expect(check.status).toBe(429);
            expect(check.headers.get("Retry-After")).toBe("60");

            const signup = await call("POST", "/v1/auth/register", {
                body: { username: "eve_account", password: PASSWORD },
                env,
            });
            expect(signup.status).toBe(201);
            expect(seen).toEqual(["check:ip:203.0.113.9", "register:ip:203.0.113.9"]);
        });
    });

    describe("deleting the account", () => {
        it("needs the password, and then removes everything the account had", async () => {
            const fay = await register("fay_account");
            await sync(fay, { events: [levelEvent("intro", 1)], stars: { "intro/1": 3 } });

            for (const body of [{}, { password: 5 }, { password: "not-the-password" }]) {
                const reply = await call("DELETE", "/v1/account", { token: fay.token, body });
                expect(reply.status).toBe(401);
                expect(reply.body).toEqual({ error: "invalid_credentials" });
            }
            expect(count("SELECT COUNT(*) FROM users WHERE id = ?1", fay.id)).toBe(1);

            const reply = await call("DELETE", "/v1/account", { token: fay.token, body: { password: PASSWORD } });
            expect(reply.status).toBe(204);
            for (const table of ["sessions", "events", "level_stars", "cursor"]) {
                expect(count(`SELECT COUNT(*) FROM ${table} WHERE user_id = ?1`, fay.id), table).toBe(0);
            }
            expect((await call("GET", "/v1/state", { token: fay.token })).status).toBe(401);
            expect((await login("fay_account")).status).toBe(401);
        });

        // The password is asked for again here, so this is a place to guess it. It gets the same
        // eight tries as signing in, counted together with them.
        it("stops answering password guesses after eight, like signing in", async () => {
            const gus = await register("gus_account");
            for (let attempt = 0; attempt < 8; attempt++) {
                const reply = await call("DELETE", "/v1/account", {
                    token: gus.token,
                    body: { password: `guess-number-${attempt}` },
                });
                expect(reply.status).toBe(401);
            }
            const locked = await call("DELETE", "/v1/account", { token: gus.token, body: { password: PASSWORD } });
            expect(locked.status).toBe(429);
            expect(locked.body).toEqual({ error: "rate_limited" });
            expect(Number(locked.headers.get("Retry-After"))).toBeGreaterThan(0);
            expect(count("SELECT COUNT(*) FROM users WHERE id = ?1", gus.id)).toBe(1);
            expect((await login("gus_account")).status).toBe(429);
        });
    });

    describe("refusals", () => {
        it("answers every refusal as JSON with an error code, readable by the site's own pages", async () => {
            const refusals: [string, string, CallOptions, number, string][] = [
                ["GET", "/v1/state", {}, 401, "unauthorized"],
                ["GET", "/v1/nowhere", { token: ada.token }, 404, "not_found"],
                ["PUT", "/v1/sync", { token: ada.token, body: {} }, 404, "not_found"],
                ["POST", "/v1/sync", { token: ada.token, raw: "{" }, 400, "malformed"],
                [
                    "POST",
                    "/v1/auth/login",
                    { body: { username: "ada_account", password: "no" } },
                    401,
                    "invalid_credentials",
                ],
                ["GET", "/v1/apps/chess/state", { token: ada.token }, 404, "unknown_app"],
                ["GET", "/v1/classes/999999", { token: ada.token }, 404, "class_not_found"],
            ];
            for (const [method, path, options, status, error] of refusals) {
                const reply = await call(method, path, { ...options, origin: ORIGIN });
                expect(reply.status, path).toBe(status);
                expect(reply.body, path).toEqual({ error });
                expect(reply.headers.get("Content-Type")).toBe("application/json; charset=utf-8");
                expect(reply.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
                expect(reply.headers.get("Cache-Control")).toBe("no-store");

                const foreign = await call(method, path, { ...options, origin: "https://gitmastery.me.evil.example" });
                expect(foreign.headers.get("Access-Control-Allow-Origin")).toBeNull();
                expect(foreign.headers.get("Vary")).toBe("Origin");
            }
        });

        it("fails loudly without its pepper, except where no secret is needed", async () => {
            const env = baseEnv({ PASSWORD_PEPPER: undefined });
            for (const [method, path] of [
                ["POST", "/v1/auth/login"],
                ["POST", "/v1/auth/register"],
                ["GET", "/v1/state"],
            ] as const) {
                const reply = await call(method, path, { env, body: {}, token: ada.token, origin: ORIGIN });
                expect(reply.status).toBe(500);
                expect(reply.body).toEqual({ error: "server_misconfigured" });
                expect(reply.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
            }
            expect((await call("GET", "/v1/health", { env })).body.ok).toBe(true);
            expect((await call("GET", "/v1/leaderboard", { env })).status).toBe(200);
        });

        it("turns a database failure into a plain 500, and a spent quota into a 503 to retry", async () => {
            const broken = baseEnv({ DB: asD1(sqlite!, () => new Error("D1_ERROR: no such table: users")) });
            const failed = await call("GET", "/v1/state", { token: ada.token, env: broken, origin: ORIGIN });
            expect(failed.status).toBe(500);
            expect(failed.body).toEqual({ error: "internal_error" });
            expect(failed.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);

            const spent = baseEnv({
                DB: asD1(sqlite!, sql =>
                    /^\s*INSERT INTO events/i.test(sql)
                        ? new Error("D1_ERROR: Exceeded daily row write limit for the free tier")
                        : null,
                ),
            });
            const paused = await sync(ada, { events: [levelEvent("intro", 1)] }, spent);
            expect(paused.status).toBe(503);
            expect(paused.body).toEqual({ error: "storage_quota_exhausted" });
            expect(paused.headers.get("Retry-After")).toBe("3600");
        });

        it("never answers a 500 to a body that is merely wrong", async () => {
            const garbage: unknown[] = [
                null,
                0,
                "text",
                [],
                [[]],
                {},
                { __proto__: null },
                { events: [null, 1, "x", [], { kind: "level", stage: "__proto__", level: 1, at: NOW() }] },
                { events: [{ kind: "level", stage: "intro", level: 1e99, at: "+275760-09-13T00:00:00.000Z" }] },
                { events: [{ kind: "purchase", itemId: "constructor", at: "-271821-04-20T00:00:00.000Z" }] },
                { events: [], cursor: { stage: "x".repeat(65), level: -1, at: "never" }, bests: [], stars: "all" },
                { events: [], bests: { "branch-master": 1e99 }, stars: { "intro/1": 9, "\ud800": 3 } },
                { username: "𐀀", password: "\ud800".repeat(12), newUsername: {}, newPassword: [] },
                { hidden: "yes", role: 7, code: {}, name: "\u0000", levels: [{}], rules: { levels: { x: 1 } } },
                { level: "select-all", startedAt: "x", mistakes: -1, levels: [{ id: "a", stars: 4, at: 1 }] },
            ];
            const routes: [string, string][] = [
                ["POST", "/v1/auth/register"],
                ["POST", "/v1/auth/login"],
                ["POST", "/v1/auth/check-username"],
                ["POST", "/v1/sync"],
                ["POST", "/v1/account/username"],
                ["POST", "/v1/account/password"],
                ["POST", "/v1/account/leaderboard"],
                ["POST", "/v1/account/role"],
                ["DELETE", "/v1/account"],
                ["POST", "/v1/classes"],
                ["POST", "/v1/classes/join"],
                ["POST", "/v1/classes/1"],
                ["POST", "/v1/classes/1/remove"],
                ["POST", "/v1/apps/sql/sync"],
                ["POST", "/v1/apps/sql/attempt"],
                ["POST", "/v1/extras/git"],
                ["POST", "/v1/extras/sql"],
                ["POST", "/v1/telemetry"],
            ];
            // A throwaway account, so a body that happens to be a valid rename or password change does
            // not disturb the regulars.
            const fuzz = await register("fuzz_account");
            for (const [method, path] of routes) {
                for (const body of garbage) {
                    const reply = await call(method, path, { token: fuzz.token, body });
                    expect(reply.status, `${method} ${path} ${JSON.stringify(body)}`).toBeLessThan(500);
                }
                const raw = await call(method, path, { token: fuzz.token, raw: '{"events":[{"kind":' });
                expect(raw.status, `${method} ${path} raw`).toBeLessThan(500);
            }
        });
    });
});
