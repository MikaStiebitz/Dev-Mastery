"use client";

import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { useCallback } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import type { CheatEntry } from "~/lib/cheatsheet/types";
import { CHEAT_UI, type CheatKey } from "~/translations/cheatsheet";

/**
 * The cheat sheet's interface strings in the interface language. They live in their own file
 * (translations/cheatsheet.ts) instead of en.ts and de.ts, so the feature adds no keys to the
 * shared dictionaries. Entry prose is `{ en, de }` and read with `pick`.
 */
export function useCheatText() {
    const { language, pick } = useI18n();

    const text = useCallback(
        (key: CheatKey, values?: Readonly<Record<string, string | number>>) =>
            values ? fillTemplate(pick(CHEAT_UI[key]), values, language) : pick(CHEAT_UI[key]),
        [pick, language],
    );
    /** The word a `{hole}` or a `{note.x}` in a syntax line stands for. */
    const hole = useCallback(
        (name: string) => {
            const word = CHEAT_UI[`cheat.${name.startsWith("note.") ? name : `hole.${name}`}` as CheatKey];
            return word ? pick(word) : name;
        },
        [pick],
    );
    /** An entry's name with its holes filled: "CASE {column} WHEN …" is "CASE column WHEN …". */
    const nameOf = useCallback(
        (entry: CheatEntry) => entry.name.replace(/\{(\w+)\}/g, (_, name: string) => hole(name)),
        [hole],
    );
    return { language, text, hole, nameOf, pick };
}
