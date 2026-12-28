// @vitest-environment node
import fs from "node:fs";
import path from "node:path";

import { CATALOG_LANGUAGES, catalogProblems } from "@mastery/i18n/tools/catalogs";
import { beforeAll, describe, expect, it } from "vitest";

/** The languages that come from src/locales: complete, up to date and with every command and formula intact. */
describe("translations", () => {
    let report: Awaited<ReturnType<typeof catalogProblems>>;
    beforeAll(async () => {
        report = await catalogProblems(path.resolve(__dirname, "../.."));
    }, 60_000);

    it("can read every text of the app (docs/translations.md, `npm run i18n`)", () => {
        expect(report.unresolved).toEqual([]);
        expect(report.collected.text.length).toBeGreaterThan(100);
    });

    it.each(CATALOG_LANGUAGES)("has every text in %s", language => {
        expect(report.byLanguage[language]!.missing).toEqual([]);
        expect(report.byLanguage[language]!.errors).toEqual([]);
    });
});

/** The paid levels' own catalogs, when the private content repository is checked out at `pro/`. */
const pack = path.resolve(__dirname, "../../../../pro/packs/rust/pro");

describe.skipIf(!fs.existsSync(pack))("translations of the Pro pack", () => {
    let report: Awaited<ReturnType<typeof catalogProblems>>;
    beforeAll(async () => {
        report = await catalogProblems(pack);
    }, 60_000);

    it("can read every text of the pack", () => {
        expect(report.unresolved).toEqual([]);
        expect(report.collected.text.length).toBeGreaterThan(100);
    });

    it.each(CATALOG_LANGUAGES)("has every text in %s", language => {
        expect(report.byLanguage[language]!.missing).toEqual([]);
        expect(report.byLanguage[language]!.errors).toEqual([]);
    });
});
