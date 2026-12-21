import { describe, expect, it } from "vitest";

import { defineApp } from "../src/defineApp";
import { demoApp } from "./fixture";

const course = (id: string, levels: string[], extra: object = {}) => ({
    id,
    tier: "beginner" as const,
    title: { en: id, de: id },
    levels: levels.map(level => ({ id: level, title: { en: level, de: level } })),
    ...extra,
});

describe("defineApp", () => {
    it("resolves levels in teaching order and courses with their default requirement", () => {
        expect(demoApp.levels.map(entry => entry.level.id)).toEqual([
            "basics-1",
            "basics-2",
            "basics-3",
            "flows-1",
            "flows-2",
            "orch-1",
            "orch-2",
        ]);
        expect(demoApp.findLevel("flows-2")?.previous?.id).toBe("flows-1");
        expect(demoApp.requiredCourse(demoApp.findCourse("flows")!)?.id).toBe("basics");
        expect(demoApp.requiredCourse(demoApp.findCourse("basics")!)).toBeUndefined();
        expect(demoApp.storageKeys.progress).toBe("demo-mastery-progress");
        expect(demoApp.accountApp).toBe("demo");
        expect(demoApp.xpPerLevel).toBe(10);
    });

    it("refuses configs that would break saves or sync", () => {
        const base = { name: "X", brand: { icon: "bot" as const, palette: "p" } };
        expect(() => defineApp({ ...base, id: "Bad Id", courses: [course("a", ["a-1"])] })).toThrow(/slug/);
        expect(() => defineApp({ ...base, id: "x", courses: [course("a", ["one", "one"])] })).toThrow(/twice/);
        expect(() => defineApp({ ...base, id: "x", courses: [course("a", ["Not_Ok"])] })).toThrow(/level id/);
        expect(() => defineApp({ ...base, id: "x", courses: [course("a", ["a-1"], { requires: "nope" })] })).toThrow(
            /unknown course/,
        );
        expect(() => defineApp({ ...base, id: "x", courses: [] })).toThrow(/at least one course/);
        expect(() => defineApp({ ...base, id: "x", accountApp: "git", courses: [course("a", ["a-1"])] })).toThrow(/git/);
    });

    it("lets an app opt out of account sync", () => {
        const app = defineApp({
            id: "offline",
            name: "Offline",
            accountApp: null,
            brand: { icon: "bot", palette: "p" },
            courses: [course("a", ["a-1"])],
        });
        expect(app.accountApp).toBeNull();
    });

    it("marks the Pro part of a course, its first levels staying free", () => {
        const base = { name: "X", brand: { icon: "bot" as const, palette: "p" } };
        const app = defineApp({
            ...base,
            id: "x",
            courses: [course("free", ["f-1", "f-2"]), course("deep", ["d-1", "d-2", "d-3"])],
            pro: [{ course: "deep", freeLevels: 1 }],
        });
        expect(["f-1", "f-2", "d-1", "d-2", "d-3"].map(app.isProLevel)).toEqual([false, false, false, true, true]);
        expect(app.isProLevel("unknown")).toBe(false);
        expect(app.proFreeLevels("deep")).toBe(1);
        expect(app.proFreeLevels("free")).toBeNull();
        expect(app.isProExam("deep")).toBe(true);
        expect(app.isProExam("free")).toBe(false);
        expect(demoApp.isProLevel("orch-2")).toBe(false);

        const courses = [course("deep", ["d-1", "d-2"])];
        expect(() => defineApp({ ...base, id: "x", courses, pro: [{ course: "nope", freeLevels: 0 }] })).toThrow(
            /unknown course/,
        );
        expect(() => defineApp({ ...base, id: "x", courses, pro: [{ course: "deep", freeLevels: 2 }] })).toThrow(
            /every level free/,
        );
        expect(() => defineApp({ ...base, id: "x", courses, pro: [{ course: "deep", freeLevels: -1 }] })).toThrow(
            /whole number/,
        );
    });
});
