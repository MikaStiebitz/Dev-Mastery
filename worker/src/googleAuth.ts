/**
 * Sign in with Google: OAuth 2.0 authorization code flow with PKCE, a state and a nonce.
 *
 *   POST /v1/auth/google/start      the app asks where to send the browser; signed in, it links
 *   GET  /v1/auth/google/callback   Google sends the browser back here
 *   POST /v1/auth/google/exchange   the app trades the one-time code for a session
 *   POST /v1/account/google/unlink  remove Google from an account that has a password
 *
 * Why the Worker runs the flow rather than each app: the apps are static sites on several origins
 * (gitmastery.me, sqlmastery.app, devmastery.org), and the client secret must live somewhere secret.
 * The Worker holds it, so there is one redirect URI to register with Google, and every app uses the
 * same three calls.
 *
 * What protects each step:
 * - `state` is 256 random bits, stored as a hash and deleted on use, and it is the only way to the
 *   PKCE verifier: a callback that did not start here, or one replayed, goes nowhere (login CSRF).
 * - PKCE (S256) binds the code to this flow, so an intercepted code is useless without the verifier.
 * - `nonce` binds the ID token to this flow too, and `aud`, `iss` and `exp` are checked on it. The
 *   token comes straight from Google's token endpoint over TLS, which is what Google documents as
 *   sufficient to trust it without checking its signature.
 * - The session never travels in a URL. The callback hands the app a one-time code in the fragment
 *   (`#mastery-login=`), valid for two minutes, which the app posts back for the session.
 * - `returnTo` must be on the CORS allowlist, so this is not an open redirect.
 *
 * Linking is explicit. A Google account whose address matches an existing account's verified address
 * is NOT signed into that account: whoever controls a Google account for that address is not
 * necessarily the person who made the account here. They are told to sign in with their password and
 * link Google from the account settings instead.
 */

import { authenticate, sessionExpiry } from "./authCore";
import { createSessionToken } from "./crypto";
import { clientIp, errorResponse, isPermittedOrigin, json, noContent, nowSeconds, readJson } from "./http";
import { publicBase } from "./accountRoutes";
import { checkUsername } from "./moderation/username";
import { oauthGate } from "./ratelimit";
import type { Authed } from "./authCore";
import type { Env } from "./types";
import * as accounts from "./accountDb";
import * as db from "./db";

export const STATE_TTL_SECONDS = 10 * 60;
export const LOGIN_CODE_TTL_SECONDS = 120;
export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);

const encoder = new TextEncoder();

function base64Url(bytes: Uint8Array): string {
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomString(bytes = 32): string {
    return base64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function pkceChallenge(verifier: string): Promise<string> {
    return base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(verifier))));
}

function googleConfigured(env: Env): env is Env & { GOOGLE_CLIENT_ID: string; GOOGLE_CLIENT_SECRET: string } {
    return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function redirectUri(request: Request, env: Env): string {
    return `${publicBase(request, env)}/v1/auth/google/callback`;
}

/** A return address on an allowed origin, without its fragment; null for anything else. */
export function safeReturnTo(request: Request, env: Env, raw: unknown): string | null {
    if (typeof raw !== "string" || raw.length > 512) return null;
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        return null;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    if (!isPermittedOrigin(request, env, url.origin)) return null;
    url.hash = "";
    return url.toString();
}

function redirect(location: string): Response {
    return new Response(null, {
        status: 302,
        headers: {
            Location: location,
            "Cache-Control": "no-store",
            // The callback URL carries Google's code in its query; the next page must not see it.
            "Referrer-Policy": "no-referrer",
        },
    });
}

function backTo(returnTo: string, key: string, value: string): Response {
    return redirect(`${returnTo}#${key}=${encodeURIComponent(value)}`);
}

async function handleStart(request: Request, env: Env): Promise<Response> {
    if (!googleConfigured(env)) return errorResponse("google_unavailable", 503, request, env);
    const gate = await oauthGate(env, clientIp(request));
    if (!gate.ok) return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });

    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const { returnTo: rawReturn, link } = body as { returnTo?: unknown; link?: unknown };
    const returnTo = safeReturnTo(request, env, rawReturn);
    if (!returnTo) return errorResponse("invalid_return_to", 400, request, env);

    let linkUserId: number | null = null;
    if (link === true) {
        const auth = await authenticate(request, env);
        if (!auth) return errorResponse("unauthorized", 401, request, env);
        linkUserId = auth.session.userId;
    }

    const verifier = randomString(48);
    const nonce = randomString(24);
    const state = await accounts.issueToken(
        env.DB,
        "oauth-state",
        linkUserId,
        { verifier, nonce, returnTo, link: linkUserId !== null },
        STATE_TTL_SECONDS,
    );

    const url = new URL(GOOGLE_AUTH_URL);
    url.search = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        redirect_uri: redirectUri(request, env),
        response_type: "code",
        scope: "openid email profile",
        state,
        nonce,
        code_challenge: await pkceChallenge(verifier),
        code_challenge_method: "S256",
        prompt: "select_account",
    }).toString();
    return json({ url: url.toString() }, 200, request, env);
}

export interface GoogleIdentity {
    sub: string;
    email: string | null;
    name: string | null;
}

/** Read and check the ID token's claims. Null when anything is off. */
export function readIdToken(idToken: unknown, clientId: string, nonce: string, now: number): GoogleIdentity | null {
    if (typeof idToken !== "string" || idToken.length > 8192) return null;
    const parts = idToken.split(".");
    if (parts.length !== 3) return null;
    let claims: Record<string, unknown>;
    try {
        const json = atob(parts[1]!.replace(/-/g, "+").replace(/_/g, "/"));
        const bytes = Uint8Array.from(json, char => char.charCodeAt(0));
        claims = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    } catch {
        return null;
    }
    if (typeof claims.iss !== "string" || !GOOGLE_ISSUERS.has(claims.iss)) return null;
    const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!audience.includes(clientId)) return null;
    if (typeof claims.exp !== "number" || claims.exp < now) return null;
    if (claims.nonce !== nonce) return null;
    if (typeof claims.sub !== "string" || claims.sub.length === 0 || claims.sub.length > 255) return null;
    // An address Google has not verified is not one; it does not reach the account at all.
    const email =
        claims.email_verified === true && typeof claims.email === "string" ? claims.email.trim().toLowerCase() : null;
    const name =
        typeof claims.given_name === "string"
            ? claims.given_name
            : typeof claims.name === "string"
              ? claims.name
              : null;
    return { sub: claims.sub, email: email && email.length <= 254 ? email : null, name };
}

/** Username candidates for a new account: the given name, then the address, then "learner". */
export function usernameCandidates(identity: GoogleIdentity, random: () => number = Math.random): string[] {
    const clean = (raw: string | null) =>
        (raw ?? "")
            .normalize("NFKD")
            .replace(/[̀-ͯ]/g, "")
            .replace(/[^A-Za-z0-9_-]+/g, "")
            .slice(0, 15);
    const bases = [clean(identity.name), clean(identity.email?.split("@")[0] ?? null)].filter(base => base.length >= 3);
    bases.push("learner");
    const digits = () => String(1000 + Math.floor(random() * 9000));
    const out: string[] = [];
    for (const base of bases) {
        out.push(base, `${base}${digits()}`, `${base}${digits()}`);
    }
    return out;
}

async function createAccountFor(env: Env, identity: GoogleIdentity): Promise<number> {
    for (const candidate of usernameCandidates(identity)) {
        const name = checkUsername(candidate);
        if (!name.ok) continue;
        if (await db.findUserByKey(env.DB, name.normalized)) continue;
        const id = await accounts.createGoogleUser(env.DB, {
            username: name.username,
            usernameKey: name.normalized,
            sub: identity.sub,
            email: identity.email,
        });
        if (id > 0) return id;
        // Lost a race for the name, or for the Google account itself.
        const raced = await accounts.findAccountByGoogleSub(env.DB, identity.sub);
        if (raced) return raced.id;
    }
    return 0;
}

async function handleCallback(request: Request, env: Env, url: URL): Promise<Response> {
    const state = await accounts.consumeToken(env.DB, "oauth-state", url.searchParams.get("state"));
    if (!state || typeof state.data.returnTo !== "string") {
        return new Response("This sign-in link has expired. Please start again from the app.", {
            status: 400,
            headers: {
                "Content-Type": "text/plain; charset=utf-8",
                "Cache-Control": "no-store",
                "Referrer-Policy": "no-referrer",
            },
        });
    }
    const returnTo = state.data.returnTo;
    const fail = (code: string) => backTo(returnTo, "mastery-auth-error", code);

    if (!googleConfigured(env)) return fail("google_unavailable");
    const code = url.searchParams.get("code");
    if (url.searchParams.get("error") || !code) return fail("cancelled");

    let tokens: { id_token?: unknown };
    try {
        const response = await fetch(GOOGLE_TOKEN_URL, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                code,
                client_id: env.GOOGLE_CLIENT_ID,
                client_secret: env.GOOGLE_CLIENT_SECRET,
                redirect_uri: redirectUri(request, env),
                grant_type: "authorization_code",
                code_verifier: String(state.data.verifier ?? ""),
            }).toString(),
        });
        if (!response.ok) return fail("google_failed");
        tokens = (await response.json()) as { id_token?: unknown };
    } catch {
        return fail("google_failed");
    }

    const identity = readIdToken(tokens.id_token, env.GOOGLE_CLIENT_ID, String(state.data.nonce ?? ""), nowSeconds());
    if (!identity) return fail("google_failed");

    if (state.data.link === true) {
        if (state.userId === null) return fail("unauthorized");
        const owner = await accounts.findAccountByGoogleSub(env.DB, identity.sub);
        if (owner && owner.id !== state.userId) return fail("google_in_use");
        if (!(await accounts.linkGoogle(env.DB, state.userId, identity.sub))) return fail("google_in_use");
        if (identity.email) await accounts.adoptVerifiedEmail(env.DB, state.userId, identity.email);
        return backTo(returnTo, "mastery-auth", "linked");
    }

    let userId = (await accounts.findAccountByGoogleSub(env.DB, identity.sub))?.id ?? 0;
    if (userId === 0) {
        if (identity.email && (await accounts.findAccountByVerifiedEmail(env.DB, identity.email))) {
            return fail("email_in_use");
        }
        userId = await createAccountFor(env, identity);
        if (userId === 0) return fail("google_failed");
    }

    const loginCode = await accounts.issueToken(env.DB, "oauth-login", userId, {}, LOGIN_CODE_TTL_SECONDS);
    return backTo(returnTo, "mastery-login", loginCode);
}

async function handleExchange(request: Request, env: Env): Promise<Response> {
    const gate = await oauthGate(env, clientIp(request));
    if (!gate.ok) return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });

    const body = await readJson(request);
    const used = await accounts.consumeToken(env.DB, "oauth-login", (body as { code?: unknown } | null)?.code);
    if (!used || used.userId === null) return errorResponse("invalid_token", 400, request, env);
    const user = await db.findUserById(env.DB, used.userId);
    if (!user) return errorResponse("invalid_token", 400, request, env);

    const { token, tokenHash } = await createSessionToken();
    const expiresAt = sessionExpiry(env);
    await db.createSession(env.DB, user.id, tokenHash, expiresAt);
    await db.pruneExpiredSessions(env.DB, user.id);

    // The same answer as a password login, Git's save included, so every client can treat it alike.
    return json(
        {
            token,
            expiresAt: new Date(expiresAt * 1000).toISOString(),
            username: user.username,
            role: user.role,
            state: await db.loadState(env.DB, user.id),
        },
        200,
        request,
        env,
    );
}

async function handleUnlink(request: Request, env: Env, auth: Authed): Promise<Response> {
    const account = await accounts.findAccount(env.DB, auth.session.userId);
    if (!account) return errorResponse("unauthorized", 401, request, env);
    // Without a password, Google is the only way in; removing it would lock the owner out.
    if (!accounts.hasPassword(account.password_hash)) return errorResponse("needs_password", 409, request, env);
    await accounts.unlinkGoogle(env.DB, account.id);
    return noContent(request, env);
}

/** Routes that need no session (start checks one itself when linking). Null when not one of them. */
export function routePublicGoogle(request: Request, env: Env, path: string, method: string, url: URL) {
    if (path === "/v1/auth/google/start" && method === "POST") return handleStart(request, env);
    if (path === "/v1/auth/google/callback" && method === "GET") return handleCallback(request, env, url);
    if (path === "/v1/auth/google/exchange" && method === "POST") return handleExchange(request, env);
    return null;
}

export function routeGoogleAccount(request: Request, env: Env, auth: Authed, path: string, method: string) {
    if (path === "/v1/account/google/unlink" && method === "POST") return handleUnlink(request, env, auth);
    return null;
}
