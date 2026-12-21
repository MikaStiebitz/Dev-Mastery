import { normalizeBaseUrl } from "@mastery/account/client";

/**
 * Build-time configuration. NEXT_PUBLIC_ACCOUNT_API_URL is the base URL of the optional account
 * Worker (https://api.devmastery.org). Unset, accounts are simply absent: no sign-in button, no
 * network calls. Public by nature: under `output: "export"` every NEXT_PUBLIC_ value is inlined into
 * files served to everyone, so nothing secret may ever gain that prefix.
 */

/** The configured URL without trailing slashes, or "" when unset. A value that is not a URL fails the build. */
export function parseAccountApiUrl(raw: string | undefined): string {
    const url = normalizeBaseUrl(raw);
    if (!url) return "";
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        throw new Error(`NEXT_PUBLIC_ACCOUNT_API_URL must be a URL, got "${raw}"`);
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        throw new Error(`NEXT_PUBLIC_ACCOUNT_API_URL must be an http(s) URL, got "${raw}"`);
    }
    return url;
}

// Spelled out in full so Next can inline it into the client bundle.
export const ACCOUNT_API_URL = parseAccountApiUrl(process.env.NEXT_PUBLIC_ACCOUNT_API_URL);

/** Where the hub is: "/" in the copy under devmastery.org, empty elsewhere (links then use the public hub). */
export const HUB_URL = process.env.NEXT_PUBLIC_HUB_URL?.trim() ?? "";

/** The site token of Cloudflare Web Analytics, or "" (the beacon is then not loaded). */
export function parseAnalyticsToken(raw: string | undefined): string {
    const token = raw?.trim() ?? "";
    if (!token) return "";
    if (!/^[0-9a-f]{32}$/i.test(token)) {
        console.warn("NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN is not a 32-character token, so Web Analytics stays off.");
        return "";
    }
    return token;
}

export const CLOUDFLARE_ANALYTICS_TOKEN = parseAnalyticsToken(process.env.NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN);

export const REPOSITORY_URL = "https://github.com/MikaStiebitz/Dev-Mastery";
export const SITE_URL = (process.env.ROBOTICS_MASTERY_SITE_URL?.trim() || "https://devmastery.org/robotics").replace(
    /\/+$/,
    "",
);
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const IMPRINT_URL = "https://devmastery.org/impressum/";
