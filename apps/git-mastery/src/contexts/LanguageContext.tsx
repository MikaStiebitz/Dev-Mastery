"use client";

import { createI18n, type LanguageContextType as SharedLanguageContextType } from "@mastery/i18n/createI18n";
import { usePlainCopy } from "@mastery/i18n/usePlainCopy";
import { useEffect, type ReactNode } from "react";
import { translations } from "~/translations";
import { languageSet, type Language } from "~/lib/languages";

export type { Language };

export type LanguageContextType = SharedLanguageContextType<Language>;

/**
 * Git Mastery's translation runtime: the shared provider (packages/i18n) with Git Mastery's
 * dictionaries and its storage keys, which predate the monorepo and must not change, or every
 * returning visitor would lose the language they picked.
 */
const i18n = createI18n<Language>({
    languages: languageSet,
    dictionaries: translations,
    fallbackLanguage: "en",
    // Only languages the visitor picked themselves are stored. Auto-detected ones
    // are recomputed on every visit so a wrong guess never sticks.
    storageKey: "gitgud-language",
    explicitKey: "gitgud-language-explicit",
    // Before the explicit marker existed, the auto-detected language was stored too.
    // Hindi was often guessed from an Indian timezone, so drop that legacy value.
    legacyGuessedLanguages: ["hi"],
});

const { useLanguage, useOptionalLanguage } = i18n;

/**
 * Keeps `<html lang>` in step with the chosen language, as every Mastery app does.
 *
 * The static export always says `lang="en"`; without this a screen reader read German or Hindi
 * with English pronunciation. The direction is left alone on purpose: the site shell stays left to
 * right in every language (see `textDirection` in @mastery/i18n), and the components that carry
 * Persian prose set `dir` on their own root.
 */
function DocumentLanguage() {
    const { language } = useLanguage();
    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);
    usePlainCopy(language);
    return null;
}

function LanguageProvider({ children }: { children: ReactNode }) {
    return (
        <i18n.LanguageProvider>
            <DocumentLanguage />
            {children}
        </i18n.LanguageProvider>
    );
}

export { LanguageProvider, useLanguage, useOptionalLanguage };
