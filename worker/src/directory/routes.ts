/** What the link check knows, for the directory page. No account, no personal data. */

import { json } from "../http";
import type { Env } from "../types";
import { isMissingDirectory } from "./check";

const CACHE_SECONDS = 900;

interface Row {
    id: string;
    checked_at: number;
    ok: number;
    version: string;
}

/** Per isolate, so a popular page does not cost a D1 read for every visitor. */
let cache: { at: number; rows: Row[] } | null = null;

export function resetDirectoryCache(): void {
    cache = null;
}

async function answered(env: Env): Promise<Row[]> {
    const now = Date.now();
    if (cache && now - cache.at < CACHE_SECONDS * 1000) return cache.rows;
    try {
        const { results } = await env.DB.prepare(
            "SELECT id, checked_at, ok, version FROM directory_checks WHERE checked_at > 0",
        ).all<Row>();
        cache = { at: now, rows: results };
        return results;
    } catch (error) {
        if (!isMissingDirectory(error)) throw error;
        return [];
    }
}

export async function routeDirectory(request: Request, env: Env, path: string): Promise<Response | null> {
    if (request.method !== "GET" || path !== "/v1/directory") return null;
    const entries = Object.fromEntries(
        (await answered(env)).map(row => [
            row.id,
            { checkedAt: new Date(row.checked_at * 1000).toISOString(), ok: row.ok === 1, version: row.version },
        ]),
    );
    const response = json({ entries }, 200, request, env);
    // `json` answers "no-store"; this list is the same for everybody.
    response.headers.set("Cache-Control", `public, max-age=${CACHE_SECONDS}`);
    return response;
}
