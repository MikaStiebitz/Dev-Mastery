/**
 * Public profiles on devmastery.org, a page a Pro member sets up and others can visit:
 *
 *     GET    /v1/profiles/:username   what a visitor sees; no session
 *     GET    /v1/profile/me           the account's own profile, and what it may do with one
 *     POST   /v1/profile/me           save it, published or not
 *     DELETE /v1/profile/me           delete it
 *
 * A supporter without Pro, who is on the Hall of Fame by code, may save links too: they show on that
 * entry, but only Pro publishes a page. Nothing is public until its owner saves it, and what is public
 * can always be taken back.
 *
 * Certificates and progress are what the apps reported for the account. Exams and levels run in the
 * browser, so no page or text may call them verified.
 *
 * Migration 0017. Until it is applied there are no profiles and nothing can be saved.
 */

import { listEntitlements } from "./accountDb";
import type { Authed } from "./authCore";
import { hasAccess, PRO_SKU } from "./billing";
import { earnedCertificates } from "./certificateRoutes";
import { loadOwnStanding } from "./db";
import { clientIp, errorResponse, json, noContent, readJsonBody } from "./http";
import { checkDisplayName, hasBadWords, usernameKey } from "./moderation/username";
import { isLinkKind, MAX_LINKS, profileLinkUrl, storedLinks, type ProfileLink } from "./profileLinks";
import { accountWriteGate, leaderboardGate, syncGate, type Gate } from "./ratelimit";
import { forgetBoard } from "./supporterRoutes";
import type { Env } from "./types";

const PUBLIC_PREFIX = "/v1/profiles/";
export const MAX_NAME_LENGTH = 32;
export const MAX_BIO_LENGTH = 160;
export const ACCENTS = ["lime", "cyan", "gold", "coral", "grape"] as const;

interface ProfileRow {
    name: string | null;
    bio: string;
    links: string;
    accent: string;
    published: number;
    show_certificates: number;
    show_progress: number;
    hidden: number;
}

const COLUMNS = "name, bio, links, accent, published, show_certificates, show_progress, hidden";

function limited(gate: Gate, request: Request, env: Env): Response {
    return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
}

function unavailable(error: unknown): undefined {
    console.error("profiles unavailable", error instanceof Error ? error.message : String(error));
    return undefined;
}

/** Undefined when the table is not there yet, null when the account has no profile. */
async function readProfile(env: Env, userId: number): Promise<ProfileRow | null | undefined> {
    try {
        return await env.DB.prepare(`SELECT ${COLUMNS} FROM profiles WHERE user_id = ?1`)
            .bind(userId)
            .first<ProfileRow>();
    } catch (error) {
        return unavailable(error);
    }
}

function view(row: ProfileRow) {
    return {
        name: row.name,
        bio: row.bio,
        accent: row.accent,
        links: storedLinks(row.links),
    };
}

function ownView(row: ProfileRow) {
    return {
        ...view(row),
        published: row.published === 1,
        showCertificates: row.show_certificates === 1,
        showProgress: row.show_progress === 1,
        hidden: row.hidden === 1,
    };
}

async function hasPro(env: Env, userId: number): Promise<boolean> {
    return hasAccess(await listEntitlements(env.DB, userId), PRO_SKU, Date.now());
}

/** Levels solved per app, for the apps where there is at least one. */
async function progressOf(env: Env, userId: number): Promise<{ app: string; levels: number }[]> {
    const [git, others] = await Promise.all([
        loadOwnStanding(env.DB, userId),
        env.DB.prepare("SELECT app, COUNT(*) AS levels FROM app_progress WHERE user_id = ?1 GROUP BY app ORDER BY app")
            .bind(userId)
            .all<{ app: string; levels: number }>(),
    ]);
    const list = [{ app: "git", levels: git.levels }, ...others.results];
    return list.filter(entry => entry.levels > 0).map(entry => ({ app: entry.app, levels: entry.levels }));
}

/** The visitor's view. Null when the path is not a public profile. */
export function routePublicProfiles(
    request: Request,
    env: Env,
    path: string,
    method: string,
): Promise<Response> | null {
    if (method !== "GET" || !path.startsWith(PUBLIC_PREFIX)) return null;
    return viewProfile(request, env, path.slice(PUBLIC_PREFIX.length));
}

async function viewProfile(request: Request, env: Env, segment: string): Promise<Response> {
    const gate = await leaderboardGate(env, clientIp(request));
    if (!gate.ok) return limited(gate, request, env);
    // Every way of having no page answers alike: an unknown name, an unpublished or hidden profile, no Pro.
    const notFound = () => errorResponse("not_found", 404, request, env);
    const key = usernameKey(segment);
    if (key === null) return notFound();

    let row: (ProfileRow & { user_id: number; username: string }) | null;
    try {
        row = await env.DB.prepare(
            `SELECT u.id AS user_id, u.username, ${COLUMNS.split(", ")
                .map(column => `p.${column}`)
                .join(", ")}
               FROM users u JOIN profiles p ON p.user_id = u.id
              WHERE u.username_key = ?1`,
        )
            .bind(key)
            .first();
    } catch (error) {
        unavailable(error);
        row = null;
    }
    // A refunded purchase takes the page offline; the row stays until its owner deletes it.
    if (!row || row.published !== 1 || row.hidden === 1 || !(await hasPro(env, row.user_id))) return notFound();

    const [certificates, progress] = await Promise.all([
        row.show_certificates === 1 ? earnedCertificates(env, row.user_id) : null,
        row.show_progress === 1 ? progressOf(env, row.user_id) : null,
    ]);
    return json({ username: row.username, ...view(row), certificates, progress }, 200, request, env);
}

/** A name for a public page, or the account's own username (which has been through the same filter). */
function profileName(raw: unknown, username: string): { ok: true; name: string | null } | { ok: false } {
    if (typeof raw === "string" && raw.trim() === username) return { ok: true, name: username };
    const checked = checkDisplayName(raw);
    if (!checked.ok || (checked.name?.length ?? 0) > MAX_NAME_LENGTH) return { ok: false };
    return checked;
}

/** One line of text. Addresses belong in the link fields, where they are checked. */
function profileBio(raw: unknown): string | null {
    if (raw === undefined || raw === null) return "";
    if (typeof raw !== "string") return null;
    const bio = raw
        .normalize("NFC")
        // Direction overrides can make a line read as something else than it says.
        .replace(/[\u202A-\u202E\u2066-\u2069]/g, "")
        .replace(/[\s\p{Cc}]+/gu, " ")
        .trim();
    if (bio.length > MAX_BIO_LENGTH) return null;
    if (/:\/\/|\bwww\.|\b[\w-]+\.(?:com|net|org|ru|xyz|info|shop|top|biz|link|site|online)\b/i.test(bio)) return null;
    return bio === "" || !hasBadWords(bio) ? bio : null;
}

/** The links as they are stored, or the kind of the first field that cannot be used. */
function profileLinks(raw: unknown): { ok: true; links: ProfileLink[] } | { ok: false; kind?: string } {
    if (raw === undefined || raw === null) return { ok: true, links: [] };
    if (!Array.isArray(raw)) return { ok: false };
    const links: ProfileLink[] = [];
    for (const entry of raw as ({ kind?: unknown; value?: unknown } | null)[]) {
        const kind = entry?.kind;
        const value = entry?.value;
        if (!isLinkKind(kind) || typeof value !== "string") return { ok: false };
        if (value.trim() === "") continue;
        const url = profileLinkUrl(kind, value);
        // One of each, so a profile cannot become a list of addresses.
        if (url === null || hasBadWords(url) || links.some(link => link.kind === kind)) return { ok: false, kind };
        links.push({ kind, url });
    }
    return links.length > MAX_LINKS ? { ok: false } : { ok: true, links };
}

/** Answers every other path under /v1/profile. Called only with an authenticated session. */
export async function routeProfile(
    request: Request,
    env: Env,
    auth: Authed,
    path: string,
    method: string,
): Promise<Response> {
    const { userId, username } = auth.session;
    if (path !== "/v1/profile/me" || !["GET", "POST", "DELETE"].includes(method)) {
        return errorResponse("not_found", 404, request, env);
    }

    const gate = await (method === "GET" ? syncGate(env, userId) : accountWriteGate(env, userId));
    if (!gate.ok) return limited(gate, request, env);
    const row = await readProfile(env, userId);

    // Deleting needs neither Pro nor anything else: what was published can always be removed.
    if (method === "DELETE") {
        if (row !== undefined) {
            await env.DB.prepare("DELETE FROM profiles WHERE user_id = ?1").bind(userId).run();
            forgetBoard(env.DB);
        }
        return noContent(request, env);
    }

    const [pro, supporter] = await Promise.all([hasPro(env, userId), isCodeSupporter(env, userId)]);
    if (method === "GET") {
        const profile = row ? ownView(row) : null;
        return json({ available: row !== undefined, pro, supporter, username, profile }, 200, request, env);
    }
    if (row === undefined) return errorResponse("not_available", 503, request, env);
    if (!pro && !supporter) return errorResponse("supporters_only", 403, request, env);

    const body = await readJsonBody(request);
    if (!body.ok) return errorResponse(body.error, body.error === "payload_too_large" ? 413 : 400, request, env);
    const input = (body.value ?? {}) as Record<string, unknown>;

    const published = input.published === true;
    if (published && !pro) return errorResponse("pro_required", 403, request, env);
    const name = profileName(input.name, username);
    if (!name.ok) return errorResponse("bad_name", 400, request, env);
    const bio = profileBio(input.bio);
    if (bio === null) return errorResponse("bad_bio", 400, request, env);
    const links = profileLinks(input.links);
    if (!links.ok) {
        return json({ error: "bad_link", ...(links.kind ? { reason: links.kind } : {}) }, 400, request, env);
    }
    const accent = ACCENTS.find(value => value === input.accent) ?? ACCENTS[0];

    const saved = await env.DB.prepare(
        `INSERT INTO profiles (user_id, name, bio, links, accent, published, show_certificates, show_progress)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
         ON CONFLICT (user_id) DO UPDATE SET
             name = excluded.name, bio = excluded.bio, links = excluded.links, accent = excluded.accent,
             published = excluded.published, show_certificates = excluded.show_certificates,
             show_progress = excluded.show_progress, updated_at = unixepoch()
         RETURNING ${COLUMNS}`,
    )
        .bind(
            userId,
            name.name,
            bio,
            JSON.stringify(links.links),
            accent,
            published ? 1 : 0,
            input.showCertificates === true ? 1 : 0,
            input.showProgress === true ? 1 : 0,
        )
        .first<ProfileRow>();
    forgetBoard(env.DB);
    return json({ profile: ownView(saved!) }, 200, request, env);
}

/** On the Hall of Fame through a supporter code (`supporterRoutes.ts`). False before migration 0016. */
async function isCodeSupporter(env: Env, userId: number): Promise<boolean> {
    try {
        const found = await env.DB.prepare("SELECT 1 AS yes FROM supporter_wall WHERE user_id = ?1 AND supporter = 1")
            .bind(userId)
            .first();
        return found !== null;
    } catch (error) {
        unavailable(error);
        return false;
    }
}
