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
}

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

/** Spaces are not significant in an answer: `Vec<i32>` equals ` Vec< i32 > `. */
export function normalizeAnswer(value: string): string {
    return value.replace(/\s+/g, "").trim();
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
            return { correct: sameSet(lines, task.answer) };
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
            const correct = acceptedOrders(task).some(
                accepted =>
                    accepted.length === order.length && accepted.every((value, index) => value === order[index]),
            );
            return { correct };
        }
        case "blank": {
            const { values } = answer as Extract<Answer, { kind: "blank" }>;
            const correct =
                values.length === task.blanks.length &&
                task.blanks.every((blank, index) =>
                    blank.accept.some(accepted => normalizeAnswer(accepted) === normalizeAnswer(values[index] ?? "")),
                );
            return { correct };
        }
    }
}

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
