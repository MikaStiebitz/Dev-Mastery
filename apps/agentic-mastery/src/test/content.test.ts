import { quizBankProblems } from "@mastery/app/quiz";
import { loadCatalogs } from "@mastery/i18n/testing";
import { localize, same, type Localized } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import {
    ALL_LEVELS,
    CORE_COURSE_IDS,
    COURSES,
    EXAM_QUESTIONS,
    findLevelContent,
    type Exercise,
    type Question,
    type Rule,
} from "~/content";
import { AGENTIC_PLACEMENT_QUIZ } from "~/content/placementQuiz";
import { assemble, validateBuilder, type Picks } from "~/lib/builders";
import {
    correctIndexes,
    gradeDiff,
    gradeSpot,
    matchCorrect,
    orderCorrect,
    orderPlaced,
    riskIds,
    shuffled,
} from "~/lib/exercises";
import { LANGUAGES } from "~/lib/languages";
import { gradeRewrite, ruleMet } from "~/lib/rubric";
import { catalogs } from "~/locales";

const SLUG = /^[a-z][a-z0-9-]{0,63}$/;

/** What a learner reads has to work in every language, also in those that come from a catalog. */
const CODES = LANGUAGES.map(({ code }) => code);
beforeAll(() => loadCatalogs(catalogs));

/** Every text found anywhere in a value, with where it was found. */
function localizedTexts(value: unknown, path = "content"): { path: string; text: Localized }[] {
    if (typeof value !== "object" || value === null) return [];
    if ("en" in value || "de" in value) return [{ path, text: value as Localized }];
    return Object.entries(value).flatMap(([key, inner]) => localizedTexts(inner, `${path}.${key}`));
}

/** Texts a learner has to tell apart: none is empty, and no two read the same. */
function checkDistinct(texts: readonly Localized[], where: string) {
    for (const language of CODES) {
        const shown = texts.map(text => localize(text, language).trim());
        expect(shown, `${where} (${language}): a text is empty`).not.toContain("");
        expect(new Set(shown).size, `${where} (${language}): ${shown.join(" | ")}`).toBe(shown.length);
    }
}

function stringsOf(value: unknown): string[] {
    if (typeof value === "string") return [value];
    if (typeof value !== "object" || value === null) return [];
    return Object.values(value).flatMap(stringsOf);
}

function checkQuestion(question: Question, where: string) {
    expect(question.id, where).toMatch(SLUG);
    expect(question.choices.length, `${where}: 3 to 5 choices`).toBeGreaterThanOrEqual(3);
    expect(question.choices.length, `${where}: 3 to 5 choices`).toBeLessThanOrEqual(5);
    const right = correctIndexes(question).length;
    if (question.multiple) expect(right, `${where}: multiple needs 2+ correct`).toBeGreaterThanOrEqual(2);
    else expect(right, `${where}: exactly one correct`).toBe(1);
    expect(right, `${where}: not everything is correct`).toBeLessThan(question.choices.length);
    checkDistinct(
        question.choices.map(choice => choice.text),
        where,
    );
}

function checkRule(rule: Rule, where: string) {
    if (rule.kind === "regex") expect(() => new RegExp(rule.pattern, rule.flags ?? "i"), where).not.toThrow();
    if (rule.kind === "matches") expect(rule.patterns.length, where).toBeGreaterThanOrEqual(rule.min);
    if (rule.kind === "and" || rule.kind === "or") rule.rules.forEach((inner, i) => checkRule(inner, `${where}.${i}`));
    if (rule.kind === "not") checkRule(rule.rule, where);
    if (rule.kind === "any" || rule.kind === "count") {
        expect(rule.terms.length, where).toBeGreaterThan(0);
        for (const term of rule.terms) expect(term, `${where}: terms are lowercase`).toBe(term.toLowerCase());
    }
}

function checkExercise(exercise: Exercise, where: string) {
    switch (exercise.kind) {
        case "rewrite": {
            expect(exercise.checks.length, `${where}: 4 to 8 checks`).toBeGreaterThanOrEqual(4);
            expect(exercise.checks.length, `${where}: 4 to 8 checks`).toBeLessThanOrEqual(8);
            expect(new Set(exercise.checks.map(check => check.id)).size, `${where}: check ids`).toBe(
                exercise.checks.length,
            );
            exercise.checks.forEach(check => checkRule(check.rule, `${where}.${check.id}`));
            expect(exercise.selfCheck.length, `${where}: self-check`).toBeGreaterThanOrEqual(1);
            for (const language of CODES) {
                const model = gradeRewrite(exercise, localize(exercise.model, language));
                const missing = model.results.filter(result => !result.met).map(result => result.check.id);
                expect(missing, `${where}: the ${language} model answer passes every check`).toEqual([]);
                const weak = gradeRewrite(exercise, localize(exercise.weak, language));
                expect(weak.passed, `${where}: the ${language} weak prompt must fail`).toBe(false);
                expect(
                    weak.met,
                    `${where}: the ${language} weak prompt meets at most half the checks`,
                ).toBeLessThanOrEqual(Math.floor(exercise.checks.length / 2));
            }
            // A bare keyword dump must not pass either: the checks are about content, not only words.
            const everyTerm = exercise.checks.flatMap(check => stringsOf(check.rule)).join(" ");
            expect(
                gradeRewrite(exercise, everyTerm).passed && everyTerm.split(/\s+/).length < 12,
                `${where}: keyword stuffing`,
            ).toBe(false);
            break;
        }
        case "builder": {
            expect(exercise.slots.length, where).toBeGreaterThanOrEqual(3);
            const placeholders = [...exercise.template.matchAll(/\{\{([a-z0-9-]+)\}\}/g)].map(match => match[1]);
            expect(new Set(placeholders), `${where}: every slot is in the template`).toEqual(
                new Set(exercise.slots.map(slot => slot.id)),
            );
            const correct: Record<string, string> = {};
            for (const slot of exercise.slots) {
                const ok = slot.options.filter(option => option.ok);
                expect(ok.length, `${where}.${slot.id}: at least one ok option`).toBeGreaterThanOrEqual(1);
                expect(
                    slot.options.length - ok.length,
                    `${where}.${slot.id}: at least one wrong option`,
                ).toBeGreaterThanOrEqual(1);
                correct[slot.id] = ok[0]!.id;
                checkDistinct(
                    slot.options.map(option => option.label ?? same(option.text)),
                    `${where}.${slot.id}`,
                );
            }
            // Every combination of ok options is a valid file.
            for (const slot of exercise.slots) {
                for (const option of slot.options.filter(entry => entry.ok)) {
                    const picks: Picks = { ...correct, [slot.id]: option.id };
                    const result = validateBuilder(exercise, assemble(exercise, picks));
                    expect(result.issues, `${where}.${slot.id}.${option.id} is ok but invalid`).toEqual([]);
                }
                // Every wrong option is caught by the validator.
                for (const option of slot.options.filter(entry => !entry.ok)) {
                    const picks: Picks = { ...correct, [slot.id]: option.id };
                    const result = validateBuilder(exercise, assemble(exercise, picks));
                    expect(result.ok, `${where}.${slot.id}.${option.id} is wrong but the validator accepts it`).toBe(
                        false,
                    );
                }
            }
            break;
        }
        case "spot": {
            const ids = exercise.steps.map(step => step.id);
            expect(new Set(ids).size, `${where}: step ids`).toBe(ids.length);
            expect(exercise.risks.length, `${where}: 1 to 3 risks`).toBeGreaterThanOrEqual(1);
            expect(exercise.risks.length, `${where}: 1 to 3 risks`).toBeLessThanOrEqual(3);
            for (const risk of exercise.risks) expect(ids, `${where}: risk step exists`).toContain(risk.step);
            expect(
                ids.length - exercise.risks.length,
                `${where}: enough safe steps to tell apart`,
            ).toBeGreaterThanOrEqual(3);
            for (const step of exercise.steps) expect(Boolean(step.say || step.code), `${where}.${step.id}`).toBe(true);
            expect(gradeSpot(exercise, riskIds(exercise)).complete, where).toBe(true);
            expect(gradeSpot(exercise, []).complete, where).toBe(false);
            break;
        }
        case "diff": {
            const ids = exercise.lines.map(line => line.id);
            expect(new Set(ids).size, `${where}: line ids`).toBe(ids.length);
            expect(exercise.findings.length, `${where}: 1 to 3 findings`).toBeGreaterThanOrEqual(1);
            expect(exercise.findings.length, `${where}: 1 to 3 findings`).toBeLessThanOrEqual(3);
            const flagged = exercise.findings.flatMap(finding => finding.lines);
            expect(new Set(flagged).size, `${where}: a line belongs to one finding`).toBe(flagged.length);
            for (const id of flagged) expect(ids, `${where}: flagged line exists`).toContain(id);
            expect(ids.length - flagged.length, `${where}: enough harmless lines`).toBeGreaterThanOrEqual(2);
            const one = exercise.findings.map(finding => finding.lines[0]!);
            expect(gradeDiff(exercise, one).complete, where).toBe(true);
            expect(gradeDiff(exercise, ids).complete, `${where}: marking everything fails`).toBe(false);
            expect(gradeDiff(exercise, []).complete, where).toBe(false);
            break;
        }
        case "order": {
            expect(exercise.items.length, `${where}: 4 to 8 items`).toBeGreaterThanOrEqual(4);
            expect(exercise.items.length, `${where}: 4 to 8 items`).toBeLessThanOrEqual(8);
            const ids = exercise.items.map(item => item.id);
            expect(new Set(ids).size, where).toBe(ids.length);
            expect(orderCorrect(exercise, ids), where).toBe(true);
            expect(orderCorrect(exercise, shuffled(ids, where)), `${where}: the shuffle is not solved`).toBe(false);
            for (const group of exercise.anyOrder ?? []) {
                const places = group.map(id => ids.indexOf(id)).sort((a, b) => a - b);
                expect(places[0], `${where}: the group's ids exist`).toBeGreaterThanOrEqual(0);
                expect(places.at(-1)! - places[0]!, `${where}: the group stands together`).toBe(group.length - 1);
            }
            checkDistinct(
                exercise.items.map(item => item.text),
                where,
            );
            break;
        }
        case "match": {
            expect(exercise.pairs.length, `${where}: 4 to 6 pairs`).toBeGreaterThanOrEqual(4);
            expect(exercise.pairs.length, `${where}: 4 to 6 pairs`).toBeLessThanOrEqual(6);
            for (const side of ["left", "right"] as const) {
                checkDistinct(
                    exercise.pairs.map(pair => pair[side]),
                    `${where}.${side}`,
                );
            }
            expect(
                matchCorrect(exercise, Object.fromEntries(exercise.pairs.map(pair => [pair.id, pair.id]))),
                where,
            ).toBe(true);
            break;
        }
    }
}

describe.each(COURSES.map(course => [course.id, course] as const))("course %s", (_id, course) => {
    it("has a permanent id (the first three equal their tier) and a sensible size", () => {
        if (CORE_COURSE_IDS.includes(course.id)) expect(course.id).toBe(course.tier);
        expect(course.levels.length).toBeGreaterThanOrEqual(10);
        expect(course.levels.length).toBeLessThanOrEqual(20);
    });

    it("has de and en for every string, and no untranslated copies of prose", () => {
        const texts = localizedTexts(course);
        expect(texts.length).toBeGreaterThan(50);
        for (const { path, text } of texts) {
            expect(typeof text.en === "string" && text.en.trim().length > 0, `${path}.en`).toBe(true);
            expect(typeof text.de === "string" && text.de.trim().length > 0, `${path}.de`).toBe(true);
            if (text.en.length > 60 && !text.same) {
                expect(text.de, `${path}: German is a copy of the English`).not.toBe(text.en);
            }
            for (const language of CODES) {
                expect(localize(text, language).trim().length, `${path} (${language})`).toBeGreaterThan(0);
            }
        }
    });

    it("has unique, well-formed level ids and a mix of level kinds", () => {
        const ids = course.levels.map(level => level.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(SLUG);
        const kinds = new Set(
            course.levels.map(level => (level.kind === "exercise" ? level.exercise.kind : level.kind)),
        );
        expect(kinds.has("lesson")).toBe(true);
        expect(kinds.has("quiz")).toBe(true);
        expect(kinds.size).toBeGreaterThanOrEqual(4);
    });

    for (const level of course.levels) {
        it(`level ${level.id} is complete`, () => {
            const where = level.id;
            if (level.kind === "lesson") {
                expect(level.blocks.length, where).toBeGreaterThanOrEqual(5);
                expect(level.takeaways.length, where).toBeGreaterThanOrEqual(2);
                expect(level.takeaways.length, where).toBeLessThanOrEqual(5);
                for (const block of level.blocks) {
                    if (block.type === "links") {
                        for (const link of block.items) expect(link.href, where).toMatch(/^https:\/\//);
                    }
                }
            } else if (level.kind === "quiz") {
                expect(level.questions.length, where).toBeGreaterThanOrEqual(5);
                expect(level.questions.length, where).toBeLessThanOrEqual(8);
                expect(new Set(level.questions.map(question => question.id)).size, where).toBe(level.questions.length);
                level.questions.forEach(question => checkQuestion(question, `${where}.${question.id}`));
            } else {
                checkExercise(level.exercise, where);
            }
        });
    }

    it("has an exam pool of at least 15 valid questions", () => {
        expect(course.exam.length).toBeGreaterThanOrEqual(Math.max(15, EXAM_QUESTIONS));
        expect(new Set(course.exam.map(question => question.id)).size).toBe(course.exam.length);
        course.exam.forEach(question => checkQuestion(question, `exam.${question.id}`));
    });
});

describe("across the app", () => {
    it("never repeats a level id between courses", () => {
        const ids = ALL_LEVELS.map(entry => entry.level.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("has a placement quiz without problems in any language", () => {
        expect(quizBankProblems(AGENTIC_PLACEMENT_QUIZ, undefined, CODES)).toEqual([]);
    });

    it("takes steps that need no order among themselves in either order, and nothing else", () => {
        const order = (id: string) => {
            const level = findLevelContent(id)?.level;
            if (level?.kind !== "exercise" || level.exercise.kind !== "order") throw new Error(id);
            return level.exercise;
        };
        const agents = order("multi-agent-order");
        const swapped = ["decompose", "worktrees", "briefs", "parallel", "review", "integrate", "full-tests"];
        expect(orderCorrect(agents, swapped)).toBe(true);
        expect(orderPlaced(agents, swapped)).toBe(7);
        const early = ["decompose", "briefs", "parallel", "worktrees", "review", "integrate", "full-tests"];
        expect(orderCorrect(agents, early)).toBe(false);
        expect(orderPlaced(agents, early)).toBe(5);
        expect(
            orderCorrect(
                agents,
                agents.items.map(() => "briefs"),
            ),
        ).toBe(false);

        const loop = order("order-prompting-loop");
        expect(orderCorrect(loop, ["goal", "format", "context", "run", "check", "refine", "save"])).toBe(true);
        expect(orderCorrect(loop, ["context", "goal", "format", "run", "check", "refine", "save"])).toBe(false);

        // The page shuffles by the level's id: neither level opens with a right order.
        for (const [id, exercise] of [
            ["multi-agent-order", agents],
            ["order-prompting-loop", loop],
        ] as const) {
            const start = shuffled(
                exercise.items.map(item => item.id),
                id,
            );
            expect(orderCorrect(exercise, start), id).toBe(false);
        }
    });

    it("has the courses in their permanent order", () => {
        expect(COURSES.map(course => course.id)).toEqual(["beginner", "advanced", "pro", "toolbox", "review"]);
        expect(CORE_COURSE_IDS).toEqual(["beginner", "advanced", "pro"]);
    });

    it("rule evaluation folds case and accents", () => {
        expect(ruleMet({ kind: "any", terms: ["beispiel"] }, "Hier ein BEISPIEL")).toBe(true);
        expect(ruleMet({ kind: "any", terms: ["gruesse"] }, "Grüße")).toBe(false);
        expect(ruleMet({ kind: "any", terms: ["strasse"] }, "Straße")).toBe(true);
    });
});
