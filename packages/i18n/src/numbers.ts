/**
 * Numbers a learner reads and types. A Persian keyboard writes ۱۲٫۵ and a Hindi one may write १२.५,
 * so every field that reads a number runs its input through `latinDigits` first; what is shown keeps
 * Latin digits (formulas, addresses and terminals use them in every language), with the decimal
 * separator of the language.
 */

const ZEROS = [0x06f0 /* Persian */, 0x0660 /* Arabic */, 0x0966 /* Devanagari */];

/** Persian, Arabic and Devanagari digits as 0-9, and the Arabic decimal and thousands signs as "." and "". */
export function latinDigits(input: string): string {
    return input
        .replace(/[\u06f0-\u06f9\u0660-\u0669\u0966-\u096f]/g, digit => {
            const code = digit.charCodeAt(0);
            const zero = ZEROS.find(start => code >= start && code <= start + 9)!;
            return String(code - zero);
        })
        .replace(/\u066b/g, ".")
        .replace(/\u066c/g, "");
}

/**
 * "۲/۵" is how 2.5 is written in Iran: a slash right between Persian digits as a decimal point. It may
 * still mean the fraction 2/5, so a field that reads both tries both. Other digits ("2/5") and a slash
 * with spaces ("۵ / ۲") leave no doubt and stay as they are.
 */
export function slashAsPoint(input: string): string {
    return input.replace(/([\u06f0-\u06f9])\/(?=[\u06f0-\u06f9])/g, "$1.");
}

/** Languages that write 2,5. English, Hindi and formulas in Persian lessons write 2.5. */
const COMMA_LANGUAGES: ReadonlySet<string> = new Set(["de", "es", "pt-BR", "tr"]);

export const usesDecimalComma = (language: string): boolean => COMMA_LANGUAGES.has(language);

/** A number that is already text ("2.5"), with the language's decimal separator. */
export function localDecimal(text: string, language: string): string {
    return usesDecimalComma(language) ? text.replace(".", ",") : text;
}

/** "3/16" for a count of a whole. In Persian the slash is a decimal point: there it is "۳ از ۱۶". */
export const outOf = (done: number, total: number, language: string): string =>
    [done, total].map(count => count.toLocaleString(language)).join(language === "fa" ? " از " : "/");

/** 84% in English and German, %84 in Turkish, ۸۴٪ in Persian. */
export const percentText = (percent: number, language: string, digits = 0): string =>
    (percent / 100)
        .toLocaleString(language, { style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits })
        .replace(/\s/g, "");
