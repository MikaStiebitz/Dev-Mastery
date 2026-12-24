"use client";

import { Check, Flag, Timer } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { formatClock, remainingMs as timeLeft } from "~/lib/exam/rules";

const FIVE_MINUTES = 5 * 60_000;
const ONE_MINUTE = 60_000;

/** The wall clock, four times a second while mounted. */
function useNow(): number {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const id = window.setInterval(() => setNow(Date.now()), 250);
        return () => window.clearInterval(id);
    }, []);
    return now;
}

export interface ExamHudTask {
    id: string;
    title: string;
    solved: boolean;
}

interface ExamHudProps {
    tasks: ExamHudTask[];
    current: number;
    startedAt: number;
    limitMs: number;
    passMark: number;
    onSelect: (index: number) => void;
    onSubmit: () => void;
    /** Called once the clock reaches zero. */
    onTimeUp: () => void;
}

/**
 * The bar under the navigation for the whole exam: the tasks and which are solved, the time left,
 * and the way out. Sticky, so the clock stays in view on a phone, where the editor sits below the
 * task. It owns the ticking clock, so only this bar re-renders while time passes.
 */
export const ExamHud = memo(function ExamHud({
    tasks,
    current,
    startedAt,
    limitMs,
    passMark,
    onSelect,
    onSubmit,
    onTimeUp,
}: ExamHudProps) {
    const { t, language } = useI18n();
    const now = useNow();
    const remaining = timeLeft({ startedAt, limitMs }, now);
    const solved = tasks.filter(task => task.solved).length;
    const [confirming, setConfirming] = useState(false);
    const [announcement, setAnnouncement] = useState("");

    // Five minutes and one minute left are announced once each; a resumed attempt already past a
    // mark does not announce it again.
    const fiveDone = useRef(remaining <= FIVE_MINUTES);
    const oneDone = useRef(remaining <= ONE_MINUTE);
    useEffect(() => {
        if (!oneDone.current && remaining <= ONE_MINUTE) {
            oneDone.current = true;
            fiveDone.current = true;
            setAnnouncement(t("exam.clock.announceOne"));
        } else if (!fiveDone.current && remaining <= FIVE_MINUTES) {
            fiveDone.current = true;
            setAnnouncement(t("exam.clock.announceFive"));
        }
    }, [remaining, t]);

    const timeUp = remaining === 0;
    useEffect(() => {
        if (timeUp) onTimeUp();
    }, [onTimeUp, timeUp]);

    const urgency = remaining <= ONE_MINUTE ? "critical" : remaining <= FIVE_MINUTES ? "low" : "ok";
    const fraction = limitMs > 0 ? Math.min(1, Math.max(0, remaining / limitMs)) : 0;
    const clock = formatClock(remaining);

    return (
        <div
            data-exam-hud
            className="border-gm-line bg-gm-void sticky top-(--gm-header-h) z-[calc(var(--z-sticky)_-_1)] border-b-2">
            <p className="sr-only" aria-live="assertive">
                {announcement}
            </p>
            <div className="container mx-auto flex items-center gap-2 px-3 py-2.5 sm:gap-4 sm:px-4">
                <nav aria-label={t("exam.hud.tasks")} className="shrink-0">
                    <ol className="flex items-center gap-1.5 sm:gap-2">
                        {tasks.map((task, index) => {
                            const isCurrent = index === current;
                            return (
                                <li key={task.id}>
                                    <button
                                        type="button"
                                        onClick={() => onSelect(index)}
                                        aria-current={isCurrent ? "step" : undefined}
                                        aria-label={t("exam.hud.taskButton", {
                                            n: index + 1,
                                            title: task.title,
                                            state: task.solved ? t("exam.hud.solved") : t("exam.hud.open"),
                                        })}
                                        title={task.title}
                                        className={`focus-visible:outline-gm-cyan flex h-10 w-10 cursor-pointer items-center justify-center rounded-[6px] border-2 [font-family:var(--font-code)] text-base font-bold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 motion-reduce:transition-none sm:h-11 sm:w-11 ${
                                            task.solved
                                                ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                                : isCurrent
                                                  ? "border-gm-cyan-edge bg-gm-cyan text-gm-void"
                                                  : "border-gm-line bg-gm-night text-gm-ink-soft hover:text-gm-ink"
                                        } ${isCurrent ? "shadow-[0_3px_0_var(--color-gm-ink)]" : ""}`}>
                                        {task.solved ? (
                                            <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
                                        ) : (
                                            (index + 1).toLocaleString(language)
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                </nav>

                <p className="text-gm-ink-dim hidden min-w-0 truncate text-sm md:block">
                    {t("exam.hud.progress", { solved, total: tasks.length, passMark })}
                </p>

                <div className="ms-auto flex min-w-0 items-center gap-2 sm:gap-3">
                    <div
                        role="timer"
                        aria-label={`${t("exam.clock.label")}: ${clock}`}
                        className={`flex h-10 shrink-0 items-center gap-2 rounded-[6px] border-2 px-2.5 transition-colors duration-200 sm:h-11 sm:px-3 ${
                            urgency === "critical"
                                ? "border-gm-coral-edge bg-gm-coral text-gm-void"
                                : urgency === "low"
                                  ? "border-gm-coral-edge bg-gm-night text-gm-coral"
                                  : "border-gm-line bg-gm-night text-gm-ink"
                        }`}>
                        <Timer className="hidden h-4 w-4 shrink-0 min-[380px]:block" aria-hidden="true" />
                        <span className="[font-family:var(--font-code)] text-lg leading-none font-bold tabular-nums">
                            {clock}
                        </span>
                        {urgency === "critical" && (
                            <span className="hidden text-xs font-bold lg:inline">{t("exam.clock.lastMinute")}</span>
                        )}
                    </div>
                    {confirming ? null : (
                        <button
                            type="button"
                            onClick={() => setConfirming(true)}
                            className="btn-arcade btn-arcade-sm btn-arcade-night shrink-0 px-2.5 sm:px-4">
                            <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="sr-only sm:not-sr-only">{t("exam.submit")}</span>
                        </button>
                    )}
                </div>
            </div>

            {confirming && (
                <div role="alertdialog" aria-label={t("exam.submit")} className="border-gm-line bg-gm-night border-t-2">
                    <div className="container mx-auto flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                        <p className="text-gm-ink text-sm font-semibold">{t("exam.submitConfirm")}</p>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => setConfirming(false)}
                                className="btn-arcade btn-arcade-sm btn-arcade-night"
                                autoFocus>
                                {t("exam.submitNo")}
                            </button>
                            <button
                                type="button"
                                onClick={onSubmit}
                                className="btn-arcade btn-arcade-sm btn-arcade-lime">
                                <Flag className="h-4 w-4" aria-hidden="true" />
                                {t("exam.submitYes")}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* The clock as a fuse: it burns down from full width, so the time left is readable from
                the corner of an eye. */}
            <div aria-hidden="true" className="bg-gm-night absolute inset-x-0 -bottom-[2px] h-1 overflow-hidden">
                <div
                    className={`h-full origin-left transition-[transform,background-color] duration-300 ease-linear motion-reduce:transition-none rtl:origin-right ${
                        urgency === "ok" ? "bg-gm-cyan" : "bg-gm-coral"
                    }`}
                    style={{ transform: `scaleX(${fraction})` }}
                />
            </div>
        </div>
    );
});
