import { ALL_LANGUAGES, createLanguageSet, type KnownLanguage } from "@mastery/i18n/languages";

/** The hub speaks every language of its games. English and German ship with the page, the others load on demand. */
export type Language = KnownLanguage;

export const languageSet = createLanguageSet<Language>(ALL_LANGUAGES, "en");
export const { LANGUAGES, DEFAULT_LANGUAGE, isLanguage } = languageSet;
