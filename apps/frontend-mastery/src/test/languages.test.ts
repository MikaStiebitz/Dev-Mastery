// @vitest-environment node
import { quizBankProblems } from "@mastery/app/quiz";
import { loadCatalogs } from "@mastery/i18n/testing";
import { localize, type Localized } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import { frontendApp } from "~/app.config";
import { COMPONENTS } from "~/content/components";
import { FRONTEND_PLACEMENT_QUIZ } from "~/content/placementQuiz";
import { RULE_SECTIONS } from "~/content/rules";
import { LANGUAGES } from "~/lib/languages";
import { sampleParts } from "~/lib/sample";
import { catalogs } from "~/locales";

/** What has to hold in all seven languages; the lessons themselves are covered by the content tests. */

const CODES = LANGUAGES.map(({ code }) => code);
beforeAll(() => loadCatalogs(catalogs));

/** The texts of a set as a learner compares them: two that differ only in case or spaces are the same. */
function expectDistinct(texts: readonly Localized[], language: string, where: string) {
    const shown = texts.map(text => localize(text, language).trim().toLocaleLowerCase(language));
    for (const text of shown) expect(text.length, where).toBeGreaterThan(0);
    expect(new Set(shown).size, `${where}: ${shown.join(" | ")}`).toBe(shown.length);
}

describe.each(CODES)("texts that must stay apart: %s", language => {
    it("the answers of the placement questions", () => {
        for (const question of frontendApp.placement?.questions ?? [])
            expectDistinct(
                question.answers.map(answer => answer.label),
                language,
                question.id,
            );
    });

    it("achievements, components and rules", () => {
        expectDistinct(
            (frontendApp.achievements ?? []).map(achievement => achievement.title),
            language,
            "achievements",
        );
        expectDistinct(
            COMPONENTS.map(component => component.title),
            language,
            "components",
        );
        expectDistinct(
            RULE_SECTIONS.map(section => section.title),
            language,
            "rules",
        );
    });
});

describe("the placement quiz", () => {
    it("has no problems in any language", () => {
        expect(quizBankProblems(FRONTEND_PLACEMENT_QUIZ, undefined, CODES)).toEqual([]);
    });
});

describe("a code sample", () => {
    const code = "a { color: red; } /* red */\nb { top: 0; }";
    const red: Localized = { en: "red", de: "rot", fa: "قرمز" };

    it("shows its words in the learner's language and leaves the code alone", () => {
        const words: Localized = { en: "/* red */", de: "/* rot */", fa: "/* قرمز */" };
        const text = (language: string) =>
            sampleParts(code, [words], language)
                .map(part => part.text)
                .join("");
        expect(text("en")).toBe(code);
        expect(text("de")).toBe("a { color: red; } /* rot */\nb { top: 0; }");
        expect(text("fa")).toBe("a { color: red; } /* قرمز */\nb { top: 0; }");
    });

    it("marks which parts are words", () => {
        expect(sampleParts("/* red */", [red], "de")).toEqual([
            { text: "/* ", words: false },
            { text: "rot", words: true },
            { text: " */", words: false },
        ]);
        expect(sampleParts("a { }", [red], "de")).toEqual([{ text: "a { }", words: false }]);
    });
});
