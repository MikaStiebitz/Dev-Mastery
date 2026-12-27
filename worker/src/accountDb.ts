/**
 * The SQL behind email, one-time tokens, Google sign-in and entitlements (migration 0009).
 *
 * Kept apart from `db.ts`, which is about progress, so the money and identity paths can be read on
 * their own. Every function takes the database and nothing else from the Worker.
 */

import { createSessionToken, hashSessionToken } from "./crypto";
import type { Entitlement } from "./billing";
import type { Role } from "./types";

/** A stored password hash nobody can match: the account signs in with Google only. */
export const NO_PASSWORD = "!none";

export function hasPassword(passwordHash: string): boolean {
    return passwordHash.startsWith("$");
}

export interface AccountRow {
    id: number;
    username: string;
    username_key: string;
    password_hash: string;
    role: Role;
    email: string | null;
    email_verified_at: number;
    google_sub: string | null;
    stripe_customer_id: string | null;
}

const ACCOUNT_COLUMNS = `id, username, username_key, password_hash, role, email, email_verified_at, google_sub, stripe_customer_id`;

export async function findAccount(db: D1Database, userId: number): Promise<AccountRow | null> {
    return db.prepare(`SELECT ${ACCOUNT_COLUMNS} FROM users WHERE id = ?1 LIMIT 1`).bind(userId).first<AccountRow>();
}

export async function findAccountByVerifiedEmail(db: D1Database, email: string): Promise<AccountRow | null> {
    return db
        .prepare(`SELECT ${ACCOUNT_COLUMNS} FROM users WHERE email = ?1 AND email_verified_at > 0 LIMIT 1`)
        .bind(email)
        .first<AccountRow>();
}

export async function findAccountByGoogleSub(db: D1Database, sub: string): Promise<AccountRow | null> {
    return db
        .prepare(`SELECT ${ACCOUNT_COLUMNS} FROM users WHERE google_sub = ?1 LIMIT 1`)
        .bind(sub)
        .first<AccountRow>();
}

// ── One-time tokens ──────────────────────────────────────────────────────────

export type TokenPurpose = "verify-email" | "reset-password" | "oauth-state" | "oauth-login";

/**
 * Make a token and store its hash. The raw value is returned once, to go into a mail or a redirect,
 * and exists nowhere else. Expired tokens of the same account and purpose are swept on the way.
 */
export async function issueToken(
    db: D1Database,
    purpose: TokenPurpose,
    userId: number | null,
    data: Record<string, unknown>,
    ttlSeconds: number,
): Promise<string> {
    const { token, tokenHash } = await createSessionToken();
    const statements = [
        db
            .prepare(
                `INSERT INTO auth_tokens (token_hash, purpose, user_id, data, expires_at)
                 VALUES (?1, ?2, ?3, ?4, unixepoch() + ?5)`,
            )
            .bind(tokenHash, purpose, userId, JSON.stringify(data), ttlSeconds),
    ];
    if (userId !== null) {
        statements.unshift(
            db
                .prepare("DELETE FROM auth_tokens WHERE user_id = ?1 AND purpose = ?2 AND expires_at <= unixepoch()")
                .bind(userId, purpose),
        );
    } else {
        // Signed-out sign-in states have no owner to sweep by; clear a small batch of expired ones.
        statements.unshift(
            db.prepare(
                `DELETE FROM auth_tokens WHERE token_hash IN (
                    SELECT token_hash FROM auth_tokens WHERE user_id IS NULL AND expires_at <= unixepoch() LIMIT 50)`,
            ),
        );
    }
    await db.batch(statements);
    return token;
}

export interface ConsumedToken {
    userId: number | null;
    data: Record<string, unknown>;
}

/**
 * Use a token: delete it and return what it carried, or null if there was no live token of that
 * purpose. One statement, so two requests racing with the same token cannot both get it.
 *
 * The lookup is by SHA-256, so there is no comparison of secrets in this code at all: the database
 * finds a row by a digest, and the digest of a guess says nothing about the stored ones.
 */
export async function consumeToken(
    db: D1Database,
    purpose: TokenPurpose,
    token: unknown,
): Promise<ConsumedToken | null> {
    if (typeof token !== "string" || token.length < 16 || token.length > 128) return null;
    const row = await db
        .prepare(
            `DELETE FROM auth_tokens WHERE token_hash = ?1 AND purpose = ?2 AND expires_at > unixepoch()
             RETURNING user_id, data`,
        )
        .bind(await hashSessionToken(token), purpose)
        .first<{ user_id: number | null; data: string }>();
    if (!row) return null;
    let data: Record<string, unknown> = {};
    try {
        const parsed: unknown = JSON.parse(row.data);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) data = parsed as Record<string, unknown>;
    } catch {
        // A row this Worker wrote is always JSON; an unreadable one carries nothing.
    }
    return { userId: row.user_id, data };
}

/** Tokens of one purpose an account was sent in the last `seconds`: the exact mail cap. */
export async function recentTokenCount(
    db: D1Database,
    userId: number,
    purpose: TokenPurpose,
    seconds: number,
): Promise<number> {
    const row = await db
        .prepare(
            "SELECT COUNT(*) AS n FROM auth_tokens WHERE user_id = ?1 AND purpose = ?2 AND created_at > unixepoch() - ?3",
        )
        .bind(userId, purpose, seconds)
        .first<{ n: number }>();
    return row?.n ?? 0;
}

export async function deleteTokens(db: D1Database, userId: number, purpose: TokenPurpose): Promise<void> {
    await db.prepare("DELETE FROM auth_tokens WHERE user_id = ?1 AND purpose = ?2").bind(userId, purpose).run();
}

// ── Email ────────────────────────────────────────────────────────────────────

/**
 * Set the address, unverified. Changing it to the same address keeps a verification that exists;
 * any other address starts over, and the old address's confirmation links stop working (they name
 * the address they were sent to).
 */
export async function setEmail(db: D1Database, userId: number, email: string): Promise<void> {
    await db
        .prepare(
            `UPDATE users SET email = ?1,
                    email_verified_at = CASE WHEN email = ?1 THEN email_verified_at ELSE 0 END
              WHERE id = ?2`,
        )
        .bind(email, userId)
        .run();
}

export type VerifyOutcome = "verified" | "stale" | "taken";

/**
 * Mark the address verified, if the account still has the address the link was sent to. The
 * partial unique index refuses a second account verifying an address another already holds.
 */
export async function markEmailVerified(db: D1Database, userId: number, email: string): Promise<VerifyOutcome> {
    const taken = await db
        .prepare("SELECT 1 AS hit FROM users WHERE email = ?1 AND email_verified_at > 0 AND id <> ?2 LIMIT 1")
        .bind(email, userId)
        .first<{ hit: number }>();
    if (taken) return "taken";
    const updated = await db
        .prepare(
            `UPDATE users SET email_verified_at = CASE WHEN email_verified_at > 0 THEN email_verified_at ELSE unixepoch() END
              WHERE id = ?1 AND email = ?2 RETURNING id`,
        )
        .bind(userId, email)
        .first<{ id: number }>();
    return updated ? "verified" : "stale";
}

// ── Google ───────────────────────────────────────────────────────────────────

export async function linkGoogle(db: D1Database, userId: number, sub: string): Promise<boolean> {
    const linked = await db
        .prepare(
            `UPDATE users SET google_sub = ?1
              WHERE id = ?2 AND NOT EXISTS (SELECT 1 FROM users WHERE google_sub = ?1 AND id <> ?2)
             RETURNING id`,
        )
        .bind(sub, userId)
        .first<{ id: number }>();
    return linked !== null;
}

export async function unlinkGoogle(db: D1Database, userId: number): Promise<void> {
    await db.prepare("UPDATE users SET google_sub = NULL WHERE id = ?1").bind(userId).run();
}

/** Give a Google account's verified address to the account, if no other account holds it verified. */
export async function adoptVerifiedEmail(db: D1Database, userId: number, email: string): Promise<boolean> {
    const updated = await db
        .prepare(
            `UPDATE users SET email = ?1, email_verified_at = unixepoch()
              WHERE id = ?2 AND email_verified_at = 0
                AND NOT EXISTS (SELECT 1 FROM users WHERE email = ?1 AND email_verified_at > 0 AND id <> ?2)
             RETURNING id`,
        )
        .bind(email, userId)
        .first<{ id: number }>();
    return updated !== null;
}

/**
 * A new account for a Google sign-in: no password, the address verified by Google when Google says
 * it is, and a cursor row, like `createUser`. The session comes later, from the one-time code the app
 * exchanges. Returns 0 when the username (or, in a race, the Google account) is already taken.
 */
export async function createGoogleUser(
    db: D1Database,
    input: { username: string; usernameKey: string; sub: string; email: string | null },
): Promise<number> {
    const inserted = await db
        .prepare(
            `INSERT INTO users (username, username_key, password_hash, role, google_sub, email, email_verified_at)
             VALUES (?1, ?2, ?3, 'student', ?4, ?5, CASE WHEN ?5 IS NULL THEN 0 ELSE unixepoch() END)
             ON CONFLICT DO NOTHING
             RETURNING id`,
        )
        .bind(input.username, input.usernameKey, NO_PASSWORD, input.sub, input.email)
        .first<{ id: number }>();
    if (!inserted) return 0;
    await db.prepare("INSERT INTO cursor (user_id) VALUES (?1)").bind(inserted.id).run();
    return inserted.id;
}

// ── Entitlements and purchases ───────────────────────────────────────────────

export async function listEntitlements(db: D1Database, userId: number): Promise<Entitlement[]> {
    const { results } = await db
        .prepare(
            `SELECT sku, expires_at FROM entitlements
              WHERE user_id = ?1 AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > unixepoch())
              ORDER BY sku`,
        )
        .bind(userId)
        .all<{ sku: string; expires_at: number | null }>();
    return results.map(row => ({
        sku: row.sku,
        expiresAt: row.expires_at === null ? null : new Date(row.expires_at * 1000).toISOString(),
    }));
}

/**
 * Is the account's Pro from `sinceMs` or later? False for Pro bought (or granted) before that, which
 * is how a change to what Pro includes leaves earlier buyers as they were. A new purchase after a
 * refund counts from its own day.
 */
export async function hasProSince(db: D1Database, userId: number, sinceMs: number): Promise<boolean> {
    const row = await db
        .prepare(
            `SELECT MIN(granted_at) AS first FROM entitlements
              WHERE user_id = ?1 AND sku IN ('pro', 'hub-pass') AND revoked_at IS NULL
                AND (expires_at IS NULL OR expires_at > unixepoch())`,
        )
        .bind(userId)
        .first<{ first: number | null }>();
    return row?.first != null && row.first * 1000 >= sinceMs;
}

export async function setStripeCustomer(db: D1Database, userId: number, customerId: string): Promise<void> {
    await db
        .prepare("UPDATE users SET stripe_customer_id = ?1 WHERE id = ?2 AND stripe_customer_id IS NULL")
        .bind(customerId, userId)
        .run();
}

export async function recordOpenPurchase(
    db: D1Database,
    input: { sessionId: string; userId: number; sku: string; amount: number; currency: string },
): Promise<void> {
    await db
        .prepare(
            `INSERT INTO purchases (session_id, user_id, sku, amount, currency) VALUES (?1, ?2, ?3, ?4, ?5)
             ON CONFLICT(session_id) DO NOTHING`,
        )
        .bind(input.sessionId, input.userId, input.sku, input.amount, input.currency)
        .run();
}

export interface Fulfilment {
    sessionId: string;
    userId: number;
    sku: string;
    amount: number;
    currency: string;
    paymentIntentId: string | null;
    customerId: string | null;
    /** Seconds the entitlement lasts, or null for good. */
    duration: number | null;
}

/**
 * The statements that fulfil one paid Checkout Session, for the caller to run in one batch (with the
 * event id, for a webhook). Idempotent by construction: the entitlement statement only acts while
 * the purchase is still 'open', and the next statement closes it, so running the batch a second
 * time (a redelivery, a restore) grants nothing twice. That matters for the teacher plan, whose
 * grant extends a date instead of setting a flag.
 */
export function fulfilmentStatements(db: D1Database, input: Fulfilment): D1PreparedStatement[] {
    return [
        // The session may have been opened by an older Worker, or its row lost: make sure it exists.
        db
            .prepare(
                // NULL rather than a foreign-key failure when the account was deleted before Stripe
                // reported the payment: the payment is still recorded, and Stripe stops retrying.
                `INSERT INTO purchases (session_id, user_id, sku, amount, currency)
                 VALUES (?1, (SELECT id FROM users WHERE id = ?2), ?3, ?4, ?5)
                 ON CONFLICT(session_id) DO NOTHING`,
            )
            .bind(input.sessionId, input.userId, input.sku, input.amount, input.currency),
        db
            .prepare(
                `INSERT INTO entitlements (user_id, sku, source, ref, expires_at)
                 SELECT ?1, ?2, 'stripe', ?3, CASE WHEN ?4 IS NULL THEN NULL ELSE unixepoch() + ?4 END
                  WHERE EXISTS (SELECT 1 FROM purchases WHERE session_id = ?3 AND status = 'open')
                    AND EXISTS (SELECT 1 FROM users WHERE id = ?1)
                 ON CONFLICT(user_id, sku) DO UPDATE SET
                    source = 'stripe',
                    ref = excluded.ref,
                    revoked_at = NULL,
                    granted_at = unixepoch(),
                    expires_at = CASE
                        WHEN ?4 IS NULL THEN NULL
                        WHEN entitlements.expires_at IS NULL AND entitlements.revoked_at IS NULL THEN NULL
                        -- A plan still running is extended from its end; a lapsed or revoked one from now.
                        WHEN entitlements.revoked_at IS NULL THEN MAX(COALESCE(entitlements.expires_at, 0), unixepoch()) + ?4
                        ELSE unixepoch() + ?4 END`,
            )
            .bind(input.userId, input.sku, input.sessionId, input.duration),
        db
            .prepare(
                `UPDATE purchases SET status = 'paid', paid_at = unixepoch(), payment_intent_id = ?2,
                        amount = ?3, currency = ?4
                  WHERE session_id = ?1 AND status = 'open'`,
            )
            .bind(input.sessionId, input.paymentIntentId, input.amount, input.currency),
        db
            .prepare(
                "UPDATE users SET stripe_customer_id = ?1 WHERE id = ?2 AND stripe_customer_id IS NULL AND ?1 IS NOT NULL",
            )
            .bind(input.customerId, input.userId),
    ];
}

/**
 * Take back what a refunded or disputed payment bought. The entitlement is revoked only while it
 * still rests on that very session: a product bought again since stays.
 */
export function revocationStatements(db: D1Database, paymentIntentId: string): D1PreparedStatement[] {
    return [
        db
            .prepare(
                `UPDATE entitlements SET revoked_at = unixepoch()
                  WHERE revoked_at IS NULL AND (user_id, sku, ref) IN (
                    SELECT user_id, sku, session_id FROM purchases
                     WHERE payment_intent_id = ?1 AND status = 'paid' AND user_id IS NOT NULL)`,
            )
            .bind(paymentIntentId),
        db
            .prepare("UPDATE purchases SET status = 'refunded' WHERE payment_intent_id = ?1 AND status = 'paid'")
            .bind(paymentIntentId),
    ];
}

export interface PurchaseRow {
    session_id: string;
    sku: string;
    amount: number;
    currency: string;
    status: string;
    created_at: number;
    paid_at: number | null;
    payment_intent_id: string | null;
}

export async function listPurchases(db: D1Database, userId: number): Promise<PurchaseRow[]> {
    const { results } = await db
        .prepare(
            `SELECT session_id, sku, amount, currency, status, created_at, paid_at, payment_intent_id
               FROM purchases WHERE user_id = ?1 AND status IN ('paid', 'refunded')
              ORDER BY created_at DESC LIMIT 100`,
        )
        .bind(userId)
        .all<PurchaseRow>();
    return results;
}

export async function findPurchase(
    db: D1Database,
    sessionId: string,
): Promise<(PurchaseRow & { user_id: number | null }) | null> {
    return db
        .prepare(
            `SELECT session_id, user_id, sku, amount, currency, status, created_at, paid_at, payment_intent_id
               FROM purchases WHERE session_id = ?1 LIMIT 1`,
        )
        .bind(sessionId)
        .first();
}

/** A webhook event's id, inserted in the fulfilment's batch; true when it was already there. */
export async function eventSeen(db: D1Database, eventId: string): Promise<boolean> {
    const row = await db
        .prepare("SELECT 1 AS hit FROM stripe_events WHERE id = ?1")
        .bind(eventId)
        .first<{ hit: number }>();
    return row !== null;
}

export function recordEventStatement(db: D1Database, eventId: string, type: string): D1PreparedStatement {
    return db
        .prepare("INSERT INTO stripe_events (id, type) VALUES (?1, ?2) ON CONFLICT(id) DO NOTHING")
        .bind(eventId, type);
}
