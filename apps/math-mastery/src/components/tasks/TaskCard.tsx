"use client";

import { ArrowLeft, ArrowRight, Check, Eye, Lightbulb, X } from "lucide-react";
import { useState } from "react";

import { FigureView } from "~/components/math/FigureView";
import { RichText } from "~/components/RichText";
import { useI18n, type Translate } from "~/contexts/LanguageContext";
import type { Localized, Task } from "~/content/types";
import { emptyAnswer, gradeTask, isAnswered, localAnswer, solutionOf, type Answer, type Grade } from "~/lib/check";

import { TaskWidget } from "./TaskWidget";

export interface TaskCardProps {
    task: Task;
    /** 1-based position and count, for the heading. */
    number: number;
    count: number;
    /** Called when the learner moves on from a solved task, with the wrong checks it took. */
    onDone: (result: { mistakes: number; hinted: boolean; revealed: boolean }) => void;
    last?: boolean;
    /** What the level teaches in a few lines: the hint for a task that brings none of its own. */
    notes?: readonly Localized[];
    /** Called the moment the task is solved (or its solution was shown), so it can be looked at again later. */
    onSolved?: (result: { answer: Answer; revealed: boolean }) => void;
    /** Shows an earlier, already solved task read-only; "Next" then calls `onForward`. */
    review?: { answer: Answer; revealed: boolean };
    onForward?: () => void;
    /** Goes to the task before this one. Left out on the first task. */
    onBack?: () => void;
}

const KIND_KEY = {
    choice: "task.kind.choice",
    number: "task.kind.number",
    expr: "task.kind.expr",
    set: "task.kind.set",
    points: "task.kind.points",
    graph: "task.kind.graph",
} as const;

/** The translated sentence for why an answer was not read as hoped. */
export function reasonText(t: Translate, grade: Grade): string | null {
    if (!grade.reason) return null;
    return t(`reason.${grade.reason}`, { detail: grade.detail ?? "" });
}

/** After this many wrong checks, the solution can be shown (the level then gets one star at most). */
export const REVEAL_AFTER = 2;

/** After this many checks that could not be read at all, the solution can be shown too. */
export const REVEAL_AFTER_UNREADABLE = 3;

/**
 * Reasons that are about how the answer was typed, not about the maths: the learner is told what to
 * change, and the check does not count as a mistake.
 */
const FORMAT_REASONS: ReadonlySet<string> = new Set([
    "parse",
    "parse-at",
    "not-literal",
    "not-integer",
    "not-fraction",
    "not-decimal",
    "not-exact",
    "unit",
    "unknown-var",
]);

/**
 * One task: the question, its figure, the input, "Check", feedback that says why an answer was not
 * read as right, and the worked solution once it is solved. A wrong check counts as a mistake
 * (stars); the same wrong answer checked twice counts once.
 */
export function TaskCard({
    task,
    number,
    count,
    onDone,
    last,
    notes,
    onSolved,
    review,
    onForward,
    onBack,
}: TaskCardProps) {
    const { t, pick, language } = useI18n();
    const [answer, setAnswer] = useState<Answer>(() => review?.answer ?? emptyAnswer(task));
    const [grade, setGrade] = useState<Grade | null>(() => (review ? { correct: true } : null));
    const [solved, setSolved] = useState(review !== undefined);
    const [revealed, setRevealed] = useState(review?.revealed ?? false);
    const [mistakes, setMistakes] = useState(0);
    const [hint, setHint] = useState(false);
    const [checked, setChecked] = useState<string | null>(null);
    const [unread, setUnread] = useState(0);

    // A reviewed copy of a task sits next to the live one (hidden), so its heading needs its own id.
    const headingId = review ? `task-${task.id}-review` : `task-${task.id}`;
    const key = JSON.stringify(answer);
    const ready = isAnswered(task, answer);

    const change = (next: Answer) => {
        setAnswer(next);
        setGrade(null);
    };

    const check = () => {
        if (solved || !isAnswered(task, answer)) return;
        const result = gradeTask(task, answer);
        setGrade(result);
        if (result.correct) {
            setSolved(true);
            onSolved?.({ answer, revealed: false });
        } else if (checked !== key) {
            if (result.reason && FORMAT_REASONS.has(result.reason)) setUnread(value => value + 1);
            else setMistakes(value => value + 1);
        }
        setChecked(key);
    };

    const reveal = () => {
        const solution = localAnswer(solutionOf(task), language);
        setAnswer(solution);
        setGrade({ correct: true });
        setRevealed(true);
        setSolved(true);
        onSolved?.({ answer: solution, revealed: true });
    };

    const reason = grade && !grade.correct ? reasonText(t, grade) : null;

    return (
        <section aria-labelledby={headingId} className="gm-panel rounded-[1rem] p-4 sm:p-6">
            <p className="text-gm-ink-dim mb-1 flex flex-wrap items-center gap-2 text-xs font-bold tracking-wide uppercase">
                <span>{t("task.number", { n: number, total: count })}</span>
                <span aria-hidden="true">·</span>
                <span className="text-gm-cyan">{t(KIND_KEY[task.kind])}</span>
                {review && (
                    <>
                        <span aria-hidden="true">·</span>
                        <span className="text-gm-lime">{t("task.reviewing")}</span>
                    </>
                )}
            </p>
            <h2 id={headingId} tabIndex={-1} className="text-gm-ink mb-4 text-lg leading-relaxed font-semibold">
                <RichText text={pick(task.prompt)} />
            </h2>

            {task.figure && (
                <div className="mb-4">
                    <FigureView figure={task.figure} />
                </div>
            )}

            <TaskWidget task={task} answer={answer} onChange={change} locked={solved} grade={grade} onSubmit={check} />

            <div aria-live="polite" className="mt-4 flex flex-col gap-3">
                {grade && !grade.correct && !solved && (
                    <div className="border-gm-coral-edge bg-gm-coral/10 flex flex-col gap-2 rounded-[0.85rem] border-2 p-4">
                        <p className="text-gm-coral flex items-center gap-2 font-bold">
                            <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                            {grade.reason === "parse" || grade.reason === "parse-at"
                                ? t("task.unreadable")
                                : grade.reason && FORMAT_REASONS.has(grade.reason)
                                  ? t("task.format")
                                  : t("task.wrong")}
                        </p>
                        {reason && <p className="text-gm-ink-soft text-sm">{reason}</p>}
                        {grade.why && (
                            <p className="text-gm-ink-soft text-sm">
                                <RichText text={pick(grade.why)} />
                            </p>
                        )}
                    </div>
                )}

                {solved && (
                    <div className="border-gm-lime-edge bg-gm-lime/10 flex flex-col gap-2 rounded-[0.85rem] border-2 p-4">
                        <p
                            className={`${revealed ? "text-gm-gold" : "text-gm-lime"} flex items-center gap-2 font-bold`}>
                            {revealed ? (
                                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                            ) : (
                                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                            )}
                            {revealed ? t("task.revealed") : t("task.right")}
                        </p>
                        <div className="text-gm-ink-soft text-sm leading-relaxed">
                            <RichText text={pick(task.explain)} />
                        </div>
                    </div>
                )}

                {hint && task.hint && !solved && (
                    <p className="border-gm-gold-edge bg-gm-gold/10 text-gm-ink-soft rounded-[0.85rem] border-2 p-3 text-sm">
                        <RichText text={pick(task.hint)} />
                    </p>
                )}
                {hint && !task.hint && notes && !solved && (
                    <div className="border-gm-gold-edge bg-gm-gold/10 text-gm-ink-soft rounded-[0.85rem] border-2 p-3 text-sm">
                        <p className="text-gm-ink font-semibold">{t("task.hint.notes")}</p>
                        <ul className="mt-1.5 flex list-disc flex-col gap-1 ps-5">
                            {notes.map((line, index) => (
                                <li key={index}>
                                    <RichText text={pick(line)} />
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
                {solved ? (
                    <button
                        type="button"
                        className="btn-arcade btn-arcade-lime"
                        onClick={() =>
                            review
                                ? onForward?.()
                                : onDone({
                                      mistakes: revealed ? Math.max(mistakes, 3) : mistakes,
                                      hinted: hint,
                                      revealed,
                                  })
                        }>
                        {last && !review ? t("task.finish") : t("task.next")}
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </button>
                ) : (
                    <button type="button" className="btn-arcade btn-arcade-lime" disabled={!ready} onClick={check}>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        {t("task.check")}
                    </button>
                )}
                {!solved && (task.hint || notes) && !hint && (
                    <button
                        type="button"
                        className="btn-arcade btn-arcade-night btn-arcade-sm"
                        onClick={() => setHint(true)}>
                        <Lightbulb className="h-4 w-4" aria-hidden="true" />
                        {t("task.hint")}
                    </button>
                )}
                {!solved && (mistakes >= REVEAL_AFTER || unread >= REVEAL_AFTER_UNREADABLE) && (
                    <button type="button" className="btn-arcade btn-arcade-night btn-arcade-sm" onClick={reveal}>
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        {t("task.reveal")}
                    </button>
                )}
                {onBack && (
                    <button type="button" className="btn-arcade btn-arcade-night btn-arcade-sm" onClick={onBack}>
                        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        {t("task.back")}
                    </button>
                )}
                {mistakes > 0 && !solved && (
                    <span className="text-gm-ink-dim text-xs">{t("task.mistakes", { n: mistakes })}</span>
                )}
            </div>
        </section>
    );
}
