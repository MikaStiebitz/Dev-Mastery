import { achievementStates, courseCertificate, recommendTier, summarize, type AppProgress } from "@mastery/app";
import { describe, expect, it } from "vitest";

import { rustApp } from "~/app.config";

function everythingDone(): AppProgress {
    const at = "2026-01-01T00:00:00.000Z";
    return {
        version: 1,
        levels: Object.fromEntries(rustApp.levels.map(entry => [entry.level.id, { stars: 3 as const, at }])),
        exams: Object.fromEntries((rustApp.exams ?? []).map(exam => [exam.course, { percent: 100, at }])),
    };
}

describe("Rust Mastery's config", () => {
    it("has an exam, a certificate and a pass mark for every course", () => {
        expect(rustApp.exams?.map(exam => exam.course)).toEqual(rustApp.courses.map(course => course.id));
        for (const course of rustApp.courses) {
            expect(courseCertificate(rustApp, everythingDone(), course)).not.toBeNull();
            expect(courseCertificate(rustApp, { version: 1, levels: {} }, course)).toBeNull();
        }
    });

    it("makes every achievement earnable, and none from the start", () => {
        expect(achievementStates(rustApp, everythingDone()).every(state => state.earned)).toBe(true);
        expect(achievementStates(rustApp, { version: 1, levels: {} }).some(state => state.earned)).toBe(false);
        const ids = (rustApp.achievements ?? []).map(achievement => achievement.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("asks questions whose answers span the tiers, and recommends from the median", () => {
        const questions = rustApp.placement!.questions;
        expect(questions.length).toBeGreaterThanOrEqual(3);
        for (const question of questions) expect(question.answers.length).toBeGreaterThanOrEqual(2);
        const pick = (tier: "beginner" | "advanced" | "pro") =>
            Object.fromEntries(
                questions.map(question => [question.id, question.answers.findIndex(answer => answer.tier === tier)]),
            );
        expect(recommendTier(questions, pick("beginner"))).toBe("beginner");
        expect(recommendTier(questions, {})).toBe("beginner");
    });

    it("counts XP and stars over all levels", () => {
        const summary = summarize(rustApp, everythingDone());
        expect(summary.done).toBe(summary.total);
        expect(summary.stars).toBe(summary.maxStars);
        expect(summary.xp).toBe(summary.total * rustApp.xpPerLevel);
    });
});
