import type { CheatEntry, CheatGroup } from "@mastery/app/cheatsheet";
import { isRightToLeft } from "@mastery/i18n/languages";
import { localize, textIn, type Localized } from "@mastery/i18n/text";

import { isolateFormulas, isolateWords } from "./bidi";

/** A line in code type. A formula with words in it ("e = setpoint − measurement") is a text. */
type FormulaLine = string | Localized;

export interface FormulaEntry extends Omit<CheatEntry, "syntax" | "parts" | "examples"> {
    syntax?: FormulaLine;
    parts?: readonly (readonly [FormulaLine, Localized])[];
    examples: readonly (readonly [FormulaLine, Localized])[];
}

export interface FormulaGroup extends Omit<CheatGroup, "entries"> {
    entries: readonly FormulaEntry[];
}

/** The formula sheet as the shared page takes it: every line in code type is a string in the language. */
export function cheatSheetIn(groups: readonly FormulaGroup[], language: string): CheatGroup[] {
    const line = (text: FormulaLine) => isolateWords(textIn(text, language));
    const sentence = (text: Localized): Localized =>
        isRightToLeft(language) ? { ...text, [language]: isolateFormulas(localize(text, language), language) } : text;
    return groups.map(group => ({
        ...group,
        entries: group.entries.map(({ syntax, parts, examples, ...entry }) => ({
            ...entry,
            summary: sentence(entry.summary),
            ...(syntax === undefined ? {} : { syntax: line(syntax) }),
            ...(parts === undefined
                ? {}
                : { parts: parts.map(([label, meaning]) => [line(label), sentence(meaning)] as const) }),
            examples: examples.map(([code, meaning]) => [line(code), sentence(meaning)] as const),
        })),
    }));
}
