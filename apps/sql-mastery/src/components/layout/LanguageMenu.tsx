"use client";

import { Menu, MenuItem } from "@mastery/ui/menu";
import { Check, Languages } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { LANGUAGES } from "~/lib/languages";

/** The language in use, and a list of all of them under their own names: seven keys would not fit in the bar. */
export function LanguageMenu() {
    const { t, language, setLanguage } = useI18n();
    const current = LANGUAGES.find(option => option.code === language)?.nativeName ?? language;
    return (
        <Menu
            label={`${t("nav.language")}: ${current}`}
            panelClassName="w-52"
            triggerClassName="gm-inset text-gm-ink-soft hover:text-gm-ink focus-visible:outline-gm-cyan aria-expanded:text-gm-ink inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-bold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2"
            trigger={
                <>
                    <Languages className="text-gm-cyan h-4 w-4 shrink-0" aria-hidden="true" />
                    {/* The code is not a word of the page's language: Turkish would make "hi" "Hİ". */}
                    <span lang="en" className="uppercase">
                        {language.split("-")[0]}
                    </span>
                </>
            }>
            {LANGUAGES.map(option => {
                const active = option.code === language;
                return (
                    <MenuItem
                        key={option.code}
                        lang={option.code}
                        aria-current={active ? "true" : undefined}
                        className={active ? "bg-gm-deep text-gm-ink" : undefined}
                        onClick={() => setLanguage(option.code)}>
                        <span className="flex-1">{option.nativeName}</span>
                        {active && <Check className="text-gm-lime h-4 w-4 shrink-0" aria-hidden="true" />}
                    </MenuItem>
                );
            })}
        </Menu>
    );
}
