"use client";

import { Menu, MenuItem } from "@mastery/ui/menu";
import { Check, Languages } from "lucide-react";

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

/** The language in use, and a list of all of them under their own names: a key for each would not fit in a bar. */
export function LanguageMenu({ languages, language, label, onLanguageChange }: LanguageMenuProps) {
    const current = languages.find(option => option.code === language)?.nativeName ?? language;
    return (
        <Menu
            label={`${label}: ${current}`}
            title={label}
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
    );
}
