"use client";

import { Heart, X } from "lucide-react";
import { useLanguage } from "~/contexts/LanguageContext";
import { textDirection } from "~/lib/languages";
import { SupportLinks } from "./SupportLinks";
import { useSupportAsk } from "./useSupportAsk";

/**
 * The same ask, small, under a level the player just solved: the moment they have the most reason to
 * say yes, and it does not stop them moving on (no dialog, the "next level" button is right above).
 * It shares its schedule with the home-page dialog, so it appears at most as often as that does.
 */
export function SupportCard({ enabled }: { enabled: boolean }) {
    const { t, language } = useLanguage();
    const { open, close, followed } = useSupportAsk({ enabled, delayMs: 1500 });
    if (!open) return null;

    return (
        <aside
            dir={textDirection(language)}
            lang={language}
            aria-label={t("support.card.title")}
            className="gm-inset relative flex flex-col gap-2.5 p-3 sm:p-3.5">
            <button
                type="button"
                onClick={close}
                aria-label={t("support.card.dismiss")}
                className="text-gm-ink-dim hover:text-gm-coral focus-visible:outline-gm-cyan absolute end-1.5 top-1.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-3 focus-visible:outline-offset-2">
                <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-start gap-2.5 pe-8">
                <Heart className="text-gm-gold mt-0.5 h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
                <div className="min-w-0">
                    <h3 className="text-gm-ink text-sm font-semibold [text-wrap:balance]">{t("support.card.title")}</h3>
                    <p className="text-gm-ink-soft mt-0.5 text-[0.8125rem] leading-snug sm:text-sm">
                        {t("support.card.body")}
                    </p>
                </div>
            </div>
            <SupportLinks onFollow={() => followed()} />
        </aside>
    );
}
