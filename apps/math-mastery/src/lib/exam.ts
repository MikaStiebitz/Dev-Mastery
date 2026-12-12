import type { Course, Task } from "~/content/types";

import { gradeTask, type Answer } from "./check";
import { seededRandom } from "./math/random";
import { resolveTask } from "./tasks";

export { seededRandom };

/**
 * The final exam of a course: a fixed number of tasks drawn from its levels, balanced across them, and
 * graded all at once at the end. Generators get fresh numbers from the exam's seed. Pure functions (a seed in, a sheet out), so the draw and the
 * grading are unit-tested and a retake can be told to prefer tasks it has not shown before.
 */

export const EXAM_SIZE = 12;

export interface ExamTask {
    /** `level/task`, unique in the app: what a result remembers to draw other tasks next time. */
    id: string;
    levelId: string;
    task: Task;
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
        const other = Math.floor(random() * (index + 1));
        [copy[index], copy[other]] = [copy[other]!, copy[index]!];
    }
    return copy;
}

/** Every task of a course, generators drawn with `seed`. */
export function poolOf(course: Course, seed = 1): ExamTask[] {
    return course.levels.flatMap(level =>
        level.tasks.map(source => ({
            id: `${level.id}/${source.id}`,
            levelId: level.id,
            task: resolveTask(source, seed, `exam/${level.id}`),
        })),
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
            level.tasks.map(source => ({
                id: `${level.id}/${source.id}`,
                levelId: level.id,
                task: resolveTask(source, seed, `exam/${level.id}`) as Task,
            })),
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
