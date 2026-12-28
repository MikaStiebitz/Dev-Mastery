/**
 * What differs between Google, GitHub and Apple: where the browser is sent, and how the code that
 * comes back is turned into "this is account X there". Everything else (state, the browser binding,
 * accounts, sessions, linking) is the same for all three and lives in `oauth.ts`.
 *
 * Only two things are ever taken from a provider: its stable account id and, if the provider says it
 * verified it, the email address. Names, login names and pictures are not read into anything.
 */

import type { Env } from "./types";

export type ProviderId = "google" | "github" | "apple";
export const PROVIDER_IDS: readonly ProviderId[] = ["google", "github", "apple"];

export function isProviderId(value: unknown): value is ProviderId {
    return typeof value === "string" && (PROVIDER_IDS as readonly string[]).includes(value);
}

export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const GITHUB_AUTH_URL = "https://github.com/login/oauth/authorize";
export const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
export const GITHUB_USER_URL = "https://api.github.com/user";
export const GITHUB_EMAILS_URL = "https://api.github.com/user/emails";
export const APPLE_AUTH_URL = "https://appleid.apple.com/auth/authorize";
export const APPLE_TOKEN_URL = "https://appleid.apple.com/auth/token";
const APPLE_ISSUER = "https://appleid.apple.com";
const GOOGLE_ISSUERS: readonly string[] = ["accounts.google.com", "https://accounts.google.com"];
/** The client secret Apple wants is a JWT this Worker signs for each exchange; it need not live long. */
const APPLE_SECRET_TTL_SECONDS = 5 * 60;

export interface ProviderIdentity {
    sub: string;
    /** Null unless the provider says it verified the address. */
    email: string | null;
}

export interface AuthorizeInput {
    redirectUri: string;
    state: string;
    nonce: string;
    /** PKCE S256 challenge. */
    challenge: string;
}

export interface ExchangeInput {
    code: string;
    redirectUri: string;
    verifier: string;
    nonce: string;
    now: number;
}

export interface Provider {
    id: ProviderId;
    configured(env: Env): boolean;
    authorizeUrl(env: Env, input: AuthorizeInput): string;
    /** Null when the provider refuses the code or answers something that does not check out. */
    identify(env: Env, input: ExchangeInput): Promise<ProviderIdentity | null>;
}

function withQuery(base: string, params: Record<string, string>): string {
    const url = new URL(base);
    url.search = new URLSearchParams(params).toString();
    return url.toString();
}

function cleanEmail(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const email = value.trim().toLowerCase();
    return email && email.length <= 254 ? email : null;
}

function cleanSub(value: unknown): string | null {
    return typeof value === "string" && value.length > 0 && value.length <= 255 ? value : null;
}

/**
 * Read and check an ID token's claims. Null when anything is off.
 *
 * The signature is not checked: the token comes straight from the provider's token endpoint over TLS,
 * which is what Google documents as sufficient to trust it, and Apple's arrives the same way.
 */
export function readIdToken(
    idToken: unknown,
    clientId: string,
    nonce: string,
    now: number,
    issuers: readonly string[] = GOOGLE_ISSUERS,
): ProviderIdentity | null {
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
    if (typeof claims.iss !== "string" || !issuers.includes(claims.iss)) return null;
    const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!audience.includes(clientId)) return null;
    if (typeof claims.exp !== "number" || claims.exp < now) return null;
    if (claims.nonce !== nonce) return null;
    const sub = cleanSub(claims.sub);
    if (!sub) return null;
    // An address the provider has not verified is not one; it does not reach the account at all.
    // Apple sends the flag as the string "true" in some tokens.
    const verified = claims.email_verified === true || claims.email_verified === "true";
    return { sub, email: verified ? cleanEmail(claims.email) : null };
}

/** POST a token request and return the parsed answer, or null. */
async function postForm(url: string, form: Record<string, string>): Promise<Record<string, unknown> | null> {
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
            body: new URLSearchParams(form).toString(),
        });
        if (!response.ok) return null;
        return (await response.json()) as Record<string, unknown>;
    } catch {
        return null;
    }
}

const google: Provider = {
    id: "google",
    configured: env => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    authorizeUrl: (env, input) =>
        withQuery(GOOGLE_AUTH_URL, {
            client_id: env.GOOGLE_CLIENT_ID!,
            redirect_uri: input.redirectUri,
            response_type: "code",
            scope: "openid email profile",
            state: input.state,
            nonce: input.nonce,
            code_challenge: input.challenge,
            code_challenge_method: "S256",
            prompt: "select_account",
        }),
    async identify(env, input) {
        const tokens = await postForm(GOOGLE_TOKEN_URL, {
            code: input.code,
            client_id: env.GOOGLE_CLIENT_ID!,
            client_secret: env.GOOGLE_CLIENT_SECRET!,
            redirect_uri: input.redirectUri,
            grant_type: "authorization_code",
            code_verifier: input.verifier,
        });
        return tokens ? readIdToken(tokens.id_token, env.GOOGLE_CLIENT_ID!, input.nonce, input.now) : null;
    },
};

/** GitHub's REST API, which refuses a request without a User-Agent. */
async function githubApi(url: string, accessToken: string): Promise<unknown> {
    try {
        const response = await fetch(url, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: "application/vnd.github+json",
                "User-Agent": "dev-mastery-accounts",
                "X-GitHub-Api-Version": "2022-11-28",
            },
        });
        return response.ok ? await response.json() : null;
    } catch {
        return null;
    }
}

/** GitHub is plain OAuth, not OpenID Connect: the id comes from its API, with a token used once. */
const github: Provider = {
    id: "github",
    configured: env => Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
    authorizeUrl: (env, input) =>
        withQuery(GITHUB_AUTH_URL, {
            client_id: env.GITHUB_CLIENT_ID!,
            redirect_uri: input.redirectUri,
            // Only the addresses. The account id is public and needs no scope; no repository access.
            scope: "user:email",
            state: input.state,
            code_challenge: input.challenge,
            code_challenge_method: "S256",
            prompt: "select_account",
        }),
    async identify(env, input) {
        const tokens = await postForm(GITHUB_TOKEN_URL, {
            code: input.code,
            client_id: env.GITHUB_CLIENT_ID!,
            client_secret: env.GITHUB_CLIENT_SECRET!,
            redirect_uri: input.redirectUri,
            code_verifier: input.verifier,
        });
        // GitHub answers 200 with an `error` field for a bad code, so the token is what counts.
        const accessToken = tokens?.access_token;
        if (typeof accessToken !== "string" || !accessToken) return null;

        const user = (await githubApi(GITHUB_USER_URL, accessToken)) as { id?: unknown } | null;
        if (!user || typeof user.id !== "number" || !Number.isSafeInteger(user.id)) return null;

        // Without an address the sign-in still works; the account just has none yet.
        const emails = await githubApi(GITHUB_EMAILS_URL, accessToken);
        const primary = Array.isArray(emails)
            ? (emails as { email?: unknown; primary?: unknown; verified?: unknown }[]).find(
                  entry => entry?.primary === true && entry.verified === true,
              )
            : undefined;
        const email = cleanEmail(primary?.email);
        // GitHub's "keep my address private" placeholder receives no mail.
        return {
            sub: String(user.id),
            email: email && !email.endsWith("@users.noreply.github.com") ? email : null,
        };
    },
};

function base64Url(bytes: Uint8Array): string {
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The bytes of a `.p8` file, however it was pasted: with or without its lines and BEGIN/END. */
function pkcs8FromPem(pem: string): Uint8Array<ArrayBuffer> {
    const body = pem
        .replace(/\\n/g, "\n")
        .replace(/-----[A-Z ]+-----/g, "")
        .replace(/\s+/g, "");
    return Uint8Array.from(atob(body), char => char.charCodeAt(0));
}

/**
 * Apple has no fixed client secret: it is a JWT signed with the key from the developer account
 * (ES256). Null when the key in the secret cannot be read, which is a setup mistake worth a log line.
 */
export async function appleClientSecret(env: Env, now: number): Promise<string | null> {
    const encoder = new TextEncoder();
    const part = (value: unknown) => base64Url(encoder.encode(JSON.stringify(value)));
    const signed = `${part({ alg: "ES256", kid: env.APPLE_KEY_ID })}.${part({
        iss: env.APPLE_TEAM_ID,
        iat: now,
        exp: now + APPLE_SECRET_TTL_SECONDS,
        aud: APPLE_ISSUER,
        sub: env.APPLE_CLIENT_ID,
    })}`;
    try {
        const key = await crypto.subtle.importKey(
            "pkcs8",
            pkcs8FromPem(env.APPLE_PRIVATE_KEY!),
            { name: "ECDSA", namedCurve: "P-256" },
            false,
            ["sign"],
        );
        // WebCrypto's ECDSA signature is the raw r||s that JWS wants, not DER.
        const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, encoder.encode(signed));
        return `${signed}.${base64Url(new Uint8Array(signature))}`;
    } catch (error) {
        console.error("apple key unreadable", error instanceof Error ? error.message : String(error));
        return null;
    }
}

const apple: Provider = {
    id: "apple",
    configured: env =>
        Boolean(env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY),
    authorizeUrl: (env, input) =>
        withQuery(APPLE_AUTH_URL, {
            client_id: env.APPLE_CLIENT_ID!,
            redirect_uri: input.redirectUri,
            response_type: "code",
            // Asking for the address makes Apple require form_post: the callback arrives as a POST.
            response_mode: "form_post",
            scope: "email",
            state: input.state,
            nonce: input.nonce,
        }),
    async identify(env, input) {
        const secret = await appleClientSecret(env, input.now);
        if (!secret) return null;
        const tokens = await postForm(APPLE_TOKEN_URL, {
            code: input.code,
            client_id: env.APPLE_CLIENT_ID!,
            client_secret: secret,
            redirect_uri: input.redirectUri,
            grant_type: "authorization_code",
        });
        return tokens
            ? readIdToken(tokens.id_token, env.APPLE_CLIENT_ID!, input.nonce, input.now, [APPLE_ISSUER])
            : null;
    },
};

export const PROVIDERS: Readonly<Record<ProviderId, Provider>> = { google, github, apple };
