"use client";

import { createI18n, useDocumentLanguage, type PageTitleProps } from "@mastery/i18n/createI18n";
import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { textIn } from "@mastery/i18n/text";
import { usePlainCopy } from "@mastery/i18n/usePlainCopy";
import { useCallback } from "react";

import { rustApp } from "~/app.config";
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
    storageKey: rustApp.storageKeys.language,
    explicitKey: rustApp.storageKeys.languageExplicit,
});

export const LanguageProvider = i18n.LanguageProvider;
export const useLanguage = i18n.useLanguage;

const APP_NAME = "Rust Mastery";

/** The browser tab of a page, in the language of the page: "Achievements · Rust Mastery". */
export function PageTitle(props: Omit<PageTitleProps<TranslationKey>, "app">) {
    return <i18n.PageTitle app={props.id === "meta.title" ? undefined : APP_NAME} {...props} />;
}

export type Translate = (key: TranslationKey, values?: Readonly<Record<string, string | number>>) => string;

/** The keys that come as a pair `name.one` / `name.other`, without the ending. */
export type PluralKey = TranslationKey extends infer Key ? (Key extends `${infer Base}.one` ? Base : never) : never;
export type TranslatePlural = (
    key: PluralKey,
    count: number,
    values?: Readonly<Record<string, string | number>>,
) => string;

/**
 * The app's typed view of the shared runtime: `t` only accepts keys that exist and fills
 * placeholders; `plural` picks the form for a count; `pick` reads a level text (translated prose,
 * or code that is shown as it is).
 */
export function useI18n() {
    const { language, setLanguage, t: raw } = useLanguage();
    const t: Translate = useCallback(
        (key, values) => (values ? fillTemplate(raw(key), values, language) : raw(key)),
        [raw, language],
    );
    /** A sentence with a count in it: every language here gets by with one and many. `{n}` is the count. */
    const plural: TranslatePlural = useCallback(
        (key, count, values) => t(`${key}.${count === 1 ? "one" : "other"}`, { n: count, ...values }),
        [t],
    );
    /** "2, 3 and 5" in the language of the page. Line numbers come as strings: they read as in the gutter. */
    const list = useCallback(
        (items: readonly (string | number)[]) =>
            new Intl.ListFormat(language, { style: "long", type: "conjunction" }).format(
                items.map(item => item.toLocaleString(language)),
            ),
        [language],
    );
    const pick = useCallback((text: Text) => textIn(text, language), [language]);
    return { language, setLanguage, t, plural, list, pick };
}

/** Keeps the language and the writing direction of the page in step with the chosen language. */
export function DocumentLanguage() {
    const { language } = useLanguage();
    useDocumentLanguage(language);
    usePlainCopy(language);
    return null;
}
