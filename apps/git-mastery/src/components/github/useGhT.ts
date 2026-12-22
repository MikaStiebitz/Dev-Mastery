"use client";

import { useCallback } from "react";
import { useLanguage } from "~/contexts/LanguageContext";
import { GITHUB_STRINGS } from "~/github/strings";
import type { Text } from "~/github/types";

/** `t()` for the course, with `{name}` values: current language, English, then the global dictionary. */
export function useGhT() {
    const { language, t } = useLanguage();
    const tg = useCallback(
        (key: string, vars?: Record<string, string>) => {
            let text = GITHUB_STRINGS[language]?.[key] || GITHUB_STRINGS.en[key] || t(key);
            for (const [name, value] of Object.entries(vars ?? {})) text = text.replaceAll(`{${name}}`, value);
            return text;
        },
        [language, t],
    );
    /** Lesson text or what the player typed. */
    const text = useCallback((value: Text) => ("raw" in value ? value.raw : tg(value.key, value.vars)), [tg]);
    return { tg, text, language };
}
