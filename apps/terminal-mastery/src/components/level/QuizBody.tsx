"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import type { Level } from "~/content";

/** A quiz level: questions one at a time, with the explanation after every answer. Wrong answers cost stars. */
export function QuizBody({ level, onFinish, done }: { level: Level; onFinish: (mistakes: number) => void; done: boolean }) {
    const { t, pick } = useI18n();
    const questions = level.quiz ?? [];
    const [index, setIndex] = useState(0);
    const [chosen, setChosen] = useState<number | null>(null);
    const [wrong, setWrong] = useState(0);
    const question = questions[index];
    if (!question) return null;
    const answered = chosen !== null;
    const right = chosen === question.answer;
    const last = index === questions.length - 1;

    function choose(choice: number) {
        if (answered || done) return;
        setChosen(choice);
        if (choice !== question!.answer) setWrong(count => count + 1);
    }

    function advance() {
        if (!answered) return;
        if (last) {
            onFinish(wrong);
            return;
        }
        setIndex(index + 1);
        setChosen(null);
    }

    return (
        <section className="gm-panel mx-auto max-w-2xl p-5 sm:p-6">
            <p className="text-gm-ink-soft mb-4 text-sm">
                <RichText text={pick(level.story)} />
            </p>
            <p className="text-gm-ink-dim mb-2 text-xs font-bold tracking-wide uppercase">{t("quiz.question", { n: index + 1, total: questions.length })}</p>
            <h2 className="text-gm-ink mb-4 text-lg font-semibold">
                <RichText text={pick(question.prompt)} />
            </h2>
            <ul className="flex flex-col gap-2" role="list">
                {question.choices.map((choice, i) => {
                    const isRight = answered && i === question.answer;
                    const isWrong = answered && i === chosen && i !== question.answer;
                    return (
                        <li key={i}>
                            <button
                                type="button"
                                onClick={() => choose(i)}
                                disabled={answered}
                                aria-pressed={chosen === i}
                                className={`focus-visible:outline-gm-cyan flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[0.85rem] border-2 px-4 py-2 text-start text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-default ${
                                    isRight
                                        ? "border-gm-lime-edge bg-gm-lime/15 text-gm-ink"
                                        : isWrong
                                          ? "border-gm-coral-edge bg-gm-coral/15 text-gm-ink"
                                          : "border-gm-line bg-gm-deep text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink"
                                }`}>
                                {isRight ? <Check className="text-gm-lime h-4 w-4 shrink-0" aria-hidden="true" /> : isWrong ? <X className="text-gm-coral h-4 w-4 shrink-0" aria-hidden="true" /> : <span className="h-4 w-4 shrink-0" aria-hidden="true" />}
                                <span>
                                    <RichText text={pick(choice)} />
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
            {answered ? (
                <div className="mt-4" role="status">
                    <p className={`font-semibold ${right ? "text-gm-lime" : "text-gm-coral"}`}>{right ? t("quiz.right") : t("quiz.wrong")}</p>
                    <p className="text-gm-ink-soft mt-1 text-sm">
                        <RichText text={pick(question.explain)} />
                    </p>
                    {!done ? (
                        <button type="button" onClick={advance} className="btn-arcade btn-arcade-lime mt-4">
                            {last ? t("quiz.finish") : t("quiz.next")}
                        </button>
                    ) : null}
                </div>
            ) : null}
        </section>
    );
}
