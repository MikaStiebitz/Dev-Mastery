"use client";

import { ArrowLeft, Database, GitBranch } from "lucide-react";
import Link from "next/link";

import { useI18n } from "~/contexts/LanguageContext";
import { GAMES } from "~/lib/games";

/** Served as out/404.html for every path the hub (or a game's route) does not know. */
export default function NotFound() {
    const { t } = useI18n();
    return (
        <section className="hall-dots">
            <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center sm:px-6">
                <p className="font-code text-gm-coral text-sm">404</p>
                <h1 className="font-display text-gm-ink mt-3 text-[clamp(2.4rem,9vw,5rem)] leading-none">
                    {t("notFound.title")}
                </h1>
                <p className="text-gm-ink-soft mt-6 max-w-[30rem] text-lg leading-relaxed">{t("notFound.body")}</p>
                <div className="mt-9 flex flex-wrap justify-center gap-4">
                    <Link href="/" className="btn-arcade btn-arcade-lime">
                        <ArrowLeft className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
                        {t("notFound.home")}
                    </Link>
                    {GAMES.map(game => {
                        const Icon = game.id === "git" ? GitBranch : Database;
                        return (
                            <a
                                key={game.id}
                                href={game.path}
                                className={`palette-${game.id} btn-arcade btn-arcade-sm btn-arcade-night`}>
                                <Icon className="text-gm-lime h-4 w-4" aria-hidden="true" />
                                {game.name}
                            </a>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
