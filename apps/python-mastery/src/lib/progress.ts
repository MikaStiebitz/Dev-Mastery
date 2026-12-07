import { achievementStates, currentCourse, newlyEarned, nextOpenLevel, summarize, type AppProgress } from "@mastery/app";
import { createProgressStore, useAppProgress } from "@mastery/app/store";
import { useSyncExternalStore } from "react";

import { pythonApp } from "~/app.config";
import { ACCOUNT_API_URL } from "~/env";

/**
 * Python Mastery's progress: the platform's local-first store (localStorage first, queued for the
 * account while signed in). Components read it with `useProgress()` and complete a level with
 * `progressStore.complete(id, stars)`; nothing else writes the save.
 */
export const progressStore = createProgressStore(pythonApp, { accountsEnabled: ACCOUNT_API_URL.length > 0 });

export const useProgress = (): AppProgress => useAppProgress(progressStore);

export { achievementStates, currentCourse, newlyEarned, nextOpenLevel, summarize };

const noopSubscribe = () => () => {};

/** False in the static HTML and on the first client render, true afterwards: what only the device knows waits for it. */
export function useHydrated(): boolean {
    return useSyncExternalStore(
        noopSubscribe,
        () => true,
        () => false,
    );
}
