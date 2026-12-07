import { advancedExam } from "./advanced";
import { beginnerExam } from "./beginner";
import { proExam } from "./pro";
import type { ExamPaper, ExamTask } from "./types";

export type { ExamPaper, ExamTask } from "./types";

/** Every course's final exam, in course order. A course without one here has no exam. */
export const EXAMS: readonly ExamPaper[] = [beginnerExam, advancedExam, proExam];

const byCourse = new Map(EXAMS.map(exam => [exam.course, exam]));
const byTask = new Map(EXAMS.flatMap(exam => exam.pool.map(task => [task.id, { exam, task }] as const)));

export function findExam(courseId: string | null | undefined): ExamPaper | undefined {
    return courseId ? byCourse.get(courseId) : undefined;
}

export function findExamTask(id: string): { exam: ExamPaper; task: ExamTask } | undefined {
    return byTask.get(id);
}

/** Path of a course's exam page. Trailing slash, like every route of the static export. */
export const examPath = (courseId: string) => `/exam/${courseId}/`;
