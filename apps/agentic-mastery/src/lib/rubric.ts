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
    /** Enough checks found their words, but the text is a list of keywords and not a prompt. Never passes. */
    keywordList: boolean;
}

/**
 * The small words every sentence needs, in English and German. None of them is a word a rubric looks
 * for, so a prompt written in sentences has several and a pile of keywords has almost none.
 */
const FUNCTION_WORDS = new Set(
    (
        "the a an to of and is are in for it you your me my i that this with on be as at or if so she he we her his " +
        "has have do does can will was were by from which what who them they their our its but there us please would could " +
        "der die das den dem des ein eine einen einem einer und ist sind im fur zu zum zur du dir dich mir mich mein meine " +
        "meinen meiner ich sie er es wir uns mit auf von als auch ob wenn dass oder aber hat haben kann wird bei aus was wie " +
        "bitte dein deine deinen unser unsere"
    ).split(" "),
);

/** A line like "Expected: monthly totals" or "Format: 5 bullets": a label and its value. */
const LABELED_LINE = /^\s*(?:[-*]\s*)?[\p{L}][\p{L}\p{N} /&+-]{0,30}:\s*\S/u;

/**
 * True for text that strings rubric words together without sentences around them. A brief laid out as
 * labeled lines (Goal: … / Context: … / Format: …) is a structure the course teaches, not a pile.
 */
export function looksLikeKeywordList(raw: string): boolean {
    const labeled = raw.split(/\r?\n/).filter(line => LABELED_LINE.test(line)).length;
    if (labeled >= 3 && words(raw) >= 20) return false;
    const found = new Set(
        normalize(raw)
            .split(/[^a-z]+/)
            .filter(word => FUNCTION_WORDS.has(word)),
    );
    return found.size < 3;
}

export function needed(exercise: Pick<RewriteExercise, "checks" | "passAt">): number {
    return Math.min(exercise.passAt ?? exercise.checks.length, exercise.checks.length);
}

/** Only this much of a text is graded: a prompt is never that long, and it keeps a pasted book from freezing the page. */
export const GRADED_LENGTH = 20_000;

export function gradeRewrite(exercise: Pick<RewriteExercise, "checks" | "passAt">, raw: string): Grade {
    const text = raw.slice(0, GRADED_LENGTH);
    const results = exercise.checks.map(check => ({ check, met: ruleMet(check.rule, text) }));
    const met = results.filter(result => result.met).length;
    const required = needed(exercise);
    const keywordList = met >= required && looksLikeKeywordList(text);
    return { results, met, needed: required, passed: met >= required && !keywordList, keywordList };
}

/** The text a language's learner would write: the model answer's own language. */
export function modelAnswer(exercise: RewriteExercise, language: keyof Localized): string {
    return exercise.model[language];
}
