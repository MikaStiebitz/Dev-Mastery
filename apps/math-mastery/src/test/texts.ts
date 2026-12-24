import { usesDecimalComma } from "@mastery/i18n/numbers";
import { textIn } from "@mastery/i18n/text";
import katex from "katex";
import { expect } from "vitest";

import { isLocalized, type Text } from "~/content/types";
import { LANGUAGES, type Language } from "~/lib/languages";
import { FORMULA_WORDS, localizeTex } from "~/lib/math/formula";

/** What the content tests share: texts and formulas as a learner of each language sees and types them. */

export const CODES: readonly Language[] = LANGUAGES.map(language => language.code);

const FORMULA = /(?<!\\)\$([^$]+?)(?<!\\)\$/g;

/** Every `$…$` of a text. */
export function formulas(text: string): string[] {
    return [...text.matchAll(FORMULA)].map(match => match[1]!);
}

/** A text with its formulas as they are typeset: with the decimal comma and the words of the language. */
export function shown(text: Text, language: Language): string {
    return textIn(text, language).replace(FORMULA, (_match, tex: string) => `$${localizeTex(tex, language)}$`);
}

const ENGLISH_WORD =
    /\\gcd|\\operatorname\{lcm\}|\\text\{ of \}|\\text\{(opposite|adjacent|hypotenuse|distance|favourable outcomes|possible outcomes|Square: |Exponential: )\}/;

const rendered = new Map<string, string | null>();

/** Why KaTeX cannot set a formula in a language, or null. Every formula is set once. */
export function texProblem(tex: string, language: Language): string | null {
    const variant = localizeTex(tex, language);
    if (language === "de" && ENGLISH_WORD.test(variant)) return `English words left in the German formula "${tex}"`;
    let problem = rendered.get(variant);
    if (problem === undefined) {
        try {
            katex.renderToString(variant, { throwOnError: true, strict: "ignore" });
            problem = null;
        } catch (error) {
            problem = `KaTeX cannot render "${variant}": ${(error as Error).message}`;
        }
        rendered.set(variant, problem);
    }
    return problem;
}

/** What a formula may hold in every language: units, the usual short names of maths, the numerals of the quadrants. */
const INTERNATIONAL = /^(?:[mcdk]m|[mk]g|tr|dist|Re|Im|max|min|I|II|III|IV)$/;

/** The words in a formula that every language would see the same, and no translator can reach. */
export function untranslatableWords(tex: string): string[] {
    const open = FORMULA_WORDS.reduce((left, { find }) => left.split(find).join(""), tex);
    return [...open.matchAll(/\\(?:text|mathrm|operatorname)\{([^}]*)\}/g)]
        .map(match => match[1]!.trim())
        .filter(word => /\p{L}{2}/u.test(word) && !INTERNATIONAL.test(word));
}

/** Checks every formula of a text, in every language it is shown in. */
export function expectFormulas(text: Text, where: string) {
    for (const language of CODES)
        for (const tex of formulas(textIn(text, language)))
            expect(texProblem(tex, language), `${where} (${language})`).toBeNull();
    // Only a text of its own words can say them in another language.
    if (isLocalized(text) && !text.same) return;
    for (const tex of formulas(textIn(text, "en")))
        expect(untranslatableWords(tex), `${where}: words in "${tex}"`).toEqual([]);
}

/** The same for a formula on its own, which every language shares. */
export function expectSharedTex(tex: string, where: string) {
    for (const language of CODES) expect(texProblem(tex, language), `${where} (${language})`).toBeNull();
    expect(untranslatableWords(tex), `${where}: words in "${tex}"`).toEqual([]);
}

const PERSIAN = "۰۱۲۳۴۵۶۷۸۹";
const DEVANAGARI = "०१२३४५६७८९";

/** An answer the way the keyboard of a language writes it: 2,5 in Spanish, ۲٫۵ in Persian, २.५ in Hindi. */
export function typedIn(answer: string, language: Language): string {
    if (usesDecimalComma(language)) return answer.replace(/(\d)\.(\d)/g, "$1,$2");
    if (language === "fa")
        return answer
            .replace(/(\d)\.(\d)/g, "$1٫$2")
            .replace(/;/g, "؛")
            .replace(/\d/g, digit => PERSIAN[Number(digit)]!);
    if (language === "hi") return answer.replace(/\d/g, digit => DEVANAGARI[Number(digit)]!);
    return answer;
}
