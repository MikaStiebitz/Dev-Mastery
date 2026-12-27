import { fillTemplate } from "@mastery/ui/share/platforms";
import { displayFont } from "@mastery/ui/share/poster";
import { fitLine, truncateToWidth, wrapLines, type Measure } from "@mastery/ui/share/textLayout";
import { describe, expect, it } from "vitest";

/** The text side of @mastery/ui's share cards, which has no test runner of its own. A ruler of 10 px a character. */
const measureAt =
    (size: number): Measure =>
    text =>
        Array.from(text).length * size;

describe("share card text", () => {
    it("shrinks a line a little before it cuts it", () => {
        expect(fitLine("Levels", 60, 10, measureAt)).toEqual({ size: 10, text: "Levels" });
        expect(fitLine("Seviyeler", 80, 10, measureAt)).toEqual({ size: 8, text: "Seviyeler" });
        const cut = fitLine("Tamamlanan seviyeler", 80, 10, measureAt);
        expect(cut.size).toBe(8);
        expect(cut.text.endsWith("…")).toBe(true);
        expect(measureAt(cut.size)(cut.text)).toBeLessThanOrEqual(80);
    });

    it("never cuts a Hindi letter off its vowel sign", () => {
        const letters = ["कि", "ता", "बें"];
        for (let width = 1; width <= 8; width++) {
            const cut = truncateToWidth(letters.join(""), width * 10, measureAt(10));
            const kept = cut.replace(/…$/, "");
            expect(["", "कि", "किता", "किताबें"]).toContain(kept);
        }
        expect(wrapLines("किताबें", 40, measureAt(10), 2)).toEqual(["किता", "बें"]);
    });

    it("writes numbers in the digits of the language when it is told which", () => {
        expect(fillTemplate("{levels} Level, {name}", { levels: 1200, name: "Q$&A" })).toBe("1200 Level, Q$&A");
        expect(fillTemplate("{levels} سطح", { levels: 12 }, "fa")).toBe("۱۲ سطح");
        expect(fillTemplate("{levels} {missing}", { levels: 12 }, "tr")).toBe("12 {missing}");
    });

    it("sets the direction marks of a Persian text by what it says once it is filled", () => {
        const kicker = "مرحلهٔ {code} · {course}";
        // Nothing in it runs left to right: a mark would only turn the two halves around.
        expect(fillTemplate(kicker, { code: 3, course: "پایه‌ها" }, "fa")).toBe("مرحلهٔ ۳ · پایه‌ها");
        expect(fillTemplate(kicker, { code: "1.4", course: "پایه‌ها" }, "fa")).toBe("مرحلهٔ 1.4 · پایه‌ها");
        expect(fillTemplate("نتیجه: {done}", { done: "3/10" }, "fa")).toBe("نتیجه: \u20663/10\u2069");
        expect(fillTemplate("نتیجه: {done}", { done: "3/10" })).toBe("نتیجه: 3/10");
        expect(fillTemplate("Result: {done}", { done: "3/10" }, "en")).toBe("Result: 3/10");
    });

    it("draws a headline in the display face only where that has the letters", () => {
        const fonts = { display: "Bungee", sans: "Inter", mono: "Mono", code: "Mono" };
        expect(displayFont(fonts, "Rust Mastery", 40)).toBe("400 40px Bungee");
        expect(displayFont(fonts, "دوره پایه", 40)).toBe("800 40px Inter");
        expect(displayFont(fonts, "बुनियादी", 40)).toBe("800 40px Inter");
    });
});
