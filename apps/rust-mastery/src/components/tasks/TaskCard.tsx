"use client";

import { ArrowLeft, ArrowRight, Check, Lightbulb, Play, RotateCcw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { CodeBlock } from "~/components/code/CodeBlock";
import { Diagnostic } from "~/components/code/Diagnostic";
import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import type { Task } from "~/content/types";
import { emptyAnswer, gradeTask, isAnswered, solvedProgram, type Answer, type Grade } from "~/lib/check";
import { playgroundHref } from "~/lib/playground";

import { TaskWidget } from "./TaskWidget";

export interface TaskCardProps {
    task: Task;
    /** 1-based position and count, for the heading. */
    number: number;
    count: number;
    /** Called when the learner moves on from a solved task, with the wrong checks it took. */
    onDone: (result: { mistakes: number; hinted: boolean }) => void;
    last?: boolean;
    /**
     * Moves the keyboard focus to the question when the card appears. Set after "Start" or "Next
     * task": the button that was pressed is gone by then, and focus would fall back to the page.
     */
    focusOnMount?: boolean;
    /** Called with the answer the moment the task is solved, so it can be shown again later. */
    onSolved?: (answer: Answer) => void;
    /** Shows an earlier, already solved task read-only with this answer; "Next" then calls `onForward`. */
    review?: Answer;
    onForward?: () => void;
    /** Goes to the task before this one. Left out on the first task. */
    onBack?: () => void;
}

const KIND_KEY = {
    choice: "task.kind.choice",
    lines: "task.kind.lines",
    fix: "task.kind.fix",
    arrange: "task.kind.arrange",
    blank: "task.kind.blank",
} as const;

/** What is off in a wrong answer that has several parts: which lines, which gaps, how far the order holds. */
function WrongDetail({ task, grade }: { task: Task; grade: Grade }) {
    const { t, plural, list } = useI18n();
    const detail = grade.detail;
    if (!detail) return null;
    let text: string;
    if (detail.kind === "lines") {
        if (detail.fine.length > 0)
            text = plural("task.lines.fine", detail.fine.length, { lines: list(detail.fine.map(String)) });
        else if (detail.missing > 0) text = t("task.lines.missing");
        else return null;
    } else if (detail.kind === "blank") {
        if (detail.gaps.length === 0) return null;
        text =
            task.kind === "blank" && task.blanks.length === 1
                ? t("task.blank.single")
                : plural("task.blank.gaps", detail.gaps.length, { gaps: list(detail.gaps) });
    } else {
        text =
            detail.settled === 0
                ? t("task.arrange.settled.zero")
                : plural("task.arrange.settled", detail.settled, { next: detail.settled + 1 });
    }
    return <p className="text-gm-ink-soft text-sm">{text}</p>;
}

/**
 * One task in a lesson: the question, its input, "Check", feedback that explains instead of just
 * saying no, and the explanation once it is solved. A wrong check counts as a mistake (stars); the same
 * wrong answer checked twice counts once.
 */
export function TaskCard({
    task,
    number,
    count,
    onDone,
    last,
    focusOnMount,
    onSolved,
    review,
    onForward,
    onBack,
}: TaskCardProps) {
    const { t, pick } = useI18n();
    const [answer, setAnswer] = useState<Answer>(() => review ?? emptyAnswer(task));
    const [grade, setGrade] = useState<Grade | null>(() => (review ? gradeTask(task, review) : null));
    const [solved, setSolved] = useState(review !== undefined);
    const [mistakes, setMistakes] = useState(0);
    const [hint, setHint] = useState(false);
    const [checked, setChecked] = useState<string | null>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const hintText = useRef<HTMLParagraphElement>(null);

    useEffect(() => {
        if (focusOnMount) heading.current?.focus();
        // Only when the card appears: a later change of the flag must not pull the focus away.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // The Hint button disappears when it is pressed; the hint itself takes the focus.
    useEffect(() => {
        if (hint) hintText.current?.focus();
    }, [hint]);

    // A reviewed copy of a task sits next to the live one (hidden), so its heading needs its own id.
    const headingId = review ? `task-${task.id}-review` : `task-${task.id}`;
    const key = JSON.stringify(answer);
    const ready = isAnswered(task, answer);
    const program = useMemo(() => (solved ? solvedProgram(task, answer) : null), [solved, task, answer]);

    const change = (next: Answer) => {
        setAnswer(next);
        setGrade(null);
    };

    const check = () => {
        const result = gradeTask(task, answer);
        setGrade(result);
        if (result.correct) {
            setSolved(true);
            onSolved?.(answer);
        } else if (checked !== key) {
            setMistakes(count => count + 1);
        }
        setChecked(key);
    };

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
            <h2
                id={headingId}
                ref={heading}
                tabIndex={-1}
                className="text-gm-ink mb-4 text-lg leading-snug font-semibold outline-none">
                <RichText text={pick(task.prompt)} />
            </h2>

            {task.kind === "fix" && (
                <div className="mb-3">
                    <Diagnostic message={task.error} />
                </div>
            )}

            <TaskWidget
                task={task}
                answer={answer}
                onChange={change}
                locked={solved}
                grade={grade}
                labelledBy={headingId}
            />

            <div aria-live="polite" className="mt-4 flex flex-col gap-3">
                {grade && !grade.correct && !solved && (
                    <div className="border-gm-coral-edge bg-gm-coral/10 flex flex-col gap-3 rounded-[0.85rem] border-2 p-4">
                        <p className="text-gm-coral flex items-center gap-2 font-bold">
                            <X className="h-4 w-4" aria-hidden="true" />
                            {t("task.wrong")}
                        </p>
                        <WrongDetail task={task} grade={grade} />
                        {grade.why && (
                            <p className="text-gm-ink-soft text-sm">
                                <RichText text={pick(grade.why)} />
                            </p>
                        )}
                        {grade.message && <Diagnostic message={grade.message} />}
                    </div>
                )}

                {solved && (
                    <div className="border-gm-lime-edge bg-gm-lime/10 flex flex-col gap-3 rounded-[0.85rem] border-2 p-4">
                        <p className="text-gm-lime flex items-center gap-2 font-bold">
                            <Check className="h-4 w-4" aria-hidden="true" />
                            {t("task.right")}
                        </p>
                        <p className="text-gm-ink-soft text-sm leading-relaxed">
                            <RichText text={pick(task.explain)} />
                        </p>
                        {task.kind === "lines" && <Diagnostic message={task.error} />}
                        {task.kind === "fix" && grade?.patched && (
                            <CodeBlock code={grade.patched} label={t("task.fixed")} />
                        )}
                        {program && (
                            <a
                                href={playgroundHref(program)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-gm-cyan hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-1.5 self-start text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                {t("code.playground")}
                            </a>
                        )}
                    </div>
                )}

                {hint && !solved && (
                    <p
                        ref={hintText}
                        tabIndex={-1}
                        className="border-gm-gold-edge bg-gm-gold/10 text-gm-ink-soft flex items-start gap-2 rounded-[0.85rem] border-2 p-3 text-sm outline-none">
                        <Lightbulb className="text-gm-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                            <span className="sr-only">{t("task.hint")}: </span>
                            <RichText text={pick(task.hint)} />
                        </span>
                    </p>
                )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
                {solved ? (
                    <button
                        type="button"
                        className="btn-arcade btn-arcade-lime"
                        onClick={() => (review ? onForward?.() : onDone({ mistakes, hinted: hint }))}>
                        {last && !review ? t("task.finish") : t("task.next")}
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </button>
                ) : (
                    <button type="button" className="btn-arcade btn-arcade-lime" disabled={!ready} onClick={check}>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        {t("task.check")}
                    </button>
                )}
                {!solved && !hint && (
                    <button
                        type="button"
                        className="btn-arcade btn-arcade-night btn-arcade-sm"
                        onClick={() => setHint(true)}>
                        <Lightbulb className="h-4 w-4" aria-hidden="true" />
                        {t("task.hint")}
                    </button>
                )}
                {!solved && task.kind === "arrange" && (
                    <button
                        type="button"
                        className="btn-arcade btn-arcade-night btn-arcade-sm"
                        onClick={() => change(emptyAnswer(task))}>
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t("task.reset")}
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
