import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { loadedCatalog, localize, type Localized } from "@mastery/i18n/text";

import { LANGUAGES, type Language } from "~/lib/languages";
import { de } from "~/translations/de";
import { en, type TranslationKey } from "~/translations/en";

export const CODES = LANGUAGES.map(language => language.code);

/** An interface string as the page shows it. Needs the catalogs (`loadCatalogs`), English fills a hole. */
export function ui(
    key: TranslationKey,
    language: Language,
    values: Readonly<Record<string, string | number>> = {},
): string {
    const own = language === "de" ? de[key] : language === "en" ? en[key] : loadedCatalog(language)?.ui[key];
    return fillTemplate(own || en[key], values, language);
}

/** What RichText shows for a content text: the `code` and **bold** markers are gone. */
export const plain = (text: string) => text.replace(/`/g, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
export const shown = (text: Localized, language: Language) => plain(localize(text, language));

const ZERO: Partial<Record<Language, number>> = { fa: 0x06f0, hi: 0x0966 };

/** The digits a keyboard of this language may write: ۱۹۲ on a Persian one, १९२ on a Hindi one. */
export function ownDigits(text: string, language: Language): string {
    const zero = ZERO[language];
    return zero === undefined ? text : text.replace(/\d/g, digit => String.fromCharCode(zero + Number(digit)));
}
