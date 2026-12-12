"use client";

import { useEffect, useState } from "react";

/** The one repository every Mastery app lives in. */
export const REPOSITORY_URL = "https://github.com/MikaStiebitz/Dev-Mastery";

const API_URL = "https://api.github.com/repos/MikaStiebitz/Dev-Mastery";

/** 1234 becomes "1.2K". Null (not loaded yet, or the request failed) shows "--". */
export function formatStars(stars: number | null): string {
    if (stars === null) return "--";
    return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(stars);
}

/**
 * The last count this browser got, so most page loads ask nobody. GitHub's public API allows 60
 * requests an hour per address, and a classroom shares one: without this every page of every app
 * asked again, the limit was gone within minutes and the chip showed "--" (and Chrome logged an
 * error) for the rest of the lesson. One key for the whole origin, like the repository itself.
 */
export const REPO_STARS_CACHE_KEY = "mastery-repo-stars";
/** How long a count is shown before GitHub is asked again. */
export const REPO_STARS_FRESH_MS = 6 * 60 * 60 * 1000;
/** How long to wait after a refused or failed request before asking again. */
export const REPO_STARS_RETRY_MS = 15 * 60 * 1000;

interface CachedStars {
    /** Null when the last request failed and no count was known. */
    stars: number | null;
    /** When GitHub may be asked again, in ms since the epoch. */
    next: number;
}

function readCache(): CachedStars | null {
    try {
        const value: unknown = JSON.parse(window.localStorage.getItem(REPO_STARS_CACHE_KEY) ?? "null");
        if (typeof value !== "object" || value === null) return null;
        const { stars, next } = value as Partial<CachedStars>;
        if (typeof next !== "number" || !Number.isFinite(next)) return null;
        const count = typeof stars === "number" && Number.isFinite(stars) && stars >= 0 ? stars : null;
        return { stars: count, next };
    } catch {
        return null;
    }
}

function writeCache(cache: CachedStars): void {
    try {
        window.localStorage.setItem(REPO_STARS_CACHE_KEY, JSON.stringify(cache));
    } catch {
        // Storage blocked: every page asks GitHub, as before.
    }
}

/**
 * The repository's star count from GitHub, or null while it loads or when it cannot be had
 * (offline, rate limit). Remembered in the browser for a few hours.
 */
export function useRepoStars(): number | null {
    const [stars, setStars] = useState<number | null>(null);

    useEffect(() => {
        const cached = readCache();
        if (cached?.stars != null) setStars(cached.stars);
        // A clock set back must not keep the count forever: a wait longer than the longest one is void.
        const wait = cached ? cached.next - Date.now() : 0;
        if (wait > 0 && wait <= REPO_STARS_FRESH_MS) return;
        // Offline the request can only fail, and Chrome logs every failed request as an error.
        if (!navigator.onLine) return;
        const controller = new AbortController();
        const retryLater = () => writeCache({ stars: cached?.stars ?? null, next: Date.now() + REPO_STARS_RETRY_MS });
        void (async () => {
            try {
                const response = await fetch(API_URL, {
                    signal: controller.signal,
                    headers: { Accept: "application/vnd.github+json" },
                });
                if (!response.ok) return retryLater();
                const data: { stargazers_count?: number } = await response.json();
                if (typeof data.stargazers_count !== "number") return retryLater();
                setStars(data.stargazers_count);
                writeCache({ stars: data.stargazers_count, next: Date.now() + REPO_STARS_FRESH_MS });
            } catch {
                // Blocked or aborted: the chip stays usable and shows the last count it knew, or none.
                if (!controller.signal.aborted) retryLater();
            }
        })();
        return () => controller.abort();
    }, []);

    return stars;
}
