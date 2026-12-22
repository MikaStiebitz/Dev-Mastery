import { de } from "~/translations/de";
import { en, type TranslationKey } from "~/translations/en";

import type { Language } from "./languages";

/**
 * The tab titles of the hub's pages. The static HTML carries the English one (a static export
 * serves one HTML for every language), so the page translates it in the browser. Next writes the
 * English title again when it hydrates and on every navigation, which is why this is a lookup from
 * "whatever title is there now" to "the same page's title in the chosen language".
 */

const SITE_NAME = "Dev Mastery";
const DICTIONARIES: Readonly<Record<Language, Readonly<Record<TranslationKey, string>>>> = { en, de };

/** Each page's title key; `suffix` adds " · Dev Mastery" like the layout's title template. */
const PAGE_TITLES: readonly { key: TranslationKey; suffix: boolean }[] = [
    { key: "meta.title", suffix: false },
    { key: "progress.page.meta", suffix: true },
    { key: "pro.page.meta", suffix: true },
    { key: "cert.page.meta", suffix: true },
    { key: "cert.public.meta", suffix: true },
    { key: "legal.imprint.meta", suffix: true },
    { key: "legal.privacy.meta", suffix: true },
    { key: "legal.terms.meta", suffix: true },
    { key: "notFound.meta", suffix: true },
];

function titleIn(language: Language, page: { key: TranslationKey; suffix: boolean }): string {
    const text = DICTIONARIES[language][page.key];
    return page.suffix ? `${text} · ${SITE_NAME}` : text;
}

/**
 * `current` in `language`, when it is one of the hub's page titles in any language; anything else
 * (a title this table does not know) comes back unchanged.
 */
export function localizeTitle(current: string, language: Language): string {
    for (const page of PAGE_TITLES) {
        for (const from of Object.keys(DICTIONARIES) as Language[]) {
            if (titleIn(from, page) === current) return titleIn(language, page);
        }
    }
    return current;
}
