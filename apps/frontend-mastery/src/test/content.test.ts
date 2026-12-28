// @vitest-environment node
import { loadCatalogs } from "@mastery/i18n/testing";
import { localize } from "@mastery/i18n/text";
import type { Browser, Page } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { ALL_LEVEL_IDS, BATTLES, BATTLE_COURSE, COURSES, EXAM_CAPSTONES } from "~/content";
import { BATTLE_STARS } from "~/content/types";
import type { Check, Files, LessonBlock, LevelContent, Localized } from "~/content/types";
import { DEFAULT_PREVIEW_WIDTH } from "~/content/types";
import { LANGUAGES } from "~/lib/languages";
import { sampleParts } from "~/lib/sample";
import { catalogs } from "~/locales";

import { launchBrowser, openHarness, type Harness } from "./browser";

/**
 * Every level is played for real, in Chrome: the starter must not already be solved, the solution
 * must pass every task, and each listed wrong answer must fail at least one. The checks read computed
 * styles and element boxes from the rendered preview, so this proves the lessons are solvable and
 * that the grader is not fooled by the plausible mistakes.
 */

let browser: Browser;
let page: Page;
let harness: Harness;

beforeAll(async () => {
    await loadCatalogs(catalogs);
    browser = await launchBrowser();
    ({ page, harness } = await openHarness(browser));
});
afterAll(async () => {
    await page?.close();
    await browser?.close();
});

const SLUG = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

function expectText(text: Localized, where: string) {
    for (const { code } of LANGUAGES)
        expect(localize(text, code).trim().length, `${where} (${code})`).toBeGreaterThan(0);
}

/** Comments that are code themselves and so read the same everywhere. */
const CODE_COMMENT = /^(\.menu .*|grow shrink basis)$/;

/** A sample keeps its code in every language, and none of its words is left in English only. */
function expectSample(block: Extract<LessonBlock, { kind: "code" }>, where: string) {
    const words = block.words ?? [];
    const parts = sampleParts(block.code, words, "en");
    expect(parts.map(part => part.text).join(""), `${where}: the sample in English`).toBe(block.code);
    expect(
        parts.filter(part => part.words).map(part => part.text),
        `${where}: every word is found in the code, in order`,
    ).toEqual(words.map(text => text.en));
    for (const comment of block.code.matchAll(/\/\*(.*?)\*\//gs)) {
        const text = comment[1]!.trim();
        if (!CODE_COMMENT.test(text))
            expect(
                words.map(word => word.en),
                `${where}: the comment`,
            ).toContain(text);
    }
    for (const word of words) {
        expectText(word, `${where} sample`);
        // A translation must not end the comment it stands in.
        for (const { code } of LANGUAGES) expect(localize(word, code), `${where} (${code})`).not.toMatch(/\*\/|\n/);
    }
}

function checkSelectors(check: Check): string[] {
    switch (check.kind) {
        case "rel":
            return [check.a, check.b];
        case "no-overflow-x":
        case "headings":
        case "skip-link":
            return [];
        default:
            return [check.sel];
    }
}

function expectLevelShape(level: LevelContent) {
    expect(level.id, "id").toMatch(SLUG);
    expectText(level.title, `${level.id} title`);
    expectText(level.goal, `${level.id} goal`);
    expect(level.lesson.length, `${level.id} lesson blocks`).toBeGreaterThanOrEqual(2);
    for (const block of level.lesson) {
        if (block.kind === "code") {
            expect(block.code.trim().length).toBeGreaterThan(0);
            expectSample(block, level.id);
            if (block.caption) expectText(block.caption, `${level.id} caption`);
        } else expectText(block.text, `${level.id} lesson`);
    }
    expect(level.tasks.length, `${level.id} tasks`).toBeGreaterThanOrEqual(1);
    expect(new Set(level.tasks.map(task => task.id)).size, `${level.id} task ids`).toBe(level.tasks.length);
    for (const task of level.tasks) {
        expectText(task.prompt, `${level.id}/${task.id} prompt`);
        expect(task.checks.length, `${level.id}/${task.id} checks`).toBeGreaterThanOrEqual(1);
        for (const check of task.checks) {
            for (const sel of checkSelectors(check)) expect(sel.length).toBeGreaterThan(0);
            if (check.say) expectText(check.say, `${level.id}/${task.id} say`);
            // Without a `want` the learner would only read that the name is wrong.
            if (check.kind === "name" && check.match !== undefined)
                expect(
                    check.want ?? check.say,
                    `${level.id}/${task.id} ${check.sel}: a match needs a want`,
                ).toBeTruthy();
            if (check.kind === "style" || check.kind === "state") {
                const where = `${level.id}/${task.id} ${check.sel} ${check.prop}`;
                expect(
                    check.is !== undefined || check.match !== undefined || check.not !== undefined,
                    `${where}: needs is, match or not`,
                ).toBe(true);
                // A learner must never be shown a regular expression as "what is wanted".
                if (check.match !== undefined) expect(check.want, `${where}: a match needs a want`).toBeTruthy();
            }
        }
    }
    expect(level.hints.length, `${level.id} hints`).toBeGreaterThanOrEqual(2);
    level.hints.forEach((hint, index) => expectText(hint, `${level.id} hint ${index + 1}`));
    expect(level.wrong?.length ?? 0, `${level.id} wrong answers`).toBeGreaterThanOrEqual(1);
}

async function playLevel(level: LevelContent, engine: "css" | "tailwind") {
    const width = level.previewWidth ?? DEFAULT_PREVIEW_WIDTH;
    const starter: Files = { ...level.starter };
    const solved: Files = { ...level.starter, ...level.solution };

    const start = await harness.gradeLevel(engine, starter, level.tasks, width);
    expect(start.error, `${level.id}: starter error`).toBeNull();
    expect(
        start.tasks.some(task => !task.passed),
        `${level.id}: the starter must not be solved already`,
    ).toBe(true);

    const win = await harness.gradeLevel(engine, solved, level.tasks, width);
    expect(win.error, `${level.id}: solution error`).toBeNull();
    expect(
        win.tasks.filter(task => !task.passed).map(task => ({ task: task.id, failure: task.failure })),
        `${level.id}: the solution must pass every task`,
    ).toEqual([]);

    for (const [index, wrong] of (level.wrong ?? []).entries()) {
        const attempt = await harness.gradeLevel(engine, { ...level.starter, ...wrong }, level.tasks, width);
        expect(
            attempt.tasks.some(task => !task.passed),
            `${level.id}: wrong answer ${index + 1}${wrong.why ? ` (${wrong.why})` : ""} must fail a task`,
        ).toBe(true);
    }
}

describe("course catalogue", () => {
    it.each(LANGUAGES.map(({ code }) => code))("tells its levels apart by title: %s", language => {
        for (const course of COURSES) {
            const titles = course.levels.map(level => localize(level.title, language));
            expect(new Set(titles).size, course.id).toBe(titles.length);
        }
        const battles = BATTLES.map(battle => localize(battle.title, language));
        expect(new Set(battles).size, "battles").toBe(battles.length);
    });

    it("has unique level ids across every course and battle", () => {
        expect(new Set(ALL_LEVEL_IDS).size).toBe(ALL_LEVEL_IDS.length);
        for (const id of ALL_LEVEL_IDS) expect(id).toMatch(SLUG);
    });
});

for (const course of COURSES) {
    describe(`${course.id}`, () => {
        it("has its metadata", () => {
            expectText(course.title, "course title");
            expectText(course.description, "course description");
            expect(course.levels.length).toBeGreaterThan(0);
        });
        for (const level of course.levels) {
            it(`${level.id} is well formed`, () => expectLevelShape(level));
            it(`${level.id} plays: starter open, solution passes, wrong answers fail`, async () => {
                await playLevel(level, level.engine ?? course.engine);
            });
        }
    });

    describe(`${course.id} exam capstones`, () => {
        const capstones = EXAM_CAPSTONES[course.id as keyof typeof EXAM_CAPSTONES] ?? [];
        it("has at least two", () => expect(capstones.length).toBeGreaterThanOrEqual(2));
        for (const level of capstones) {
            it(`${level.id} is well formed`, () => {
                expect(level.id.startsWith("exam-")).toBe(true);
                expectLevelShape(level);
            });
            it(`${level.id} plays`, async () => {
                await playLevel(level, level.engine ?? course.engine);
            });
        }
    });
}

describe("battles", () => {
    it("has its metadata", () => {
        expectText(BATTLE_COURSE.title, "battles title");
        expect(BATTLES.length).toBeGreaterThanOrEqual(1);
    });
    for (const battle of BATTLES) {
        it(`${battle.id} is well formed`, () => {
            expect(battle.id).toMatch(SLUG);
            expectText(battle.title, `${battle.id} title`);
            expectText(battle.goal, `${battle.id} goal`);
            expect(battle.brief.length).toBeGreaterThanOrEqual(1);
            battle.brief.forEach((line, index) => expectText(line, `${battle.id} brief ${index + 1}`));
            expect(battle.hints.length).toBeGreaterThanOrEqual(2);
            battle.hints.forEach((hint, index) => expectText(hint, `${battle.id} hint ${index + 1}`));
            expect(battle.par).toBeGreaterThan(0);
            expect(battle.wrong?.length ?? 0).toBeGreaterThanOrEqual(1);
        });
        it(`${battle.id} plays: the solution matches, the starter and the wrong answers do not`, async () => {
            const solved = await harness.battleMatch(battle.target, battle.solution);
            expect(solved, `${battle.id}: the scene must render`).not.toBeNull();
            expect(solved!, `${battle.id}: the solution must reach three stars`).toBeGreaterThanOrEqual(
                BATTLE_STARS.three,
            );
            const start = await harness.battleMatch(battle.target, battle.starter);
            expect(start!, `${battle.id}: the starter is not solved`).toBeLessThan(BATTLE_STARS.one);
            for (const wrong of battle.wrong ?? []) {
                const got = await harness.battleMatch(battle.target, { html: wrong.html ?? "", css: wrong.css ?? "" });
                expect(got!, `${battle.id}: a wrong answer must not earn three stars`).toBeLessThan(BATTLE_STARS.three);
            }
            expect(battle.solution.html.length + battle.solution.css.length, `${battle.id}: par`).toBeLessThanOrEqual(
                battle.par,
            );
        });
    }
});
