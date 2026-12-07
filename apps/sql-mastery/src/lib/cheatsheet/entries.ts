import { AGGREGATE } from "./entries/aggregate";
import { BASICS } from "./entries/basics";
import { CHANGE } from "./entries/change";
import { CONDITIONAL } from "./entries/conditional";
import { DATES } from "./entries/dates";
import { FILTER } from "./entries/filter";
import { JOINS } from "./entries/joins";
import { JSON_ENTRIES } from "./entries/json";
import { NULLS } from "./entries/null";
import { NUMBERS } from "./entries/numbers";
import { SETS } from "./entries/sets";
import { SUBQUERIES } from "./entries/subqueries";
import { TABLES } from "./entries/tables";
import { TEXT } from "./entries/text";
import { WINDOW } from "./entries/window";
import { CHEAT_CATEGORIES, type CheatCategory, type CheatEntry } from "./types";

/** Every entry, in the order of the categories and, within one, the order a learner meets them. */
export const CHEAT_ENTRIES: readonly CheatEntry[] = [
    ...BASICS,
    ...FILTER,
    ...NULLS,
    ...AGGREGATE,
    ...JOINS,
    ...SUBQUERIES,
    ...SETS,
    ...WINDOW,
    ...CONDITIONAL,
    ...TEXT,
    ...NUMBERS,
    ...DATES,
    ...JSON_ENTRIES,
    ...CHANGE,
    ...TABLES,
];

const byId = new Map(CHEAT_ENTRIES.map(entry => [entry.id, entry]));

export function findCheatEntry(id: string | null | undefined): CheatEntry | undefined {
    return id ? byId.get(id) : undefined;
}

/** The categories with their entries, in display order. */
export function cheatCategories(entries: readonly CheatEntry[] = CHEAT_ENTRIES) {
    return CHEAT_CATEGORIES.map(category => ({
        category,
        entries: entries.filter(entry => entry.category === category),
    })).filter(group => group.entries.length > 0) as { category: CheatCategory; entries: CheatEntry[] }[];
}

/** The example for a dataset: its own variant if the entry has one, else the shared one. */
export function exampleFor(entry: CheatEntry, datasetId: string): string {
    return entry.variants?.[datasetId as keyof NonNullable<CheatEntry["variants"]>] ?? entry.example;
}

/** The cheat sheet page and an entry's anchor on it. Trailing slash, like every route of the export. */
export const CHEATSHEET_PATH = "/cheatsheet/";
export const cheatEntryPath = (id: string) => `${CHEATSHEET_PATH}#${id}`;
