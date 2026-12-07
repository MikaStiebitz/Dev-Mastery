import type { CourseConfig, ResolvedLevel } from "@mastery/app/defineApp";

import { levelPath, pythonApp } from "~/app.config";

export interface LevelPosition {
    entry: ResolvedLevel;
    course: CourseConfig;
    /** Position in the course, from 1. */
    number: number;
    total: number;
    next: ResolvedLevel | undefined;
}

/** Where a level sits in its course, and the one after it. */
export function levelPosition(levelId: string): LevelPosition | undefined {
    const entry = pythonApp.findLevel(levelId);
    if (!entry) return undefined;
    const levels = pythonApp.courseLevels(entry.course);
    return {
        entry,
        course: entry.course,
        number: entry.index + 1,
        total: levels.length,
        next: levels[entry.index + 1],
    };
}

export { levelPath };
