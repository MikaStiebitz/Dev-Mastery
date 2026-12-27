import { describe, expect, it } from "vitest";

import { achievementStates } from "../src/achievements";
import { countedIds, LEVEL_WAVES } from "../src/addedLevels";
import { courseCertificate } from "../src/certificate";
import { defineApp } from "../src/defineApp";
import { EMPTY_PROGRESS, isCourseComplete, isCourseUnlocked, type AppProgress } from "../src/progress";

const level = (id: string) => ({ id, title: { en: id, de: id } });
const added = new Map([
    ["a3", "2027-01-04"],
    ["c1", "2027-01-04"],
]);
const app = defineApp({
    id: "grown",
    name: "Grown Mastery",
    brand: { icon: "bot", palette: "palette-demo" },
    added,
    courses: [
        { id: "a", tier: "beginner", title: { en: "A", de: "A" }, levels: [level("a1"), level("a3"), level("a2")] },
        { id: "b", tier: "advanced", title: { en: "B", de: "B" }, levels: [level("b1")] },
        { id: "c", tier: "pro", title: { en: "C", de: "C" }, levels: [level("c1")] },
    ],
    achievements: [
        {
            id: "all",
            title: { en: "All", de: "Alle" },
            description: { en: "All", de: "Alle" },
            rule: { kind: "all-courses" },
        },
    ],
});

const done = (at: string, ...ids: string[]): AppProgress => ({
    ...EMPTY_PROGRESS,
    levels: Object.fromEntries(ids.map(id => [id, { stars: 3 as const, at }])),
});
const early = "2026-12-20T10:00:00.000Z";
const late = "2027-02-01T10:00:00.000Z";
const course = app.findCourse("a")!;

describe("levels added after release", () => {
    it("keeps a finished course finished, with its certificate and the next course open", () => {
        const progress = done(early, "a1", "a2");
        expect(isCourseComplete(app, progress, course)).toBe(true);
        expect(isCourseUnlocked(app, progress, app.findCourse("b")!)).toBe(true);
        expect(courseCertificate(app, progress, course)).toMatchObject({ earnedAt: early, stars: 6, maxStars: 6 });
    });

    it("asks for the new levels from whoever finishes later", () => {
        expect(isCourseComplete(app, done(late, "a1", "a2"), course)).toBe(false);
        expect(isCourseComplete(app, done(late, "a1", "a2", "a3"), course)).toBe(true);
    });

    it("never counts an unfinished course or a wholly new one", () => {
        expect(isCourseComplete(app, done(early, "a1"), course)).toBe(false);
        expect(isCourseComplete(app, done(early, "a1", "a2"), app.findCourse("c")!)).toBe(false);
    });

    it("leaves the badge for every course with whoever had every course", () => {
        const earned = (progress: AppProgress) => achievementStates(app, progress)[0]!.earned;
        expect(earned(done(early, "a1", "a2", "b1"))).toBe(true);
        expect(earned(done(late, "a1", "a2", "a3", "b1"))).toBe(false);
        expect(earned(done(early, "a1", "a2"))).toBe(false);
    });

    it("treats an unknown time as long ago", () => {
        expect(countedIds(["a1", "a3"], added, id => (id === "a1" ? 0 : undefined))).toEqual(["a1"]);
    });

    it("lists each added level once", () => {
        const ids = LEVEL_WAVES.flatMap(wave =>
            Object.entries(wave.levels).flatMap(([id, list]) => list.map(level => `${id}:${level}`)),
        );
        expect(new Set(ids).size).toBe(ids.length);
    });
});
