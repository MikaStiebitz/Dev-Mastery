import {
    BookOpen,
    GitCompareArrows,
    ListOrdered,
    PencilLine,
    ShieldAlert,
    Blocks,
    CircleHelp,
    FileDiff,
    type LucideIcon,
} from "lucide-react";

import type { LevelContent } from "~/content/types";

/** The label key of a level's kind: a lesson, a quiz or the exercise's own type. */
export type KindKey = "lesson" | "quiz" | "rewrite" | "builder" | "spot" | "diff" | "order" | "match";

export function kindKey(level: LevelContent): KindKey {
    return level.kind === "exercise" ? level.exercise.kind : level.kind;
}

export const KIND_ICONS: Record<KindKey, LucideIcon> = {
    lesson: BookOpen,
    quiz: CircleHelp,
    rewrite: PencilLine,
    builder: Blocks,
    spot: ShieldAlert,
    diff: FileDiff,
    order: ListOrdered,
    match: GitCompareArrows,
};

/** Rough reading/doing time, from the amount of content, for "About n min". */
export function estimateMinutes(level: LevelContent): number {
    if (level.kind === "lesson") {
        const words = JSON.stringify(level.blocks).length / 6;
        return Math.max(2, Math.min(8, Math.round(words / 160)));
    }
    if (level.kind === "quiz") return Math.max(2, Math.round(level.questions.length * 0.6));
    return 4;
}
