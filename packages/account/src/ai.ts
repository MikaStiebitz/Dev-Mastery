import { normalizeBaseUrl, type ApiResult } from "./client";

/**
 * The client of the Pro AI tutor (`worker/src/aiRoutes.ts`). Like the rest of the package nothing
 * throws: every call returns a result object. An answer arrives in pieces (`onDelta`) as the model
 * writes it, so the first words show within a second instead of after the whole answer.
 */

export type AiMode = "chat" | "hint" | "explain" | "plan" | "quiz";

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

export interface AiRequestBody {
    app: string;
    mode: AiMode;
    language: string;
    page: AiPageContext | null;
    messages: AiChatMessage[];
    /** The learner's progress in this app, as `aiLearner.ts` summarises it. Left out for explanations. */
    progress?: string;
}

export interface AiStatus {
    enabled: boolean;
    pro: boolean;
    limits: { messages: number; audioSeconds: number };
    remaining: { messages: number; audioSeconds: number };
    /** Only for an account without Pro: its free answers, once. A limit of 0 means no trial. */
    trial?: { limit: number; remaining: number };
}

export interface AiAnswer {
    text: string;
    /** Answers left today, as the Worker counted them. */
    remaining: number;
    cached: boolean;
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
    transcribe(token: string, audio: Blob, language: string): Promise<ApiResult<{ text: string }>>;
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
        let event: { d?: unknown; done?: unknown; remaining?: unknown; cached?: unknown; error?: unknown };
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
        async transcribe(token, audio, language) {
            if (!enabled) return failure("accounts_disabled", 0, false);
            try {
                const response = await doFetch(
                    `${baseUrl}/v1/ai/transcribe?language=${encodeURIComponent(language.split("-")[0] ?? "")}`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": audio.type || "application/octet-stream",
                            Authorization: `Bearer ${token}`,
                        },
                        body: audio,
                    },
                );
                if (!response.ok) return errorOf(response);
                const payload = (await response.json()) as { text?: unknown };
                return { ok: true, text: typeof payload.text === "string" ? payload.text : "" };
            } catch {
                return failure("network_error", 0);
            }
        },
    };
}
