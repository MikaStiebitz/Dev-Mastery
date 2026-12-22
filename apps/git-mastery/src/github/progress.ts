/**
 * Which lessons of the GitHub and Actions course are solved. Local only and outside the coin
 * economy, like the colleague simulation: the account Worker's ledger knows nothing about them.
 */

export const GITHUB_PROGRESS_KEY = "gitmastery-github-course";

/** Fired after every write so an open overview updates without a reload. */
export const GITHUB_PROGRESS_EVENT = "gitmastery:github-course";

/** Lesson id to the time it was first solved. */
export type CourseProgress = Record<string, string>;

export function loadCourseProgress(): CourseProgress {
    if (typeof window === "undefined") return {};
    try {
        const parsed: unknown = JSON.parse(window.localStorage.getItem(GITHUB_PROGRESS_KEY) ?? "{}");
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
        return Object.fromEntries(Object.entries(parsed).filter(([, at]) => typeof at === "string")) as CourseProgress;
    } catch {
        return {};
    }
}

export function recordSolved(lessonId: string): void {
    const progress = loadCourseProgress();
    if (progress[lessonId]) return;
    progress[lessonId] = new Date().toISOString();
    try {
        window.localStorage.setItem(GITHUB_PROGRESS_KEY, JSON.stringify(progress));
        window.dispatchEvent(new Event(GITHUB_PROGRESS_EVENT));
    } catch {
        // Storage full or blocked: the result lasts for this visit only.
    }
}
