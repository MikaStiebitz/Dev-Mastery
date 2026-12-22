/**
 * RSS 2.0 and GitHub release lists to the little the feed keeps: link, title, a short plain-text
 * excerpt and the date. Deliberately small and forgiving: a broken item is skipped, not repaired.
 */

import type { FeedSource } from "./sources";

export interface FeedEntry {
    url: string;
    title: string;
    excerpt: string;
    publishedAt: number;
}

const MAX_TITLE = 200;
const MAX_EXCERPT = 600;
/** Feeds list newest first; more than this per look is never needed. */
const MAX_ITEMS = 15;

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(text: string): string {
    return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
        if (entity[0] !== "#") return NAMED[entity.toLowerCase()] ?? match;
        const code = entity[1] === "x" || entity[1] === "X" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    });
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
const squash = (text: string) => text.replace(/\s+/g, " ").trim();

/** The text of one element: CDATA or entity-escaped, markup removed. */
function textOf(item: string, tag: string): string {
    const match = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(item);
    if (!match) return "";
    const raw = match[1]!.trim();
    const markup = raw.startsWith("<![CDATA[") ? raw.slice(9, raw.lastIndexOf("]]>")) : decode(raw);
    return squash(decode(markup.slice(0, 4000).replace(/<[^>]*>?/g, " ")));
}

export function parseRss(xml: string): FeedEntry[] {
    const entries: FeedEntry[] = [];
    let from = 0;
    while (entries.length < MAX_ITEMS) {
        // Found with indexOf rather than one big expression: some feeds carry whole articles.
        const start = xml.indexOf("<item", from);
        const end = start < 0 ? -1 : xml.indexOf("</item>", start);
        if (end < 0) break;
        from = end + 7;
        const item = xml.slice(start, Math.min(end, start + 8000));
        const url = textOf(item, "link");
        const title = textOf(item, "title");
        const publishedAt = Date.parse(textOf(item, "pubDate"));
        if (!url.startsWith("https://") || !title || !Number.isFinite(publishedAt)) continue;
        entries.push({
            url,
            title: clip(title, MAX_TITLE),
            excerpt: clip(textOf(item, "description"), MAX_EXCERPT),
            publishedAt,
        });
    }
    return entries;
}

export function parseReleases(body: string, source: FeedSource & { kind: "github" }): FeedEntry[] {
    let list: unknown;
    try {
        list = JSON.parse(body);
    } catch {
        return [];
    }
    if (!Array.isArray(list)) return [];
    const home = `https://github.com/${source.repo}/`;
    return list.flatMap((release: Record<string, unknown> | null) => {
        if (!release || release.draft || release.prerelease) return [];
        const url = String(release.html_url ?? "");
        const tag = String(release.tag_name ?? "");
        const publishedAt = Date.parse(String(release.published_at ?? ""));
        if (!url.toLowerCase().startsWith(home.toLowerCase()) || !tag || !Number.isFinite(publishedAt)) return [];
        const excerpt = clip(squash(String(release.body ?? "").slice(0, 4000)), MAX_EXCERPT);
        return [{ url, title: clip(`${source.name} ${tag}`, MAX_TITLE), excerpt, publishedAt }];
    });
}
