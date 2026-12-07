"use client";

import { BUY_ME_A_COFFEE_URL, GITHUB_SPONSORS_URL } from "@mastery/supporter/links";
import { Coffee, Github } from "lucide-react";

import { useI18n } from "~/contexts/LanguageContext";

/** The two places to sponsor, as the arcade buttons Git Mastery's dialog uses. */
export function SupportLinks({ onFollow, className = "" }: { onFollow?: () => void; className?: string }) {
    const { t } = useI18n();
    return (
        <div className={`flex flex-col gap-3 sm:flex-row ${className}`}>
            <a
                href={GITHUB_SPONSORS_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onFollow}
                className="btn-arcade btn-arcade-gold btn-arcade-sm flex-1">
                <Github className="h-4 w-4" aria-hidden="true" />
                {t("support.github")}
            </a>
            <a
                href={BUY_ME_A_COFFEE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onFollow}
                className="btn-arcade btn-arcade-night btn-arcade-sm flex-1">
                <Coffee className="text-gm-gold h-4 w-4" aria-hidden="true" />
                {t("support.coffee")}
            </a>
        </div>
    );
}
