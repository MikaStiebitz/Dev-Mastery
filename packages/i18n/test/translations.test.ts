// @vitest-environment node
import path from "node:path";

import { CATALOG_LANGUAGES, catalogProblems } from "@mastery/i18n/tools/catalogs";
import { beforeAll, describe, expect, it } from "vitest";

/** The languages that come from src/locales (the strings of the shared packages): complete, up to date and with every command and formula intact. */
describe("translations", () => {
    let report: Awaited<ReturnType<typeof catalogProblems>>;
    beforeAll(async () => {
        report = await catalogProblems(path.resolve(__dirname, ".."));
    }, 60_000);

    it("can read every text of the shared packages (docs/translations.md, `npm run i18n`)", () => {
        expect(report.unresolved).toEqual([]);
        expect(report.collected.text.length).toBeGreaterThan(20);
    });

    it("leaves out lists that already hold every language, such as the words that tell languages apart", () => {
        expect(report.collected.text.filter(entry => entry.file.includes("voice/languages"))).toEqual([]);
    });

    it.each(CATALOG_LANGUAGES)("has every text in %s", language => {
        expect(report.byLanguage[language]!.missing).toEqual([]);
        expect(report.byLanguage[language]!.errors).toEqual([]);
    });
});
