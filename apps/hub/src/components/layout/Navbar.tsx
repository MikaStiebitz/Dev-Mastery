"use client";

import { Database, GitBranch, Github } from "lucide-react";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import { GAMES } from "~/lib/games";
import { REPOSITORY_URL } from "~/lib/site";

import { LanguageSwitch } from "./LanguageSwitch";
import { Mark } from "./Mark";

const ICONS = { git: GitBranch, sql: Database } as const;

export function Navbar() {
    const { t } = useI18n();
    return (
        <header className="border-gm-line bg-gm-void sticky top-0 z-(--z-sticky) border-b-2">
            <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
                <Link
                    href="/"
                    aria-label={t("nav.home")}
                    className="group focus-visible:outline-gm-cyan inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-3 focus-visible:outline-offset-4">
                    <Mark />
                    <span className="font-display text-gm-ink hidden text-lg min-[380px]:inline">Dev Mastery</span>
                </Link>

                <nav aria-label={t("nav.label")} className="ms-auto flex items-center gap-1.5 sm:gap-2">
                    {GAMES.map(game => {
                        const Icon = ICONS[game.id];
                        return (
                            // A plain link: the game is another deploy on this domain, not a page of the hub.
                            <a
                                key={game.id}
                                href={game.path}
                                className="text-gm-ink-soft hover:bg-gm-night hover:text-gm-ink inline-flex h-10 items-center gap-2 rounded-[0.85rem] px-2.5 text-sm font-semibold transition-colors duration-150">
                                <Icon
                                    className={`${game.id === "git" ? "palette-git" : "palette-sql"} text-gm-lime h-4 w-4`}
                                    aria-hidden="true"
                                />
                                <span className="hidden sm:inline">{game.name}</span>
                                <span className="sm:hidden">{game.id.toUpperCase()}</span>
                            </a>
                        );
                    })}
                    <a
                        href={REPOSITORY_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={t("nav.source")}
                        className="border-gm-line bg-gm-night hover:border-gm-grape-hi hover:bg-gm-deep hidden h-9 w-9 items-center justify-center rounded-full border-2 transition-colors duration-150 sm:inline-flex">
                        <Github className="text-gm-ink h-4 w-4" aria-hidden="true" />
                        <span className="sr-only">{t("nav.source")}</span>
                    </a>
                    <LanguageSwitch />
                </nav>
            </div>
        </header>
    );
}
