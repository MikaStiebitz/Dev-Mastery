import { localize, searchKey, type Localized } from "@mastery/i18n/text";

import type { Language } from "~/lib/languages";

import type { CheatEntry } from "./types";

/**
 * Finds cheat sheet entries for what someone typed. Every word of the query must appear somewhere in
 * the entry (in the language on screen or in English, so "zählen" and "count" both work), and entries
 * whose name or title carry the word rank above those that only mention it in passing.
 */

/** Lower case, no accents, ß as ss: "Größe" and "grosse" are the same word here. */
export const normalize = (text: string) => searchKey(text).replaceAll("ß", "ss");

const words = (query: string) =>
    normalize(query)
        .split(/[\s,;،؛]+/)
        .map(word => word.replace(/^[("'`]+|[)"'`]+$/g, ""))
        .filter(Boolean);

interface Fields {
    name: string;
    title: string;
    terms: string;
    summary: string;
    rest: string;
}

function fields(entry: CheatEntry, language: Language): Fields {
    // Someone who reads in English may still know the German word
    const other: Language = language === "en" ? "de" : "en";
    const both = (text: Localized) => `${localize(text, language)} ${localize(text, other)}`;
    return {
        name: normalize(`${entry.name} ${entry.id.replaceAll("-", " ")}`),
        title: normalize(both(entry.title)),
        terms: normalize((entry.terms ?? []).join(" ")),
        summary: normalize(both(entry.summary)),
        rest: normalize(`${entry.syntax} ${both(entry.explain)} ${entry.tip ? localize(entry.tip, language) : ""}`),
    };
}

function scoreWord(word: string, f: Fields): number {
    if (f.name === word) return 100;
    if (f.name.startsWith(word)) return 60;
    if (f.name.includes(word)) return 40;
    if (f.title.includes(word)) return 30;
    if (f.terms.includes(word)) return 25;
    if (f.summary.includes(word)) return 10;
    if (f.rest.includes(word)) return 3;
    return 0;
}

/** The entries that match every word, best first; an empty query matches nothing. */
export function searchCheatSheet(entries: readonly CheatEntry[], query: string, language: Language): CheatEntry[] {
    const parts = words(query);
    if (parts.length === 0) return [];
    const whole = normalize(query.trim());
    return entries
        .map((entry, index) => {
            const f = fields(entry, language);
            let score = 0;
            for (const word of parts) {
                const s = scoreWord(word, f);
                if (s === 0) return null;
                score += s;
            }
            // "group by" typed in full is the GROUP BY entry, not everything with "by" in it.
            if (parts.length > 1 && f.name.includes(whole)) score += 80;
            return { entry, score, index };
        })
        .filter((hit): hit is { entry: CheatEntry; score: number; index: number } => hit !== null)
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .map(hit => hit.entry);
}
