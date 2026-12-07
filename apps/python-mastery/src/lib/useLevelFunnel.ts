"use client";

import { useCallback, useEffect, useRef } from "react";

import { useI18n } from "~/contexts/LanguageContext";
import { FUNNEL_APP, getLevelFunnel } from "~/lib/levelTelemetry";
import { progressStore } from "~/lib/progress";

interface Options {
    /** The level's id, its course and its 1-based place in the course; undefined for an unknown level. */
    level: { id: string; course: string; number: number } | undefined;
    /** The hints are showing. */
    hintShown: boolean;
    /** The stars of the first clear in this visit, once there is one. */
    solvedStars: number | undefined;
}

/**
 * Reports this level page to the anonymous level funnel (see `lib/levelTelemetry.ts`). A level that
 * is already cleared when the page opens is a replay and is not tracked. When telemetry is off every
 * effect finds no tracker and does nothing.
 */
export function useLevelFunnel({ level, hintShown, solvedStars }: Options) {
    const { language } = useI18n();
    const id = level?.id;
    const course = level?.course;
    const number = level?.number;

    useEffect(() => {
        if (!course) return;
        getLevelFunnel()?.setContext({ app: FUNNEL_APP, lang: language, mode: "terminal", course });
    }, [language, course]);

    useEffect(() => {
        const funnel = getLevelFunnel();
        if (!funnel || !id || !course || number === undefined) return;
        funnel.beginVisit({
            stage: course,
            level: number,
            levelId: id,
            completedAtStart: Boolean(progressStore.read().levels[id]),
            // A level has no objectives to be stuck on: one task, tested as a whole.
            firstUnmetStep: () => -1,
        });
        return () => funnel.endVisit();
    }, [id, course, number]);

    useEffect(() => {
        if (solvedStars !== undefined) getLevelFunnel()?.complete(solvedStars);
    }, [solvedStars]);

    // Only the learner opening the hint counts, not one that was already open on arrival.
    const hintWasShown = useRef(hintShown);
    useEffect(() => {
        const opened = hintShown && !hintWasShown.current;
        hintWasShown.current = hintShown;
        if (opened) getLevelFunnel()?.noteHintsOpened();
    }, [hintShown]);

    /** The program was run or checked on this level; `failed` when it did not pass. */
    const noteAttempt = useCallback(
        (failed: boolean) => {
            if (!course || number === undefined) return;
            const funnel = getLevelFunnel();
            funnel?.noteCommand(course, number);
            if (failed) funnel?.noteMistake(course, number);
        },
        [course, number],
    );
    const noteReset = useCallback(() => getLevelFunnel()?.noteReset(), []);
    return { noteAttempt, noteReset };
}
