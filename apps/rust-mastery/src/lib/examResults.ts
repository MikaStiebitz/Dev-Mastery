"use client";

import { useSyncExternalStore } from "react";

/**
 * Final-exam results by course id: attempts, the best result and the first pass. Kept on this device
 * in a key of its own, and merged into the account by the extras sync (`lib/extrasSync.ts`), where a
 * pass is never taken back.
 */

export const EXAM_RESULTS_KEY = "rust-mastery-exams";
const CHANGE_EVENT = "rust-mastery-exams-change";

export interface ExamRecord {
    passed: boolean;
    bestSolved: number;
    total: number;
    attempts: number;
    /** ISO time of the first pass. */
    passedAt?: string;
    /** The tasks of the latest attempt, so a retake draws other ones. */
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

export interface ExamOutcome {
    course: string;
    solved: number;
    total: number;
    passed: boolean;
    taskIds: readonly string[];
    finishedAt: number;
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

let cache: { raw: string | null; results: ExamResults } | undefined;

export function readExamResults(): ExamResults {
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

function write(results: ExamResults) {
    try {
        localStorage.setItem(EXAM_RESULTS_KEY, JSON.stringify(results));
    } catch {
        cache = { raw: cache?.raw ?? null, results };
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Takes in the results the account merged in; the merge only grows what this device had. */
export function adoptExamResults(results: ExamResults) {
    write(results);
}

export function recordExamOutcome(outcome: ExamOutcome) {
    write(withOutcome(readExamResults(), outcome));
}

export function subscribeExamResults(onChange: () => void) {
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
    return useSyncExternalStore(subscribeExamResults, readExamResults, () => EMPTY);
}
