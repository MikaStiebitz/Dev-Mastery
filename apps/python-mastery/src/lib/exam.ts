import type { GradeOutcome } from "@mastery/python-engine";

import { pythonApp } from "~/app.config";
import type { CourseId, ExamTask } from "~/content";
import { COURSE_EXAMS } from "~/content";

/**
 * Scoring an exam. Every task is worth `points`; a task earns its points in proportion to the tests
 * it passed (hidden ones included), and nothing at all when a source rule is broken, so "almost
 * right" earns partial credit but a program that skips the required construct does not.
 */

export function taskScore(task: Pick<ExamTask, "points">, grade: GradeOutcome | undefined): number {
    if (!grade || grade.total === 0) return 0;
    if (grade.rules.some(rule => !rule.passed)) return 0;
    return task.points * (grade.passedCount / grade.total);
}

/** The exam's result from 0 to 100, from every task's best grade so far. */
export function examPercent(tasks: readonly ExamTask[], grades: Readonly<Record<string, GradeOutcome | undefined>>): number {
    const possible = tasks.reduce((sum, task) => sum + task.points, 0);
    if (possible === 0) return 0;
    const earned = tasks.reduce((sum, task) => sum + taskScore(task, grades[task.id]), 0);
    return Math.round((earned / possible) * 100);
}

export function examFor(course: string): readonly ExamTask[] {
    return COURSE_EXAMS[course as CourseId] ?? [];
}

export function passPercent(course: string): number {
    return pythonApp.exams?.find(exam => exam.course === course)?.passPercent ?? 70;
}
