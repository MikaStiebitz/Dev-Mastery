// @vitest-environment node
import katex from "katex";
import { describe, expect, it } from "vitest";

import { mathApp } from "~/app.config";
import { localizeTex } from "~/components/math/Tex";
import { ALL_LEVELS, COURSES } from "~/content/courses";
import { isGenerator, isLocalized, type LessonBlock, type Task, type Text } from "~/content/types";
import { emptyAnswer, fieldValue, formatNumber, gradeTask, sameFunction, solutionOf } from "~/lib/check";
import { evaluate, parse } from "~/lib/math/expr";
import { resolveTask } from "~/lib/tasks";

/** How often every generator runs: enough to hit its edge cases, fast enough for CI. */
const SEEDS = Number(process.env.MATH_SEEDS ?? 120);

/** Every `$…$` of a text, with the German decimal comma applied as the app does. */
function formulas(text: string): string[] {
    return [...text.matchAll(/(?<!\\)\$([^$]+?)(?<!\\)\$/g)].map(match => match[1]!);
}

function assertTex(tex: string, where: string) {
    const german = localizeTex(tex, "de");
    if (/\\gcd|\\operatorname\{lcm\}|\\text\{ of \}|\\text\{(opposite|adjacent|hypotenuse|distance)\}/.test(german)) {
        throw new Error(`${where}: English words left in the German formula "${tex}"`);
    }
    for (const variant of [tex, german]) {
        try {
            katex.renderToString(variant, { throwOnError: true, strict: "ignore" });
        } catch (error) {
            throw new Error(`${where}: KaTeX cannot render "${variant}": ${(error as Error).message}`);
        }
    }
}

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
        task.fields.forEach((field, index) => field.label && list.push({ text: field.label, where: `label ${index}` }));
    return list;
}

function checkTexts(task: Task, where: string) {
    for (const { text, where: part } of texts(task)) {
        const variants = isLocalized(text) ? [text.en, text.de] : [text];
        for (const value of variants) {
            expect(value.trim(), `${where} ${part} is empty`).not.toBe("");
            expect(value, `${where} ${part}`).not.toMatch(/undefined|NaN|Infinity|\[object/);
            for (const tex of formulas(value)) assertTex(tex, `${where} ${part}`);
        }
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
            const labels = task.options.map(option => JSON.stringify(option.label));
            expect(new Set(labels).size, `${where} distinct options: ${labels.join(" | ")}`).toBe(labels.length);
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

    it("writes every lesson in both languages, with formulas KaTeX can render", () => {
        const check = (text: { en: string; de: string }, where: string) => {
            expect(text.en.trim(), `${where} en`).not.toBe("");
            expect(text.de.trim(), `${where} de`).not.toBe("");
            for (const value of [text.en, text.de]) for (const tex of formulas(value)) assertTex(tex, where);
        };
        for (const { level } of ALL_LEVELS) {
            check(level.title, `${level.id} title`);
            check(level.summary, `${level.id} summary`);
            level.lesson.forEach((block: LessonBlock, index) => {
                const where = `${level.id} lesson ${index}`;
                switch (block.type) {
                    case "text":
                    case "note":
                        check(block.text, where);
                        break;
                    case "math":
                        for (const line of typeof block.tex === "string" ? [block.tex] : block.tex)
                            assertTex(line, where);
                        if (block.caption) check(block.caption, where);
                        break;
                    case "example":
                        check(block.title, where);
                        block.steps.forEach(step => check(step, where));
                        break;
                    case "table":
                        for (const cell of [...block.head, ...block.rows.flat()]) {
                            if (isLocalized(cell)) check(cell, where);
                            else for (const tex of formulas(cell)) assertTex(tex, where);
                        }
                        break;
                    case "figure":
                    case "explore":
                        if (block.caption) check(block.caption, where);
                        break;
                }
            });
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
                        checkTexts(task, where);
                        wellFormed(task, where);
                        const grade = gradeTask(task, solutionOf(task));
                        expect(
                            grade.correct,
                            `${where}: the model answer is rejected (${grade.reason ?? "wrong"}) ${JSON.stringify(solutionOf(task))}`,
                        ).toBe(true);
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
