import { findLevelContent } from "~/content";
import type { RewriteExercise } from "~/content/types";
import { gradeRewrite } from "~/lib/rubric";

export function rewrite(id: string): RewriteExercise {
    const entry = findLevelContent(id);
    if (!entry || entry.level.kind !== "exercise" || entry.level.exercise.kind !== "rewrite") throw new Error(id);
    return entry.level.exercise;
}

export function grade(id: string, text: string) {
    const result = gradeRewrite(rewrite(id), text);
    return {
        passed: result.passed,
        keywordList: result.keywordList,
        met: result.results.filter(entry => entry.met).map(entry => entry.check.id),
        missing: result.results.filter(entry => !entry.met).map(entry => entry.check.id),
    };
}
