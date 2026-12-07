"use client";

import { createProgressStore, useAppProgress } from "@mastery/app/store";
import { useSyncExternalStore } from "react";

import { terminalApp } from "~/app.config";
import { ACCOUNT_API_URL } from "~/env";

/**
 * The learner's progress, in localStorage on this device. With an account it is also uploaded, but
 * this device's copy is always the one the app reads, so everything works offline and signed out.
 */
export const progressStore = createProgressStore(terminalApp, { accountsEnabled: ACCOUNT_API_URL.length > 0 });

export function useProgress() {
    return useAppProgress(progressStore);
}

const noopSubscribe = () => () => {};

/** False during the server render and hydration, true afterwards. */
export function useHydrated(): boolean {
    return useSyncExternalStore(
        noopSubscribe,
        () => true,
        () => false,
    );
}

export { terminalApp };
