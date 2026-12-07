"use client";

import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { useCallback } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { CHEAT_UI, type CheatKey, type CheatLanguage } from "~/translations/cheatsheet";

/**
 * The cheat sheet's interface strings in the interface language. They live in their own file
 * (translations/cheatsheet.ts) instead of en.ts and de.ts, so the feature adds no keys to the
 * shared dictionaries. Entry prose is `{ en, de }` and read with `pick`.
 */
export function useCheatText() {
    const { language, pick } = useI18n();
    const lang: CheatLanguage = language === "de" ? "de" : "en";

    const text = useCallback(
        (key: CheatKey, values?: Readonly<Record<string, string | number>>) =>
            values ? fillTemplate(CHEAT_UI[lang][key], values, lang) : CHEAT_UI[lang][key],
        [lang],
    );
    /** The word a `{hole}` in a syntax line stands for. */
    const hole = useCallback(
        (name: string) => (CHEAT_UI[lang] as Record<string, string>)[`cheat.hole.${name}`] ?? name,
        [lang],
    );
    return { language: lang, text, hole, pick };
}
