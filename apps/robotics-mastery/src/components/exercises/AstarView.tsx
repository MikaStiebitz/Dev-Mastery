"use client";

import { useState } from "react";

import type { AstarExercise, GridCell } from "~/content/types";
import { useI18n } from "~/contexts/LanguageContext";
import { astarChoice, astarExpand, astarPath, astarStart } from "~/lib/exercises";

import { ExerciseFrame } from "./ExerciseFrame";

/** Run A* by hand on a grid: click the open cell it expands next, until the goal. */
export function AstarView({ exercise, onSolved }: { exercise: AstarExercise; onSolved: (mistakes: number) => void }) {
    const { t } = useI18n();
    const [state, setState] = useState(() => astarStart(exercise));
    const [mistakes, setMistakes] = useState(0);
    const [message, setMessage] = useState("");
    const path = new Set(astarPath(exercise, state));
    const isAt = (cell: GridCell, x: number, y: number) => cell[0] === x && cell[1] === y;

    const pickCell = (x: number, y: number) => {
        const { g, h, f, ok } = astarChoice(exercise, state, [x, y]);
        if (!ok) {
            setMistakes(count => count + 1);
            setMessage(t("astar.wrong", { g, h, f }));
            return;
        }
        const next = astarExpand(exercise, state, [x, y]);
        setState(next);
        if (next.done) {
            setMessage("");
            onSolved(mistakes);
        } else setMessage(t("astar.right", { g, h, f }));
    };

    return (
        <ExerciseFrame
            heading={t("kind.astar")}
            lead={exercise.scenario}
            solved={state.done}
            explain={exercise.explain}>
            <p className="text-gm-ink-soft text-sm">
                {t("astar.instruction")}{" "}
                {t("astar.positions", {
                    sx: exercise.start[0] + 1,
                    sy: exercise.start[1] + 1,
                    gx: exercise.goal[0] + 1,
                    gy: exercise.goal[1] + 1,
                })}
            </p>
            <div
                dir="ltr"
                role="group"
                aria-label={t("astar.gridLabel")}
                className="mx-auto grid w-full max-w-sm gap-1"
                style={{ gridTemplateColumns: `repeat(${exercise.cols}, minmax(0, 1fr))` }}>
                {Array.from({ length: exercise.rows * exercise.cols }, (_, index) => {
                    const x = index % exercise.cols;
                    const y = Math.floor(index / exercise.cols);
                    const key = `${x},${y}`;
                    const at = { x: x + 1, y: y + 1 };
                    const wall = exercise.walls.some(cell => isAt(cell, x, y));
                    const open = state.open.has(key);
                    const closed = state.closed.has(key);
                    const mark = isAt(exercise.start, x, y) ? "S" : isAt(exercise.goal, x, y) ? "G" : "";
                    const shape =
                        "flex aspect-square flex-col items-center justify-center rounded-lg border-2 font-[family-name:var(--font-code)] text-sm leading-tight font-bold tabular-nums";
                    const content = (
                        <>
                            {mark && <span>{mark}</span>}
                            {closed && !mark && <span aria-hidden="true">✓</span>}
                            {open && !state.done && <span>g{state.g.get(key)}</span>}
                        </>
                    );
                    const pickable = open && !state.done;
                    const tone = pickable
                        ? "border-gm-cyan bg-gm-deep text-gm-ink hover:border-gm-grape-hi cursor-pointer"
                        : wall
                          ? "border-gm-line bg-gm-line"
                          : path.has(key)
                            ? "border-gm-lime-edge bg-gm-deep text-gm-lime"
                            : closed
                              ? "border-gm-grape-hi bg-gm-night text-gm-ink"
                              : "border-gm-line bg-gm-void text-gm-ink-dim";
                    const label = wall
                        ? t("astar.wall", at)
                        : closed
                          ? t("astar.closed", at)
                          : open
                            ? t("astar.open", { ...at, g: state.g.get(key)! })
                            : t("astar.free", at);
                    // Every cell stays a button, so the keyboard focus is not lost when one is expanded.
                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={pickable ? () => pickCell(x, y) : undefined}
                            aria-disabled={!pickable}
                            aria-label={mark ? `${label} (${mark})` : label}
                            className={`${shape} ${tone} focus-visible:outline-gm-cyan focus-visible:outline-3`}>
                            {content}
                        </button>
                    );
                })}
            </div>
            <p className="text-gm-ink-dim text-sm">
                {t("astar.legend")} {t("astar.count", { count: state.closed.size })}
            </p>
            <p role="status" className="text-gm-ink min-h-5 text-sm font-semibold">
                {state.done ? t("astar.path", { steps: path.size - 1 }) : message}
            </p>
            {!state.done && mistakes > 0 && (
                <p className="text-gm-ink-dim text-sm">{t("exercise.attempts", { count: mistakes })}</p>
            )}
        </ExerciseFrame>
    );
}
