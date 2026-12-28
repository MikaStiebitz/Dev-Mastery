import { describe, expect, it } from "vitest";

import { CATALOG } from "~/lib/catalog.generated";
import { courseParts } from "~/lib/certificates";
import { en, type TranslationKey } from "~/translations/en";

const t = (key: TranslationKey) => en[key];

describe("the course on a certificate", () => {
    it("is told apart from every other course of its app", () => {
        for (const [app, { courses }] of Object.entries(CATALOG)) {
            const titles = courses.filter(course => course.exam).map(course => courseParts(app, course.id, t).title);
            expect(new Set(titles).size, `${app}: ${titles.join(", ")}`).toBe(titles.length);
        }
    });

    it("has a name for Frontend's HTML course, whichever release brings it", () => {
        expect(courseParts("frontend", "html-a11y", t).title).toBe("HTML semantics and accessibility");
    });
});
