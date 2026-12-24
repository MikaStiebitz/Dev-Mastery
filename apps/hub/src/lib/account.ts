"use client";

import {
    createAccountClient,
    normalizeBaseUrl,
    type ApiResult,
    type AuthSuccess,
    type Empty,
    type Session,
} from "@mastery/account";
import { fetchAccountProgress, type ProgressByApp, type SavesByApp } from "@mastery/app/hubProgress";
import { createHubSessionStore, resolveHubSession } from "@mastery/app/hubSession";
import { useCallback, useEffect, useMemo, useState } from "react";

/**
 * The account on the hub: sign in once at devmastery.org and see every app's progress in it.
 *
 * The hub and every app under it (/git, /sql, /math, ...) share one session on this origin
 * (`@mastery/account` session.ts): a sign-in or sign-out here holds in every app, and one made in an
 * app shows up here, in open tabs too. Git Mastery still asks how to merge this device's save with
 * the account's the first time it sees a session.
 */

/** The Worker's address; empty in a build without accounts, and then the hub shows no account at all. */
export const ACCOUNT_API_URL = normalizeBaseUrl(process.env.NEXT_PUBLIC_ACCOUNT_API_URL);

export type AccountStatus = "idle" | "loading" | "ready" | "offline";

export interface HubAccount {
    enabled: boolean;
    /** The Worker's address; empty in a build without accounts. */
    baseUrl: string;
    session: Session | null;
    status: AccountStatus;
    /** Each live app's progress in the account, once loaded. */
    progress: ProgressByApp | null;
    /** The same, unsummarized (per level, with times), for the progress overview. */
    saves: SavesByApp | null;
    signIn(username: string, password: string): Promise<ApiResult<AuthSuccess>>;
    register(username: string, password: string): Promise<ApiResult<AuthSuccess>>;
    signOut(): Promise<void>;
    changePassword(newPassword: string): Promise<ApiResult<Empty>>;
    deleteAccount(password: string): Promise<ApiResult<Empty>>;
    refresh(): Promise<void>;
    /** A session that came back from elsewhere (a Google sign-in): store it like a sign-in. */
    acceptSession(result: AuthSuccess): void;
    /** The Worker refused the token: forget the session on this device. */
    expire(): void;
}

export function useHubAccount(baseUrl: string = ACCOUNT_API_URL): HubAccount {
    const enabled = baseUrl.length > 0;
    // The client's app id only names `/v1/apps/:app` routes, which the hub never calls.
    const client = useMemo(() => createAccountClient({ baseUrl, app: "dev" }), [baseUrl]);
    const store = useMemo(() => createHubSessionStore(), []);
    const [session, setSession] = useState<Session | null>(null);
    const [status, setStatus] = useState<AccountStatus>("idle");
    const [progress, setProgress] = useState<ProgressByApp | null>(null);
    const [saves, setSaves] = useState<SavesByApp | null>(null);

    const forget = useCallback(() => {
        store.clear();
        setSession(null);
        setProgress(null);
        setSaves(null);
        setStatus("idle");
    }, [store]);

    const load = useCallback(
        async (current: Session | null) => {
            if (!enabled || !current) return;
            setStatus("loading");
            const result = await fetchAccountProgress({ baseUrl, token: current.token });
            if (result.expired) return forget();
            setProgress(result.progress);
            setSaves(result.saves);
            setStatus(result.ok ? "ready" : "offline");
        },
        [baseUrl, enabled, forget],
    );

    // After mount, like every app: a static page cannot know at build time who is signed in.
    useEffect(() => {
        if (!enabled) return;
        const found = resolveHubSession(store);
        let current = found?.token ?? null;
        setSession(found);
        void load(found);
        // A sign-in, sign-out or rename in another tab, the hub's or any app's on this origin.
        const onStorage = (event: StorageEvent) => {
            if (event.key !== null && !event.key.startsWith("dev-mastery-")) return;
            const next = store.read();
            setSession(next);
            if (!next) {
                current = null;
                setProgress(null);
                setSaves(null);
                setStatus("idle");
            } else if (next.token !== current) {
                current = next.token;
                void load(next);
            }
        };
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, [enabled, load, store]);

    const accept = useCallback(
        (result: ApiResult<AuthSuccess>) => {
            if (!result.ok) return;
            const next: Session = { token: result.token, username: result.username, role: result.role ?? null };
            store.write(next);
            setSession(next);
            void load(next);
        },
        [load, store],
    );

    return {
        enabled,
        baseUrl,
        session,
        status,
        progress,
        saves,
        async signIn(username, password) {
            const result = await client.login(username.trim(), password);
            accept(result);
            return result;
        },
        async register(username, password) {
            const result = await client.register(username.trim(), password);
            accept(result);
            return result;
        },
        async signOut() {
            const token = session?.token;
            forget();
            if (token) await client.logout(token);
        },
        async changePassword(newPassword) {
            if (!session) return { ok: false, code: "unauthorized", status: 401, retryable: false };
            const result = await client.changePassword(session.token, newPassword);
            // The server ends every session with the old password, this one too: sign in again with the new one.
            if (result.ok) {
                const again = await client.login(session.username, newPassword);
                if (again.ok) accept(again);
                else forget();
            }
            return result;
        },
        async deleteAccount(password) {
            if (!session) return { ok: false, code: "unauthorized", status: 401, retryable: false };
            const result = await client.deleteAccount(session.token, password);
            if (result.ok) forget();
            return result;
        },
        refresh: () => load(session),
        acceptSession: result => accept({ ...result, ok: true }),
        expire: forget,
    };
}
