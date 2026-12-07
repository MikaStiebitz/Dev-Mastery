import { advanced } from "./advanced";
import { beginner } from "./beginner";
import { EXAMS } from "./exams";
import { pro } from "./pro";
import type { CourseDef, ExamDef, LevelDef } from "./types";

export * from "./types";
export { EXAMS };

/** The courses in teaching order. Course ids equal their tier and are never renamed. */
export const COURSES: readonly CourseDef[] = [beginner, advanced, pro];

export interface LevelEntry {
    level: LevelDef;
    course: CourseDef;
    index: number;
}

export const ALL_LEVELS: readonly LevelEntry[] = COURSES.flatMap(course => course.levels.map((level, index) => ({ level, course, index })));

const byId = new Map(ALL_LEVELS.map(entry => [entry.level.id, entry]));

export function findLevelContent(id: string): LevelEntry | undefined {
    return byId.get(id);
}

export function findCourseContent(id: string): CourseDef | undefined {
    return COURSES.find(course => course.id === id);
}

export function findExam(courseId: string): ExamDef | undefined {
    return (EXAMS as Record<string, ExamDef | undefined>)[courseId];
}

/** What a final exam needs to pass, in percent. The same for every course. */
export const EXAM_PASS_PERCENT = 70;

export function levelPath(id: string): string {
    return `/levels/${id}/`;
}

export function coursePath(id: string): string {
    return `/#course-${id}`;
}

export function examPath(courseId: string): string {
    return `/exam/${courseId}/`;
}
