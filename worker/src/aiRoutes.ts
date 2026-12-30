/**
 * The AI tutor's routes, for accounts with Dev Mastery Pro, and a short free trial for those without.
 *
 *     GET  /v1/ai/status       is the tutor on for this account, and how much of today is left
 *     POST /v1/ai/chat         an answer, streamed as server-sent events (see `streamAnswer`)
 *     POST /v1/ai/transcribe   speech to text, for browsers without speech recognition of their own
 *
 * What it costs is bounded four ways: a daily allowance per account (`AI_DAILY_MESSAGES_PER_USER`), a
 * monthly one (`AI_MONTHLY_MESSAGES_PER_USER`, not for Pro bought before `AI_MONTHLY_LIMIT_FROM`), a daily
 * total for everybody (`AI_DAILY_MESSAGES_TOTAL`, the emergency brake), and a per-minute limiter against a
 * script. Both daily counts are reserved before the model runs, in one statement
 * each that cannot go over the limit, and given back if the model fails. An answer served from the
 * cache costs nothing and is not counted.
 *
 * A bigger answer counts as several questions (`costOf`).
 *
 * Without Pro an account gets `AI_TRIAL_MESSAGES` answers once, for good, within its own daily
 * ceiling (`AI_TRIAL_DAILY_TOTAL`) inside the total brake. Speech to text, practice rounds, sessions and
 * the look at one's own code stay Pro only (`PRO_MODES`).
 *
 * Nothing a learner asks or is told is stored or logged; only the counts are.
 */

import {
    DEFAULT_DAILY_AUDIO_SECONDS_PER_USER,
    DEFAULT_DAILY_AUDIO_SECONDS_TOTAL,
    DEFAULT_DAILY_MESSAGES_PER_USER,
    DEFAULT_DAILY_MESSAGES_TOTAL,
    DEFAULT_MONTHLY_MESSAGES_PER_USER,
    DEFAULT_MODEL,
    DEFAULT_TRIAL_DAILY_TOTAL,
    DEFAULT_TRIAL_MESSAGES,
    AI_SPEECH_TERMS,
    MAX_ANSWER_TOKENS,
    MAX_SPOKEN_TOKENS,
    codeGuard,
    costOf,
    PRO_MODES,
    buildMessages,
    cacheKey,
    configNumber,
    deltaFromEvent,
    isCacheable,
    isCompleteRound,
    monthStart,
    parseAiRequest,
    usageDay,
    type AiRequest,
} from "./ai";
import { hasProSince, listEntitlements } from "./accountDb";
import { hasAccess, PRO_SKU } from "./billing";
import { corsHeaders, errorResponse, json, readCapped, TOO_LARGE } from "./http";
import { aiGate } from "./ratelimit";
import type { Env } from "./types";
import type { SessionUser } from "./db";

/** A chat request: the page text, the attempt and the history, with room for JSON around them. */
const MAX_CHAT_BYTES = 48 * 1024;
/** About a minute of speech as Opus in WebM, with plenty of room. */
const MAX_AUDIO_BYTES = 1536 * 1024;
const AUDIO_TYPES: ReadonlySet<string> = new Set([
    "application/octet-stream",
    "audio/webm",
    "audio/ogg",
    "audio/mp4",
    "audio/wav",
    "audio/x-wav",
    "audio/mpeg",
    "audio/flac",
    "audio/aac",
]);
const SPEECH_MODEL = "@cf/openai/whisper-large-v3-turbo";
/** Cached explanations are kept this long, so a page whose text changed stops being served. */
const CACHE_DAYS = 30;

interface Limits {
    messages: number;
    messagesTotal: number;
    month: number;
    audioSeconds: number;
    audioSecondsTotal: number;
    trial: number;
    trialTotal: number;
}

function limits(env: Env): Limits {
    return {
        messages: configNumber(env.AI_DAILY_MESSAGES_PER_USER, DEFAULT_DAILY_MESSAGES_PER_USER),
        messagesTotal: configNumber(env.AI_DAILY_MESSAGES_TOTAL, DEFAULT_DAILY_MESSAGES_TOTAL),
        month: configNumber(env.AI_MONTHLY_MESSAGES_PER_USER, DEFAULT_MONTHLY_MESSAGES_PER_USER),
        audioSeconds: configNumber(env.AI_DAILY_AUDIO_SECONDS_PER_USER, DEFAULT_DAILY_AUDIO_SECONDS_PER_USER),
        audioSecondsTotal: configNumber(env.AI_DAILY_AUDIO_SECONDS_TOTAL, DEFAULT_DAILY_AUDIO_SECONDS_TOTAL),
        trial: configNumber(env.AI_TRIAL_MESSAGES, DEFAULT_TRIAL_MESSAGES),
        trialTotal: configNumber(env.AI_TRIAL_DAILY_TOTAL, DEFAULT_TRIAL_DAILY_TOTAL),
    };
}

function model(env: Env): string {
    return env.AI_MODEL?.trim() || DEFAULT_MODEL;
}

async function hasPro(env: Env, userId: number): Promise<boolean> {
    return hasAccess(await listEntitlements(env.DB, userId), PRO_SKU, Date.now());
}

async function usage(env: Env, userId: number, day: string): Promise<{ messages: number; audioSeconds: number }> {
    const row = await env.DB.prepare("SELECT messages, audio_seconds FROM ai_usage WHERE user_id = ?1 AND day = ?2")
        .bind(userId, day)
        .first<{ messages: number; audio_seconds: number }>();
    return { messages: row?.messages ?? 0, audioSeconds: row?.audio_seconds ?? 0 };
}

/**
 * The account's monthly allowance, or null where there is none: switched off, or Pro bought before
 * the day the limit came in (those buyers were sold the daily allowance only).
 */
async function monthlyLimit(env: Env, userId: number): Promise<number | null> {
    const limit = limits(env).month;
    if (limit <= 0) return null;
    const from = Date.parse(env.AI_MONTHLY_LIMIT_FROM ?? "");
    if (Number.isFinite(from) && !(await hasProSince(env.DB, userId, from))) return null;
    return limit;
}

async function usedThisMonth(env: Env, userId: number, day: string): Promise<number> {
    const row = await env.DB.prepare(
        "SELECT COALESCE(SUM(messages), 0) AS messages FROM ai_usage WHERE user_id = ?1 AND day >= ?2",
    )
        .bind(userId, monthStart(day))
        .first<{ messages: number }>();
    return row?.messages ?? 0;
}

/** Questions left today and, where there is a monthly allowance, this month. */
async function left(
    env: Env,
    userId: number,
    day: string,
    month: number | null,
    usedToday?: number,
): Promise<{ messages: number; month?: number }> {
    const today = usedToday ?? (await usage(env, userId, day)).messages;
    const ofDay = Math.max(limits(env).messages - today, 0);
    if (month === null) return { messages: ofDay };
    const ofMonth = Math.max(month - (await usedThisMonth(env, userId, day)), 0);
    // `messages` is what can be asked now, so the smaller of the two.
    return { messages: Math.min(ofDay, ofMonth), month: ofMonth };
}

/**
 * Count an answer (as `cost` questions) for the account, unless that would pass `limit` for the day or
 * `month` for the calendar month. Returns the new count of the day, or null when what is left is not
 * enough. One statement, so two tabs asking at once cannot both slip through.
 */
async function reserveMessage(
    env: Env,
    userId: number,
    day: string,
    limit: number,
    month: number | null,
    cost: number,
): Promise<number | null> {
    if (limit < cost) return null;
    const row = await env.DB.prepare(
        `INSERT INTO ai_usage (user_id, day, messages)
         SELECT ?1, ?2, ?4
          WHERE ?5 IS NULL
             OR (SELECT COALESCE(SUM(messages), 0) FROM ai_usage WHERE user_id = ?1 AND day >= ?6) + ?4 <= ?5
         ON CONFLICT(user_id, day) DO UPDATE SET messages = messages + ?4 WHERE messages + ?4 <= ?3
         RETURNING messages`,
    )
        .bind(userId, day, limit, cost, month, monthStart(day))
        .first<{ messages: number }>();
    return row?.messages ?? null;
}

async function reserveTotal(env: Env, day: string, limit: number, cost: number): Promise<number | null> {
    if (limit < cost) return null;
    const row = await env.DB.prepare(
        `INSERT INTO ai_usage_total (day, messages) VALUES (?1, ?3)
         ON CONFLICT(day) DO UPDATE SET messages = messages + ?3 WHERE messages + ?3 <= ?2
         RETURNING messages`,
    )
        .bind(day, limit, cost)
        .first<{ messages: number }>();
    return row?.messages ?? null;
}

async function releaseMessage(env: Env, userId: number, day: string, total: boolean, cost: number): Promise<void> {
    const statements = [
        env.DB.prepare("UPDATE ai_usage SET messages = MAX(messages - ?3, 0) WHERE user_id = ?1 AND day = ?2").bind(
            userId,
            day,
            cost,
        ),
    ];
    if (total) {
        statements.push(
            env.DB.prepare("UPDATE ai_usage_total SET messages = MAX(messages - ?2, 0) WHERE day = ?1").bind(day, cost),
        );
    }
    await env.DB.batch(statements);
}

/**
 * What an account without Pro may still try. Nothing while the trial is switched off, and nothing
 * (rather than an error) while migration 0011 is not applied yet.
 */
async function trialState(env: Env, userId: number): Promise<{ limit: number; remaining: number }> {
    const limit = limits(env).trial;
    if (limit <= 0) return { limit: 0, remaining: 0 };
    try {
        const row = await env.DB.prepare("SELECT messages FROM ai_trial WHERE user_id = ?1")
            .bind(userId)
            .first<{ messages: number }>();
        return { limit, remaining: Math.max(limit - (row?.messages ?? 0), 0) };
    } catch (error) {
        console.error("ai trial unavailable", error instanceof Error ? error.message : String(error));
        return { limit: 0, remaining: 0 };
    }
}

/** Like `reserveMessage`, against the account's one-time allowance. Returns the answers used. */
async function reserveTrial(env: Env, userId: number, limit: number): Promise<number | null> {
    const row = await env.DB.prepare(
        `INSERT INTO ai_trial (user_id, messages) VALUES (?1, 1)
         ON CONFLICT(user_id) DO UPDATE SET messages = messages + 1 WHERE messages < ?2
         RETURNING messages`,
    )
        .bind(userId, limit)
        .first<{ messages: number }>();
    return row?.messages ?? null;
}

/** Like `reserveTotal`, but a free answer must also fit under the day's ceiling for free ones. */
async function reserveTrialTotal(env: Env, day: string, limit: number, trialLimit: number): Promise<number | null> {
    if (limit <= 0 || trialLimit <= 0) return null;
    const row = await env.DB.prepare(
        `INSERT INTO ai_usage_total (day, messages, trial_messages) VALUES (?1, 1, 1)
         ON CONFLICT(day) DO UPDATE SET messages = messages + 1, trial_messages = trial_messages + 1
         WHERE messages < ?2 AND trial_messages < ?3
         RETURNING messages`,
    )
        .bind(day, limit, trialLimit)
        .first<{ messages: number }>();
    return row?.messages ?? null;
}

async function releaseTrial(env: Env, userId: number, day: string, total: boolean): Promise<void> {
    const statements = [
        env.DB.prepare("UPDATE ai_trial SET messages = MAX(messages - 1, 0) WHERE user_id = ?1").bind(userId),
    ];
    if (total) {
        statements.push(
            env.DB.prepare(
                `UPDATE ai_usage_total SET messages = MAX(messages - 1, 0),
                 trial_messages = MAX(trial_messages - 1, 0) WHERE day = ?1`,
            ).bind(day),
        );
    }
    await env.DB.batch(statements);
}

/**
 * Once a day, with the day's first answer: old counts and old cached answers go. The accounts' counts
 * stay until their month is over, for the monthly allowance.
 */
async function sweep(env: Env, day: string): Promise<void> {
    await env.DB.batch([
        env.DB.prepare("DELETE FROM ai_usage WHERE day < ?1").bind(monthStart(day)),
        env.DB.prepare("DELETE FROM ai_usage_total WHERE day < date(?1, '-60 days')").bind(day),
        env.DB.prepare("DELETE FROM ai_cache WHERE created_at < unixepoch() - ?1").bind(CACHE_DAYS * 86400),
    ]);
}

async function handleStatus(request: Request, env: Env, session: SessionUser): Promise<Response> {
    const pro = await hasPro(env, session.userId);
    const limit = limits(env);
    const day = usageDay(Date.now());
    const used = await usage(env, session.userId, day);
    const month = pro ? await monthlyLimit(env, session.userId) : null;
    return json(
        {
            enabled: Boolean(env.AI),
            pro,
            limits: {
                messages: limit.messages,
                ...(month === null ? {} : { month }),
                audioSeconds: limit.audioSeconds,
            },
            used,
            remaining: {
                ...(await left(env, session.userId, day, month, used.messages)),
                audioSeconds: Math.max(limit.audioSeconds - used.audioSeconds, 0),
            },
            ...(pro ? {} : { trial: await trialState(env, session.userId) }),
        },
        200,
        request,
        env,
    );
}

/** Refusals every AI route shares: no model bound, too many requests a minute. */
async function precheck(request: Request, env: Env, session: SessionUser): Promise<Response | null> {
    if (!env.AI) return errorResponse("ai_unavailable", 503, request, env);
    const gate = await aiGate(env, session.userId);
    if (!gate.ok) return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(gate.retryAfter) });
    return null;
}

function eventStreamHeaders(request: Request, env: Env): Record<string, string> {
    return {
        ...corsHeaders(request, env),
        "Content-Type": "text/event-stream; charset=utf-8",
        // Every answer of these streams is written by a model (Art. 50(2) EU AI Act).
        "X-AI-Generated": "true",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
        "X-Content-Type-Options": "nosniff",
    };
}

const encoder = new TextEncoder();
const event = (payload: unknown) => encoder.encode(`data: ${JSON.stringify(payload)}\n\n`);

/** A whole answer as the same stream a generated one is: one piece of text, then the end. */
function answerAsStream(text: string, remaining: number, cached: boolean, request: Request, env: Env): Response {
    const body = new ReadableStream<Uint8Array>({
        start(controller) {
            controller.enqueue(event({ d: text }));
            controller.enqueue(event({ done: true, remaining, cached }));
            controller.close();
        },
    });
    return new Response(body, { status: 200, headers: eventStreamHeaders(request, env) });
}

/**
 * The model's stream, passed on as `data: {"d": "…"}` events and closed with
 * `data: {"done": true, "remaining": n}` (or `{"error": "…"}`). Our own shape, not the model's, so the
 * app never depends on which model answers. `onEnd` gets the whole text, for the cache and refunds.
 * `guard` ends an answer that turns into a program; the last event then says `cut`.
 */
function streamAnswer(
    source: ReadableStream<Uint8Array>,
    remaining: number,
    onEnd: (text: string, cut: boolean) => Promise<void>,
    guard: ReturnType<typeof codeGuard> | null,
): ReadableStream<Uint8Array> {
    const decoder = new TextDecoder();
    const reader = source.getReader();
    let buffer = "";
    let text = "";
    let finished = false;
    let cut = false;
    /** Pass on a piece of the answer. False when there was nothing to pass on (yet). */
    const send = (controller: ReadableStreamDefaultController<Uint8Array>, delta: string): boolean => {
        const checked = guard ? guard.push(delta) : { text: delta, cut: false };
        cut = checked.cut;
        if (!checked.text) return false;
        text += checked.text;
        controller.enqueue(event({ d: checked.text }));
        return true;
    };
    const finish = async (controller: ReadableStreamDefaultController<Uint8Array>) => {
        if (finished) return;
        finished = true;
        const rest = cut ? "" : (guard?.end() ?? "");
        if (rest) {
            text += rest;
            controller.enqueue(event({ d: rest }));
        }
        await onEnd(text, cut);
        controller.enqueue(
            text ? event({ done: true, remaining, ...(cut ? { cut: true } : {}) }) : event({ error: "ai_unavailable" }),
        );
        controller.close();
        await reader.cancel().catch(() => undefined);
    };
    return new ReadableStream<Uint8Array>({
        // A pull must enqueue something or close the stream: one that returns empty-handed is not called
        // again, the response stalls, and the runtime kills it as hung before the final event. The model's
        // last chunks carry no text (an empty delta, the usage, [DONE]), so read on until there is some.
        async pull(controller) {
            try {
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done) {
                        const last = deltaFromEvent(buffer.trim());
                        if (last) send(controller, last);
                        await finish(controller);
                        return;
                    }
                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split("\n");
                    buffer = lines.pop() ?? "";
                    let sent = false;
                    let ended = false;
                    for (const line of lines) {
                        const trimmed = line.trim();
                        if (trimmed === "data: [DONE]") ended = true;
                        const delta = deltaFromEvent(trimmed);
                        if (delta && send(controller, delta)) sent = true;
                        if (cut) {
                            ended = true;
                            break;
                        }
                    }
                    // [DONE] (or the guard) is the end, whether or not the model's stream closes right after it.
                    if (ended) {
                        await finish(controller);
                        return;
                    }
                    if (sent) return;
                }
            } catch {
                if (finished) return;
                finished = true;
                await onEnd("", false).catch(() => undefined);
                controller.enqueue(event({ error: "ai_unavailable" }));
                controller.close();
            }
        },
        async cancel() {
            await reader.cancel().catch(() => undefined);
        },
    });
}

async function readAiRequest(request: Request): Promise<AiRequest | "too_large" | null> {
    const bytes = await readCapped(request, MAX_CHAT_BYTES);
    if (bytes === TOO_LARGE) return "too_large";
    if (bytes === null) return null;
    try {
        return parseAiRequest(JSON.parse(new TextDecoder().decode(bytes)));
    } catch {
        return null;
    }
}

async function handleChat(request: Request, env: Env, session: SessionUser): Promise<Response> {
    const refused = await precheck(request, env, session);
    if (refused) return refused;
    const pro = await hasPro(env, session.userId);
    const trial = pro ? null : await trialState(env, session.userId);
    if (trial && trial.remaining <= 0) return errorResponse("pro_required", 403, request, env);
    const parsed = await readAiRequest(request);
    if (parsed === "too_large") return errorResponse("payload_too_large", 413, request, env);
    if (!parsed) return errorResponse("malformed", 400, request, env);
    if (trial && PRO_MODES.has(parsed.mode)) return errorResponse("pro_required", 403, request, env);

    const ai = env.AI!;
    const chosen = model(env);
    const limit = limits(env);
    const day = usageDay(Date.now());
    const month = trial ? null : await monthlyLimit(env, session.userId);

    // The same explanation for everybody on the same page: answered from the cache, free of charge.
    const key = isCacheable(parsed) ? await cacheKey(parsed, chosen) : null;
    if (key) {
        // Read only: a hit costs no write, so a popular page spends nothing of the daily write quota.
        const hit = await env.DB.prepare("SELECT answer FROM ai_cache WHERE key = ?1")
            .bind(key)
            .first<{ answer: string }>();
        if (hit) {
            const free = trial ? trial.remaining : (await left(env, session.userId, day, month)).messages;
            return answerAsStream(hit.answer, free, true, request, env);
        }
    }

    // Pro counts against its allowance of the day and of the month, a free account against its allowance for good (every
    // mode the trial covers counts once).
    const cost = costOf(parsed);
    const mine = trial
        ? await reserveTrial(env, session.userId, trial.limit)
        : await reserveMessage(env, session.userId, day, limit.messages, month, cost);
    if (mine === null) {
        if (trial) return errorResponse("pro_required", 403, request, env);
        const monthOver = month !== null && (await usedThisMonth(env, session.userId, day)) + cost > month;
        return errorResponse(monthOver ? "ai_month_exhausted" : "ai_quota_exhausted", 429, request, env);
    }
    const release = (total: boolean) =>
        trial ? releaseTrial(env, session.userId, day, total) : releaseMessage(env, session.userId, day, total, cost);
    const total = trial
        ? await reserveTrialTotal(env, day, limit.messagesTotal, limit.trialTotal)
        : await reserveTotal(env, day, limit.messagesTotal, cost);
    if (total === null) {
        await release(false);
        return errorResponse("ai_busy", 503, request, env, { "Retry-After": "3600" });
    }
    if (total === cost) await sweep(env, day).catch(() => undefined);

    let source: ReadableStream<Uint8Array>;
    try {
        source = (await ai.run(
            chosen as Parameters<Ai["run"]>[0],
            {
                messages: buildMessages(parsed),
                stream: true,
                max_completion_tokens: parsed.spoken ? MAX_SPOKEN_TOKENS : MAX_ANSWER_TOKENS[parsed.mode],
                temperature: 0.4,
                // Gemma 4 thinks out loud by default, which would spend most of the answer on reasoning
                // nobody sees. A model that does not know the option ignores it.
                chat_template_kwargs: { enable_thinking: false },
            } as never,
        )) as unknown as ReadableStream<Uint8Array>;
    } catch (error) {
        console.error("ai run failed", error instanceof Error ? error.message : String(error));
        await release(true);
        return errorResponse("ai_unavailable", 503, request, env);
    }

    const remaining = trial
        ? Math.max(trial.limit - mine, 0)
        : (await left(env, session.userId, day, month, mine)).messages;
    const body = streamAnswer(
        source,
        remaining,
        async (text, cut) => {
            if (!text) {
                await release(true);
                return;
            }
            // A round that broke off half way must not become everybody's round.
            if (key && !cut && (parsed.mode !== "round" || isCompleteRound(text))) {
                await env.DB.prepare("INSERT OR IGNORE INTO ai_cache (key, answer) VALUES (?1, ?2)")
                    .bind(key, text)
                    .run()
                    .catch(() => undefined);
            }
        },
        // A round is JSON for the app, not code for the reader.
        parsed.mode === "round" ? null : codeGuard(),
    );
    return new Response(body, { status: 200, headers: eventStreamHeaders(request, env) });
}

function toBase64(bytes: Uint8Array): string {
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
}

/**
 * Speech to text for automatic language detection and browsers without native recognition. The body is
 * the audio recording (typically WebM/Opus, Ogg or MP4). Counted in seconds of audio, after the fact, since
 * only the model knows how long the recording was; refused up front once today's seconds are used up.
 * `?language=` is what the learner said they speak; left out, the model finds out by itself. `?app=`
 * names the subject, whose words ("rebase", "LEFT JOIN") the model then expects instead of guessing.
 */
async function handleTranscribe(request: Request, env: Env, session: SessionUser, url: URL): Promise<Response> {
    const refused = await precheck(request, env, session);
    if (refused) return refused;
    if (!(await hasPro(env, session.userId))) return errorResponse("pro_required", 403, request, env);
    const limit = limits(env);
    const day = usageDay(Date.now());
    const used = await usage(env, session.userId, day);
    if (used.audioSeconds >= limit.audioSeconds) return errorResponse("ai_quota_exhausted", 429, request, env);
    const total = await env.DB.prepare("SELECT audio_seconds FROM ai_usage_total WHERE day = ?1")
        .bind(day)
        .first<{ audio_seconds: number }>();
    if ((total?.audio_seconds ?? 0) >= limit.audioSecondsTotal) {
        return errorResponse("ai_busy", 503, request, env, { "Retry-After": "3600" });
    }

    const type = request.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase();
    if (type && !AUDIO_TYPES.has(type)) return errorResponse("unsupported_media_type", 415, request, env);
    const bytes = await readCapped(request, MAX_AUDIO_BYTES);
    if (bytes === TOO_LARGE) return errorResponse("payload_too_large", 413, request, env);
    if (bytes === null || bytes.byteLength < 100) return errorResponse("malformed", 400, request, env);

    const language = url.searchParams.get("language") ?? "";
    const app = url.searchParams.get("app") ?? "";
    const terms = Object.hasOwn(AI_SPEECH_TERMS, app) ? AI_SPEECH_TERMS[app] : undefined;
    let result: { text?: unknown; transcription_info?: { duration?: unknown; language?: unknown } };
    try {
        result = (await env.AI!.run(
            SPEECH_MODEL as Parameters<Ai["run"]>[0],
            {
                audio: toBase64(bytes),
                ...(/^[a-z]{2}$/.test(language) ? { language } : {}),
                ...(terms ? { initial_prompt: terms } : {}),
                vad_filter: true,
            } as never,
        )) as typeof result;
    } catch (error) {
        console.error("transcribe failed", error instanceof Error ? error.message : String(error));
        return errorResponse("ai_unavailable", 503, request, env);
    }

    // Whisper reports the length; without it, about 16 kB a second of Opus is a fair estimate.
    const reported = Number(result.transcription_info?.duration);
    const seconds = Math.max(
        1,
        Math.ceil(Number.isFinite(reported) && reported > 0 ? reported : bytes.byteLength / 16000),
    );
    await env.DB.batch([
        env.DB.prepare(
            `INSERT INTO ai_usage (user_id, day, audio_seconds) VALUES (?1, ?2, ?3)
             ON CONFLICT(user_id, day) DO UPDATE SET audio_seconds = audio_seconds + ?3`,
        ).bind(session.userId, day, seconds),
        env.DB.prepare(
            `INSERT INTO ai_usage_total (day, audio_seconds) VALUES (?1, ?2)
             ON CONFLICT(day) DO UPDATE SET audio_seconds = audio_seconds + ?2`,
        ).bind(day, seconds),
    ]);
    const text = typeof result.text === "string" ? result.text.trim() : "";
    const heard = result.transcription_info?.language;
    return json(
        {
            text,
            ...(typeof heard === "string" ? { language: heard } : {}),
            seconds,
            remainingSeconds: Math.max(limit.audioSeconds - used.audioSeconds - seconds, 0),
        },
        200,
        request,
        env,
    );
}

/** Answers every path under /v1/ai/. Called only with an authenticated session. */
export function routeAi(
    request: Request,
    env: Env,
    session: SessionUser,
    path: string,
    method: string,
    url: URL,
): Promise<Response> {
    if (path === "/v1/ai/status" && method === "GET") return handleStatus(request, env, session);
    if (path === "/v1/ai/chat" && method === "POST") return handleChat(request, env, session);
    if (path === "/v1/ai/transcribe" && method === "POST") return handleTranscribe(request, env, session, url);
    return Promise.resolve(errorResponse("not_found", 404, request, env));
}
