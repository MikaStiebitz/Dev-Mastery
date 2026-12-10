import { currentCourse, summarize, type AppProgress } from "@mastery/app";
import { createProgressStore, useAppProgress } from "@mastery/app/store";
import { useSyncExternalStore } from "react";

import { mathApp } from "~/app.config";
import { ACCOUNT_API_URL } from "~/env";

export { useAppProgress };

/** The save of this device (localStorage), and its queue for the optional account. */
export const progressStore = createProgressStore(mathApp, { accountsEnabled: ACCOUNT_API_URL.length > 0 });

export function useProgress(): AppProgress {
    return useAppProgress(progressStore);
}

/** False during the server render and hydration, true afterwards. */
export function useHydrated(): boolean {
    return useSyncExternalStore(
        noopSubscribe,
        () => true,
        () => false,
    );
}

const noopSubscribe = () => () => {};

export function xpOf(progress: AppProgress): number {
    return summarize(mathApp, progress).xp;
}

export { currentCourse };
