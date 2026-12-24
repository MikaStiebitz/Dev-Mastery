import { ALL_LANGUAGES, createLanguageSet, type KnownLanguage } from "@mastery/i18n/languages";

/** Robotics Mastery speaks every language of the family. English and German ship with the page, the others load on demand. */
export type Language = KnownLanguage;

export const languageSet = createLanguageSet<Language>(ALL_LANGUAGES, "en");
export const { LANGUAGES, DEFAULT_LANGUAGE, isLanguage } = languageSet;
