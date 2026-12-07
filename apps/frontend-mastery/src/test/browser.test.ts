// @vitest-environment node
import type { Browser, Page } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { BATTLES } from "~/content/battles";
import { CSS_BASICS } from "~/content/css-basics";
import { TAILWIND } from "~/content/tailwind";

import { launchBrowser, openHarness, type Harness } from "./browser";

let browser: Browser;
let page: Page;
let harness: Harness;

beforeAll(async () => {
    browser = await launchBrowser();
    ({ page, harness } = await openHarness(browser));
});
afterAll(async () => {
    await page?.close();
    await browser?.close();
});

describe("pipeline smoke", () => {
    it("grades a css level", async () => {
        const level = CSS_BASICS[0]!;
        const bad = await harness.gradeLevel("css", { ...level.starter }, level.tasks);
        expect(bad.tasks[0]!.passed).toBe(false);
        const good = await harness.gradeLevel("css", { ...level.starter, ...level.solution }, level.tasks);
        expect(good.tasks.every(t => t.failure === null)).toBe(true);
    });
    it("grades a tailwind level", async () => {
        const level = TAILWIND[0]!;
        const bad = await harness.gradeLevel("tailwind", { ...level.starter }, level.tasks);
        expect(bad.tasks[0]!.passed).toBe(false);
        const good = await harness.gradeLevel("tailwind", { ...level.starter, ...level.solution }, level.tasks);
        expect(good.error).toBeNull();
        expect(good.tasks.every(t => t.failure === null)).toBe(true);
    });
    it("scores a battle", async () => {
        const battle = BATTLES[0]!;
        expect(await harness.battleMatch(battle.target, battle.solution)).toBeGreaterThanOrEqual(99);
        expect(await harness.battleMatch(battle.target, battle.wrong![0] as never)).toBeLessThan(99);
        expect(await harness.battleMatch(battle.target, battle.starter)).toBeLessThan(90);
    });
});
