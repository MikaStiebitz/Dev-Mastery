/**
 * Where everything lives. The hub is https://devmastery.org; every game is served on a path of it
 * (its own Cloudflare route) and keeps its own domain too.
 */

/** The hub's public address, for canonical links, the sitemap and robots.txt. */
export const SITE_URL = (process.env.HUB_SITE_URL?.trim() || "https://devmastery.org").replace(/\/+$/, "");

export const REPOSITORY_URL = "https://github.com/MikaStiebitz/Dev-Mastery";
/** One person runs every app, so the legal notice lives once on the hub. */
export const IMPRINT_URL = "https://devmastery.org/impressum/";

/** An absolute URL on the hub, for a path such as "/". */
export function pageUrl(path = "/"): string {
    return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
