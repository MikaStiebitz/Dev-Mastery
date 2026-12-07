"use client";

import type { PythonError, RunOutcome } from "@mastery/python-engine";
import { AlertTriangle, Hourglass } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";

export function errorText(error: PythonError, line: string): string {
    return `${error.type}: ${error.message}${error.line ? ` (${line})` : ""}`;
}

/**
 * What a run printed: the output as the program wrote it, the value of the tried expression, and the
 * error when it stopped, with the line it points to.
 */
export function Console({
    outcome,
    running,
    loading,
    id,
}: {
    outcome: RunOutcome | null;
    running: boolean;
    loading: boolean;
    id?: string;
}) {
    const { t } = useI18n();

    return (
        <div
            id={id}
            role="log"
            aria-live="polite"
            aria-label={t("console.label")}
            className="bg-gm-void border-gm-line text-gm-ink min-h-28 overflow-auto rounded-[0.6rem] border-2 p-3">
            {running ? (
                <p className="text-gm-ink-dim flex items-center gap-2 text-sm">
                    <Hourglass className="h-4 w-4 shrink-0 motion-safe:animate-pulse" aria-hidden="true" />
                    {loading ? t("console.loading") : t("console.running")}
                </p>
            ) : outcome === null ? (
                <p className="text-gm-ink-dim text-sm">{t("console.empty")}</p>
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
                            <span>
                                {errorText(
                                    outcome.error,
                                    outcome.error.line ? t("console.line", { line: outcome.error.line }) : "",
                                )}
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
