/**
 * Where Frontend Mastery lives. It is served under the hub (devmastery.org/frontend), built with
 * FRONTEND_MASTERY_SITE_URL pointing there; a local build just uses its own origin.
 */
export const SITE_URL = (process.env.FRONTEND_MASTERY_SITE_URL?.trim() || "https://devmastery.org/frontend").replace(
    /\/+$/,
    "",
);

/** An absolute URL on this site, for a path such as "/levels/css-padding/". */
export function pageUrl(path = "/"): string {
    return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const REPOSITORY_URL = "https://github.com/MikaStiebitz/Dev-Mastery";
export const IMPRINT_URL = "https://devmastery.org/impressum/";

/** The hub when this build is the copy served under it ("/"), else "" (the app then links to https://devmastery.org). */
export const HUB_URL = process.env.NEXT_PUBLIC_HUB_URL?.trim() ?? "";
/** The prefix the app is built with ("/frontend"), for URLs that bypass next/link. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
