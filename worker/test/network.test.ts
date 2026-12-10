import { describe, expect, it } from "vitest";

import { findApp, findClassApp } from "../src/apps";
import { NETWORK_COURSES, NETWORK_LEVEL_IDS } from "../src/catalogs/network";
import { findExtrasApp } from "../src/extras";

/** Network Mastery on the Worker: its progress catalog and its exam courses. */
describe("the Network catalog", () => {
    it("is a registered app with its whole catalog, and accepts its level ids in a class", () => {
        const network = findApp("network")!;
        expect(network.id).toBe("network");
        expect([...network.levelIds]).toEqual([...NETWORK_LEVEL_IDS]);
        expect(findClassApp("network")?.isKnownLevel("first-console")).toBe(true);
        expect(findClassApp("network")?.isKnownLevel("select-all")).toBe(false);
        expect(new Set(NETWORK_LEVEL_IDS).size).toBe(NETWORK_LEVEL_IDS.length);
        expect(Object.keys(NETWORK_COURSES)).toEqual(["beginner", "advanced", "pro"]);
    });

    it("has the three exam courses and neither shop nor arcade", () => {
        const extras = findExtrasApp("network");
        expect(extras).not.toBeNull();
        expect([...extras!.courses]).toEqual(["beginner", "advanced", "pro"]);
        expect(extras!.shopItems.size).toBe(0);
        expect(extras!.arcadeGames.size).toBe(0);
    });
});
