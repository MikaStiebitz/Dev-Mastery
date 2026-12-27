"use client";

import { Check, X } from "lucide-react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import type { Task } from "~/content/types";
import { describeFailure } from "~/lib/failure";
import type { TaskResult } from "~/lib/grade";

/**
 * What the last check found, right under the Check button. On a phone the task list sits above the
 * editor and the preview, out of sight when Check is pressed, so without this nothing seems to happen.
 * Wide screens have the task list next to the editor and do not show it. The task list is the one that
 * speaks to screen readers; this is the same text again, so it stays quiet.
 */
export function CheckSummary({
    tasks,
    results,
    showDone = false,
    countKey = "level.checked",
}: {
    tasks: readonly Task[];
    results: Readonly<Record<string, TaskResult>>;
    /** Also say so when every task passed (an exam item has no "solved" panel of its own). */
    showDone?: boolean;
    /** The sentence with the count: an exam calls these the parts of an item. */
    countKey?: "level.checked" | "exam.score";
}) {
    const { t, language, num } = useI18n();
    const checked = tasks.filter(task => results[task.id]);
    if (checked.length === 0) return null;
    const done = checked.filter(task => results[task.id]?.passed).length;
    const allDone = done === tasks.length;
    if (allDone && !showDone) return null;
    return (
        <div
            data-check-summary
            className={`bg-gm-night grid scroll-mb-4 gap-2 rounded-[0.8rem] border-2 p-3 lg:hidden ${
                allDone ? "border-gm-lime-edge" : "border-gm-coral-edge"
            }`}>
            <p className="text-gm-ink flex items-center gap-2 text-sm font-bold">
                <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                        allDone ? "bg-gm-lime text-gm-void" : "bg-gm-coral text-gm-void"
                    }`}>
                    {allDone ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                </span>
                {t(countKey, { done, total: tasks.length })}
            </p>
            {!allDone && (
                <ul className="grid gap-1.5">
                    {tasks.map((task, index) => {
                        const result = results[task.id];
                        if (!result || result.passed || !result.failure) return null;
                        return (
                            <li key={task.id} className="text-gm-coral flex gap-1.5 text-sm leading-relaxed">
                                <span className="text-gm-ink-dim font-bold">{num(index + 1)}.</span>
                                <span className="min-w-0">
                                    <RichText text={describeFailure(result.failure, language)} />
                                </span>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
