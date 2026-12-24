"use client";

import { plainCode } from "@mastery/i18n/bidi";
import { createI18n, useDocumentLanguage, type PageTitleProps } from "@mastery/i18n/createI18n";
import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { localize, type Localized } from "@mastery/i18n/text";
import { usePlainCopy } from "@mastery/i18n/usePlainCopy";
import { useCallback } from "react";

import { pythonApp } from "~/app.config";
import { languageSet, type Language } from "~/lib/languages";
import { catalogs } from "~/locales";
import { de } from "~/translations/de";
import { en, type TranslationKey } from "~/translations/en";

const i18n = createI18n<Language>({
    languages: languageSet,
    dictionaries: { en, de },
    catalogs,
    fallbackLanguage: "en",
    storageKey: pythonApp.storageKeys.language,
    explicitKey: pythonApp.storageKeys.languageExplicit,
});

export const LanguageProvider = i18n.LanguageProvider;
export const useLanguage = i18n.useLanguage;

const APP_NAME = "Python Mastery";

/** The browser tab of a page, in the language of the page: "Achievements · Python Mastery". */
export function PageTitle(props: Omit<PageTitleProps<TranslationKey>, "app">) {
    return <i18n.PageTitle app={props.id === "meta.title" ? undefined : APP_NAME} {...props} />;
}

export type Translate = (key: TranslationKey, values?: Readonly<Record<string, string | number>>) => string;

/**
 * The app's typed view of the shared runtime: `t` only accepts keys that exist, fills placeholders
 * (numbers in the active language's format), and `pick` reads a level text in the active language.
 * An interface string is shown as plain characters: the backticks around its code go.
 */
export function useI18n() {
    const { language, setLanguage, t: raw } = useLanguage();
    const t: Translate = useCallback(
        (key, values) => plainCode(values ? fillTemplate(raw(key), values, language) : raw(key), language),
        [raw, language],
    );
    const pick = useCallback((text: Localized) => localize(text, language), [language]);
    return { language, setLanguage, t, pick };
}

/** Keeps the language and the writing direction of the page in step with the chosen language. */
export function DocumentLanguage() {
    const { language } = useLanguage();
    useDocumentLanguage(language);
    usePlainCopy(language);
    return null;
}
