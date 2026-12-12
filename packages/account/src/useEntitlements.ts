"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { hasAccess, isPro, sanitizeEntitlements, type Entitlement } from "./entitlements";
import { useOptionalAccountServices } from "./services";
import { SHARED_SESSION_KEYS } from "./session";

/**
 * What the signed-in account has bought, for deciding what to show.
 *
 * Remembered on the device per account, so a pro level a learner owns opens offline and without a
 * flash of the Pro lock on every load, then refreshed from the Worker: when the account changes, and
 * when the browser comes back from Checkout. Signed out, or without accounts, it is empty.
 */

export const ENTITLEMENTS_CACHE_PREFIX = "mastery-entitlements:";

function readCache(username: string | null): Entitlement[] {
    if (!username || typeof window === "undefined") return [];
    try {
        return sanitizeEntitlements(
            JSON.parse(window.localStorage.getItem(ENTITLEMENTS_CACHE_PREFIX + username) ?? "[]"),
        );
    } catch {
        return [];
    }
}

/**
 * Whether the account signed in on this origin had Pro the last time the page asked, without React:
 * for terminal commands that answer at once (Git's and SQL's `coffee`). False when signed out.
 */
export function readCachedPro(): boolean {
    if (typeof window === "undefined") return false;
    let username: string | null = null;
    try {
        username = window.localStorage.getItem(SHARED_SESSION_KEYS.username);
    } catch {
        return false;
    }
    return isPro(readCache(username));
}

function writeCache(username: string, entitlements: Entitlement[]): void {
    try {
        window.localStorage.setItem(ENTITLEMENTS_CACHE_PREFIX + username, JSON.stringify(entitlements));
    } catch {
        // Storage refused: the list is fetched again next time.
    }
}

export interface EntitlementsState {
    entitlements: Entitlement[];
    /** True until the first answer from the Worker this page load (the cached list is shown meanwhile). */
    loading: boolean;
    has(sku: string): boolean;
    /** Does this account have Dev Mastery Pro? */
    pro: boolean;
    refresh(): Promise<void>;
    /** Ask Stripe again for purchases this account is missing. Returns how many came back. */
    restore(): Promise<number | null>;
}

/**
 * One answer per account and page, shared by every component that asks (the skin, a Pro lock, the
 * account dialog): the first caller fetches, the others wait for that same request, and an update
 * reaches all of them.
 */
const listeners = new Set<(username: string, next: Entitlement[]) => void>();
const inflight = new Map<string, Promise<void>>();
const fetchedAt = new Map<string, number>();
/** A second component mounting soon after the first reuses its answer instead of asking again. */
const FRESH_MS = 30_000;

function publish(username: string, next: Entitlement[]): void {
    writeCache(username, next);
    for (const listener of listeners) listener(username, next);
}

/** For tests: forget which accounts were already fetched on this page. */
export function resetEntitlementsForTests(): void {
    inflight.clear();
    fetchedAt.clear();
}

export function useEntitlements(): EntitlementsState {
    const account = useOptionalAccountServices();
    // Outside any account provider (Git's sponsor dialog and theme sit above its account layer):
    // the device's last answer for the account signed in on this origin, and no requests.
    const outside = account === null;
    const [outsideName, setOutsideName] = useState<string | null>(null);
    useEffect(() => {
        if (!outside) return;
        const read = () => {
            try {
                setOutsideName(window.localStorage.getItem(SHARED_SESSION_KEYS.username));
            } catch {
                setOutsideName(null);
            }
        };
        read();
        window.addEventListener("storage", read);
        return () => window.removeEventListener("storage", read);
    }, [outside]);
    const username = outside ? outsideName : (account?.username ?? null);
    const enabled = account?.enabled ?? false;
    // The context value changes with every sync status; the calls below only need the latest one,
    // and must not refetch each time it changes.
    const accountRef = useRef(account);
    accountRef.current = account;
    const [entitlements, setEntitlements] = useState<Entitlement[]>(() => readCache(username));
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const listener = (who: string, next: Entitlement[]) => {
            if (who === username) setEntitlements(next);
        };
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
        };
    }, [username]);

    const fetchNow = useCallback(
        async (force: boolean) => {
            const current = accountRef.current;
            if (!current) {
                setEntitlements(readCache(username));
                setLoading(false);
                return;
            }
            if (!enabled || !username) {
                setEntitlements([]);
                setLoading(false);
                return;
            }
            const recent = Date.now() - (fetchedAt.get(username) ?? 0) < FRESH_MS;
            if (!force && recent && !inflight.has(username)) {
                setLoading(false);
                return;
            }
            let request = inflight.get(username);
            if (!request) {
                request = (async () => {
                    const result = await current.authed(token => current.billing.entitlements(token));
                    // Offline or a Worker without billing: keep what the device remembers.
                    if (result.ok) {
                        fetchedAt.set(username, Date.now());
                        publish(username, result.entitlements);
                    }
                })().finally(() => inflight.delete(username));
                inflight.set(username, request);
            }
            await request;
            setLoading(false);
        },
        [enabled, username],
    );

    const refresh = useCallback(() => fetchNow(true), [fetchNow]);

    const restore = useCallback(async () => {
        const current = accountRef.current;
        if (!enabled || !username || !current) return null;
        const result = await current.authed(token => current.billing.restore(token));
        if (!result.ok) return null;
        publish(username, result.entitlements);
        return result.restored;
    }, [enabled, username]);

    // A new account (or none) shows its own cached list at once.
    useEffect(() => {
        setEntitlements(readCache(username));
        setLoading(true);
        void fetchNow(false);
    }, [username, fetchNow]);

    // Back from Checkout: the webhook usually lands before the browser does, but not always, so
    // ask once more a few seconds later.
    const purchased = account?.returnSignal?.kind === "purchase" && account.returnSignal.outcome === "done";
    useEffect(() => {
        if (!purchased) return;
        void refresh();
        const again = setTimeout(() => void refresh(), 4000);
        return () => clearTimeout(again);
    }, [purchased, refresh]);

    return {
        entitlements,
        loading,
        has: useCallback((sku: string) => hasAccess(entitlements, sku), [entitlements]),
        pro: isPro(entitlements),
        refresh,
        restore,
    };
}
