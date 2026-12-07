"use client";

import { Heart, X } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { useSupportAsk } from "~/lib/support/useSupportAsk";

import { SupportLinks } from "./SupportLinks";

/**
 * The same ask, small, under a level the learner just solved: the moment they have the most reason
 * to say yes, and it does not stop them moving on. It shares its schedule with the home-page dialog,
 * so it appears at most as often as that does.
 */
export function SupportCard() {
    const { t } = useI18n();
    const { open, close, followed } = useSupportAsk({ enabled: true, delayMs: 1500 });
    if (!open) return null;

    return (
        <aside
            aria-label={t("support.card.title")}
            className="gm-inset relative mt-3 flex flex-col gap-3 p-4 font-sans">
            <button
                type="button"
                onClick={close}
                aria-label={t("support.dialog.close")}
                className="text-gm-ink-dim hover:text-gm-coral focus-visible:outline-gm-cyan absolute end-2 top-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-3 focus-visible:outline-offset-2">
                <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex items-start gap-3 pe-8">
                <Heart className="text-gm-gold mt-0.5 h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
                <div>
                    <h3 className="text-gm-ink text-sm font-semibold">{t("support.card.title")}</h3>
                    <p className="text-gm-ink-soft mt-1 text-sm leading-snug">{t("support.card.body")}</p>
                </div>
            </div>
            <SupportLinks onFollow={() => followed()} />
        </aside>
    );
}
