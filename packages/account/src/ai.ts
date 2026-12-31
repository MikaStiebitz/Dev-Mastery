import { normalizeBaseUrl, type ApiResult } from "./client";
import { hasSnippet } from "./code/snippet";

/**
 * The client of the Pro AI tutor (`worker/src/aiRoutes.ts`). Like the rest of the package nothing
 * throws: every call returns a result object. An answer arrives in pieces (`onDelta`) as the model
 * writes it, so the first words show within a second instead of after the whole answer.
 */

/** The last three are Pro only; a review counts as two questions and a round as three (`AI_MODE_COST`). */
export type AiMode = "chat" | "hint" | "explain" | "plan" | "quiz" | "session" | "review" | "round";

/** What an answer takes off the daily allowance, like `MODE_COST` in the Worker (a test compares them). */
export const AI_MODE_COST: Readonly<Record<AiMode, number>> = {
    chat: 1,
    hint: 1,
    explain: 1,
    plan: 1,
    quiz: 1,
    session: 1,
    review: 2,
    round: 3,
};

/**
 * A conversation with a goal: a job interview, or the learner explaining a topic while the tutor checks.
 * `turn` is how many answers the learner has given; the last turn ends it with feedback.
 */
export type AiSessionKind = "interview" | "teach";

export const INTERVIEW_FOCUSES = ["mixed", "technical", "design", "behavioral", "scenario", "leadership"] as const;
export const INTERVIEW_LEVELS = ["entry", "mid", "senior"] as const;
export const INTERVIEW_ROLE_LIMIT = 80;

export interface InterviewSetup {
    role: string;
    focus: (typeof INTERVIEW_FOCUSES)[number];
    level: (typeof INTERVIEW_LEVELS)[number];
    language: string;
}

/** Learner answers per session, like `SESSION_TURNS` in the Worker. */
export const AI_SESSION_TURNS: Readonly<Record<AiSessionKind, number>> = { interview: 5, teach: 3 };

/** Different rounds a level has before they repeat, like `ROUND_VARIANTS` in the Worker. */
export const AI_ROUND_VARIANTS = 4;

export interface AiChatMessage {
    role: "user" | "assistant";
    content: string;
}

/** What the page shows, for the tutor to look at. See `aiContext.ts` for how it is read. */
export interface AiPageContext {
    title: string;
    url: string;
    text: string;
    attempt: string;
    level: boolean;
    /** Where in the app this is, as the app describes it (course, level number, title). */
    location?: string;
    /** The app's latest feedback on the page (an error, a failed check). */
    feedback?: string;
    /** Hints already asked for in this level. */
    hints?: number;
}

/** A question with a piece of code counts as two: there is more to read, and it is not for coding all day. */
export const AI_SNIPPET_COST = 2;

/** What an answer to this counts as. The Worker decides; this is for showing it (`costOf` in worker/src/ai.ts). */
export function aiCost(mode: AiMode, question = ""): number {
    return mode === "chat" && hasSnippet(question) ? AI_SNIPPET_COST : AI_MODE_COST[mode];
}

export interface AiRequestBody {
    app: string;
    mode: AiMode;
    language: string;
    page: AiPageContext | null;
    messages: AiChatMessage[];
    /** The learner's progress in this app, as `aiLearner.ts` summarises it. Left out for explanations. */
    progress?: string;
    /** The answer will be read aloud: short, no Markdown. */
    spoken?: boolean;
    /** For `session`. */
    session?: { kind: AiSessionKind; turn: number; interview?: Omit<InterviewSetup, "language"> };
    /** For `review`: the learner's own code or error message. */
    code?: string;
    /** For `round` on a level: which of its rounds, 0 to `AI_ROUND_VARIANTS - 1`. */
    variant?: number;
}

export interface AiStatus {
    enabled: boolean;
    pro: boolean;
    /** `month` only where the account has a monthly allowance besides the daily one. */
    limits: { messages: number; month?: number; audioSeconds: number };
    /** `messages` is what can be asked now: what is left of the day, or of the month if that is less. */
    remaining: { messages: number; month?: number; audioSeconds: number };
    /** Only for an account without Pro: its free answers, once. A limit of 0 means no trial. */
    trial?: { limit: number; remaining: number };
}

export interface AiAnswer {
    text: string;
    /** Answers left today, as the Worker counted them. */
    remaining: number;
    cached: boolean;
    /** It was stopped because it became a program (`MAX_CODE_LINES` in the Worker). */
    cut?: boolean;
}

export interface AiClient {
    readonly enabled: boolean;
    status(token: string): Promise<ApiResult<AiStatus>>;
    ask(
        token: string,
        body: AiRequestBody,
        onDelta: (text: string) => void,
        signal?: AbortSignal,
    ): Promise<ApiResult<AiAnswer>>;
    /** `language` null lets the Worker find out. `app` helps it with the subject's words. */
    transcribe(
        token: string,
        audio: Blob,
        language: string | null,
        app: string,
        signal?: AbortSignal,
    ): Promise<ApiResult<{ text: string }>>;
}

const failure = (code: string, status: number, retryable = true) => ({ ok: false, code, status, retryable }) as const;

async function errorOf(response: Response): Promise<{ ok: false; code: string; status: number; retryable: boolean }> {
    const parsed = (await response.json().catch(() => ({}))) as { error?: unknown };
    const code = typeof parsed.error === "string" ? parsed.error : "http_error";
    return failure(code, response.status, response.status >= 500 || response.status === 429);
}

/**
 * Read the Worker's stream: `data: {"d": "…"}` pieces, then `{"done": true, "remaining": n}` or
 * `{"error": "…"}`. Exported for tests.
 */
export async function readAnswerStream(
    body: ReadableStream<Uint8Array>,
    onDelta: (text: string) => void,
): Promise<ApiResult<AiAnswer>> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let text = "";
    const handle = (chunk: string): ApiResult<AiAnswer> | null => {
        const line = chunk.trim();
        if (!line.startsWith("data:")) return null;
        let event: {
            d?: unknown;
            done?: unknown;
            remaining?: unknown;
            cached?: unknown;
            error?: unknown;
            cut?: unknown;
        };
        try {
            event = JSON.parse(line.slice(5).trim()) as typeof event;
        } catch {
            return null;
        }
        if (typeof event.d === "string") {
            text += event.d;
            onDelta(event.d);
            return null;
        }
        if (typeof event.error === "string") return failure(event.error, 503);
        if (event.done === true) {
            return {
                ok: true,
                text,
                remaining: typeof event.remaining === "number" ? event.remaining : 0,
                cached: event.cached === true,
                ...(event.cut === true ? { cut: true } : {}),
            };
        }
        return null;
    };
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const parts = buffer.split("\n\n");
            buffer = parts.pop() ?? "";
            for (const part of parts) {
                const result = handle(part);
                if (result) return result;
            }
        }
        const last = handle(buffer);
        if (last) return last;
    } catch {
        return failure(text ? "interrupted" : "network_error", 0);
    }
    return failure("interrupted", 0);
}

export function createAiClient(options: { baseUrl: string | undefined; fetch?: typeof fetch }): AiClient {
    const baseUrl = normalizeBaseUrl(options.baseUrl);
    const enabled = baseUrl.length > 0;
    const doFetch = (input: string, init: RequestInit) => (options.fetch ?? globalThis.fetch)(input, init);

    return {
        enabled,
        async status(token) {
            if (!enabled) return failure("accounts_disabled", 0, false);
            try {
                const response = await doFetch(`${baseUrl}/v1/ai/status`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!response.ok) return errorOf(response);
                const payload = (await response.json()) as AiStatus;
                return { ok: true, ...payload };
            } catch {
                return failure("network_error", 0);
            }
        },
        async ask(token, body, onDelta, signal) {
            if (!enabled) return failure("accounts_disabled", 0, false);
            try {
                const response = await doFetch(`${baseUrl}/v1/ai/chat`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                    body: JSON.stringify(body),
                    signal,
                });
                if (!response.ok) return errorOf(response);
                if (!response.body) return failure("bad_response", response.status);
                return readAnswerStream(response.body, onDelta);
            } catch (error) {
                if (signal?.aborted) return failure("aborted", 0, false);
                return failure("network_error", 0);
            }
        },
        async transcribe(token, audio, language, app, signal) {
            if (!enabled) return failure("accounts_disabled", 0, false);
            const query = new URLSearchParams({ app });
            if (language) query.set("language", language.split("-")[0]!);
            try {
                const response = await doFetch(`${baseUrl}/v1/ai/transcribe?${query}`, {
                    method: "POST",
                    headers: {
                        "Content-Type": audio.type || "application/octet-stream",
                        Authorization: `Bearer ${token}`,
                    },
                    body: audio,
                    signal,
                });
                if (!response.ok) return errorOf(response);
                const payload = (await response.json()) as { text?: unknown };
                return { ok: true, text: typeof payload.text === "string" ? payload.text : "" };
            } catch {
                if (signal?.aborted) return failure("aborted", 0, false);
                return failure("network_error", 0);
            }
        },
    };
}
