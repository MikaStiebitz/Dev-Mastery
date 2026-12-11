"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { RichText } from "~/components/RichText";
import type { QuizLevel } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { isAnswerCorrect } from "~/lib/exercises";
import { firstControl, reveal } from "~/lib/focus";

import { QuestionCard } from "./QuestionCard";

/** A practice quiz: check each answer right away, learn why, finish with a count of mistakes. */
export function QuizView({ level, onSolved }: { level: QuizLevel; onSolved: (mistakes: number) => void }) {
    const { t, pick } = useI18n();
    const [index, setIndex] = useState(0);
    const [picked, setPicked] = useState<number[]>([]);
    const [checked, setChecked] = useState(false);
    const [mistakes, setMistakes] = useState(0);
    const [done, setDone] = useState(false);
    const panel = useRef<HTMLFormElement>(null);
    const result = useRef<HTMLDivElement>(null);
    const proceed = useRef<HTMLButtonElement>(null);
    // What the last action left behind: a new question, a checked answer or the result.
    const after = useRef<"question" | "checked" | "done" | null>(null);

    // Each step swaps or disables the control that was just used, which would drop focus to the top
    // of the page. Put it where the learner goes on: the new question, the "next" button, the result.
    useEffect(() => {
        const step = after.current;
        after.current = null;
        if (step === "question") reveal(panel.current, firstControl(panel.current));
        else if (step === "checked") proceed.current?.focus();
        else if (step === "done") reveal(result.current);
    }, [index, checked, done]);

    const question = level.questions[index]!;
    const last = index === level.questions.length - 1;
    const correct = checked && isAnswerCorrect(question, picked);

    const check = () => {
        if (picked.length === 0) return;
        after.current = "checked";
        setChecked(true);
        if (!isAnswerCorrect(question, picked)) setMistakes(count => count + 1);
    };

    const next = () => {
        if (last) {
            after.current = "done";
            setDone(true);
            onSolved(mistakes);
            return;
        }
        after.current = "question";
        setIndex(index + 1);
        setPicked([]);
        setChecked(false);
    };

    const restart = () => {
        after.current = "question";
        setIndex(0);
        setPicked([]);
        setChecked(false);
        setMistakes(0);
        setDone(false);
    };

    if (done) {
        return (
            <div
                ref={result}
                tabIndex={-1}
                className="gm-panel focus-visible:outline-gm-cyan scroll-mt-24 p-6 text-center focus-visible:outline-3 focus-visible:outline-offset-2"
                role="status">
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

    // A form, so Enter on a choice checks the answer (and Enter on the button goes on).
    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (checked) next();
        else check();
    };

    return (
        <form ref={panel} onSubmit={submit} className="gm-panel scroll-mt-24 p-5 sm:p-7">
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
                    <button ref={proceed} key="next" type="submit" className="btn-arcade btn-arcade-lime btn-arcade-sm">
                        {last ? t("quiz.finish") : t("quiz.next")}
                    </button>
                ) : (
                    <button
                        key="check"
                        type="submit"
                        disabled={picked.length === 0}
                        className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                        {t("quiz.check")}
                    </button>
                )}
            </div>
        </form>
    );
}
