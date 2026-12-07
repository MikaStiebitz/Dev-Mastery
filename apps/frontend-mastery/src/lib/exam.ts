import { EXAM_CAPSTONES, findCourseContent, type CourseId, type LevelContent } from "~/content";

/**
 * The final exam of a course: every capstone (the big builds) plus a few of the course's levels,
 * drawn at random so a retake is not the same paper. No hints, and a task counts once it passed in
 * any check; the score is the share of tasks passed.
 */

export const EXAM_LEVEL_COUNT = 5;

export type ExamCourse = Exclude<CourseId, "battles">;

export function isExamCourse(id: string): id is ExamCourse {
    return id in EXAM_CAPSTONES;
}

/** A shuffle that takes its randomness as a parameter, so a test can pin it. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    }
    return copy;
}

export function drawExam(course: ExamCourse, random: () => number = Math.random): LevelContent[] {
    const content = findCourseContent(course);
    const levels = content?.levels ?? [];
    const engine = content?.engine ?? "css";
    const drawn = shuffle(levels, random).slice(0, EXAM_LEVEL_COUNT);
    // Teaching order for the drawn levels, then the capstones: the paper gets harder as it goes.
    const order = new Map(levels.map((level, index) => [level.id, index]));
    drawn.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    return [...drawn, ...EXAM_CAPSTONES[course]].map(item => ({ ...item, engine: item.engine ?? engine }));
}

export function taskCount(items: readonly LevelContent[]): number {
    return items.reduce((sum, item) => sum + item.tasks.length, 0);
}

/** The result in percent: tasks passed (by `${item.id}/${task.id}`) out of all tasks. */
export function examPercent(items: readonly LevelContent[], passed: ReadonlySet<string>): number {
    const total = taskCount(items);
    if (total === 0) return 0;
    const done = items.reduce(
        (sum, item) => sum + item.tasks.filter(task => passed.has(`${item.id}/${task.id}`)).length,
        0,
    );
    return Math.round((done / total) * 100);
}
