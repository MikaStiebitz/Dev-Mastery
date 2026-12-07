import { ERROR_TEXT, type FinderLanguage } from "~/translations/errorFinder";

import { ERROR_ENTRIES } from "./entries";
import { buildIndex, type SearchDoc } from "./search";

const LANGUAGES: FinderLanguage[] = ["en", "de"];

/**
 * What each entry can be found by. SQLite's message is English whatever the interface language, and
 * is what a pasted error matches best. Both languages' prose is indexed, so a German reader who
 * types an English word (or the other way round) still finds it.
 */
export function buildSearchDocs(): SearchDoc[] {
    return ERROR_ENTRIES.map(entry => {
        const text = ERROR_TEXT[entry.slug];
        const fields: SearchDoc["fields"] = [
            { text: entry.message ?? "", weight: 5 },
            { text: entry.failing, weight: 1.5 },
            { text: (entry.terms ?? []).join(" "), weight: 2.5 },
        ];
        for (const language of LANGUAGES) {
            const prose = text?.[language];
            if (!prose) continue;
            fields.push(
                { text: prose.title, weight: 4 },
                { text: prose.summary, weight: 2.5 },
                { text: prose.cause, weight: 1 },
                { text: prose.fix, weight: 1 },
            );
        }
        return { id: entry.slug, fields };
    });
}

export const errorIndex = buildIndex(buildSearchDocs());
