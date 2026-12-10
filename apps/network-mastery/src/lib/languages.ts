import { createLanguageSet } from "@mastery/i18n/languages";

/** Network Mastery ships English and German; every string exists in both. */
export type Language = "en" | "de";

export const languageSet = createLanguageSet<Language>(["en", "de"], "en");
export const { LANGUAGES, DEFAULT_LANGUAGE, isLanguage } = languageSet;
