/**
 * Where Math Mastery lives: under the hub at devmastery.org/math. A build can point it elsewhere with
 * MATH_MASTERY_SITE_URL (a staging copy); canonical links, the sitemap and robots.txt follow it.
 */
export const SITE_URL = (process.env.MATH_MASTERY_SITE_URL?.trim() || "https://devmastery.org/math").replace(
    /\/+$/,
    "",
);

/** An absolute URL on this site, for a path such as "/levels/variables/". */
export function pageUrl(path = "/"): string {
    return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const REPOSITORY_URL = "https://github.com/MikaStiebitz/Dev-Mastery";
/** The legal notice is shared by all Mastery apps. */
export const IMPRINT_URL = "https://devmastery.org/impressum/";

/**
 * The Dev Mastery hub ("/" in the copy under devmastery.org, empty on an own domain, which links to
 * https://devmastery.org).
 */
export const HUB_URL = process.env.NEXT_PUBLIC_HUB_URL?.trim() ?? "";
