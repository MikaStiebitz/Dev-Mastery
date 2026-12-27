import { hasRightToLeft, isolateWords, withoutMarks } from "@mastery/i18n/bidi";
import { localize, searchKey, searchText, textIn, type Localized } from "@mastery/i18n/text";

/**
 * A cheat sheet: what a learner looks up while they work. Groups of entries; an entry is one
 * thing (a command, a status code, a CSS property) with its syntax, the options or parts that matter
 * and a few examples. The same shape for every app, so one page component (`<CheatSheet>`) shows
 * them all, and `validateCheatSheet` keeps the data honest in each app's tests.
 */
export interface CheatEntry<Line extends CheatLine = CheatLine> {
    /** A lowercase slug, unique in the sheet; the page anchors on it (`#entry-<id>`). */
    id: string;
    /** What the learner looks for: `grid-template-columns`, `404`, `Option<T>`. Shown in code type. */
    /** Code-like names (`print()`) are plain strings; a descriptive name is a text. */
    name: string | Localized;
    summary: Localized;
    /** The shape in one line, copyable: `Authorization: Bearer <token>`. */
    syntax?: Line;
    /** The parts worth knowing, as [label, meaning]: flags, fields, values. */
    parts?: readonly (readonly [Line, Localized])[];
    /** Small examples as [code, what it does]. */
    examples: readonly (readonly [Line, Localized])[];
}

export interface CheatGroup<Line extends CheatLine = CheatLine> {
    id: string;
    title: Localized;
    entries: readonly CheatEntry<Line>[];
}

/** A line in code type: code, or a text where it has words in it ("e = setpoint − measurement", a prompt). */
export type CheatLine = string | Localized;

/** The entry's name in the language: a plain string is the same in all of them. */
export const entryName = textIn;

/** "power = U · I", "integral += e": a formula, however many words stand in it. */
const FORMULA = /^\S+(?: \S+)?\s*=/;

/** A line as the page draws it: words run like a sentence of their language, everything else like code. */
export function showLine(line: CheatLine, language: string): { text: string; dir: "ltr" | "rtl" } {
    const plain = plainLine(line, language);
    return typeof line !== "string" && hasRightToLeft(plain) && !FORMULA.test(plain)
        ? { text: localize(line, language), dir: "rtl" }
        : { text: isolateWords(plain), dir: "ltr" };
}

/** A line as it is copied. */
export const plainLine = (line: CheatLine, language: string): string => withoutMarks(textIn(line, language));

/** What a search compares: the backticks around code in a sentence are not typed. */
const cheatKey = (text: string) => searchKey(text.replace(/`/g, ""));

/** Everything an entry shows, with the title of its group: what is on the page can be found. */
const shownBy = <Line extends CheatLine>(group: CheatGroup<Line>, entry: CheatEntry<Line>): readonly CheatLine[] => [
    group.title,
    entry.name,
    entry.syntax ?? "",
    entry.summary,
    ...(entry.parts ?? []).flat(),
    ...entry.examples.flat(),
];

/** The entries of every group in which each word of the search stands, in the language or in English. */
export function searchCheatSheet<Line extends CheatLine>(
    groups: readonly CheatGroup<Line>[],
    query: string,
    language: string,
): CheatGroup<Line>[] {
    const words = cheatKey(query).split(/\s+/).filter(Boolean);
    if (words.length === 0) return [...groups];
    return groups
        .map(group => ({
            ...group,
            entries: group.entries.filter(entry => {
                const shown = cheatKey(
                    shownBy(group, entry)
                        .map(text => searchText(text, language))
                        .join(" "),
                );
                return words.every(word => shown.includes(word));
            }),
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
    const missing = (value: CheatLine) =>
        typeof value === "string" ? !value.trim() : !value.en.trim() || !value.de.trim();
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
            if (missing(entry.name)) problems.push(`${where}: no name`);
            text(entry.summary, `${where} summary`);
            if (entry.syntax !== undefined && missing(entry.syntax)) problems.push(`${where}: the syntax is empty`);
            if (entry.examples.length === 0) problems.push(`${where}: no example`);
            entry.examples.forEach(([code, description], index) => {
                if (missing(code)) problems.push(`${where}: example ${index + 1} has no code`);
                text(description, `${where} example ${index + 1}`);
            });
            entry.parts?.forEach(([label, meaning], index) => {
                if (missing(label)) problems.push(`${where}: part ${index + 1} has no label`);
                text(meaning, `${where} part "${typeof label === "string" ? label : label.en}"`);
            });
        }
    }
    return problems;
}
