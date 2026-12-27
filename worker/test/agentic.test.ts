import { describe, expect, it } from "vitest";

import { AGENTIC_COURSES, AGENTIC_LEVEL_IDS } from "../src/catalogs/agentic";
import { findApp, findClassApp } from "../src/apps";
import { findExtrasApp } from "../src/extras";

describe("Agentic Mastery in the account Worker", () => {
    it("is a registered app with its whole catalog, once each, in teaching order", () => {
        const agentic = findApp("agentic")!;
        expect(agentic.id).toBe("agentic");
        expect([...agentic.levelIds]).toEqual([...AGENTIC_LEVEL_IDS]);
        expect(new Set(AGENTIC_LEVEL_IDS).size).toBe(AGENTIC_LEVEL_IDS.length);
        expect(Object.values(AGENTIC_COURSES).flat()).toEqual([...AGENTIC_LEVEL_IDS]);
        for (const id of AGENTIC_LEVEL_IDS) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    });

    it("takes classes of its own and keeps the other apps' ids out", () => {
        expect(findClassApp("agentic")?.isKnownLevel("mcp-basics")).toBe(true);
        expect(findClassApp("agentic")?.isKnownLevel("select-all")).toBe(false);
        expect(findClassApp("sql")?.isKnownLevel("mcp-basics")).toBe(false);
    });

    it("has exams and certificates for its four courses and no shop or arcade", () => {
        const extras = findExtrasApp("agentic")!;
        expect([...extras.courses]).toEqual(["beginner", "advanced", "pro", "toolbox", "review"]);
        expect(extras.shopItems.size).toBe(0);
        expect(extras.arcadeGames.size).toBe(0);
    });
});
