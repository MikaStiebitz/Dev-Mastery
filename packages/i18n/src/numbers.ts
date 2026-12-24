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

/** Languages that write 2,5. English, Hindi and formulas in Persian lessons write 2.5. */
const COMMA_LANGUAGES: ReadonlySet<string> = new Set(["de", "es", "pt-BR", "tr"]);

export const usesDecimalComma = (language: string): boolean => COMMA_LANGUAGES.has(language);

/** A number that is already text ("2.5"), with the language's decimal separator. */
export function localDecimal(text: string, language: string): string {
    return usesDecimalComma(language) ? text.replace(".", ",") : text;
}
