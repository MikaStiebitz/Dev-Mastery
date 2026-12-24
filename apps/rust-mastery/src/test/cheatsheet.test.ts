import { searchCheatSheet, validateCheatSheet } from "@mastery/app/cheatsheet";
import { registerCatalog, textId } from "@mastery/i18n/text";
import { describe, expect, it } from "vitest";

import { CHEAT_GROUPS } from "~/content/cheatsheet";

describe("the Rust cheat sheet", () => {
    it("is sound: slugs, both languages, at least one example per entry", () => {
        expect(validateCheatSheet(CHEAT_GROUPS)).toEqual([]);
    });

    it("is found by the words of the language and by the English ones", () => {
        const summary = CHEAT_GROUPS[0]!.entries[0]!.summary;
        registerCatalog("fa", { ui: {}, text: { [textId(summary.en)]: "متغیرها بدون `let mut` ثابت‌اند." } });
        const ids = (query: string) =>
            searchCheatSheet(CHEAT_GROUPS, query, "fa").flatMap(group => group.entries.map(entry => entry.id));
        expect(ids("متغیرها")).toEqual(["let-mut"]);
        expect(ids("immutable unless you say mut")).toEqual(["let-mut"]);
    });
});
