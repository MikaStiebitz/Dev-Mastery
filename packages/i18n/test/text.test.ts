import { afterEach, describe, expect, it } from "vitest";

import { latinDigits, localDecimal, outOf, percentText, slashAsPoint } from "../src/numbers";
import {
    L,
    localize,
    m,
    pairTexts,
    registerCatalog,
    same,
    searchKey,
    searchText,
    textId,
    type Localized,
} from "../src/text";

const spanish = (text: Record<string, string>) => registerCatalog("es", { ui: {}, text });

afterEach(() => spanish({}));

describe("localize", () => {
    it("reads English and German from the text and the rest from the catalog, by the English words", () => {
        const text = L("Press Run", "Drücke Ausführen");
        spanish({ [textId("Press Run")]: "Pulsa Ejecutar" });
        expect(localize(text, "en")).toBe("Press Run");
        expect(localize(text, "de")).toBe("Drücke Ausführen");
        expect(localize(text, "es")).toBe("Pulsa Ejecutar");
    });

    it("falls back to English for a text or a language without a translation", () => {
        const text = L("Press Run", "Drücke Ausführen");
        expect(localize(text, "es")).toBe("Press Run");
        expect(localize(text, "tr")).toBe("Press Run");
    });

    it("prefers words written into the text itself", () => {
        const text: Localized = { en: "Save", de: "Speichern", es: "Guardar" };
        spanish({ [textId("Save")]: "Ahorra" });
        expect(localize(text, "es")).toBe("Guardar");
    });

    it("keeps two meanings of one English word apart", () => {
        spanish({ [textId("Right", "direction")]: "Derecha", [textId("Right", "correct")]: "Correcto" });
        expect(localize(L("Right", "Rechts", "direction"), "es")).toBe("Derecha");
        expect(localize(L("Right", "Richtig", "correct"), "es")).toBe("Correcto");
        expect(localize(L("Right", "Rechts"), "es")).toBe("Right");
    });

    it("puts the values of a sentence where the translation wants them, in the same language", () => {
        const fruit = L("apples", "Äpfel");
        const text = L(m`Give ${3} ${fruit} to ${"Ada"}`, m`Gib ${"Ada"} ${3} ${fruit}`);
        expect(text.en).toBe("Give 3 apples to Ada");
        expect(text.de).toBe("Gib Ada 3 Äpfel");
        spanish({ [textId("Give ⟦0⟧ ⟦1⟧ to ⟦2⟧")]: "Dale a ⟦2⟧ ⟦0⟧ ⟦1⟧", [textId("apples")]: "manzanas" });
        expect(localize(text, "es")).toBe("Dale a Ada 3 manzanas");
        // One English sentence, not half of each
        spanish({ [textId("apples")]: "manzanas" });
        expect(localize(text, "es")).toBe("Give 3 apples to Ada");
    });

    it("never asks for a translation of code", () => {
        spanish({ [textId("git log")]: "registro de git" });
        expect(localize(same("git log"), "es")).toBe("git log");
    });
});

describe("a line of formulas, which no catalog lists", () => {
    it("ends with a danda in Hindi and with a full stop everywhere else", () => {
        for (const text of [L("$a = 2$. $b = 3.5$.", "$a = 2$. $b = 3{,}5$."), same("$a = 2$. $b = 3.5$.")]) {
            expect(localize(text, "hi")).toBe("$a = 2$। $b = 3.5$।");
            expect(localize(text, "es")).toBe("$a = 2$. $b = 3.5$.");
        }
        expect(localize(L(m`$x = ${1.5}$.`, m`$x = ${1.5}$.`), "hi")).toBe("$x = 1.5$।");
        expect(localize(same("192.168.1.1"), "hi")).toBe("192.168.1.1");
    });
});

describe("textId", () => {
    it("tells texts and meanings apart and stays the same between builds", () => {
        expect(textId("Hello")).toBe(textId("Hello"));
        expect(new Set([textId("Hello"), textId("hello"), textId("Hello", "greeting"), textId("Hello.")]).size).toBe(4);
        // The catalogs are keyed by it: a new hash would orphan every translation
        expect(textId("Hello")).toBe("1bxbhegfcxe");
    });
});

describe("pairTexts", () => {
    it("turns an English and a German table into texts, leaf by leaf", () => {
        const paired = pairTexts(
            { title: "Title", steps: ["One", "Two"] },
            { title: "Titel", steps: ["Eins", "Zwei"] },
        );
        expect(localize(paired.title, "de")).toBe("Titel");
        expect(paired.steps.map(step => localize(step, "de"))).toEqual(["Eins", "Zwei"]);
    });
});

describe("search", () => {
    it("looks in the language and in English", () => {
        spanish({ [textId("Branch")]: "Rama" });
        expect(searchText(L("Branch", "Zweig"), "es")).toBe("Rama Branch");
        expect(searchText("git log", "es")).toBe("git log");
    });

    it("forgives accents, case, Turkish i, Arabic letter forms and local digits", () => {
        expect(searchKey("FUNCIÓN")).toBe(searchKey("funcion"));
        expect(searchKey("IŞIK İlk")).toBe(searchKey("ışık ilk"));
        expect(searchKey("كتاب")).toBe(searchKey("کتاب"));
        expect(searchKey("نرم‌افزار")).toBe(searchKey("نرمافزار"));
        expect(searchKey("۴۰۴")).toBe("404");
        expect(searchKey("फ़ाइल")).toBe(searchKey("फाइल"));
        expect(searchKey("क्\u200dष")).toBe(searchKey("क्ष"));
        // Hindi vowel signs carry the word; they stay
        expect(searchKey("कि")).not.toBe(searchKey("का"));
    });
});

describe("numbers", () => {
    it("writes a count of a whole, without the slash that is a decimal point in Persian", () => {
        expect(outOf(3, 16, "en")).toBe("3/16");
        expect(outOf(3, 16, "fa")).toBe("۳ از ۱۶");
    });

    it("puts the percent sign where the language has it", () => {
        expect(["en", "de", "tr", "fa"].map(language => percentText(84, language))).toEqual(["84%", "84%", "%84", "۸۴٪"]);
        expect(percentText(99.5, "tr", 1)).toBe("%99,5");
    });

    it("reads the digits of a Persian, Arabic or Hindi keyboard", () => {
        expect(latinDigits("۱۲٫۵")).toBe("12.5");
        expect(latinDigits("١٬٠٠٠")).toBe("1000");
        expect(latinDigits("−१२.५")).toBe("−12.5");
        expect(latinDigits("3,5 kΩ")).toBe("3,5 kΩ");
    });

    it("takes the slash between Persian digits as a decimal point, and no other slash", () => {
        expect(slashAsPoint("−۲/۵ m/s")).toBe("−۲.۵ m/s");
        expect(slashAsPoint("۱/۲x + ۳/۴")).toBe("۱.۲x + ۳.۴");
        for (const text of ["2/5", "۵ / ۲", "۵/2", "५/२"]) expect(slashAsPoint(text)).toBe(text);
    });

    it("writes the decimal separator of the language", () => {
        expect(["en", "hi", "fa"].map(language => localDecimal("2.5", language))).toEqual(["2.5", "2.5", "2.5"]);
        expect(["de", "es", "pt-BR", "tr"].map(language => localDecimal("2.5", language))).toEqual(
            Array(4).fill("2,5"),
        );
    });
});
