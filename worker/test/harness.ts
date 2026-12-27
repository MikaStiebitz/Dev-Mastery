import { expect } from "vitest";

import worker from "../src/index";
import type { Env } from "../src/types";

/**
 * The end-to-end harness for the email, Google and billing suites: the Worker's real fetch handler,
 * every migration on Node's built-in SQLite, and a D1 stand-in whose `batch()` is a transaction like
 * D1's own. The same approach as `apps-api.test.ts`, gathered in one place for the newer suites.
 * Null on a Node without `node:sqlite` (before 22), where those suites skip themselves.
 */

export interface SqliteStatement {
    all(...params: unknown[]): Record<string, unknown>[];
    run(...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint };
}
export interface SqliteDb {
    exec(sql: string): void;
    prepare(sql: string): SqliteStatement;
}

export const MIGRATIONS = [
    "0001_init.sql",
    "0002_stars_and_leaderboard.sql",
    "0003_arcade_boards.sql",
    "0004_classrooms.sql",
    "0005_class_visual_mode.sql",
    "0006_apps.sql",
    "0007_class_rules_and_stats.sql",
    "0008_app_extras.sql",
    "0009_email_oauth_billing.sql",
    "0010_ai_tutor.sql",
    "0011_ai_trial.sql",
    "0013_certificate_shares.sql",
    "0014_feed.sql",
    "0016_supporter_wall.sql",
    "0017_profiles.sql",
    "0018_oauth_identities.sql",
];

export async function openDatabase(): Promise<SqliteDb | null> {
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

export function asD1(database: SqliteDb): D1Database {
    const statement = (sql: string, params: unknown[] = []) => {
        const rows = () => database.prepare(sql).all(...params.map(value => (value === undefined ? null : value)));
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

export const PEPPER = "test-pepper-value-at-least-16-chars";
export const PASSWORD = "correct-horse-battery";
export const ORIGIN = "https://devmastery.org";

export interface SentMail {
    to: string;
    subject: string;
    text: string;
}

/** A stand-in for the `send_email` binding that keeps what it was asked to send. */
export function mailbox(): { binding: SendEmail; sent: SentMail[]; fail: { next: boolean } } {
    const sent: SentMail[] = [];
    const fail = { next: false };
    const binding = {
        send: async (message: { to: string; subject: string; text: string }) => {
            if (fail.next) {
                fail.next = false;
                throw Object.assign(new Error("boom"), { code: "E_INTERNAL" });
            }
            sent.push({ to: String(message.to), subject: message.subject, text: message.text });
            return { messageId: `m${sent.length}` };
        },
    } as unknown as SendEmail;
    return { binding, sent, fail };
}

/** The token in the last mail's link (`#token=...`). */
export function tokenFromMail(mail: SentMail | undefined): string {
    const match = /#token=([A-Za-z0-9_-]+)/.exec(mail?.text ?? "");
    if (!match) throw new Error("no token in mail");
    return match[1]!;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Json = any;

export interface Reply {
    status: number;
    body: Json;
    headers: Headers;
    text: string;
}

export interface CallOptions {
    token?: string;
    body?: unknown;
    raw?: string;
    headers?: Record<string, string>;
    env: Env;
}

export async function call(method: string, path: string, options: CallOptions): Promise<Reply> {
    const headers: Record<string, string> = { "CF-Connecting-IP": "203.0.113.9", Origin: ORIGIN, ...options.headers };
    if (options.token) headers.Authorization = `Bearer ${options.token}`;
    let body: string | undefined;
    if (method !== "GET") {
        if (options.raw !== undefined) body = options.raw;
        else if (options.body !== undefined) {
            body = JSON.stringify(options.body);
            headers["Content-Type"] = "application/json";
        }
    }
    const response = await worker.fetch(
        new Request(`https://api.devmastery.test${path}`, { method, headers, body }),
        options.env,
    );
    const text = await response.text();
    let parsed: Json = null;
    try {
        parsed = text ? JSON.parse(text) : null;
    } catch {
        parsed = null;
    }
    return { status: response.status, body: parsed, headers: response.headers, text };
}

export interface Account {
    id: number;
    username: string;
    token: string;
}

export async function register(env: Env, sqlite: SqliteDb, username: string, password = PASSWORD): Promise<Account> {
    const reply = await call("POST", "/v1/auth/register", { env, body: { username, password } });
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    const row = sqlite.prepare("SELECT id FROM users WHERE username = ?1").all(username)[0];
    return { id: Number(row?.id), username, token: reply.body.token as string };
}

export function count(sqlite: SqliteDb, sql: string, ...params: unknown[]): number {
    return Number(Object.values(sqlite.prepare(sql).all(...params)[0] ?? { n: 0 })[0]);
}

export function baseEnv(sqlite: SqliteDb, overrides: Partial<Env> = {}): Env {
    return {
        DB: asD1(sqlite),
        PASSWORD_PEPPER: PEPPER,
        ALLOWED_ORIGINS: ORIGIN,
        SESSION_TTL_DAYS: "90",
        EMAIL_FROM: "no-reply@devmastery.org",
        PUBLIC_API_URL: "https://api.devmastery.test",
        ...overrides,
    };
}
