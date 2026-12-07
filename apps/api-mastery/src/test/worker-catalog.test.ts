// @vitest-environment node
import { describe, expect, it } from "vitest";

import { ALL_LEVELS, COURSES } from "~/content";
import { API_EXTRAS_APP } from "~/lib/extrasSync";

import { API_COURSES, API_LEVEL_IDS } from "../../../../worker/src/catalogs/api";
import { findExtrasApp } from "../../../../worker/src/extras";

/**
 * The account Worker stores progress only for the level ids it was given
 * (`worker/src/catalogs/api.ts`) and answers any other id as rejected. A level added here but not
 * there would never reach the learner's other devices, so the two lists must stay the same.
 */
describe("the account Worker's API catalog", () => {
    it("names exactly the app's levels", () => {
        expect([...API_LEVEL_IDS].sort()).toEqual(ALL_LEVELS.map(entry => entry.level.id).sort());
    });

    it("lists each course's levels in teaching order", () => {
        for (const course of COURSES) expect(API_COURSES[course.id]).toEqual(course.levels.map(level => level.id));
        expect(Object.keys(API_COURSES)).toEqual(COURSES.map(course => course.id));
    });

    it("has the same exam courses as the Worker's extras registry", () => {
        const worker = findExtrasApp("api");
        expect(worker).not.toBeNull();
        expect([...worker!.courses].sort()).toEqual([...API_EXTRAS_APP.courses].sort());
    });
});
