"use client";

import { useProAccess } from "@mastery/account/Pro";
import { ArrowDown, Check, Gem, Play } from "lucide-react";

import { AppName, Fill } from "~/components/Fill";
import { useI18n } from "~/contexts/LanguageContext";
import { shortName, type Game } from "~/lib/games";
import type { AppOverview } from "~/lib/overview";
import type { SavedProgress } from "~/lib/progress";

import { GameWall, WALL_ORDER } from "./GameWall";
import { Marquee } from "./Marquee";
import { Stage } from "./Stage";
import { useSelectScreen } from "./useSelectScreen";

const FACTS = ["hero.fact.free", "hero.fact.offline", "hero.fact.ads"] as const;

/**
 * The first screen is the whole arcade: what this is on the left, the big cabinet beside it and
 * every game on the wall below, so choosing takes no scrolling on a laptop.
 */
export function Hero({
    lastGame,
    progress,
    apps,
}: {
    lastGame: Game | undefined;
    progress: SavedProgress;
    apps: readonly AppOverview[];
}) {
    const { t } = useI18n();
    const { pro } = useProAccess();
    const screen = useSelectScreen(WALL_ORDER, lastGame?.id);

    return (
        <div className="hall-carpet">
            <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-7 px-4 pt-7 pb-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,34.5rem)] lg:gap-y-5">
                <div className="flex min-w-0 flex-col justify-center">
                    <Marquee />
                    <p className="text-gm-ink-soft mt-7 max-w-[32rem] text-lg leading-relaxed text-pretty">
                        {t("hero.lede")}
                    </p>
                    <div className="mt-6 flex items-center gap-3 max-[359px]:flex-wrap">
                        {lastGame ? (
                            <a href={lastGame.path} className="btn-arcade btn-arcade-lime">
                                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                                <span>
                                    <Fill
                                        id="hero.continue"
                                        values={{ game: <AppName>{shortName(lastGame)}</AppName> }}
                                    />
                                </span>
                            </a>
                        ) : (
                            <a href="#games" className="btn-arcade btn-arcade-lime">
                                <ArrowDown className="h-5 w-5" aria-hidden="true" />
                                {t("hero.pick")}
                            </a>
                        )}
                        <a href="#pro" className="btn-arcade btn-arcade-sm btn-arcade-night min-h-[3.25rem] shrink-0">
                            <Gem className="text-gm-gold h-4 w-4" aria-hidden="true" />
                            {pro ? (
                                t("hero.board")
                            ) : (
                                <span lang="en">
                                    <span className="max-sm:sr-only lg:max-xl:sr-only">Dev Mastery </span>Pro
                                </span>
                            )}
                        </a>
                    </div>
                    <ul className="text-gm-ink-soft mt-6 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-semibold">
                        {FACTS.map(key => (
                            <li key={key} className="inline-flex items-center gap-1.5">
                                <Check className="text-gm-lime h-4 w-4" strokeWidth={3} aria-hidden="true" />
                                {t(key)}
                            </li>
                        ))}
                    </ul>
                </div>

                <Stage screen={screen} progress={progress} />

                <div className="min-w-0 lg:col-span-2">
                    <GameWall screen={screen} apps={apps} />
                </div>
            </div>
        </div>
    );
}
