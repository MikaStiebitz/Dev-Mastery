import { isolateRuns } from "@mastery/i18n/bidi";

/**
 * What every share dialog has in common: caption templates and the networks' web share links.
 */

/**
 * Fills `{name}` placeholders. Unknown placeholders are left alone so a missing value is visible. With
 * the language, numbers stand in its own digits, like the ones on the card, and a Persian text gets the
 * marks that keep its values upright, for the words that are drawn or shown (a caption drops them).
 */
export function fillTemplate(template: string, values: Record<string, string | number>, language?: string): string {
    const filled = template.replace(/\{(\w+)\}/g, (match, key: string) => {
        const value = values[key];
        if (value === undefined) return match;
        return typeof value === "number" && language ? value.toLocaleString(language) : String(value);
    });
    return language ? isolateRuns(filled, language) : filled;
}

export type SharePlatform = "x" | "linkedin" | "whatsapp" | "bluesky" | "reddit" | "telegram";

export const SHARE_PLATFORMS: SharePlatform[] = ["x", "linkedin", "whatsapp", "bluesky", "reddit", "telegram"];

/**
 * Web share links per platform. None of them can carry an image — that is the platforms' choice,
 * not ours — so the dialog copies the image to the clipboard first and says so.
 */
export function getPlatformShareUrl(platform: SharePlatform, text: string, url: string): string {
    const q = (params: Record<string, string>) => new URLSearchParams(params).toString();
    const message = `${text.trim()}\n${url}`;
    switch (platform) {
        case "x":
            return `https://x.com/intent/post?${q({ text: text.trim(), url })}`;
        case "linkedin":
            // LinkedIn reads the page's own preview and ignores any text passed in.
            return `https://www.linkedin.com/sharing/share-offsite/?${q({ url })}`;
        case "whatsapp":
            return `https://wa.me/?${q({ text: message })}`;
        case "bluesky":
            return `https://bsky.app/intent/compose?${q({ text: message })}`;
        case "reddit":
            return `https://www.reddit.com/submit?${q({ url, title: text.trim().split("\n")[0] ?? "" })}`;
        case "telegram":
            return `https://t.me/share/url?${q({ url, text: text.trim() })}`;
    }
}
