import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { GOOGLE_TOKEN_URL } from "../src/googleAuth";
import type { Env } from "../src/types";
import { PASSWORD, baseEnv, call, count, openDatabase, register, type Account } from "./harness";

/**
 * Sign in with Google, end to end, with Google's token endpoint stubbed. The flow is driven the way a
 * browser drives it: start, follow the URL's state to the callback, read the fragment the callback
 * redirects to, exchange the code.
 */

const sqlite = await openDatabase();
const CLIENT_ID = "client-123.apps.googleusercontent.com";
const RETURN_TO = "https://devmastery.org/sql/";

interface GoogleUser {
    sub: string;
    email?: string;
    email_verified?: boolean;
    given_name?: string;
}

function idToken(user: GoogleUser, nonce: string, overrides: Record<string, unknown> = {}): string {
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const claims = {
        iss: "https://accounts.google.com",
        aud: CLIENT_ID,
        exp: Math.floor(Date.now() / 1000) + 600,
        nonce,
        email_verified: true,
        ...user,
        ...overrides,
    };
    return `${encode({ alg: "RS256" })}.${encode(claims)}.signature`;
}

describe.skipIf(sqlite === null)("Google sign-in", () => {
    let env: Env;
    let ada: Account;
    /** What the stubbed token endpoint answers for the next exchange. */
    let nextUser: GoogleUser;
    let tokenOverrides: Record<string, unknown>;
    let tokenRequests: URLSearchParams[];

    beforeAll(async () => {
        env = baseEnv(sqlite!, { GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_CLIENT_SECRET: "google-secret" });
        ada = await register(env, sqlite!, "ada_google");
    }, 30_000);

    beforeEach(() => {
        sqlite!.exec(`DELETE FROM auth_tokens;
                      DELETE FROM users WHERE username <> 'ada_google';
                      UPDATE users SET google_sub = NULL, email = NULL, email_verified_at = 0;`);
        tokenOverrides = {};
        tokenRequests = [];
        nextUser = { sub: "g-1", email: "grace@example.org", given_name: "Grace" };
        vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
            const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
            if (url !== GOOGLE_TOKEN_URL) throw new Error(`unexpected fetch ${url}`);
            const form = new URLSearchParams(String(init?.body ?? ""));
            tokenRequests.push(form);
            const nonce = lastNonce;
            return new Response(JSON.stringify({ id_token: idToken(nextUser, nonce, tokenOverrides) }), {
                status: 200,
            });
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    let lastNonce = "";

    async function start(options: { link?: boolean; token?: string; returnTo?: string } = {}) {
        const reply = await call("POST", "/v1/auth/google/start", {
            env,
            token: options.token,
            body: { returnTo: options.returnTo ?? RETURN_TO, link: options.link },
        });
        return reply;
    }

    /** Start, then come back from Google with a code. Returns the redirect's fragment. */
    async function roundTrip(options: { link?: boolean; token?: string } = {}) {
        const started = await start(options);
        expect(started.status, JSON.stringify(started.body)).toBe(200);
        const url = new URL(started.body.url);
        lastNonce = url.searchParams.get("nonce") ?? "";
        const state = url.searchParams.get("state") ?? "";
        const callback = await call(
            "GET",
            `/v1/auth/google/callback?state=${encodeURIComponent(state)}&code=auth-code`,
            { env },
        );
        expect(callback.status).toBe(302);
        const location = callback.headers.get("Location") ?? "";
        expect(location.startsWith(`${RETURN_TO}#`)).toBe(true);
        return { fragment: new URLSearchParams(location.split("#")[1]), state, callback };
    }

    async function signIn() {
        const { fragment } = await roundTrip();
        const code = fragment.get("mastery-login");
        expect(code, fragment.toString()).toBeTruthy();
        return call("POST", "/v1/auth/google/exchange", { env, body: { code } });
    }

    it("is off without a client configured", async () => {
        const reply = await call("POST", "/v1/auth/google/start", {
            env: baseEnv(sqlite!),
            body: { returnTo: RETURN_TO },
        });
        expect(reply.status).toBe(503);
    });

    it("builds a PKCE authorization URL and refuses a foreign return address", async () => {
        const reply = await start();
        const url = new URL(reply.body.url);
        expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
        expect(url.searchParams.get("client_id")).toBe(CLIENT_ID);
        expect(url.searchParams.get("redirect_uri")).toBe("https://api.devmastery.test/v1/auth/google/callback");
        expect(url.searchParams.get("code_challenge_method")).toBe("S256");
        expect(url.searchParams.get("code_challenge")).toMatch(/^[A-Za-z0-9_-]{43}$/);
        expect(url.searchParams.get("scope")).toBe("openid email profile");
        // The state is stored only as its hash.
        expect(
            count(sqlite!, "SELECT COUNT(*) FROM auth_tokens WHERE token_hash = ?1", url.searchParams.get("state")),
        ).toBe(0);

        for (const bad of [
            "https://devmastery.org.evil.com/",
            "javascript:alert(1)",
            "https://evil.example/",
            "//devmastery.org/",
        ]) {
            const refused = await start({ returnTo: bad });
            expect(refused.status, bad).toBe(400);
        }
    });

    it("creates an account on first sign-in, with Google's verified address, and signs in again", async () => {
        const first = await signIn();
        expect(first.status).toBe(200);
        expect(first.body.username).toBe("learner");
        expect(typeof first.body.token).toBe("string");

        // The verifier went to Google, and the secret, and the same redirect URI.
        expect(tokenRequests[0]!.get("code_verifier")).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
        expect(tokenRequests[0]!.get("client_secret")).toBe("google-secret");

        const profile = await call("GET", "/v1/account/profile", { env, token: first.body.token });
        expect(profile.body).toMatchObject({
            email: "grace@example.org",
            emailVerified: true,
            hasPassword: false,
            google: true,
        });

        const second = await signIn();
        expect(second.body.username).toBe("learner");
        expect(count(sqlite!, "SELECT COUNT(*) FROM users WHERE google_sub = 'g-1'")).toBe(1);
    });

    it("cannot be signed into with a password", async () => {
        await signIn();
        const login = await call("POST", "/v1/auth/login", { env, body: { username: "learner", password: "!none" } });
        expect(login.status).toBe(401);
    });

    it("picks another username when the name is taken", async () => {
        await signIn(); // takes "learner"
        nextUser = { sub: "g-2", email: "other@example.org", given_name: "ada_google" };
        const reply = await signIn();
        expect(reply.status).toBe(200);
        expect(reply.body.username).toMatch(/^learner\d{4}$/);
    });

    it("never signs into an existing account just because the address matches", async () => {
        sqlite!.exec(
            "UPDATE users SET email = 'grace@example.org', email_verified_at = unixepoch() WHERE username = 'ada_google'",
        );
        const { fragment } = await roundTrip();
        expect(fragment.get("mastery-auth-error")).toBe("email_in_use");
        expect(fragment.get("mastery-login")).toBeNull();
    });

    it("refuses a replayed state, a missing state and a wrong nonce", async () => {
        const { state } = await roundTrip();
        const replay = await call("GET", `/v1/auth/google/callback?state=${state}&code=again`, { env });
        expect(replay.status).toBe(400);
        expect((await call("GET", "/v1/auth/google/callback?code=x", { env })).status).toBe(400);

        tokenOverrides = { nonce: "forged" };
        const { fragment } = await roundTrip();
        expect(fragment.get("mastery-auth-error")).toBe("google_failed");
    });

    it("reports a cancelled consent screen back to the app", async () => {
        const started = await start();
        const state = new URL(started.body.url).searchParams.get("state");
        const callback = await call("GET", `/v1/auth/google/callback?state=${state}&error=access_denied`, { env });
        expect(callback.headers.get("Location")).toBe(`${RETURN_TO}#mastery-auth-error=cancelled`);
        expect(callback.headers.get("Referrer-Policy")).toBe("no-referrer");
    });

    it("uses each login code once", async () => {
        const { fragment } = await roundTrip();
        const code = fragment.get("mastery-login");
        expect((await call("POST", "/v1/auth/google/exchange", { env, body: { code } })).status).toBe(200);
        expect((await call("POST", "/v1/auth/google/exchange", { env, body: { code } })).status).toBe(400);
    });

    describe("linking", () => {
        it("needs a session to link", async () => {
            expect((await start({ link: true })).status).toBe(401);
        });

        it("links Google to a signed-in account, which can then sign in with it", async () => {
            nextUser = { sub: "g-ada", email: "ada@example.org", given_name: "Ada" };
            const { fragment } = await roundTrip({ link: true, token: ada.token });
            expect(fragment.get("mastery-auth")).toBe("linked");
            const profile = await call("GET", "/v1/account/profile", { env, token: ada.token });
            expect(profile.body).toMatchObject({
                google: true,
                email: "ada@example.org",
                emailVerified: true,
                hasPassword: true,
            });

            const again = await signIn();
            expect(again.body.username).toBe("ada_google");
        });

        it("refuses a Google account that already belongs to someone else", async () => {
            await signIn(); // learner, g-1
            const { fragment } = await roundTrip({ link: true, token: ada.token });
            expect(fragment.get("mastery-auth-error")).toBe("google_in_use");
        });

        it("unlinks only from an account with a password", async () => {
            nextUser = { sub: "g-ada", email: "ada@example.org" };
            await roundTrip({ link: true, token: ada.token });
            expect((await call("POST", "/v1/account/google/unlink", { env, token: ada.token })).status).toBe(204);

            nextUser = { sub: "g-1", email: "grace@example.org", given_name: "Grace" };
            const grace = await signIn();
            const refused = await call("POST", "/v1/account/google/unlink", { env, token: grace.body.token });
            expect(refused.status).toBe(409);
            expect(refused.body.error).toBe("needs_password");
        });
    });

    it("lets a Google-only account delete itself right after signing in", async () => {
        const grace = await signIn();
        const reply = await call("DELETE", "/v1/account", { env, token: grace.body.token, body: {} });
        expect(reply.status).toBe(204);
        expect(count(sqlite!, "SELECT COUNT(*) FROM users WHERE google_sub = 'g-1'")).toBe(0);
        // A password account still needs its password.
        expect((await call("DELETE", "/v1/account", { env, token: ada.token, body: {} })).status).toBe(401);
        expect(
            (await call("POST", "/v1/auth/login", { env, body: { username: "ada_google", password: PASSWORD } }))
                .status,
        ).toBe(200);
    });
});
