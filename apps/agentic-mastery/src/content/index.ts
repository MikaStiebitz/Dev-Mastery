import type { LevelContent, CourseContent } from "./types";
import { ADVANCED } from "./advanced";
import { BEGINNER } from "./beginner";
import { PRO } from "./pro";

export * from "./types";

/** The courses in teaching order. Course ids equal their tier and are never renamed. */
export const COURSES: readonly CourseContent[] = [BEGINNER, ADVANCED, PRO];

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
