"use client";

import { cn } from "@mastery/ui/cn";

import { useI18n } from "~/contexts/LanguageContext";
import { LANGUAGES } from "~/lib/languages";

/** Two keys, DE and EN. The pressed one is the language in use. */
export function LanguageSwitch({ className }: { className?: string }) {
    const { language, setLanguage, t } = useI18n();
    return (
        <div
            role="group"
            aria-label={t("nav.language")}
            className={cn("border-gm-line bg-gm-night inline-flex rounded-[0.85rem] border-2 p-0.5", className)}>
            {LANGUAGES.map(option => {
                const active = option.code === language;
                return (
                    <button
                        key={option.code}
                        type="button"
                        lang={option.code}
                        aria-pressed={active}
                        // "English" and "Deutsch" for a screen reader, not the bare codes "en" and "de".
                        aria-label={option.nativeName}
                        title={option.nativeName}
                        onClick={() => setLanguage(option.code)}
                        className={cn(
                            "font-code h-9 min-w-10 rounded-[0.6rem] px-2 text-xs font-semibold uppercase transition-colors duration-150",
                            active ? "bg-gm-grape text-gm-ink" : "text-gm-ink-soft hover:text-gm-ink hover:bg-gm-deep",
                        )}>
                        {option.code}
                    </button>
                );
            })}
        </div>
    );
}
