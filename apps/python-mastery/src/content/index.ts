import { ADVANCED_EXAM } from "./exams/advanced";
import { BEGINNER_EXAM } from "./exams/beginner";
import { PRO_EXAM } from "./exams/pro";
import { ADVANCED_LEVELS } from "./advanced";
import { BEGINNER_LEVELS } from "./beginner";
import { PRO_LEVELS } from "./pro";
import type { ExamTask, PythonLevel } from "./types";

export type { CaseMap, ExamTask, LevelCase, Localized, PythonLevel } from "./types";

/** The three courses' ids, in teaching order. Never renamed: saves, accounts and classes key on them. */
export const COURSE_IDS = ["beginner", "advanced", "pro"] as const;
export type CourseId = (typeof COURSE_IDS)[number];

export const COURSE_LEVELS: Readonly<Record<CourseId, readonly PythonLevel[]>> = {
    beginner: BEGINNER_LEVELS,
    advanced: ADVANCED_LEVELS,
    pro: PRO_LEVELS,
};

export const COURSE_EXAMS: Readonly<Record<CourseId, readonly ExamTask[]>> = {
    beginner: BEGINNER_EXAM,
    advanced: ADVANCED_EXAM,
    pro: PRO_EXAM,
};

export const ALL_LEVELS: readonly PythonLevel[] = COURSE_IDS.flatMap(id => COURSE_LEVELS[id]);

const byId = new Map(ALL_LEVELS.map(level => [level.id, level]));

export function findLevel(id: string): PythonLevel | undefined {
    return byId.get(id);
}
