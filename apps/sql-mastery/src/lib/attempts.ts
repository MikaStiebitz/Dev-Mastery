"use client";

import type { LevelStats } from "@mastery/account";

import { classroomApi } from "./classroom";
import { learnerSession } from "./classPolicy";

/**
 * How the learner's attempt at each unsolved level is going on this device: since when, how many
 * statements failed, how many answers were wrong, whether the hints were opened. Kept across visits
 * and reloads, so a level that took three evenings says so.
 *
 * Two uses. When the level is solved, the attempt becomes the completion's statistics
 * (`LevelStats`), which go to the account with the stars, and the attempt is forgotten. While it is
 * unsolved and the level is one of the learner's class's, it is reported to the class
 * (`reportAttempt`) a few seconds after each change, so the teacher sees who is stuck where. Outside
 * a class nothing is reported.
 */

export const ATTEMPTS_KEY = "sql-mastery-attempts";
/** A report waits this long for more changes, so a burst of failed tries is one request. */
export const REPORT_DELAY_MS = 4000;
/** Attempts kept at most; the oldest are dropped. */
const MAX_ATTEMPTS = 60;

export interface Attempt {
    startedAt: string;
    mistakes: number;
    wrong: number;
    hinted: boolean;
}

type Store = Record<string, Attempt>;

function isAttempt(value: unknown): value is Attempt {
    if (!value || typeof value !== "object") return false;
    const { startedAt, mistakes, wrong, hinted } = value as Partial<Attempt>;
    return (
        typeof startedAt === "string" &&
        !Number.isNaN(Date.parse(startedAt)) &&
        typeof mistakes === "number" &&
        mistakes >= 0 &&
        typeof wrong === "number" &&
        wrong >= 0 &&
        typeof hinted === "boolean"
    );
}

export function parseAttempts(raw: string | null): Store {
    if (!raw) return {};
    try {
        const value = JSON.parse(raw) as unknown;
        if (!value || typeof value !== "object" || Array.isArray(value)) return {};
        const store: Store = {};
        for (const [id, attempt] of Object.entries(value)) if (isAttempt(attempt)) store[id] = attempt;
        return store;
    } catch {
        return {};
    }
}

function read(): Store {
    try {
        return parseAttempts(localStorage.getItem(ATTEMPTS_KEY));
    } catch {
        return {};
    }
}

function write(store: Store) {
    const entries = Object.entries(store)
        .sort((a, b) => Date.parse(b[1].startedAt) - Date.parse(a[1].startedAt))
        .slice(0, MAX_ATTEMPTS);
    try {
        localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(Object.fromEntries(entries)));
    } catch {
        // Blocked storage: the statistics of this level are simply unknown.
    }
}

export function readAttempt(levelId: string): Attempt | undefined {
    return read()[levelId];
}

type Change = "open" | "mistake" | "wrong" | "hint";

/** Apply one change to the attempt at `levelId`, starting it if needed. Returns the attempt. */
export function recordAttempt(levelId: string, change: Change, now: Date = new Date()): Attempt {
    const store = read();
    const current = store[levelId] ?? { startedAt: now.toISOString(), mistakes: 0, wrong: 0, hinted: false };
    const next: Attempt = {
        ...current,
        mistakes: current.mistakes + (change === "mistake" ? 1 : 0),
        wrong: current.wrong + (change === "wrong" ? 1 : 0),
        hinted: current.hinted || change === "hint",
    };
    store[levelId] = next;
    write(store);
    scheduleReport(levelId, next);
    return next;
}

/** The attempt as a completion's statistics, and forget it. Seconds are capped at a day. */
export function finishAttempt(levelId: string, now: Date = new Date()): LevelStats {
    const store = read();
    const attempt = store[levelId];
    cancelReport(levelId);
    if (!attempt) return {};
    delete store[levelId];
    write(store);
    const seconds = Math.round((now.getTime() - Date.parse(attempt.startedAt)) / 1000);
    return {
        mistakes: attempt.mistakes,
        wrong: attempt.wrong,
        hinted: attempt.hinted,
        seconds: Math.min(24 * 3600, Math.max(0, seconds)),
    };
}

// ── Reporting to the class ───────────────────────────────────────────────────

/** Whether a level is one the learner's class follows. Set by the level page, which knows. */
let classLevel: { levelId: string; inClass: boolean } | null = null;
const timers = new Map<string, ReturnType<typeof setTimeout>>();
/** The last report sent per level, so an unchanged attempt is not sent twice. */
const sent = new Map<string, string>();

/** The level page says whether its level is one of the learner's class's. */
export function setClassLevel(levelId: string, inClass: boolean) {
    classLevel = { levelId, inClass };
}

function cancelReport(levelId: string) {
    const timer = timers.get(levelId);
    if (timer) clearTimeout(timer);
    timers.delete(levelId);
}

function scheduleReport(levelId: string, attempt: Attempt) {
    if (classLevel?.levelId !== levelId || !classLevel.inClass) return;
    cancelReport(levelId);
    timers.set(
        levelId,
        setTimeout(() => {
            timers.delete(levelId);
            void sendReport(levelId, attempt);
        }, REPORT_DELAY_MS),
    );
}

async function sendReport(levelId: string, attempt: Attempt) {
    const session = learnerSession();
    if (!session) return;
    const key = `${session.username}:${JSON.stringify(attempt)}`;
    if (sent.get(levelId) === key) return;
    sent.set(levelId, key);
    const result = await classroomApi.reportAttempt(session.token, { level: levelId, ...attempt });
    // Lost reports are fine (the next change sends the whole attempt again), but a retry must not be
    // blocked by the memo.
    if (!result.ok) sent.delete(levelId);
}

/** Send a pending report now, e.g. when the learner leaves the level. */
export function flushReport(levelId: string) {
    if (!timers.has(levelId)) return;
    cancelReport(levelId);
    const attempt = readAttempt(levelId);
    if (attempt) void sendReport(levelId, attempt);
}
