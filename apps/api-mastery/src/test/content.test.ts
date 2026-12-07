import { describe, expect, it } from "vitest";

import { advanced } from "~/content/advanced";
import { EXAMS } from "~/content/exams";
import { pro } from "~/content/pro";
import { beginner } from "~/content/beginner";
import type { CourseDef } from "~/content/types";
import { runSolution } from "~/lib/grade";

const COURSES: CourseDef[] = [beginner, advanced, pro];

describe.each(COURSES)("course $id", course => {
    it("has unique level ids", () => {
        const ids = course.levels.map(level => level.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    for (const level of course.levels) {
        if (level.kind === "quiz") {
            it(`quiz ${level.id}: every question has exactly one correct option`, () => {
                for (const question of level.questions) {
                    expect(question.options.filter(option => option.correct)).toHaveLength(1);
                }
            });
            continue;
        }
        it(`challenge ${level.id}: the reference solution solves it perfectly on both datasets`, () => {
            const onA = runSolution(level, "A");
            expect(onA.grade.done, "objectives on A").not.toContain(false);
            expect(onA.grade.mistakes, "mistakes on A").toBe(0);
            expect(onA.grade.complete, "complete").toBe(true);
            const onB = runSolution(level, "B");
            expect(onB.grade.done, "objectives on B").not.toContain(false);
        });
        it(`challenge ${level.id}: is not solved before anything is sent`, () => {
            const session = runSolution({ ...level, solve: () => undefined }, "A");
            expect(session.grade.solved).toBe(false);
        });
    }
});

describe.each(Object.values(EXAMS))("exam $course", exam => {
    it("has five slots with two variants each, worth 100 points per paper", () => {
        const slots = new Map<number, number>();
        for (const task of exam.pool) slots.set(task.slot, (slots.get(task.slot) ?? 0) + 1);
        expect([...slots.keys()].sort()).toEqual([1, 2, 3, 4, 5]);
        expect([...slots.values()].every(count => count === 2)).toBe(true);
        const bySlot = new Map(exam.pool.map(task => [task.slot, task.points]));
        expect([...bySlot.values()].reduce((sum, points) => sum + points, 0)).toBe(100);
        expect(new Set(exam.pool.map(task => task.id)).size).toBe(exam.pool.length);
    });

    for (const task of exam.pool) {
        it(`task ${task.id}: the reference solution solves it perfectly on both datasets`, () => {
            const onA = runSolution(task, "A");
            expect(onA.grade.done).not.toContain(false);
            expect(onA.grade.mistakes).toBe(0);
            expect(onA.grade.complete).toBe(true);
            expect(runSolution(task, "B").grade.done).not.toContain(false);
        });
        it(`task ${task.id}: is not solved by doing nothing`, () => {
            expect(runSolution({ ...task, solve: () => undefined }, "A").grade.solved).toBe(false);
        });
    }
});
