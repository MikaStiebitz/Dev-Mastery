"use client";

import { Button } from "@mastery/ui/button";
import { ArrowRight, Check, Clock, Play, Trophy, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { Sheet } from "~/components/sheet/Sheet";
import { useI18n } from "~/contexts/LanguageContext";
import type { ArcadeGame } from "~/lib/arcade/games";
import { ROUNDS_PER_GAME, roundPoints } from "~/lib/arcade/scoring";

/** How a round ended. */
export interface RoundOutcome {
    correct: boolean;
    points: number;
    timedOut: boolean;
}

/** What a round's own component gets: its puzzle, whether it is over, and how to end it. */
export interface RoundProps<R> {
    round: R;
    /** The round is over: show the answer and take no more input. */
    revealed: boolean;
    outcome: RoundOutcome | null;
    /** Ends the round. `mistakes` are the wrong tries before a right answer. */
    resolve: (correct: boolean, mistakes?: number) => void;
}

interface RoundGameProps<R> {
    game: ArcadeGame;
    /** Draws a fresh set of rounds for one run. */
    makeRounds: () => R[];
    Round: (props: RoundProps<R>) => ReactNode;
    /** The explanation shown once a round is over. */
    explain: (round: R) => ReactNode;
    /** Called once, with exactly the score on screen, when the player asks for the result. */
    onComplete: (score: number) => void;
}

/**
 * The frame every arcade game runs in: a start screen, then rounds with a clock, then the result.
 *
 * Scores live in refs as well as state: the clock ends a round from a timer, and a closure from an
 * earlier render would bank an old score (Git Mastery's games lost the last answer's points that
 * way). `onComplete` reports `scoreRef`, which is what the header shows.
 */
export function RoundGame<R>({ game, makeRounds, Round, explain, onComplete }: RoundGameProps<R>) {
    const { t } = useI18n();
    const [rounds, setRounds] = useState<R[] | null>(null);
    const [index, setIndex] = useState(0);
    const [timeLeft, setTimeLeft] = useState(game.seconds);
    const [score, setScore] = useState(0);
    const [outcome, setOutcome] = useState<RoundOutcome | null>(null);

    const timeRef = useRef(game.seconds);
    const scoreRef = useRef(0);
    const outcomeRef = useRef<RoundOutcome | null>(null);
    const completedRef = useRef(false);
    const nextRef = useRef<HTMLButtonElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);

    const playing = rounds !== null && outcome === null;

    const settle = useCallback((correct: boolean, mistakes: number, timedOut: boolean) => {
        if (outcomeRef.current) return;
        const points = roundPoints(correct, timeRef.current, mistakes);
        scoreRef.current += points;
        const next = { correct, points, timedOut };
        outcomeRef.current = next;
        setScore(scoreRef.current);
        setOutcome(next);
    }, []);

    const resolve = useCallback((correct: boolean, mistakes = 0) => settle(correct, mistakes, false), [settle]);

    // The clock: one tick a second while a round is open. At zero the round ends unanswered.
    useEffect(() => {
        if (!playing) return;
        const timer = window.setInterval(() => {
            timeRef.current = Math.max(0, timeRef.current - 1);
            setTimeLeft(timeRef.current);
            if (timeRef.current === 0) settle(false, 0, true);
        }, 1000);
        return () => window.clearInterval(timer);
    }, [playing, index, settle]);

    // Once a round is over, the way on is the next thing a keyboard needs.
    useEffect(() => {
        if (outcome) nextRef.current?.focus({ preventScroll: true });
    }, [outcome]);

    const openRound = (nextIndex: number) => {
        timeRef.current = game.seconds;
        outcomeRef.current = null;
        setTimeLeft(game.seconds);
        setOutcome(null);
        setIndex(nextIndex);
    };

    const start = () => {
        scoreRef.current = 0;
        completedRef.current = false;
        setScore(0);
        setRounds(makeRounds());
        openRound(0);
        // The start screen's heading is gone; the round's heading takes over.
        requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
    };

    const next = () => {
        if (!rounds) return;
        if (index + 1 < rounds.length) {
            openRound(index + 1);
            headingRef.current?.focus({ preventScroll: true });
            return;
        }
        if (completedRef.current) return;
        completedRef.current = true;
        onComplete(scoreRef.current);
    };

    const name = t(`arcade.game.${game.id}.name` as const);

    if (!rounds) {
        return (
            <Sheet tab={`${game.id}.sql`} title={name} className="overflow-hidden">
                <div className="space-y-4 p-5 sm:p-6">
                    <h2 className="font-display text-gm-ink text-2xl">{name}</h2>
                    <p className="text-gm-ink-soft max-w-prose leading-relaxed">
                        {t(`arcade.game.${game.id}.intro` as const)}
                    </p>
                    <p className="text-gm-ink-dim max-w-prose text-sm leading-relaxed">{t("arcade.scoring")}</p>
                    <p className="text-gm-ink-dim [font-family:var(--font-code)] text-xs">
                        {t("arcade.rules", { rounds: ROUNDS_PER_GAME, seconds: game.seconds })}
                    </p>
                    <Button size="lg" onClick={start} data-testid="arcade-start">
                        <Play className="h-4 w-4" aria-hidden="true" />
                        {t("arcade.start")}
                    </Button>
                </div>
            </Sheet>
        );
    }

    const round = rounds[index]!;
    const last = index + 1 >= rounds.length;
    const urgent = playing && timeLeft <= 5;

    return (
        <Sheet
            tab={t("arcade.round", { round: index + 1, total: rounds.length })}
            className="overflow-hidden"
            meta={[
                <span
                    key="time"
                    className={`inline-flex items-center gap-1 tabular-nums ${urgent ? "text-gm-coral" : ""}`}
                    aria-label={`${t("arcade.timeLabel")}: ${t("arcade.time", { seconds: timeLeft })}`}>
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("arcade.time", { seconds: timeLeft })}
                </span>,
                <span
                    key="score"
                    className="text-gm-gold inline-flex items-center gap-1 tabular-nums"
                    data-testid="arcade-score">
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("arcade.points", { points: score })}
                </span>,
            ]}>
            {/* The clock as a bar, so the time is felt without reading the number. */}
            <div className="bg-gm-void h-1" aria-hidden="true">
                <div
                    className={`h-full transition-[width] duration-1000 ease-linear motion-reduce:transition-none ${
                        urgent ? "bg-gm-coral" : "bg-gm-cyan"
                    }`}
                    style={{ width: `${(timeLeft / game.seconds) * 100}%` }}
                />
            </div>
            <div className="space-y-5 p-4 sm:p-6">
                <h2 ref={headingRef} tabIndex={-1} className="sr-only">
                    {name}: {t("arcade.round", { round: index + 1, total: rounds.length })}
                </h2>
                <Round key={index} round={round} revealed={outcome !== null} outcome={outcome} resolve={resolve} />

                {outcome && (
                    <div
                        className={`rounded-[10px] border-2 p-4 ${
                            outcome.correct ? "border-gm-lime-edge bg-gm-void" : "border-gm-coral-edge bg-gm-void"
                        }`}
                        data-testid="arcade-outcome">
                        <p
                            role="status"
                            className={`flex items-center gap-2 font-bold ${outcome.correct ? "text-gm-lime" : "text-gm-coral"}`}>
                            {outcome.correct ? (
                                <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                            ) : (
                                <X className="h-5 w-5 shrink-0" aria-hidden="true" />
                            )}
                            {outcome.correct
                                ? t("arcade.correct", { points: outcome.points })
                                : outcome.timedOut
                                  ? t("arcade.timeout")
                                  : t("arcade.wrong")}
                        </p>
                        <div className="text-gm-ink-soft mt-2 text-sm leading-relaxed">{explain(round)}</div>
                        <Button ref={nextRef} className="mt-4" onClick={next} data-testid="arcade-next">
                            {last ? t("arcade.finish") : t("arcade.next")}
                            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </Button>
                    </div>
                )}
            </div>
        </Sheet>
    );
}
