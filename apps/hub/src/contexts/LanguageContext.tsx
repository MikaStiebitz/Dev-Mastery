"use client";

import { createI18n } from "@mastery/i18n/createI18n";
import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { useCallback, useEffect } from "react";

import { languageSet, type Language } from "~/lib/languages";
import { de } from "~/translations/de";
import { en, type TranslationKey } from "~/translations/en";

const i18n = createI18n<Language>({
    languages: languageSet,
    dictionaries: { en, de },
    fallbackLanguage: "en",
    // The hub's own keys. /git and /sql share this origin under the hub but keep their own choice.
    storageKey: "dev-mastery-language",
    explicitKey: "dev-mastery-language-explicit",
});

export const LanguageProvider = i18n.LanguageProvider;
export const useLanguage = i18n.useLanguage;

export type Translate = (key: TranslationKey, values?: Readonly<Record<string, string | number>>) => string;

/** `t` only accepts keys that exist and fills placeholders, with numbers in the active language's format. */
export function useI18n() {
    const { language, setLanguage, t: raw } = useLanguage();
    const t: Translate = useCallback(
        (key, values) => (values ? fillTemplate(raw(key), values, language) : raw(key)),
        [raw, language],
    );
    return { language, setLanguage, t };
}

/** Keeps `<html lang>` and the tab title in step with the chosen language. */
export function DocumentLanguage() {
    const { language, t } = useI18n();
    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);
    useEffect(() => {
        // Only the home page uses the default title; a page with its own title leaves it alone.
        if (document.title === en["meta.title"] || document.title === de["meta.title"]) {
            document.title = t("meta.title");
        }
    }, [t]);
    return null;
}
