"use client";

import { createI18n, useDocumentLanguage, type PageTitleProps } from "@mastery/i18n/createI18n";
import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { textIn } from "@mastery/i18n/text";
import { usePlainCopy } from "@mastery/i18n/usePlainCopy";
import { useCallback } from "react";

import { mathApp } from "~/app.config";
import type { Text } from "~/content/types";
import { languageSet, type Language } from "~/lib/languages";
import { catalogs } from "~/locales";
import { de } from "~/translations/de";
import { en, type TranslationKey } from "~/translations/en";

const i18n = createI18n<Language>({
    languages: languageSet,
    dictionaries: { en, de },
    catalogs,
    fallbackLanguage: "en",
    storageKey: mathApp.storageKeys.language,
    explicitKey: mathApp.storageKeys.languageExplicit,
});

export const LanguageProvider = i18n.LanguageProvider;
export const useLanguage = i18n.useLanguage;

const APP_NAME = "Math Mastery";

/** The browser tab of a page, in the language of the page: "Achievements · Math Mastery". */
export function PageTitle(props: Omit<PageTitleProps<TranslationKey>, "app">) {
    return <i18n.PageTitle app={props.id === "meta.title" ? undefined : APP_NAME} {...props} />;
}

export type Translate = (key: TranslationKey, values?: Readonly<Record<string, string | number>>) => string;

/**
 * The app's typed view of the shared runtime: `t` only accepts keys that exist and fills
 * placeholders; `pick` reads a level text (translated prose, or code that is shown as it is);
 * `count` writes a bare number (a step, a level) in the digits the sentences around it use.
 */
export function useI18n() {
    const { language, setLanguage, t: raw } = useLanguage();
    const t: Translate = useCallback(
        (key, values) => (values ? fillTemplate(raw(key), values, language) : raw(key)),
        [raw, language],
    );
    const pick = useCallback((text: Text) => textIn(text, language), [language]);
    const count = useCallback((value: number) => value.toLocaleString(language), [language]);
    return { language, setLanguage, t, pick, count };
}

/** Keeps the language and the writing direction of the page in step with the chosen language. */
export function DocumentLanguage() {
    const { language } = useLanguage();
    useDocumentLanguage(language);
    usePlainCopy(language);
    return null;
}
