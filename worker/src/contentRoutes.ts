/**
 * The paid course packs: `GET /v1/content/:app/:course`.
 *
 * The Pro levels are not in the public repository and not in the static sites. Each course is one
 * JavaScript module in a private R2 bucket (`packs/<app>/<course>.js`), built and uploaded by the
 * private content repository, and handed out here to an account that has Pro. The browser keeps its
 * copy for offline play and names its version (`?have=`), so an unchanged pack is not sent again.
 */

import { listEntitlements } from "./accountDb";
import { hasAccess, PRO_SKU } from "./billing";
import type { SessionUser } from "./db";
import { corsHeaders, errorResponse } from "./http";
import { contentGate } from "./ratelimit";
import type { Env } from "./types";

/** Lower-case ids only, so nothing a client sends can leave the packs folder. */
const PACK_PATH = /^\/v1\/content\/([a-z0-9-]{1,32})\/([a-z0-9-]{1,32})$/;

export async function routeContent(
    request: Request,
    env: Env,
    session: SessionUser,
    path: string,
    method: string,
    url: URL,
): Promise<Response> {
    const match = method === "GET" ? PACK_PATH.exec(path) : null;
    if (!match) return errorResponse("not_found", 404, request, env);

    const gate = await contentGate(env, session.userId);
    if (!gate.ok) {
        return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
    }
    if (!hasAccess(await listEntitlements(env.DB, session.userId), PRO_SKU, Date.now())) {
        return errorResponse("pro_required", 403, request, env);
    }
    if (!env.PRO_CONTENT) return errorResponse("content_unavailable", 503, request, env);

    const object = await env.PRO_CONTENT.get(`packs/${match[1]}/${match[2]}.js`);
    if (!object) return errorResponse("not_found", 404, request, env);

    const headers = {
        ...corsHeaders(request, env),
        ETag: object.httpEtag,
        "Access-Control-Expose-Headers": "ETag",
        // The app keeps its own copy; no shared or browser cache should hold a paid course.
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
        "X-Content-Type-Options": "nosniff",
    };
    if (url.searchParams.get("have") === object.httpEtag) {
        await object.body.cancel();
        return new Response(null, { status: 204, headers });
    }
    return new Response(object.body, {
        status: 200,
        headers: { ...headers, "Content-Type": "text/javascript; charset=utf-8" },
    });
}
