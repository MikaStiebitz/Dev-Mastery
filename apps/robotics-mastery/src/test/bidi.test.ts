import { isolateRuns } from "@mastery/i18n/tools/isolate";
import { describe, expect, it } from "vitest";

import { isolateFormulas, isolateWords } from "~/lib/bidi";
import { codeParts, codeText } from "~/lib/code";

/** The marks made visible: ⟨…⟩ is a piece that runs from left to right. */
const show = (text: string, language = "fa") =>
    isolateFormulas(text, language)
        .replace(/\u2066/g, "⟨")
        .replace(/\u2069/g, "⟩");

describe("formulas in Persian sentences", () => {
    it("keeps a calculation, a value and a point in one piece", () => {
        expect(show("پس 5 / 220 = 0.0227 A = 22.7 mA است.")).toBe("پس ⟨5 / 220 = 0.0227 A = 22.7 mA⟩ است.");
        expect(show("نقطه (−3, 4) را بچرخان")).toBe("نقطه ⟨(−3, 4)⟩ را بچرخان");
        expect(show("زاویه −45° است")).toBe("زاویه ⟨−45°⟩ است");
        expect(show("مقدار |cos θ2| > 1 یعنی")).toBe("مقدار ⟨|cos θ2| > 1⟩ یعنی");
        expect(show("با ۵ / ۲۲۰ = ۰٫۰۲۲۷")).toBe("با ⟨۵ / ۲۲۰ = ۰٫۰۲۲۷⟩");
    });

    it("leaves the punctuation and the brackets of the sentence outside", () => {
        expect(show("قانون اهم: U = R · I.")).toBe("قانون اهم: ⟨U = R · I⟩.");
        expect(show("(یعنی U = 5 V)")).toBe("(یعنی ⟨U = 5 V⟩)");
        expect(show("5 V (ولتاژ)")).toBe("⟨5 V⟩ (ولتاژ)");
        expect(show("سنسور «LiDAR» و")).toBe("سنسور «⟨LiDAR⟩» و");
    });

    it("leaves an operator between a word and a value in the sentence", () => {
        expect(show("ولتاژ = 5 V")).toBe("ولتاژ = ⟨5 V⟩");
        expect(show("خطا − 3 V")).toBe("خطا − ⟨3 V⟩");
        expect(show("e = هدف")).toBe("⟨e⟩ = هدف");
    });

    it("orders two formulas like the sentence, not like one long formula", () => {
        expect(show("بنابراین 150 · 0.02 = 3 V. 12 / 0.5 = 24 Ω. تمام")).toBe(
            "بنابراین ⟨150 · 0.02 = 3 V⟩. ⟨12 / 0.5 = 24 Ω⟩. تمام",
        );
    });

    it("handles the markup of the texts", () => {
        expect(show("**R(α) · R(β) = R(α + β)**: دو چرخش")).toBe("**⟨R(α) · R(β) = R(α + β)⟩**: دو چرخش");
        expect(show("در `Math.sin(90)` مقدار 0.894 است")).toBe("در `Math.sin(90)` مقدار ⟨0.894⟩ است");
    });

    it("keeps a text without Persian words whole", () => {
        expect(show("(0, −3)")).toBe("⟨(0, −3)⟩");
        expect(show("12 / 480 = 0.025 A = 25 mA.")).toBe("⟨12 / 480 = 0.025 A = 25 mA.⟩");
        expect(show("…")).toBe("…");
    });

    it("replaces the marks a catalog brings along instead of nesting them", () => {
        for (const text of ["منبع (5 V) و (2, 3)", "بنابراین 150 · 0.02 = 3 V. 12 / 0.5 = 24 Ω است", "دما −3 درجه"]) {
            const marked = isolateRuns(text);
            expect(marked).not.toBe(text);
            expect(show(marked)).toBe(show(text));
        }
    });

    it("changes nothing in the languages that run left to right", () => {
        for (const language of ["en", "de", "es", "hi", "pt-BR", "tr"]) {
            expect(show("U = 5 V, (2; 1)", language)).toBe("U = 5 V, (2; 1)");
        }
    });
});

it("copies code without the marks around the values in its comments", () => {
    const comment = { en: "5 V supply", de: "5-V-Versorgung", fa: "منبع 5 V" };
    const parts = codeParts("read(); // 5 V supply\n", [comment], "fa");
    expect(parts[1]!.text).toBe("منبع \u20665 V\u2069");
    expect(codeText(parts)).toBe("read(); // منبع 5 V\n");
});

it("keeps Persian words in a formula at their places", () => {
    expect(
        isolateWords("مسافت = تیک / تیک_بر_دور · π")
            .replace(/\u2068/g, "‹")
            .replace(/\u2069/g, "›"),
    ).toBe("‹مسافت› = ‹تیک› / ‹تیک_بر_دور› · π");
    expect(isolateWords("U = R · I")).toBe("U = R · I");
});
