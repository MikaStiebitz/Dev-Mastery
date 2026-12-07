// @vitest-environment node
import { describe, expect, it } from "vitest";

import { ALL_LEVELS, COURSES } from "~/content/courses";
import { RUST_EXTRAS_APP } from "~/lib/extrasSync";

import { RUST_COURSES, RUST_LEVEL_IDS } from "../../../../worker/src/catalogs/rust";
import { findExtrasApp } from "../../../../worker/src/extras";

/**
 * The account Worker stores progress only for the level ids it was given
 * (`worker/src/catalogs/rust.ts`) and answers any other id as rejected. A level added here but not
 * there would never reach the learner's other devices, so the two lists must stay the same.
 */
describe("the account Worker's Rust catalog", () => {
    it("names exactly the course's levels", () => {
        expect([...RUST_LEVEL_IDS].sort()).toEqual(ALL_LEVELS.map(entry => entry.level.id).sort());
    });

    it("lists each course's levels in teaching order", () => {
        for (const course of COURSES) expect(RUST_COURSES[course.id]).toEqual(course.levels.map(level => level.id));
    });

    it("has the same exam courses as the Worker's extras registry", () => {
        const worker = findExtrasApp("rust");
        expect(worker).not.toBeNull();
        expect([...worker!.courses].sort()).toEqual([...RUST_EXTRAS_APP.courses].sort());
        expect(worker!.shopItems.size).toBe(0);
        expect(worker!.arcadeGames.size).toBe(0);
    });
});
