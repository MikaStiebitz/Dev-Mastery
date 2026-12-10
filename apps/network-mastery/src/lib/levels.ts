import {
    Binary,
    BookOpen,
    CircleHelp,
    GitCompareArrows,
    GitFork,
    ListOrdered,
    Network,
    PencilLine,
    Route,
    SplitSquareHorizontal,
    Terminal,
    type LucideIcon,
} from "lucide-react";

import type { LevelContent } from "~/content/types";

/** The label key of a level's kind: a lesson, a quiz or the exercise's own type. */
export type KindKey = "lesson" | "quiz" | "lab" | "subnet" | "binary" | "fill" | "vlsm" | "lpm" | "stp" | "order" | "match";

export function kindKey(level: LevelContent): KindKey {
    if (level.kind !== "exercise") return level.kind;
    return level.exercise.kind;
}

export const KIND_ICONS: Record<KindKey, LucideIcon> = {
    lesson: BookOpen,
    quiz: CircleHelp,
    lab: Terminal,
    subnet: Network,
    binary: Binary,
    fill: PencilLine,
    vlsm: SplitSquareHorizontal,
    lpm: Route,
    stp: GitFork,
    order: ListOrdered,
    match: GitCompareArrows,
};

/** Rough reading/doing time, from the amount of content, for "About n min". */
export function estimateMinutes(level: LevelContent): number {
    if (level.kind === "lesson") {
        const words = JSON.stringify(level.blocks).length / 6;
        const demos = level.blocks.filter(block => block.type === "demo").length;
        return Math.max(3, Math.min(12, Math.round(words / 160) + demos * 2));
    }
    if (level.kind === "quiz") return Math.max(2, Math.round(level.questions.length * 0.8));
    const exercise = level.exercise;
    if (exercise.kind === "lab") return Math.max(6, Math.min(20, 4 + exercise.goals.length * 2));
    if (exercise.kind === "subnet") return Math.max(4, exercise.rounds * 2);
    if (exercise.kind === "vlsm") return 8;
    return 5;
}
