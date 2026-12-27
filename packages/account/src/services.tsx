"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
    createBillingClient,
    currentReturnTo,
    takeReturnSignal,
    type BillingClient,
    type ReturnSignal,
} from "./billing";
import { normalizeBaseUrl, type ApiResult, type AuthSuccess } from "./client";
import { createAccountTranslator, type AccountStringKey, type AccountTranslate } from "./strings";
import { HallOfFameCard } from "./ui/HallOfFameAsk";
import { ProSkinEffect } from "./ui/ProSkinEffect";

/**
 * The account routes every app shares, whoever keeps the session: email, password reset, Google
 * sign-in, buying Pro and the Pro skins.
 *
 * `<AuthProvider>` (every level app) provides this from its engine. Git Mastery and the hub keep
 * their sessions their own way and wrap their pages in `<AccountServicesProvider>` instead, so the
 * same Google button, "forgot password", email section and Pro section work there too.
 */

export interface AccountServices {
    /** Whether this build has an account API at all. */
    enabled: boolean;
    /** The signed-in name, or null. */
    username: string | null;
    signedIn: boolean;
    /** The active language, for prices and dates. */
    language: string;
    t: AccountTranslate;
    billing: BillingClient;
    /** Run a call with the session's token; a rejected token signs out. */
    authed<T>(call: (token: string) => Promise<ApiResult<T>>): Promise<ApiResult<T>>;
    /**
     * What the Worker said when it sent the browser back here (Google, Checkout), read once on load.
     * A Google sign-in code is already exchanged by the time this is set; it shows up as `login`.
     */
    returnSignal: ReturnSignal;
    clearReturnSignal(): void;
    /** Send the browser to Google. With `link`, adds Google to the signed-in account instead. */
    signInWithGoogle(options?: { link?: boolean }): Promise<ApiResult<{ url: string }>>;
}

const ServicesContext = createContext<AccountServices | null>(null);

export function useAccountServices(): AccountServices {
    const context = useContext(ServicesContext);
    if (!context) throw new Error("useAccountServices must be used inside <AuthProvider> or <AccountServicesProvider>");
    return context;
}

/** The services, or null outside any provider: for UI that may also be rendered without one. */
export function useOptionalAccountServices(): AccountServices | null {
    return useContext(ServicesContext);
}

export function AccountServicesContext({ value, children }: { value: AccountServices; children: ReactNode }) {
    return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}

/**
 * Coming back from Google or Checkout: the fragment is read once and taken off the address. A
 * Google sign-in hands over a one-time code, traded here for a session like a password sign-in,
 * and given to `accept`.
 */
export function useReturnSignal(
    enabled: boolean,
    billing: BillingClient,
    accept: (session: AuthSuccess) => void,
): { returnSignal: ReturnSignal; clearReturnSignal: () => void } {
    const [returnSignal, setReturnSignal] = useState<ReturnSignal>(null);
    const acceptRef = useRef(accept);
    acceptRef.current = accept;

    useEffect(() => {
        if (!enabled) return;
        const signal = takeReturnSignal();
        if (!signal) return;
        if (signal.kind !== "login") {
            setReturnSignal(signal);
            return;
        }
        let live = true;
        void billing.exchangeGoogleCode(signal.code).then(result => {
            if (!live) return;
            if (result.ok) {
                acceptRef.current(result);
                setReturnSignal(signal);
            } else {
                setReturnSignal({
                    kind: "auth-error",
                    code: result.code === "invalid_token" ? "expired" : result.code,
                });
            }
        });
        return () => {
            live = false;
        };
    }, [enabled, billing]);

    const clearReturnSignal = useCallback(() => setReturnSignal(null), []);
    return { returnSignal, clearReturnSignal };
}

/** "Continue with Google": the start call, then off to Google. */
export function useGoogleStart(
    billing: BillingClient,
    authed: AccountServices["authed"],
): AccountServices["signInWithGoogle"] {
    return useCallback(
        async (options?: { link?: boolean }) => {
            const start = options?.link
                ? await authed(token => billing.startGoogle(currentReturnTo(), { link: true, token }))
                : await billing.startGoogle(currentReturnTo());
            if (start.ok) window.location.assign(start.url);
            return start;
        },
        [billing, authed],
    );
}

export interface AccountServicesProviderProps {
    /** The Worker's base URL; empty or missing means no accounts in this build. */
    baseUrl: string | undefined;
    language: string;
    /** The session the app keeps, or null when signed out. */
    session: { token: string; username: string } | null;
    /** A Google sign-in came back with a session: store it the app's way. */
    onSession(session: AuthSuccess): void;
    /** The Worker refused the token: forget the session. */
    onExpired?(): void;
    /**
     * The app's own way to run a call with its token, when it has one (Git rotates its token after a
     * password change without a re-render). Without it, `session.token` is used and a 401 calls `onExpired`.
     */
    authed?: AccountServices["authed"];
    messages?: Partial<Record<AccountStringKey, string>>;
    fetch?: typeof fetch;
    children: ReactNode;
}

/** The services for an app that keeps its own session (Git Mastery, the hub). */
export function AccountServicesProvider({
    baseUrl,
    language,
    session,
    onSession,
    onExpired,
    authed: appAuthed,
    messages,
    fetch,
    children,
}: AccountServicesProviderProps) {
    const enabled = normalizeBaseUrl(baseUrl).length > 0;
    const billing = useMemo(() => createBillingClient({ baseUrl, fetch }), [baseUrl, fetch]);
    const t = useMemo(() => createAccountTranslator(language, messages), [language, messages]);
    const token = session?.token ?? null;
    const expiredRef = useRef(onExpired);
    expiredRef.current = onExpired;

    const ownAuthed = useCallback(
        async <T,>(call: (token: string) => Promise<ApiResult<T>>): Promise<ApiResult<T>> => {
            if (!token) return { ok: false, code: "unauthorized", status: 401, retryable: false };
            const result = await call(token);
            if (!result.ok && result.status === 401) expiredRef.current?.();
            return result;
        },
        [token],
    );
    const authed = appAuthed ?? ownAuthed;
    const { returnSignal, clearReturnSignal } = useReturnSignal(enabled, billing, onSession);
    const signInWithGoogle = useGoogleStart(billing, authed);
    const username = session?.username ?? null;

    const value = useMemo<AccountServices>(
        () => ({
            enabled,
            username,
            signedIn: username !== null,
            language,
            t,
            billing,
            authed,
            returnSignal,
            clearReturnSignal,
            signInWithGoogle,
        }),
        [enabled, username, language, t, billing, authed, returnSignal, clearReturnSignal, signInWithGoogle],
    );
    return (
        <AccountServicesContext value={value}>
            <ProSkinEffect />
            {children}
            <HallOfFameCard />
        </AccountServicesContext>
    );
}
