import { localize } from "@mastery/i18n/text";
import { loadCatalogs } from "@mastery/i18n/testing";
import { gradeSubmission, stripComments, type Gradable } from "@mastery/python-engine";
import { createNodeRunner } from "@mastery/python-engine/node";
import { beforeAll, describe, expect, it } from "vitest";

import { ADVANCED_CASES, ADVANCED_EXAM_CASES } from "~/content/cases/advanced";
import { BEGINNER_CASES, BEGINNER_EXAM_CASES } from "~/content/cases/beginner";
import { PRO_CASES, PRO_EXAM_CASES } from "~/content/cases/pro";
import { COURSE_EXAMS, COURSE_IDS, COURSE_LEVELS, type CaseMap, type CourseId, type Localized } from "~/content";
import { PYTHON_PLACEMENT_QUIZ } from "~/content/placementQuiz";
import { PLAYGROUND_STARTER } from "~/content/playground";
import { programText, type Program } from "~/content/program";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

/**
 * Every level and exam task runs for real: the reference solution passes its own tests, the starter
 * code does not, every `pass: true` case is graded correct and every `pass: false` case wrong, and
 * the tests really include hidden inputs. A level that breaks any of this fails here, not in front of
 * a learner. Filter by course with `-t beginner`.
 */

const run = createNodeRunner();
const SLUG = /^[a-z][a-z0-9-]{0,63}$/;

const CASES: Record<CourseId, { levels: CaseMap; exam: CaseMap }> = {
    beginner: { levels: BEGINNER_CASES, exam: BEGINNER_EXAM_CASES },
    advanced: { levels: ADVANCED_CASES, exam: ADVANCED_EXAM_CASES },
    pro: { levels: PRO_CASES, exam: PRO_EXAM_CASES },
};

const CODES = LANGUAGES.map(language => language.code);
const filled = (text: Localized) => CODES.every(language => localize(text, language).trim().length > 0);

/** The code of a lesson's blocks, without its comments and with every string emptied to its `{fields}`. */
const lessonCode = (lesson: string): string[] =>
    [...lesson.matchAll(/```python\n([\s\S]*?)```/g)].map(([, block]) =>
        stripComments(block!)
            .replace(/"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, text =>
                `"${(text.match(/\{[^}]*\}/g) ?? []).join("")}"`,
            )
            .replace(/[ \t]+$/gm, ""),
    );

/** A program without its comment lines: what must be the same in every language. */
const codeLines = (program: string) => program.split("\n").map(line => (/^\s*#/.test(line) ? "#" : line));

function checkStarter(starter: Program, id: string) {
    const english = codeLines(programText(starter, "en"));
    for (const language of CODES) {
        const program = programText(starter, language);
        expect(codeLines(program), `${id} starter in ${language}`).toEqual(english);
        expect(program, `${id} starter in ${language} shows no markup`).not.toContain("`");
    }
}

beforeAll(() => loadCatalogs(catalogs));

function checkTests(item: Gradable) {
    expect(item.tests.length, "at least three tests").toBeGreaterThanOrEqual(3);
    expect(item.tests.some(test => test.hidden), "at least one hidden test").toBe(true);
    expect(item.tests.some(test => !test.hidden), "at least one visible test").toBe(true);
    // Visible tests come first: that is the order the learner sees them in.
    const firstHidden = item.tests.findIndex(test => test.hidden);
    expect(item.tests.slice(firstHidden).every(test => test.hidden), "visible tests before hidden ones").toBe(true);
}

describe("all courses together", () => {
    it("never reuse an id: saves, accounts and classes key on level ids", () => {
        const ids = [
            ...COURSE_IDS.flatMap(course => COURSE_LEVELS[course].map(level => level.id)),
            ...COURSE_IDS.flatMap(course => COURSE_EXAMS[course].map(task => task.id)),
        ];
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("score every exam out of exactly 100 points", () => {
        for (const course of COURSE_IDS) {
            const total = COURSE_EXAMS[course].reduce((sum, task) => sum + task.points, 0);
            expect(total, `${course} exam points`).toBe(100);
        }
    });
});

describe("the playground's first program", () => {
    it.each(CODES)("greets a person in %s", async language => {
        const outcome = await run({ code: programText(PLAYGROUND_STARTER, language), stdin: ["Ada"] });
        expect(outcome.error).toBeUndefined();
        const lines = (outcome.output ?? "").trimEnd().split("\n");
        expect(lines).toHaveLength(3);
        for (const [index, line] of lines.entries()) {
            expect(line).toMatch(new RegExp(`^${index + 1}: `));
            expect(line).toContain("Ada");
        }
    });
});

describe("the placement quiz", () => {
    it.each(CODES)("offers options that read differently in %s", language => {
        for (const question of PYTHON_PLACEMENT_QUIZ) {
            const options = question.options.map(option => localize(option, language).trim().toLocaleLowerCase(language));
            expect(new Set(options).size, question.id).toBe(options.length);
        }
    });
});

for (const course of COURSE_IDS) {
    describe(`${course} course content`, () => {
        const levels = COURSE_LEVELS[course];
        const exam = COURSE_EXAMS[course];

        it("has the expected size", () => {
            expect(levels.length).toBeGreaterThanOrEqual(course === "pro" ? 14 : 16);
            expect(exam.length).toBeGreaterThanOrEqual(5);
        });

        it("uses unique slug ids and texts in every language", () => {
            const ids = [...levels.map(level => level.id), ...exam.map(task => task.id)];
            expect(new Set(ids).size).toBe(ids.length);
            for (const level of levels) {
                expect(SLUG.test(level.id), level.id).toBe(true);
                expect(filled(level.title), `${level.id} title`).toBe(true);
                expect(filled(level.lesson), `${level.id} lesson`).toBe(true);
                expect(filled(level.task), `${level.id} task`).toBe(true);
                expect(filled(level.hint), `${level.id} hint`).toBe(true);
            }
            for (const task of exam) {
                expect(SLUG.test(task.id), task.id).toBe(true);
                expect(filled(task.title), `${task.id} title`).toBe(true);
                expect(filled(task.task), `${task.id} task`).toBe(true);
                expect(task.points).toBeGreaterThan(0);
            }
        });

        it("starts from the same code in every language: only the words of the comments change", () => {
            for (const item of [...levels, ...exam]) checkStarter(item.starter, item.id);
        });

        it("shows the same code in every language's lesson, apart from comments and words in strings", () => {
            for (const level of levels) {
                const english = lessonCode(level.lesson.en);
                for (const language of CODES) {
                    expect(lessonCode(localize(level.lesson, language)), `${level.id} lesson in ${language}`).toEqual(
                        english,
                    );
                }
            }
        });

        it("has a case that must fail and one that must pass for every level and task", () => {
            for (const item of [...levels, ...exam]) {
                const cases = (CASES[course].levels[item.id] ?? CASES[course].exam[item.id]) ?? [];
                expect(cases.some(entry => entry.pass), `${item.id} needs a passing case`).toBe(true);
                expect(cases.some(entry => !entry.pass), `${item.id} needs a failing case`).toBe(true);
            }
            const known = new Set([...levels, ...exam].map(item => item.id));
            for (const id of [...Object.keys(CASES[course].levels), ...Object.keys(CASES[course].exam)]) {
                expect(known.has(id), `cases for unknown id ${id}`).toBe(true);
            }
        });

        describe.each(levels.map(level => [level.id, level] as const))("level %s", (_id, level) => {
            it("has visible and hidden tests", () => checkTests(level));

            it("is solved by its solution and not by its starter", async () => {
                const solved = await gradeSubmission(run, level, level.solution);
                expect(solved.tests.filter(test => !test.passed), "solution").toEqual([]);
                expect(solved.rules.every(rule => rule.passed), "solution meets its rules").toBe(true);
                const started = await gradeSubmission(run, level, programText(level.starter, "en"));
                expect(started.passed, "the starter must not already pass").toBe(false);
            });

            it("grades its cases as declared", async () => {
                for (const entry of CASES[course].levels[level.id] ?? []) {
                    const grade = await gradeSubmission(run, level, entry.code);
                    expect(grade.passed, `${level.id} / ${entry.name}`).toBe(entry.pass);
                }
            });
        });

        describe.each(exam.map(task => [task.id, task] as const))("exam task %s", (_id, task) => {
            it("has visible and hidden tests", () => checkTests(task));

            it("is solved by its solution and not by its starter", async () => {
                const solved = await gradeSubmission(run, task, task.solution);
                expect(solved.tests.filter(test => !test.passed), "solution").toEqual([]);
                const started = await gradeSubmission(run, task, programText(task.starter, "en"));
                expect(started.passed, "the starter must not already pass").toBe(false);
            });

            it("grades its cases as declared", async () => {
                for (const entry of CASES[course].exam[task.id] ?? []) {
                    const grade = await gradeSubmission(run, task, entry.code);
                    expect(grade.passed, `${task.id} / ${entry.name}`).toBe(entry.pass);
                }
            });
        });
    });
}
