// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { apiApp } from "~/app.config";
import { drawExam, scoreExam } from "~/components/exam/ExamPage";
import { ALL_LEVELS, COURSES, EXAM_PASS_PERCENT, EXAMS } from "~/content";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

describe("the app config", () => {
    it("is built from the content: same courses, same level ids in the same order", () => {
        expect(apiApp.courses.map(course => course.id)).toEqual(COURSES.map(course => course.id));
        expect(apiApp.levels.map(entry => entry.level.id)).toEqual(ALL_LEVELS.map(entry => entry.level.id));
    });

    it("has an exam for every course, with the pass mark the exam screen shows", () => {
        for (const course of COURSES) {
            const exam = apiApp.exams?.find(entry => entry.course === course.id);
            expect(exam?.passPercent, course.id).toBe(EXAM_PASS_PERCENT);
        }
    });

    it("has a placement question and achievements in both languages", () => {
        expect(apiApp.placement?.questions.length).toBeGreaterThanOrEqual(3);
        for (const achievement of apiApp.achievements ?? []) {
            expect(achievement.title.de.length, achievement.id).toBeGreaterThan(0);
            expect(achievement.description.de.length, achievement.id).toBeGreaterThan(0);
        }
    });
});

describe("translations", () => {
    it("have the same keys and the same placeholders in German and English", () => {
        const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
        expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
        for (const key of Object.keys(en) as (keyof typeof en)[]) {
            expect(placeholders(de[key]), key).toEqual(placeholders(en[key]));
            expect(de[key].trim().length, key).toBeGreaterThan(0);
        }
    });
});

describe("the browser theme colour", () => {
    it("matches the layout and the manifest", () => {
        const layout = readFileSync(path.resolve(__dirname, "../app/layout.tsx"), "utf8");
        const manifest = readFileSync(path.resolve(__dirname, "../app/manifest.ts"), "utf8");
        // gm-void in theme.css is oklch(0.155 0.014 55), which is #110B07.
        expect(layout).toContain('themeColor: "#110B07"');
        expect(manifest).toContain('theme_color: "#110B07"');
    });
});

describe("the exam", () => {
    it("draws one task per slot, worth 100 points together, and a different paper now and then", () => {
        for (const course of COURSES) {
            const exam = EXAMS[course.id as keyof typeof EXAMS];
            const paper = drawExam(exam);
            expect(paper.map(task => task.slot)).toEqual([1, 2, 3, 4, 5]);
            expect(paper.reduce((sum, task) => sum + task.points, 0)).toBe(100);
            const papers = new Set(Array.from({ length: 40 }, () => drawExam(exam).map(task => task.id).join()));
            expect(papers.size, course.id).toBeGreaterThan(1);
        }
    });

    it("scores by the points of the solved tasks and passes at the pass mark", () => {
        const paper = drawExam(EXAMS.beginner);
        const all = Object.fromEntries(paper.map(task => [task.id, true]));
        expect(scoreExam(paper, all).percent).toBe(100);
        expect(scoreExam(paper, {}).percent).toBe(0);
        const missOne = { ...all, [paper[0]!.id]: false };
        expect(scoreExam(paper, missOne).percent).toBe(100 - paper[0]!.points);
        expect(scoreExam(paper, missOne).percent >= EXAM_PASS_PERCENT).toBe(true);
    });
});
