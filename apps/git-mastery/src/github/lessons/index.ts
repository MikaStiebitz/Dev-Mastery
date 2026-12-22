import type { Lesson } from "../session";
import { actionsLessons } from "./actions";
import { githubLessons } from "./github";

/**
 * The course in playing order. The free lessons come first (a pull request, a review and a first
 * workflow: a taste of both halves), then the Pro ones.
 */
const all = [...githubLessons, ...actionsLessons];

export const LESSONS: readonly Lesson[] = [...all.filter(l => l.free), ...all.filter(l => !l.free)];

export function getLesson(id: string | undefined): Lesson | undefined {
    return LESSONS.find(lesson => lesson.id === id);
}

export function getNextLesson(id: string): Lesson | undefined {
    const index = LESSONS.findIndex(lesson => lesson.id === id);
    return index === -1 ? undefined : LESSONS[index + 1];
}
