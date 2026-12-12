"use client";

import { Check, Circle, Lightbulb, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Workbench } from "~/components/net/Workbench";
import { RichText } from "~/components/RichText";
import type { LabExercise } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { buildNetwork } from "~/lib/net/scenario";

import { ExerciseFrame } from "./ExerciseFrame";

/**
 * A hands-on lab: the network, a console per device and the goals, checked live after every
 * command. Hints cost a star step each, like a mistake; solving needs only the goals.
 */
export function LabView({ exercise, onSolved }: { exercise: LabExercise; onSolved: (mistakes: number) => void }) {
    const { t, pick } = useI18n();
    const [run, setRun] = useState(0);
    const network = useMemo(() => buildNetwork(exercise.network), [exercise, run]);
    const [version, setVersion] = useState(0);
    const [hints, setHints] = useState(0);
    const [solved, setSolved] = useState(false);

    // eslint-disable-next-line react-hooks/exhaustive-deps -- `version` stands for the network's mutable state.
    const done = useMemo(() => exercise.goals.map(goal => goal.check(network)), [exercise, network, version]);
    const all = done.every(Boolean);

    useEffect(() => {
        if (all && !solved) {
            setSolved(true);
            onSolved(hints);
        }
    }, [all, solved, hints, onSolved]);

    const count = done.filter(Boolean).length;

    return (
        <ExerciseFrame heading={t("kind.lab")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <div className="grid gap-5 xl:grid-cols-[1fr_19rem] xl:items-start">
                <Workbench
                    key={run}
                    network={network}
                    version={version}
                    onChange={() => setVersion(value => value + 1)}
                    focus={exercise.focus}
                />
                <aside className="grid gap-4 xl:sticky xl:top-24">
                    <section className="gm-inset p-4" aria-labelledby="lab-goals">
                        <h3 id="lab-goals" className="text-gm-ink flex items-baseline justify-between gap-2 font-bold">
                            {t("lab.goals")}
                            <span className="text-gm-ink-dim text-sm font-semibold tabular-nums">
                                {t("lab.goalCount", { count, total: done.length })}
                            </span>
                        </h3>
                        <ul className="mt-3 grid gap-2.5" aria-live="polite">
                            {exercise.goals.map((goal, index) => (
                                <li key={goal.id} className="flex gap-2.5 text-sm leading-snug">
                                    {done[index] ? (
                                        <Check className="text-gm-lime mt-0.5 h-4 w-4 shrink-0" strokeWidth={3} aria-hidden="true" />
                                    ) : (
                                        <Circle className="text-gm-ink-dim mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                    )}
                                    <span className={done[index] ? "text-gm-ink" : "text-gm-ink-soft"}>
                                        <span className="sr-only">{done[index] ? t("lab.goalDone") : t("lab.goalOpen")}: </span>
                                        <RichText text={pick(goal.text)} />
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                    {exercise.hints.length > 0 && (
                        <section className="gm-inset p-4" aria-labelledby="lab-hints">
                            <h3 id="lab-hints" className="text-gm-ink font-bold">
                                {t("lab.hints")}
                            </h3>
                            {hints > 0 && (
                                <ol className="mt-3 grid gap-2.5">
                                    {exercise.hints.slice(0, hints).map((hint, index) => (
                                        <li key={index} className="text-gm-ink-soft text-sm leading-snug">
                                            <RichText text={pick(hint)} />
                                        </li>
                                    ))}
                                </ol>
                            )}
                            {hints < exercise.hints.length && (
                                <button
                                    type="button"
                                    onClick={() => setHints(value => value + 1)}
                                    className="btn-arcade btn-arcade-night btn-arcade-sm mt-3">
                                    <Lightbulb className="h-4 w-4" aria-hidden="true" />
                                    {hints === 0 ? t("lab.hint") : t("lab.nextHint")}
                                </button>
                            )}
                            {!solved && <p className="text-gm-ink-dim mt-2 text-xs">{t("lab.hintCost")}</p>}
                        </section>
                    )}
                    <button
                        type="button"
                        onClick={() => {
                            setRun(value => value + 1);
                            setVersion(0);
                        }}
                        className="btn-arcade btn-arcade-night btn-arcade-sm justify-self-start">
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t("lab.reset")}
                    </button>
                    {!solved && <p className="text-gm-ink-dim text-xs leading-snug">{t("lab.volatile")}</p>}
                </aside>
            </div>
        </ExerciseFrame>
    );
}
