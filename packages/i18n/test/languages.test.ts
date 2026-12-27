import { describe, expect, it } from "vitest";

import { ALL_LANGUAGES, createLanguageSet, isRightToLeft, textDirection } from "../src/languages";

/** What a first-time visitor to any of the apps gets: all seven languages are offered in every one. */
const { detectLanguage, isLanguage } = createLanguageSet(ALL_LANGUAGES, "en");

describe("detectLanguage", () => {
    it.each([
        ["es-MX", "es"],
        ["es-419", "es"],
        ["pt-BR", "pt-BR"],
        ["fa", "fa"],
        ["fa-IR", "fa"],
        ["fa-AF", "fa"],
        ["tr", "tr"],
        ["tr-TR", "tr"],
        ["de-CH", "de"],
        ["en-IN", "en"],
    ] as const)("reads %s as %s", (tag, language) => {
        expect(detectLanguage([tag])).toBe(language);
    });

    it("leaves European Portuguese and Hindi to the visitor", () => {
        expect(detectLanguage(["pt-PT"], "Europe/Lisbon")).toBe("en");
        expect(detectLanguage(["hi"])).toBe("en");
        expect(detectLanguage(["hi-IN", "en-IN"], "Asia/Kolkata")).toBe("en");
    });

    it("goes on to the next language of the browser, then to the time zone", () => {
        expect(detectLanguage(["fr-FR", "es-ES", "en"])).toBe("es");
        expect(detectLanguage(["hi-IN", "de"])).toBe("de");
        expect(detectLanguage(["ckb"], "Asia/Tehran")).toBe("fa");
        expect(detectLanguage(["ku"], "Europe/Istanbul")).toBe("tr");
        expect(detectLanguage(["fr-FR"], "Europe/Paris")).toBe("en");
    });

    it("never offers a language an app does not ship", () => {
        const hub = createLanguageSet(["en", "de"], "en");
        expect(hub.detectLanguage(["fa-IR"], "Asia/Tehran")).toBe("en");
        expect(hub.isLanguage("fa")).toBe(false);
        expect(isLanguage("fa")).toBe(true);
        expect(isLanguage("pt-PT")).toBe(false);
    });
});

describe("textDirection", () => {
    it("is right to left for Persian alone", () => {
        expect(ALL_LANGUAGES.filter(isRightToLeft)).toEqual(["fa"]);
        expect(textDirection("fa")).toBe("rtl");
        expect(textDirection("hi")).toBe("ltr");
    });
});
