// @vitest-environment node
import { describe, expect, it } from "vitest";

import { ALL_LEVELS, COURSES } from "~/content";
import { NETWORK_EXTRAS_APP } from "~/lib/extrasSync";

import { NETWORK_COURSES, NETWORK_LEVEL_IDS } from "../../../../worker/src/catalogs/network";
import { findExtrasApp } from "../../../../worker/src/extras";

/**
 * The account Worker stores progress only for the level ids it was given
 * (`worker/src/catalogs/network.ts`) and answers any other id as rejected. A level added here but
 * not there would never reach the learner's other devices, so the two lists must stay the same.
 */
describe("the account Worker's Network catalog", () => {
    it("names exactly the app's levels", () => {
        expect([...NETWORK_LEVEL_IDS].sort()).toEqual(ALL_LEVELS.map(entry => entry.level.id).sort());
    });

    it("lists each course's levels in teaching order", () => {
        for (const course of COURSES) expect(NETWORK_COURSES[course.id]).toEqual(course.levels.map(level => level.id));
        expect(Object.keys(NETWORK_COURSES)).toEqual(COURSES.map(course => course.id));
    });

    it("has the same exam courses as the Worker's extras registry", () => {
        const worker = findExtrasApp("network");
        expect(worker).not.toBeNull();
        expect([...worker!.courses].sort()).toEqual([...NETWORK_EXTRAS_APP.courses].sort());
    });
});
