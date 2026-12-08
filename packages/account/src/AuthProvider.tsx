"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    useSyncExternalStore,
    type ReactNode,
} from "react";

import {
    createBillingClient,
    currentReturnTo,
    takeReturnSignal,
    type BillingClient,
    type ReturnSignal,
} from "./billing";
import { createAccountClient, normalizeBaseUrl, type ApiResult } from "./client";
import {
    createAccountEngine,
    SIGNED_OUT,
    type AccountEngine,
    type AccountSnapshot,
    type LevelProgressSource,
} from "./engine";
import type { LevelEntry } from "./levels";
import type { Outbox } from "./outbox";
import { createSessionStore } from "./session";
import { createAccountTranslator, type AccountStringKey, type AccountTranslate } from "./strings";

/**
 * The optional account for a level-based Mastery app.
 *
 * Mount it once near the root. Without a base URL it still provides a context, so nothing has to
 * guard against a missing provider, but `enabled` is false and it makes no requests at all.
 */

export interface AccountContextValue
    extends AccountSnapshot,
        Omit<AccountEngine, "start" | "getSnapshot" | "subscribe"> {
    /** Whether this build has an account API at all. */
    enabled: boolean;
    signedIn: boolean;
    /** This app's id on the Worker, e.g. "sql": what its pro course and certificates are sold under. */
    app: string;
    /** The app's name as people know it, e.g. "SQL Mastery". */
    appName: string;
    /** The active language, for prices and dates. */
    language: string;
    /** The account UI's strings in the active language. */
    t: AccountTranslate;
    /** Email, password reset, Google and buying: the routes every app shares. */
    billing: BillingClient;
    /**
     * What the Worker said when it sent the browser back here (Google, Checkout), read once on load.
     * A Google sign-in code is already exchanged by the time this is set; it shows up as `login`.
     */
    returnSignal: ReturnSignal;
    clearReturnSignal(): void;
    /** Send the browser to Google. With `link`, adds Google to the signed-in account instead. */
    signInWithGoogle(options?: { link?: boolean }): Promise<ApiResult<{ url: string }>>;
}

export interface AuthProviderProps {
    /** The Worker's base URL; empty or missing means no accounts in this build. */
    baseUrl: string | undefined;
    /** This app's id on the Worker, e.g. "sql". */
    app: string;
    appName: string;
    progress: LevelProgressSource;
    outbox: Outbox<LevelEntry>;
    /** The app's active language. The account strings fall back to English for one they lack. */
    language: string;
    messages?: Partial<Record<AccountStringKey, string>>;
    /** Injected in tests. */
    fetch?: typeof fetch;
    debounceMs?: number;
    backoffMs?: readonly number[];
    children: ReactNode;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function useAccount(): AccountContextValue {
    const context = useContext(AccountContext);
    if (!context) throw new Error("useAccount must be used inside <AuthProvider>");
    return context;
}

/** The account, or null outside `<AuthProvider>`: for UI that may also be rendered without one. */
export function useOptionalAccount(): AccountContextValue | null {
    return useContext(AccountContext);
}

export function AuthProvider({
    baseUrl,
    app,
    appName,
    progress,
    outbox,
    language,
    messages,
    fetch,
    debounceMs,
    backoffMs,
    children,
}: AuthProviderProps) {
    const engine = useMemo(
        () =>
            createAccountEngine({
                client: createAccountClient({ baseUrl, app, fetch }),
                session: createSessionStore(app),
                outbox,
                progress,
                debounceMs,
                backoffMs,
            }),
        [baseUrl, app, fetch, outbox, progress, debounceMs, backoffMs],
    );
    const enabled = normalizeBaseUrl(baseUrl).length > 0;
    const billing = useMemo(() => createBillingClient({ baseUrl, fetch }), [baseUrl, fetch]);
    const [returnSignal, setReturnSignal] = useState<ReturnSignal>(null);

    // Coming back from Google or Checkout: the fragment is read once and taken off the address. A
    // Google sign-in hands over a one-time code, traded here for a session like a password sign-in.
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
                engine.acceptSession(result);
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
    }, [enabled, billing, engine]);

    const clearReturnSignal = useCallback(() => setReturnSignal(null), []);
    const signInWithGoogle = useCallback(
        async (options?: { link?: boolean }) => {
            const start = options?.link
                ? await engine.authed(token => billing.startGoogle(currentReturnTo(), { link: true, token }))
                : await billing.startGoogle(currentReturnTo());
            if (start.ok) window.location.assign(start.url);
            return start;
        },
        [billing, engine],
    );

    // Restored after mount rather than during render: these apps are static exports, so the
    // server-rendered HTML cannot know whether anyone is signed in, and reading localStorage while
    // rendering would produce markup that does not match what hydration expects.
    useEffect(() => engine.start(), [engine]);

    const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot, () => SIGNED_OUT);
    const t = useMemo(() => createAccountTranslator(language, messages), [language, messages]);

    const value = useMemo<AccountContextValue>(
        () => ({
            ...snapshot,
            enabled,
            signedIn: snapshot.username !== null,
            app,
            appName,
            language,
            t,
            register: engine.register,
            signIn: engine.signIn,
            signOut: engine.signOut,
            syncNow: engine.syncNow,
            checkUsername: engine.checkUsername,
            changePassword: engine.changePassword,
            changeUsername: engine.changeUsername,
            deleteAccount: engine.deleteAccount,
            resetProgress: engine.resetProgress,
            authed: engine.authed,
            setRole: engine.setRole,
            adoptRole: engine.adoptRole,
            acceptSession: engine.acceptSession,
            billing,
            returnSignal,
            clearReturnSignal,
            signInWithGoogle,
        }),
        [
            snapshot,
            enabled,
            app,
            appName,
            language,
            t,
            engine,
            billing,
            returnSignal,
            clearReturnSignal,
            signInWithGoogle,
        ],
    );

    return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
