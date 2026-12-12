"use client";

import { createProgressStore } from "@mastery/app/store";
import { useSyncExternalStore } from "react";

import { roboticsApp } from "~/app.config";
import { ACCOUNT_API_URL } from "~/env";

/** The device's progress, queued for the account while signed in. One store for the whole app. */
export const progressStore = createProgressStore(roboticsApp, { accountsEnabled: ACCOUNT_API_URL.length > 0 });

const subscribeNothing = () => () => {};

/** False in the static HTML and the first client render, true afterwards: for what only the device knows. */
export function useHydrated(): boolean {
    return useSyncExternalStore(
        subscribeNothing,
        () => true,
        () => false,
    );
}
