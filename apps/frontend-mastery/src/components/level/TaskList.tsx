"use client";

import { Check, Circle, X } from "lucide-react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import type { Task } from "~/content/types";
import { describeFailure } from "~/lib/failure";
import type { TaskResult } from "~/lib/grade";

/** The tasks of a level with their state after the last check: open, done, or what is still missing. */
export function TaskList({
    tasks,
    results,
}: {
    tasks: readonly Task[];
    results: Readonly<Record<string, TaskResult>>;
}) {
    const { t, pick, language, num } = useI18n();
    return (
        <ol className="grid gap-2" aria-label={t("level.tasks")}>
            {tasks.map((task, index) => {
                const result = results[task.id];
                const state = result ? (result.passed ? "done" : "open") : "idle";
                return (
                    <li
                        key={task.id}
                        data-task={state}
                        className={`flex scroll-mt-24 items-start gap-3 rounded-[0.8rem] border-2 p-3 ${
                            state === "done"
                                ? "border-gm-lime-edge bg-gm-night"
                                : state === "open"
                                  ? "border-gm-coral-edge bg-gm-night"
                                  : "border-gm-line bg-gm-night"
                        }`}>
                        <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                                state === "done"
                                    ? "bg-gm-lime text-gm-void"
                                    : state === "open"
                                      ? "bg-gm-coral text-gm-void"
                                      : "text-gm-ink-dim"
                            }`}>
                            {state === "done" ? (
                                <Check className="h-4 w-4" aria-hidden="true" />
                            ) : state === "open" ? (
                                <X className="h-4 w-4" aria-hidden="true" />
                            ) : (
                                <Circle className="h-4 w-4" aria-hidden="true" />
                            )}
                            <span className="sr-only">{t(`task.${state}`)}</span>
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="text-gm-ink text-sm leading-relaxed">
                                <span className="text-gm-ink-dim me-1.5 font-bold">{num(index + 1)}.</span>
                                <RichText text={pick(task.prompt)} />
                            </p>
                            {state === "open" && result?.failure && (
                                <p role="status" className="text-gm-coral mt-1.5 text-sm leading-relaxed">
                                    <RichText text={describeFailure(result.failure, language)} />
                                </p>
                            )}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
