"use client";

import { useSyncExternalStore } from "react";

import { readArcade, useArcade } from "~/lib/arcade/store";
import { useProgress, type Progress } from "~/lib/progress";
import {
    coinBalance,
    coinsEarned,
    EMPTY_SHOP,
    findItem,
    parseShop,
    purchase,
    SHOP_KEY,
    type PurchaseResult,
    type ShopItemId,
    type ShopState,
    type ThemeId,
} from "~/lib/shop";

/** The shop's state in localStorage, shared between components and tabs. Pure rules are in `lib/shop.ts`. */
const CHANGE_EVENT = "sql-mastery-shop-change";

// ── The store ────────────────────────────────────────────────────────────────

let cache: { raw: string | null; state: ShopState } | undefined;

export function readShop(): ShopState {
    let raw: string | null = null;
    try {
        raw = localStorage.getItem(SHOP_KEY);
    } catch {
        // Storage blocked: the shop lasts for this page only.
    }
    if (cache && cache.raw === raw) return cache.state;
    cache = { raw, state: parseShop(raw) };
    return cache.state;
}

export function subscribeShop(onChange: () => void) {
    const onStorage = (event: StorageEvent) => {
        if (event.key === SHOP_KEY) onChange();
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
        window.removeEventListener(CHANGE_EVENT, onChange);
        window.removeEventListener("storage", onStorage);
    };
}

function save(next: ShopState) {
    try {
        localStorage.setItem(SHOP_KEY, JSON.stringify(next));
    } catch {
        cache = { raw: cache?.raw ?? null, state: next };
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Buys `id` with the coins the learner has now. Returns whether it went through. */
export function buyItem(id: string, progress: Progress): PurchaseResult {
    const state = readShop();
    const result = purchase(state, coinBalance(progress, state, readArcade()), id, Date.now());
    if (result.ok) save(result.state);
    return result;
}

/** Puts a bought theme on, or the standard look back with null. */
export function setTheme(theme: ThemeId | null) {
    const state = readShop();
    if (theme !== null && !state.owned.includes(theme)) return;
    save({ ...state, theme });
}

export function setExtra(extra: "zebra" | "wide", on: boolean) {
    const state = readShop();
    if (!state.owned.includes(extra)) return;
    save({ ...state, [extra]: on });
}

/**
 * Takes in the items the account says were bought (`lib/extrasSync.ts`): any this device lacks are
 * added, after the ones it has. Nothing is switched on, since the theme and the extras are a choice
 * made per device, and nothing is ever taken off.
 */
export function adoptOwned(ids: readonly string[]) {
    const state = readShop();
    const owned = [...state.owned, ...ids.filter(id => !state.owned.includes(id as ShopItemId) && findItem(id))];
    if (owned.length === state.owned.length) return;
    save({ ...state, owned: owned as ShopItemId[] });
}

export function useShop(): ShopState {
    return useSyncExternalStore(subscribeShop, readShop, () => EMPTY_SHOP);
}

/** What the navbar and the shop show: the balance from the progress and the shop together. */
export function useCoins(): { balance: number; earned: number; shop: ShopState; progress: Progress } {
    const progress = useProgress();
    const shop = useShop();
    const arcade = useArcade();
    return { balance: coinBalance(progress, shop, arcade), earned: coinsEarned(progress, arcade), shop, progress };
}
