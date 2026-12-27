/**
 * The public certificate pages, a Pro perk:
 *
 *     GET    /v1/certificates              the account's earned certificates and their pages
 *     POST   /v1/certificates/share        { app, course, name? } publish, or change the name (Pro)
 *     DELETE /v1/certificates/share        { app, course }        take the page down
 *     GET    /v1/certificates/public/:id   what a visitor sees; no session
 *
 * "Earned" is what the app reported through `/v1/extras/:app`. Exams run in the browser, so the
 * server cannot confirm a pass, and no page or text may call these certificates verified.
 *
 * Migration 0013. Until it is applied, nothing can be published and every public page is 404.
 */

import { listEntitlements } from "./accountDb";
import type { Authed } from "./authCore";
import { hasAccess, PRO_SKU } from "./billing";
import { findExtrasApp, parseStoredExtras } from "./extras";
import { clientIp, errorResponse, json, noContent, readJsonBody } from "./http";
import { checkDisplayName } from "./moderation/username";
import { accountWriteGate, leaderboardGate, syncGate, type Gate } from "./ratelimit";
import type { Env } from "./types";

const PUBLIC_PATH = /^\/v1\/certificates\/public\/([A-Za-z0-9_-]{20,64})$/;

export interface Earned {
    app: string;
    course: string;
    issuedAt: string | null;
}

interface ShareRow {
    id: string;
    app: string;
    course: string;
    name: string | null;
}

async function hasPro(env: Env, userId: number): Promise<boolean> {
    return hasAccess(await listEntitlements(env.DB, userId), PRO_SKU, Date.now());
}

export async function earnedCertificates(env: Env, userId: number): Promise<Earned[]> {
    const { results } = await env.DB.prepare("SELECT app, data FROM app_extras WHERE user_id = ?1 ORDER BY app")
        .bind(userId)
        .all<{ app: string; data: string }>();
    const earned: Earned[] = [];
    for (const row of results) {
        const app = findExtrasApp(row.app);
        if (!app) continue;
        const { certificates, exams } = parseStoredExtras(row.data, app);
        for (const course of app.courses) {
            const issued = certificates.issued[course];
            if (issued === undefined && !certificates.kept.includes(course)) continue;
            earned.push({ app: app.id, course, issuedAt: issued ?? exams[course]?.passedAt ?? null });
        }
    }
    return earned;
}

/** Null when the table is not there yet. */
async function sharesOf(env: Env, userId: number): Promise<ShareRow[] | null> {
    try {
        const { results } = await env.DB.prepare(
            "SELECT id, app, course, name FROM certificate_shares WHERE user_id = ?1",
        )
            .bind(userId)
            .all<ShareRow>();
        return results;
    } catch (error) {
        console.error("certificate shares unavailable", error instanceof Error ? error.message : String(error));
        return null;
    }
}

function limited(gate: Gate, request: Request, env: Env): Response {
    return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
}

/** The visitor's view. Null when the path is not a public certificate. */
export function routePublicCertificates(
    request: Request,
    env: Env,
    path: string,
    method: string,
): Promise<Response> | null {
    if (method !== "GET" || !path.startsWith("/v1/certificates/public/")) return null;
    return viewShare(request, env, path);
}

async function viewShare(request: Request, env: Env, path: string): Promise<Response> {
    const gate = await leaderboardGate(env, clientIp(request));
    if (!gate.ok) return limited(gate, request, env);
    const id = PUBLIC_PATH.exec(path)?.[1];
    if (!id) return errorResponse("not_found", 404, request, env);

    let row: { user_id: number; app: string; course: string; name: string | null; issued_at: string | null } | null;
    try {
        row = await env.DB.prepare("SELECT user_id, app, course, name, issued_at FROM certificate_shares WHERE id = ?1")
            .bind(id)
            .first();
    } catch (error) {
        console.error("certificate shares unavailable", error instanceof Error ? error.message : String(error));
        row = null;
    }
    // A refunded purchase takes the page offline; the row stays until its owner deletes it.
    if (!row || !(await hasPro(env, row.user_id))) return errorResponse("not_found", 404, request, env);
    return json({ app: row.app, course: row.course, name: row.name, issuedAt: row.issued_at }, 200, request, env);
}

/** Answers every other path under /v1/certificates. Called only with an authenticated session. */
export async function routeCertificates(
    request: Request,
    env: Env,
    auth: Authed,
    path: string,
    method: string,
): Promise<Response> {
    const userId = auth.session.userId;

    if (path === "/v1/certificates" && method === "GET") {
        const gate = await syncGate(env, userId);
        if (!gate.ok) return limited(gate, request, env);
        const [earned, shares, pro] = await Promise.all([
            earnedCertificates(env, userId),
            sharesOf(env, userId),
            hasPro(env, userId),
        ]);
        const certificates = earned.map(entry => {
            const share = shares?.find(row => row.app === entry.app && row.course === entry.course);
            return { ...entry, share: share ? { id: share.id, name: share.name } : null };
        });
        return json({ pro, certificates }, 200, request, env);
    }

    if (path !== "/v1/certificates/share" || (method !== "POST" && method !== "DELETE")) {
        return errorResponse("not_found", 404, request, env);
    }
    const gate = await accountWriteGate(env, userId);
    if (!gate.ok) return limited(gate, request, env);
    const body = await readJsonBody(request);
    if (!body.ok) return errorResponse(body.error, body.error === "payload_too_large" ? 413 : 400, request, env);
    const { app, course, name } = (body.value ?? {}) as { app?: unknown; course?: unknown; name?: unknown };
    if (typeof app !== "string" || typeof course !== "string") return errorResponse("malformed", 400, request, env);

    const shares = await sharesOf(env, userId);
    if (shares === null) return errorResponse("not_available", 503, request, env);

    // Taking a page down needs no Pro: what was published can always be removed.
    if (method === "DELETE") {
        await env.DB.prepare("DELETE FROM certificate_shares WHERE user_id = ?1 AND app = ?2 AND course = ?3")
            .bind(userId, app, course)
            .run();
        return noContent(request, env);
    }

    if (!(await hasPro(env, userId))) return errorResponse("pro_required", 403, request, env);
    const shown = checkDisplayName(name);
    if (!shown.ok) return errorResponse("bad_name", 400, request, env);
    const earned = (await earnedCertificates(env, userId)).find(e => e.app === app && e.course === course);
    if (!earned) return errorResponse("not_earned", 404, request, env);

    const id = crypto.randomUUID().replace(/-/g, "");
    const row = await env.DB.prepare(
        `INSERT INTO certificate_shares (id, user_id, app, course, name, issued_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         ON CONFLICT(user_id, app, course) DO UPDATE SET name = excluded.name, issued_at = excluded.issued_at
         RETURNING id`,
    )
        .bind(id, userId, app, course, shown.name, earned.issuedAt)
        .first<{ id: string }>();
    return json({ id: row!.id, name: shown.name }, 200, request, env);
}
