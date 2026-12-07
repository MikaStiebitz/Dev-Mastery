import { CircleHelp, Send, type LucideIcon } from "lucide-react";

import type { LevelDef } from "~/content/types";

/** The label key of a level's kind: a task on the simulated server or a quiz. */
export type KindKey = "challenge" | "quiz";

export function kindKey(level: LevelDef): KindKey {
    return level.kind;
}

export const KIND_ICONS: Record<KindKey, LucideIcon> = {
    challenge: Send,
    quiz: CircleHelp,
};

/** Rough time for "About n min": reading plus the requests. */
export function estimateMinutes(level: LevelDef): number {
    const words = JSON.stringify(level.lesson).length / 6;
    const reading = Math.max(1, Math.round(words / 160));
    if (level.kind === "quiz") return Math.max(2, reading + Math.round(level.questions.length * 0.5));
    return Math.max(3, reading + 3);
}
