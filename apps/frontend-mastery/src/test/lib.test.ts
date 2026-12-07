// @vitest-environment node
import { describe, expect, it } from "vitest";

import { COURSES, EXAM_CAPSTONES } from "~/content";
import { contrastRatio, fluidClamp, judgeContrast, parseHex } from "~/lib/color";
import { drawExam, EXAM_LEVEL_COUNT, isExamCourse, examPercent, shuffle, taskCount } from "~/lib/exam";
import { battleStars } from "~/lib/scene";
import { BATTLE_STARS } from "~/content/types";

describe("colour maths", () => {
    it("reads hex in three and six digits", () => {
        expect(parseHex("#fff")).toEqual([255, 255, 255]);
        expect(parseHex("1a2b3c")).toEqual([26, 43, 60]);
        expect(parseHex("#12")).toBeNull();
        expect(parseHex("red")).toBeNull();
    });

    it("gets the WCAG ratio of black on white, 21:1", () => {
        expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
        expect(contrastRatio([255, 255, 255], [255, 255, 255])).toBeCloseTo(1, 5);
    });

    it("judges AA at 4.5 and never rounds a near miss up", () => {
        // #767676 on white is the well-known 4.54:1 grey that just passes; #777 is 4.48:1 and fails.
        expect(judgeContrast(contrastRatio(parseHex("#767676")!, [255, 255, 255])).aa).toBe(true);
        expect(judgeContrast(contrastRatio(parseHex("#777777")!, [255, 255, 255])).aa).toBe(false);
        expect(judgeContrast(4.49).aa).toBe(false);
        expect(judgeContrast(7).aaa).toBe(true);
    });

    it("writes clamp() that hits the two sizes at the two widths", () => {
        expect(fluidClamp(16, 24, 320, 1200)).toBe("clamp(1rem, 0.818rem + 0.909vw, 1.5rem)");
        expect(fluidClamp(16, 24, 1200, 320)).toBeNull();
        expect(fluidClamp(24, 16, 320, 1200)).toBeNull();
        expect(fluidClamp(Number.NaN, 24, 320, 1200)).toBeNull();
    });
});

describe("the final exam", () => {
    it("draws every capstone and a few levels of the course, levels in teaching order", () => {
        for (const course of COURSES) {
            if (!isExamCourse(course.id)) continue;
            const paper = drawExam(course.id);
            const capstones = EXAM_CAPSTONES[course.id];
            expect(paper.length).toBe(EXAM_LEVEL_COUNT + capstones.length);
            expect(paper.slice(-capstones.length).map(item => item.id)).toEqual(capstones.map(item => item.id));
            const drawn = paper
                .slice(0, EXAM_LEVEL_COUNT)
                .map(item => course.levels.findIndex(level => level.id === item.id));
            expect(drawn.every(index => index >= 0)).toBe(true);
            expect([...drawn].sort((a, b) => a - b)).toEqual(drawn);
            expect(paper.every(item => item.engine === course.engine)).toBe(true);
        }
    });

    it("shuffles without losing or repeating anything, and a pinned random gives a pinned paper", () => {
        const items = [1, 2, 3, 4, 5, 6, 7, 8];
        expect([...shuffle(items)].sort()).toEqual(items);
        const pinned = () => 0.25;
        expect(shuffle(items, pinned)).toEqual(shuffle(items, pinned));
    });

    it("scores tasks passed out of all tasks", () => {
        const paper = drawExam("css-basics");
        const total = taskCount(paper);
        expect(examPercent(paper, new Set())).toBe(0);
        const all = new Set(paper.flatMap(item => item.tasks.map(task => `${item.id}/${task.id}`)));
        expect(examPercent(paper, all)).toBe(100);
        const first = paper[0]!;
        const one = new Set([`${first.id}/${first.tasks[0]!.id}`]);
        expect(examPercent(paper, one)).toBe(Math.round((1 / total) * 100));
    });
});

describe("battle stars", () => {
    it("follows the match, and the top star also needs a solution within par", () => {
        expect(battleStars(89.9, 100, 200, BATTLE_STARS)).toBe(0);
        expect(battleStars(90, 100, 200, BATTLE_STARS)).toBe(1);
        expect(battleStars(96, 100, 200, BATTLE_STARS)).toBe(2);
        expect(battleStars(99.5, 200, 200, BATTLE_STARS)).toBe(3);
        expect(battleStars(99.5, 201, 200, BATTLE_STARS)).toBe(2);
    });
});
