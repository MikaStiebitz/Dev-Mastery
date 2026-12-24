// @vitest-environment node
import { describe, expect, it } from "vitest";

import { isolateMath } from "~/lib/bidi";

/** The isolates made visible. */
const shown = (text: string) => isolateMath(text, "fa").replaceAll("\u2066", "⟨").replaceAll("\u2069", "⟩");

describe("maths in a Persian sentence", () => {
    it("isolates a bare formula, with its signs and brackets", () => {
        expect(shown("معادلهٔ x² − 5x + 6 = 0 را حل کن.")).toBe("معادلهٔ ⟨x² − 5x + 6 = 0⟩ را حل کن.");
        expect(shown("مثلاً 2(x+1) و 2x+2 یکی هستند.")).toBe("مثلاً ⟨2(x+1)⟩ و ⟨2x+2⟩ یکی هستند.");
        expect(shown("نقطهٔ (2 | 3)، بعد -5.")).toBe("نقطهٔ ⟨(2 | 3)⟩، بعد ⟨-5⟩.");
        expect(shown("-5")).toBe("⟨-5⟩");
        expect(shown("دما −۵ درجه است")).toBe("دما ⟨−۵⟩ درجه است");
    });

    it("leaves the marks of the sentence to the sentence", () => {
        expect(shown("(برای x = 2)")).toBe("(برای ⟨x = 2⟩)");
        expect(shown("(x = 2 یا x = 3)")).toBe("(⟨x = 2⟩ یا ⟨x = 3⟩)");
        expect(shown("**x = 2** جواب است: f(x) = 0!")).toBe("**⟨x = 2⟩** جواب است: ⟨f(x) = 0⟩!");
    });

    it("does not touch formulas, code, single words, counts and isolates that are there already", () => {
        for (const text of [
            "شیب $m = -2$ است",
            "بنویس `sqrt(2)` را",
            "در Math Mastery",
            "۳ از ۱۰ مرحله",
            "بهترین: ۱۰ از ۱۲ · ۳ بار",
            "عدد 12 را",
            "نقطهٔ \u2066(1 | 2)\u2069 را",
        ])
            expect(isolateMath(text, "fa"), text).toBe(text);
    });

    it("changes nothing in the other languages", () => {
        for (const language of ["en", "de", "es", "hi", "pt-BR", "tr"]) {
            expect(isolateMath("Löse x² − 5x + 6 = 0.", language)).toBe("Löse x² − 5x + 6 = 0.");
        }
    });
});
