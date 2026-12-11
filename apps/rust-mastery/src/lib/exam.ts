import type { Course, Task } from "~/content/types";

import { emptyAnswer, gradeTask, type Answer } from "./check";

/**
 * The final exam of a course: a fixed number of tasks drawn from its levels, balanced across them, and
 * graded all at once at the end. Pure functions (a seed in, a sheet out), so the draw and the
 * grading are unit-tested and a retake can be told to prefer tasks it has not shown before.
 */

export const EXAM_SIZE = 12;

export interface ExamTask {
    /** `level/task`, unique in the app: what a result remembers to draw other tasks next time. */
    id: string;
    levelId: string;
    task: Task;
}

/** A small seedable generator (mulberry32): the same seed always gives the same exam. */
export function seededRandom(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
        const other = Math.floor(random() * (index + 1));
        [copy[index], copy[other]] = [copy[other]!, copy[index]!];
    }
    return copy;
}

export function poolOf(course: Course): ExamTask[] {
    return course.levels.flatMap(level =>
        level.tasks.map(task => ({ id: `${level.id}/${task.id}`, levelId: level.id, task })),
    );
}

/**
 * Draws `size` tasks: one level after the other in a random order, each time a task that was not in
 * the previous attempt if the level has one left, so a retake is not the same sheet.
 */
export function drawExam(course: Course, seed: number, previous: readonly string[] = [], size = EXAM_SIZE): ExamTask[] {
    const random = seededRandom(seed);
    const avoid = new Set(previous);
    const queues = shuffled(course.levels, random).map(level =>
        shuffled(
            level.tasks.map(task => ({ id: `${level.id}/${task.id}`, levelId: level.id, task })),
            random,
        ).sort((a, b) => Number(avoid.has(a.id)) - Number(avoid.has(b.id))),
    );
    const drawn: ExamTask[] = [];
    const total = queues.reduce((sum, queue) => sum + queue.length, 0);
    const wanted = Math.min(size, total);
    while (drawn.length < wanted) {
        for (const queue of queues) {
            const next = queue.shift();
            if (next && drawn.length < wanted) drawn.push(next);
        }
    }
    return shuffled(drawn, random);
}

export interface ExamGrade {
    solved: number;
    total: number;
    /** 0 to 100, rounded. */
    percent: number;
    passed: boolean;
    /** Per task, in sheet order. */
    correct: readonly boolean[];
}

export function gradeExam(
    tasks: readonly ExamTask[],
    answers: Readonly<Record<string, Answer>>,
    passPercent: number,
): ExamGrade {
    const correct = tasks.map(entry => {
        const answer = answers[entry.id];
        return answer ? gradeTask(entry.task, answer).correct : false;
    });
    const solved = correct.filter(Boolean).length;
    const percent = tasks.length === 0 ? 0 : Math.round((solved / tasks.length) * 100);
    return { solved, total: tasks.length, percent, passed: percent >= passPercent, correct };
}

// ── A running exam, kept for this tab ────────────────────────────────────────

/** An exam in progress survives a reload: the sheet, the answers so far and the task that was open. */
export const EXAM_RUN_KEY = "rust-mastery-exam-run";

export interface ExamRun {
    course: string;
    tasks: ExamTask[];
    answers: Record<string, Answer>;
    index: number;
    startedAt: number;
}

/** A stored answer is only taken back when it still has the shape the task asks for. */
function validAnswer(task: Task, value: unknown): value is Answer {
    if (!value || typeof value !== "object") return false;
    const answer = value as Partial<Record<string, unknown>> & { kind?: unknown };
    if (answer.kind !== task.kind) return false;
    const numbers = (list: unknown): list is number[] =>
        Array.isArray(list) && list.every(item => Number.isInteger(item));
    switch (task.kind) {
        case "choice":
        case "fix":
            return Number.isInteger(answer.index) && (answer.index as number) < task.options.length;
        case "lines":
            return numbers(answer.lines);
        case "arrange":
            return (
                numbers(answer.order) &&
                answer.order.length === task.lines.length &&
                new Set(answer.order).size === task.lines.length &&
                answer.order.every(item => item >= 0 && item < task.lines.length)
            );
        case "blank":
            return (
                Array.isArray(answer.values) &&
                answer.values.length === task.blanks.length &&
                answer.values.every(item => typeof item === "string")
            );
    }
}

/** Reads a stored run back: the tasks by their ids from the course as it is now. Null when it does not fit. */
export function parseExamRun(raw: string | null, course: Course): ExamRun | null {
    if (!raw) return null;
    try {
        const data = JSON.parse(raw) as {
            course?: unknown;
            taskIds?: unknown;
            answers?: unknown;
            index?: unknown;
            startedAt?: unknown;
        } | null;
        if (!data || data.course !== course.id || !Array.isArray(data.taskIds) || data.taskIds.length === 0)
            return null;
        const pool = new Map(poolOf(course).map(entry => [entry.id, entry]));
        const tasks: ExamTask[] = [];
        for (const id of data.taskIds) {
            const entry = typeof id === "string" ? pool.get(id) : undefined;
            if (!entry || tasks.includes(entry)) return null;
            tasks.push(entry);
        }
        const stored =
            data.answers && typeof data.answers === "object" ? (data.answers as Record<string, unknown>) : {};
        const answers: Record<string, Answer> = {};
        for (const entry of tasks) {
            const value = stored[entry.id];
            answers[entry.id] = validAnswer(entry.task, value) ? value : emptyAnswer(entry.task);
        }
        const index =
            Number.isInteger(data.index) && (data.index as number) >= 0 && (data.index as number) < tasks.length
                ? (data.index as number)
                : 0;
        return {
            course: course.id,
            tasks,
            answers,
            index,
            startedAt: typeof data.startedAt === "number" ? data.startedAt : Date.now(),
        };
    } catch {
        return null;
    }
}

export function serializeExamRun(run: ExamRun): string {
    return JSON.stringify({
        course: run.course,
        taskIds: run.tasks.map(entry => entry.id),
        answers: run.answers,
        index: run.index,
        startedAt: run.startedAt,
    });
}

export function readExamRun(course: Course): ExamRun | null {
    try {
        return parseExamRun(sessionStorage.getItem(EXAM_RUN_KEY), course);
    } catch {
        return null;
    }
}

export function writeExamRun(run: ExamRun | null): void {
    try {
        if (run) sessionStorage.setItem(EXAM_RUN_KEY, serializeExamRun(run));
        else sessionStorage.removeItem(EXAM_RUN_KEY);
    } catch {
        // Storage can be off (private mode): the exam still works, only a reload starts it over.
    }
}
