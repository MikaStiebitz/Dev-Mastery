import { localize } from "@mastery/i18n/text";

import type { Language } from "~/lib/languages";
import { ERROR_TEXT } from "~/translations/errorFinder";

import { ERROR_ENTRIES } from "./entries";
import { buildIndex, type SearchDoc, type SearchIndex } from "./search";

/**
 * What each entry can be found by. SQLite's message is English whatever the interface language, and
 * is what a pasted error matches best. The prose is indexed in the language on screen and in English,
 * so a reader who types the English word still finds it (and in English also by the German word).
 */
export function buildSearchDocs(language: Language): SearchDoc[] {
    const languages = new Set<Language>(["en", language === "en" ? "de" : language]);
    return ERROR_ENTRIES.map(entry => {
        const text = ERROR_TEXT[entry.slug]!;
        const fields: SearchDoc["fields"] = [
            { text: entry.message ?? "", weight: 5 },
            { text: entry.failing, weight: 1.5 },
            { text: (entry.terms ?? []).join(" "), weight: 2.5 },
        ];
        for (const shown of languages) {
            fields.push(
                { text: localize(text.title, shown), weight: 4 },
                { text: localize(text.summary, shown), weight: 2.5 },
                { text: localize(text.cause, shown), weight: 1 },
                { text: localize(text.fix, shown), weight: 1 },
            );
        }
        return { id: entry.slug, fields };
    });
}

const indexes = new Map<Language, SearchIndex>();

/** The index for a language, built when it is first searched (its catalog is loaded by then). */
export function errorIndex(language: Language): SearchIndex {
    const known = indexes.get(language);
    if (known) return known;
    const index = buildIndex(buildSearchDocs(language));
    indexes.set(language, index);
    return index;
}
