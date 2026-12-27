import { normalizeBaseUrl, type ApiResult, type AuthSuccess, type Empty, type Role } from "./client";
import { sanitizeEntitlements, type Entitlement } from "./entitlements";

/**
 * The account routes every app shares and Git Mastery can use too: email, password reset, sign-in
 * with Google, GitHub or Apple, and buying. Unlike `createAccountClient` this is not bound to an app id, because none of
 * these routes is per app.
 *
 * Like the rest of the package nothing throws: every call returns a result object.
 */

export type OAuthProvider = "google" | "github" | "apple";
/** In the order the buttons are shown. */
export const OAUTH_PROVIDERS: readonly OAuthProvider[] = ["google", "apple", "github"];
export const OAUTH_PROVIDER_NAMES: Readonly<Record<OAuthProvider, string>> = {
    google: "Google",
    github: "GitHub",
    apple: "Apple",
};

export function isOAuthProvider(value: unknown): value is OAuthProvider {
    return OAUTH_PROVIDERS.includes(value as OAuthProvider);
}

export interface AccountProfile {
    username: string;
    role: Role;
    email: string | null;
    emailVerified: boolean;
    hasPassword: boolean;
    google: boolean;
    /** Every provider the account can sign in with. Older Workers leave it out. */
    providers?: OAuthProvider[];
    entitlements: Entitlement[];
}

export interface Catalog {
    enabled: boolean;
    currency: string;
    /** Dev Mastery Pro, the one product: its price now, the regular price, and whether a launch price is on. */
    pro: {
        amount: number;
        regularAmount: number;
        earlyBird: boolean;
        /** When the launch price ends (ISO time), or null. Older Workers leave it out. */
        earlyBirdUntil?: string | null;
    };
}

export interface Purchase {
    id: string;
    sku: string;
    amount: number;
    currency: string;
    status: "paid" | "refunded";
    paidAt: string | null;
}

export interface BillingClient {
    readonly enabled: boolean;
    /** The Worker's address, without a trailing slash; empty without accounts. */
    readonly baseUrl: string;
    catalog(): Promise<ApiResult<Catalog>>;
    profile(token: string): Promise<ApiResult<AccountProfile>>;
    /** Set or change the address (null removes it). The password re-confirms who is asking. */
    setEmail(
        token: string,
        email: string | null,
        password: string,
    ): Promise<ApiResult<{ email: string | null; emailVerified: boolean; sent: boolean }>>;
    resendVerification(token: string): Promise<ApiResult<{ emailVerified: boolean; sent: boolean }>>;
    requestPasswordReset(email: string): Promise<ApiResult<Empty>>;
    /** The providers the Worker has set up, so no button leads nowhere. */
    providers(): Promise<ApiResult<{ providers: OAuthProvider[] }>>;
    /**
     * Where to send the browser for a provider. `bind` is this browser's secret (`oauthBind`); `link`
     * with a session adds the provider to that account instead of signing in.
     */
    startOAuth(
        provider: OAuthProvider,
        returnTo: string,
        options: { bind: string; link?: boolean; token?: string },
    ): Promise<ApiResult<{ url: string }>>;
    /** Trade the one-time code of a sign-in for a session. */
    exchangeOAuthCode(code: string, bind: string): Promise<ApiResult<AuthSuccess>>;
    /** Finish linking with the one-time code the Worker sent back. */
    linkOAuthCode(code: string, bind: string): Promise<ApiResult<{ linked: OAuthProvider }>>;
    unlinkProvider(token: string, provider: OAuthProvider): Promise<ApiResult<Empty>>;
    entitlements(token: string): Promise<ApiResult<{ entitlements: Entitlement[] }>>;
    /** Open Stripe Checkout for a product (only "pro" exists) and return its address. */
    checkout(token: string, sku: string, returnTo: string): Promise<ApiResult<{ url: string }>>;
    portal(token: string, returnTo: string): Promise<ApiResult<{ url: string }>>;
    restore(token: string): Promise<ApiResult<{ restored: number; entitlements: Entitlement[] }>>;
    purchases(token: string): Promise<ApiResult<{ purchases: Purchase[] }>>;
    receipt(token: string, purchaseId: string): Promise<ApiResult<{ url: string }>>;
}

const DEFAULT_TIMEOUT_MS = 15_000;

export function createBillingClient(options: {
    baseUrl: string | undefined;
    fetch?: typeof fetch;
    timeoutMs?: number;
}): BillingClient {
    const baseUrl = normalizeBaseUrl(options.baseUrl);
    const enabled = baseUrl.length > 0;
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    async function call<T>(
        path: string,
        init: { method?: "GET" | "POST"; body?: unknown; token?: string } = {},
    ): Promise<ApiResult<T>> {
        if (!enabled) return { ok: false, code: "accounts_disabled", status: 0, retryable: false };
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await (options.fetch ?? globalThis.fetch)(`${baseUrl}${path}`, {
                method: init.method ?? "GET",
                headers: {
                    ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
                    ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
                },
                body: init.body === undefined ? undefined : JSON.stringify(init.body),
                signal: controller.signal,
            });
            if (response.status === 204) return { ok: true } as ApiResult<T>;
            const parsed: unknown = await response.json().catch(() => ({}));
            const payload = (parsed && typeof parsed === "object" ? parsed : {}) as Record<string, unknown>;
            if (!response.ok) {
                return {
                    ok: false,
                    code: typeof payload.error === "string" ? payload.error : "http_error",
                    status: response.status,
                    retryable: response.status >= 500 || response.status === 429,
                };
            }
            return { ok: true, ...payload } as ApiResult<T>;
        } catch {
            return { ok: false, code: "network_error", status: 0, retryable: true };
        } finally {
            clearTimeout(timer);
        }
    }

    const withEntitlements = <T extends { entitlements?: unknown }>(result: ApiResult<T>): ApiResult<T> =>
        result.ok ? ({ ...result, entitlements: sanitizeEntitlements(result.entitlements) } as ApiResult<T>) : result;

    return {
        enabled,
        baseUrl,
        catalog: () => call<Catalog>("/v1/billing/catalog"),
        profile: async token => withEntitlements(await call<AccountProfile>("/v1/account/profile", { token })),
        setEmail: (token, email, password) =>
            call("/v1/account/email", { method: "POST", token, body: { email, password } }),
        resendVerification: token => call("/v1/account/email/resend", { method: "POST", token }),
        requestPasswordReset: email =>
            call<Empty>("/v1/auth/password-reset/request", { method: "POST", body: { email } }),
        async providers() {
            const result = await call<{ providers?: unknown }>("/v1/auth/providers");
            if (!result.ok) return result;
            const providers = Array.isArray(result.providers) ? result.providers.filter(isOAuthProvider) : [];
            return { ok: true, providers };
        },
        startOAuth: (provider, returnTo, start) =>
            call(`/v1/auth/${provider}/start`, {
                method: "POST",
                token: start.token,
                body: { returnTo, bind: start.bind, ...(start.link ? { link: true } : {}) },
            }),
        linkOAuthCode: (code, bind) =>
            call("/v1/auth/oauth/exchange", { method: "POST", body: { code, bind, link: true } }),
        async exchangeOAuthCode(code, bind) {
            const result = await call<Record<string, unknown>>("/v1/auth/oauth/exchange", {
                method: "POST",
                body: { code, bind },
            });
            if (!result.ok) return result;
            const { token, expiresAt, username, role } = result;
            if (typeof token !== "string" || typeof username !== "string") {
                return { ok: false, code: "bad_response", status: 200, retryable: true };
            }
            return {
                ok: true,
                token,
                username,
                expiresAt: typeof expiresAt === "string" ? expiresAt : "",
                role: role === "teacher" ? "teacher" : "student",
            };
        },
        unlinkProvider: (token, provider) =>
            call<Empty>(`/v1/account/${provider}/unlink`, { method: "POST", token }),
        entitlements: async token =>
            withEntitlements(await call<{ entitlements: Entitlement[] }>("/v1/billing/entitlements", { token })),
        checkout: (token, sku, returnTo) =>
            call("/v1/billing/checkout", { method: "POST", token, body: { sku, returnTo } }),
        portal: (token, returnTo) => call("/v1/billing/portal", { method: "POST", token, body: { returnTo } }),
        restore: async token =>
            withEntitlements(
                await call<{ restored: number; entitlements: Entitlement[] }>("/v1/billing/restore", {
                    method: "POST",
                    token,
                }),
            ),
        purchases: token => call("/v1/billing/purchases", { token }),
        receipt: (token, purchaseId) => call(`/v1/billing/receipt?id=${encodeURIComponent(purchaseId)}`, { token }),
    };
}

/** What the Worker put in the fragment when it sent the browser back. */
export type ReturnSignal =
    | { kind: "login"; code: string }
    | { kind: "link"; code: string }
    | { kind: "linked"; provider: OAuthProvider }
    | { kind: "auth-error"; code: string }
    | { kind: "purchase"; outcome: "done" | "cancelled" }
    | null;

export function readReturnSignal(hash: string): ReturnSignal {
    const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
    const login = params.get("mastery-login");
    if (login && /^[A-Za-z0-9_-]{16,128}$/.test(login)) return { kind: "login", code: login };
    const link = params.get("mastery-link");
    if (link && /^[A-Za-z0-9_-]{16,128}$/.test(link)) return { kind: "link", code: link };
    const error = params.get("mastery-auth-error");
    if (error && /^[a-z_]{1,40}$/.test(error)) return { kind: "auth-error", code: error };
    const purchase = params.get("mastery-purchase");
    if (purchase === "done" || purchase === "cancelled") return { kind: "purchase", outcome: purchase };
    return null;
}

/**
 * Read the signal once and take it out of the address bar, so a reload or a shared link does not
 * replay it. Null outside a browser and when there is nothing to read.
 */
export function takeReturnSignal(): ReturnSignal {
    if (typeof window === "undefined") return null;
    const signal = readReturnSignal(window.location.hash);
    if (signal) {
        try {
            window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
        } catch {
            // A sandboxed frame may refuse; the signal is still read once per page load.
        }
    }
    return signal;
}

const BIND_KEY = "dev-mastery-oauth-bind";
let memoryBind: string | null = null;

/**
 * This browser's sign-in secret. The Worker hands a session (or a link) only to whoever can send the
 * same value it was given at the start, so a sign-in link someone else made and sent over is worth
 * nothing here. Kept in localStorage because the way back from a provider is a fresh page load.
 */
export function oauthBind(): string {
    try {
        const stored = window.localStorage.getItem(BIND_KEY);
        if (stored && /^[A-Za-z0-9_-]{32,128}$/.test(stored)) return stored;
    } catch {
        // No storage: the value below lasts as long as the page, which is not long enough to sign in.
    }
    if (!memoryBind) {
        const bytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
        memoryBind = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
    }
    try {
        window.localStorage.setItem(BIND_KEY, memoryBind);
    } catch {
        // As above.
    }
    return memoryBind;
}

/** This page's address without its fragment: where the providers and Checkout send the browser back. */
export function currentReturnTo(): string {
    if (typeof window === "undefined") return "";
    return window.location.origin + window.location.pathname + window.location.search;
}

/** "12 €" / "€12", in the person's language. */
export function formatPrice(amount: number, currency: string, language: string): string {
    try {
        return new Intl.NumberFormat(language, {
            style: "currency",
            currency: currency.toUpperCase(),
            minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
        }).format(amount / 100);
    } catch {
        return `${(amount / 100).toFixed(2)} ${currency.toUpperCase()}`;
    }
}
