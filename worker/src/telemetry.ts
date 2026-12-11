/**
 * `POST /v1/telemetry`: the anonymous level funnel.
 *
 * The game reports where players start a level, open its hints, reset it, clear it or give up on
 * it, so the levels that lose people can be found and reworked first. It is the one endpoint here
 * that is about the game rather than an account, and it is built so that it can never cost the
 * account side anything:
 *
 * - It writes to Workers Analytics Engine, never to D1, so it cannot spend the database's daily
 *   write quota that saving progress depends on.
 * - It needs no secret, so it is routed before the pepper check: a Worker missing its pepper still
 *   accepts telemetry instead of answering 500.
 * - Every failure is quiet. The game sends with `sendBeacon` and never reads the answer, and a
 *   write that throws is swallowed, because no player should ever see an error caused by a
 *   statistic about them.
 *
 * What is stored is exactly `toDataPoint` in `funnelEvents.ts`: no user, no session, no IP, no user
 * agent. The IP is used only as the per-location rate limiter's key, in memory.
 */

import { MAX_TELEMETRY_BODY_BYTES, toDataPoint, validateFunnelBatch } from "./funnelEvents";
import { TOO_LARGE, clientIp, errorResponse, isPermittedOrigin, noContent, readCapped } from "./http";
import { telemetryGate } from "./ratelimit";
import type { Env } from "./types";

/**
 * The two content types the game may send.
 *
 * `text/plain` is the one that matters: it is CORS-safelisted, so neither `sendBeacon` nor a
 * `no-cors` fetch needs a preflight, and an unload-time beacon gets exactly one round trip.
 * `application/json` is accepted for scripts and tests. Form encodings are refused because a form
 * on any website can submit them without JavaScript.
 */
function isAcceptedContentType(header: string | null): boolean {
    const type = header?.split(";")[0]?.trim().toLowerCase();
    return type === "text/plain" || type === "application/json";
}

/**
 * The body as text, or null when it cannot be read or is not valid UTF-8. Capped as it is read
 * (`readCapped`), so an oversized request costs at most the limit in memory.
 */
async function readText(request: Request, limit: number): Promise<string | typeof TOO_LARGE | null> {
    const bytes = await readCapped(request, limit);
    if (bytes === TOO_LARGE || bytes === null) return bytes;
    try {
        return new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(bytes);
    } catch {
        return null;
    }
}

export async function handleTelemetry(request: Request, env: Env): Promise<Response> {
    // A page that is not the game may not write here. A request with no Origin at all is not a
    // browser page (curl, a script), and is held to the same validation as everything else.
    const origin = request.headers.get("Origin");
    if (origin !== null && !isPermittedOrigin(request, env, origin)) {
        return errorResponse("origin_not_allowed", 403, request, env);
    }

    // Not configured: accept and discard, before spending anything on the request.
    const dataset = env.LEVEL_FUNNEL;
    if (!dataset) return noContent(request, env);

    if (!isAcceptedContentType(request.headers.get("Content-Type"))) {
        return errorResponse("unsupported_media_type", 415, request, env);
    }

    const text = await readText(request, MAX_TELEMETRY_BODY_BYTES);
    if (text === TOO_LARGE) return errorResponse("payload_too_large", 413, request, env);
    if (text === null) return errorResponse("malformed", 400, request, env);

    let body: unknown;
    try {
        body = JSON.parse(text) as unknown;
    } catch {
        return errorResponse("malformed", 400, request, env);
    }

    const batch = validateFunnelBatch(body);
    if (!batch) return errorResponse("malformed", 400, request, env);

    // Only now, because the budget is counted in the data points this request would write, and a
    // request refused above writes none. Reading a body capped at 4 KB first costs next to nothing.
    const gate = await telemetryGate(env, clientIp(request), batch.events.length);
    if (!gate.ok) {
        return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
    }

    let failure: unknown = null;
    for (const event of batch.events) {
        try {
            // Not awaited, and returns nothing: the runtime writes in the background.
            dataset.writeDataPoint(toDataPoint(event));
        } catch (error) {
            failure = error;
        }
    }
    // One line per request at most, and none of the request in it.
    if (failure !== null) {
        console.error("telemetry write failed", failure instanceof Error ? failure.message : String(failure));
    }

    return noContent(request, env);
}
