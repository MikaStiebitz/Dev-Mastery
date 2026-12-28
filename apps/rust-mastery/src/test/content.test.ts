import { quizBankProblems } from "@mastery/app/quiz";
import { loadCatalogs } from "@mastery/i18n/testing";
import { localize, textIn } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import { rustApp } from "~/app.config";
import { ALL_LEVELS, COURSES } from "~/content/courses";
import { RUST_PLACEMENT_QUIZ } from "~/content/placementQuiz";
import { programText } from "~/content/program";
import { type LessonBlock, type Level, type Task, type Text } from "~/content/types";
import { acceptedOrders, applyFix, gradeTask } from "~/lib/check";
import { highlight, tokenize } from "~/lib/highlight";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

import { hasProPack, packLevels, PLAYABLE_LEVELS, stubTexts } from "./proPack";
import { solutionOf } from "./solutions";

function forEachText(task: Task, visit: (text: Text, where: string) => void) {
    visit(task.prompt, "prompt");
    visit(task.explain, "explain");
    if (task.hint) visit(task.hint, "hint");
    if (task.kind === "choice") {
        task.options.forEach((option, index) => {
            visit(option.label, `option ${index}`);
            if (option.why) visit(option.why, `why ${index}`);
        });
    }
    if (task.kind === "fix") task.options.forEach((option, index) => option.why && visit(option.why, `why ${index}`));
    if (task.kind === "lines" || task.kind === "blank")
        Object.entries(task.wrong ?? {}).forEach(([key, note]) => visit(note, `wrong ${key}`));
}

function forEachLevelText(level: Level, visit: (text: Text, where: string) => void) {
    visit(level.title, "title");
    visit(level.summary, "summary");
    level.lesson.forEach((block, index) => {
        if (block.type === "text" || block.type === "note") visit(block.text, `lesson ${index}`);
        else if (block.caption) visit(block.caption, `caption ${index}`);
    });
}

const CODES = LANGUAGES.map(language => language.code);
/** How an option reads: without its marks, and with upper and lower case alike. */
const shown = (text: Text, language: string) =>
    textIn(text, language).replace(/`/g, "").trim().toLocaleLowerCase(language);

beforeAll(() => loadCatalogs(catalogs));

const tasks = PLAYABLE_LEVELS.flatMap(entry => entry.level.tasks.map(task => ({ entry, task })));

describe("the course content", () => {
    it("has three courses in the three tiers, with the levels the app config lists", () => {
        expect(COURSES.map(course => course.tier)).toEqual(["beginner", "advanced", "pro"]);
        expect(rustApp.levels.map(entry => entry.level.id)).toEqual(ALL_LEVELS.map(entry => entry.level.id));
        expect(ALL_LEVELS.length).toBeGreaterThanOrEqual(20);
    });

    it.skipIf(!hasProPack)("has a pack that matches the paid stubs, in order", () => {
        expect(packLevels.map(level => ({ id: level.id, title: level.title.en, summary: level.summary.en }))).toEqual(
            stubTexts,
        );
    });

    it("gives every level a lesson and four to six tasks, with unique ids", () => {
        const levelIds = new Set<string>();
        for (const { level } of PLAYABLE_LEVELS) {
            expect(levelIds.has(level.id), `duplicate level ${level.id}`).toBe(false);
            levelIds.add(level.id);
            expect(level.id).toMatch(/^[a-z][a-z0-9-]{0,63}$/);
            expect(level.lesson.length, `${level.id} lesson`).toBeGreaterThan(0);
            expect(level.tasks.length, `${level.id} tasks`).toBeGreaterThanOrEqual(4);
            expect(level.tasks.length, `${level.id} tasks`).toBeLessThanOrEqual(6);
            const taskIds = level.tasks.map(task => task.id);
            expect(new Set(taskIds).size, `${level.id} task ids`).toBe(taskIds.length);
        }
    });

    it.each(CODES)("leaves no text empty in %s", language => {
        const filled = (id: string) => (text: Text, where: string) =>
            expect(textIn(text, language).trim(), `${id} ${where}`).not.toBe("");
        for (const { entry, task } of tasks) forEachText(task, filled(`${entry.level.id}/${task.id}`));
        for (const { level } of PLAYABLE_LEVELS) forEachLevelText(level, filled(level.id));
        for (const course of COURSES) {
            filled(course.id)(course.title, "title");
            filled(course.id)(course.description, "description");
        }
    });

    it.each(CODES)("offers options that read differently in %s", language => {
        for (const { entry, task } of tasks) {
            if (task.kind !== "choice") continue;
            const labels = task.options.map(option => shown(option.label, language));
            expect(new Set(labels).size, `${entry.level.id}/${task.id}`).toBe(labels.length);
        }
        for (const question of RUST_PLACEMENT_QUIZ) {
            const labels = question.options.map(option => shown(option, language));
            expect(new Set(labels).size, `placement ${question.id}`).toBe(labels.length);
        }
    });

    it("has a placement quiz without problems in any language", () => {
        expect(quizBankProblems(RUST_PLACEMENT_QUIZ, undefined, CODES)).toEqual([]);
    });

    it("shows the same program in every language: only the words of a comment change", () => {
        const programs = PLAYABLE_LEVELS.flatMap(({ level }) =>
            level.lesson.filter((block): block is Extract<LessonBlock, { type: "code" }> => block.type === "code"),
        );
        const codeOf = (program: string) =>
            program
                .split("\n")
                .map(line => tokenize(line).map(token => (token.kind === "comment" ? "//" : token.text)));
        expect(programs.filter(block => typeof block.code !== "string").length).toBeGreaterThan(5);
        for (const { code } of programs)
            for (const language of CODES)
                expect(codeOf(programText(code, language))).toEqual(codeOf(programText(code, "en")));
    });

    it("keeps no left-over placeholder characters", () => {
        for (const { entry, task } of tasks) {
            const blob = JSON.stringify(task);
            expect(blob, `${entry.level.id}/${task.id}`).not.toMatch(/§|TODO|FIXME/);
        }
    });

    it("keeps code marks out of titles, which buttons, the course map and the browser tab show as plain text", () => {
        for (const course of COURSES) {
            for (const text of [course.title, ...course.levels.map(level => level.title)]) {
                for (const language of CODES) expect(localize(text, language), text.en).not.toContain("`");
            }
        }
    });

    describe("every task is solvable and checkable", () => {
        for (const { entry, task } of tasks) {
            it(`${entry.level.id}/${task.id} (${task.kind}) accepts its own solution`, () => {
                expect(gradeTask(task, solutionOf(task)).correct).toBe(true);
            });
        }
    });

    describe("task data is well formed", () => {
        for (const { entry, task } of tasks) {
            const name = `${entry.level.id}/${task.id}`;
            if (task.kind === "choice") {
                it(`${name}: one right option, wrong ones explained`, () => {
                    expect(task.options.length).toBeGreaterThanOrEqual(2);
                    expect(task.options.filter(option => option.correct)).toHaveLength(1);
                    for (const option of task.options.filter(option => !option.correct)) {
                        expect(option.why, `${name} wrong option "${String(option.label)}" needs a why`).toBeTruthy();
                    }
                    expect(new Set(task.options.map(option => JSON.stringify(option.label))).size).toBe(
                        task.options.length,
                    );
                });
            }
            if (task.kind === "lines") {
                it(`${name}: answer lines exist, the message is a rustc error`, () => {
                    const count = task.code.split("\n").length;
                    expect(task.answer.length).toBeGreaterThan(0);
                    for (const line of task.answer) expect(line >= 1 && line <= count).toBe(true);
                    expect(task.answer.length).toBeLessThan(count);
                    expect(task.error).toMatch(/^(error|warning)(\[E\d{4}\])?:/);
                });
            }
            if (task.kind === "fix") {
                it(`${name}: target in range, exactly one right change, wrong ones explained`, () => {
                    const count = task.code.split("\n").length;
                    expect(task.target[0]).toBeGreaterThanOrEqual(1);
                    expect(task.target[1]).toBeLessThanOrEqual(count);
                    expect(task.target[0]).toBeLessThanOrEqual(task.target[1]);
                    expect(task.options.filter(option => option.ok)).toHaveLength(1);
                    expect(task.error).toMatch(/^(error|warning)(\[E\d{4}\])?:/);
                    for (const option of task.options.filter(option => !option.ok)) {
                        expect(
                            option.message ?? option.why,
                            `${name} wrong change needs a message or why`,
                        ).toBeTruthy();
                        if (option.message) expect(option.message).toMatch(/^(error|warning)(\[E\d{4}\])?:/);
                    }
                    const fixed = applyFix(task.code, task.target, task.options.find(option => option.ok)!.code);
                    expect(fixed).not.toBe(task.code);
                });
            }
            if (task.kind === "arrange") {
                it(`${name}: start is a shuffle, accepted orders are permutations`, () => {
                    const n = task.lines.length;
                    expect(n).toBeGreaterThanOrEqual(3);
                    const identity = task.lines.map((_, index) => index);
                    const isPermutation = (order: readonly number[]) =>
                        order.length === n && [...order].sort((a, b) => a - b).every((value, index) => value === index);
                    expect(isPermutation(task.start)).toBe(true);
                    expect([...task.start]).not.toEqual(identity);
                    for (const order of acceptedOrders(task)) expect(isPermutation(order)).toBe(true);
                    // The start must not already be accepted.
                    expect(gradeTask(task, { kind: "arrange", order: [...task.start] }).correct).toBe(false);
                });
            }
            if (task.kind === "blank") {
                it(`${name}: every blank has a marker, answers and (if given) a word bank that contains one`, () => {
                    task.blanks.forEach((blank, index) => {
                        expect(task.code, `marker __${index + 1}__`).toContain(`__${index + 1}__`);
                        expect(blank.accept.length).toBeGreaterThan(0);
                        if (blank.choices) {
                            expect(blank.accept.some(answer => blank.choices!.includes(answer))).toBe(true);
                            expect(new Set(blank.choices).size).toBe(blank.choices.length);
                        }
                    });
                    const markers = [...task.code.matchAll(/__(\d+)__/g)].map(match => Number(match[1]));
                    expect(Math.max(...markers)).toBe(task.blanks.length);
                });
            }
        }
    });

    it("highlights every code sample without losing a character", () => {
        const samples: string[] = [];
        for (const { level } of PLAYABLE_LEVELS) {
            for (const block of level.lesson) {
                if (block.type === "code") samples.push(...CODES.map(language => programText(block.code, language)));
                if (block.type === "error") samples.push(block.message);
            }
        }
        for (const { task } of tasks) {
            if ("code" in task && task.code) samples.push(task.code);
            if (task.kind === "arrange") samples.push(task.lines.join("\n"));
            if (task.kind === "fix") samples.push(...task.options.map(option => option.code));
        }
        expect(samples.length).toBeGreaterThan(100);
        for (const sample of samples) {
            const joined = highlight(sample)
                .map(line => line.map(token => token.text).join(""))
                .join("\n");
            expect(joined).toBe(sample);
        }
    });

    it("uses each task kind somewhere", () => {
        const kinds = new Set(tasks.map(entry => entry.task.kind));
        expect([...kinds].sort()).toEqual(["arrange", "blank", "choice", "fix", "lines"]);
    });
});
