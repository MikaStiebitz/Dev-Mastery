"use client";

import { Flag } from "lucide-react";
import { useState } from "react";

import { RichText } from "~/components/RichText";
import type { DiffExercise, DiffLine } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { gradeDiff, type DiffResult } from "~/lib/exercises";

import { ExerciseFrame } from "./ExerciseFrame";

const KIND = {
    add: { sign: "+", row: "bg-gm-lime/10", tone: "text-gm-lime" },
    del: { sign: "-", row: "bg-gm-coral/10", tone: "text-gm-coral" },
    ctx: { sign: " ", row: "", tone: "text-gm-ink-dim" },
} as const;

/** A code change to review: mark the lines you would not merge. Wrong marks are shown; misses stay hidden. */
export function DiffView({ exercise, onSolved }: { exercise: DiffExercise; onSolved: (mistakes: number) => void }) {
    const { t, pick } = useI18n();
    const [picked, setPicked] = useState<string[]>([]);
    const [result, setResult] = useState<DiffResult | null>(null);
    const [mistakes, setMistakes] = useState(0);
    const [solved, setSolved] = useState(false);

    const toggle = (id: string) => {
        if (solved) return;
        setResult(null);
        setPicked(current => (current.includes(id) ? current.filter(entry => entry !== id) : [...current, id]));
    };

    const check = () => {
        const graded = gradeDiff(exercise, picked);
        setResult(graded);
        if (graded.complete) {
            setSolved(true);
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
        }
    };

    /** 1-based number of the finding a line belongs to, shown once solved. */
    const findingOf = (line: DiffLine) => exercise.findings.findIndex(finding => finding.lines.includes(line.id)) + 1;

    return (
        <ExerciseFrame heading={t("spot.scenario")} lead={exercise.scenario} solved={solved} explain={exercise.explain}>
            <p className="text-gm-ink-soft text-sm">{t("diff.instruction")}</p>
            <figure className="gm-inset overflow-hidden" dir="ltr">
                <figcaption className="border-gm-line bg-gm-deep text-gm-ink-dim border-b-2 px-3 py-2 font-[family-name:var(--font-code)] text-xs [overflow-wrap:anywhere]">
                    {exercise.file}
                </figcaption>
                <ol aria-label={exercise.file}>
                    {exercise.lines.map(line => {
                        const kind = KIND[line.kind];
                        const marked = picked.includes(line.id);
                        const wrong = result !== null && !result.complete && result.wrong.includes(line.id);
                        const number = solved ? findingOf(line) : 0;
                        return (
                            <li key={line.id}>
                                <button
                                    type="button"
                                    aria-pressed={marked}
                                    onClick={() => toggle(line.id)}
                                    disabled={solved}
                                    className={`focus-visible:outline-gm-cyan flex min-h-10 w-full cursor-pointer items-start gap-2 border-2 px-2 py-1.5 text-start font-[family-name:var(--font-code)] text-[0.78rem] leading-relaxed focus-visible:outline-3 focus-visible:-outline-offset-4 disabled:cursor-default sm:text-[0.84rem] ${
                                        wrong
                                            ? "border-gm-gold bg-gm-deep"
                                            : marked || number > 0
                                              ? "border-gm-coral bg-gm-deep"
                                              : `border-transparent ${kind.row} hover:bg-gm-deep`
                                    }`}>
                                    <span className={`w-3 shrink-0 select-none ${kind.tone}`} aria-hidden="true">
                                        {kind.sign}
                                    </span>
                                    {line.kind !== "ctx" && (
                                        <span className="sr-only">
                                            {t(line.kind === "add" ? "diff.added" : "diff.removed")}:
                                        </span>
                                    )}
                                    <code
                                        className={`min-w-0 flex-1 [overflow-wrap:anywhere] whitespace-pre-wrap ${
                                            line.kind === "ctx" ? "text-gm-ink-soft" : "text-gm-ink"
                                        }`}>
                                        {line.code}
                                    </code>
                                    {number > 0 ? (
                                        <span className="border-gm-coral-edge bg-gm-coral text-gm-void flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border-2 px-1 text-[0.7rem] font-bold">
                                            {number}
                                        </span>
                                    ) : (
                                        marked && (
                                            <Flag
                                                className={`mt-0.5 h-4 w-4 shrink-0 ${wrong ? "text-gm-gold" : "text-gm-coral"}`}
                                                aria-hidden="true"
                                            />
                                        )
                                    )}
                                    {wrong && <span className="sr-only">{t("diff.wrong")}</span>}
                                </button>
                            </li>
                        );
                    })}
                </ol>
            </figure>

            {solved ? (
                <ol className="grid gap-3">
                    {exercise.findings.map((finding, index) => (
                        <li key={index} className="flex gap-3">
                            <span
                                className="border-gm-coral-edge bg-gm-coral text-gm-void mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold"
                                aria-hidden="true">
                                {index + 1}
                            </span>
                            <div className="min-w-0 flex-1 text-sm">
                                <p className="text-gm-ink leading-relaxed">
                                    <RichText text={pick(finding.why)} />
                                </p>
                                <p className="text-gm-ink-soft mt-1 leading-relaxed">
                                    <strong className="text-gm-lime">{t("diff.better")}: </strong>
                                    <RichText text={pick(finding.safer)} />
                                </p>
                            </div>
                        </li>
                    ))}
                </ol>
            ) : (
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={check}
                        disabled={picked.length === 0}
                        className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                        {t("diff.check")}
                    </button>
                    {result && !result.complete && (
                        <p role="status" className="text-gm-ink text-sm font-semibold">
                            {t("diff.found", { found: result.found.length, total: exercise.findings.length })}
                            {result.wrong.length > 0 && ` · ${t("diff.wrongCount", { count: result.wrong.length })}`}
                        </p>
                    )}
                    <span className="text-gm-ink-dim text-sm">{t("diff.hint")}</span>
                </div>
            )}
        </ExerciseFrame>
    );
}
