"use client";

import { separator } from "@mastery/i18n/languages";
import { Check, Link2, Unlink } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { RichText } from "~/components/RichText";
import type { MatchExercise } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { matchCorrect, shuffled } from "~/lib/exercises";
import { reveal } from "~/lib/focus";

import { ExerciseFrame } from "./ExerciseFrame";

/**
 * Match concepts to partners: pick one on the left, then its partner on the right. Check keeps the
 * right pairs (locked in green) and releases the wrong ones, which cost a mistake.
 *
 * Every pick disables the button it was made with, so focus is handed on by hand: to the partners
 * after a concept, to the next open concept after a partner, to the first open concept after a check.
 * On a phone, where the two lists are stacked, that also scrolls to the list that is needed next.
 */
export function MatchView({
    exercise,
    seed,
    onSolved,
}: {
    exercise: MatchExercise;
    seed: string;
    onSolved: (mistakes: number) => void;
}) {
    const { t, pick, language } = useI18n();
    const rights = useMemo(
        () =>
            shuffled(
                exercise.pairs.map(pair => pair.id),
                seed,
            ),
        [exercise, seed],
    );
    const [assignment, setAssignment] = useState<Record<string, string>>({});
    const [locked, setLocked] = useState<readonly string[]>([]);
    const [selected, setSelected] = useState<string | null>(null);
    const [mistakes, setMistakes] = useState(0);
    const [released, setReleased] = useState<readonly string[]>([]);
    const [solved, setSolved] = useState(false);
    // How many pairs the last check kept; null while no check result is showing.
    const [kept, setKept] = useState<number | null>(null);
    const root = useRef<HTMLDivElement>(null);
    const rightColumn = useRef<HTMLDivElement>(null);
    const after = useRef<"partners" | "concepts" | null>(null);

    useEffect(() => {
        const step = after.current;
        after.current = null;
        if (!step || !root.current) return;
        if (step === "partners") {
            const partner = root.current.querySelector<HTMLElement>("[data-right]:not(:disabled)");
            // Side by side the partners are in view already; stacked, bring their list up.
            if (window.matchMedia?.("(min-width: 768px)").matches) partner?.focus();
            else reveal(rightColumn.current, partner);
            return;
        }
        const open = root.current.querySelector<HTMLElement>("[data-left][data-open]");
        const target = open ?? root.current.querySelector<HTMLElement>("[data-check]");
        target?.focus();
    }, [selected, assignment, released]);

    const usedRights = new Set(Object.values(assignment));
    const number = (leftId: string) =>
        (exercise.pairs.findIndex(pair => pair.id === leftId) + 1).toLocaleString(language);

    const pickLeft = (id: string) => {
        if (solved || locked.includes(id)) return;
        setReleased([]);
        setKept(null);
        if (selected !== id) after.current = "partners";
        setSelected(current => (current === id ? null : id));
    };
    const pickRight = (rightId: string) => {
        if (solved || selected === null || usedRights.has(rightId)) return;
        setAssignment(current => ({ ...current, [selected]: rightId }));
        setSelected(null);
        after.current = "concepts";
    };
    const unpair = (leftId: string) => {
        if (solved || locked.includes(leftId)) return;
        setAssignment(current => {
            const next = { ...current };
            delete next[leftId];
            return next;
        });
    };

    const check = () => {
        const wrong = Object.entries(assignment).filter(([left, right]) => left !== right && !locked.includes(left));
        const right = Object.keys(assignment).filter(left => assignment[left] === left);
        setLocked(right);
        if (wrong.length === 0 && matchCorrect(exercise, assignment)) {
            setSolved(true);
            onSolved(mistakes);
            return;
        }
        setMistakes(count => count + 1);
        setKept(right.length);
        after.current = "concepts";
        setReleased(wrong.map(([left]) => left));
        setAssignment(Object.fromEntries(right.map(left => [left, left])));
    };

    const paired = Object.keys(assignment).length;
    const total = exercise.pairs.length;
    const ready = paired === total;

    return (
        <ExerciseFrame heading={t("kind.match")} lead={exercise.prompt} solved={solved} explain={exercise.explain}>
            <p className="text-gm-ink-soft text-sm">{t("match.instruction")}</p>
            <div ref={root} className="grid gap-5">
                <div className="grid gap-5 md:grid-cols-2">
                    <div>
                        <h3 className="text-gm-ink-dim mb-2 text-xs font-bold tracking-wide uppercase">
                            {t("match.left")}
                        </h3>
                        <ul className="grid gap-2">
                            {exercise.pairs.map(pair => {
                                const isLocked = locked.includes(pair.id);
                                const isSelected = selected === pair.id;
                                const partner = assignment[pair.id];
                                return (
                                    <li key={pair.id} className="flex items-stretch gap-2">
                                        <button
                                            type="button"
                                            onClick={() => pickLeft(pair.id)}
                                            aria-pressed={isSelected}
                                            data-left=""
                                            data-open={partner || isLocked ? undefined : ""}
                                            disabled={solved || isLocked}
                                            className={`focus-visible:outline-gm-cyan flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-[0.9rem] border-2 px-3 py-2 text-start transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-default ${
                                                isLocked || solved
                                                    ? "border-gm-lime-edge bg-gm-deep"
                                                    : isSelected
                                                      ? "border-gm-cyan bg-gm-deep"
                                                      : released.includes(pair.id)
                                                        ? "border-gm-gold-edge bg-gm-night"
                                                        : "border-gm-line bg-gm-night hover:border-gm-grape-hi"
                                            }`}>
                                            <span className="border-gm-line bg-gm-void text-gm-ink-dim flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold tabular-nums">
                                                {number(pair.id)}
                                            </span>
                                            <span className="text-gm-ink min-w-0 text-sm leading-snug">
                                                <RichText text={pick(pair.left)} />
                                                {/* Words next to the color: which pairs the check kept, which it gave back. */}
                                                {isLocked && !solved && (
                                                    <span className="text-gm-lime mt-0.5 flex items-center gap-1 text-xs font-bold">
                                                        <Check
                                                            className="h-3.5 w-3.5"
                                                            strokeWidth={3.5}
                                                            aria-hidden="true"
                                                        />
                                                        {t("match.locked")}
                                                    </span>
                                                )}
                                                {released.includes(pair.id) && !partner && (
                                                    <span className="text-gm-gold mt-0.5 block text-xs font-bold">
                                                        {t("match.wasWrong")}
                                                    </span>
                                                )}
                                            </span>
                                            {partner && (
                                                <span className="text-gm-cyan ms-auto flex shrink-0 items-center gap-1 text-xs font-bold">
                                                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                    {String.fromCharCode(64 + (rights.indexOf(partner) + 1))}
                                                </span>
                                            )}
                                        </button>
                                        {partner && !isLocked && !solved && (
                                            <button
                                                type="button"
                                                onClick={() => unpair(pair.id)}
                                                aria-label={`${t("match.unmatch")}: ${pick(pair.left)}`}
                                                title={t("match.unmatch")}
                                                className="border-gm-line text-gm-ink-soft hover:border-gm-grape-hi hover:text-gm-ink focus-visible:outline-gm-cyan flex w-11 shrink-0 cursor-pointer items-center justify-center rounded-[0.9rem] border-2 focus-visible:outline-3">
                                                <Unlink className="h-4 w-4" aria-hidden="true" />
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                    <div ref={rightColumn} className="scroll-mt-24">
                        <h3 className="text-gm-ink-dim mb-2 text-xs font-bold tracking-wide uppercase">
                            {t("match.right")}
                        </h3>
                        <ul className="grid gap-2">
                            {rights.map((rightId, index) => {
                                const pair = exercise.pairs.find(entry => entry.id === rightId)!;
                                const taken = usedRights.has(rightId);
                                const lockedRight = locked.includes(rightId) || solved;
                                return (
                                    <li key={rightId}>
                                        <button
                                            type="button"
                                            onClick={() => pickRight(rightId)}
                                            data-right=""
                                            disabled={solved || taken || selected === null}
                                            className={`focus-visible:outline-gm-cyan flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[0.9rem] border-2 px-3 py-2 text-start transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-default ${
                                                lockedRight
                                                    ? "border-gm-lime-edge bg-gm-deep"
                                                    : taken
                                                      ? "border-gm-line bg-gm-deep opacity-70"
                                                      : selected !== null
                                                        ? "border-gm-cyan-edge bg-gm-night hover:border-gm-cyan"
                                                        : "border-gm-line bg-gm-night"
                                            }`}>
                                            <span className="border-gm-line bg-gm-void text-gm-ink-dim flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold">
                                                {String.fromCharCode(65 + index)}
                                            </span>
                                            <span className="text-gm-ink min-w-0 text-sm leading-snug">
                                                <RichText text={pick(pair.right)} />
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>
                {!solved && (
                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={check}
                            data-check=""
                            disabled={!ready}
                            className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                            {t("exercise.check")}
                        </button>
                        <p role="status" className="text-sm">
                            {kept !== null ? (
                                <span className="text-gm-ink font-semibold">
                                    {t("match.checked", { right: kept, total })}
                                </span>
                            ) : (
                                <span className="text-gm-ink-dim">
                                    {t("match.pairs", { count: paired, total })}
                                    {selected !== null && `${separator(language)}${t("match.chosen")}: ${number(selected)}`}
                                </span>
                            )}
                        </p>
                    </div>
                )}
            </div>
        </ExerciseFrame>
    );
}
