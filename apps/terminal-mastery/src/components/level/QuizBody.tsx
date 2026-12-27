"use client";

import { Check, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import type { Level } from "~/content";

/**
 * The order in which a question shows its choices. In the content the right one is often written
 * first; here every question gets its own fixed mix, the same on every visit and in every language.
 */
export function choiceOrder(seed: string, count: number): number[] {
    let state = 2166136261;
    for (let i = 0; i < seed.length; i += 1) state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
    const next = () => {
        state = (state + 0x6d2b79f5) | 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
    const order = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [order[i], order[j]] = [order[j]!, order[i]!];
    }
    return order;
}

/** A quiz level: questions one at a time, with the explanation after every answer. Wrong answers cost stars. */
export function QuizBody({ level, onFinish, done }: { level: Level; onFinish: (mistakes: number) => void; done: boolean }) {
    const { t, pick } = useI18n();
    const questions = level.quiz ?? [];
    const [index, setIndex] = useState(0);
    const [chosen, setChosen] = useState<number | null>(null);
    const [wrong, setWrong] = useState(0);
    const question = questions[index];
    const order = useMemo(() => choiceOrder(`${level.id}:${index}`, question?.choices.length ?? 0), [level.id, index, question]);
    const heading = useRef<HTMLHeadingElement>(null);
    const feedback = useRef<HTMLDivElement>(null);
    const answeredNow = chosen !== null;
    // The choice buttons switch off once one is picked, so the keyboard focus moves on with the content.
    useEffect(() => {
        if (answeredNow) feedback.current?.focus();
    }, [answeredNow]);
    useEffect(() => {
        if (index > 0) heading.current?.focus();
    }, [index]);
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
            {level.concept ? (
                <div className="mb-4">
                    <h2 className="text-gm-ink-dim mb-1 text-xs font-bold tracking-wide uppercase">{t("level.concept")}</h2>
                    <p className="text-gm-ink-soft text-sm leading-relaxed">
                        <RichText text={pick(level.concept)} />
                    </p>
                </div>
            ) : null}
            <p className="text-gm-ink-dim mb-2 text-xs font-bold tracking-wide uppercase">{t("quiz.question", { n: index + 1, total: questions.length })}</p>
            <h2 ref={heading} tabIndex={-1} className="text-gm-ink mb-4 text-lg font-semibold outline-none">
                <RichText text={pick(question.prompt)} />
            </h2>
            <ul className="flex flex-col gap-2" role="list">
                {order.map(i => {
                    const choice = question.choices[i]!;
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
                                          : "border-gm-line bg-gm-deep text-gm-ink-soft [&_code]:bg-gm-void hover:border-gm-grape-hi hover:text-gm-ink"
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
                <div ref={feedback} tabIndex={-1} className="mt-4 outline-none" role="status">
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
