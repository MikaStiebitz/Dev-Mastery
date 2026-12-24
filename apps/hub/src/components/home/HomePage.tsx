"use client";

import { useMemo } from "react";

import { useAccount } from "~/components/account/HubAccountProvider";
import { GAMES } from "~/lib/games";
import { combineProgress, lastPlayed, useSavedProgress } from "~/lib/progress";
import { useOverview } from "~/lib/useOverview";

import { Hero } from "./Hero";
import { InEveryGame } from "./InEveryGame";
import { PlayerBand } from "./PlayerBand";
import { ProSection } from "./ProSection";
import { Ticker } from "./Ticker";

/**
 * The front door, in four stops: choose a game (all of them on the first screen), go on where you
 * left off, what every game has, and Pro with the people who carry the place.
 */
export function HomePage() {
    const account = useAccount();
    const device = useSavedProgress();
    // Signed in on a new device, the account knows what this browser does not: count that too.
    const progress = useMemo(() => combineProgress(device, account.progress), [device, account.progress]);
    const overview = useOverview();
    const last = lastPlayed(progress);

    return (
        <>
            <Hero
                lastGame={last ? GAMES.find(game => game.id === last) : undefined}
                progress={progress}
                apps={overview.apps}
            />
            <Ticker />
            <PlayerBand overview={overview} />
            <InEveryGame />
            <ProSection />
        </>
    );
}
