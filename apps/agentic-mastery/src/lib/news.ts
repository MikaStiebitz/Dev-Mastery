/** The news feed as the account Worker serves it (worker/src/feed/), read by /news and the home page. */

export interface NewsItem {
    url: string;
    title: string;
    source: string;
    publishedAt: string;
    summary: { en: string; de: string };
    category: string;
    /** A course id of this app, or "". */
    course: string;
    relevance: number;
}

const text = (value: unknown): value is string => typeof value === "string";

function isItem(value: unknown): value is NewsItem {
    if (typeof value !== "object" || value === null) return false;
    const item = value as Partial<NewsItem>;
    return (
        text(item.url) &&
        item.url.startsWith("https://") &&
        text(item.title) &&
        text(item.source) &&
        text(item.publishedAt) &&
        Number.isFinite(Date.parse(item.publishedAt)) &&
        text(item.summary?.en) &&
        text(item.summary?.de) &&
        text(item.category) &&
        text(item.course) &&
        typeof item.relevance === "number"
    );
}

export function parseNews(body: unknown): NewsItem[] {
    const items = (body as { items?: unknown } | null)?.items;
    return Array.isArray(items) ? items.filter(isItem) : [];
}

/** The feed's summaries are written in English and German; every other language reads the English ones. */
export const feedLanguage = (language: string): "en" | "de" => (language === "de" ? "de" : "en");

/** The items, or null when there is no account API or it cannot be reached. */
export async function fetchNews(apiUrl: string): Promise<NewsItem[] | null> {
    if (!apiUrl) return null;
    try {
        const response = await fetch(`${apiUrl}/v1/feed`);
        return response.ok ? parseNews(await response.json()) : null;
    } catch {
        return null;
    }
}

const WEEK_MS = 7 * 86_400_000;
const HIGHLIGHTS = 5;

/** The most relevant items of the last seven days, the weekly overview. */
export function weekHighlights(items: readonly NewsItem[], now: number): NewsItem[] {
    return items
        .filter(item => item.relevance >= 4 && now - Date.parse(item.publishedAt) < WEEK_MS)
        .sort((a, b) => b.relevance - a.relevance || Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
        .slice(0, HIGHLIGHTS);
}
