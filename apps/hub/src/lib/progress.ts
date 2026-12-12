"use client";

import {
    fuller,
    lastPlayedApp,
    readLocalProgress,
    type ProgressByApp,
    type ProgressSnapshot,
} from "@mastery/app/hubProgress";
import { MASTERY_APPS } from "@mastery/app/registry";
import { useEffect, useState } from "react";

/**
 * What the visitor has played on this device, read from the apps' own saves.
 *
 * Under the hub, /git, /sql and every later app share this page's origin, so their localStorage is
 * readable here. The readers live in the framework (`@mastery/app/hubProgress`) next to the registry
 * that says where each app keeps its save; this file only follows the saves as they change. On an
 * app's own domain the save lives on that domain, so the hub cannot see it: then it shows "not
 * started", or the account's copy when signed in.
 */

export type { ProgressSnapshot as GameProgress, ProgressByApp as SavedProgress };

const NOTHING: ProgressByApp = Object.fromEntries(MASTERY_APPS.map(app => [app.id, null]));

export function readSavedProgress(storage: Pick<Storage, "getItem"> | null): ProgressByApp {
    if (!storage) return NOTHING;
    try {
        return readLocalProgress(storage);
    } catch {
        return NOTHING;
    }
}

/**
 * What the cabinets, the hero and the apps menu show: per app the fuller of this device's save and
 * the account's copy. On a new device a signed-in visitor has only the account's, and an app opened
 * from here syncs it down, so "continue" is the truth there too.
 */
export function combineProgress(device: ProgressByApp, account: ProgressByApp | null): ProgressByApp {
    if (!account) return device;
    const ids = new Set([...Object.keys(device), ...Object.keys(account)]);
    return Object.fromEntries([...ids].map(id => [id, fuller(device[id] ?? null, account[id] ?? null)]));
}

/** The app played last, for the hero's "continue" button, or null when nothing was played. */
export const lastPlayed = lastPlayedApp;

const SAVE_KEYS = new Set(MASTERY_APPS.flatMap(app => (app.progress ? [app.progress.key] : [])));

/**
 * The saves on this device. The first render (and the static HTML) is always "nothing played", so the
 * page hydrates without a mismatch; the effect then fills in what is stored, and follows other tabs.
 */
export function useSavedProgress(): ProgressByApp {
    const [progress, setProgress] = useState<ProgressByApp>(NOTHING);
    useEffect(() => {
        const read = () => {
            let storage: Storage | null = null;
            try {
                storage = window.localStorage;
            } catch {
                storage = null;
            }
            setProgress(readSavedProgress(storage));
        };
        read();
        const onStorage = (event: StorageEvent) => {
            if (event.key === null || SAVE_KEYS.has(event.key)) read();
        };
        window.addEventListener("storage", onStorage);
        // Coming back from a game with the back button can restore this page from the bfcache.
        window.addEventListener("pageshow", read);
        return () => {
            window.removeEventListener("storage", onStorage);
            window.removeEventListener("pageshow", read);
        };
    }, []);
    return progress;
}
