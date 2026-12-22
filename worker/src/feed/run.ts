/**
 * One look at one source, started by the hourly cron. A source per run keeps each run small enough
 * for the free plan's CPU and subrequest limits, and with ten sources each is read about twice a day.
 */

import { DEFAULT_MODEL } from "../ai";
import type { Env } from "../types";
import { parseReleases, parseRss, type FeedEntry } from "./parse";
import { FEED_SOURCES, type FeedSource } from "./sources";
import { parseSummary, summaryMessages } from "./summary";

const MAX_AGE_MS = 14 * 86_400_000;
const MAX_PER_RUN = 4;
const DEFAULT_DAILY_ITEMS = 40;
/** Relevance from which an item of a listed (first-party) source is shown without review. */
const LIVE_FROM = 4;

export interface RunOptions {
    now?: number;
    fetcher?: typeof fetch;
    sources?: readonly FeedSource[];
}

/** The tables arrive with a migration applied by hand; until then the feed is simply off. */
export const isMissingTable = (error: unknown) => /no such table: feed_/.test(String(error));

function sourceRequest(env: Env, source: FeedSource, etag: string) {
    const headers: Record<string, string> = { "User-Agent": "dev-mastery-feed (+https://devmastery.org)" };
    if (etag) headers["If-None-Match"] = etag;
    if (source.kind === "rss") return { url: source.url, headers };
    headers.Accept = "application/vnd.github+json";
    // Optional: without a token GitHub allows 60 calls an hour per address, shared with other Workers.
    if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
    return { url: `https://api.github.com/repos/${source.repo}/releases?per_page=8`, headers };
}

async function ask(env: Env, entry: FeedEntry, source: FeedSource): Promise<string> {
    const result = (await env.AI!.run(
        (env.AI_MODEL?.trim() || DEFAULT_MODEL) as never,
        {
            messages: summaryMessages(entry, source.name),
            max_tokens: 400,
            temperature: 0.2,
            // Without this Gemma spends every token on thinking.
            chat_template_kwargs: { enable_thinking: false },
        } as never,
    )) as unknown as { response?: unknown; choices?: { message?: { content?: unknown } }[] };
    return String(result.choices?.[0]?.message?.content ?? result.response ?? "");
}

export async function runFeed(env: Env, options: RunOptions = {}): Promise<{ source: string; added: number } | null> {
    if (env.FEED_ENABLED !== "true" || !env.AI) return null;
    const { now = Date.now(), fetcher = fetch, sources = FEED_SOURCES } = options;
    const seconds = Math.floor(now / 1000);
    try {
        const state = await env.DB.prepare("SELECT name, etag, checked_at FROM feed_sources").all<{
            name: string;
            etag: string;
            checked_at: number;
        }>();
        const seen = new Map(state.results.map(row => [row.name, row]));
        const waited = (source: FeedSource) => seen.get(source.id)?.checked_at ?? 0;
        const source = [...sources].sort((a, b) => waited(a) - waited(b))[0];
        if (!source) return null;

        const remember = (etag: string) =>
            env.DB.prepare(
                "INSERT INTO feed_sources (name, etag, checked_at) VALUES (?1, ?2, ?3) " +
                    "ON CONFLICT (name) DO UPDATE SET etag = ?2, checked_at = ?3",
            )
                .bind(source.id, etag, seconds)
                .run();

        const known = seen.get(source.id)?.etag ?? "";
        const request = sourceRequest(env, source, known);
        let response: Response;
        try {
            response = await fetcher(request.url, { headers: request.headers });
        } catch (error) {
            response = new Response(String(error), { status: 599 });
        }
        if (!response.ok) {
            if (response.status !== 304) console.warn("feed source failed", source.id, response.status);
            await remember(known);
            return { source: source.id, added: 0 };
        }

        const body = await response.text();
        const entries = (source.kind === "rss" ? parseRss(body) : parseReleases(body, source)).filter(
            entry => entry.publishedAt > now - MAX_AGE_MS && entry.publishedAt < now + 86_400_000,
        );
        const stored = entries.length
            ? await env.DB.prepare(`SELECT url FROM feed_items WHERE url IN (${entries.map(() => "?").join(",")})`)
                  .bind(...entries.map(entry => entry.url))
                  .all<{ url: string }>()
            : { results: [] };
        const have = new Set(stored.results.map(row => row.url));
        const fresh = entries.filter(entry => !have.has(entry.url));

        const today = await env.DB.prepare("SELECT COUNT(*) AS n FROM feed_items WHERE created_at >= ?1")
            .bind(seconds - (seconds % 86_400))
            .first<{ n: number }>();
        const cap = Number(env.FEED_DAILY_ITEMS) || DEFAULT_DAILY_ITEMS;
        const batch = fresh.slice(0, Math.max(0, Math.min(MAX_PER_RUN, cap - (today?.n ?? 0))));

        let added = 0;
        for (const entry of batch) {
            let answer: string;
            try {
                answer = await ask(env, entry, source);
            } catch (error) {
                console.warn("feed summary failed", source.id, String(error));
                break;
            }
            const summary = parseSummary(answer);
            await env.DB.prepare(
                "INSERT OR IGNORE INTO feed_items (url, source, title, published_at, created_at, " +
                    "summary_en, summary_de, category, course, relevance, status) " +
                    "VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
            )
                .bind(
                    entry.url,
                    source.name,
                    entry.title,
                    Math.floor(entry.publishedAt / 1000),
                    seconds,
                    summary?.en ?? "",
                    summary?.de ?? "",
                    summary?.category ?? "other",
                    summary?.course ?? "",
                    summary?.relevance ?? 0,
                    summary && summary.relevance >= LIVE_FROM ? "live" : "review",
                )
                .run();
            added += 1;
        }
        // The ETag is only kept once nothing is left over, or the next look would get a 304.
        await remember(added === fresh.length ? (response.headers.get("ETag") ?? "") : "");
        return { source: source.id, added };
    } catch (error) {
        if (!isMissingTable(error)) throw error;
        console.warn("feed: migration 0014 is not applied yet");
        return null;
    }
}
