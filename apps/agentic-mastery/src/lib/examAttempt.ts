import type { Question } from "~/content/types";

/**
 * An exam in progress, kept for the browser tab: a reload in the middle of question 7 comes back to
 * question 7 with the answers given so far. The questions themselves are not stored; the attempt's
 * seed draws the same ones again. Handing in or closing the tab ends it.
 */
export interface ExamAttempt {
    courseId: string;
    seed: string;
    /** The question on screen. */
    index: number;
    /** Picked choice indexes per question, in question order. */
    answers: number[][];
}

const KEY = "agentic-mastery-exam-attempt";

type AttemptStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function tabStorage(): AttemptStorage | null {
    try {
        return typeof window === "undefined" ? null : window.sessionStorage;
    } catch {
        return null;
    }
}

export function saveAttempt(attempt: ExamAttempt, storage: AttemptStorage | null = tabStorage()): void {
    try {
        storage?.setItem(KEY, JSON.stringify(attempt));
    } catch {
        // No storage: the exam still works, it just starts over after a reload.
    }
}

export function clearAttempt(storage: AttemptStorage | null = tabStorage()): void {
    try {
        storage?.removeItem(KEY);
    } catch {
        // Nothing to clear.
    }
}

const isIndex = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;

/** The stored attempt for this course, or null when there is none or it is not one. */
export function loadAttempt(courseId: string, storage: AttemptStorage | null = tabStorage()): ExamAttempt | null {
    try {
        const parsed: unknown = JSON.parse(storage?.getItem(KEY) ?? "null");
        if (typeof parsed !== "object" || parsed === null) return null;
        const { courseId: course, seed, index, answers } = parsed as Record<string, unknown>;
        if (course !== courseId || typeof seed !== "string" || seed.length === 0 || !isIndex(index)) return null;
        if (!Array.isArray(answers)) return null;
        // A question not reached yet is a hole in the array, which JSON turns into null.
        const picked = answers.map(entry => (entry === null ? [] : entry));
        if (!picked.every(entry => Array.isArray(entry) && entry.every(isIndex))) return null;
        return { courseId, seed, index, answers: picked as number[][] };
    } catch {
        return null;
    }
}

/**
 * Whether a stored attempt still fits the questions its seed draws today: the pool may have changed
 * since, and an answer that points at a choice that is not there must not be scored.
 */
export function attemptFits(attempt: ExamAttempt, questions: readonly Question[]): boolean {
    if (questions.length === 0 || attempt.index >= questions.length || attempt.answers.length > questions.length) {
        return false;
    }
    return attempt.answers.every((picked, index) => {
        const question = questions[index]!;
        if (!question.multiple && picked.length > 1) return false;
        return picked.every(choice => choice < question.choices.length);
    });
}
