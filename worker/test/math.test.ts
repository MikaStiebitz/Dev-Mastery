import { describe, expect, it } from "vitest";

import { findApp, findClassApp } from "../src/apps";
import { MATH_COURSES, MATH_LEVEL_IDS } from "../src/catalogs/math";
import { SQL_LEVEL_IDS } from "../src/catalogs/sql";
import { findExtrasApp } from "../src/extras";

/** Math Mastery on the Worker: its progress catalog and its exam courses. */

describe("the Math catalog", () => {
    it("is a registered app with its whole catalog, and accepts its level ids in a class", () => {
        const math = findApp("math")!;
        expect(math.id).toBe("math");
        expect([...math.levelIds]).toEqual([...MATH_LEVEL_IDS]);
        expect(findClassApp("math")?.isKnownLevel("pythagoras")).toBe(true);
        expect(findClassApp("math")?.isKnownLevel("select-all")).toBe(false);
        expect(new Set(MATH_LEVEL_IDS).size).toBe(MATH_LEVEL_IDS.length);
        for (const id of MATH_LEVEL_IDS) expect(SQL_LEVEL_IDS).not.toContain(id);
        expect(Object.keys(MATH_COURSES)).toHaveLength(10);
    });

    it("has one exam per course and neither shop nor arcade", () => {
        const extras = findExtrasApp("math");
        expect(extras).not.toBeNull();
        expect([...extras!.courses]).toEqual(Object.keys(MATH_COURSES));
        expect(extras!.shopItems.size).toBe(0);
        expect(extras!.arcadeGames.size).toBe(0);
    });
});
