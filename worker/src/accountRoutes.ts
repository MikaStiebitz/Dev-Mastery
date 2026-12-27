/**
 * Email on an account: adding and confirming an address, and resetting a forgotten password.
 *
 *   GET  /v1/account/profile               who am I: email, providers, password, entitlements
 *   POST /v1/account/email                 set, change or remove the address (password re-confirmed)
 *   POST /v1/account/email/resend          another confirmation mail
 *   POST /v1/auth/email/verify             the confirmation link's page posts its token here
 *   POST /v1/auth/password-reset/request   "forgot password": always the same answer
 *   POST /v1/auth/password-reset/confirm   the reset link's page posts its token and the new password
 *
 * Tokens are 256 random bits, stored as SHA-256 and deleted on use (`accountDb.ts`). Mail is capped
 * twice: a per-location binding first, then an exact count of the account's tokens in the last hour,
 * which no distributed client gets around.
 */

import { type Authed, isAcceptablePassword } from "./authCore";
import { hashPassword, verifyPassword } from "./crypto";
import { clientIp, errorResponse, json, nowSeconds, readJson } from "./http";
import {
    accountDeletedMail,
    emailChangedMail,
    mailConfigured,
    normalizeEmail,
    passwordChangedMail,
    requestLanguage,
    resetMail,
    sendMail,
    verificationMail,
    type Mail,
    type MailLanguage,
} from "./mail";
import { clearFailures, mailGate, passwordGate, recordFailure } from "./ratelimit";
import type { Env } from "./types";
import * as accounts from "./accountDb";
import * as db from "./db";

export const VERIFY_TTL_SECONDS = 48 * 60 * 60;
export const RESET_TTL_SECONDS = 60 * 60;
/** Mails of one kind an account is sent per hour, at most. */
export const MAILS_PER_HOUR = 5;
/** A purchase or an email change without a password asks for a sign-in at most this old. */
export const RECENT_SIGN_IN_SECONDS = 15 * 60;

/** Where the links in mails lead: this Worker's own pages. */
export function publicBase(request: Request, env: Env): string {
    const configured = env.PUBLIC_API_URL?.trim().replace(/\/+$/, "");
    return configured || new URL(request.url).origin;
}

export type IdentityCheck =
    | { ok: true }
    | { ok: false; code: "invalid_credentials" | "reauth_required" }
    | { ok: false; code: "rate_limited"; retryAfter: number };

/** The answer for a failed `confirmIdentity`, the same in every route that asks. */
export function identityError(identity: Exclude<IdentityCheck, { ok: true }>, request: Request, env: Env): Response {
    if (identity.code === "rate_limited") {
        return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(identity.retryAfter) });
    }
    return errorResponse(identity.code, identity.code === "reauth_required" ? 403 : 401, request, env);
}

/**
 * Prove it is really the account's owner at the keyboard, not someone at an unlocked laptop or
 * holding a stolen token: the password for an account that has one, a sign-in from the last
 * fifteen minutes for one that signs in with Google, GitHub or Apple only.
 */
export async function confirmIdentity(
    env: Env,
    account: accounts.AccountRow,
    auth: Authed,
    password: unknown,
    pepper: string,
): Promise<IdentityCheck> {
    if (accounts.hasPassword(account.password_hash)) {
        if (typeof password !== "string" || password.length === 0) return { ok: false, code: "invalid_credentials" };
        // A place to guess the password, like signing in: guesses count with the failed sign-ins
        // for the name and stop at the same lockout.
        const gate = await passwordGate(env, account.username_key);
        if (!gate.ok) return { ok: false, code: "rate_limited", retryAfter: gate.retryAfter };
        const { valid } = await verifyPassword(password, account.password_hash, pepper);
        if (!valid) {
            await recordFailure(env, account.username_key);
            return { ok: false, code: "invalid_credentials" };
        }
        return { ok: true };
    }
    return nowSeconds() - auth.session.sessionCreatedAt <= RECENT_SIGN_IN_SECONDS
        ? { ok: true }
        : { ok: false, code: "reauth_required" };
}

export async function loadProfile(env: Env, account: accounts.AccountRow) {
    const providers = await accounts.linkedProviders(env.DB, account);
    return {
        username: account.username,
        role: account.role,
        email: account.email,
        emailVerified: account.email !== null && account.email_verified_at > 0,
        hasPassword: accounts.hasPassword(account.password_hash),
        /** Kept for app versions that only know Google. */
        google: providers.includes("google"),
        providers,
        entitlements: await accounts.listEntitlements(env.DB, account.id),
    };
}

async function sendVerification(
    request: Request,
    env: Env,
    account: { id: number; username: string },
    email: string,
): Promise<"sent" | "limited" | "failed"> {
    const recent = await accounts.recentTokenCount(env.DB, account.id, "verify-email", 3600);
    if (recent >= MAILS_PER_HOUR) return "limited";
    const token = await accounts.issueToken(env.DB, "verify-email", account.id, { email }, VERIFY_TTL_SECONDS);
    const language = requestLanguage(request);
    const url = `${publicBase(request, env)}/account/verify-email#token=${token}&lang=${language}`;
    const sent = await sendMail(
        env,
        email,
        verificationMail(language, account.username, url, VERIFY_TTL_SECONDS / 3600),
    );
    return sent ? "sent" : "failed";
}

/** The account's confirmed address, or null: notices go only where the owner proved they read. */
export function verifiedAddress(account: accounts.AccountRow): string | null {
    return account.email && account.email_verified_at > 0 ? account.email : null;
}

/**
 * A security notice (password changed, address changed, account deleted) to the confirmed address.
 * Never blocks or fails the change it reports: without mail, or with a send that fails, the change
 * stands and simply goes unannounced.
 */
export async function notifyAccount(
    request: Request,
    env: Env,
    to: string | null,
    build: (language: MailLanguage) => Mail,
): Promise<void> {
    if (!to || !mailConfigured(env)) return;
    await sendMail(env, to, build(requestLanguage(request)));
}

/** "Your password was changed", for the routes in index.ts that change it. */
export async function notifyPasswordChanged(request: Request, env: Env, userId: number): Promise<void> {
    const account = await accounts.findAccount(env.DB, userId);
    if (account) await notifyAccount(request, env, verifiedAddress(account), lang => passwordChangedMail(lang, account.username));
}

/** Read before the account is gone: the address and the name for the "account deleted" notice. */
export async function deletionNotice(env: Env, userId: number) {
    const account = await accounts.findAccount(env.DB, userId);
    if (!account) return null;
    const to = verifiedAddress(account);
    return (request: Request) => notifyAccount(request, env, to, lang => accountDeletedMail(lang, account.username));
}

async function handleProfile(request: Request, env: Env, auth: Authed): Promise<Response> {
    const account = await accounts.findAccount(env.DB, auth.session.userId);
    if (!account) return errorResponse("unauthorized", 401, request, env);
    return json(await loadProfile(env, account), 200, request, env);
}

async function handleSetEmail(request: Request, env: Env, auth: Authed, pepper: string): Promise<Response> {
    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const { email: raw, password } = body as { email?: unknown; password?: unknown };

    const account = await accounts.findAccount(env.DB, auth.session.userId);
    if (!account) return errorResponse("unauthorized", 401, request, env);

    // An address is where a password reset goes, so changing it is as sensitive as the password.
    const identity = await confirmIdentity(env, account, auth, password, pepper);
    if (!identity.ok) return identityError(identity, request, env);

    const previous = verifiedAddress(account);
    const tellPrevious = () => notifyAccount(request, env, previous, lang => emailChangedMail(lang, account.username));

    if (raw === null || raw === "") {
        await env.DB.prepare("UPDATE users SET email = NULL, email_verified_at = 0 WHERE id = ?1")
            .bind(account.id)
            .run();
        await accounts.deleteTokens(env.DB, account.id, "verify-email");
        await tellPrevious();
        return json({ email: null, emailVerified: false, sent: false }, 200, request, env);
    }

    const email = normalizeEmail(raw);
    if (!email) return errorResponse("invalid_email", 400, request, env);
    if (email === account.email && account.email_verified_at > 0) {
        return json({ email, emailVerified: true, sent: false }, 200, request, env);
    }
    // Said up front rather than after a mail: an address another account holds verified cannot be
    // confirmed here, and a mail that can only fail would be noise in a stranger's inbox.
    const holder = await accounts.findAccountByVerifiedEmail(env.DB, email);
    if (holder && holder.id !== account.id) return errorResponse("email_in_use", 409, request, env);

    if (!mailConfigured(env)) return errorResponse("email_unavailable", 503, request, env);
    const gate = await mailGate(env, clientIp(request), `user:${account.id}`);
    if (!gate.ok) return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });

    await accounts.setEmail(env.DB, account.id, email);
    // A new address makes every confirmation link for an old one worthless.
    if (email !== account.email) await accounts.deleteTokens(env.DB, account.id, "verify-email");
    if (previous && previous !== email) await tellPrevious();
    const sent = await sendVerification(request, env, account, email);
    if (sent === "limited") return errorResponse("mail_limit", 429, request, env, { "Retry-After": "3600" });
    return json({ email, emailVerified: false, sent: sent === "sent" }, 200, request, env);
}

async function handleResend(request: Request, env: Env, auth: Authed): Promise<Response> {
    const account = await accounts.findAccount(env.DB, auth.session.userId);
    if (!account) return errorResponse("unauthorized", 401, request, env);
    if (!account.email) return errorResponse("no_email", 400, request, env);
    if (account.email_verified_at > 0) return json({ emailVerified: true, sent: false }, 200, request, env);
    if (!mailConfigured(env)) return errorResponse("email_unavailable", 503, request, env);

    const gate = await mailGate(env, clientIp(request), `user:${account.id}`);
    if (!gate.ok) return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });

    const sent = await sendVerification(request, env, account, account.email);
    if (sent === "limited") return errorResponse("mail_limit", 429, request, env, { "Retry-After": "3600" });
    return json({ emailVerified: false, sent: sent === "sent" }, 200, request, env);
}

async function handleVerify(request: Request, env: Env): Promise<Response> {
    const gate = await mailGate(env, clientIp(request), null);
    if (!gate.ok) return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });

    const body = await readJson(request);
    const token = (body as { token?: unknown } | null)?.token;
    const used = await accounts.consumeToken(env.DB, "verify-email", token);
    if (!used || used.userId === null || typeof used.data.email !== "string") {
        return errorResponse("invalid_token", 400, request, env);
    }
    const outcome = await accounts.markEmailVerified(env.DB, used.userId, used.data.email);
    if (outcome === "taken") return errorResponse("email_in_use", 409, request, env);
    if (outcome === "stale") return errorResponse("invalid_token", 400, request, env);
    return json({ emailVerified: true }, 200, request, env);
}

/**
 * "Forgot password". Answers 202 with the same body for every well-formed address, whether or not
 * an account has it and whether or not a mail went out, so the form cannot be used to find out who
 * has an account. Only a verified address gets a mail: an unverified one may not be the owner's.
 */
async function handleResetRequest(request: Request, env: Env): Promise<Response> {
    const body = await readJson(request);
    const email = normalizeEmail((body as { email?: unknown } | null)?.email);
    if (!email) return errorResponse("invalid_email", 400, request, env);
    if (!mailConfigured(env)) return errorResponse("email_unavailable", 503, request, env);

    const accepted = () => json({ ok: true }, 202, request, env);
    const gate = await mailGate(env, clientIp(request), `email:${email}`);
    if (!gate.ok) return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });

    const account = await accounts.findAccountByVerifiedEmail(env.DB, email);
    if (!account) return accepted();
    if ((await accounts.recentTokenCount(env.DB, account.id, "reset-password", 3600)) >= MAILS_PER_HOUR)
        return accepted();

    const token = await accounts.issueToken(env.DB, "reset-password", account.id, {}, RESET_TTL_SECONDS);
    const language = requestLanguage(request);
    const url = `${publicBase(request, env)}/account/reset-password#token=${token}&lang=${language}`;
    await sendMail(env, email, resetMail(language, account.username, url, RESET_TTL_SECONDS / 3600));
    return accepted();
}

async function handleResetConfirm(request: Request, env: Env, pepper: string): Promise<Response> {
    const gate = await mailGate(env, clientIp(request), null);
    if (!gate.ok) return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });

    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const { token, newPassword } = body as { token?: unknown; newPassword?: unknown };
    // The password is checked before the token is spent, so a too-short password does not burn the link.
    if (!isAcceptablePassword(newPassword)) return errorResponse("weak_password", 400, request, env);

    const used = await accounts.consumeToken(env.DB, "reset-password", token);
    if (!used || used.userId === null) return errorResponse("invalid_token", 400, request, env);
    const account = await accounts.findAccount(env.DB, used.userId);
    if (!account) return errorResponse("invalid_token", 400, request, env);

    await db.updatePassword(env.DB, account.id, await hashPassword(newPassword, pepper));
    // Every session ends, every other reset link dies, and a lockout from the guessing that may
    // have led here is lifted: the owner just proved their mailbox.
    await Promise.all([
        db.deleteAllSessions(env.DB, account.id),
        accounts.deleteTokens(env.DB, account.id, "reset-password"),
        clearFailures(env, account.username_key),
    ]);
    await notifyAccount(request, env, verifiedAddress(account), lang => passwordChangedMail(lang, account.username));
    return json({ username: account.username }, 200, request, env);
}

/** The public routes: no session. Null when the path is not one of them. */
export function routePublicAccount(request: Request, env: Env, path: string, method: string, pepper: string) {
    if (method !== "POST") return null;
    if (path === "/v1/auth/email/verify") return handleVerify(request, env);
    if (path === "/v1/auth/password-reset/request") return handleResetRequest(request, env);
    if (path === "/v1/auth/password-reset/confirm") return handleResetConfirm(request, env, pepper);
    return null;
}

/** The signed-in routes. Null when the path is not one of them. */
export function routeAccount(request: Request, env: Env, auth: Authed, path: string, method: string, pepper: string) {
    if (path === "/v1/account/profile" && method === "GET") return handleProfile(request, env, auth);
    if (path === "/v1/account/email" && method === "POST") return handleSetEmail(request, env, auth, pepper);
    if (path === "/v1/account/email/resend" && method === "POST") return handleResend(request, env, auth);
    return null;
}
