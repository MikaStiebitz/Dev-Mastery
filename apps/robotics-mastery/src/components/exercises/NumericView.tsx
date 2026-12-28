"use client";

import { textIn } from "@mastery/i18n/text";
import { useState } from "react";

import { RichText } from "~/components/RichText";
import { Calculator } from "~/components/widgets/Calculator";
import { NumberField } from "~/components/widgets/NumberField";
import type { NumericExercise } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { numericCorrect, readNumber } from "~/lib/exercises";

import { ExerciseFrame } from "./ExerciseFrame";
import { MatrixView } from "./KinematicsViews";

/** Work out one or more numbers from the given values; with the calculator for the harder ones. */
export function NumericView({
    exercise,
    onSolved,
}: {
    exercise: NumericExercise;
    onSolved: (mistakes: number) => void;
}) {
    const { t, pick, language } = useI18n();
    const expressions = Boolean(exercise.calculator);
    const [values, setValues] = useState<Record<string, string>>({});
    const [status, setStatus] = useState<Record<string, "right" | "wrong" | "invalid" | null>>({});
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);
    const [message, setMessage] = useState("");

    const check = () => {
        if (solved) return;
        const next: Record<string, "right" | "wrong" | "invalid" | null> = {};
        let missing = false;
        let unreadable = false;
        for (const part of exercise.parts) {
            const parsed = readNumber(values[part.id] ?? "", expressions, "deg", part.unit);
            if (!parsed.ok) {
                // An empty field is just not filled in yet; anything else gets marked so it can be fixed.
                if (parsed.reason === "empty") missing = true;
                else unreadable = true;
                next[part.id] = parsed.reason === "empty" ? null : "invalid";
            } else next[part.id] = numericCorrect(part, parsed.value, parsed.alt) ? "right" : "wrong";
        }
        setStatus(next);
        if (unreadable || missing) {
            setMessage(t(unreadable ? "number.unreadable" : "number.fillAll"));
            return;
        }
        if (exercise.parts.every(part => next[part.id] === "right")) {
            setSolved(true);
            setMessage("");
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
            setMessage(t("number.someWrong"));
        }
    };

    return (
        <ExerciseFrame heading={t("kind.numeric")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            {exercise.given && exercise.given.length > 0 && (
                <section className="gm-inset p-3.5" aria-label={t("number.given")}>
                    <h3 className="text-gm-ink-dim text-xs font-bold tracking-wide uppercase">{t("number.given")}</h3>
                    <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                        {exercise.given.map((row, index) => (
                            <div
                                key={index}
                                className="border-gm-line flex items-baseline justify-between gap-3 border-b border-dashed py-1 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0">
                                <dt className="text-gm-ink-soft text-sm">
                                    <RichText text={pick(row.label)} />
                                </dt>
                                <dd className="text-gm-ink font-[family-name:var(--font-code)] text-sm font-bold tabular-nums">
                                    {textIn(row.value, language)}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </section>
            )}
            {exercise.matrices && (
                <div className="flex flex-wrap gap-x-8 gap-y-3">
                    {exercise.matrices.map(matrix => (
                        <MatrixView key={matrix.label} rows={matrix.rows} label={matrix.label} />
                    ))}
                </div>
            )}
            <div className={exercise.calculator ? "grid gap-5 lg:grid-cols-[1fr_19rem] lg:items-start" : "grid gap-5"}>
                <div className="grid gap-4">
                    {exercise.parts.map((part, index) => (
                        <div key={part.id} className="grid gap-1">
                            <NumberField
                                label={`${exercise.parts.length > 1 ? `${String.fromCharCode(97 + index)}) ` : ""}${pick(part.prompt)}`}
                                value={values[part.id] ?? ""}
                                onChange={value => {
                                    setValues(current => ({ ...current, [part.id]: value }));
                                    setStatus(current => ({ ...current, [part.id]: null }));
                                }}
                                unit={part.unit}
                                expressions={expressions}
                                state={status[part.id] ?? null}
                                disabled={solved}
                                onEnter={check}
                            />
                            {status[part.id] === "wrong" && part.hint && (
                                <p className="text-gm-gold text-sm leading-snug">
                                    <RichText text={pick(part.hint)} />
                                </p>
                            )}
                        </div>
                    ))}
                </div>
                {exercise.calculator && <Calculator defaultOpen />}
            </div>
            {!solved && (
                <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={check} className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                        {t("exercise.check")}
                    </button>
                    {message && (
                        <p role="status" className="text-gm-ink text-sm font-semibold">
                            {message}
                        </p>
                    )}
                    {mistakes > 0 && (
                        <p className="text-gm-ink-dim text-sm">{t("exercise.attempts", { count: mistakes })}</p>
                    )}
                </div>
            )}
        </ExerciseFrame>
    );
}
