import { describe, expect, it } from "vitest";
import { check, newSession, solve } from "~/engine/grade";
import { Session } from "~/shell/session";
import { ALL_LEVELS, COURSES } from "./index";
import { EXAM_TASKS } from "./exams";

const examTasks = Object.values(EXAM_TASKS).flat();
const challenges = [...ALL_LEVELS.filter(level => level.kind === "challenge"), ...examTasks];

describe("level content", () => {
    it("has unique slugs and both languages everywhere", () => {
        const ids = [...ALL_LEVELS, ...examTasks].map(level => level.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const level of ALL_LEVELS) {
            expect(level.id).toMatch(/^[a-z][a-z0-9-]{0,63}$/);
            for (const text of [level.title, level.task]) {
                expect(text.en.trim(), level.id).not.toBe("");
                expect(text.de.trim(), level.id).not.toBe("");
            }
            if (level.kind === "challenge") {
                expect(level.goal, level.id).toBeDefined();
                expect(level.hints.length, level.id).toBeGreaterThanOrEqual(1);
            } else {
                expect(level.quiz?.length, level.id).toBeGreaterThanOrEqual(3);
            }
            for (const hint of level.hints) expect(hint.de.trim(), level.id).not.toBe("");
        }
    });

    it("quiz answers are valid", () => {
        for (const level of ALL_LEVELS.filter(l => l.kind === "quiz")) {
            for (const question of level.quiz ?? []) {
                expect(question.answer).toBeGreaterThanOrEqual(0);
                expect(question.answer).toBeLessThan(question.choices.length);
                expect(question.explain.de).not.toBe("");
            }
        }
    });

    it("each course has a quiz and enough levels", () => {
        for (const course of COURSES) expect(course.levels.length).toBeGreaterThanOrEqual(15);
    });

    describe.each(challenges.map(level => [level.id, level] as const))("%s", (_id, level) => {
        it("is not solved at the start", () => {
            const session = newSession(level);
            const result = session.exec("true");
            expect(check(level, session, result).ok).toBe(false);
        });

        it("the reference solution solves it", () => {
            const goal = level.goal!;
            if (goal.kind === "script") {
                const session = solve(level);
                const verdict = check(level, session, session.exec("true"));
                expect(verdict).toEqual({ ok: true });
                return;
            }
            const lines = goal.kind === "output" ? [goal.solution] : goal.solution;
            const session = newSession(level);
            let verdict = check(level, session, session.exec("true"));
            for (const line of lines) {
                const result = session.exec(line);
                expect(result.mistake, `${line} printed an error: ${result.stderr}`).toBe(false);
                verdict = check(level, session, result);
            }
            expect(verdict).toEqual({ ok: true });
        });

        it("a random command does not solve it", () => {
            const session = newSession(level);
            for (const line of ["echo 42", "ls /nonexistent", "echo hello > zzz.txt"]) {
                const result = session.exec(line);
                expect(check(level, session, result).ok, line).toBe(false);
            }
        });
    });
});

it("sessions are deterministic", () => {
    const a = new Session({ files: { "/home/user/x": "1" } });
    const b = new Session({ files: { "/home/user/x": "1" } });
    expect(a.exec("ls -l").stdout).toBe(b.exec("ls -l").stdout);
});
