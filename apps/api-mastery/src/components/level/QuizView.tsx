"use client";

import { Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { RichText } from "~/components/RichText";
import type { QuizLevel } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";

import { Lesson } from "./Lesson";

/** A quiz: each answer is checked at once and explained, and the mistakes become the stars. */
export function QuizView({ level, onSolved }: { level: QuizLevel; onSolved: (mistakes: number) => void }) {
    const { t, pick } = useI18n();
    const [index, setIndex] = useState(0);
    const [picked, setPicked] = useState<number | null>(null);
    const [mistakes, setMistakes] = useState(0);
    const [done, setDone] = useState(false);

    const heading = useRef<HTMLHeadingElement>(null);
    const summary = useRef<HTMLDivElement>(null);
    const mounted = useRef(false);

    // The button that was just pressed is gone on the next screen. Put the focus on what replaced it,
    // so a keyboard or screen reader user continues from the new question (or the result).
    useEffect(() => {
        if (!mounted.current) {
            mounted.current = true;
            return;
        }
        (done ? summary.current : heading.current)?.focus();
    }, [index, done]);

    const question = level.questions[index]!;
    const last = index === level.questions.length - 1;
    const checked = picked !== null;
    const correct = checked && Boolean(question.options[picked]?.correct);

    const choose = (option: number) => {
        if (checked) return;
        setPicked(option);
        if (!question.options[option]?.correct) setMistakes(count => count + 1);
    };

    const next = () => {
        if (last) {
            setDone(true);
            onSolved(mistakes);
            return;
        }
        setIndex(index + 1);
        setPicked(null);
    };

    const restart = () => {
        setIndex(0);
        setPicked(null);
        setMistakes(0);
        setDone(false);
    };

    return (
        <div className="grid gap-5">
            <Lesson paragraphs={level.lesson} />
            {done ? (
                <div ref={summary} tabIndex={-1} className="gm-panel p-6 text-center outline-none" role="status">
                    <p className="font-display text-gm-ink text-2xl">
                        {t("quiz.result", { right: level.questions.length - Math.min(mistakes, level.questions.length), count: level.questions.length })}
                    </p>
                    <p className="text-gm-ink-soft mt-2">{mistakes === 0 ? t("quiz.perfect") : mistakes === 1 ? t("quiz.mistakesOne") : t("quiz.mistakes", { count: mistakes })}</p>
                    {mistakes > 0 && (
                        <button type="button" onClick={restart} className="btn-arcade btn-arcade-night btn-arcade-sm mt-5">
                            {t("quiz.retry")}
                        </button>
                    )}
                </div>
            ) : (
                <section className="gm-panel p-5 sm:p-7" aria-label={t("quiz.title")}>
                    <p className="text-gm-ink-dim mb-3 text-sm font-semibold tabular-nums">
                        {t("quiz.question", { index: index + 1, count: level.questions.length })}
                    </p>
                    <h2 ref={heading} tabIndex={-1} className="text-gm-ink text-lg font-bold outline-none">
                        <RichText text={pick(question.prompt)} />
                    </h2>
                    <ul className="mt-4 grid gap-2" role="radiogroup" aria-label={pick(question.prompt).replaceAll("`", "")}>
                        {question.options.map((option, position) => {
                            const isPicked = picked === position;
                            const showRight = checked && option.correct;
                            const showWrong = checked && isPicked && !option.correct;
                            return (
                                <li key={position}>
                                    <button
                                        type="button"
                                        role="radio"
                                        aria-checked={isPicked}
                                        // Not `disabled`: that would drop the keyboard focus from the answer just given.
                                        aria-disabled={checked}
                                        onClick={() => choose(position)}
                                        className={`focus-visible:outline-gm-cyan flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-2 text-start transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 aria-disabled:cursor-default ${
                                            showRight
                                                ? "border-gm-lime-edge bg-gm-deep"
                                                : showWrong
                                                  ? "border-gm-coral-edge bg-gm-deep"
                                                  : `border-gm-line bg-gm-night ${checked ? "" : "hover:border-gm-grape-hi"}`
                                        }`}>
                                        <span
                                            aria-hidden="true"
                                            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${
                                                showRight ? "border-gm-lime-edge bg-gm-lime text-gm-void" : showWrong ? "border-gm-coral-edge bg-gm-coral text-gm-void" : "border-gm-line"
                                            }`}>
                                            {showRight && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                                            {showWrong && <X className="h-3.5 w-3.5" strokeWidth={3} />}
                                        </span>
                                        <span className="text-gm-ink min-w-0 break-words">
                                            <RichText text={pick(option.text)} />
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    {checked && (
                        <div role="status" className={`bg-gm-deep mt-5 rounded-xl border-2 p-4 ${correct ? "border-gm-lime-edge" : "border-gm-coral-edge"}`}>
                            <p className={`font-bold ${correct ? "text-gm-lime" : "text-gm-coral"}`}>{correct ? t("quiz.correct") : t("quiz.wrong")}</p>
                            <p className="text-gm-ink mt-1 leading-relaxed">
                                <RichText text={pick(question.explain)} />
                            </p>
                        </div>
                    )}
                    <div className="mt-6 flex justify-end">
                        {checked && (
                            <button type="button" onClick={next} className="btn-arcade btn-arcade-lime btn-arcade-sm">
                                {last ? t("quiz.finish") : t("quiz.next")}
                            </button>
                        )}
                    </div>
                </section>
            )}
        </div>
    );
}
