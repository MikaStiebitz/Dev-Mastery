import { gradeAttempt, type GradeResult, type SandboxFactory } from "@mastery/sql-engine";

import { hiddenSeed, visibleSeed, type Course } from "~/content";
import type { ExamTask } from "~/content/exams";

/**
 * Grades an exam task the way levels are graded: the learner's scripts replayed on the visible
 * data and on the hidden variant, compared by result. Keyword rules do not apply in the exam: any
 * query that gives the right answer counts.
 */
export function gradeExamTask(
    factory: SandboxFactory,
    course: Course,
    task: ExamTask,
    history: string[],
): Promise<GradeResult> {
    return gradeAttempt({
        factory,
        datasets: { visible: visibleSeed(course), hidden: `${hiddenSeed(course)}\n${task.hiddenExtra ?? ""}` },
        task: { ...task.task, requireKeywords: undefined },
        history,
    });
}

/**
 * What the exam says about a wrong answer: only that it is not right yet, and whether it holds on
 * the visible data but not on the hidden one. Anything more (row counts, missing rows) would be a
 * hint, and the exam has none.
 */
export function examVerdict(result: GradeResult): "solved" | "notYet" | "hiddenOnly" {
    if (result.passed) return "solved";
    if (result.visible.comparison.equal && result.hidden && !result.hidden.comparison.equal) return "hiddenOnly";
    return "notYet";
}
