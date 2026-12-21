"use client";

import { AppIcon } from "@mastery/app/AppIcon";
import { FileText, Github, Heart, Scale, ShieldCheck } from "lucide-react";

import { useSponsor } from "~/components/support/SupportRoot";

import { useI18n } from "~/contexts/LanguageContext";
import { GAMES } from "~/lib/games";
import { REPOSITORY_URL } from "~/lib/site";

import { Mark } from "./Mark";

const linkClass =
    "group/link text-gm-ink-soft hover:text-gm-lime inline-flex min-h-10 items-center gap-2.5 text-sm transition-colors duration-150";

export function Footer() {
    const { t } = useI18n();
    const sponsor = useSponsor();
    return (
        <footer className="border-gm-line bg-gm-void border-t-2">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
                <div>
                    <div className="flex items-center gap-2.5">
                        <Mark />
                        <span className="font-display text-gm-ink text-lg">Dev Mastery</span>
                    </div>
                    <p className="text-gm-ink-soft mt-4 max-w-xs text-sm leading-relaxed">{t("footer.tagline")}</p>
                </div>

                <nav aria-label={t("footer.nav")}>
                    <ul className="grid grid-cols-1 gap-x-4 min-[360px]:max-md:grid-cols-2">
                        {GAMES.map(game => (
                            <li key={game.id}>
                                <a href={game.path} className={linkClass}>
                                    <AppIcon name={game.icon} className="text-gm-ink-dim h-4 w-4" />
                                    {game.name}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>

                <ul className="flex flex-col">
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
                                {t("support.nav.tip")}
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
                </ul>
            </div>
            <div className="border-gm-line mx-auto max-w-6xl border-t-2 px-4 py-5 sm:px-6">
                <p className="font-code text-gm-ink-dim text-xs" suppressHydrationWarning>
                    <span className="text-gm-cyan">$</span> devmastery --version {new Date().getFullYear()}
                </p>
                <p className="text-gm-ink-dim mt-2 text-xs">© Mikkon Studios</p>
            </div>
        </footer>
    );
}
