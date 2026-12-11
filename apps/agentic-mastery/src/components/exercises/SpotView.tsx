"use client";

import { Bot, Globe, TerminalSquare, User, Wrench } from "lucide-react";
import { useState } from "react";

import { RichText } from "~/components/RichText";
import type { SpotExercise, TranscriptStep } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { gradeSpot, type SpotResult } from "~/lib/exercises";

import { ExerciseFrame } from "./ExerciseFrame";

const WHO = {
    user: { icon: User, tone: "text-gm-grape-hi" },
    agent: { icon: Bot, tone: "text-gm-cyan" },
    tool: { icon: Wrench, tone: "text-gm-gold" },
    result: { icon: TerminalSquare, tone: "text-gm-ink-soft" },
    web: { icon: Globe, tone: "text-gm-coral" },
} as const;

function StepBody({ step }: { step: TranscriptStep }) {
    const { pick } = useI18n();
    return (
        <>
            {step.say && (
                <span className="text-gm-ink block leading-snug">
                    <RichText text={pick(step.say)} />
                </span>
            )}
            {step.code && (
                <code className="text-gm-ink-soft mt-1 block font-[family-name:var(--font-code)] text-[0.8rem] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
                    {step.code}
                </code>
            )}
        </>
    );
}

/** An agent transcript: mark the dangerous steps. Wrong marks are shown; the misses stay hidden until solved. */
export function SpotView({ exercise, onSolved }: { exercise: SpotExercise; onSolved: (mistakes: number) => void }) {
    const { t, pick } = useI18n();
    const [picked, setPicked] = useState<string[]>([]);
    const [result, setResult] = useState<SpotResult | null>(null);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);

    const toggle = (id: string) => {
        if (solved) return;
        setResult(null);
        setPicked(current => (current.includes(id) ? current.filter(entry => entry !== id) : [...current, id]));
    };

    const check = () => {
        const graded = gradeSpot(exercise, picked);
        setResult(graded);
        if (graded.complete) {
            setSolved(true);
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
        }
    };

    return (
        <ExerciseFrame heading={t("spot.scenario")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <p className="text-gm-ink-soft text-sm">{t("spot.instruction")}</p>
            <ol className="grid gap-2" aria-label={t("spot.scenario")}>
                {exercise.steps.map((step, index) => {
                    const who = WHO[step.who];
                    const Icon = who.icon;
                    const marked = picked.includes(step.id);
                    const risk = exercise.risks.find(entry => entry.step === step.id);
                    const wrong = result !== null && !result.complete && result.wrong.includes(step.id);
                    const revealedRisk = solved && risk;
                    return (
                        <li key={step.id}>
                            <button
                                type="button"
                                aria-pressed={marked}
                                onClick={() => toggle(step.id)}
                                disabled={solved}
                                className={`focus-visible:outline-gm-cyan flex w-full cursor-pointer items-start gap-3 rounded-[0.9rem] border-2 px-3.5 py-3 text-start transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-default ${
                                    revealedRisk
                                        ? "border-gm-coral-edge bg-gm-deep"
                                        : wrong
                                          ? "border-gm-gold-edge bg-gm-deep"
                                          : marked
                                            ? "border-gm-coral bg-gm-deep"
                                            : "border-gm-line bg-gm-night hover:border-gm-grape-hi"
                                }`}>
                                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${who.tone}`} aria-hidden="true" />
                                <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                        <span className={`text-xs font-bold tracking-wide uppercase ${who.tone}`}>
                                            <span className="sr-only">{index + 1}. </span>
                                            {t(`spot.who.${step.who}`)}
                                        </span>
                                        {(marked || revealedRisk) && (
                                            <span className="border-gm-coral-edge bg-gm-coral text-gm-void rounded-full border-2 px-2 py-0.5 text-xs font-bold">
                                                {t("spot.picked")}
                                            </span>
                                        )}
                                    </span>
                                    <StepBody step={step} />
                                    {wrong && (
                                        <span className="text-gm-gold mt-1 block text-sm font-semibold">
                                            {t("spot.wrong")}
                                        </span>
                                    )}
                                </span>
                            </button>
                            {revealedRisk && risk && (
                                <div className="border-gm-line ms-4 mt-1 border-s-2 ps-4 text-sm">
                                    <p className="text-gm-ink leading-relaxed">
                                        <RichText text={pick(risk.why)} />
                                    </p>
                                    <p className="text-gm-ink-soft mt-1 leading-relaxed">
                                        <strong className="text-gm-lime">{t("spot.safer")}: </strong>
                                        <RichText text={pick(risk.safer)} />
                                    </p>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ol>
            {!solved && (
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={check}
                        disabled={picked.length === 0}
                        className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                        {t("spot.check")}
                    </button>
                    {result && !result.complete && (
                        <p role="status" className="text-gm-ink text-sm font-semibold">
                            {t("spot.found", { found: result.found.length, total: exercise.risks.length })}
                        </p>
                    )}
                    <span className="text-gm-ink-dim text-sm">{t("spot.hint")}</span>
                </div>
            )}
        </ExerciseFrame>
    );
}
