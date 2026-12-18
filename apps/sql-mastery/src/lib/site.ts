/**
 * Where SQL Mastery lives. A build can point it elsewhere with SQL_MASTERY_SITE_URL (a staging
 * copy, for example); canonical links, the sitemap and robots.txt all follow it.
 */
export const SITE_URL = (process.env.SQL_MASTERY_SITE_URL?.trim() || "https://sqlmastery.app").replace(/\/+$/, "");

/** An absolute URL on this site, for a path such as "/levels/where/". */
export function pageUrl(path = "/"): string {
    return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Where the sister game lives, and this repository. The copy under the hub (devmastery.org/sql) is
 * built with NEXT_PUBLIC_GIT_MASTERY_URL=/git/, so it stays on the hub.
 */
export const GIT_MASTERY_URL = process.env.NEXT_PUBLIC_GIT_MASTERY_URL?.trim() || "https://gitmastery.me";
export const REPOSITORY_URL = "https://github.com/MikaStiebitz/Dev-Mastery";
/** Both games are run by the same person, so the legal notice is shared. */
export const IMPRINT_URL = "https://devmastery.org/impressum/";

/**
 * The Dev Mastery hub (https://devmastery.org) when this build is the copy served under it, else "".
 * Only that copy links "up" to the hub; the build for sqlmastery.app leaves it unset.
 */
export const HUB_URL = process.env.NEXT_PUBLIC_HUB_URL?.trim() ?? "";
