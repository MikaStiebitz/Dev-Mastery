import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import worker from "../src/index";
import {
    APPLE_TOKEN_URL,
    GITHUB_EMAILS_URL,
    GITHUB_TOKEN_URL,
    GITHUB_USER_URL,
    GOOGLE_TOKEN_URL,
    type ProviderId,
} from "../src/oauthProviders";
import type { Env } from "../src/types";
import { ORIGIN, PASSWORD, baseEnv, call, count, openDatabase, register, type Account } from "./harness";

/**
 * Sign in with Google, GitHub and Apple, end to end, with the providers' endpoints stubbed. The flow
 * is driven the way a browser drives it: start, follow the URL's state to the callback, read the
 * fragment the callback redirects to, exchange the code with the browser's own secret.
 */

const sqlite = await openDatabase();
const GOOGLE_ID = "client-123.apps.googleusercontent.com";
const APPLE_ID = "org.devmastery.signin";
const RETURN_TO = "https://devmastery.org/sql/";
const BIND = "browser-secret-browser-secret-0001";

/** A throwaway P-256 key in the shape of Apple's `.p8` file, and the public half to verify with. */
async function appleKey() {
    const pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
        "sign",
        "verify",
    ])) as CryptoKeyPair;
    const der = new Uint8Array((await crypto.subtle.exportKey("pkcs8", pair.privateKey)) as ArrayBuffer);
    const lines = Buffer.from(der).toString("base64").match(/.{1,64}/g)!;
    return {
        pem: ["-----BEGIN PRIVATE KEY-----", ...lines, "-----END PRIVATE KEY-----"].join("\n"),
        publicKey: pair.publicKey,
    };
}
const apple = await appleKey();

function idToken(claims: Record<string, unknown>): string {
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
    return `${encode({ alg: "RS256" })}.${encode(claims)}.signature`;
}

describe.skipIf(sqlite === null)("provider sign-in", () => {
    let env: Env;
    let ada: Account;
    /** Who the stubbed provider says is signing in. */
    let person: { sub: string; email?: string; verified?: boolean; name?: string };
    let tokenOverrides: Record<string, unknown>;
    let tokenRequests: URLSearchParams[];
    let lastNonce = "";

    beforeAll(async () => {
        env = baseEnv(sqlite!, {
            GOOGLE_CLIENT_ID: GOOGLE_ID,
            GOOGLE_CLIENT_SECRET: "google-secret",
            GITHUB_CLIENT_ID: "github-client",
            GITHUB_CLIENT_SECRET: "github-secret",
            APPLE_CLIENT_ID: APPLE_ID,
            APPLE_TEAM_ID: "TEAM123456",
            APPLE_KEY_ID: "KEY1234567",
            APPLE_PRIVATE_KEY: apple.pem,
        });
        ada = await register(env, sqlite!, "ada_oauth");
    }, 30_000);

    beforeEach(() => {
        sqlite!.exec(`DELETE FROM auth_tokens;
                      DELETE FROM oauth_identities;
                      DELETE FROM users WHERE username <> 'ada_oauth';
                      UPDATE users SET google_sub = NULL, email = NULL, email_verified_at = 0;`);
        tokenOverrides = {};
        tokenRequests = [];
        person = { sub: "1001", email: "grace@example.org", name: "grace-hopper" };

        const answer = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
        vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
            const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
            const form = () => {
                const sent = new URLSearchParams(String(init?.body ?? ""));
                tokenRequests.push(sent);
                return sent;
            };
            const claims = (iss: string, aud: string) => ({
                iss,
                aud,
                exp: Math.floor(Date.now() / 1000) + 600,
                nonce: lastNonce,
                sub: person.sub,
                email: person.email,
                email_verified: person.verified ?? true,
                ...tokenOverrides,
            });
            if (url === GOOGLE_TOKEN_URL) {
                form();
                return answer({ id_token: idToken(claims("https://accounts.google.com", GOOGLE_ID)) });
            }
            if (url === APPLE_TOKEN_URL) {
                form();
                return answer({
                    id_token: idToken({ ...claims("https://appleid.apple.com", APPLE_ID), email_verified: "true" }),
                });
            }
            if (url === GITHUB_TOKEN_URL) {
                // GitHub answers a refused code with 200 and an error.
                return answer(
                    form().get("code") === "bad" ? { error: "bad_verification_code" } : { access_token: "gho_test" },
                );
            }
            const headers = new Headers(init?.headers);
            expect(headers.get("Authorization")).toBe("Bearer gho_test");
            expect(headers.get("User-Agent")).toBeTruthy();
            if (url === GITHUB_USER_URL) return answer({ id: Number(person.sub), login: person.name });
            if (url === GITHUB_EMAILS_URL) {
                return answer([
                    { email: "secondary@example.org", primary: false, verified: true },
                    { email: person.email, primary: true, verified: person.verified ?? true },
                ]);
            }
            throw new Error(`unexpected fetch ${url}`);
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    function start(
        provider: ProviderId,
        options: { link?: boolean; token?: string; returnTo?: string; bind?: string; env?: Env } = {},
    ) {
        return call("POST", `/v1/auth/${provider}/start`, {
            env: options.env ?? env,
            token: options.token,
            body: { returnTo: options.returnTo ?? RETURN_TO, link: options.link, bind: options.bind ?? BIND },
        });
    }

    /** The provider sending the browser back: a redirect for Google and GitHub, a form for Apple. */
    async function comeBack(provider: ProviderId, params: Record<string, string>) {
        const query = new URLSearchParams(params).toString();
        const base = `https://api.devmastery.test/v1/auth/${provider}/callback`;
        const request =
            provider === "apple"
                ? new Request(base, {
                      method: "POST",
                      headers: {
                          "Content-Type": "application/x-www-form-urlencoded",
                          Origin: "https://appleid.apple.com",
                      },
                      body: query,
                  })
                : new Request(`${base}?${query}`);
        return worker.fetch(request, env);
    }

    async function roundTrip(
        provider: ProviderId,
        options: { link?: boolean; token?: string; code?: string } = {},
    ) {
        const started = await start(provider, options);
        expect(started.status, JSON.stringify(started.body)).toBe(200);
        const url = new URL(started.body.url);
        lastNonce = url.searchParams.get("nonce") ?? "";
        const state = url.searchParams.get("state") ?? "";
        const callback = await comeBack(provider, { state, code: options.code ?? "auth-code" });
        expect(callback.status).toBe(303);
        const location = callback.headers.get("Location") ?? "";
        expect(location.startsWith(`${RETURN_TO}#`)).toBe(true);
        return { fragment: new URLSearchParams(location.split("#")[1]), state };
    }

    const exchange = (code: string | null, options: { link?: boolean; bind?: string } = {}) =>
        call("POST", "/v1/auth/oauth/exchange", {
            env,
            body: { code, bind: options.bind ?? BIND, link: options.link },
        });

    async function signIn(provider: ProviderId) {
        const { fragment } = await roundTrip(provider);
        const code = fragment.get("mastery-login");
        expect(code, fragment.toString()).toBeTruthy();
        return exchange(code);
    }

    async function link(provider: ProviderId, token = ada.token) {
        const { fragment } = await roundTrip(provider, { link: true, token });
        const code = fragment.get("mastery-link");
        expect(code, fragment.toString()).toBeTruthy();
        return exchange(code, { link: true });
    }

    const profile = async (token: string) => (await call("GET", "/v1/account/profile", { env, token })).body;

    describe("which buttons to show", () => {
        const providers = async (overrides: Env) =>
            (await call("GET", "/v1/auth/providers", { env: overrides })).body.providers;

        it("lists only the providers that have their keys", async () => {
            expect(await providers(env)).toEqual(["google", "github", "apple"]);
            expect(await providers({ ...env, APPLE_PRIVATE_KEY: undefined })).toEqual(["google", "github"]);
            expect(await providers(baseEnv(sqlite!))).toEqual([]);
            expect((await start("github", { env: baseEnv(sqlite!) })).body.error).toBe("github_unavailable");
        });

        it("offers GitHub and Apple only once their table exists", async () => {
            const bare = (await openDatabase())!;
            bare.exec("DROP TABLE oauth_identities");
            const early = { ...env, DB: baseEnv(bare).DB };
            expect(await providers(early)).toEqual(["google"]);
            // And the account pages keep working on a database that is not migrated yet.
            const account = await register(early, bare, "early_bird");
            const reply = await call("GET", "/v1/account/profile", { env: early, token: account.token });
            expect(reply.body).toMatchObject({ google: false, providers: [] });
        });
    });

    it("builds the authorization URLs", async () => {
        const google = new URL((await start("google")).body.url);
        expect(google.origin + google.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
        expect(google.searchParams.get("redirect_uri")).toBe("https://api.devmastery.test/v1/auth/google/callback");
        expect(google.searchParams.get("code_challenge")).toMatch(/^[A-Za-z0-9_-]{43}$/);
        // The state is stored only as its hash.
        expect(
            count(sqlite!, "SELECT COUNT(*) FROM auth_tokens WHERE token_hash = ?1", google.searchParams.get("state")),
        ).toBe(0);

        const github = new URL((await start("github")).body.url);
        expect(github.origin + github.pathname).toBe("https://github.com/login/oauth/authorize");
        expect(github.searchParams.get("scope")).toBe("user:email");
        expect(github.searchParams.get("code_challenge_method")).toBe("S256");

        const appleUrl = new URL((await start("apple")).body.url);
        expect(appleUrl.origin + appleUrl.pathname).toBe("https://appleid.apple.com/auth/authorize");
        expect(appleUrl.searchParams.get("client_id")).toBe(APPLE_ID);
        expect(appleUrl.searchParams.get("scope")).toBe("email");
        expect(appleUrl.searchParams.get("response_mode")).toBe("form_post");
    });

    it("refuses a foreign return address and a start without the browser's secret", async () => {
        for (const bad of [
            "https://devmastery.org.evil.com/",
            "javascript:alert(1)",
            "https://evil.example/",
            "//devmastery.org/",
        ]) {
            expect((await start("github", { returnTo: bad })).status, bad).toBe(400);
        }
        expect((await start("github", { bind: "short" })).status).toBe(400);
    });

    describe.each(["google", "github", "apple"] as const)("%s", provider => {
        it("creates an account on first sign-in, under a neutral name, and signs in again", async () => {
            const first = await signIn(provider);
            expect(first.status, JSON.stringify(first.body)).toBe(200);
            expect(first.body.username).toBe("learner");
            expect(await profile(first.body.token)).toMatchObject({
                email: "grace@example.org",
                emailVerified: true,
                hasPassword: false,
                providers: [provider],
                google: provider === "google",
            });

            expect((await signIn(provider)).body.username).toBe("learner");
            expect(count(sqlite!, "SELECT COUNT(*) FROM users")).toBe(2);
        });

        it("keeps no address the provider has not verified", async () => {
            if (provider === "apple") return; // Apple only hands out verified addresses.
            person.verified = false;
            const reply = await signIn(provider);
            expect(await profile(reply.body.token)).toMatchObject({ email: null, emailVerified: false });
        });

        it("never signs into an existing account just because the address matches", async () => {
            sqlite!.exec(
                "UPDATE users SET email = 'grace@example.org', email_verified_at = unixepoch() WHERE username = 'ada_oauth'",
            );
            const { fragment } = await roundTrip(provider);
            expect(fragment.get("mastery-auth-error")).toBe("email_in_use");
            expect(fragment.get("mastery-login")).toBeNull();
        });

        it("gives the session only to the browser that started, once", async () => {
            const stolen = (await roundTrip(provider)).fragment.get("mastery-login");
            expect((await exchange(stolen, { bind: "someone-elses-secret-someone-else" })).status).toBe(400);

            const code = (await roundTrip(provider)).fragment.get("mastery-login");
            expect((await exchange(code)).status).toBe(200);
            expect((await exchange(code)).status).toBe(400);
        });

        it("links to a signed-in account, which can then sign in with it", async () => {
            const linked = await link(provider);
            expect(linked.body).toEqual({ linked: provider });
            expect(await profile(ada.token)).toMatchObject({
                providers: [provider],
                email: "grace@example.org",
                hasPassword: true,
            });
            expect((await signIn(provider)).body.username).toBe("ada_oauth");
        });

        it("links nothing from a browser that did not ask", async () => {
            const code = (await roundTrip(provider, { link: true, token: ada.token })).fragment.get("mastery-link");
            expect((await exchange(code, { link: true, bind: "someone-elses-secret-someone-else" })).status).toBe(400);
            expect((await profile(ada.token)).providers).toEqual([]);
            // A link code is not a sign-in code either.
            const other = (await roundTrip(provider, { link: true, token: ada.token })).fragment.get("mastery-link");
            expect((await exchange(other)).status).toBe(400);
        });

        it("refuses a provider account that already belongs to someone else", async () => {
            await signIn(provider);
            const refused = await link(provider);
            expect(refused.status).toBe(409);
            expect(refused.body.error).toBe(`${provider}_in_use`);
        });

        it("unlinks only while another way to sign in remains", async () => {
            const first = await signIn(provider);
            const unlink = (token: string, id: ProviderId = provider) =>
                call("POST", `/v1/account/${id}/unlink`, { env, token });
            const refused = await unlink(first.body.token);
            expect(refused.status).toBe(409);
            expect(refused.body.error).toBe("needs_password");

            person = { sub: "2002", email: "other@example.org" };
            await link(provider);
            expect((await unlink(ada.token)).status).toBe(204);
            expect((await profile(ada.token)).providers).toEqual([]);
        });

        it("refuses a state from another provider's flow", async () => {
            const state = new URL((await start(provider)).body.url).searchParams.get("state")!;
            const other = provider === "google" ? "github" : "google";
            expect((await comeBack(other, { state, code: "x" })).status).toBe(400);
            // Spent either way.
            expect((await comeBack(provider, { state, code: "x" })).status).toBe(400);
        });
    });

    it("lets one provider be unlinked from a password-less account that has two", async () => {
        const first = await signIn("github");
        person = { sub: "apple-grace", email: "grace@example.org" };
        const added = await link("apple", first.body.token);
        expect(added.body).toEqual({ linked: "apple" });
        const removed = await call("POST", "/v1/account/github/unlink", { env, token: first.body.token });
        expect(removed.status).toBe(204);
        expect((await profile(first.body.token)).providers).toEqual(["apple"]);
    });

    it("sends PKCE and the secret to GitHub, and reports a refused code", async () => {
        await signIn("github");
        expect(tokenRequests[0]!.get("code_verifier")).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
        expect(tokenRequests[0]!.get("client_secret")).toBe("github-secret");

        const { fragment } = await roundTrip("github", { code: "bad" });
        expect(fragment.get("mastery-auth-error")).toBe("github_failed");
    });

    it("drops GitHub's no-reply placeholder address", async () => {
        person.email = "1001+grace@users.noreply.github.com";
        const reply = await signIn("github");
        expect((await profile(reply.body.token)).email).toBeNull();
    });

    it("signs Apple's client secret with the key, for this app and team", async () => {
        await signIn("apple");
        const [head, body, signature] = tokenRequests[0]!.get("client_secret")!.split(".") as [string, string, string];
        const read = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
        expect(read(head)).toEqual({ alg: "ES256", kid: "KEY1234567" });
        expect(read(body)).toMatchObject({ iss: "TEAM123456", sub: APPLE_ID, aud: "https://appleid.apple.com" });
        const valid = await crypto.subtle.verify(
            { name: "ECDSA", hash: "SHA-256" },
            apple.publicKey,
            Buffer.from(signature, "base64url"),
            new TextEncoder().encode(`${head}.${body}`),
        );
        expect(valid).toBe(true);
    });

    it("cannot be signed into with a password", async () => {
        await signIn("apple");
        const login = await call("POST", "/v1/auth/login", { env, body: { username: "learner", password: "!none" } });
        expect(login.status).toBe(401);
    });

    it("refuses a wrong nonce and reports a cancelled consent screen", async () => {
        tokenOverrides = { nonce: "forged" };
        expect((await roundTrip("apple")).fragment.get("mastery-auth-error")).toBe("apple_failed");

        const state = new URL((await start("github")).body.url).searchParams.get("state")!;
        const callback = await comeBack("github", { state, error: "access_denied" });
        expect(callback.headers.get("Location")).toBe(`${RETURN_TO}#mastery-auth-error=cancelled`);
        expect(callback.headers.get("Referrer-Policy")).toBe("no-referrer");
        expect((await comeBack("github", { code: "x" })).status).toBe(400);
    });

    it("needs a session to link", async () => {
        expect((await start("apple", { link: true })).status).toBe(401);
    });

    it("lets an account without a password delete itself right after signing in", async () => {
        const grace = await signIn("github");
        const reply = await call("DELETE", "/v1/account", {
            env,
            token: grace.body.token,
            body: {},
            headers: { Origin: ORIGIN },
        });
        expect(reply.status).toBe(204);
        expect(count(sqlite!, "SELECT COUNT(*) FROM oauth_identities")).toBe(0);
        // A password account still needs its password.
        expect((await call("DELETE", "/v1/account", { env, token: ada.token, body: {} })).status).toBe(401);
        expect(
            (await call("POST", "/v1/auth/login", { env, body: { username: "ada_oauth", password: PASSWORD } }))
                .status,
        ).toBe(200);
    });
});
