import type { LevelContent, CourseContent } from "./types";
import { ADVANCED } from "./advanced";
import { BEGINNER } from "./beginner";
import { PRO } from "./pro";
import { REVIEW } from "./review";
import { TOOLBOX } from "./toolbox";

export * from "./types";

/**
 * The courses in display order. Course ids are never renamed. The first three are named after their
 * tier; `toolbox` (added 2026-12-10) is an advanced-tier course that unlocks after Advanced, and
 * `review` (added 2026-12-27, Dev Mastery Pro) is open from the start.
 */
export const COURSES: readonly CourseContent[] = [BEGINNER, ADVANCED, PRO, TOOLBOX, REVIEW];

/** The original three-course path; the "Human in the loop" achievement still means these. */
export const CORE_COURSE_IDS: readonly string[] = ["beginner", "advanced", "pro"];

export interface LevelEntry {
    level: LevelContent;
    course: CourseContent;
    index: number;
}

export const ALL_LEVELS: readonly LevelEntry[] = COURSES.flatMap(course =>
    course.levels.map((level, index) => ({ level, course, index })),
);

const byId = new Map(ALL_LEVELS.map(entry => [entry.level.id, entry]));

export function findLevelContent(id: string): LevelEntry | undefined {
    return byId.get(id);
}

export function findCourseContent(id: string): CourseContent | undefined {
    return COURSES.find(course => course.id === id);
}

export function levelPath(id: string): string {
    return `/levels/${id}/`;
}

export function coursePath(id: string): string {
    return `/#course-${id}`;
}

export function examPath(courseId: string): string {
    return `/exam/${courseId}/`;
}
