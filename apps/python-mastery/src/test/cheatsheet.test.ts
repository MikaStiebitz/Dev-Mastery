import { searchCheatSheet, validateCheatSheet } from "@mastery/app/cheatsheet";
import { registerCatalog, textId } from "@mastery/i18n/text";
import { describe, expect, it } from "vitest";

import { CHEAT_GROUPS } from "~/content/cheatsheet";

describe("the Python cheat sheet", () => {
    it("is sound: slugs, both languages, at least one example per entry", () => {
        expect(validateCheatSheet(CHEAT_GROUPS)).toEqual([]);
    });

    it("is found by the words of the language and by the English ones", () => {
        const summary = CHEAT_GROUPS[0]!.entries[0]!.summary;
        registerCatalog("fa", { ui: {}, text: { [textId(summary.en)]: "`input()` همیشه متن برمی‌گرداند." } });
        const ids = (query: string) =>
            searchCheatSheet(CHEAT_GROUPS, query, "fa").flatMap(group => group.entries.map(e => e.id));
        expect(ids("متن")).toContain("print-input");
        expect(ids("always returns text")).toEqual(["print-input"]);
    });
});
