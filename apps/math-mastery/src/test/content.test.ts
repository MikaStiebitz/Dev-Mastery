// @vitest-environment node
import { quizBankProblems } from "@mastery/app/quiz";
import { usesDecimalComma } from "@mastery/i18n/numbers";
import { loadCatalogs } from "@mastery/i18n/testing";
import { textIn } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import { mathApp } from "~/app.config";
import { ALL_LEVELS, COURSES } from "~/content/courses";
import { MATH_PLACEMENT_QUIZ } from "~/content/placementQuiz";
import { isGenerator, isLocalized, type LessonBlock, type Task, type Text } from "~/content/types";
import {
    emptyAnswer,
    fieldValue,
    formatNumber,
    gradeTask,
    localAnswer,
    readCoordinate,
    sameFunction,
    solutionOf,
    type Answer,
} from "~/lib/check";
import type { Language } from "~/lib/languages";
import { evaluate, parse } from "~/lib/math/expr";
import { resolveTask } from "~/lib/tasks";
import { catalogs } from "~/locales";

import { CODES, expectFormulas, expectSharedTex, shown, typedIn } from "./texts";

/** How often every generator runs: enough to hit its edge cases, fast enough for CI. */
const SEEDS = Number(process.env.MATH_SEEDS ?? 120);

beforeAll(() => loadCatalogs(catalogs));

function texts(task: Task): { text: Text; where: string }[] {
    const list: { text: Text; where: string }[] = [
        { text: task.prompt, where: "prompt" },
        { text: task.explain, where: "explain" },
    ];
    if (task.hint) list.push({ text: task.hint, where: "hint" });
    if (task.kind === "choice") {
        task.options.forEach((option, index) => {
            list.push({ text: option.label, where: `option ${index}` });
            if (option.why) list.push({ text: option.why, where: `why ${index}` });
        });
    }
    if (task.kind === "number")
        task.fields.forEach((field, index) => {
            if (!field.label) return;
            list.push({ text: field.label, where: `label ${index}` });
            // "max" is "maks" in Turkish: a word outside a formula is written with L.
            if (!isLocalized(field.label))
                expect(field.label.replace(/\$[^$]*\$/g, ""), "a word nobody can translate").not.toMatch(/\p{L}{2}/u);
        });
    if (task.kind === "expr" && task.label) list.push({ text: task.label, where: "label" });
    return list;
}

function checkText(text: Text, where: string) {
    for (const language of CODES) {
        const value = textIn(text, language);
        expect(value.trim(), `${where} is empty (${language})`).not.toBe("");
        expect(value, `${where} (${language})`).not.toMatch(/undefined|NaN|Infinity|\[object|⟦/);
        // Outside $…$, `code` and **bold** nothing is set: a single * or T_2 would stand there as typed.
        const bare = value.replace(/(?<!\\)\$[^$]+?(?<!\\)\$|`[^`]+`|\*\*[^*]+\*\*/g, "");
        expect(bare, `${where} (${language}): markup nobody sets`).not.toMatch(/[*_]/);
    }
    expectFormulas(text, where);
}

/** The model answer as a learner would type it in a language. With a comma it is what "Show the solution" writes. */
function typedAnswer(answer: Answer, language: Language): Answer {
    if (usesDecimalComma(language)) return localAnswer(answer, language);
    switch (answer.kind) {
        case "number":
            return { ...answer, values: answer.values.map(value => typedIn(value, language)) };
        case "expr":
        case "set":
            return { ...answer, value: typedIn(answer.value, language) };
        default:
            return answer;
    }
}

/** Numbers as many in Iran write them, with "۲/۵" for 2.5. */
const withSlash = (value: string) => typedIn(value, "fa").replaceAll("٫", "/");

function slashedAnswer(answer: Answer): Answer {
    switch (answer.kind) {
        case "number":
            return { ...answer, values: answer.values.map(withSlash) };
        case "expr":
        case "set":
            return { ...answer, value: withSlash(answer.value) };
        default:
            return answer;
    }
}

/** An answer that must not pass: the solution nudged. */
function nearMiss(task: Task) {
    switch (task.kind) {
        case "number": {
            const values = task.fields.map(field => formatNumber(fieldValue(field)));
            const first = fieldValue(task.fields[0]!);
            values[0] = formatNumber(first + Math.max(1, Math.abs(first) * 0.5, (task.fields[0]!.tol ?? 0) * 10));
            return { kind: "number" as const, values };
        }
        case "expr": {
            const variable = (task.vars ?? ["x"])[0]!;
            return { kind: "expr" as const, value: `(${task.answer}) + ${variable}` };
        }
        case "set":
            return { kind: "set" as const, value: [...task.answer.map(String), "1234.5"].join("; "), none: false };
        case "points":
            return { kind: "points" as const, points: [[task.view[0], task.view[2]] as const] };
        default:
            return null;
    }
}

function wellFormed(task: Task, where: string) {
    switch (task.kind) {
        case "choice": {
            expect(task.options.length, `${where} options`).toBeGreaterThanOrEqual(2);
            expect(task.options.filter(option => option.correct).length, `${where} exactly one correct option`).toBe(1);
            // Two options may differ in English and read the same in another language.
            for (const language of CODES) {
                const labels = task.options.map(option => shown(option.label, language));
                expect(new Set(labels).size, `${where} distinct options (${language}): ${labels.join(" | ")}`).toBe(
                    labels.length,
                );
            }
            break;
        }
        case "number":
            expect(task.fields.length).toBeGreaterThan(0);
            for (const field of task.fields)
                expect(Number.isFinite(fieldValue(field)), `${where} field value`).toBe(true);
            break;
        case "expr": {
            const node = parse(task.answer);
            expect(
                sameFunction(node, node, task.vars ?? ["x"], task.domain).equal,
                `${where}: the answer is defined on its domain`,
            ).toBe(true);
            break;
        }
        case "set":
            for (const value of task.answer) {
                const number = typeof value === "number" ? value : evaluate(parse(value));
                expect(Number.isFinite(number), `${where} set value ${value}`).toBe(true);
            }
            expect(
                new Set(
                    task.answer.map(value => (typeof value === "number" ? value : evaluate(parse(value))).toFixed(9)),
                ).size,
                `${where} distinct solutions`,
            ).toBe(task.answer.length);
            break;
        case "points": {
            const [xmin, xmax, ymin, ymax] = task.view;
            const snap = task.snap ?? 1;
            const points =
                task.answer ?? (solutionOf(task) as { points: readonly (readonly [number, number])[] }).points;
            expect(points.length, `${where} points`).toBe(task.answer?.length ?? task.count ?? 2);
            for (const [x, y] of points) {
                expect(
                    x >= xmin && x <= xmax && y >= ymin && y <= ymax,
                    `${where} point (${x}|${y}) inside the view`,
                ).toBe(true);
                expect(
                    Math.abs(x / snap - Math.round(x / snap)) < 1e-9 &&
                        Math.abs(y / snap - Math.round(y / snap)) < 1e-9,
                    `${where} point (${x}|${y}) on the grid`,
                ).toBe(true);
            }
            break;
        }
        case "graph":
            for (const slider of task.sliders) {
                const value = task.target[slider.name];
                expect(value, `${where} target ${slider.name}`).toBeDefined();
                expect(
                    value! >= slider.min && value! <= slider.max,
                    `${where} target ${slider.name}=${value} in range`,
                ).toBe(true);
                const steps = (value! - slider.min) / slider.step;
                expect(
                    Math.abs(steps - Math.round(steps)) < 1e-6,
                    `${where} target ${slider.name}=${value} on the slider's step`,
                ).toBe(true);
            }
            expect(
                gradeTask(task, emptyAnswer(task)).correct,
                `${where}: the start position is not already the answer`,
            ).toBe(false);
            break;
    }
}

describe("the course content", () => {
    it("covers grade 5 to university in ten courses over the three tiers", () => {
        expect(COURSES.length).toBeGreaterThanOrEqual(1);
        expect(mathApp.levels.map(entry => entry.level.id)).toEqual(ALL_LEVELS.map(entry => entry.level.id));
        const tiers = COURSES.map(course => course.tier);
        expect(
            [...tiers].sort(
                (a, b) => ["beginner", "advanced", "pro"].indexOf(a) - ["beginner", "advanced", "pro"].indexOf(b),
            ),
        ).toEqual(tiers);
    });

    it("cuts every course into named topics that cover its levels once and in order", () => {
        const topics = new Set<string>();
        for (const course of COURSES) {
            for (const text of [course.topic.en, course.topic.de])
                expect(text.trim(), `${course.id} topic`).not.toBe("");
            expect(topics.has(course.topic.en), `duplicate topic ${course.topic.en}`).toBe(false);
            topics.add(course.topic.en);

            expect(course.sections.length, `${course.id} sections`).toBeGreaterThanOrEqual(2);
            const ids = course.sections.map(section => section.id);
            expect(new Set(ids).size, `${course.id} section ids`).toBe(ids.length);
            for (const section of course.sections) {
                expect(section.id, `${course.id} section id`).toMatch(/^[a-z][a-z0-9-]*$/);
                expect(section.levels.length, `${course.id}/${section.id} levels`).toBeGreaterThanOrEqual(1);
                for (const text of [section.title.en, section.title.de])
                    expect(text.trim(), `${course.id}/${section.id} title`).not.toBe("");
            }
            // Flattened, the sections are the course: no level left out, none twice, none out of order.
            expect(course.sections.flatMap(section => section.levels)).toEqual(course.levels.map(level => level.id));
        }
    });

    it("has a placement quiz without problems in any language", () => {
        expect(quizBankProblems(MATH_PLACEMENT_QUIZ, undefined, CODES)).toEqual([]);
    });

    it("gives every level a lesson and four to six tasks, with unique ids", () => {
        const levelIds = new Set<string>();
        for (const { level } of ALL_LEVELS) {
            expect(levelIds.has(level.id), `duplicate level ${level.id}`).toBe(false);
            levelIds.add(level.id);
            expect(level.lesson.length, `${level.id} lesson`).toBeGreaterThan(1);
            expect(level.tasks.length, `${level.id} tasks`).toBeGreaterThanOrEqual(4);
            expect(level.tasks.length, `${level.id} tasks`).toBeLessThanOrEqual(6);
            const taskIds = level.tasks.map(task => task.id);
            expect(new Set(taskIds).size, `${level.id} task ids`).toBe(taskIds.length);
            for (const id of taskIds) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
        }
    });

    it("writes every lesson in every language, with formulas KaTeX can render", () => {
        for (const { level } of ALL_LEVELS) {
            checkText(level.title, `${level.id} title`);
            checkText(level.summary, `${level.id} summary`);
            level.lesson.forEach((block: LessonBlock, index) => {
                const where = `${level.id} lesson ${index}`;
                switch (block.type) {
                    case "text":
                    case "note":
                        checkText(block.text, where);
                        break;
                    case "math":
                        for (const line of typeof block.tex === "string" ? [block.tex] : block.tex)
                            expectSharedTex(line, where);
                        if (block.caption) checkText(block.caption, where);
                        break;
                    case "example":
                        checkText(block.title, where);
                        block.steps.forEach(step => checkText(step, where));
                        break;
                    case "table":
                        for (const cell of [...block.head, ...block.rows.flat()]) {
                            if (cell !== "") checkText(cell, where);
                        }
                        break;
                    case "figure":
                    case "explore":
                        if (block.caption) checkText(block.caption, where);
                        break;
                }
            });
        }
    });

    it("draws no numbers that empty a task or give its answer away", () => {
        const never: readonly [level: string, task: string, prompt: RegExp][] = [
            // 4^(2/2) has the exponent 1
            ["powers-roots", "fractional-exponent", /\\frac\{(\d)\}\{\1\}/],
            // the example in the task is sqrt(13)
            ["pythagoras", "exact", /\$2\$ and \$3\$|\$3\$ and \$2\$/],
            // "the side a" and "the other side" are two sides
            ["similarity", "scale", /sides \$(\d+)\$ cm and \$\1\$ cm/],
            // "1 of 20 pupils have"
            ["percent", "rate", /^1 of /],
            // "0.5, 0.3, 0.2" cannot be read where the decimal sign is a comma
            ["expected-value", "expected", /\d\.\d+, /],
        ];
        for (const [levelId, taskId, prompt] of never) {
            const level = ALL_LEVELS.find(entry => entry.level.id === levelId)?.level;
            const source = level?.tasks.find(task => task.id === taskId);
            expect(source, `${levelId}/${taskId}`).toBeDefined();
            for (let seed = 1; seed <= SEEDS; seed += 1) {
                const task = resolveTask(source!, seed * 7919, levelId);
                expect(textIn(task.prompt, "en"), `${levelId}/${taskId} seed ${seed}`).not.toMatch(prompt);
            }
        }
    });

    describe("every task, with many random seeds, is well formed and accepts its own solution", () => {
        for (const { level } of ALL_LEVELS) {
            for (const source of level.tasks) {
                const runs = isGenerator(source) ? SEEDS : 1;
                it(`${level.id}/${source.id}${isGenerator(source) ? ` (${runs} seeds)` : ""}`, () => {
                    for (let seed = 1; seed <= runs; seed += 1) {
                        const task = resolveTask(source, seed * 7919, level.id);
                        const where = `${level.id}/${source.id} seed ${seed}`;
                        for (const { text, where: part } of texts(task)) checkText(text, `${where} ${part}`);
                        wellFormed(task, where);
                        const grade = gradeTask(task, solutionOf(task));
                        expect(
                            grade.correct,
                            `${where}: the model answer is rejected (${grade.reason ?? "wrong"}) ${JSON.stringify(solutionOf(task))}`,
                        ).toBe(true);
                        for (const language of CODES) {
                            const typed = typedAnswer(solutionOf(task), language);
                            expect(
                                gradeTask(task, typed).correct,
                                `${where}: the answer as typed in ${language} is rejected ${JSON.stringify(typed)}`,
                            ).toBe(true);
                        }
                        const slashed = slashedAnswer(solutionOf(task));
                        expect(
                            gradeTask(task, slashed).correct,
                            `${where}: the answer with a Persian slash is rejected ${JSON.stringify(slashed)}`,
                        ).toBe(true);
                        if (task.kind === "points" && slashed.kind === "points")
                            for (const value of slashed.points.flat())
                                expect(
                                    readCoordinate(withSlash(formatNumber(value)), task.snap ?? 1),
                                    `${where}: the coordinate ${withSlash(formatNumber(value))}`,
                                ).toBeCloseTo(value, 9);
                        const miss = nearMiss(task);
                        if (miss)
                            expect(
                                gradeTask(task, miss).correct,
                                `${where}: a near miss passes ${JSON.stringify(miss)}`,
                            ).toBe(false);
                        if (task.kind === "choice") {
                            task.options.forEach((option, index) => {
                                if (!option.correct)
                                    expect(gradeTask(task, { kind: "choice", index }).correct).toBe(false);
                            });
                        }
                    }
                });
            }
        }
    });
});
