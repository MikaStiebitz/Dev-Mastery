"use client";

import type { PythonError, RunOutcome } from "@mastery/python-engine";
import { AlertTriangle, Hourglass, RotateCw, WifiOff } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { retryPython, type PythonState } from "~/lib/engine";

/** `NameError: name 'x' is not defined (line 3)`; an error without a message is just its type. */
export function errorText(error: PythonError, line: string): string {
    return `${error.type}${error.message ? `: ${error.message}` : ""}${error.line ? ` (${line})` : ""}`;
}

/**
 * An error as the learner should read it: type, message and line, then the calls that led there when
 * it happened inside a function (what Python's traceback lists), and a plain sentence for the one
 * error that is about this page rather than about Python: `input()` with nothing left to read.
 */
export function ErrorReport({ error, eofHint }: { error: PythonError; eofHint: string }) {
    const { t } = useI18n();
    const line = (value: number) => t("console.line", { line: value });
    return (
        <>
            <span className="block">{errorText(error, error.line ? line(error.line) : "")}</span>
            {error.trace && (
                <span className="text-gm-ink-dim mt-1 block">
                    {t("console.trace")}
                    {error.trace.map((frame, index) => (
                        <span key={index} className="block ps-3">
                            {frame.line === null
                                ? t("console.traceSkipped", { count: frame.count ?? 0 })
                                : `${line(frame.line)}${frame.name ? `, ${t("console.traceIn", { name: frame.name })}` : ""}${
                                      frame.count && frame.count > 1 ? ` (×${frame.count})` : ""
                                  }`}
                        </span>
                    ))}
                </span>
            )}
            {error.type === "EOFError" && (
                <span className="text-gm-ink-soft mt-1 block [font-family:var(--font-sans)]">{eofHint}</span>
            )}
        </>
    );
}

/** Python did not load: say so and offer the retry, instead of a spinner that never ends. */
export function PythonUnavailable() {
    const { t } = useI18n();
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="text-gm-coral flex min-w-0 flex-1 basis-56 items-start gap-2 text-sm">
                <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {t("console.unavailable")}
            </p>
            <button
                type="button"
                onClick={retryPython}
                className="border-gm-line text-gm-ink hover:border-gm-cyan focus-visible:outline-gm-cyan inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border-2 px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                <RotateCw className="h-4 w-4" aria-hidden="true" />
                {t("console.retry")}
            </button>
        </div>
    );
}

/**
 * What a run printed: the output as a terminal would show it, the value of the tried expression, and
 * the error when it stopped, with the line it points to. Before the first run it says where Python
 * stands: loading (a download the first time), ready, or failed to load with a retry.
 */
export function Console({
    outcome,
    running,
    python,
    id,
}: {
    outcome: RunOutcome | null;
    running: boolean;
    python: PythonState;
    id?: string;
}) {
    const { t } = useI18n();
    const loadingText = python.restarting ? t("console.restarting") : t("console.loading");
    const waiting = (text: string) => (
        <p className="text-gm-ink-dim flex items-center gap-2 text-sm">
            <Hourglass className="h-4 w-4 shrink-0 motion-safe:animate-pulse" aria-hidden="true" />
            {text}
        </p>
    );

    return (
        <div
            id={id}
            role="log"
            aria-live="polite"
            aria-label={t("console.label")}
            tabIndex={0}
            className="bg-gm-void border-gm-line text-gm-ink focus-visible:outline-gm-cyan max-h-96 min-h-28 overflow-auto rounded-[0.6rem] border-2 p-3 focus-visible:outline-2">
            {running ? (
                waiting(python.loading ? loadingText : t("console.running"))
            ) : outcome === null || outcome.unavailable ? (
                python.failed || outcome?.unavailable ? (
                    <PythonUnavailable />
                ) : python.loading ? (
                    waiting(loadingText)
                ) : (
                    <p className="text-gm-ink-dim text-sm">{t("console.empty")}</p>
                )
            ) : (
                <>
                    {outcome.stdout !== "" && <pre className="py-console text-gm-ink">{outcome.stdout}</pre>}
                    {outcome.result !== undefined && (
                        <p className="py-console text-gm-lime mt-1">
                            <span className="text-gm-ink-dim">{t("console.result")} </span>
                            {outcome.result}
                        </p>
                    )}
                    {outcome.error && (
                        <p className="py-console text-gm-coral mt-1 flex items-start gap-2">
                            <AlertTriangle className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="min-w-0">
                                <ErrorReport error={outcome.error} eofHint={t("console.eofHint")} />
                            </span>
                        </p>
                    )}
                    {outcome.timedOut && <p className="py-console text-gm-coral mt-1">{t("console.timedOut")}</p>}
                    {outcome.truncated && <p className="py-console text-gm-coral mt-1">{t("console.truncated")}</p>}
                    {outcome.ok && outcome.stdout === "" && outcome.result === undefined && (
                        <p className="text-gm-ink-dim text-sm">{t("console.noOutput")}</p>
                    )}
                </>
            )}
        </div>
    );
}
