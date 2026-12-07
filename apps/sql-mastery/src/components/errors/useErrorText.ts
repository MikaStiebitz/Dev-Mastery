"use client";

import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { useCallback } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { ERROR_TEXT, FINDER_UI, type EntryText, type FinderKey, type FinderLanguage } from "~/translations/errorFinder";

/**
 * The error finder's strings in the interface language. They live in their own file
 * (translations/errorFinder.ts) instead of en.ts and de.ts, so the feature adds no keys to the
 * shared dictionaries.
 */
export function useErrorText() {
    const { language } = useI18n();
    const lang: FinderLanguage = language === "de" ? "de" : "en";

    const text = useCallback(
        (key: FinderKey, values?: Readonly<Record<string, string | number>>) =>
            values ? fillTemplate(FINDER_UI[lang][key], values, lang) : FINDER_UI[lang][key],
        [lang],
    );
    const entry = useCallback((slug: string): EntryText => ERROR_TEXT[slug]![lang], [lang]);
    return { language: lang, text, entry };
}
