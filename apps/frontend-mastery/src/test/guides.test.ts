import { guideWordCount, validateGuides } from "@mastery/app/guide";
import { describe, expect, it } from "vitest";

import sitemap from "~/app/sitemap";
import { ALL_LEVEL_IDS, findEntry } from "~/content";
import { findGuide, guideForLevel, GUIDES } from "~/content/guides";
import { guidePath } from "~/lib/guides";

describe("guides", () => {
    it("pass the shared checks (unique, long enough, real level, related guides exist)", () => {
        expect(validateGuides(GUIDES, { levelIds: new Set(ALL_LEVEL_IDS) })).toEqual([]);
    });

    it("end in a lesson whose solution the live example can show", () => {
        for (const guide of GUIDES) {
            const entry = findEntry(guide.levelId);
            expect(entry?.type, guide.slug).toBe("lesson");
            if (entry?.type !== "lesson") continue;
            expect(Object.keys(entry.level.solution).length, guide.slug).toBeGreaterThan(0);
        }
    });

    it("are found by slug and by the level they end in, one guide per level", () => {
        for (const guide of GUIDES) {
            expect(findGuide(guide.slug)).toBe(guide);
            expect(guideForLevel(guide.levelId)).toBe(guide);
        }
        expect(new Set(GUIDES.map(guide => guide.levelId)).size).toBe(GUIDES.length);
    });

    it("keep their CSS and HTML examples balanced, so a copied example is not broken", () => {
        for (const guide of GUIDES) {
            for (const section of guide.sections) {
                for (const block of section.blocks) {
                    if (block.kind !== "code") continue;
                    const count = (char: string) => block.code.split(char).length - 1;
                    expect(count("{"), `${guide.slug}/${section.id}`).toBe(count("}"));
                    expect(count("("), `${guide.slug}/${section.id}`).toBe(count(")"));
                    if (block.lang === "html") {
                        // Every opening tag of a non-void element has its closing tag.
                        const opened = (block.code.match(/<(?!\/|!|img|br|input|meta|link)[a-z][a-z0-9]*/g) ?? [])
                            .length;
                        const closed = (block.code.match(/<\/[a-z][a-z0-9]*>/g) ?? []).length;
                        expect(opened, `${guide.slug}/${section.id}`).toBe(closed);
                    }
                }
            }
        }
    });

    it("are in the sitemap with the trailing slash, with the guides index", () => {
        const urls = sitemap().map(entry => entry.url);
        expect(urls.some(url => url.endsWith("/guides/"))).toBe(true);
        for (const guide of GUIDES) expect(urls).toContain(`https://devmastery.org/frontend${guidePath(guide.slug)}`);
    });

    it("keep every description short enough for a search result and say something the title does not", () => {
        for (const guide of GUIDES) {
            expect(guide.description.length, guide.slug).toBeLessThanOrEqual(160);
            expect(guide.description.toLowerCase(), guide.slug).not.toBe(guide.title.toLowerCase());
            expect(guideWordCount(guide), guide.slug).toBeGreaterThanOrEqual(450);
        }
    });
});
