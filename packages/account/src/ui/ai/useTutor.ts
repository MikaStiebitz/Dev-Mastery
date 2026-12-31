"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AI_MODE_COST, aiCost, createAiClient, type AiAnswer, type AiMode, type AiRequestBody } from "../../ai";
import type { AiTranslate } from "../../aiStrings";
import type { ApiResult } from "../../client";
import { useOptionalAccountServices } from "../../services";

/** The line to the Worker that every part of the panel shares, and what is left of the day's questions. */
export interface Tutor {
    app: string;
    /** The app's language. */
    language: string;
    t: AiTranslate;
    /** A free account on its trial: a count of free answers, and none of the Pro exercises. */
    trial: boolean;
    remaining: number | null;
    limit: number | null;
    /** Is there enough left for an answer of this kind? */
    affordable(mode: AiMode, cost?: number): boolean;
    /** In the app's language, unless the body names another. */
    ask(
        body: Omit<AiRequestBody, "app" | "language"> & { language?: string },
        onDelta: (text: string) => void,
        signal?: AbortSignal,
    ): Promise<ApiResult<AiAnswer>>;
    transcribe(audio: Blob, language: string | null, signal?: AbortSignal): Promise<ApiResult<{ text: string }>>;
    /** What went wrong, in the learner's language. */
    errorText(code: string): string;
}

export function useTutor(app: string, language: string, t: AiTranslate, trial: boolean): Tutor {
    const services = useOptionalAccountServices()!;
    const client = useMemo(() => createAiClient({ baseUrl: services.billing.baseUrl }), [services.billing.baseUrl]);
    const [remaining, setRemaining] = useState<number | null>(null);
    const [limit, setLimit] = useState<number | null>(null);
    const [monthLimit, setMonthLimit] = useState<number | null>(null);
    // The services object is new on every render of its provider; the calls below always use the newest.
    const latest = useRef(services);
    latest.current = services;

    useEffect(() => {
        let live = true;
        void latest.current
            .authed(token => client.status(token))
            .then(result => {
                if (!live || !result.ok) return;
                const free = result.pro ? undefined : result.trial;
                setRemaining(free ? free.remaining : result.remaining.messages);
                setLimit(free ? free.limit : result.limits.messages);
                setMonthLimit(result.limits.month ?? null);
            });
        return () => {
            live = false;
        };
    }, [client]);

    const ask = useCallback<Tutor["ask"]>(
        async (body, onDelta, signal) => {
            let streamed = false;
            const cost = aiCost(body.mode, body.messages.at(-1)?.content);
            const result = await latest.current.authed(token =>
                client.ask(
                    token,
                    { app, language, ...body },
                    delta => {
                        streamed = true;
                        onDelta(delta);
                    },
                    signal,
                ),
            );
            if (result.ok) setRemaining(result.remaining);
            else if (result.code === "pro_required") setRemaining(0);
            else if (result.code === "ai_quota_exhausted" || result.code === "ai_month_exhausted") {
                // A round can be refused while single questions are still left.
                if (cost === 1) setRemaining(0);
            }
            // The answer came but its closing event did not: the question still counted on the server.
            else if (streamed) setRemaining(current => (current === null ? null : Math.max(current - cost, 0)));
            return result;
        },
        [app, client, language],
    );

    const transcribe = useCallback<Tutor["transcribe"]>(
        (audio, spoken, signal) => latest.current.authed(token => client.transcribe(token, audio, spoken, app, signal)),
        [app, client],
    );

    const errorText = useCallback(
        (code: string): string => {
            switch (code) {
                case "ai_quota_exhausted":
                    return t("errorQuota", { limit: limit ?? 30 });
                case "ai_month_exhausted":
                    return t("errorMonth", { limit: monthLimit ?? 300 });
                case "ai_busy":
                case "ai_unavailable":
                    return t("errorBusy");
                case "pro_required":
                    return t("errorPro");
                case "rate_limited":
                    return t("errorRate");
                case "network_error":
                    return t("errorNetwork");
                default:
                    return t("errorGeneric");
            }
        },
        [limit, monthLimit, t],
    );

    return useMemo(
        () => ({
            app,
            language,
            t,
            trial,
            remaining,
            limit,
            affordable: (mode, cost = AI_MODE_COST[mode]) => remaining === null || remaining >= (trial ? 1 : cost),
            ask,
            transcribe,
            errorText,
        }),
        [app, ask, errorText, language, limit, remaining, t, transcribe, trial],
    );
}
