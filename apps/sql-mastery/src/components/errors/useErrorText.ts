"use client";

import { fillTemplate } from "@mastery/i18n/fillTemplate";
import { useCallback } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { ERROR_TEXT, FINDER_UI, type EntryText, type FinderKey } from "~/translations/errorFinder";

const textsOf = (slug: string): EntryText => ERROR_TEXT[slug]!;

/**
 * The error finder's strings in the interface language. They live in their own file
 * (translations/errorFinder.ts) instead of en.ts and de.ts, so the feature adds no keys to the
 * shared dictionaries. An entry's prose is read with `pick`.
 */
export function useErrorText() {
    const { language, pick } = useI18n();

    const text = useCallback(
        (key: FinderKey, values?: Readonly<Record<string, string | number>>) =>
            values ? fillTemplate(pick(FINDER_UI[key]), values, language) : pick(FINDER_UI[key]),
        [pick, language],
    );
    return { language, text, entry: textsOf, pick };
}
