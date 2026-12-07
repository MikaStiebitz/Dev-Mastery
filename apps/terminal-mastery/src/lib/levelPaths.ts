import { terminalApp } from "~/app.config";

export function levelPath(id: string): string {
    return `/levels/${id}/`;
}

export function examPath(courseId: string): string {
    return `/exam/${courseId}/`;
}

/** Where "next" leads after a level: the next level of the course, its exam, or back to the course list. */
export function afterLevel(levelId: string): { kind: "level" | "exam" | "courses"; href: string; course: string } {
    const entry = terminalApp.findLevel(levelId);
    if (!entry) return { kind: "courses", href: "/#courses", course: "" };
    const levels = terminalApp.courseLevels(entry.course);
    const next = levels[entry.index + 1];
    if (next) return { kind: "level", href: levelPath(next.level.id), course: entry.course.id };
    if (terminalApp.exams?.some(exam => exam.course === entry.course.id)) {
        return { kind: "exam", href: examPath(entry.course.id), course: entry.course.id };
    }
    return { kind: "courses", href: "/#courses", course: entry.course.id };
}
