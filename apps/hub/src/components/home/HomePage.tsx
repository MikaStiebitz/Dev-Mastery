"use client";

import { useMemo, type ReactNode } from "react";

import { useAccount } from "~/components/account/HubAccountProvider";
import { useI18n } from "~/contexts/LanguageContext";
import { GAMES } from "~/lib/games";
import { combineProgress, useSavedProgress } from "~/lib/progress";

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

/**
 * What stands in front of an app's sample line. A shell prompt only where a shell is what you type
 * into; code, a formula and the router's own "R1(config-if)#" stand as they are.
 */
const PROMPT_MARKS: Readonly<Record<string, string>> = { terminal: "$", api: "$", python: ">>>", agentic: ">" };

function PromptScreen({ prompt, mark }: { prompt: string; mark?: string }) {
    return (
        <div
            aria-hidden="true"
            className="gm-inset font-code text-gm-ink-soft flex min-h-28 items-center p-5 text-sm sm:min-h-40">
            {mark ? <span className="text-gm-lime me-2 shrink-0">{mark}</span> : null}
            <span className="min-w-0 [overflow-wrap:anywhere]">{prompt}</span>
        </div>
    );
}

export function HomePage() {
    const { t } = useI18n();
    const account = useAccount();
    const device = useSavedProgress();
    // Signed in on a new device, the account knows what this browser does not: count that too.
    const progress = useMemo(() => combineProgress(device, account.progress), [device, account.progress]);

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
                            screen={
                                SCREENS[game.id] ?? <PromptScreen prompt={game.prompt} mark={PROMPT_MARKS[game.id]} />
                            }
                        />
                    ))}
                </div>
            </section>

            <ProgressBoard />
            <NextSlots />
            <HouseRules />
        </>
    );
}
