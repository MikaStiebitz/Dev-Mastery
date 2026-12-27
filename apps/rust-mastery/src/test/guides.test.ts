import { guideCodeProblems, guideWordCount, validateGuides } from "@mastery/app/guide";
import { describe, expect, it } from "vitest";

import sitemap from "~/app/sitemap";
import { ALL_LEVELS } from "~/content/courses";
import { findGuide, guideForLevel, GUIDES } from "~/content/guides";
import { guidePath } from "~/lib/guides";

describe("guides", () => {
    it("pass the shared checks (unique, long enough, real level, related guides exist)", () => {
        const levelIds = new Set(ALL_LEVELS.map(entry => entry.level.id));
        expect(validateGuides(GUIDES, { levelIds })).toEqual([]);
    });

    it("are found by slug and by the level they end in, one guide per level", () => {
        for (const guide of GUIDES) {
            expect(findGuide(guide.slug)).toBe(guide);
            expect(guideForLevel(guide.levelId)).toBe(guide);
        }
        expect(new Set(GUIDES.map(guide => guide.levelId)).size).toBe(GUIDES.length);
    });

    it("keep their code examples balanced, so a copied example is not broken", () => {
        expect(guideCodeProblems(GUIDES)).toEqual([]);
    });

    it("are in the sitemap with the trailing slash, with the guides index", () => {
        const urls = sitemap().map(entry => entry.url);
        expect(urls).toContain("https://devmastery.org/rust/guides/");
        for (const guide of GUIDES) expect(urls).toContain(`https://devmastery.org/rust${guidePath(guide.slug)}`);
    });

    it("have a description for a search result and enough text to be worth indexing", () => {
        for (const guide of GUIDES) {
            expect(guide.description.length, guide.slug).toBeLessThanOrEqual(160);
            expect(guideWordCount(guide), guide.slug).toBeGreaterThanOrEqual(450);
        }
    });
});
