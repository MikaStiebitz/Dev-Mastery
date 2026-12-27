import { latinDigits } from "@mastery/i18n/numbers";

import type { Localized, Task } from "~/content/types";

/**
 * Grading, without any React: what a learner answered in, and whether it is right. Pure functions
 * over the task data, so every rule is unit-tested and the exam can grade a whole sheet at the end.
 */

export type Answer =
    | { kind: "choice"; index: number }
    | { kind: "lines"; lines: readonly number[] }
    | { kind: "fix"; index: number }
    | { kind: "arrange"; order: readonly number[] }
    | { kind: "blank"; values: readonly string[] };

export interface Grade {
    correct: boolean;
    /** Prose on why this answer is not it. */
    why?: Localized;
    /** The compiler's message for this answer, for a wrong fix. */
    message?: string;
    /** For a fix: the program with the chosen change applied. */
    patched?: string;
    /** What exactly is off, for the kinds whose answer has several parts. */
    detail?: GradeDetail;
}

export type GradeDetail =
    /** `fine`: chosen lines that are not part of the answer. `missing`: lines of the answer not chosen yet. */
    | { kind: "lines"; fine: readonly number[]; missing: number }
    /** The 1-based numbers of the gaps that are wrong. */
    | { kind: "blank"; gaps: readonly number[] }
    /** How many lines from the top already stand where an accepted order has them. */
    | { kind: "arrange"; settled: number };

/** The answer an untouched widget starts with. */
export function emptyAnswer(task: Task): Answer {
    switch (task.kind) {
        case "choice":
            return { kind: "choice", index: -1 };
        case "lines":
            return { kind: "lines", lines: [] };
        case "fix":
            return { kind: "fix", index: -1 };
        case "arrange":
            return { kind: "arrange", order: [...task.start] };
        case "blank":
            return { kind: "blank", values: task.blanks.map(() => "") };
    }
}

/** An answer that is right: the first accepted one where there are several. */
export function solutionAnswer(task: Task): Answer {
    switch (task.kind) {
        case "choice":
            return { kind: "choice", index: task.options.findIndex(option => option.correct) };
        case "lines":
            return { kind: "lines", lines: [...task.answer] };
        case "fix":
            return { kind: "fix", index: task.options.findIndex(option => option.ok) };
        case "arrange":
            return { kind: "arrange", order: task.lines.map((_, index) => index) };
        case "blank":
            return { kind: "blank", values: task.blanks.map(blank => blank.accept[0] ?? "") };
    }
}

/**
 * Whether the learner did anything to the task yet. An arrange task always has an order, so it
 * only counts once a line was moved; everything else counts as soon as there is something to check.
 */
export function isAttempted(task: Task, answer: Answer): boolean {
    if (task.kind === "arrange" && answer.kind === "arrange")
        return answer.order.some((value, index) => value !== task.start[index]);
    return isAnswered(task, answer);
}

/** Whether there is something to check yet. */
export function isAnswered(task: Task, answer: Answer): boolean {
    switch (answer.kind) {
        case "choice":
        case "fix":
            return answer.index >= 0;
        case "lines":
            return answer.lines.length > 0;
        case "arrange":
            return true;
        case "blank":
            return answer.values.every(value => value.trim() !== "") && task.kind === "blank";
    }
}

/** Marks for the writing direction and zero-width spaces, which a copied word can carry along. */
const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

/**
 * Spaces are not significant around punctuation (`Vec<i32>` equals ` Vec< i32 > `), but two words
 * stay two words: `while let` is not `whilelet`. Digits, commas and semicolons of a Persian or Hindi
 * keyboard and a typographic minus count as the characters of the code.
 */
export function normalizeAnswer(value: string): string {
    return latinDigits(value)
        .replace(INVISIBLE, "")
        .replaceAll("،", ",")
        .replaceAll("؛", ";")
        .replace(/[−–]/g, "-")
        .trim()
        .replace(/\s+/g, " ")
        .replace(/ ?([^\w ]) ?/g, "$1");
}

/** The lines of `code` with the 1-based inclusive range `target` replaced by `replacement`. */
export function applyFix(code: string, target: readonly [number, number], replacement: string): string {
    const lines = code.split("\n");
    const [from, to] = target;
    const middle = replacement === "" ? [] : replacement.split("\n");
    return [...lines.slice(0, from - 1), ...middle, ...lines.slice(to)].join("\n");
}

export function sameSet(a: readonly number[], b: readonly number[]): boolean {
    return a.length === b.length && new Set(a).size === a.length && a.every(value => b.includes(value));
}

/** Every accepted order of an arrange task: the canonical one plus `accept`. */
export function acceptedOrders(task: Extract<Task, { kind: "arrange" }>): readonly (readonly number[])[] {
    return [task.lines.map((_, index) => index), ...(task.accept ?? [])];
}

export function gradeTask(task: Task, answer: Answer): Grade {
    if (answer.kind !== task.kind) return { correct: false };
    switch (task.kind) {
        case "choice": {
            const option = task.options[(answer as Extract<Answer, { kind: "choice" }>).index];
            if (!option) return { correct: false };
            return option.correct ? { correct: true } : { correct: false, why: option.why };
        }
        case "lines": {
            const { lines } = answer as Extract<Answer, { kind: "lines" }>;
            if (sameSet(lines, task.answer)) return { correct: true };
            const fine = [...new Set(lines)].filter(line => !task.answer.includes(line)).sort((a, b) => a - b);
            const missing = task.answer.filter(line => !lines.includes(line)).length;
            const noted = fine.find(line => task.wrong?.[line]);
            return {
                correct: false,
                why: noted === undefined ? undefined : task.wrong?.[noted],
                detail: { kind: "lines", fine, missing },
            };
        }
        case "fix": {
            const option = task.options[(answer as Extract<Answer, { kind: "fix" }>).index];
            if (!option) return { correct: false };
            const patched = applyFix(task.code, task.target, option.code);
            if (option.ok) return { correct: true, patched };
            return { correct: false, why: option.why, message: option.message, patched };
        }
        case "arrange": {
            const { order } = answer as Extract<Answer, { kind: "arrange" }>;
            const orders = acceptedOrders(task);
            const correct = orders.some(
                accepted =>
                    accepted.length === order.length && accepted.every((value, index) => value === order[index]),
            );
            if (correct) return { correct };
            const settled = Math.max(
                ...orders.map(accepted => {
                    const firstOff = accepted.findIndex((value, index) => value !== order[index]);
                    return firstOff === -1 ? accepted.length : firstOff;
                }),
            );
            return { correct, detail: { kind: "arrange", settled } };
        }
        case "blank": {
            const { values } = answer as Extract<Answer, { kind: "blank" }>;
            const gaps = wrongBlanks(task, values);
            if (gaps.length === 0 && values.length === task.blanks.length) return { correct: true };
            const chosen = gaps.map(index => normalizeAnswer(values[index] ?? ""));
            return {
                correct: false,
                why: chosen.map(word => noteOn(task, word)).find(note => note !== undefined),
                detail: { kind: "blank", gaps: gaps.map(index => index + 1) },
            };
        }
    }
}

/** Why a word does not fit, when the task has a note on it. */
const noteOn = (task: Extract<Task, { kind: "blank" }>, word: string): Localized | undefined =>
    Object.entries(task.wrong ?? {}).find(([noted]) => normalizeAnswer(noted) === word)?.[1];

/** The blanks that are wrong, so the widget can mark them. */
export function wrongBlanks(task: Extract<Task, { kind: "blank" }>, values: readonly string[]): number[] {
    return task.blanks.flatMap((blank, index) =>
        blank.accept.some(accepted => normalizeAnswer(accepted) === normalizeAnswer(values[index] ?? ""))
            ? []
            : [index],
    );
}

/** The code of a blank task with the first accepted answers filled in. */
export function fillBlanks(code: string, values: readonly string[]): string {
    return code.replace(/__(\d+)__/g, (_, number: string) => values[Number(number) - 1] ?? `__${number}__`);
}

/** The program a solved task is about, for "open in the Playground": null when there is no full program. */
export function solvedProgram(task: Task, answer?: Answer): string | null {
    let program: string | undefined;
    switch (task.kind) {
        case "choice":
        case "lines":
            program = task.code;
            break;
        case "fix": {
            const chosen = answer?.kind === "fix" ? task.options[answer.index] : undefined;
            const option = chosen?.ok ? chosen : task.options.find(candidate => candidate.ok);
            program = option ? applyFix(task.code, task.target, option.code) : task.code;
            break;
        }
        case "arrange": {
            const order = acceptedOrders(task)[0]!;
            program = order.map(index => task.lines[index]).join("\n");
            break;
        }
        case "blank":
            program = fillBlanks(
                task.code,
                task.blanks.map(blank => blank.accept[0] ?? ""),
            );
            break;
    }
    return program && /\bfn\s+main\s*\(/.test(program) ? program : null;
}
