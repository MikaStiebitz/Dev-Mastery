// @vitest-environment node
import { describe, expect, it } from "vitest";

import { changedStrings } from "../tools/catalogs.mjs";
import { isUntranslatable } from "../tools/collect.mjs";

describe("what a translator gets", () => {
    it("leaves out code, numbers and formulas", () => {
        for (const text of ["`git log --oneline`", "$x = 2$", "⟦0⟧ / {count}", "(0, −3)"])
            expect(isUntranslatable(text), text).toBe(true);
        // A German number is no reason to translate it
        expect(isUntranslatable("7.5", "7,5")).toBe(true);
        expect(isUntranslatable("`x = 7.5`", "`x = 7,5`")).toBe(true);
        expect(isUntranslatable("$1,000$", "$1.000$")).toBe(true);
    });

    it("holds the words inside code that the author translated", () => {
        expect(isUntranslatable("`grep WORD FILE`", "`grep WORT DATEI`")).toBe(false);
        expect(isUntranslatable("`description: Helps with PDFs.`", "`description: Hilft bei PDFs.`")).toBe(false);
        expect(isUntranslatable("`grep -n`", "`grep -n`")).toBe(true);
    });
});

describe("changedStrings", () => {
    const string = (key: string, en: string) => ({ key, en, de: "" });
    const collected = {
        ui: [string("a", "New words"), string("b", "Same"), string("c", "Added")],
        text: [],
        unresolved: [],
    };

    it("names the strings whose recorded English words are old, which sync drops, and no new one", () => {
        expect(changedStrings(collected, { ui: { a: "Old words", b: "Same" }, text: {} })).toEqual(["a"]);
    });
});
