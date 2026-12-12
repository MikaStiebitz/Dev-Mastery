import { normalizeBaseUrl } from "@mastery/account/client";

/**
 * Build-time configuration. NEXT_PUBLIC_ACCOUNT_API_URL is the base URL of the optional account
 * Worker (https://api.devmastery.org). Unset, accounts are absent: no sign-in button, no network
 * calls. Public by nature (it is inlined into the static files), so nothing secret ever gets the
 * prefix.
 */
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
