"use client";

import { Check, CircleAlert } from "lucide-react";
import { useMemo, useState } from "react";

import { RichText } from "~/components/RichText";
import type { BuilderExercise } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { checkBuilder, skillPath, type Picks } from "~/lib/builders";

import { ExerciseFrame } from "./ExerciseFrame";

/**
 * Assemble a real file from parts. The preview is the actual text the validator parses; "Check my
 * file" runs the validator (`lib/builders.ts`), and its findings, not a fixed answer key, decide.
 */
export function BuilderView({
    exercise,
    onSolved,
}: {
    exercise: BuilderExercise;
    onSolved: (mistakes: number) => void;
}) {
    const { t, pick } = useI18n();
    const [picks, setPicks] = useState<Picks>({});
    const [attempts, setAttempts] = useState(0);
    const [verdict, setVerdict] = useState<ReturnType<typeof checkBuilder> | null>(null);
    const [solved, setSolved] = useState(false);

    const live = useMemo(() => checkBuilder(exercise, picks), [exercise, picks]);

    const choose = (slotId: string, optionId: string) => {
        setPicks(current => ({ ...current, [slotId]: optionId }));
        setVerdict(null);
    };

    const verify = () => {
        const result = checkBuilder(exercise, picks);
        setVerdict(result);
        if (result.ok) {
            setSolved(true);
            onSolved(attempts);
        } else {
            setAttempts(count => count + 1);
        }
    };

    return (
        <ExerciseFrame heading={t("builder.goal")} lead={exercise.goal} solved={solved} explain={exercise.explain}>
            <div className="grid gap-5 lg:grid-cols-[1fr_1fr] lg:items-start">
                <div className="grid gap-4">
                    {exercise.slots.map(slot => {
                        const current = slot.options.find(option => option.id === picks[slot.id]);
                        const shown = verdict && !verdict.ok && current && !current.ok;
                        return (
                            <fieldset key={slot.id} className="min-w-0" disabled={solved}>
                                <legend className="text-gm-ink text-sm font-bold">
                                    <RichText text={pick(slot.label)} />
                                </legend>
                                {slot.help && (
                                    <p className="text-gm-ink-dim mt-0.5 text-sm">
                                        <RichText text={pick(slot.help)} />
                                    </p>
                                )}
                                <div className="mt-2 grid gap-2">
                                    {slot.options.map(option => {
                                        const picked = picks[slot.id] === option.id;
                                        return (
                                            <label
                                                key={option.id}
                                                className={`focus-within:outline-gm-cyan flex min-h-11 cursor-pointer items-start gap-3 rounded-[0.8rem] border-2 px-3 py-2 transition-colors duration-150 focus-within:outline-3 focus-within:outline-offset-2 ${
                                                    picked
                                                        ? "border-gm-cyan bg-gm-deep"
                                                        : "border-gm-line bg-gm-night hover:border-gm-grape-hi"
                                                }`}>
                                                <input
                                                    type="radio"
                                                    name={`${exercise.filename}-${slot.id}`}
                                                    className="accent-gm-cyan mt-1 h-4 w-4 shrink-0"
                                                    checked={picked}
                                                    onChange={() => choose(slot.id, option.id)}
                                                />
                                                <span className="min-w-0 text-sm leading-snug">
                                                    {option.label ? (
                                                        <RichText text={pick(option.label)} />
                                                    ) : (
                                                        <code className="block font-[family-name:var(--font-code)] text-[0.82rem] [overflow-wrap:anywhere]">
                                                            {option.text}
                                                        </code>
                                                    )}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                                {shown && current && (
                                    <p className="text-gm-coral mt-2 text-sm" role="status">
                                        <RichText text={t("builder.wrongPick", { why: pick(current.why) })} />
                                    </p>
                                )}
                                {solved && current && (
                                    <p className="text-gm-ink-soft mt-2 text-sm">
                                        <RichText text={pick(current.why)} />
                                    </p>
                                )}
                            </fieldset>
                        );
                    })}
                </div>

                <div className="grid gap-3 lg:sticky lg:top-24">
                    <figure className="gm-inset overflow-hidden">
                        <figcaption className="border-gm-line bg-gm-deep flex items-center justify-between gap-3 border-b-2 px-3 py-1.5">
                            <span
                                dir="ltr"
                                className="text-gm-ink-dim min-w-0 font-[family-name:var(--font-code)] text-xs [overflow-wrap:anywhere]">
                                {exercise.format === "skill-md"
                                    ? skillPath(live.text, exercise.filename)
                                    : exercise.filename}
                            </span>
                            <span className="text-gm-ink-dim shrink-0 text-xs">{t("builder.preview")}</span>
                        </figcaption>
                        <pre className="gm-scroll max-h-[28rem] overflow-auto p-3.5 font-[family-name:var(--font-code)] text-[0.8rem] leading-relaxed">
                            <code>{live.text}</code>
                        </pre>
                    </figure>
                    {!live.complete && !solved && <p className="text-gm-ink-dim text-sm">{t("builder.unpicked")}</p>}
                    {verdict && verdict.ok && (
                        <p role="status" className="text-gm-lime flex items-center gap-2 text-sm font-bold">
                            <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                            {t("builder.valid")}
                        </p>
                    )}
                    {verdict && !verdict.ok && (
                        <div role="alert" className="bg-gm-deep border-gm-coral-edge rounded-[0.9rem] border-2 p-3">
                            <p className="text-gm-coral flex items-center gap-2 text-sm font-bold">
                                <CircleAlert className="h-4 w-4" aria-hidden="true" />
                                {t("builder.invalid")}
                            </p>
                            <ul className="text-gm-ink mt-2 grid gap-1.5 text-sm">
                                {verdict.issues.map(issue => (
                                    <li key={issue.id + issue.message.en} className="leading-snug">
                                        <RichText text={pick(issue.message)} />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {!solved && (
                        <div>
                            <button
                                type="button"
                                onClick={verify}
                                disabled={!live.complete}
                                className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                                {t("builder.complete")}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </ExerciseFrame>
    );
}
