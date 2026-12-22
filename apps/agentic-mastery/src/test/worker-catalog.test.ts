// @vitest-environment node
import { describe, expect, it } from "vitest";

import { ALL_LEVELS, COURSES } from "~/content";
import { DIRECTORY } from "~/content/directory";
import { AGENTIC_EXTRAS_APP } from "~/lib/extrasSync";

import { AGENTIC_COURSES, AGENTIC_LEVEL_IDS } from "../../../../worker/src/catalogs/agentic";
import { DIRECTORY_LINKS } from "../../../../worker/src/catalogs/directory";
import { findExtrasApp } from "../../../../worker/src/extras";

/**
 * The account Worker stores progress only for the level ids it was given
 * (`worker/src/catalogs/agentic.ts`) and answers any other id as rejected. A level added here but
 * not there would never reach the learner's other devices, so the two lists must stay the same.
 */
describe("the account Worker's Agentic catalog", () => {
    it("names exactly the app's levels", () => {
        expect([...AGENTIC_LEVEL_IDS].sort()).toEqual(ALL_LEVELS.map(entry => entry.level.id).sort());
    });

    it("lists each course's levels in teaching order", () => {
        for (const course of COURSES) expect(AGENTIC_COURSES[course.id]).toEqual(course.levels.map(level => level.id));
        expect(Object.keys(AGENTIC_COURSES)).toEqual(COURSES.map(course => course.id));
    });

    it("has the same exam courses as the Worker's extras registry", () => {
        const worker = findExtrasApp("agentic");
        expect(worker).not.toBeNull();
        expect([...worker!.courses].sort()).toEqual([...AGENTIC_EXTRAS_APP.courses].sort());
    });
});

describe("the account Worker's copy of the directory links", () => {
    it("checks every entry's address, and nothing else", () => {
        expect(DIRECTORY_LINKS).toEqual(DIRECTORY.map(({ id, url }) => ({ id, url })));
    });
});
