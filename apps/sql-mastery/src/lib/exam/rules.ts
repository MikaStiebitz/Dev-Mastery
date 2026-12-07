import type { ExamPaper, ExamTask } from "~/content/exams";

/**
 * The final exam's rules, the draw of tasks, the clock, and the attempt a learner is in. Ported from
 * Git Mastery's exam: everything here is pure or touches only localStorage, so it can be tested
 * without a browser.
 */

/**
 * One task per slot, in slot order, so every attempt covers the whole course in the same sequence of
 * skills. Where a slot has more than one task, the one of the previous attempt is avoided, so a
 * retake is never the same paper twice in a row.
 */
export function drawExamTasks(
    pool: readonly ExamTask[],
    previousTaskIds: readonly string[] = [],
    random: () => number = Math.random,
): ExamTask[] {
    const slots = [...new Set(pool.map(task => task.slot))].sort((a, b) => a - b);
    const previous = new Set(previousTaskIds);
    return slots.map(slot => {
        const candidates = pool.filter(task => task.slot === slot);
        const fresh = candidates.filter(task => !previous.has(task.id));
        const choices = fresh.length > 0 ? fresh : candidates;
        const index = Math.min(choices.length - 1, Math.floor(random() * choices.length));
        return choices[Math.max(0, index)]!;
    });
}

/** How many tasks an attempt has: one per slot. */
export const taskCount = (exam: ExamPaper) => new Set(exam.pool.map(task => task.slot)).size;

// ── The attempt ──────────────────────────────────────────────────────────────

/** An exam in progress. Saved on every change, so a reload resumes it with the clock still running. */
export interface ExamAttempt {
    version: 1;
    course: string;
    taskIds: string[];
    /** Wall-clock start, in ms since the epoch. */
    startedAt: number;
    limitMs: number;
    /** Tasks already solved, in the order they were solved. */
    solved: string[];
    /** Index into `taskIds` of the task on screen. */
    current: number;
    /** When the last task was solved. The exam is over at that moment, whatever ends it on screen. */
    completedAt?: number;
}

export function createAttempt(exam: ExamPaper, tasks: readonly ExamTask[], now: number): ExamAttempt {
    return {
        version: 1,
        course: exam.course,
        taskIds: tasks.map(task => task.id),
        startedAt: now,
        limitMs: exam.minutes * 60_000,
        solved: [],
        current: 0,
    };
}

/**
 * Time left, never negative. Computed from the wall clock rather than counted down: browsers
 * throttle timers in background tabs, so a ticking counter runs slow exactly when someone leaves to
 * look something up. The deadline is fixed when the exam starts and nothing can move it.
 */
export function remainingMs(attempt: Pick<ExamAttempt, "startedAt" | "limitMs">, now: number): number {
    return Math.max(0, attempt.startedAt + attempt.limitMs - now);
}

export function isExpired(attempt: Pick<ExamAttempt, "startedAt" | "limitMs">, now: number): boolean {
    return remainingMs(attempt, now) === 0;
}

/** Records a solved task. Idempotent; solving the last one stamps the attempt as complete. */
export function markSolved(attempt: ExamAttempt, taskId: string, now: number): ExamAttempt {
    if (!attempt.taskIds.includes(taskId) || attempt.solved.includes(taskId)) return attempt;
    const solved = [...attempt.solved, taskId];
    const complete = attempt.taskIds.every(id => solved.includes(id));
    return { ...attempt, solved, ...(complete ? { completedAt: now } : {}) };
}

/** The first unsolved task after `from`, wrapping around; null when everything is solved. */
export function nextUnsolvedIndex(attempt: ExamAttempt, from = attempt.current): number | null {
    const count = attempt.taskIds.length;
    for (let step = 1; step <= count; step++) {
        const index = (from + step) % count;
        if (!attempt.solved.includes(attempt.taskIds[index]!)) return index;
    }
    return null;
}

export type ExamEndReason = "completed" | "submitted" | "timeout";

/** A finished attempt, graded. */
export interface ExamOutcome {
    course: string;
    taskIds: string[];
    solvedIds: string[];
    solved: number;
    total: number;
    passed: boolean;
    /** Time used, capped at the limit. */
    durationMs: number;
    finishedAt: number;
    reason: ExamEndReason;
}

export function gradeExam(attempt: ExamAttempt, passMark: number, now: number, reason: ExamEndReason): ExamOutcome {
    const solvedIds = attempt.solved.filter(id => attempt.taskIds.includes(id));
    const deadline = attempt.startedAt + attempt.limitMs;
    // Everything solved: the exam ended with the last task, not with the moment the result is read.
    const complete = solvedIds.length === attempt.taskIds.length && attempt.completedAt !== undefined;
    const endedAt = complete ? Math.min(attempt.completedAt!, now) : now;
    const endReason = complete ? "completed" : reason;
    const finishedAt = Math.min(endedAt, deadline);
    return {
        course: attempt.course,
        taskIds: [...attempt.taskIds],
        solvedIds,
        solved: solvedIds.length,
        total: attempt.taskIds.length,
        passed: solvedIds.length >= Math.min(passMark, attempt.taskIds.length),
        durationMs: Math.max(0, finishedAt - attempt.startedAt),
        finishedAt,
        reason: isExpired(attempt, endedAt) && endReason !== "completed" ? "timeout" : endReason,
    };
}

/** "12:00", "0:59": whole seconds, rounded up, so the clock reads 0:00 only when time is really up. */
export function formatClock(ms: number): string {
    const total = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

// ── Storage ──────────────────────────────────────────────────────────────────

const ATTEMPT_KEY_PREFIX = "sql-mastery-exam-attempt:";
const JOURNAL_KEY_PREFIX = "sql-mastery-exam-journal:";

export const attemptStorageKey = (course: string) => `${ATTEMPT_KEY_PREFIX}${course}`;
export const journalStorageKey = (course: string) => `${JOURNAL_KEY_PREFIX}${course}`;

/** Where a task's editor text is kept, so it ends with the attempt. Uses the console's draft prefix. */
export const examDraftKey = (taskId: string) => `sql-mastery-draft:exam:${taskId}`;

/** The saved attempt for a course, if there is one and it is still well-formed. */
export function loadAttempt(course: string, knownTaskIds: ReadonlySet<string>): ExamAttempt | null {
    let raw: string | null;
    try {
        raw = localStorage.getItem(attemptStorageKey(course));
    } catch {
        return null;
    }
    if (!raw) return null;
    try {
        const data = JSON.parse(raw) as Partial<ExamAttempt>;
        const valid =
            data.version === 1 &&
            data.course === course &&
            Array.isArray(data.taskIds) &&
            data.taskIds.length > 0 &&
            data.taskIds.every(id => typeof id === "string" && knownTaskIds.has(id)) &&
            Array.isArray(data.solved) &&
            data.solved.every(id => typeof id === "string") &&
            typeof data.startedAt === "number" &&
            Number.isFinite(data.startedAt) &&
            typeof data.limitMs === "number" &&
            data.limitMs > 0 &&
            typeof data.current === "number";
        if (!valid) return null;
        const { completedAt, ...attempt } = data as ExamAttempt;
        return {
            ...attempt,
            solved: attempt.solved.filter(id => attempt.taskIds.includes(id)),
            current: Math.min(Math.max(0, Math.floor(attempt.current)), attempt.taskIds.length - 1),
            ...(typeof completedAt === "number" && Number.isFinite(completedAt) ? { completedAt } : {}),
        };
    } catch {
        return null;
    }
}

/** Saves the attempt; false when storage refused it. */
export function saveAttempt(attempt: ExamAttempt): boolean {
    try {
        localStorage.setItem(attemptStorageKey(attempt.course), JSON.stringify(attempt));
        return true;
    } catch {
        // Blocked storage: the exam still runs, it just cannot survive a reload.
        return false;
    }
}

/** Ends an attempt for good: the attempt, the journals and the editor texts of its tasks. */
export function clearAttempt(course: string, taskIds: readonly string[] = []): void {
    try {
        localStorage.removeItem(attemptStorageKey(course));
        localStorage.removeItem(journalStorageKey(course));
        for (const id of taskIds) localStorage.removeItem(examDraftKey(id));
    } catch {
        // Nothing to clear.
    }
}

// ── Journals ─────────────────────────────────────────────────────────────────

/**
 * What the learner ran in each task of the running attempt, by task id: the scripts the grader
 * replays. A reload opens a fresh database and runs them again, so the task's data is back where
 * it was, exactly as the grader sees it.
 */
export type ExamJournals = Record<string, string[]>;

export function loadJournals(course: string, taskIds: readonly string[]): ExamJournals {
    try {
        const raw = localStorage.getItem(journalStorageKey(course));
        if (!raw) return {};
        const data = JSON.parse(raw) as Record<string, unknown>;
        const journals: ExamJournals = {};
        for (const id of taskIds) {
            const journal = data?.[id];
            if (Array.isArray(journal) && journal.every(script => typeof script === "string")) journals[id] = journal;
        }
        return journals;
    } catch {
        return {};
    }
}

export function saveJournals(course: string, journals: ExamJournals): void {
    try {
        localStorage.setItem(journalStorageKey(course), JSON.stringify(journals));
    } catch {
        // Blocked or full storage: a reload restarts the unsolved tasks, nothing worse.
    }
}
