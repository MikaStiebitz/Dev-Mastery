/**
 * The public side of the feed: JSON for /agentic/news and RSS for feed readers. Shows our summary,
 * the title and the link, never the source's text. No account, no personal data.
 */

import { corsHeaders, json } from "../http";
import type { Env } from "../types";
import { isMissingTable } from "./run";

const WINDOW_SECONDS = 45 * 86_400;
const MAX_ITEMS = 40;
const CACHE_SECONDS = 900;
const SITE = "https://devmastery.org/agentic/news/";

interface Row {
    url: string;
    title: string;
    source: string;
    published_at: number;
    summary_en: string;
    summary_de: string;
    category: string;
    course: string;
    relevance: number;
}

/** Per isolate, so a popular page does not cost a D1 read for every visitor. */
let cache: { at: number; rows: Row[] } | null = null;

export function resetFeedCache(): void {
    cache = null;
}

async function liveRows(env: Env): Promise<Row[]> {
    const now = Date.now();
    if (cache && now - cache.at < CACHE_SECONDS * 1000) return cache.rows;
    try {
        const { results } = await env.DB.prepare(
            "SELECT url, title, source, published_at, summary_en, summary_de, category, course, relevance " +
                "FROM feed_items WHERE status = 'live' AND published_at >= ?1 ORDER BY published_at DESC LIMIT ?2",
        )
            .bind(Math.floor(now / 1000) - WINDOW_SECONDS, MAX_ITEMS)
            .all<Row>();
        cache = { at: now, rows: results };
        return results;
    } catch (error) {
        if (!isMissingTable(error)) throw error;
        return [];
    }
}

const xml = (text: string) => text.replace(/[<>&"']/g, char => `&#${char.charCodeAt(0)};`).replace(/&#38;/g, "&amp;");

function rss(rows: Row[], german: boolean): string {
    const items = rows.map(row =>
        [
            "<item>",
            `<title>${xml(row.title)}</title>`,
            `<link>${xml(row.url)}</link>`,
            `<guid isPermaLink="true">${xml(row.url)}</guid>`,
            `<pubDate>${new Date(row.published_at * 1000).toUTCString()}</pubDate>`,
            `<category>${xml(row.source)}</category>`,
            `<description>${xml(german ? row.summary_de : row.summary_en)}</description>`,
            "</item>",
        ].join(""),
    );
    const description = german
        ? "Neues zu Coding-Agenten und MCP, automatisch von einer KI zusammengefasst."
        : "What's new around coding agents and MCP, summarised automatically by an AI.";
    return (
        `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>` +
        `<title>Agentic Mastery: ${german ? "Neuigkeiten" : "News"}</title><link>${SITE}</link>` +
        `<description>${xml(description)}</description><language>${german ? "de" : "en"}</language>` +
        `${items.join("")}</channel></rss>`
    );
}

export async function routeFeed(request: Request, env: Env, path: string): Promise<Response | null> {
    if (request.method !== "GET" || (path !== "/v1/feed" && path !== "/v1/feed.xml")) return null;
    const rows = await liveRows(env);
    const caching = { "Cache-Control": `public, max-age=${CACHE_SECONDS}` };
    if (path === "/v1/feed.xml") {
        const german = new URL(request.url).searchParams.get("lang") === "de";
        return new Response(rss(rows, german), {
            headers: {
                ...corsHeaders(request, env),
                ...caching,
                "Content-Type": "application/rss+xml; charset=utf-8",
            },
        });
    }
    const items = rows.map(row => ({
        url: row.url,
        title: row.title,
        source: row.source,
        publishedAt: new Date(row.published_at * 1000).toISOString(),
        summary: { en: row.summary_en, de: row.summary_de },
        category: row.category,
        course: row.course,
        relevance: row.relevance,
    }));
    // `aiGenerated` names the fields of an item that a model wrote (Art. 50(2) EU AI Act).
    const response = json({ items, aiGenerated: ["summary"] }, 200, request, env);
    // `json` answers "no-store"; this list is the same for everybody.
    response.headers.set("Cache-Control", caching["Cache-Control"]);
    return response;
}
