import { searchCheatSheet, validateCheatSheet } from "@mastery/app/cheatsheet";
import { registerCatalog, textId } from "@mastery/i18n/text";
import { describe, expect, it } from "vitest";

import { CHEAT_GROUPS } from "~/content/cheatsheet";
import { shownCheatSheet } from "~/lib/cheatsheet";
import { LANGUAGES } from "~/lib/languages";

describe("the Rust cheat sheet", () => {
    it("is sound: slugs, both languages, at least one example per entry", () => {
        expect(validateCheatSheet(CHEAT_GROUPS)).toEqual([]);
    });

    it("shows code without backticks in every language", () => {
        for (const { code } of LANGUAGES)
            expect(JSON.stringify(shownCheatSheet(CHEAT_GROUPS, code))).not.toContain("`");
    });

    it("keeps the order of code inside a Persian sentence, and finds it by the English words", () => {
        const summary = CHEAT_GROUPS[0]!.entries[0]!.summary;
        registerCatalog("fa", { ui: {}, text: { [textId(summary.en)]: "متغیرها بدون `let mut` ثابت‌اند." } });
        const groups = shownCheatSheet(CHEAT_GROUPS, "fa");
        expect(groups[0]!.entries[0]!.summary.fa).toBe("متغیرها بدون \u2066let mut\u2069 ثابت‌اند.");
        const ids = (query: string) =>
            searchCheatSheet(groups, query, "fa").flatMap(group => group.entries.map(entry => entry.id));
        expect(ids("متغیرها")).toEqual(["let-mut"]);
        expect(ids("immutable unless you say mut")).toEqual(["let-mut"]);
    });
});
