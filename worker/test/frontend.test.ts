import { describe, expect, it } from "vitest";

import { FRONTEND_COURSES, FRONTEND_LEVEL_IDS } from "../src/catalogs/frontend";
import { findApp, findClassApp } from "../src/apps";
import { findExtrasApp } from "../src/extras";

describe("Frontend Mastery in the account Worker", () => {
    it("is a registered app with its whole catalog, once each, in teaching order", () => {
        const frontend = findApp("frontend")!;
        expect(frontend.id).toBe("frontend");
        expect([...frontend.levelIds]).toEqual([...FRONTEND_LEVEL_IDS]);
        expect(new Set(FRONTEND_LEVEL_IDS).size).toBe(FRONTEND_LEVEL_IDS.length);
        expect(Object.values(FRONTEND_COURSES).flat()).toEqual([...FRONTEND_LEVEL_IDS]);
        for (const id of FRONTEND_LEVEL_IDS) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    });

    it("takes classes of its own and keeps the other apps' ids out", () => {
        const first = FRONTEND_LEVEL_IDS[0]!;
        expect(findClassApp("frontend")?.isKnownLevel(first)).toBe(true);
        expect(findClassApp("frontend")?.isKnownLevel("select-all")).toBe(false);
        expect(findClassApp("sql")?.isKnownLevel(first)).toBe(false);
    });

    it("has exams and certificates for its lesson courses and no shop or arcade", () => {
        const extras = findExtrasApp("frontend")!;
        expect([...extras.courses].sort()).toEqual(["css-basics", "css-layout", "css-modern", "html-a11y", "tailwind"]);
        expect(extras.shopItems.size).toBe(0);
        expect(extras.arcadeGames.size).toBe(0);
    });
});
