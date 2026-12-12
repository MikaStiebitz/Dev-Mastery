import { describe, expect, it } from "vitest";

import { ROBOTICS_COURSES, ROBOTICS_LEVEL_IDS } from "../src/catalogs/robotics";
import { findApp, findClassApp } from "../src/apps";
import { findExtrasApp } from "../src/extras";

describe("Robotics Mastery in the account Worker", () => {
    it("is a registered app with its whole catalog, once each, in teaching order", () => {
        const robotics = findApp("robotics")!;
        expect(robotics.id).toBe("robotics");
        expect([...robotics.levelIds]).toEqual([...ROBOTICS_LEVEL_IDS]);
        expect(new Set(ROBOTICS_LEVEL_IDS).size).toBe(ROBOTICS_LEVEL_IDS.length);
        expect(Object.values(ROBOTICS_COURSES).flat()).toEqual([...ROBOTICS_LEVEL_IDS]);
        for (const id of ROBOTICS_LEVEL_IDS) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    });

    it("takes classes of its own and keeps the other apps' ids out", () => {
        expect(findClassApp("robotics")?.isKnownLevel("inverse-kinematics")).toBe(true);
        expect(findClassApp("robotics")?.isKnownLevel("select-all")).toBe(false);
        expect(findClassApp("sql")?.isKnownLevel("inverse-kinematics")).toBe(false);
    });

    it("has exams and certificates for its three courses and no shop or arcade", () => {
        const extras = findExtrasApp("robotics")!;
        expect([...extras.courses]).toEqual(["beginner", "advanced", "pro"]);
        expect(extras.shopItems.size).toBe(0);
        expect(extras.arcadeGames.size).toBe(0);
    });
});
