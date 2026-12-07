"use client";

import { useCallback, useEffect, useRef } from "react";

import type { LevelEntry } from "~/content";
import { useI18n } from "~/contexts/LanguageContext";
import { useWriteMode } from "~/lib/builderMode";
import { FUNNEL_APP, getLevelFunnel } from "~/lib/levelTelemetry";
import { readProgress, type Stars } from "~/lib/progress";

interface Options {
    entry: LevelEntry;
    /** The hints are showing. */
    hintsOpen: boolean;
    /** The stars of the first clear in this visit, once there is one. */
    solvedStars: Stars | undefined;
    /** The first objective not yet done, numbered from 0, or -1 when all are. */
    step: number;
}

/**
 * Reports this level page to the anonymous level funnel (see `lib/levelTelemetry.ts`).
 *
 * A level that is already cleared when the page opens is a replay and is not tracked, so revisiting
 * the first levels never counts as giving up on them. When telemetry is off (no Worker in the
 * build, a development build, Do Not Track) every effect finds no tracker and does nothing.
 *
 * Returns what the page calls itself: after each script, and just before a reset.
 */
export function useLevelFunnel({ entry, hintsOpen, solvedStars, step }: Options) {
    const { language } = useI18n();
    // The builder is what Git calls the visual mode.
    const [mode] = useWriteMode();
    const { course, level, number } = entry;

    // Read at the moment of an event, not a reason to start a new visit.
    const stepRef = useRef(step);
    useEffect(() => {
        stepRef.current = step;
    });

    // Declared before the visit, so the start event already carries the right language and mode.
    useEffect(() => {
        getLevelFunnel()?.setContext({
            app: FUNNEL_APP,
            lang: language,
            mode: mode === "builder" ? "visual" : "terminal",
            course: course.id,
        });
    }, [language, mode, course.id]);

    useEffect(() => {
        const funnel = getLevelFunnel();
        if (!funnel) return;
        funnel.beginVisit({
            stage: course.id,
            level: number,
            levelId: level.id,
            completedAtStart: Boolean(readProgress().levels[level.id]),
            firstUnmetStep: () => stepRef.current,
        });
        // Another level, another page, or the tab's last render: the visit is over.
        return () => funnel.endVisit();
    }, [course.id, number, level.id]);

    useEffect(() => {
        if (solvedStars !== undefined) getLevelFunnel()?.complete(solvedStars);
    }, [solvedStars]);

    // Only the learner opening the panel counts, not one that was already open on arrival.
    const hintsWereOpen = useRef(hintsOpen);
    useEffect(() => {
        const opened = hintsOpen && !hintsWereOpen.current;
        hintsWereOpen.current = hintsOpen;
        if (opened) getLevelFunnel()?.noteHintsOpened();
    }, [hintsOpen]);

    /** A script was run on this level; `failed` when it ended in an error. */
    const noteScript = useCallback(
        (failed: boolean) => {
            const funnel = getLevelFunnel();
            funnel?.noteCommand(course.id, number);
            if (failed) funnel?.noteMistake(course.id, number);
        },
        [course.id, number],
    );
    const noteReset = useCallback(() => getLevelFunnel()?.noteReset(), []);
    return { noteScript, noteReset };
}
