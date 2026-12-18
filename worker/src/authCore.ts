/**
 * Session and password rules shared by every route module: the bearer token, the session's
 * lifetime and what counts as an acceptable password. Moved out of index.ts so the account, Google
 * and billing routes use the very same checks instead of copies.
 */

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, hashSessionToken } from "./crypto";
import { nowSeconds } from "./http";
import type { Env } from "./types";
import * as db from "./db";

/** A reject list of the most-guessed passwords. Short on purpose: a long list belongs elsewhere. */
const COMMON_PASSWORDS = new Set([
    "password",
    "password1",
    "password123",
    "12345678",
    "123456789",
    "1234567890",
    "qwertyui",
    "qwerty123",
    "iloveyou",
    "princess",
    "sunshine",
    "football",
    "baseball",
    "welcome1",
    "admin123",
    "letmein1",
    "passwort",
    "gitmastery",
    "git12345",
]);

export function isAcceptablePassword(password: unknown): password is string {
    if (typeof password !== "string") return false;
    if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) return false;
    if (COMMON_PASSWORDS.has(password.toLowerCase())) return false;
    // One character repeated is long but not a password.
    if (/^(.)\1*$/.test(password)) return false;
    return true;
}

export function bearerToken(request: Request): string | null {
    const header = request.headers.get("Authorization");
    if (!header?.startsWith("Bearer ")) return null;
    const token = header.slice(7).trim();
    return token.length > 0 && token.length <= 256 ? token : null;
}

/** How long a session goes before its end is pushed back again. */
const SESSION_RENEW_AFTER_SECONDS = 24 * 60 * 60;

export function sessionExpiry(env: Env): number {
    const days = Number.parseInt(env.SESSION_TTL_DAYS, 10);
    return nowSeconds() + (Number.isFinite(days) && days > 0 ? days : 90) * 24 * 60 * 60;
}

export interface Authed {
    session: db.SessionUser;
    tokenHash: string;
}

export async function authenticate(request: Request, env: Env): Promise<Authed | null> {
    const token = bearerToken(request);
    if (!token) return null;
    const tokenHash = await hashSessionToken(token);
    const session = await db.findSessionUser(env.DB, tokenHash);
    if (!session) return null;
    // A sliding end: a session in use keeps its full lifetime. At most one write a day per session,
    // so the daily write budget does not notice.
    const renewed = sessionExpiry(env);
    if (session.expiresAt < renewed - SESSION_RENEW_AFTER_SECONDS) {
        await db.renewSession(env.DB, tokenHash, renewed);
        session.expiresAt = renewed;
    }
    return { session, tokenHash };
}
