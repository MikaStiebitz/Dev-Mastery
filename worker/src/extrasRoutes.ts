/**
 * The /v1/extras/:app routes: exam results, certificates, the SQL shop and arcade, under the same
 * account as everything else.
 *
 *     GET  /v1/extras/:app   what the account has stored
 *     POST /v1/extras/:app   what this device has; merged in, and the merge answered
 *
 * Both answer the same shape (`Extras` in `extras.ts`). `:app` is `git` or `sql` here, unlike
 * `/v1/apps/:app`, because Git has extras too even though its levels are the ledger. A POST body may
 * leave out any part, and the answer is always the whole merged document, so a client adopts it as
 * it is. Nothing here is priced or ranked; see `extras.ts` for why a merge is all that is needed.
 */

import { findExtrasApp, validateExtras } from "./extras";
import { errorResponse, json, readJsonBody } from "./http";
import { syncGate } from "./ratelimit";
import type { Env } from "./types";
import * as db from "./db";

const EXTRAS_PATH = /^\/v1\/extras\/([^/]+)$/;

/** Answers every path under /v1/extras/. Called only with an authenticated session. */
export async function routeExtras(
    request: Request,
    env: Env,
    session: db.SessionUser,
    path: string,
    method: string,
): Promise<Response> {
    const match = EXTRAS_PATH.exec(path);
    if (!match) return errorResponse("not_found", 404, request, env);
    const app = findExtrasApp(match[1] ?? "");
    if (!app) return errorResponse("unknown_app", 404, request, env);
    if (method !== "GET" && method !== "POST") return errorResponse("not_found", 404, request, env);

    // The same per-account bucket as the other sync routes: one budget per player.
    const gate = await syncGate(env, session.userId);
    if (!gate.ok) {
        return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
    }

    if (method === "GET") return json(await db.loadExtras(env.DB, session.userId, app), 200, request, env);

    const body = await readJsonBody(request);
    if (!body.ok) return errorResponse(body.error, body.error === "payload_too_large" ? 413 : 400, request, env);
    const incoming = validateExtras(body.value, app);
    if (!incoming) return errorResponse("malformed", 400, request, env);
    return json(await db.commitExtras(env.DB, session.userId, app, incoming), 200, request, env);
}
