import { describe, expect, it } from "vitest";

import { achievementStates, newlyEarned } from "../src/achievements";
import { courseCertificate, issuedDay } from "../src/certificate";
import { coursesToOpen, recommendTier, startCourse } from "../src/placement";
import {
    continueLevel,
    currentCourse,
    EMPTY_PROGRESS,
    isCourseUnlocked,
    isFresh,
    isLevelUnlocked,
    parseProgress,
    summarize,
    withCompletion,
    withCourseOpened,
    withExamResult,
    withPlacement,
    type AppProgress,
} from "../src/progress";
import { demoApp } from "./fixture";

const at = new Date("2026-12-07T10:00:00Z");
const complete = (progress: AppProgress, ids: string[], stars: 1 | 2 | 3 = 3) =>
    ids.reduce((acc, id) => withCompletion(acc, id, stars, at), progress);

describe("progress", () => {
    it("reads SQL Mastery's save format and drops what is malformed", () => {
        const raw = JSON.stringify({
            version: 1,
            levels: { "basics-1": { stars: 2, at: "2026-12-01T09:00:00Z", mistakes: 1 }, bad: { stars: 5, at: "x" } },
            openedCourses: ["flows", 3],
            placement: { tier: "advanced", at: "2026-12-01T09:00:00Z" },
            exams: { basics: { percent: 80, at: "2026-12-02T09:00:00Z" }, flows: { percent: 200, at: "x" } },
        });
        const progress = parseProgress(raw);
        expect(progress.levels).toEqual({ "basics-1": { stars: 2, at: "2026-12-01T09:00:00Z", mistakes: 1 } });
        expect(progress.openedCourses).toEqual(["flows"]);
        expect(progress.placement?.tier).toBe("advanced");
        expect(progress.exams).toEqual({ basics: { percent: 80, at: "2026-12-02T09:00:00Z" } });
        expect(parseProgress("not json")).toBe(EMPTY_PROGRESS);
        expect(parseProgress(JSON.stringify({ version: 2, levels: {} }))).toBe(EMPTY_PROGRESS);
    });

    it("only ever raises stars and keeps the first completion time", () => {
        const first = withCompletion(EMPTY_PROGRESS, "basics-1", 1, at, { mistakes: 4 });
        const later = new Date("2026-12-08T10:00:00Z");
        const better = withCompletion(first, "basics-1", 3, later);
        expect(better.levels["basics-1"]).toEqual({ stars: 3, at: at.toISOString(), mistakes: 4 });
        expect(withCompletion(better, "basics-1", 2, later)).toBe(better);
    });

    it("unlocks levels in order and courses after their requirement or when opened early", () => {
        const flows = demoApp.findCourse("flows")!;
        expect(isLevelUnlocked(demoApp, EMPTY_PROGRESS, "basics-1")).toBe(true);
        expect(isLevelUnlocked(demoApp, EMPTY_PROGRESS, "basics-2")).toBe(false);
        expect(isCourseUnlocked(demoApp, EMPTY_PROGRESS, flows)).toBe(false);
        expect(isCourseUnlocked(demoApp, withCourseOpened(EMPTY_PROGRESS, "flows"), flows)).toBe(true);
        const basicsDone = complete(EMPTY_PROGRESS, ["basics-1", "basics-2", "basics-3"]);
        expect(isCourseUnlocked(demoApp, basicsDone, flows)).toBe(true);
        expect(continueLevel(demoApp, basicsDone)?.level.id).toBe("flows-1");
    });

    it("continues in the placed tier and summarizes", () => {
        const placed = withCourseOpened(withPlacement(EMPTY_PROGRESS, "advanced", at), "flows");
        expect(currentCourse(demoApp, placed).id).toBe("flows");
        expect(isFresh(placed)).toBe(false);
        expect(isFresh(EMPTY_PROGRESS)).toBe(true);
        const some = complete(EMPTY_PROGRESS, ["basics-1", "basics-2"], 2);
        expect(summarize(demoApp, some)).toEqual({ done: 2, total: 7, stars: 4, maxStars: 21, xp: 20, percent: 28 });
    });
});

describe("placement", () => {
    it("recommends the median tier, leaning easier", () => {
        const questions = demoApp.placement!.questions;
        expect(recommendTier(questions, {})).toBe("beginner");
        expect(recommendTier(questions, { prompting: 2, mcp: 1 })).toBe("pro");
        expect(recommendTier(questions, { prompting: 1, mcp: 1 })).toBe("advanced");
        expect(recommendTier(questions, { prompting: 0, mcp: 1 })).toBe("beginner");
    });

    it("opens every course on the way to the start course", () => {
        expect(startCourse(demoApp, "pro").id).toBe("orchestra");
        expect(coursesToOpen(demoApp, "pro")).toEqual(["flows", "orchestra"]);
        expect(coursesToOpen(demoApp, "beginner")).toEqual([]);
    });
});

describe("achievements and certificates", () => {
    it("derives achievements from progress", () => {
        const basics = complete(EMPTY_PROGRESS, ["basics-1", "basics-2", "basics-3"]);
        const earned = achievementStates(demoApp, basics).filter(s => s.earned).map(s => s.achievement.id);
        expect(earned).toEqual(["first", "basics-done", "basics-perfect"]);
        expect(newlyEarned(demoApp, basics, withExamResult(basics, "basics", 90, at))).toEqual(["exam"]);
    });

    it("gives a certificate only for a complete course with a passed exam", () => {
        const course = demoApp.findCourse("basics")!;
        const basics = complete(EMPTY_PROGRESS, ["basics-1", "basics-2", "basics-3"]);
        expect(courseCertificate(demoApp, basics, course)).toBeNull();
        expect(courseCertificate(demoApp, withExamResult(basics, "basics", 60, at), course)).toBeNull();
        const later = new Date("2026-12-09T10:00:00Z");
        const passed = withExamResult(basics, "basics", 75, later);
        expect(courseCertificate(demoApp, passed, course)).toEqual({
            app: "demo",
            course: "basics",
            earnedAt: later.toISOString(),
            stars: 9,
            maxStars: 9,
            examPercent: 75,
        });
        const flows = complete(EMPTY_PROGRESS, ["flows-1", "flows-2"]);
        expect(courseCertificate(demoApp, flows, demoApp.findCourse("flows")!)?.examPercent).toBeNull();
    });

    it("shows the issued day in the calendar of the language", () => {
        for (const language of ["en", "de", "es", "pt-BR", "hi", "tr"]) {
            expect(issuedDay("2026-12-31", language), language).toBe("2026-12-31");
        }
        expect(issuedDay("2026-12-31", "fa")).toBe("۱۰ دی ۱۴۰۵");
        expect(issuedDay("not a day", "fa")).toBe("not a day");
    });
});
