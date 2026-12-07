// @vitest-environment node
import { describe, expect, it } from "vitest";

import { ALL_LEVELS, COURSE_IDS, COURSE_LEVELS } from "~/content";
import { PYTHON_EXTRAS_APP } from "~/lib/extrasSync";

import { PYTHON_COURSES, PYTHON_LEVEL_IDS } from "../../../../worker/src/catalogs/python";
import { findExtrasApp } from "../../../../worker/src/extras";

/**
 * The account Worker stores progress only for the level ids it was given
 * (`worker/src/catalogs/python.ts`) and answers any other id as rejected. A level added here but not
 * there would never reach the learner's other devices, so the two lists must stay the same.
 */
describe("the account Worker's Python catalog", () => {
    it("names exactly the course's levels", () => {
        expect([...PYTHON_LEVEL_IDS].sort()).toEqual(ALL_LEVELS.map(level => level.id).sort());
    });

    it("lists each course's levels in teaching order", () => {
        for (const id of COURSE_IDS) expect(PYTHON_COURSES[id]).toEqual(COURSE_LEVELS[id].map(level => level.id));
    });

    it("lists each level once", () => {
        expect(new Set(PYTHON_LEVEL_IDS).size).toBe(PYTHON_LEVEL_IDS.length);
    });

    it("has the same exam courses as the Worker's extras registry", () => {
        const worker = findExtrasApp("python");
        expect(worker).not.toBeNull();
        expect([...worker!.courses].sort()).toEqual([...PYTHON_EXTRAS_APP.courses].sort());
        expect(worker!.shopItems.size).toBe(0);
        expect(worker!.arcadeGames.size).toBe(0);
    });
});
