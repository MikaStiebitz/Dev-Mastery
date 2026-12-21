"use client";

import { useEffect, useState } from "react";

import { useOptionalAccountServices } from "./services";

/**
 * Is Pro on sale? The Worker's catalog says so: only with a live Stripe key in production. Until
 * then the Pro locks stay off and every level is free, so merging the code does not lock anything
 * that nobody can buy. Remembered on the device, so a page knows at once on the next visit.
 */

export const SHOP_OPEN_KEY = "dev-mastery-shop-open";

let known: boolean | null = null;
let inflight: Promise<boolean | null> | null = null;

/** For tests: forget what the catalog said on this page. */
export function resetShopOpenForTests(): void {
    known = null;
    inflight = null;
}

function remembered(): boolean | null {
    try {
        const value = window.localStorage.getItem(SHOP_OPEN_KEY);
        return value === "1" ? true : value === "0" ? false : null;
    } catch {
        return null;
    }
}

/** Did an earlier answer say Pro is not on sale? Reads the device's memory only, asks nothing. */
export function shopKnownClosed(): boolean {
    return known === false || (known === null && remembered() === false);
}

/**
 * `open`: true (selling), false (closed: no locks), or null while nothing is known yet.
 * `settled`: the page has its answer (or gave up asking, offline), so a lock may show.
 */
export function useShopOpen(): { open: boolean | null; settled: boolean } {
    const services = useOptionalAccountServices();
    const enabled = services?.enabled ?? false;
    const billing = services?.billing;
    const [state, setState] = useState<{ open: boolean | null; settled: boolean }>({ open: null, settled: false });

    useEffect(() => {
        if (!enabled || !billing) {
            setState({ open: false, settled: true });
            return;
        }
        if (known !== null) {
            setState({ open: known, settled: true });
            return;
        }
        let live = true;
        setState({ open: remembered(), settled: false });
        inflight ??= billing.catalog().then(result => (result.ok ? result.enabled : null));
        void inflight.then(answer => {
            if (answer !== null) {
                known = answer;
                try {
                    window.localStorage.setItem(SHOP_OPEN_KEY, answer ? "1" : "0");
                } catch {
                    // Storage refused: asked again next time.
                }
            } else {
                inflight = null;
            }
            if (live) setState(current => ({ open: answer ?? current.open, settled: true }));
        });
        return () => {
            live = false;
        };
    }, [enabled, billing]);

    return state;
}
