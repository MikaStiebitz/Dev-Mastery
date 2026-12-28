import { gradeAttempt, type GradeResult, type SandboxFactory } from "@mastery/sql-engine";

import { hiddenSeed, visibleSeed, type Course } from "~/content";
import type { ExamTask } from "~/content/exams";

/**
 * Grades an exam task the way levels are graded: the learner's scripts replayed on the visible
 * data and on the hidden variant, compared by result. Keyword rules do not apply in the exam: any
 * query that gives the right answer counts. A task that says "together or not at all" is `atomic`
 * and checks that, however the transaction was written.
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
 * What the exam says about a wrong answer: only that it is not right yet, whether it holds on the
 * visible data but not on the hidden one, and what would look right on screen without being it: a
 * transaction left open, or changes that were not saved together. Anything more (row counts, missing
 * rows) would be a hint, and the exam has none.
 */
export function examVerdict(result: GradeResult): "solved" | "notYet" | "hiddenOnly" | "open" | "notAtomic" {
    if (result.passed) return "solved";
    if (result.visible.openTransaction) return "open";
    if (result.notAtomic && result.visible.comparison.equal && result.hidden?.comparison.equal !== false) {
        return "notAtomic";
    }
    if (result.visible.comparison.equal && result.hidden && !result.hidden.comparison.equal) return "hiddenOnly";
    return "notYet";
}
