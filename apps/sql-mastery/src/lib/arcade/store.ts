"use client";

import { useSyncExternalStore } from "react";

import {
    ARCADE_KEY,
    EMPTY_ARCADE,
    parseArcade,
    withRun,
    type ArcadeGameId,
    type ArcadeRun,
    type ArcadeState,
} from "./games";

/**
 * Arcade scores in localStorage, shared between components and tabs like the shop's store. They stay
 * on this device: the account only syncs level progress so far.
 */
const CHANGE_EVENT = "sql-mastery-arcade-change";

let cache: { raw: string | null; state: ArcadeState } | undefined;

export function readArcade(): ArcadeState {
    let raw: string | null = null;
    try {
        raw = localStorage.getItem(ARCADE_KEY);
    } catch {
        // Storage blocked: scores last for this page only.
    }
    if (cache && cache.raw === raw) return cache.state;
    cache = { raw, state: parseArcade(raw) };
    return cache.state;
}

export function subscribeArcade(onChange: () => void) {
    const onStorage = (event: StorageEvent) => {
        if (event.key === ARCADE_KEY) onChange();
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
        window.removeEventListener(CHANGE_EVENT, onChange);
        window.removeEventListener("storage", onStorage);
    };
}

/** Banks a finished run and says what it changed. */
export function recordArcadeRun(gameId: ArcadeGameId, score: number): ArcadeRun {
    const { state, run } = withRun(readArcade(), gameId, score);
    try {
        localStorage.setItem(ARCADE_KEY, JSON.stringify(state));
    } catch {
        cache = { raw: cache?.raw ?? null, state };
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return run;
}

/** Takes in the scores the account merged (`lib/extrasSync.ts`); the merge only grows what this device had. */
export function adoptArcade(state: ArcadeState) {
    try {
        localStorage.setItem(ARCADE_KEY, JSON.stringify(state));
    } catch {
        cache = { raw: cache?.raw ?? null, state };
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useArcade(): ArcadeState {
    return useSyncExternalStore(subscribeArcade, readArcade, () => EMPTY_ARCADE);
}
