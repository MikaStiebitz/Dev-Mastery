"use client";

import { useEffect, useState } from "react";

/**
 * Noticing a new deploy while the page is open.
 *
 * Every build writes its id into the page (NEXT_PUBLIC_BUILD_ID) and into /version.json. A deploy on
 * Cloudflare swaps all files at once, so an open page keeps working; it only gets old. Now and then
 * (when the tab comes back into view, and every few minutes while it is visible) the page fetches
 * /version.json past every cache. A different id there means a newer deploy, and the page offers a
 * reload. It never reloads by itself.
 *
 * For an app without a service worker (the hub). An app with one gets its update notice from the
 * service worker instead (see apps/sql-mastery/src/lib/pwa).
 */

export const VERSION_URL = "/version.json";
/** How often a visible tab checks, besides every return to the tab. */
export const CHECK_INTERVAL_MS = 10 * 60 * 1000;

/** A build made outside CI without git, which cannot be compared with anything. */
const UNKNOWN = "local";

/** Is the deploy described by `body` (the parsed version.json) newer than this page's build? */
export function isNewerDeploy(current: string | undefined, body: unknown): boolean {
    if (!current || current === UNKNOWN) return false;
    if (typeof body !== "object" || body === null) return false;
    const live = (body as { buildId?: unknown }).buildId;
    return typeof live === "string" && live !== "" && live !== UNKNOWN && live !== current;
}

export async function checkForUpdate(
    current: string | undefined,
    fetcher: typeof fetch = fetch,
    url: string = VERSION_URL,
): Promise<boolean> {
    try {
        const response = await fetcher(url, { cache: "no-store" });
        if (!response.ok) return false;
        return isNewerDeploy(current, (await response.json()) as unknown);
    } catch {
        // Offline, or the deploy is half-way: try again on the next occasion.
        return false;
    }
}

/**
 * True once a newer deploy is live. `current` is this page's build id (`NEXT_PUBLIC_BUILD_ID`);
 * `url` is where the build writes version.json, with the app's base path ("/terminal/version.json").
 */
export function useUpdateAvailable(current = process.env.NEXT_PUBLIC_BUILD_ID, url: string = VERSION_URL): boolean {
    const [available, setAvailable] = useState(false);
    useEffect(() => {
        if (available) return;
        let cancelled = false;
        const check = () => {
            if (document.visibilityState !== "visible") return;
            void checkForUpdate(current, fetch, url).then(newer => {
                if (newer && !cancelled) setAvailable(true);
            });
        };
        const timer = window.setInterval(check, CHECK_INTERVAL_MS);
        document.addEventListener("visibilitychange", check);
        return () => {
            cancelled = true;
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", check);
        };
    }, [available, current, url]);
    return available;
}
