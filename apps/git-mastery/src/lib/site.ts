const defaultSiteUrl = "https://gitmastery.me";

export function getSiteUrl() {
    return process.env.SITE_URL?.replace(/\/$/, "") ?? defaultSiteUrl;
}

export function getPageUrl(pathname = "") {
    const siteUrl = getSiteUrl();
    const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
    return `${siteUrl}${normalizedPath}`;
}

/**
 * The sister game for SQL. Its navbar and footer link back here (apps/sql-mastery/src/lib/site.ts,
 * GIT_MASTERY_URL), and both directions open in the same tab. The copy under the hub
 * (devmastery.org/git) is built with NEXT_PUBLIC_SQL_MASTERY_URL=/sql/, so it stays on the hub.
 */
export const SQL_MASTERY_URL = process.env.NEXT_PUBLIC_SQL_MASTERY_URL?.trim() || "https://sqlmastery.app";
/** A product name, so it stays the same in every language, like "GitMastery" next to the logo. */
export const SQL_MASTERY_NAME = "SQL Mastery";

/**
 * The Dev Mastery hub (https://devmastery.org) when this build is the copy served under it, else "".
 * Only that copy links "up" to the hub; the build for gitmastery.me leaves it unset.
 */
export const HUB_URL = process.env.NEXT_PUBLIC_HUB_URL?.trim() ?? "";
