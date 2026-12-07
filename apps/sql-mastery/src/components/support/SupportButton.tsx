"use client";

import { NavTip } from "@mastery/app/NavTip";
import { Heart } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";
import { useHydrated } from "~/lib/progress";
import { useSupporter } from "~/lib/support/store";

import { useSponsor } from "./SupportRoot";

/** The heart in the navbar: opens the sponsor dialog, and is filled in gold for a supporter. */
export function SupportButton() {
    const { t } = useI18n();
    const sponsor = useSponsor();
    const supporter = useSupporter();
    const hydrated = useHydrated();
    if (!sponsor) return null;
    const filled = hydrated && supporter !== null;
    const label = filled ? t("support.nav.supporter") : t("support.nav");

    return (
        <NavTip label={label} align="end" className="max-sm:hidden">
            <button
                type="button"
                onClick={sponsor.openSponsor}
                aria-label={label}
                className="border-gm-line bg-gm-night hover:border-gm-gold-edge focus-visible:outline-gm-cyan relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition-colors duration-150 after:absolute after:-inset-1 after:content-[''] focus-visible:outline-3 focus-visible:outline-offset-2">
                <Heart className={`text-gm-gold h-4 w-4 ${filled ? "fill-current" : ""}`} aria-hidden="true" />
            </button>
        </NavTip>
    );
}

/** The same way in as a text link for the footer, where a phone (no heart in the bar) finds it. */
export function SupportFooterLink({ className }: { className: string }) {
    const { t } = useI18n();
    const sponsor = useSponsor();
    if (!sponsor) return null;
    return (
        <button type="button" onClick={sponsor.openSponsor} className={`${className} cursor-pointer`}>
            <Heart className="text-gm-gold h-4 w-4" aria-hidden="true" />
            {t("support.footer")}
        </button>
    );
}
