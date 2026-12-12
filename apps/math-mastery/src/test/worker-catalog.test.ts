// @vitest-environment node
import { describe, expect, it } from "vitest";

import { ALL_LEVELS, COURSES } from "~/content/courses";
import { MATH_EXTRAS_APP } from "~/lib/extrasSync";

import { MATH_COURSES, MATH_LEVEL_IDS } from "../../../../worker/src/catalogs/math";
import { findExtrasApp } from "../../../../worker/src/extras";

/**
 * The account Worker stores progress only for the level ids it was given
 * (`worker/src/catalogs/math.ts`) and answers any other id as rejected. A level added here but not
 * there would never reach the learner's other devices, so the two lists must stay the same.
 */
describe("the account Worker's Math catalog", () => {
    it("names exactly the course's levels", () => {
        expect([...MATH_LEVEL_IDS].sort()).toEqual(ALL_LEVELS.map(entry => entry.level.id).sort());
    });

    it("lists each course's levels in teaching order", () => {
        for (const course of COURSES) expect(MATH_COURSES[course.id]).toEqual(course.levels.map(level => level.id));
    });

    it("has the same exam courses as the Worker's extras registry", () => {
        const worker = findExtrasApp("math");
        expect(worker).not.toBeNull();
        expect([...worker!.courses].sort()).toEqual([...MATH_EXTRAS_APP.courses].sort());
        expect(worker!.shopItems.size).toBe(0);
        expect(worker!.arcadeGames.size).toBe(0);
    });
});
