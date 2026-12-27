"use client";

import { Check, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef } from "react";

import { RichText } from "~/components/RichText";
import type { Question } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { correctIndexes, shuffled } from "~/lib/exercises";

export interface QuestionCardProps {
    question: Question;
    /** Seed for the stable choice order. */
    seed: string;
    picked: readonly number[];
    onChange: (picked: number[]) => void;
    /** Reveal right and wrong (practice, or the exam's review). */
    revealed?: boolean;
    disabled?: boolean;
    /**
     * Move the keyboard focus to the question when the card appears. For the step to the next
     * question: the button that was pressed is gone or disabled by then, and focus would be lost.
     */
    focusOnMount?: boolean;
}

/** One question with its choices: a radio group, or checkboxes when several answers are right. */
export function QuestionCard({
    question,
    seed,
    picked,
    onChange,
    revealed = false,
    disabled = false,
    focusOnMount = false,
}: QuestionCardProps) {
    const { t, pick } = useI18n();
    const name = useId();
    const legend = useRef<HTMLLegendElement>(null);
    useEffect(() => {
        if (focusOnMount) legend.current?.focus();
        // Only when the card appears: a later render must not pull the focus back.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const order = useMemo(
        () =>
            shuffled(
                question.choices.map((_, index) => index),
                `${seed}:${question.id}`,
            ),
        [question, seed],
    );
    const right = correctIndexes(question);

    const toggle = (index: number) => {
        if (disabled) return;
        if (question.multiple) onChange(picked.includes(index) ? picked.filter(i => i !== index) : [...picked, index]);
        else onChange([index]);
    };

    return (
        <fieldset className="min-w-0" disabled={disabled}>
            <legend ref={legend} tabIndex={-1} className="text-gm-ink text-lg leading-snug font-semibold outline-none">
                <RichText text={pick(question.prompt)} />
            </legend>
            {question.code && (
                <pre className="gm-inset gm-scroll mt-3 overflow-x-auto p-3 font-[family-name:var(--font-code)] text-[0.82rem] leading-relaxed">
                    {question.code}
                </pre>
            )}
            <p className="text-gm-ink-dim mt-2 text-sm">{question.multiple ? t("quiz.multiple") : t("quiz.single")}</p>
            <div className="mt-3 grid gap-2.5">
                {order.map(index => {
                    const choice = question.choices[index]!;
                    const isPicked = picked.includes(index);
                    const isRight = right.includes(index);
                    const state = revealed
                        ? isRight
                            ? "right"
                            : isPicked
                              ? "wrong"
                              : "idle"
                        : isPicked
                          ? "picked"
                          : "idle";
                    const why = revealed && isPicked && !isRight && choice.why ? pick(choice.why) : null;
                    return (
                        <label
                            key={index}
                            className={`focus-within:outline-gm-cyan flex min-h-12 cursor-pointer items-start gap-3 rounded-[0.9rem] border-2 px-4 py-3 text-start transition-colors duration-150 focus-within:outline-3 focus-within:outline-offset-2 ${
                                state === "right"
                                    ? "border-gm-lime-edge bg-gm-deep"
                                    : state === "wrong"
                                      ? "border-gm-coral-edge bg-gm-deep"
                                      : state === "picked"
                                        ? "border-gm-cyan bg-gm-deep"
                                        : "border-gm-line bg-gm-night hover:border-gm-grape-hi"
                            } ${disabled ? "cursor-default" : ""}`}>
                            <input
                                type={question.multiple ? "checkbox" : "radio"}
                                name={name}
                                className="sr-only"
                                checked={isPicked}
                                onChange={() => toggle(index)}
                                disabled={disabled}
                            />
                            <span
                                aria-hidden="true"
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border-2 ${
                                    question.multiple ? "rounded-md" : "rounded-full"
                                } ${
                                    state === "right"
                                        ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                        : state === "wrong"
                                          ? "border-gm-coral-edge bg-gm-coral text-gm-void"
                                          : isPicked
                                            ? "border-gm-cyan-edge bg-gm-cyan text-gm-void"
                                            : "border-gm-line"
                                }`}>
                                {state === "right" ? (
                                    <Check className="h-3.5 w-3.5" strokeWidth={3.5} />
                                ) : state === "wrong" ? (
                                    <X className="h-3.5 w-3.5" strokeWidth={3.5} />
                                ) : isPicked ? (
                                    <span className="bg-gm-void h-2 w-2 rounded-full" />
                                ) : null}
                            </span>
                            <span className="text-gm-ink min-w-0 leading-snug break-words">
                                <RichText text={pick(choice.text)} />
                                {revealed && state === "right" && (
                                    <span className="sr-only"> ({t("quiz.correct")})</span>
                                )}
                                {revealed && state === "wrong" && <span className="sr-only"> ({t("quiz.wrong")})</span>}
                                {why && (
                                    <span className="text-gm-ink-soft mt-1 block text-sm">
                                        <RichText text={why} />
                                    </span>
                                )}
                            </span>
                        </label>
                    );
                })}
            </div>
        </fieldset>
    );
}
