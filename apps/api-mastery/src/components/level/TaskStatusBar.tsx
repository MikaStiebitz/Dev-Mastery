"use client";

import { ArrowRight, PartyPopper, RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { RichText } from "~/components/RichText";
import { StarRow } from "~/components/StarRow";
import { useI18n } from "~/contexts/LanguageContext";
import type { Grade } from "~/lib/grade";

/**
 * The state of a task, pinned to the bottom of the screen while the learner works in the editor:
 * how many steps hold, a way out when a run can no longer be won, and the way on once it is solved.
 * The checklist itself sits above the editor, out of sight after the first request.
 */
export function TaskStatusBar({
    result,
    labels,
    stars,
    next,
    onReset,
}: {
    result: Grade;
    /** The checklist's lines, in order. */
    labels: readonly string[];
    /** The stars this run is worth; left out where there are none (the exam). */
    stars?: number;
    /** Where to go once the task is solved. */
    next?: { href: string; label: string } | null;
    onReset: () => void;
}) {
    const { t } = useI18n();
    const done = result.done.filter(Boolean).length;
    const lost = result.lost[0];

    // Before the first step holds there is nothing to report, and the bar would only cover the editor's
    // Send button on a small screen.
    if (!result.complete && lost === undefined && !(result.solved && result.onlyHere) && done === 0) return null;

    return (
        <div className="pointer-events-none sticky bottom-3 z-10 flex justify-center">
            <div
                className={`bg-gm-deep pointer-events-auto flex max-w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border-2 px-4 py-2 shadow-[0_6px_0_0_var(--color-gm-void)] ${
                    result.complete
                        ? "border-gm-lime-edge"
                        : lost !== undefined
                          ? "border-gm-gold-edge"
                          : "border-gm-line"
                }`}>
                {result.complete ? (
                    <>
                        <span className="text-gm-lime inline-flex items-center gap-2 font-bold">
                            <PartyPopper className="h-5 w-5 shrink-0" aria-hidden="true" />
                            {t("task.solved")}
                        </span>
                        {stars !== undefined && <StarRow stars={stars} label={t("stars.label", { count: stars })} />}
                        {next && (
                            <Link href={next.href} className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                {next.label}
                                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                            </Link>
                        )}
                    </>
                ) : (
                    <>
                        <p role="status" className="text-gm-ink flex min-w-0 items-start gap-2 text-sm font-semibold">
                            {lost !== undefined && (
                                <TriangleAlert className="text-gm-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            )}
                            <span>
                                {lost !== undefined ? (
                                    <RichText text={t("task.lost", { step: labels[lost] ?? "" })} />
                                ) : result.solved && result.onlyHere ? (
                                    t("task.onlyHereShort")
                                ) : (
                                    t("task.progress", { done, count: result.done.length })
                                )}
                            </span>
                        </p>
                        {lost !== undefined && (
                            <button
                                type="button"
                                onClick={onReset}
                                className="btn-arcade btn-arcade-night btn-arcade-sm">
                                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                {t("task.restart")}
                            </button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
