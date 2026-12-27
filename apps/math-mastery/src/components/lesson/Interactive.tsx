"use client";

import { separator } from "@mastery/i18n/languages";
import { ArrowDown, Check, ListChecks, RotateCcw, X } from "lucide-react";
import { useState } from "react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";
import { isLocalized, type QuickCheck, type Sim, type WorkedExample } from "~/content/types";

/**
 * A worked example that is read one step at a time: the next step appears on a click, so there is a
 * moment to think "what would I do now?" before reading on.
 */
export function StepExample({ example }: { example: WorkedExample }) {
    const { t, pick, count } = useI18n();
    const [shown, setShown] = useState(1);
    const total = example.steps.length;
    const all = shown >= total;
    return (
        <section className="border-gm-grape-edge bg-gm-night/60 flex flex-col gap-3 rounded-[0.85rem] border-2 p-4">
            <h3 className="text-gm-grape-hi text-sm font-bold">
                <RichText text={pick(example.title)} />
            </h3>
            <ol className="flex flex-col gap-2" aria-live="polite">
                {example.steps.slice(0, shown).map((step, index) => (
                    <li key={index} className="step-in flex gap-3">
                        <span
                            aria-hidden="true"
                            className="bg-gm-grape text-gm-ink mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums">
                            {count(index + 1)}
                        </span>
                        <span className="text-gm-ink-soft text-[0.95rem] leading-relaxed">
                            <RichText text={pick(step)} />
                        </span>
                    </li>
                ))}
            </ol>
            {total > 1 && (
                <div className="flex flex-wrap items-center gap-3">
                    {!all && (
                        <button
                            type="button"
                            className="btn-arcade btn-arcade-night btn-arcade-sm"
                            onClick={() => setShown(shown + 1)}>
                            <ArrowDown className="h-4 w-4" aria-hidden="true" />
                            {t("example.next")}
                        </button>
                    )}
                    {!all && shown < total - 1 && (
                        <button
                            type="button"
                            className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-1.5 rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
                            onClick={() => setShown(total)}>
                            <ListChecks className="h-4 w-4" aria-hidden="true" />
                            {t("example.all")}
                        </button>
                    )}
                    <span className="text-gm-ink-dim text-xs tabular-nums">
                        {t("example.progress", { n: Math.min(shown, total), total })}
                    </span>
                </div>
            )}
        </section>
    );
}

/** A question inside the lesson. Every option answers back; a wrong pick can be tried again. */
export function QuickCheckView({ check, number }: { check: QuickCheck; number?: number }) {
    const { t, pick, count } = useI18n();
    const [picked, setPicked] = useState<number | null>(null);
    const chosen = picked === null ? null : check.options[picked];
    const solved = chosen?.correct === true;
    return (
        <section className="border-gm-line bg-gm-night/60 flex flex-col gap-3 rounded-[0.85rem] border-2 p-4">
            <h3 className="text-gm-ink text-[0.98rem] leading-relaxed font-semibold">
                {number !== undefined && <span className="text-gm-cyan tabular-nums">{count(number)}. </span>}
                <RichText text={pick(check.question)} />
            </h3>
            <div className="flex flex-col gap-2">
                {check.options.map((option, index) => {
                    const isPicked = picked === index;
                    const state = !isPicked
                        ? "border-gm-line bg-gm-void hover:border-gm-cyan"
                        : option.correct
                          ? "border-gm-lime bg-gm-lime/10"
                          : "border-gm-coral bg-gm-coral/10";
                    return (
                        <button
                            key={index}
                            type="button"
                            aria-pressed={isPicked}
                            disabled={solved && !isPicked}
                            onClick={() => setPicked(index)}
                            className={`${state} text-gm-ink-soft focus-visible:outline-gm-cyan flex items-center gap-3 rounded-[0.7rem] border-2 px-3 py-2 text-start text-[0.95rem] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50`}>
                            <span
                                aria-hidden="true"
                                className="border-gm-line text-gm-ink-dim flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold">
                                {isPicked ? (
                                    option.correct ? (
                                        <Check className="text-gm-lime h-3.5 w-3.5" />
                                    ) : (
                                        <X className="text-gm-coral h-3.5 w-3.5" />
                                    )
                                ) : (
                                    String.fromCharCode(65 + index)
                                )}
                            </span>
                            <span>
                                <RichText text={isLocalized(option.label) ? pick(option.label) : option.label} />
                            </span>
                        </button>
                    );
                })}
            </div>
            <p aria-live="polite" className="text-sm leading-relaxed">
                {chosen && (
                    <>
                        <strong className={solved ? "text-gm-lime" : "text-gm-coral"}>
                            {solved ? t("check.right") : t("check.wrong")}{" "}
                        </strong>
                        <span className="text-gm-ink-soft">
                            <RichText text={pick(chosen.why)} />
                        </span>
                    </>
                )}
            </p>
        </section>
    );
}

interface Outcome {
    label: string;
    /** The probability the experiment should approach. */
    p: number;
}

const DIE: readonly Outcome[] = [1, 2, 3, 4, 5, 6].map(face => ({ label: String(face), p: 1 / 6 }));
const TWO_DICE: readonly Outcome[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(sum => ({
    label: String(sum),
    p: (6 - Math.abs(sum - 7)) / 36,
}));

function draw(kind: Sim["kind"]): number {
    const die = () => Math.floor(Math.random() * 6);
    if (kind === "coin") return Math.random() < 0.5 ? 0 : 1;
    if (kind === "die") return die();
    return die() + die();
}

/**
 * A chance experiment to repeat: a few throws scatter, many settle near the probability (the line on
 * each bar). This is the law of large numbers to watch, not to believe.
 */
export function SimView({ sim }: { sim: Sim }) {
    const { t, pick, language } = useI18n();
    const outcomes: readonly Outcome[] =
        sim.kind === "coin"
            ? [
                  { label: t("sim.heads"), p: 0.5 },
                  { label: t("sim.tails"), p: 0.5 },
              ]
            : sim.kind === "die"
              ? DIE
              : TWO_DICE;
    const [counts, setCounts] = useState<readonly number[]>(() => outcomes.map(() => 0));
    const total = counts.reduce((sum, count) => sum + count, 0);
    const top = Math.max(...outcomes.map(outcome => outcome.p)) * 1.6;
    const percent = (value: number) => {
        const shown = Number((value * 100).toFixed(1)).toLocaleString(language, { minimumFractionDigits: 1 });
        return t("sim.percent", { value: shown });
    };

    const run = (times: number) => {
        const next = [...counts];
        for (let index = 0; index < times; index++) next[draw(sim.kind)]! += 1;
        setCounts(next);
    };

    return (
        <figure className="border-gm-grape-edge bg-gm-night/60 mx-auto flex w-full max-w-2xl flex-col gap-4 rounded-[1rem] border-2 p-3 sm:p-4">
            <figcaption className="text-gm-ink-soft text-sm leading-relaxed">
                <RichText text={pick(sim.caption)} />
            </figcaption>
            <div dir="ltr" className="flex h-44 items-end gap-1.5 sm:gap-2" role="img" aria-label={t("sim.chart")}>
                {outcomes.map((outcome, index) => {
                    const share = total ? counts[index]! / total : 0;
                    return (
                        <div key={outcome.label} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1">
                            <span className="text-gm-ink-dim text-[0.65rem] tabular-nums sm:text-xs">
                                {total ? percent(share) : "–"}
                            </span>
                            <div className="bg-gm-void border-gm-line relative w-full flex-1 overflow-hidden rounded-md border-2">
                                <div
                                    className="bg-gm-cyan absolute inset-x-0 bottom-0 transition-[height] duration-200 motion-reduce:transition-none"
                                    style={{ height: `${Math.min(100, (share / top) * 100)}%` }}
                                />
                                <div
                                    className="border-gm-coral absolute inset-x-0 border-t-2 border-dashed"
                                    style={{ bottom: `${(outcome.p / top) * 100}%` }}
                                />
                            </div>
                            <span className="text-gm-ink text-xs font-bold sm:text-sm">{outcome.label}</span>
                        </div>
                    );
                })}
            </div>
            <p className="text-gm-ink-dim text-xs" aria-live="polite">
                {t("sim.total", { n: total })}
                {separator(language)}
                <span className="text-gm-coral">- - -</span> {t("sim.expected")}
            </p>
            <div className="flex flex-wrap items-center gap-2">
                {[1, 10, 100, 1000].map(times => (
                    <button
                        key={times}
                        type="button"
                        className="btn-arcade btn-arcade-night btn-arcade-sm"
                        onClick={() => run(times)}>
                        {t("sim.run", { n: times })}
                    </button>
                ))}
                <button
                    type="button"
                    disabled={total === 0}
                    onClick={() => setCounts(outcomes.map(() => 0))}
                    className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan inline-flex items-center gap-1.5 rounded px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40">
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    {t("sim.reset")}
                </button>
            </div>
        </figure>
    );
}
