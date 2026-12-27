import { entryName, searchCheatSheet, validateCheatSheet } from "@mastery/app/cheatsheet";
import { loadCatalogs } from "@mastery/i18n/testing";
import { beforeAll, describe, expect, it } from "vitest";

import { CHEAT_GROUPS } from "~/content/cheatsheet";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

beforeAll(() => loadCatalogs(catalogs));

describe("the API cheat sheet", () => {
    it("is sound: slugs, both languages, at least one example per entry", () => {
        expect(validateCheatSheet(CHEAT_GROUPS)).toEqual([]);
    });

    it.each(LANGUAGES.map(entry => entry.code))("finds every entry by its name in %s and in English", language => {
        const found = (query: string) =>
            searchCheatSheet(CHEAT_GROUPS, query, language).flatMap(group => group.entries.map(entry => entry.id));
        for (const entry of CHEAT_GROUPS.flatMap(group => group.entries)) {
            expect(found(entryName(entry.name, language)), entry.id).toContain(entry.id);
            expect(found(entryName(entry.name, "en")), entry.id).toContain(entry.id);
        }
    });
});
