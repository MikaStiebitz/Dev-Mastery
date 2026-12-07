"use client";

import type { ReactNode } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { GAMES } from "~/lib/games";
import { useSavedProgress } from "~/lib/progress";

import { Cabinet } from "./Cabinet";
import { GitDemo } from "./GitDemo";
import { Hero } from "./Hero";
import { HouseRules } from "./HouseRules";
import { NextSlots } from "./NextSlots";
import { ProgressBoard } from "./ProgressBoard";
import { SqlDemo } from "./SqlDemo";
import { Ticker } from "./Ticker";

/** Each game's attract-mode screen. A new app without one shows its command prompt instead. */
const SCREENS: Readonly<Record<string, ReactNode>> = { git: <GitDemo />, sql: <SqlDemo /> };

function PromptScreen({ prompt }: { prompt: string }) {
    return (
        <div aria-hidden="true" className="gm-inset font-code text-gm-ink-soft flex min-h-40 items-center p-5 text-sm">
            <span className="text-gm-lime me-2">$</span>
            {prompt}
        </div>
    );
}

export function HomePage() {
    const { t } = useI18n();
    const progress = useSavedProgress();

    return (
        <>
            <Hero progress={progress} />
            <Ticker />

            <section id="games" aria-labelledby="games-title" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
                <h2
                    id="games-title"
                    className="font-display text-gm-ink text-[clamp(1.8rem,4.6vw,3.6rem)] leading-[1.02] text-balance max-sm:[overflow-wrap:anywhere]">
                    {t("games.title")}
                </h2>
                <p className="text-gm-ink-soft mt-4 max-w-[38rem] text-lg leading-relaxed text-pretty">
                    {t("games.intro")}
                </p>

                <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-10">
                    {GAMES.map((game, index) => (
                        <Cabinet
                            key={game.id}
                            game={game}
                            index={index}
                            progress={progress[game.id] ?? null}
                            screen={SCREENS[game.id] ?? <PromptScreen prompt={game.prompt} />}
                        />
                    ))}
                </div>
            </section>

            <ProgressBoard local={progress} />
            <NextSlots />
            <HouseRules />
        </>
    );
}
