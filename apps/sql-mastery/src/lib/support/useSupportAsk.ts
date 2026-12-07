"use client";

import { useOptionalAccount } from "@mastery/account/AuthProvider";
import { afterClick, afterShown, isNudgeDue } from "@mastery/supporter/nudge";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { cachedClassFor, readClassCache, subscribeClassCache } from "~/lib/classroom";
import { useProgress } from "~/lib/progress";

import { ensureFirstSeen, readNudgeState, useNudgeState, useSupporter, writeNudgeState } from "./store";

/** How long to wait before trying again when a dialog is in the way. */
const RETRY_MS = 3000;

/** Whether this learner is a pupil in a class (a teacher is not, and nobody is without an account). */
function useInClass(): boolean {
    const account = useOptionalAccount();
    const raw = useSyncExternalStore(subscribeClassCache, readClassCache, () => null);
    if (!account?.enabled || !account.signedIn || account.role === "teacher") return false;
    return cachedClassFor(raw, account.username) !== null;
}

/**
 * One ask for support, shared by the home-page dialog and the card under a solved level, as in Git
 * Mastery: both read the same schedule, so showing either counts as an ask and pushes the other back.
 * The ask is latched open once it appears, because putting it on screen is what moves the schedule on.
 */
export function useSupportAsk({ enabled, delayMs = 0 }: { enabled: boolean; delayMs?: number }) {
    const progress = useProgress();
    const supporter = useSupporter();
    const state = useNudgeState();
    const inClass = useInClass();
    const [open, setOpen] = useState(false);

    const completedLevels = Object.keys(progress.levels).length;
    const isSupporter = supporter !== null;

    // Start the "not in the first minutes" clock the first time this browser gets here.
    useEffect(() => {
        if (enabled) ensureFirstSeen();
    }, [enabled]);

    const due = enabled && isNudgeDue({ completedLevels, isSupporter, inClass, state, now: new Date() });

    useEffect(() => {
        if (!due || open) return;
        let timer: number;
        const attempt = () => {
            // Look again at the moment of asking: a tab left open for an hour, a code redeemed meanwhile.
            const current = readNudgeState();
            if (!isNudgeDue({ completedLevels, isSupporter, inClass, state: current, now: new Date() })) return;
            // Never on top of a dialog the learner opened, and not in a hidden tab.
            if (document.visibilityState !== "visible" || document.querySelector('[role="dialog"]')) {
                timer = window.setTimeout(attempt, RETRY_MS);
                return;
            }
            writeNudgeState(afterShown(current, new Date()));
            setOpen(true);
        };
        timer = window.setTimeout(attempt, delayMs);
        return () => window.clearTimeout(timer);
    }, [due, open, delayMs, completedLevels, isSupporter, inClass]);

    const close = useCallback(() => setOpen(false), []);
    /** The learner opened a sponsor link: they are on their way, so the next ask waits two months. */
    const followed = useCallback(() => writeNudgeState(afterClick(readNudgeState(), new Date())), []);

    return { open: open && !isSupporter, close, followed, completedLevels };
}
