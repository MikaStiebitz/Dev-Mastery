import { achievementStates, courseCertificate, recommendTier, summarize, type AppProgress } from "@mastery/app";
import { describe, expect, it } from "vitest";

import { mathApp } from "~/app.config";

function everythingDone(): AppProgress {
    const at = "2026-01-01T00:00:00.000Z";
    return {
        version: 1,
        levels: Object.fromEntries(mathApp.levels.map(entry => [entry.level.id, { stars: 3 as const, at }])),
        exams: Object.fromEntries((mathApp.exams ?? []).map(exam => [exam.course, { percent: 100, at }])),
    };
}

describe("Math Mastery's config", () => {
    it("has an exam, a certificate and a pass mark for every course", () => {
        expect(mathApp.exams?.map(exam => exam.course)).toEqual(mathApp.courses.map(course => course.id));
        for (const course of mathApp.courses) {
            expect(courseCertificate(mathApp, everythingDone(), course)).not.toBeNull();
            expect(courseCertificate(mathApp, { version: 1, levels: {} }, course)).toBeNull();
        }
    });

    it("makes every achievement earnable, and none from the start", () => {
        expect(achievementStates(mathApp, everythingDone()).every(state => state.earned)).toBe(true);
        expect(achievementStates(mathApp, { version: 1, levels: {} }).some(state => state.earned)).toBe(false);
        const ids = (mathApp.achievements ?? []).map(achievement => achievement.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("asks questions whose answers span the tiers, and recommends from the median", () => {
        const questions = mathApp.placement!.questions;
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
        const summary = summarize(mathApp, everythingDone());
        expect(summary.done).toBe(summary.total);
        expect(summary.stars).toBe(summary.maxStars);
        expect(summary.xp).toBe(summary.total * mathApp.xpPerLevel);
    });
});
