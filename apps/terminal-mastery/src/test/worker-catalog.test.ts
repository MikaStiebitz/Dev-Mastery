// @vitest-environment node
import { describe, expect, it } from "vitest";

import { COURSES } from "~/content";
import { TERMINAL_EXTRAS_APP } from "~/lib/extrasSync";

import { TERMINAL_COURSES, TERMINAL_LEVEL_IDS } from "../../../../worker/src/catalogs/terminal";
import { findExtrasApp } from "../../../../worker/src/extras";

/**
 * The account Worker stores progress only for the level ids it was given
 * (`worker/src/catalogs/terminal.ts`) and answers any other id as rejected. A level added here but not
 * there would never reach the learner's other devices, so the two lists must stay the same.
 */
describe("the account Worker's Terminal catalog", () => {
    it("names exactly the courses' levels", () => {
        const ids = COURSES.flatMap(course => course.levels.map(level => level.id));
        expect([...TERMINAL_LEVEL_IDS].sort()).toEqual([...ids].sort());
    });

    it("lists each course's levels in teaching order", () => {
        for (const course of COURSES) expect(TERMINAL_COURSES[course.id]).toEqual(course.levels.map(level => level.id));
    });

    it("has the same exam courses as the Worker's extras registry", () => {
        const worker = findExtrasApp("terminal");
        expect(worker).not.toBeNull();
        expect([...worker!.courses].sort()).toEqual([...TERMINAL_EXTRAS_APP.courses].sort());
        expect(worker!.shopItems.size).toBe(0);
        expect(worker!.arcadeGames.size).toBe(0);
    });
});
