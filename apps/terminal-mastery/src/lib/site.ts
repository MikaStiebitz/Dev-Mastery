/** Where Terminal Mastery lives: only under the hub, devmastery.org/terminal. */
export const SITE_URL = (process.env.TERMINAL_MASTERY_SITE_URL?.trim() || "https://devmastery.org/terminal").replace(/\/+$/, "");

/** An absolute URL on this site, for a path such as "/levels/pwd/". */
export function pageUrl(path = "/"): string {
    return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const REPOSITORY_URL = "https://github.com/MikaStiebitz/Dev-Mastery";

/** The Dev Mastery hub: "/" in the copy served under it, empty in development (the switcher then links to the public hub). */
export const HUB_URL = process.env.NEXT_PUBLIC_HUB_URL?.trim() ?? "";
