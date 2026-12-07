"use client";

import { ArrowDown, Github, Play } from "lucide-react";
import type { CSSProperties } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { GAMES } from "~/lib/games";
import { lastPlayed, type SavedProgress } from "~/lib/progress";
import { REPOSITORY_URL } from "~/lib/site";

// A little tilt per key as it drops, so the word lands like a handful of real keycaps.
const TILTS = [-7, 5, -4, 6, -5, 3, -6, 4, -3, 7];

function Caps({ word, offset, variant }: { word: string; offset: number; variant: "magenta" | "night" }) {
    return (
        <span className="flex justify-center gap-[clamp(0.2rem,1vw,0.6rem)]">
            {[...word].map((letter, index) => {
                const i = offset + index;
                return (
                    <span
                        key={i}
                        className="keycap-enter"
                        style={{ "--i": i, "--cap-tilt": `${TILTS[i % TILTS.length]}deg` } as CSSProperties}>
                        <span
                            className={variant === "magenta" ? "keycap keycap-magenta" : "keycap keycap-chase"}
                            style={{ "--j": index } as CSSProperties}>
                            {letter}
                        </span>
                    </span>
                );
            })}
        </span>
    );
}

export function Hero({ progress }: { progress: SavedProgress }) {
    const { t } = useI18n();
    const last = lastPlayed(progress);
    const lastGame = last ? GAMES.find(game => game.id === last) : undefined;

    return (
        <section className="hall-dots relative overflow-hidden">
            <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-16 pb-20 text-center sm:px-6 sm:pt-24 sm:pb-28">
                <h1 aria-label="Dev Mastery" className="flex flex-col items-center gap-[clamp(0.45rem,1.6vw,1rem)]">
                    <Caps word="DEV" offset={0} variant="magenta" />
                    <Caps word="MASTERY" offset={3} variant="night" />
                </h1>

                <p className="text-gm-ink-soft mt-10 max-w-[34rem] text-lg leading-relaxed text-pretty sm:text-xl">
                    {t("hero.lede")}
                </p>

                <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
                    {lastGame ? (
                        <>
                            <a href={lastGame.path} className="btn-arcade btn-arcade-lime">
                                <Play className="h-5 w-5" aria-hidden="true" />
                                {t("hero.continue", { game: lastGame.name })}
                            </a>
                            <a href="#games" className="btn-arcade btn-arcade-sm btn-arcade-night">
                                <ArrowDown className="text-gm-cyan h-4 w-4" aria-hidden="true" />
                                {t("hero.allGames")}
                            </a>
                        </>
                    ) : (
                        <>
                            <a href="#games" className="btn-arcade btn-arcade-lime">
                                <ArrowDown className="h-5 w-5" aria-hidden="true" />
                                {t("hero.pick")}
                            </a>
                            <a
                                href={REPOSITORY_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-arcade btn-arcade-sm btn-arcade-night">
                                <Github className="text-gm-cyan h-4 w-4" aria-hidden="true" />
                                {t("nav.source")}
                            </a>
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}
