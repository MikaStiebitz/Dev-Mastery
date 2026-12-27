import { entryName, searchCheatSheet, validateCheatSheet } from "@mastery/app/cheatsheet";
import { loadCatalogs } from "@mastery/i18n/testing";
import { localize } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import { CHEAT_GROUPS } from "~/content/cheatsheet";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

describe("the Frontend cheat sheet", () => {
    beforeAll(() => loadCatalogs(catalogs));

    it("is sound: slugs, both languages, at least one example per entry", () => {
        expect(validateCheatSheet(CHEAT_GROUPS)).toEqual([]);
    });

    it("labels its parts with code, so they read the same in every language", () => {
        const labels = CHEAT_GROUPS.flatMap(group => group.entries.flatMap(entry => entry.parts ?? []));
        // A label of plain capitalised words would stay English for everyone. "Tab" is the key.
        for (const [label] of labels) expect(label === "Tab" || !/^[A-Z][a-z]+( |$)/.test(label), label).toBe(true);
    });

    it.each(LANGUAGES.map(({ code }) => code))("finds every entry by its own name: %s", language => {
        for (const entry of CHEAT_GROUPS.flatMap(group => group.entries)) {
            const found = searchCheatSheet(CHEAT_GROUPS, entryName(entry.name, language), language);
            expect(
                found.flatMap(group => group.entries.map(({ id }) => id)),
                entry.id,
            ).toContain(entry.id);
        }
        const titles = CHEAT_GROUPS.map(group => localize(group.title, language));
        expect(new Set(titles).size).toBe(titles.length);
    });
});
