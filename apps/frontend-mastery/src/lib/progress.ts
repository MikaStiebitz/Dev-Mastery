"use client";

import { createProgressStore } from "@mastery/app/store";
import { useEffect, useState } from "react";

import { frontendApp } from "~/app.config";
import { ACCOUNT_API_URL } from "~/env";

/**
 * The learner's progress on this device (and, while signed in, queued for the account). One store for
 * the whole app; components read it with `useAppProgress(progressStore)` and write only through it.
 */
export const progressStore = createProgressStore(frontendApp, { accountsEnabled: ACCOUNT_API_URL.length > 0 });

/** False on the server and the first client render, true after: for anything read from localStorage. */
export function useHydrated(): boolean {
    const [hydrated, setHydrated] = useState(false);
    useEffect(() => setHydrated(true), []);
    return hydrated;
}
