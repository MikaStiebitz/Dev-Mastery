"use client";

import { useLanguageLoad, type LanguageLoad } from "@mastery/i18n/languageLoad";
import { Menu, MenuItem } from "@mastery/ui/menu";
import { Check, Languages, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

import { createAppTranslator } from "../strings";

export interface NavLanguage {
    code: string;
    nativeName: string;
}

export interface LanguageMenuProps {
    languages: readonly NavLanguage[];
    language: string;
    /** What the button is for, e.g. "Language". */
    label: string;
    onLanguageChange: (code: string) => void;
}

/** How long the notice about a language that could not be loaded stays: enough to read it twice. */
const NOTICE_MS = 12_000;

/** "Spanish", in the language of the page. */
function languageName(code: string, language: string, languages: readonly NavLanguage[]): string {
    try {
        const name = new Intl.DisplayNames(language, { type: "language" }).of(code);
        if (name) return name;
    } catch {
        // An old browser: the name of the menu entry says it too
    }
    return languages.find(option => option.code === code)?.nativeName ?? code;
}

/**
 * The language in use, and a list of all of them under their own names: a key for each would not fit in a
 * bar. A language that has to be downloaded first turns the icon until it is there; one that could not be
 * had gets a line under the bar, and picking anything ends it.
 */
export function LanguageMenu({ languages, language, label, onLanguageChange }: LanguageMenuProps) {
    const t = createAppTranslator(language);
    const load = useLanguageLoad();
    const [read, setRead] = useState<LanguageLoad | null>(null);
    useEffect(() => {
        if (!load.failed) return;
        const timer = window.setTimeout(() => setRead(load), NOTICE_MS);
        return () => window.clearTimeout(timer);
    }, [load]);

    const nameOf = (code: string) => languageName(code, language, languages);
    const current = languages.find(option => option.code === language)?.nativeName ?? language;
    const Icon = load.loading ? LoaderCircle : Languages;
    return (
        <>
            {/* Out of the row and at the edge of the bar, where a phone has room for it. It is there before
                it has something to say, or a screen reader would not read the first thing it says. */}
            <div aria-live="polite" className="absolute end-4 top-full mt-2 max-w-[calc(100vw-2rem)]">
                {load.loading && (
                    <span className="sr-only">{t("language.loading", { language: nameOf(load.loading) })}</span>
                )}
                {load.failed && load !== read && (
                    <p className="border-gm-line bg-gm-night text-gm-ink max-w-80 rounded-[1rem] border-2 px-4 py-3 text-sm font-semibold shadow-[0_6px_0_var(--color-gm-void)]">
                        {t("language.failed", { language: nameOf(load.failed) })}
                    </p>
                )}
            </div>
            <Menu
                label={`${label}: ${current}`}
                title={label}
                panelClassName="w-52"
                triggerClassName="gm-inset text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan aria-expanded:text-gm-ink inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-bold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2"
                trigger={
                    <>
                        <Icon
                            className={`text-gm-cyan h-4 w-4 shrink-0 ${load.loading ? "animate-spin motion-reduce:animate-none" : ""}`}
                            aria-hidden="true"
                        />
                        {/* The code is not a word of the page's language: Turkish would make "hi" "Hİ". */}
                        <span lang="en" className="uppercase">
                            {language.split("-")[0]}
                        </span>
                    </>
                }>
                {languages.map(option => {
                    const active = option.code === language;
                    return (
                        <MenuItem
                            key={option.code}
                            lang={option.code}
                            aria-current={active ? "true" : undefined}
                            className={active ? "bg-gm-deep text-gm-ink" : undefined}
                            onClick={() => onLanguageChange(option.code)}>
                            <span className="flex-1">{option.nativeName}</span>
                            {active && <Check className="text-gm-lime h-4 w-4 shrink-0" aria-hidden="true" />}
                        </MenuItem>
                    );
                })}
            </Menu>
        </>
    );
}
