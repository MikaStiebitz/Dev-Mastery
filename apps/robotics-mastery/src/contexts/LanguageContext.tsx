"use client";

import { createI18n, useDocumentLanguage } from "@mastery/i18n/createI18n";
import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { localize, type Localized } from "@mastery/i18n/text";
import { useCallback } from "react";

import { roboticsApp } from "~/app.config";
import { isolateFormulas } from "~/lib/bidi";
import { languageSet, type Language } from "~/lib/languages";
import { catalogs } from "~/locales";
import { de } from "~/translations/de";
import { en, type TranslationKey } from "~/translations/en";

const i18n = createI18n<Language>({
    languages: languageSet,
    dictionaries: { en, de },
    catalogs,
    fallbackLanguage: "en",
    storageKey: roboticsApp.storageKeys.language,
    explicitKey: roboticsApp.storageKeys.languageExplicit,
});

export const LanguageProvider = i18n.LanguageProvider;
export const useLanguage = i18n.useLanguage;

export type Translate = (key: TranslationKey, values?: Readonly<Record<string, string | number>>) => string;

/**
 * The typed view of the shared runtime: `t` only takes keys that exist, `pick` reads a content text in
 * the language. Both keep formulas and values in one piece where the page runs right to left.
 */
export function useI18n() {
    const { language, setLanguage, t: raw } = useLanguage();
    const t: Translate = useCallback(
        (key, values) => isolateFormulas(values ? fillTemplate(raw(key), values, language) : raw(key), language),
        [raw, language],
    );
    const pick = useCallback((text: Localized) => isolateFormulas(localize(text, language), language), [language]);
    return { language, setLanguage, t, pick };
}

/** Keeps the language and the writing direction of the page in step with the chosen language. */
export function DocumentLanguage() {
    const { language } = useLanguage();
    useDocumentLanguage(language);
    return null;
}
