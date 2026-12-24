import { L as l, same } from "@mastery/i18n/text";
import type { Localized } from "./types";

/**
 * A value or a formula without words ("4.5 V", "(0, 3)"), in English and in German notation. The
 * languages with a decimal comma write it like German and the others like English, so there is
 * nothing in it to translate.
 */
export const value = (en: string, de: string): Localized => ({ en, de, es: de, "pt-BR": de, tr: de, same: true });

/**
 * A value with a percentage and no words: "80 %" in English and German, "80%" in Portuguese and
 * Persian, "%80" in Turkish.
 */
export const percentage = (text: string): Localized => {
    const joined = text.replace(/ %/g, "%");
    return { ...same(text), "pt-BR": joined, fa: joined, tr: text.replace(/(\d+(?:,\d+)?) %/g, "%$1") };
};

export { l, same };
