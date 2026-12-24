import { searchCheatSheet, validateCheatSheet } from "@mastery/app/cheatsheet";
import { registerCatalog, textId } from "@mastery/i18n/text";
import { describe, expect, it } from "vitest";

import { CHEAT_GROUPS } from "~/content/cheatsheet";
import { shownCheatSheet } from "~/lib/cheatsheet";
import { LANGUAGES } from "~/lib/languages";

describe("the Python cheat sheet", () => {
    it("is sound: slugs, both languages, at least one example per entry", () => {
        expect(validateCheatSheet(CHEAT_GROUPS)).toEqual([]);
    });

    it("shows code without backticks in every language", () => {
        for (const { code } of LANGUAGES)
            expect(JSON.stringify(shownCheatSheet(CHEAT_GROUPS, code))).not.toContain("`");
    });

    it("keeps the order of code inside a Persian sentence, and finds it by the English words", () => {
        const summary = CHEAT_GROUPS[0]!.entries[0]!.summary;
        registerCatalog("fa", { ui: {}, text: { [textId(summary.en)]: "`input()` همیشه متن برمی‌گرداند." } });
        const groups = shownCheatSheet(CHEAT_GROUPS, "fa");
        expect(groups[0]!.entries[0]!.summary.fa).toBe("\u2066input()\u2069 همیشه متن برمی‌گرداند.");
        const ids = (query: string) =>
            searchCheatSheet(groups, query, "fa").flatMap(group => group.entries.map(e => e.id));
        expect(ids("متن")).toContain("print-input");
        expect(ids("always returns text")).toEqual(["print-input"]);
    });
});
