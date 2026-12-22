/**
 * The directory's daily link check (devmastery.org/agentic/directory). It shares the feed's hourly
 * cron, the free plan having no trigger left, and looks at a few links a run, so that every link is
 * seen about once a day. Only the address is checked, never the content: a person still reviews the
 * texts and install lines.
 */

import { DIRECTORY } from "../../../apps/agentic-mastery/src/content/directory";
import type { Env } from "../types";

const PER_RUN = 3;
/** A little under a day, so that the hour of the check does not creep later. */
const RECHECK_SECONDS = 20 * 3600;
const TIMEOUT_MS = 10_000;
/** Only the two answers that mean "this page is not there". A refusal or an outage says nothing. */
const GONE = new Set([404, 410]);
const REPOSITORY = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/?$/;
const VERSION = /^[\w.@+/ -]{1,40}$/;
const AGENT = "dev-mastery-feed (+https://devmastery.org)";

export interface CheckEntry {
    id: string;
    url: string;
}

export interface CheckOptions {
    now?: number;
    fetcher?: typeof fetch;
    entries?: readonly CheckEntry[];
}

export const isMissingDirectory = (error: unknown) => /no such table: directory_checks/.test(String(error));

/** True when the page answers, false when it is gone, null when we could not tell. */
async function reachable(fetcher: typeof fetch, url: string): Promise<boolean | null> {
    // Not every site answers HEAD, so this is a GET that reads nothing.
    try {
        const response = await fetcher(url, {
            headers: { "User-Agent": AGENT, Accept: "text/html" },
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        await response.body?.cancel();
        if (response.ok) return true;
        return GONE.has(response.status) ? false : null;
    } catch {
        return null;
    }
}

/** The newest release's tag of a repository, or "" when there is none to be had. */
async function latestRelease(env: Env, fetcher: typeof fetch, url: string): Promise<string> {
    const match = REPOSITORY.exec(url);
    if (!match) return "";
    const headers: Record<string, string> = { "User-Agent": AGENT, Accept: "application/vnd.github+json" };
    if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
    try {
        const response = await fetcher(`https://api.github.com/repos/${match[1]}/${match[2]}/releases/latest`, {
            headers,
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) return "";
        const tag = ((await response.json()) as { tag_name?: unknown }).tag_name;
        return typeof tag === "string" && VERSION.test(tag) ? tag : "";
    } catch {
        return "";
    }
}

export async function runDirectoryCheck(env: Env, options: CheckOptions = {}): Promise<{ checked: number } | null> {
    if (env.FEED_ENABLED !== "true") return null;
    const { now = Date.now(), fetcher = fetch, entries = DIRECTORY } = options;
    const seconds = Math.floor(now / 1000);
    try {
        const state = await env.DB.prepare("SELECT id, tried_at FROM directory_checks").all<{
            id: string;
            tried_at: number;
        }>();
        const tried = new Map(state.results.map(row => [row.id, row.tried_at]));
        const waited = (entry: CheckEntry) => tried.get(entry.id) ?? 0;
        const due = entries
            .filter(entry => seconds - waited(entry) >= RECHECK_SECONDS)
            .sort((a, b) => waited(a) - waited(b))
            .slice(0, PER_RUN);

        for (const entry of due) {
            const ok = await reachable(fetcher, entry.url);
            const version = ok ? await latestRelease(env, fetcher, entry.url) : "";
            await env.DB.prepare(
                "INSERT INTO directory_checks (id, tried_at, checked_at, ok, version) VALUES (?1, ?2, ?3, ?4, ?5) " +
                    "ON CONFLICT (id) DO UPDATE SET tried_at = ?2, " +
                    // Without an answer the last one stands; without a release the last version does.
                    "checked_at = CASE WHEN ?3 > 0 THEN ?3 ELSE checked_at END, " +
                    "ok = CASE WHEN ?3 > 0 THEN ?4 ELSE ok END, " +
                    "version = CASE WHEN ?5 <> '' THEN ?5 ELSE version END",
            )
                .bind(entry.id, seconds, ok === null ? 0 : seconds, ok === false ? 0 : 1, version)
                .run();
        }
        return { checked: due.length };
    } catch (error) {
        if (!isMissingDirectory(error)) throw error;
        console.warn("directory: migration 0014 is not applied yet");
        return null;
    }
}
