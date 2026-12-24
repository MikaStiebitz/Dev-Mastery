// @vitest-environment node
import path from "node:path";

import { CATALOG_LANGUAGES, catalogProblems } from "@mastery/i18n/tools/catalogs";
import { beforeAll, describe, expect, it } from "vitest";

import { de } from "~/translations/de";
import { en } from "~/translations/en";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();

describe("translations", () => {
    it("German has exactly the English keys", () => {
        expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
    });

    it("every German string keeps the English placeholders and is not empty", () => {
        for (const key of Object.keys(en) as (keyof typeof en)[]) {
            expect(de[key].trim(), key).not.toBe("");
            expect(placeholders(de[key]), key).toEqual(placeholders(en[key]));
        }
    });
});

/** The languages that come from src/locales: complete and up to date (docs/translations.md, `npm run i18n`). */
describe("catalogs", () => {
    let report: Awaited<ReturnType<typeof catalogProblems>>;
    beforeAll(async () => {
        report = await catalogProblems(path.resolve(__dirname, "../.."));
    }, 60_000);

    it.each(CATALOG_LANGUAGES)("have every text in %s", language => {
        expect(report.byLanguage[language]!.missing).toEqual([]);
        expect(report.byLanguage[language]!.errors).toEqual([]);
    });
});
