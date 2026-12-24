"use client";

import { ArrowDown, ArrowUp, Check } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { RichText } from "~/components/RichText";
import type { OrderExercise } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { orderCorrect, orderFits, orderPlaced, shuffled } from "~/lib/exercises";

import { ExerciseFrame } from "./ExerciseFrame";

/** Put the steps in order with move buttons (keyboard and touch friendly; no drag needed). */
export function OrderView({
    exercise,
    seed,
    onSolved,
}: {
    exercise: OrderExercise;
    seed: string;
    onSolved: (mistakes: number) => void;
}) {
    const { t, pick, language } = useI18n();
    const start = useMemo(
        () =>
            shuffled(
                exercise.items.map(item => item.id),
                seed,
            ),
        [exercise, seed],
    );
    const [ids, setIds] = useState<string[]>(start);
    const [mistakes, setMistakes] = useState(0);
    const [placed, setPlaced] = useState<number | null>(null);
    const [solved, setSolved] = useState(false);
    const [live, setLive] = useState("");
    const list = useRef<HTMLOListElement>(null);
    // The button that was pressed, to find again once its row has moved.
    const moved = useRef<{ id: string; delta: -1 | 1 } | null>(null);

    // A moved row takes its buttons along, and at the top or bottom the pressed one turns disabled.
    // Keep the keyboard on that row: same direction if it can go further, the other one if not.
    useEffect(() => {
        const last = moved.current;
        moved.current = null;
        if (!last) return;
        const row = list.current?.querySelector(`[data-item="${CSS.escape(last.id)}"]`);
        const same = row?.querySelector<HTMLButtonElement>(`[data-move="${last.delta}"]`);
        const other = row?.querySelector<HTMLButtonElement>(`[data-move="${-last.delta}"]`);
        (same && !same.disabled ? same : other)?.focus();
    }, [ids]);

    const move = (index: number, delta: -1 | 1) => {
        const target = index + delta;
        if (solved || target < 0 || target >= ids.length) return;
        const next = [...ids];
        [next[index], next[target]] = [next[target]!, next[index]!];
        moved.current = { id: ids[index]!, delta };
        setIds(next);
        setPlaced(null);
        setLive(t("order.position", { index: target + 1, count: ids.length }));
    };

    const check = () => {
        if (orderCorrect(exercise, ids)) {
            setSolved(true);
            setPlaced(exercise.items.length);
            onSolved(mistakes);
        } else {
            setMistakes(count => count + 1);
            setPlaced(orderPlaced(exercise, ids));
        }
    };

    return (
        <ExerciseFrame heading={t("kind.order")} lead={exercise.prompt} solved={solved} explain={exercise.explain}>
            <p className="text-gm-ink-soft text-sm">{t("order.instruction")}</p>
            <ol ref={list} className="grid gap-2">
                {ids.map((id, index) => {
                    const item = exercise.items.find(entry => entry.id === id)!;
                    const right = placed !== null && orderFits(exercise, index, id);
                    return (
                        <li
                            key={id}
                            data-item={id}
                            className={`flex items-center gap-3 rounded-[0.9rem] border-2 py-2 ps-3 pe-2 ${
                                solved || right ? "border-gm-lime-edge bg-gm-deep" : "border-gm-line bg-gm-night"
                            }`}>
                            <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold tabular-nums ${
                                    right
                                        ? "border-gm-lime-edge bg-gm-lime text-gm-void"
                                        : "border-gm-line bg-gm-void text-gm-ink-dim"
                                }`}>
                                {(index + 1).toLocaleString(language)}
                            </span>
                            <span className="text-gm-ink min-w-0 flex-1 leading-snug">
                                <RichText text={pick(item.text)} />
                                {/* Not by the green border alone: a tick and words for who cannot see the color. */}
                                {right && !solved && (
                                    <span className="text-gm-lime mt-0.5 flex items-center gap-1 text-xs font-bold">
                                        <Check className="h-3.5 w-3.5" strokeWidth={3.5} aria-hidden="true" />
                                        {t("order.right")}
                                    </span>
                                )}
                            </span>
                            {!solved && (
                                <span className="flex shrink-0 gap-1">
                                    <button
                                        type="button"
                                        onClick={() => move(index, -1)}
                                        data-move="-1"
                                        disabled={index === 0}
                                        aria-label={`${t("order.up")}: ${pick(item.text)}`}
                                        className="border-gm-line text-gm-ink hover:border-gm-grape-hi focus-visible:outline-gm-cyan flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 focus-visible:outline-3 disabled:cursor-not-allowed disabled:opacity-35">
                                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => move(index, 1)}
                                        data-move="1"
                                        disabled={index === ids.length - 1}
                                        aria-label={`${t("order.down")}: ${pick(item.text)}`}
                                        className="border-gm-line text-gm-ink hover:border-gm-grape-hi focus-visible:outline-gm-cyan flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 focus-visible:outline-3 disabled:cursor-not-allowed disabled:opacity-35">
                                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>
            <p className="sr-only" aria-live="polite">
                {live}
            </p>
            {!solved && (
                <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={check} className="btn-arcade btn-arcade-cyan btn-arcade-sm">
                        {t("exercise.check")}
                    </button>
                    {placed !== null && (
                        <p role="status" className="text-gm-ink text-sm font-semibold">
                            {t("order.placed", { count: placed, total: exercise.items.length })}
                        </p>
                    )}
                </div>
            )}
        </ExerciseFrame>
    );
}
