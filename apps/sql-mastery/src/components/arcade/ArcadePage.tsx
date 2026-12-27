"use client";

import { Button } from "@mastery/ui/button";
import {
    ArrowLeft,
    Bug,
    Check,
    Coins,
    Gamepad2,
    ListOrdered,
    Merge,
    Play,
    RotateCcw,
    Sigma,
    Trophy,
} from "lucide-react";
import { useEffect, useRef, useState, type ComponentType } from "react";

import { SqlShareTrigger } from "~/components/share/ShareButtons";
import { Sheet } from "~/components/sheet/Sheet";
import { useI18n } from "~/contexts/LanguageContext";
import { ARCADE_GAMES, arcadeCoins, maxArcadeCoins, type ArcadeGameId, type ArcadeRun } from "~/lib/arcade/games";
import { ROUNDS_PER_GAME } from "~/lib/arcade/scoring";
import { recordArcadeRun, useArcade } from "~/lib/arcade/store";
import { useHydrated } from "~/lib/progress";

import { PageLayout } from "../layout/PageLayout";
import { BugHuntGame } from "./BugHuntGame";
import { ClauseOrderGame } from "./ClauseOrderGame";
import { JoinDetectiveGame } from "./JoinDetectiveGame";
import { ResultGuessGame } from "./ResultGuessGame";

const GAMES: Record<
    ArcadeGameId,
    { Component: ComponentType<{ onComplete: (score: number) => void }>; icon: typeof Bug }
> = {
    "clause-order": { Component: ClauseOrderGame, icon: ListOrdered },
    "bug-hunt": { Component: BugHuntGame, icon: Bug },
    "result-guess": { Component: ResultGuessGame, icon: Sigma },
    "join-detective": { Component: JoinDetectiveGame, icon: Merge },
};

/** The end of a run: the score exactly as the game showed it, the best, and what it paid. */
function ArcadeResult({ run, onAgain, onBack }: { run: ArcadeRun; onAgain: () => void; onBack: () => void }) {
    const { t, language } = useI18n();
    const headingRef = useRef<HTMLHeadingElement>(null);
    const newBest = run.score > run.previousBest;
    useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);

    return (
        <Sheet
            tab={`${run.gameId}.sql`}
            title={t(`arcade.game.${run.gameId}.name` as const)}
            className="overflow-hidden">
            <div className="flex flex-col items-center gap-4 px-5 py-8 text-center" data-testid="arcade-result">
                <Trophy className="text-gm-gold h-8 w-8" aria-hidden="true" />
                <h2 ref={headingRef} tabIndex={-1} className="font-display text-gm-ink text-2xl focus:outline-none">
                    {t("arcade.result.title")}
                </h2>
                <div>
                    <p className="sheet-caption">{t("arcade.result.score")}</p>
                    <p className="font-display text-gm-gold mt-1 text-5xl leading-none tabular-nums">
                        {run.score.toLocaleString(language)}
                    </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                    {newBest ? (
                        <span className="border-gm-lime-edge bg-gm-lime text-gm-void inline-flex items-center gap-1 rounded-full border-2 px-3 py-1">
                            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                            {t("arcade.result.newBest")}
                        </span>
                    ) : (
                        <span className="border-gm-line text-gm-ink-soft rounded-full border-2 px-3 py-1">
                            {t("arcade.result.best", { score: run.previousBest })}
                        </span>
                    )}
                    {run.coinsEarned > 0 && (
                        <span className="border-gm-gold-edge bg-gm-gold text-gm-void inline-flex items-center gap-1 rounded-full border-2 px-3 py-1">
                            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                            {t("arcade.result.coins", { coins: run.coinsEarned })}
                        </span>
                    )}
                </div>
                <SqlShareTrigger
                    variant="default"
                    size="lg"
                    className="mt-2 w-full max-w-sm"
                    label={t("share.button.arcade")}
                    build={() => ({
                        kind: "arcade",
                        gameId: run.gameId,
                        gameName: t(`arcade.game.${run.gameId}.name` as const),
                        score: run.score,
                        previousBest: run.previousBest,
                    })}
                />
                <div className="grid w-full max-w-sm grid-cols-1 gap-2 sm:grid-cols-2">
                    <Button variant="outline" onClick={onAgain}>
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t("arcade.result.again")}
                    </Button>
                    <Button variant="ghost" onClick={onBack}>
                        {t("arcade.back")}
                    </Button>
                </div>
            </div>
        </Sheet>
    );
}

/** /arcade/: the game list, and the open game in its place. */
export function ArcadePage() {
    const { t, language } = useI18n();
    const hydrated = useHydrated();
    const arcade = useArcade();
    const [active, setActive] = useState<ArcadeGameId | null>(null);
    const [run, setRun] = useState<ArcadeRun | null>(null);
    // Each start of a game gets a new key, so "Play again" mounts it fresh on its start screen.
    const [session, setSession] = useState(0);
    const topRef = useRef<HTMLDivElement>(null);

    const open = (id: ArcadeGameId | null) => {
        setRun(null);
        setActive(id);
        setSession(value => value + 1);
        topRef.current?.scrollIntoView?.({ block: "start" });
    };

    const shown = (value: number) => (hydrated ? value : 0).toLocaleString(language);

    if (active) {
        const { Component } = GAMES[active];
        return (
            <PageLayout>
                <section className="container mx-auto px-4 pt-6 pb-24 sm:pt-10" ref={topRef}>
                    <div className="mx-auto max-w-3xl">
                        <Button variant="ghost" onClick={() => open(null)} className="mb-4">
                            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                            {t("arcade.back")}
                        </Button>
                        {run ? (
                            <ArcadeResult run={run} onAgain={() => open(active)} onBack={() => open(null)} />
                        ) : (
                            <Component key={session} onComplete={score => setRun(recordArcadeRun(active, score))} />
                        )}
                    </div>
                </section>
            </PageLayout>
        );
    }

    return (
        <PageLayout>
            <section className="container mx-auto px-4 pt-10 pb-24 sm:pt-14" ref={topRef}>
                <div className="mx-auto max-w-4xl space-y-8">
                    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h1 className="font-display text-gm-ink flex items-center gap-3 text-[clamp(2rem,5vw,3.25rem)] leading-none tracking-[0.01em] [overflow-wrap:anywhere] sm:[overflow-wrap:normal]">
                                <Gamepad2 className="text-gm-cyan h-9 w-9 shrink-0" aria-hidden="true" />
                                {t("arcade.title")}
                            </h1>
                            <p className="text-gm-ink-soft mt-4 max-w-[42rem] text-lg leading-relaxed text-pretty">
                                {t("arcade.lead")}
                            </p>
                        </div>
                        <p
                            className="border-gm-gold-edge bg-gm-night text-gm-gold inline-flex shrink-0 items-center gap-2 self-start rounded-full border-2 px-4 py-2 text-sm font-bold tabular-nums sm:self-auto"
                            data-testid="arcade-earned">
                            <Coins className="h-4 w-4" aria-hidden="true" />
                            {t("arcade.earned", {
                                earned: shown(arcadeCoins(arcade)),
                                max: maxArcadeCoins().toLocaleString(language),
                            })}
                        </p>
                    </header>

                    <ul className="grid gap-5 sm:grid-cols-2">
                        {ARCADE_GAMES.map((game, index) => {
                            const record = hydrated ? arcade.games[game.id] : undefined;
                            const Icon = GAMES[game.id].icon;
                            return (
                                <li key={game.id} className="flex">
                                    <Sheet
                                        tab={`0${index + 1}`}
                                        title={t(`arcade.game.${game.id}.name` as const)}
                                        meta={[t(`arcade.difficulty.${game.difficulty}` as const)]}
                                        className="flex w-full flex-col overflow-hidden shadow-[0_6px_0_var(--color-gm-line)]"
                                        bodyClassName="flex flex-1 flex-col gap-4 p-5">
                                        <div className="flex items-start gap-3">
                                            <span className="bg-gm-void border-gm-line text-gm-cyan flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border-2">
                                                <Icon className="h-5 w-5" aria-hidden="true" />
                                            </span>
                                            <p className="text-gm-ink-soft text-sm leading-relaxed">
                                                {t(`arcade.game.${game.id}.description` as const)}
                                            </p>
                                        </div>
                                        <div className="text-gm-ink-dim mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                                            <span className="[font-family:var(--font-code)]">
                                                {t("arcade.rules", { rounds: ROUNDS_PER_GAME, seconds: game.seconds })}
                                            </span>
                                            <span className="[font-family:var(--font-code)]">
                                                {record && record.plays > 0
                                                    ? t("arcade.best", { score: record.best.toLocaleString(language) })
                                                    : t("arcade.noBest")}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-3">
                                            {record?.paid ? (
                                                <span className="text-gm-lime inline-flex items-center gap-1.5 text-sm font-bold">
                                                    <Check className="h-4 w-4" aria-hidden="true" />
                                                    {t("arcade.paid")}
                                                </span>
                                            ) : (
                                                <span className="text-gm-gold inline-flex items-center gap-1.5 text-sm font-bold">
                                                    <Coins className="h-4 w-4" aria-hidden="true" />
                                                    {t("arcade.reward", { coins: game.coins })}
                                                </span>
                                            )}
                                            <Button onClick={() => open(game.id)} data-testid={`play-${game.id}`}>
                                                <Play className="h-4 w-4" aria-hidden="true" />
                                                {t("arcade.play")}
                                            </Button>
                                        </div>
                                    </Sheet>
                                </li>
                            );
                        })}
                    </ul>

                    <p className="text-gm-ink-dim text-xs">{t("arcade.deviceNote")}</p>
                </div>
            </section>
        </PageLayout>
    );
}
