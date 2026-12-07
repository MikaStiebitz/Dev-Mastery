import type { Localized, RewriteExercise, Rule, RubricCheck } from "~/content/types";

/**
 * The prompt-rewrite grader. No model call: a checklist of rules over the learner's text, so the
 * same text always gets the same answer, offline, and a test can run the model answer through it.
 */

/** Lowercase and fold accents (ä→a, é→e); ß becomes "ss". Terms in a rule go through the same fold. */
export function normalize(text: string): string {
    return text.toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function words(text: string): number {
    return text.split(/\s+/).filter(word => /[\p{L}\p{N}]/u.test(word)).length;
}

function lines(text: string): number {
    return text.split(/\r?\n/).filter(line => line.trim().length > 0).length;
}

export function ruleMet(rule: Rule, raw: string): boolean {
    const text = normalize(raw);
    switch (rule.kind) {
        case "any":
            return rule.terms.some(term => text.includes(normalize(term)));
        case "count":
            return rule.terms.filter(term => text.includes(normalize(term))).length >= rule.min;
        case "regex":
            return (
                new RegExp(rule.pattern, rule.flags ?? "i").test(raw) ||
                new RegExp(rule.pattern, rule.flags ?? "i").test(text)
            );
        case "minWords":
            return words(raw) >= rule.count;
        case "minLines":
            return lines(raw) >= rule.count;
        case "and":
            return rule.rules.every(inner => ruleMet(inner, raw));
        case "or":
            return rule.rules.some(inner => ruleMet(inner, raw));
        case "not":
            return !ruleMet(rule.rule, raw);
    }
}

export interface CheckResult {
    check: RubricCheck;
    met: boolean;
}

export interface Grade {
    results: readonly CheckResult[];
    met: number;
    needed: number;
    passed: boolean;
}

export function needed(exercise: Pick<RewriteExercise, "checks" | "passAt">): number {
    return Math.min(exercise.passAt ?? exercise.checks.length, exercise.checks.length);
}

export function gradeRewrite(exercise: Pick<RewriteExercise, "checks" | "passAt">, text: string): Grade {
    const results = exercise.checks.map(check => ({ check, met: ruleMet(check.rule, text) }));
    const met = results.filter(result => result.met).length;
    const required = needed(exercise);
    return { results, met, needed: required, passed: met >= required };
}

/** The text a language's learner would write: the model answer's own language. */
export function modelAnswer(exercise: RewriteExercise, language: keyof Localized): string {
    return exercise.model[language];
}
