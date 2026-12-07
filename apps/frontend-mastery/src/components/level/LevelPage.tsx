"use client";

import { findEntry } from "~/content";

import { BattleView } from "../battles/BattleView";
import { LessonView } from "./LessonView";

/** One page for every level id: a lesson with tasks, or a CSS battle. */
export function LevelPage({ id }: { id: string }) {
    const entry = findEntry(id);
    if (!entry) return null;
    return entry.type === "lesson" ? (
        <LessonView key={id} course={entry.course} level={entry.level} number={entry.number} />
    ) : (
        <BattleView key={id} battle={entry.battle} number={entry.number} />
    );
}
