"use client";

import { createI18n } from "@mastery/i18n/createI18n";
import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { useCallback, useEffect } from "react";

import { languageSet, type Language } from "~/lib/languages";
import { localizeTitle } from "~/lib/pageTitle";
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

/** The start of every key that has a `.one` and an `.other` form: "games.levels", "progress.activity.days", ... */
export type PluralKey = {
    [K in TranslationKey]: K extends `${infer Base}.one`
        ? `${Base}.other` extends TranslationKey
            ? Base
            : never
        : never;
}[TranslationKey];

/** Picks the singular or the plural sentence for `count` and fills `{count}` in. */
export type TranslateCount = (
    key: PluralKey,
    count: number,
    values?: Readonly<Record<string, string | number>>,
) => string;

/**
 * `t` only accepts keys that exist and fills placeholders, with numbers in the active language's
 * format. `tn` does the same for a counted thing: English and German both need only "one" and
 * "other" ("1 level", "2 levels", "0 levels").
 */
export function useI18n() {
    const { language, setLanguage, t: raw } = useLanguage();
    const t: Translate = useCallback(
        (key, values) => (values ? fillTemplate(raw(key), values, language) : raw(key)),
        [raw, language],
    );
    const tn: TranslateCount = useCallback(
        (key, count, values) =>
            fillTemplate(
                raw(`${key}.${count === 1 ? "one" : "other"}` as TranslationKey),
                { count, ...values },
                language,
            ),
        [raw, language],
    );
    return { language, setLanguage, t, tn };
}

/** Keeps `<html lang>` and the tab title in step with the chosen language. */
export function DocumentLanguage() {
    const { language } = useI18n();
    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);
    useEffect(() => {
        const apply = () => {
            const next = localizeTitle(document.title, language);
            if (next !== document.title) document.title = next;
        };
        apply();
        // Next writes the page's English title again when it hydrates and on every navigation, so
        // setting it once is not enough: follow the <title> and translate it whenever it changes.
        const observer = new MutationObserver(apply);
        observer.observe(document.head, { childList: true, subtree: true, characterData: true });
        return () => observer.disconnect();
    }, [language]);
    return null;
}
