/**
 * The supporter board on devmastery.org: Pro members and supporters who chose to be named.
 *
 *     GET    /v1/supporters       the board; public, no session
 *     GET    /v1/supporters/me    the account's own entry, and whether it may enter one
 *     POST   /v1/supporters/me    { name, code? } enter a name, or change it
 *     DELETE /v1/supporters/me    take it off again
 *
 * Buying Pro or sponsoring puts nobody on the board; only their own POST does. What a visitor gets is
 * the name as typed and "pro" or "supporter". Only what the person added to their profile
 * (`profileRoutes.ts`) comes with it: their links, and their username once they publish a page.
 *
 * Someone who sponsored without buying Pro proves it with the supporter code from their thank-you
 * message (`supporterCode.ts`). A refund ends Pro and with it the entry's place on the board.
 *
 * Migration 0016. Until it is applied the board is empty and nobody can enter.
 */

import { listEntitlements } from "./accountDb";
import type { Authed } from "./authCore";
import { hasAccess, PRO_SKU } from "./billing";
import { clientIp, errorResponse, json, noContent, readJsonBody } from "./http";
import { checkDisplayName } from "./moderation/username";
import { storedLinks, type ProfileLink } from "./profileLinks";
import { accountWriteGate, leaderboardGate, syncGate, type Gate } from "./ratelimit";
import { isSupporterCode } from "./supporterCode";
import type { Env } from "./types";

/** The board is a list to read, not an archive: the earliest entries, up to this many. */
const MAX_ENTRIES = 200;
const MAX_NAME_LENGTH = 32;
/** Every visit to the home page reads the board, so an isolate keeps its answer for a minute. */
const FRESH_MS = 60_000;

export interface SupporterEntry {
    name: string;
    kind: "pro" | "supporter";
    links?: ProfileLink[];
    /** The username of a published profile page. */
    profile?: string;
}

const cache = new WeakMap<D1Database, { at: number; entries: SupporterEntry[] }>();

function limited(gate: Gate, request: Request, env: Env): Response {
    return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
}

function unavailable(error: unknown): null {
    console.error("supporter board unavailable", error instanceof Error ? error.message : String(error));
    return null;
}

/** A change to someone's profile shows on the board at once, at least in this isolate. */
export function forgetBoard(db: D1Database): void {
    cache.delete(db);
}

interface ProfileOnBoard {
    user_id: number;
    username: string;
    links: string;
    published: number;
}

/** What the people on the board added to their profiles; empty before migration 0017. */
async function readProfiles(db: D1Database): Promise<Map<number, ProfileOnBoard>> {
    try {
        const { results } = await db
            .prepare(
                `SELECT p.user_id, u.username, p.links, p.published
                   FROM supporter_wall w
                   JOIN profiles p ON p.user_id = w.user_id
                   JOIN users u ON u.id = w.user_id
                  WHERE w.hidden = 0 AND p.hidden = 0`,
            )
            .all<ProfileOnBoard>();
        return new Map(results.map(row => [row.user_id, row]));
    } catch (error) {
        unavailable(error);
        return new Map();
    }
}

function entry(name: string, pro: boolean, profile: ProfileOnBoard | undefined): SupporterEntry {
    const links = profile ? storedLinks(profile.links) : [];
    return {
        name,
        kind: pro ? "pro" : "supporter",
        ...(links.length > 0 ? { links } : {}),
        // Only Pro has a page; see `profileRoutes.ts`.
        ...(pro && profile?.published === 1 ? { profile: profile.username } : {}),
    };
}

/** Null when the table is not there yet. Same rule for "has Pro" as `listEntitlements` + `hasAccess`. */
async function readBoard(db: D1Database): Promise<SupporterEntry[] | null> {
    try {
        const { results } = await db
            .prepare(
                `SELECT user_id, name, pro FROM (
                    SELECT w.name, w.supporter, w.created_at, w.user_id,
                           EXISTS (SELECT 1 FROM entitlements e
                                    WHERE e.user_id = w.user_id AND e.sku IN ('pro', 'hub-pass')
                                      AND e.revoked_at IS NULL
                                      AND (e.expires_at IS NULL OR e.expires_at > unixepoch())) AS pro
                      FROM supporter_wall w
                     WHERE w.hidden = 0)
                  WHERE pro = 1 OR supporter = 1
                  ORDER BY created_at, user_id
                  LIMIT ?1`,
            )
            .bind(MAX_ENTRIES)
            .all<{ user_id: number; name: string; pro: number }>();
        const profiles = await readProfiles(db);
        return results.map(row => entry(row.name, row.pro === 1, profiles.get(row.user_id)));
    } catch (error) {
        return unavailable(error);
    }
}

/** The visitor's view. Null when the path is not the board. */
export function routePublicSupporters(
    request: Request,
    env: Env,
    path: string,
    method: string,
): Promise<Response> | null {
    return path === "/v1/supporters" && method === "GET" ? viewBoard(request, env) : null;
}

async function viewBoard(request: Request, env: Env): Promise<Response> {
    const kept = cache.get(env.DB);
    if (kept && Date.now() - kept.at < FRESH_MS) return json({ entries: kept.entries }, 200, request, env);
    const gate = await leaderboardGate(env, clientIp(request));
    if (!gate.ok) return limited(gate, request, env);
    const entries = await readBoard(env.DB);
    if (entries) cache.set(env.DB, { at: Date.now(), entries });
    return json({ entries: entries ?? [] }, 200, request, env);
}

/** Undefined when the table is not there yet, null when the account is not on the board. */
async function ownEntry(env: Env, userId: number): Promise<{ name: string; supporter: number } | null | undefined> {
    try {
        return await env.DB.prepare("SELECT name, supporter FROM supporter_wall WHERE user_id = ?1")
            .bind(userId)
            .first<{ name: string; supporter: number }>();
    } catch (error) {
        unavailable(error);
        return undefined;
    }
}

/** A name for a public page, or the account's own username (which has been through the same filter). */
function boardName(raw: unknown, username: string): string | null {
    if (typeof raw === "string" && raw.trim() === username) return username;
    const checked = checkDisplayName(raw);
    if (!checked.ok || checked.name === null || checked.name.length > MAX_NAME_LENGTH) return null;
    return checked.name;
}

/** Answers every other path under /v1/supporters. Called only with an authenticated session. */
export async function routeSupporters(
    request: Request,
    env: Env,
    auth: Authed,
    path: string,
    method: string,
): Promise<Response> {
    const { userId, username } = auth.session;
    if (path !== "/v1/supporters/me" || !["GET", "POST", "DELETE"].includes(method)) {
        return errorResponse("not_found", 404, request, env);
    }

    const gate = await (method === "GET" ? syncGate(env, userId) : accountWriteGate(env, userId));
    if (!gate.ok) return limited(gate, request, env);
    const [entry, entitlements] = await Promise.all([ownEntry(env, userId), listEntitlements(env.DB, userId)]);
    const pro = hasAccess(entitlements, PRO_SKU, Date.now());

    if (method === "GET") {
        return json({ available: entry !== undefined, pro, name: entry?.name ?? null }, 200, request, env);
    }
    if (entry === undefined) return errorResponse("not_available", 503, request, env);

    // Leaving needs no Pro: what was published can always be removed.
    if (method === "DELETE") {
        await env.DB.prepare("DELETE FROM supporter_wall WHERE user_id = ?1").bind(userId).run();
        cache.delete(env.DB);
        return noContent(request, env);
    }

    const body = await readJsonBody(request);
    if (!body.ok) return errorResponse(body.error, body.error === "payload_too_large" ? 413 : 400, request, env);
    const { name: rawName, code } = (body.value ?? {}) as { name?: unknown; code?: unknown };
    const supporter = entry?.supporter === 1 || (await isSupporterCode(code));
    if (!pro && !supporter) return errorResponse("supporters_only", 403, request, env);
    const name = boardName(rawName, username);
    if (name === null) return errorResponse("bad_name", 400, request, env);

    await env.DB.prepare(
        `INSERT INTO supporter_wall (user_id, name, supporter) VALUES (?1, ?2, ?3)
         ON CONFLICT (user_id) DO UPDATE SET name = excluded.name, supporter = excluded.supporter`,
    )
        .bind(userId, name, supporter ? 1 : 0)
        .run();
    cache.delete(env.DB);
    return json({ name, kind: pro ? "pro" : "supporter" }, 200, request, env);
}
