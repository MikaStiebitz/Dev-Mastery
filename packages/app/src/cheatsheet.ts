import type { Localized } from "./registry";

/**
 * A cheat sheet: what a learner looks up while they work. Groups of entries; an entry is one
 * thing (a command, a status code, a CSS property) with its syntax, the options or parts that matter
 * and a few examples. The same shape for every app, so one page component (`<CheatSheet>`) shows
 * them all, and `validateCheatSheet` keeps the data honest in each app's tests.
 */
export interface CheatEntry {
    /** A lowercase slug, unique in the sheet; the page anchors on it (`#entry-<id>`). */
    id: string;
    /** What the learner looks for: `grid-template-columns`, `404`, `Option<T>`. Shown in code type. */
    /** Code-like names (`print()`) are plain strings; a descriptive name can be given in both languages. */
    name: string | Localized;
    summary: Localized;
    /** The shape in one line, copyable: `Authorization: Bearer <token>`. */
    syntax?: string;
    /** The parts worth knowing, as [label, meaning]: flags, fields, values. */
    parts?: readonly (readonly [string, Localized])[];
    /** Small examples as [code, what it does]. */
    examples: readonly (readonly [string, Localized])[];
}

export interface CheatGroup {
    id: string;
    title: Localized;
    entries: readonly CheatEntry[];
}

function nameText(name: string | Localized): string {
    return typeof name === "string" ? name : `${name.en} ${name.de}`;
}

/** The entry's name in the language: a plain string is the same in both. */
export function entryName(name: string | Localized, language: string): string {
    return typeof name === "string" ? name : language === "de" ? name.de : name.en;
}

/** The entries of every group a search term matches (name, syntax and both languages of the summary). */
export function searchCheatSheet(groups: readonly CheatGroup[], query: string): CheatGroup[] {
    const needle = query.trim().toLowerCase();
    if (!needle) return [...groups];
    return groups
        .map(group => ({
            ...group,
            entries: group.entries.filter(entry =>
                `${nameText(entry.name)} ${entry.syntax ?? ""} ${entry.summary.en} ${entry.summary.de}`.toLowerCase().includes(needle),
            ),
        }))
        .filter(group => group.entries.length > 0);
}

/**
 * The problems in a cheat sheet's data, as readable lines: an empty list means it is sound. For the
 * app's own test (`expect(validateCheatSheet(GROUPS)).toEqual([])`).
 */
export function validateCheatSheet(groups: readonly CheatGroup[]): string[] {
    const problems: string[] = [];
    const groupIds = new Set<string>();
    const entryIds = new Set<string>();
    const text = (value: Localized, where: string) => {
        if (!value.en.trim()) problems.push(`${where}: English text is empty`);
        if (!value.de.trim()) problems.push(`${where}: German text is empty`);
    };
    for (const group of groups) {
        if (groupIds.has(group.id)) problems.push(`group "${group.id}" appears twice`);
        groupIds.add(group.id);
        text(group.title, `group "${group.id}" title`);
        if (group.entries.length === 0) problems.push(`group "${group.id}" has no entries`);
        for (const entry of group.entries) {
            const where = `entry "${entry.id}"`;
            if (!/^[a-z0-9][a-z0-9-]*$/.test(entry.id)) problems.push(`${where}: the id must be a lowercase slug`);
            if (entryIds.has(entry.id)) problems.push(`${where} appears twice`);
            entryIds.add(entry.id);
            if (typeof entry.name === "string" ? !entry.name.trim() : !entry.name.en.trim() || !entry.name.de.trim())
                problems.push(`${where}: no name`);
            text(entry.summary, `${where} summary`);
            if (entry.examples.length === 0) problems.push(`${where}: no example`);
            entry.examples.forEach(([code, description], index) => {
                if (!code.trim()) problems.push(`${where}: example ${index + 1} has no code`);
                text(description, `${where} example ${index + 1}`);
            });
            entry.parts?.forEach(([label, meaning], index) => {
                if (!label.trim()) problems.push(`${where}: part ${index + 1} has no label`);
                text(meaning, `${where} part "${label}"`);
            });
        }
    }
    return problems;
}
