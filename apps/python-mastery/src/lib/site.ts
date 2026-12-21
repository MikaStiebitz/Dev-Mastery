/**
 * Where Python Mastery lives: under the hub, at devmastery.org/python. A build can point it elsewhere
 * with PYTHON_MASTERY_SITE_URL (a staging copy, for example).
 */
export const SITE_URL = (process.env.PYTHON_MASTERY_SITE_URL?.trim() || "https://devmastery.org/python").replace(/\/+$/, "");

/** An absolute URL on this site, for a path such as "/levels/hello-world/". */
export function pageUrl(path = "/"): string {
    return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** The sister apps. Under the hub (`NEXT_PUBLIC_GIT_MASTERY_URL=/git/`) they stay on the hub. */
export const GIT_MASTERY_URL = process.env.NEXT_PUBLIC_GIT_MASTERY_URL?.trim() || "https://gitmastery.me";
export const REPOSITORY_URL = "https://github.com/MikaStiebitz/Dev-Mastery";
/** Both games are run by the same person, so the legal notice is shared. */
export const IMPRINT_URL = "https://devmastery.org/impressum/";

/**
 * The Dev Mastery hub (https://devmastery.org) when this build is the copy served under it, else "".
 * Python Mastery only lives under the hub, so its build sets "/".
 */
export const HUB_URL = process.env.NEXT_PUBLIC_HUB_URL?.trim() ?? "";
