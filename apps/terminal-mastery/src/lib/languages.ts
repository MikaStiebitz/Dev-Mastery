import { createLanguageSet } from "@mastery/i18n/languages";

/** Terminal Mastery starts with English and German. */
export type Language = "en" | "de";

export const languageSet = createLanguageSet<Language>(["en", "de"], "en");
export const { LANGUAGES, DEFAULT_LANGUAGE, isLanguage } = languageSet;
