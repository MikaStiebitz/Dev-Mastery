/**
 * What the tutor knows about the learner beyond the page: where in the app they are and how their
 * progress looks. Every app keeps its levels and saves its own way, so an app describes itself once as
 * an outline (courses with their levels and links) plus its results, and this file turns that into
 * two short texts for the tutor. Nothing here leaves the device except those texts, and only with a
 * question the learner sends.
 */

export interface AiOutlineLevel {
    id: string;
    /** The level's title in the learner's language. */
    title: string;
    /** Where the level is, as a link path on this site (base path included), e.g. "/sql/levels/left-join/". */
    href: string;
}

export interface AiOutlineCourse {
    title: string;
    /** "beginner", "advanced" or "pro", when the app has tiers. */
    tier?: string;
    levels: readonly AiOutlineLevel[];
}

/** How one finished level went. Everything but `done` is optional: older saves have less. */
export interface AiLevelResult {
    stars?: number;
    /** Attempts that failed with an error. */
    mistakes?: number;
    /** Answers that ran but were not the solution. */
    wrong?: number;
    /** Whether the hints were opened. */
    hinted?: boolean;
    /** ISO time of the completion. */
    at?: string;
}

export interface AiLearnerSource {
    /** Every course, in teaching order. */
    outline(): readonly AiOutlineCourse[];
    /** The finished levels, by level id. */
    results(): Readonly<Record<string, AiLevelResult>>;
    /** The level a page shows, from its path and query, or null when it is not a level. */
    levelAt(pathname: string, search: string): string | null;
}

export interface AiLearnerContext {
    /** "Course “Joins” (advanced), level 3 of 10: “Left join”. Not done yet." Empty off a level. */
    location: string;
    /** A summary of the progress for the tutor, at most about 1,400 characters. Empty when nothing is known. */
    progress: string;
}

const MAX_PROGRESS = 1400;

/** How much a finished level seems to have cost: 0 for a clean three-star run, higher the harder it was. */
export function struggle(result: AiLevelResult): number {
    const stars = typeof result.stars === "number" ? result.stars : 3;
    return (
        (3 - Math.min(Math.max(stars, 1), 3)) * 2 +
        Math.min(result.mistakes ?? 0, 10) / 2 +
        Math.min(result.wrong ?? 0, 10) / 2 +
        (result.hinted ? 1 : 0)
    );
}

function resultNote(result: AiLevelResult): string {
    const parts: string[] = [];
    if (typeof result.stars === "number") parts.push(`${result.stars} ${result.stars === 1 ? "star" : "stars"}`);
    if (result.mistakes) parts.push(`${result.mistakes} ${result.mistakes === 1 ? "error" : "errors"}`);
    if (result.wrong) parts.push(`${result.wrong} ${result.wrong === 1 ? "wrong answer" : "wrong answers"}`);
    if (result.hinted) parts.push("opened the hints");
    return parts.join(", ");
}

const link = (level: AiOutlineLevel) => `[${level.title.replace(/[[\]]/g, "")}](${level.href})`;

/** Where the learner is and how they are doing, as the tutor gets it. */
export function describeLearner(source: AiLearnerSource, pathname: string, search = ""): AiLearnerContext {
    let outline: readonly AiOutlineCourse[];
    let results: Readonly<Record<string, AiLevelResult>>;
    try {
        outline = source.outline();
        results = source.results();
    } catch {
        return { location: "", progress: "" };
    }
    const currentId = source.levelAt(pathname, search);

    let location = "";
    let currentCourse: AiOutlineCourse | undefined;
    let currentIndex = -1;
    for (const course of outline) {
        const index = course.levels.findIndex(level => level.id === currentId);
        if (index === -1) continue;
        currentCourse = course;
        currentIndex = index;
        const level = course.levels[index]!;
        const result = results[level.id];
        const tier = course.tier ? ` (${course.tier})` : "";
        const status = result
            ? `Already done before${result.stars ? ` (${resultNote(result)})` : ""}.`
            : "Not done yet.";
        const before = course.levels[index - 1];
        location =
            `Course “${course.title}”${tier}, level ${index + 1} of ${course.levels.length}: “${level.title}”. ${status}` +
            (before ? ` The level before it was “${before.title}”.` : "");
        break;
    }

    const allLevels = outline.flatMap(course => course.levels);
    const doneCount = allLevels.filter(level => results[level.id]).length;
    if (allLevels.length === 0) return { location, progress: "" };

    // The most useful lines first: whatever does not fit at the end is left out.
    const lines: string[] = [`Levels done in this app: ${doneCount} of ${allLevels.length}.`];

    const hard = allLevels
        .filter(level => results[level.id] && struggle(results[level.id]!) >= 2)
        .sort((a, b) => struggle(results[b.id]!) - struggle(results[a.id]!))
        .slice(0, 4);
    if (hard.length) {
        lines.push("Levels that were hard (worth repeating):");
        for (const level of hard) lines.push(`- ${link(level)}: ${resultNote(results[level.id]!)}`);
    }

    // Next open levels: after the current one, then the first open one of each started or next course.
    const next: AiOutlineLevel[] = [];
    const add = (level: AiOutlineLevel | undefined) => {
        if (level && !results[level.id] && level.id !== currentId && !next.some(n => n.id === level.id))
            next.push(level);
    };
    if (currentCourse) add(currentCourse.levels.slice(currentIndex + 1).find(level => !results[level.id]));
    let previousFinished = true;
    for (const course of outline) {
        const done = course.levels.filter(level => results[level.id]).length;
        if (done > 0 || previousFinished) {
            for (const level of course.levels.filter(level => !results[level.id]).slice(0, 2)) add(level);
        }
        previousFinished = done === course.levels.length;
        if (next.length >= 3) break;
    }
    if (next.length) {
        lines.push("Next open levels:");
        for (const level of next.slice(0, 3)) lines.push(`- ${link(level)}`);
    }

    lines.push("Courses:");
    for (const course of outline) {
        const done = course.levels.filter(level => results[level.id]).length;
        const tier = course.tier ? ` (${course.tier})` : "";
        lines.push(`- ${course.title}${tier}: ${done} of ${course.levels.length} done`);
    }

    let progress = "";
    for (const line of lines) {
        if (progress.length + line.length + 1 > MAX_PROGRESS) break;
        progress += (progress ? "\n" : "") + line;
    }
    return { location, progress };
}

/** The level id in a path like "/sql/levels/left-join/", the shape every app but Git uses. */
export function levelIdFromPath(pathname: string): string | null {
    const match = /\/levels\/([a-z0-9-]+)\/?$/.exec(pathname);
    return match ? match[1]! : null;
}
