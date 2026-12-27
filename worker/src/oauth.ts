/**
 * Sign in with Google, GitHub or Apple: the OAuth authorization code flow, run by this Worker.
 *
 *   GET  /v1/auth/providers                 which buttons the apps should show
 *   POST /v1/auth/<provider>/start          the app asks where to send the browser; signed in, it links
 *   GET  /v1/auth/<provider>/callback       the provider sends the browser back here (Apple: POST)
 *   POST /v1/auth/oauth/exchange            the app trades the one-time code for a session or a link
 *   POST /v1/account/<provider>/unlink      remove a provider, if another way to sign in remains
 *
 * Why the Worker runs the flow rather than each app: the apps are static sites on several origins
 * (gitmastery.me, sqlmastery.app, devmastery.org), and the secrets must live somewhere secret. The
 * Worker holds them, so there is one redirect URI to register per provider, and every app uses the
 * same calls. What differs between the providers is in `oauthProviders.ts`.
 *
 * What protects each step:
 * - `state` is 256 random bits, stored as a hash and deleted on use, and it is the only way to the
 *   PKCE verifier: a callback that did not start here, or one replayed, goes nowhere.
 * - `bind` ties the flow to the browser that started it. The app keeps a random value and sends it at
 *   start and at exchange; the code in the return address is useless without it. So a link someone
 *   else started and sent over can neither sign a person into the sender's account nor attach the
 *   person's provider account to it.
 * - PKCE (S256, Google and GitHub) binds the provider's code to this flow.
 * - `nonce` (Google and Apple) binds the ID token to this flow, and `aud`, `iss` and `exp` are checked.
 * - The session never travels in a URL. The callback hands the app a one-time code in the fragment
 *   (`#mastery-login=` or `#mastery-link=`), valid for two minutes.
 * - `returnTo` must be on the CORS allowlist, so this is not an open redirect.
 *
 * Linking is explicit. A provider account whose address matches an existing account's verified
 * address is NOT signed into that account: whoever controls a provider account for that address is not
 * necessarily the person who made the account here. They are told to sign in the way they did before
 * and link the provider from the account settings instead.
 */

import { authenticate, sessionExpiry } from "./authCore";
import { createSessionToken, hashSessionToken } from "./crypto";
import { clientIp, errorResponse, isPermittedOrigin, json, noContent, nowSeconds, readCapped, readJson } from "./http";
import { publicBase } from "./accountRoutes";
import { checkUsername } from "./moderation/username";
import { PROVIDERS, PROVIDER_IDS, isProviderId, type ProviderId, type ProviderIdentity } from "./oauthProviders";
import { oauthGate } from "./ratelimit";
import type { Authed } from "./authCore";
import type { Env } from "./types";
import * as accounts from "./accountDb";
import * as db from "./db";

export const STATE_TTL_SECONDS = 10 * 60;
export const LOGIN_CODE_TTL_SECONDS = 120;
/** Apple's form post carries a code, a state and an ID token; anything bigger is not Apple. */
const MAX_FORM_BYTES = 16 * 1024;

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

/** The browser's secret as sent by the app, or null when it is not one. */
function bindValue(raw: unknown): string | null {
    return typeof raw === "string" && /^[A-Za-z0-9_-]{32,128}$/.test(raw) ? raw : null;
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
        // 303, not 302: Apple arrives with a POST, and the app must be loaded with a GET.
        status: 303,
        headers: {
            Location: location,
            "Cache-Control": "no-store",
            // The callback URL carries the provider's code; the next page must not see it.
            "Referrer-Policy": "no-referrer",
        },
    });
}

function backTo(returnTo: string, key: string, value: string): Response {
    return redirect(`${returnTo}#${key}=${encodeURIComponent(value)}`);
}

function redirectUri(request: Request, env: Env, provider: ProviderId): string {
    return `${publicBase(request, env)}/v1/auth/${provider}/callback`;
}

/** The providers that are set up: keys present and, for GitHub and Apple, migration 0018 applied. */
async function availableProviders(env: Env): Promise<ProviderId[]> {
    const configured = PROVIDER_IDS.filter(id => PROVIDERS[id].configured(env));
    if (configured.every(id => id === "google") || (await accounts.identityTableExists(env.DB))) return configured;
    return configured.filter(id => id === "google");
}

async function handleProviders(request: Request, env: Env): Promise<Response> {
    return json({ providers: await availableProviders(env) }, 200, request, env);
}

async function handleStart(request: Request, env: Env, provider: ProviderId): Promise<Response> {
    if (!(await availableProviders(env)).includes(provider)) {
        return errorResponse(`${provider}_unavailable`, 503, request, env);
    }
    const gate = await oauthGate(env, clientIp(request));
    if (!gate.ok) return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });

    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const { returnTo: rawReturn, link, bind: rawBind } = body as Record<string, unknown>;
    const returnTo = safeReturnTo(request, env, rawReturn);
    if (!returnTo) return errorResponse("invalid_return_to", 400, request, env);
    const bind = bindValue(rawBind);
    if (!bind) return errorResponse("malformed", 400, request, env);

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
        {
            provider,
            verifier,
            nonce,
            returnTo,
            link: linkUserId !== null,
            bind: await hashSessionToken(bind),
        },
        STATE_TTL_SECONDS,
    );

    const url = PROVIDERS[provider].authorizeUrl(env, {
        redirectUri: redirectUri(request, env, provider),
        state,
        nonce,
        challenge: await pkceChallenge(verifier),
    });
    return json({ url }, 200, request, env);
}

/**
 * Username candidates for a new account: "learner", then "learner" with four digits. Never the
 * provider's name, login or the address: the username is shown on public leaderboards, and a first
 * name, a GitHub handle or the start of an email address does not belong there. The account dialog
 * lets a person pick their own.
 */
export function usernameCandidates(random: () => number = Math.random): string[] {
    const digits = () => String(1000 + Math.floor(random() * 9000));
    return ["learner", `learner${digits()}`, `learner${digits()}`, `learner${digits()}`, `learner${digits()}`];
}

async function createAccountFor(env: Env, provider: ProviderId, identity: ProviderIdentity): Promise<number> {
    for (const candidate of usernameCandidates()) {
        const name = checkUsername(candidate);
        if (!name.ok) continue;
        if (await db.findUserByKey(env.DB, name.normalized)) continue;
        const id = await accounts.createProviderUser(env.DB, {
            username: name.username,
            usernameKey: name.normalized,
            provider,
            sub: identity.sub,
            email: identity.email,
        });
        if (id > 0) return id;
        // Lost a race for the name, or for the provider account itself.
        const raced = await accounts.findUserIdByIdentity(env.DB, provider, identity.sub);
        if (raced !== null) return raced;
    }
    return 0;
}

/** Where the provider put `state`, `code` and `error`: the query, or Apple's form body. */
async function callbackParams(request: Request, url: URL): Promise<URLSearchParams> {
    if (request.method !== "POST") return url.searchParams;
    const bytes = await readCapped(request, MAX_FORM_BYTES);
    return bytes instanceof Uint8Array ? new URLSearchParams(new TextDecoder().decode(bytes)) : new URLSearchParams();
}

async function handleCallback(request: Request, env: Env, url: URL, provider: ProviderId): Promise<Response> {
    const params = await callbackParams(request, url);
    const state = await accounts.consumeToken(env.DB, "oauth-state", params.get("state"));
    // A state made for one provider says nothing at another's callback.
    if (!state || typeof state.data.returnTo !== "string" || state.data.provider !== provider) {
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

    if (!PROVIDERS[provider].configured(env)) return fail(`${provider}_unavailable`);
    const code = params.get("code");
    if (params.get("error") || !code) return fail("cancelled");

    const identity = await PROVIDERS[provider].identify(env, {
        code,
        redirectUri: redirectUri(request, env, provider),
        verifier: String(state.data.verifier ?? ""),
        nonce: String(state.data.nonce ?? ""),
        now: nowSeconds(),
    });
    if (!identity) return fail(`${provider}_failed`);

    // Linking waits for the exchange, where the browser proves it is the one that asked for it.
    if (state.data.link === true) {
        if (state.userId === null) return fail("unauthorized");
        const linkCode = await accounts.issueToken(
            env.DB,
            "oauth-link",
            state.userId,
            { provider, sub: identity.sub, email: identity.email, bind: state.data.bind },
            LOGIN_CODE_TTL_SECONDS,
        );
        return backTo(returnTo, "mastery-link", linkCode);
    }

    let userId = await accounts.findUserIdByIdentity(env.DB, provider, identity.sub);
    if (userId === null) {
        if (identity.email && (await accounts.findAccountByVerifiedEmail(env.DB, identity.email))) {
            return fail("email_in_use");
        }
        userId = await createAccountFor(env, provider, identity);
        if (userId === 0) return fail(`${provider}_failed`);
    }

    const loginCode = await accounts.issueToken(
        env.DB,
        "oauth-login",
        userId,
        { bind: state.data.bind },
        LOGIN_CODE_TTL_SECONDS,
    );
    return backTo(returnTo, "mastery-login", loginCode);
}

async function handleExchange(request: Request, env: Env): Promise<Response> {
    const gate = await oauthGate(env, clientIp(request));
    if (!gate.ok) return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });

    const body = (await readJson(request)) as { code?: unknown; bind?: unknown; link?: unknown } | null;
    const invalid = () => errorResponse("invalid_token", 400, request, env);
    const bind = bindValue(body?.bind);
    if (!bind) return invalid();

    const linking = body?.link === true;
    const used = await accounts.consumeToken(env.DB, linking ? "oauth-link" : "oauth-login", body?.code);
    if (!used || used.userId === null || used.data.bind !== (await hashSessionToken(bind))) return invalid();
    const user = await db.findUserById(env.DB, used.userId);
    if (!user) return invalid();

    if (linking) {
        const { provider, sub, email } = used.data;
        if (!isProviderId(provider) || typeof sub !== "string") return invalid();
        if (!(await accounts.linkIdentity(env.DB, user.id, provider, sub))) {
            return errorResponse(`${provider}_in_use`, 409, request, env);
        }
        if (typeof email === "string") await accounts.adoptVerifiedEmail(env.DB, user.id, email);
        return json({ linked: provider }, 200, request, env);
    }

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

async function handleUnlink(request: Request, env: Env, auth: Authed, provider: ProviderId): Promise<Response> {
    const account = await accounts.findAccount(env.DB, auth.session.userId);
    if (!account) return errorResponse("unauthorized", 401, request, env);
    // Without a password or a second provider, this is the only way in; removing it would lock the
    // owner out.
    const linked = await accounts.linkedProviders(env.DB, account);
    if (!linked.includes(provider)) return noContent(request, env);
    if (!accounts.hasPassword(account.password_hash) && linked.length < 2) {
        return errorResponse("needs_password", 409, request, env);
    }
    await accounts.unlinkIdentity(env.DB, account.id, provider);
    return noContent(request, env);
}

const AUTH_PATH = /^\/v1\/auth\/(google|github|apple)\/(start|callback)$/;
const UNLINK_PATH = /^\/v1\/account\/(google|github|apple)\/unlink$/;

/** Routes that need no session (start checks one itself when linking). Null when not one of them. */
export function routePublicOAuth(request: Request, env: Env, path: string, method: string, url: URL) {
    if (path === "/v1/auth/providers" && method === "GET") return handleProviders(request, env);
    if (path === "/v1/auth/oauth/exchange" && method === "POST") return handleExchange(request, env);
    const match = AUTH_PATH.exec(path);
    if (!match) return null;
    const provider = match[1] as ProviderId;
    if (match[2] === "start") return method === "POST" ? handleStart(request, env, provider) : null;
    // Apple posts its answer as a form; the others redirect with a query.
    return method === (provider === "apple" ? "POST" : "GET") ? handleCallback(request, env, url, provider) : null;
}

export function routeOAuthAccount(request: Request, env: Env, auth: Authed, path: string, method: string) {
    const match = UNLINK_PATH.exec(path);
    if (!match || method !== "POST") return null;
    return handleUnlink(request, env, auth, match[1] as ProviderId);
}
