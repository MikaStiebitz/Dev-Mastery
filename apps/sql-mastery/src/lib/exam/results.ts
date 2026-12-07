"use client";

import { useSyncExternalStore } from "react";

import type { ExamOutcome } from "./rules";

/**
 * Final-exam results, by course id. Kept on this device only, in a key of their own (the level
 * progress and its account sync stay untouched), like Git Mastery's exam results.
 */

export const EXAM_RESULTS_KEY = "sql-mastery-exams";
const CHANGE_EVENT = "sql-mastery-exams-change";

export interface ExamRecord {
    /** Passed at least once. A pass is never taken back by a later, worse attempt. */
    passed: boolean;
    /** Best result so far. */
    bestSolved: number;
    total: number;
    attempts: number;
    /** ISO time of the first pass. */
    passedAt?: string;
    /** The tasks of the latest attempt, so a retake draws other variants. */
    lastTaskIds: string[];
}

export type ExamResults = Readonly<Record<string, ExamRecord>>;

const EMPTY: ExamResults = {};

function isRecord(value: unknown): value is ExamRecord {
    if (!value || typeof value !== "object") return false;
    const record = value as Partial<ExamRecord>;
    return (
        typeof record.passed === "boolean" &&
        typeof record.bestSolved === "number" &&
        typeof record.total === "number" &&
        typeof record.attempts === "number" &&
        Array.isArray(record.lastTaskIds) &&
        (record.passedAt === undefined || typeof record.passedAt === "string")
    );
}

export function parseExamResults(raw: string | null): ExamResults {
    if (!raw) return EMPTY;
    try {
        const data = JSON.parse(raw) as Record<string, unknown>;
        if (!data || typeof data !== "object") return EMPTY;
        const results: Record<string, ExamRecord> = {};
        for (const [course, record] of Object.entries(data)) {
            if (isRecord(record)) {
                results[course] = { ...record, lastTaskIds: record.lastTaskIds.filter(id => typeof id === "string") };
            }
        }
        return results;
    } catch {
        return EMPTY;
    }
}

/** Adds a finished attempt to a course's record. A pass and the best result only ever improve. */
export function withOutcome(results: ExamResults, outcome: ExamOutcome): ExamResults {
    const previous = results[outcome.course];
    const passedNow = outcome.passed && !previous?.passed;
    const record: ExamRecord = {
        passed: Boolean(previous?.passed) || outcome.passed,
        bestSolved: Math.max(previous?.bestSolved ?? 0, outcome.solved),
        total: outcome.total,
        attempts: (previous?.attempts ?? 0) + 1,
        lastTaskIds: [...outcome.taskIds],
        ...(previous?.passedAt
            ? { passedAt: previous.passedAt }
            : passedNow
              ? { passedAt: new Date(outcome.finishedAt).toISOString() }
              : {}),
    };
    return { ...results, [outcome.course]: record };
}

// ── The store ────────────────────────────────────────────────────────────────

let cache: { raw: string | null; results: ExamResults } | undefined;

function read(): ExamResults {
    let raw: string | null = null;
    try {
        raw = localStorage.getItem(EXAM_RESULTS_KEY);
    } catch {
        // Storage blocked: results last for this page only.
    }
    if (cache && cache.raw === raw) return cache.results;
    cache = { raw, results: parseExamResults(raw) };
    return cache.results;
}

export const readExamResults = read;
export const subscribeExamResults = subscribe;

/**
 * Takes in the results the account merged in (`lib/extrasSync.ts`). The merge only grows what this
 * device had, so it replaces the stored copy rather than being merged again.
 */
export function adoptExamResults(results: ExamResults) {
    try {
        localStorage.setItem(EXAM_RESULTS_KEY, JSON.stringify(results));
    } catch {
        cache = { raw: cache?.raw ?? null, results };
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Records a finished attempt, merged into what is stored now (another tab may have written). */
export function recordExamOutcome(outcome: ExamOutcome) {
    const next = withOutcome(read(), outcome);
    try {
        localStorage.setItem(EXAM_RESULTS_KEY, JSON.stringify(next));
    } catch {
        cache = { raw: cache?.raw ?? null, results: next };
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribe(onChange: () => void) {
    const onStorage = (event: StorageEvent) => {
        if (event.key === EXAM_RESULTS_KEY || event.key === null) onChange();
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
        window.removeEventListener(CHANGE_EVENT, onChange);
        window.removeEventListener("storage", onStorage);
    };
}

/** The exam results, in sync across components and tabs; empty during the server render. */
export function useExamResults(): ExamResults {
    return useSyncExternalStore(subscribe, read, () => EMPTY);
}
