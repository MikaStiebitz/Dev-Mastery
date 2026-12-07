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
 * The repository's star count from GitHub, or null while it loads or when it cannot be had
 * (offline, rate limit).
 */
export function useRepoStars(): number | null {
    const [stars, setStars] = useState<number | null>(null);

    useEffect(() => {
        // Offline the request can only fail, and Chrome logs every failed request as an error.
        if (!navigator.onLine) return;
        const controller = new AbortController();
        void (async () => {
            try {
                const response = await fetch(API_URL, {
                    signal: controller.signal,
                    headers: { Accept: "application/vnd.github+json" },
                });
                if (!response.ok) return;
                const data: { stargazers_count?: number } = await response.json();
                if (typeof data.stargazers_count === "number") setStars(data.stargazers_count);
            } catch {
                // Rate-limited, blocked or aborted: the chip stays usable and simply shows no number.
            }
        })();
        return () => controller.abort();
    }, []);

    return stars;
}
