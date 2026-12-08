"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useOptionalAccount } from "./AuthProvider";
import { hasAccess, sanitizeEntitlements, type Entitlement } from "./entitlements";

/**
 * What the signed-in account has bought, for deciding what to show.
 *
 * Remembered on the device per account, so a pro course a learner owns opens offline and without a
 * flash of the paywall on every load, then refreshed from the Worker: when the account changes, and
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
    refresh(): Promise<void>;
    /** Ask Stripe again for purchases this account is missing. Returns how many came back. */
    restore(): Promise<number | null>;
}

export function useEntitlements(): EntitlementsState {
    const account = useOptionalAccount();
    const username = account?.username ?? null;
    const enabled = account?.enabled ?? false;
    // The context value changes with every sync status; the calls below only need the latest one,
    // and must not refetch each time it changes.
    const accountRef = useRef(account);
    accountRef.current = account;
    const [entitlements, setEntitlements] = useState<Entitlement[]>(() => readCache(username));
    const [loading, setLoading] = useState(true);

    const adopt = useCallback(
        (next: Entitlement[]) => {
            setEntitlements(next);
            if (username) writeCache(username, next);
        },
        [username],
    );

    const refresh = useCallback(async () => {
        const current = accountRef.current;
        if (!enabled || !username || !current) {
            setEntitlements([]);
            setLoading(false);
            return;
        }
        const result = await current.authed(token => current.billing.entitlements(token));
        // Offline or a Worker without billing: keep what the device remembers.
        if (result.ok) adopt(result.entitlements);
        setLoading(false);
    }, [enabled, username, adopt]);

    const restore = useCallback(async () => {
        const current = accountRef.current;
        if (!enabled || !username || !current) return null;
        const result = await current.authed(token => current.billing.restore(token));
        if (!result.ok) return null;
        adopt(result.entitlements);
        return result.restored;
    }, [enabled, username, adopt]);

    // A new account (or none) shows its own cached list at once.
    useEffect(() => {
        setEntitlements(readCache(username));
        setLoading(true);
        void refresh();
    }, [username, refresh]);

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
        refresh,
        restore,
    };
}
