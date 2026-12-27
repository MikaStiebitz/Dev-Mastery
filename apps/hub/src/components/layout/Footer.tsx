"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { legalLabels } from "@mastery/app/LegalLinks";
import { FileText, Gem, Github, Heart, Scale, ShieldCheck, Undo2 } from "lucide-react";

import { useSponsor } from "~/components/support/SupportRoot";

import { useI18n } from "~/contexts/LanguageContext";
import { GAMES } from "~/lib/games";
import { REPOSITORY_URL } from "~/lib/site";

import { Mark } from "./Mark";

const linkClass =
    "group/link text-gm-ink-soft hover:text-gm-lime inline-flex min-h-10 items-center gap-2.5 text-sm transition-colors duration-150";

export function Footer() {
    const { t, language } = useI18n();
    const sponsor = useSponsor();
    return (
        <footer className="border-gm-line bg-gm-void border-t-2">
            <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-6 px-4 pt-10 pb-6 sm:px-6 lg:grid-cols-[1fr_2.4fr]">
                <div>
                    <div className="flex items-center gap-2.5">
                        <Mark />
                        <span className="font-display text-gm-ink text-lg">Dev Mastery</span>
                    </div>
                    <p className="text-gm-ink-soft mt-3 max-w-xs text-sm leading-relaxed">{t("footer.tagline")}</p>
                </div>

                <nav aria-label={t("footer.nav")}>
                    <ul className="grid grid-cols-1 gap-x-4 min-[360px]:grid-cols-2 sm:grid-cols-4">
                        {GAMES.map(game => (
                            <li key={game.id}>
                                <a href={game.path} className={linkClass}>
                                    <AppIcon name={game.icon} className="text-gm-ink-dim h-4 w-4" />
                                    {game.name}
                                </a>
                            </li>
                        ))}
                        <li>
                            <a href="/pro/" className={linkClass}>
                                <Gem className="text-gm-gold h-4 w-4" aria-hidden="true" />
                                {t("nav.pro.tip")}
                            </a>
                        </li>
                    </ul>
                </nav>
            </div>
            <div className="border-gm-line mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 border-t-2 px-4 py-4 sm:px-6">
                <p className="text-gm-ink-dim me-auto py-2 text-xs max-lg:w-full" suppressHydrationWarning>
                    © {new Date().getFullYear()} Mikkon Studios
                </p>
                <ul className="contents">
                    <li>
                        <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                            <Github className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                            {t("footer.source")}
                        </a>
                    </li>
                    {sponsor && (
                        <li>
                            <button
                                type="button"
                                onClick={sponsor.openSponsor}
                                className={`${linkClass} cursor-pointer`}>
                                <Heart className="text-gm-gold h-4 w-4" aria-hidden="true" />
                                {t("support.nav")}
                            </button>
                        </li>
                    )}
                    <li>
                        <a href="/impressum/" className={linkClass}>
                            <Scale className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                            {t("footer.imprint")}
                        </a>
                    </li>
                    <li>
                        <a href="/datenschutz/" className={linkClass}>
                            <ShieldCheck className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                            {t("footer.privacy")}
                        </a>
                    </li>
                    <li>
                        <a href="/pro/bedingungen/" className={linkClass}>
                            <FileText className="text-gm-ink-dim h-4 w-4" aria-hidden="true" />
                            {t("footer.proTerms")}
                        </a>
                    </li>
                    <li>
                        <a href="/widerruf/" className={`${linkClass} underline underline-offset-4`}>
                            <Undo2 className="text-gm-gold h-4 w-4" aria-hidden="true" />
                            {legalLabels(language).withdraw}
                        </a>
                    </li>
                </ul>
            </div>
        </footer>
    );
}
