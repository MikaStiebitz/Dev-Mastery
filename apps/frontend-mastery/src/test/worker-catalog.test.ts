// @vitest-environment node
import { describe, expect, it } from "vitest";

import { BATTLES, COURSES } from "~/content";
import { FRONTEND_EXTRAS_APP } from "~/lib/extrasSync";

import { FRONTEND_COURSES, FRONTEND_LEVEL_IDS } from "../../../../worker/src/catalogs/frontend";
import { findExtrasApp } from "../../../../worker/src/extras";

/**
 * The account Worker stores progress only for the level ids it was given
 * (`worker/src/catalogs/frontend.ts`) and answers any other id as rejected. A level added here but not
 * there would never reach the learner's other devices, so the two lists must stay the same.
 */
describe("the account Worker's Frontend catalog", () => {
    const ids = [
        ...COURSES.flatMap(course => course.levels.map(level => level.id)),
        ...BATTLES.map(battle => battle.id),
    ];

    it("names exactly the app's levels and battles", () => {
        expect([...FRONTEND_LEVEL_IDS].sort()).toEqual([...ids].sort());
    });

    it("lists each course's levels in teaching order, and the battles last", () => {
        for (const course of COURSES) expect(FRONTEND_COURSES[course.id]).toEqual(course.levels.map(level => level.id));
        expect(FRONTEND_COURSES.battles).toEqual(BATTLES.map(battle => battle.id));
        expect(Object.keys(FRONTEND_COURSES)).toEqual([...COURSES.map(course => course.id), "battles"]);
    });

    it("lists each level once", () => {
        expect(new Set(FRONTEND_LEVEL_IDS).size).toBe(FRONTEND_LEVEL_IDS.length);
    });

    it("has the same exam courses as the Worker's extras registry", () => {
        const worker = findExtrasApp("frontend");
        expect(worker).not.toBeNull();
        expect([...worker!.courses].sort()).toEqual([...FRONTEND_EXTRAS_APP.courses].sort());
        expect(worker!.shopItems.size).toBe(0);
        expect(worker!.arcadeGames.size).toBe(0);
    });
});
