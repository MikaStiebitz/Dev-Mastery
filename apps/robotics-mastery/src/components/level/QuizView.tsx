"use client";

import { useEffect, useRef, useState } from "react";

import { RichText } from "~/components/RichText";
import type { QuizLevel } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { isAnswerCorrect } from "~/lib/exercises";

import { QuestionCard } from "./QuestionCard";

/** A practice quiz: check each answer right away, learn why, finish with a count of mistakes. */
export function QuizView({ level, onSolved }: { level: QuizLevel; onSolved: (mistakes: number) => void }) {
    const { t, pick } = useI18n();
    const [index, setIndex] = useState(0);
    const [picked, setPicked] = useState<number[]>([]);
    const [checked, setChecked] = useState(false);
    const [mistakes, setMistakes] = useState(0);
    const [done, setDone] = useState(false);
    // True once the learner has moved on: from then on a new question takes the keyboard focus.
    const [moved, setMoved] = useState(false);
    const result = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (done) result.current?.focus();
    }, [done]);

    const question = level.questions[index]!;
    const last = index === level.questions.length - 1;
    const correct = checked && isAnswerCorrect(question, picked);

    const check = () => {
        setChecked(true);
        if (!isAnswerCorrect(question, picked)) setMistakes(count => count + 1);
    };

    const next = () => {
        if (last) {
            setDone(true);
            onSolved(mistakes);
            return;
        }
        setMoved(true);
        setIndex(index + 1);
        setPicked([]);
        setChecked(false);
    };

    const restart = () => {
        setMoved(true);
        setIndex(0);
        setPicked([]);
        setChecked(false);
        setMistakes(0);
        setDone(false);
    };

    if (done) {
        return (
            <div ref={result} tabIndex={-1} className="gm-panel p-6 text-center outline-none" role="status">
                <p className="font-display text-gm-ink text-2xl">
                    {t("quiz.result", {
                        right: level.questions.length - Math.min(mistakes, level.questions.length),
                        count: level.questions.length,
                    })}
                </p>
                <p className="text-gm-ink-soft mt-2">
                    {mistakes === 0 ? t("quiz.perfect") : t("quiz.mistakes", { count: mistakes })}
                </p>
                {mistakes > 0 && (
                    <button type="button" onClick={restart} className="btn-arcade btn-arcade-night btn-arcade-sm mt-5">
                        {t("quiz.retry")}
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="gm-panel p-5 sm:p-7">
            <p className="text-gm-ink-dim mb-4 text-sm font-semibold tabular-nums">
                {t("quiz.question", { index: index + 1, count: level.questions.length })}
            </p>
            <QuestionCard
                key={question.id}
                question={question}
                seed={level.id}
                picked={picked}
                onChange={setPicked}
                revealed={checked}
                disabled={checked}
                focusOnMount={moved}
            />
            {checked && (
                <div
                    role="status"
                    className={`mt-5 rounded-[0.9rem] border-2 p-4 ${correct ? "border-gm-lime-edge" : "border-gm-coral-edge"} bg-gm-deep`}>
                    <p className={`font-bold ${correct ? "text-gm-lime" : "text-gm-coral"}`}>
                        {correct ? t("quiz.correct") : t("quiz.wrong")}
                    </p>
                    <p className="text-gm-ink mt-1 leading-relaxed">
                        <RichText text={pick(question.explain)} />
                    </p>
                </div>
            )}
            <div className="mt-6 flex justify-end">
                {checked ? (
                    <button type="button" onClick={next} className="btn-arcade btn-arcade-lime btn-arcade-sm">
                        {last ? t("quiz.finish") : t("quiz.next")}
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={check}
                        disabled={picked.length === 0}
                        className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                        {t("quiz.check")}
                    </button>
                )}
            </div>
        </div>
    );
}
