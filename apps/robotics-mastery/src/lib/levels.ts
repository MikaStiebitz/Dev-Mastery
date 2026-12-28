import {
    Activity,
    Route,
    BookOpen,
    Calculator,
    CircleHelp,
    CircuitBoard,
    Crosshair,
    GitCompareArrows,
    Gauge,
    ListOrdered,
    Move3d,
    Navigation,
    ToggleLeft,
    Waves,
    Bot,
    type LucideIcon,
} from "lucide-react";

import type { LevelContent } from "~/content/types";

/** The label key of a level's kind: a lesson, a quiz or the exercise's own type. */
export type KindKey =
    | "lesson"
    | "quiz"
    | "numeric"
    | "circuit"
    | "pwm"
    | "hbridge"
    | "frame"
    | "arm-fk"
    | "arm-ik"
    | "diffdrive"
    | "pid"
    | "filter"
    | "order"
    | "match"
    | "astar";

export function kindKey(level: LevelContent): KindKey {
    if (level.kind !== "exercise") return level.kind;
    const exercise = level.exercise;
    if (exercise.kind === "arm") return exercise.input === "sliders" ? "arm-fk" : "arm-ik";
    return exercise.kind;
}

export const KIND_ICONS: Record<KindKey, LucideIcon> = {
    lesson: BookOpen,
    quiz: CircleHelp,
    numeric: Calculator,
    circuit: CircuitBoard,
    pwm: Waves,
    hbridge: ToggleLeft,
    frame: Move3d,
    "arm-fk": Bot,
    "arm-ik": Crosshair,
    diffdrive: Navigation,
    pid: Gauge,
    filter: Activity,
    order: ListOrdered,
    match: GitCompareArrows,
    astar: Route,
};


/** What is no reading of its own: notes for translators, a value in other notations, comments that stand in the code. */
const NOT_READ = new Set(["context", "same", "es", "pt-BR", "tr", "comments"]);

/** Rough reading/doing time, from the amount of content, for "About n min". The same in every language. */
export function estimateMinutes(level: LevelContent): number {
    if (level.kind === "lesson") {
        const read = JSON.stringify(level.blocks, (key, value) => (NOT_READ.has(key) ? undefined : value));
        const words = read.length / 6;
        const demos = level.blocks.filter(block => block.type === "demo").length;
        return Math.max(3, Math.min(12, Math.round(words / 160) + demos * 2));
    }
    if (level.kind === "quiz") return Math.max(2, Math.round(level.questions.length * 0.8));
    const kind = level.exercise.kind;
    return kind === "pid" || kind === "diffdrive" || kind === "arm" ? 8 : kind === "numeric" || kind === "astar" ? 6 : 5;
}
