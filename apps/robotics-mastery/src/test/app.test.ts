// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import { SHARE_UI_KEYS } from "@mastery/ui/share/adapter";
import { SHARE_COLOR_TOKENS, hexToRgb, oklchToRgb, readOklchToken } from "@mastery/ui/share/palette";
import { describe, expect, it } from "vitest";

import { roboticsApp } from "~/app.config";
import { drawExam, scoreExam } from "~/components/exam/ExamPage";
import { formulaParts } from "~/components/level/LessonView";
import { niceTicks } from "~/components/widgets/Chart";
import { ALL_LEVELS, COURSES, EXAM_PASS_PERCENT, EXAM_QUESTIONS } from "~/content";
import { evaluate, formatNumber } from "~/lib/calc";
import { driveResult, readNumber, shuffled } from "~/lib/exercises";
import {
    DEFAULT_IMU,
    bridgeState,
    complementaryFilter,
    divider,
    E12_VALUES,
    elbowOf,
    filterMetrics,
    forwardKinematics,
    imuSignals,
    inverseKinematics2,
    inverseKinematics3,
    normalizeAngle,
    pidMetrics,
    simulateDrive,
    simulatePid,
} from "~/lib/robotics";
import { buildCertificateCard, buildProgressCard } from "~/lib/share/buildCards";
import { heroOf, shareText } from "~/lib/share/kinds";
import { SHARE_COLORS } from "~/lib/share/palette";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

const css = readFileSync(path.resolve(__dirname, "../styles/theme.css"), "utf8");
const NOW = "2026-12-07T10:00:00.000Z";

describe("the app config", () => {
    it("is built from the content: same courses, same level ids in the same order", () => {
        expect(roboticsApp.courses.map(course => course.id)).toEqual(COURSES.map(course => course.id));
        expect(roboticsApp.levels.map(entry => entry.level.id)).toEqual(ALL_LEVELS.map(entry => entry.level.id));
    });

    it("has an exam for every course, with the pass mark the exam screen shows", () => {
        for (const course of COURSES) {
            const exam = roboticsApp.exams?.find(entry => entry.course === course.id);
            expect(exam?.passPercent, course.id).toBe(EXAM_PASS_PERCENT);
        }
    });

    it("has a placement question and achievements in both languages", () => {
        expect(roboticsApp.placement?.questions.length).toBeGreaterThanOrEqual(3);
        for (const achievement of roboticsApp.achievements ?? []) {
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

    it("have every key the share dialog reads, and every format hint", () => {
        for (const dictionary of [en, de] as Record<string, string>[]) {
            for (const key of SHARE_UI_KEYS) expect(dictionary[key], key).toBeTruthy();
            for (const format of ["landscape", "square", "story"]) {
                expect(dictionary[`share.format.${format}`]).toBeTruthy();
                expect(dictionary[`share.format.hint.${format}`]).toBeTruthy();
            }
        }
    });
});

describe("share card palette", () => {
    for (const [key, token] of Object.entries(SHARE_COLOR_TOKENS)) {
        it(`${key} matches --color-${token} in theme.css`, () => {
            const expected = oklchToRgb(readOklchToken(css, token));
            const actual = hexToRgb(SHARE_COLORS[key as keyof typeof SHARE_COLORS]);
            actual.forEach((channel, i) => expect(Math.abs(channel - expected[i]!)).toBeLessThanOrEqual(1));
        });
    }

    it("matches the browser theme colour and the manifest", () => {
        const manifest = readFileSync(path.resolve(__dirname, "../app/manifest.ts"), "utf8");
        const layout = readFileSync(path.resolve(__dirname, "../app/layout.tsx"), "utf8");
        expect(layout).toContain(`themeColor: "${SHARE_COLORS.void}"`);
        expect(manifest).toContain(`theme_color: "${SHARE_COLORS.void}"`);
    });
});

describe("share cards", () => {
    const t = (key: string) => (en as Record<string, string>)[key] ?? key;
    const pick = (text: { en: string }) => text.en;
    const done = (ids: string[]) => ({
        version: 1 as const,
        levels: Object.fromEntries(ids.map(id => [id, { stars: 3 as const, at: NOW }])),
    });

    it("the progress card counts levels and stars across the courses", () => {
        const ids = COURSES[0]!.levels.slice(0, 4).map(level => level.id);
        const card = buildProgressCard(done(ids), pick);
        expect(card.levelsDone).toBe(4);
        expect(card.stars).toBe(12);
        expect(card.stations).toHaveLength(COURSES.length);
        expect(card.current).toBe(0);
        const hero = heroOf(card, { t, language: "en" });
        for (const text of [
            hero.kicker,
            hero.title,
            ...(hero.stats ?? []).map(stat => stat.label),
            shareText(card, t),
        ]) {
            expect(text).not.toMatch(/\{\w+\}|^share\./);
        }
    });

    it("a certificate card exists only for a finished and passed course", () => {
        const beginner = COURSES[0]!;
        const ids = beginner.levels.map(level => level.id);
        expect(buildCertificateCard(done(ids), beginner.id, "Ada", pick)).toBeNull();
        const passed = { ...done(ids), exams: { [beginner.id]: { percent: 90, at: NOW } } };
        const card = buildCertificateCard(passed, beginner.id, "Ada", pick)!;
        expect(card.examPercent).toBe(90);
        expect(card.levelsTotal).toBe(beginner.levels.length);
        const hero = heroOf(card, { t, language: "en" });
        expect(hero.subtitle).toBe("Ada");
        expect(shareText(card, t)).toContain("90");
        expect(shareText(card, t)).not.toMatch(/\{\w+\}/);
    });
});

describe("the exam", () => {
    it("draws a different set each attempt from a pool larger than the exam", () => {
        for (const course of COURSES) {
            const first = drawExam(course.exam, "a").map(question => question.id);
            const second = drawExam(course.exam, "b").map(question => question.id);
            expect(first).toHaveLength(EXAM_QUESTIONS);
            expect(new Set(first).size).toBe(EXAM_QUESTIONS);
            expect(first).not.toEqual(second);
        }
    });

    it("scores by share of right answers and passes at the pass mark", () => {
        const questions = drawExam(COURSES[0]!.exam, "x");
        const right = questions.map(question => question.choices.flatMap((choice, i) => (choice.correct ? [i] : [])));
        expect(scoreExam(questions, right).percent).toBe(100);
        expect(
            scoreExam(
                questions,
                questions.map(() => []),
            ).percent,
        ).toBe(0);
        const mostly = right.map((picked, i) => (i < 3 ? [] : picked));
        const score = scoreExam(questions, mostly);
        expect(score.right).toBe(EXAM_QUESTIONS - 3);
        expect(score.percent >= EXAM_PASS_PERCENT).toBe(true);
    });
});

describe("the calculator", () => {
    const value = (input: string, mode: "deg" | "rad" = "deg") => {
        const result = evaluate(input, mode);
        if (!result.ok) throw new Error(`${input}: ${result.error}`);
        return result.value;
    };

    it("follows the usual precedence, with ^ right-associative and unary minus below it", () => {
        expect(value("2 + 3 * 4")).toBe(14);
        expect(value("2^3^2")).toBe(512);
        expect(value("-2^2")).toBe(-4);
        expect(value("(1 + 2) * 3")).toBe(9);
    });

    it("works in degrees or radians, with π and the degree sign", () => {
        expect(value("sin(30)")).toBeCloseTo(0.5, 12);
        expect(value("sin(pi/6)", "rad")).toBeCloseTo(0.5, 12);
        expect(value("cos(60°)", "rad")).toBeCloseTo(0.5, 12);
        expect(value("atan2(4; -3)")).toBeCloseTo(126.8699, 4);
        expect(value("acos(0.375)")).toBeCloseTo(67.9757, 4);
    });

    it("accepts a decimal comma, implicit multiplication and the √ sign", () => {
        expect(value("2,5 * 2")).toBe(5);
        expect(value("2pi", "rad")).toBeCloseTo(2 * Math.PI, 12);
        expect(value("√16 + 2(3)")).toBe(10);
        expect(value("hypot(3; 4)")).toBe(5);
    });

    it("reports errors instead of throwing", () => {
        expect(evaluate("").ok).toBe(false);
        expect(evaluate("2 +").ok).toBe(false);
        expect(evaluate("foo(2)").ok).toBe(false);
        expect(evaluate("sqrt(-1)").ok).toBe(false);
        expect(evaluate("acos(2)").ok).toBe(false);
        expect(evaluate("alert(1)").ok).toBe(false);
    });

    it("does not guess a product from two numbers side by side", () => {
        // "1 000" used to be 1 · 0 = 0 and "3 4" was 12: both graded a slip of the finger as a wrong answer.
        expect(evaluate("1 000")).toEqual({ ok: false, error: "syntax" });
        expect(evaluate("3 4")).toEqual({ ok: false, error: "syntax" });
        expect(value("2 pi", "rad")).toBeCloseTo(2 * Math.PI, 12);
        expect(value("3(4 + 1)")).toBe(15);
    });

    it("asks for two arguments where one decimal comma would swallow them", () => {
        // hypot(3,4) reads as hypot(3.4): an error that says how to separate beats a silent 3.4.
        expect(evaluate("hypot(3,4)")).toMatchObject({ ok: false, error: "args" });
        expect(evaluate("max(3,4)")).toMatchObject({ ok: false, error: "args" });
        expect(evaluate("atan2(3,4)")).toMatchObject({ ok: false, error: "args" });
        expect(value("hypot(3, 4)")).toBe(5);
        expect(value("min(3; 4; 1)")).toBe(1);
    });

    it("says that brackets are missing when a function is written as on paper", () => {
        expect(evaluate("sin 30")).toEqual({ ok: false, error: "paren", detail: "sin" });
        expect(evaluate("2,5 · cos 40")).toMatchObject({ ok: false, error: "paren" });
        expect(evaluate("foo")).toMatchObject({ ok: false, error: "unknown" });
        expect(value("2,5 · cos(40)")).toBeCloseTo(2.5 * Math.cos((40 * Math.PI) / 180), 12);
    });

    it("formats numbers per language", () => {
        expect(formatNumber(1.5, "de")).toBe("1,5");
        expect(formatNumber(1.5, "en")).toBe("1.5");
    });

    it("answer fields take plain numbers, or expressions when allowed", () => {
        expect(readNumber("3,22", false)).toEqual({ ok: true, value: 3.22 });
        expect(readNumber("2*3", false).ok).toBe(false);
        expect(readNumber("2*3", true)).toEqual({ ok: true, value: 6 });
        expect(readNumber("", true)).toEqual({ ok: false, reason: "empty" });
        expect(readNumber(" 50 ", false)).toEqual({ ok: true, value: 50 });
        expect(readNumber("−2,5", false)).toEqual({ ok: true, value: -2.5 });
        expect(readNumber("1e-3", false)).toEqual({ ok: true, value: 0.001 });
        expect(readNumber("abc", false)).toEqual({ ok: false, reason: "invalid" });
        expect(readNumber("1e400", false)).toEqual({ ok: false, reason: "invalid" });
    });

    it("answer fields take the unit along, also with another prefix", () => {
        const read = (text: string, unit: string, expressions = false) => {
            const result = readNumber(text, expressions, "deg", unit);
            if (!result.ok) throw new Error(`${text}: ${result.reason}`);
            return result.value;
        };
        expect(read("50 mA", "mA")).toBe(50);
        expect(read("50mA", "mA")).toBe(50);
        expect(read("0,05 A", "mA")).toBeCloseTo(50, 9);
        expect(read("0.05 a", "mA")).toBeCloseTo(50, 9);
        expect(read("3,22 mV", "mV")).toBeCloseTo(3.22, 9);
        expect(read("99,5 cm", "m")).toBeCloseTo(0.995, 9);
        expect(read("0.88 h", "min")).toBeCloseTo(52.8, 9);
        expect(read("45°", "°")).toBe(45);
        expect(read("93.75 U/min", "rpm")).toBe(93.75);
        expect(read("2.551 Nm", "N·m")).toBe(2.551);
        expect(read("4,7 kΩ", "Ω")).toBeCloseTo(4700, 9);
        expect(read("4k7", "Ω")).toBeCloseTo(4700, 9);
        expect(read("4.7k", "Ω")).toBeCloseTo(4700, 9);
        expect(read("4700 Ohm", "Ω")).toBe(4700);
        expect(read("4k7Ω", "Ω")).toBeCloseTo(4700, 9);
        expect(read("1 MΩ", "Ω")).toBe(1e6);
        expect(read("5/0,02 V", "V", true)).toBeCloseTo(250, 9);
        expect(read("2pi", "m", true)).toBeCloseTo(2 * Math.PI, 12);
    });

    it("answer fields name a unit of the wrong kind instead of grading it", () => {
        expect(readNumber("50 V", false, "deg", "mA")).toEqual({ ok: false, reason: "unit" });
        expect(readNumber("3 s", true, "deg", "m")).toEqual({ ok: false, reason: "unit" });
        // No unit expected, or nothing readable in front of it.
        expect(readNumber("64 V", false)).toEqual({ ok: false, reason: "invalid" });
        expect(readNumber("mA", false, "deg", "mA")).toEqual({ ok: false, reason: "invalid" });
        expect(readNumber("x mA", false, "deg", "mA")).toEqual({ ok: false, reason: "invalid" });
    });
});

describe("the lesson formulas and chart axes", () => {
    it("keeps the spacing of a matrix and lets side-by-side formulas wrap", () => {
        const matrix = "R(θ) = | cos θ  −sin θ |\n       | sin θ   cos θ |";
        expect(formulaParts(`${matrix}\n\nx' = x·cos θ − y·sin θ`)).toEqual([
            { aligned: true, text: matrix },
            { aligned: false, lines: [["x' = x·cos θ − y·sin θ"]] },
        ]);
        expect(formulaParts("U = R · I      I = U / R      R = U / I")).toEqual([
            { aligned: false, lines: [["U = R · I", "I = U / R", "R = U / I"]] },
        ]);
        expect(formulaParts("| x' |       | x |\n| y' | = T · | y |")[0]).toMatchObject({ aligned: true });
        // Absolute-value bars are not a matrix.
        expect(formulaParts("|v| = √(vx² + vy²)        a · b = |a|·|b|·cos φ")[0]).toMatchObject({ aligned: false });
    });

    it("every aligned formula block in the courses stays narrow enough for a phone or scrolls as one piece", () => {
        for (const course of COURSES)
            for (const level of course.levels) {
                if (level.kind !== "lesson") continue;
                for (const block of level.blocks) {
                    if (block.type !== "formula") continue;
                    for (const tex of typeof block.tex === "string" ? [block.tex] : [block.tex.en, block.tex.de]) {
                        for (const part of formulaParts(tex)) {
                            if (part.aligned) continue;
                            // A wrapped line never needs its run of spaces: each chunk is a formula of its own.
                            for (const chunk of part.lines.flat()) expect(chunk, level.id).not.toMatch(/\s{3,}/);
                        }
                    }
                }
            }
    });

    it("puts round numbers on a chart axis", () => {
        expect(niceTicks(0, 1.6)).toEqual([0, 0.5, 1, 1.5]);
        expect(niceTicks(0, 1.93)).toEqual([0, 0.5, 1, 1.5]);
        expect(niceTicks(-60, 60)).toEqual([-50, 0, 50]);
        expect(niceTicks(-22, 22)).toEqual([-20, 0, 20]);
        expect(niceTicks(0, 5.5)).toEqual([0, 2, 4]);
    });
});

describe("the robotics models", () => {
    it("the elbow configuration goes by the sign of θ2, however the angle is written", () => {
        expect(elbowOf([10, -68])).toBe("up");
        expect(elbowOf([10, 292])).toBe("up");
        expect(elbowOf([10, 68])).toBe("down");
        expect(elbowOf([10, -292])).toBe("down");
    });

    it("an obstacle is hit by the robot's body, not only by its centre", () => {
        const level = ALL_LEVELS.find(entry => entry.level.id === "drive-an-arc")!.level;
        if (level.kind !== "exercise" || level.exercise.kind !== "diffdrive")
            throw new Error("drive-an-arc is a drive level");
        const exercise = { ...level.exercise, obstacles: [[0.5, 0.2, 0.3, 0.3]] as const };
        const obstacles = (left: number, right: number, time: number) =>
            driveResult(exercise, [{ left, right, time }]).checks.find(check => check.id === "obstacles")!.ok;
        // Straight along y = 0: the centre passes 0.2 m below the box, the 0.36 m wide body 0.02 m.
        expect(obstacles(0.2, 0.2, 5)).toBe(true);
        // 0.05 m closer and the chassis clips the corner, though the centre still misses the box.
        const closer = { ...exercise, obstacles: [[0.5, 0.15, 0.3, 0.3]] as const };
        expect(
            driveResult(closer, [{ left: 0.2, right: 0.2, time: 5 }]).checks.find(check => check.id === "obstacles")!
                .ok,
        ).toBe(false);
    });

    it("E12 values run from 10 Ω to 1 MΩ without repeats", () => {
        expect(E12_VALUES[0]).toBe(10);
        expect(E12_VALUES.at(-1)).toBe(1_000_000);
        expect(new Set(E12_VALUES).size).toBe(E12_VALUES.length);
    });

    it("a divider halves with equal resistors", () => {
        const result = divider(5, 1000, 1000);
        expect(result.vout).toBeCloseTo(2.5, 12);
        expect(result.current).toBeCloseTo(0.0025, 12);
        expect(result.sourceResistance).toBeCloseTo(500, 9);
    });

    it("an H-bridge names its states, and both switches of a side are a short", () => {
        expect(bridgeState({ hl: true, ll: false, hr: false, lr: true })).toBe("forward");
        expect(bridgeState({ hl: false, ll: true, hr: true, lr: false })).toBe("reverse");
        expect(bridgeState({ hl: false, ll: true, hr: false, lr: true })).toBe("brake");
        expect(bridgeState({ hl: false, ll: false, hr: false, lr: false })).toBe("coast");
        expect(bridgeState({ hl: true, ll: true, hr: false, lr: false })).toBe("short");
        expect(bridgeState({ hl: true, ll: false, hr: false, lr: false })).toBe("partial");
    });

    it("normalizes angles into (−180, 180]", () => {
        expect(normalizeAngle(190)).toBe(-170);
        expect(normalizeAngle(-180)).toBe(180);
        expect(normalizeAngle(720)).toBe(0);
    });

    it("inverse kinematics round-trips through forward kinematics, both elbows", () => {
        for (const target of [
            [2.5, 1],
            [-1, 2],
            [0.6, -1.9],
        ] as const) {
            const ik = inverseKinematics2(2, 1.5, target);
            expect(ik.reachable).toBe(true);
            expect(ik.solutions.map(s => s.elbow).sort()).toEqual(["down", "up"]);
            for (const solution of ik.solutions) {
                const tip = forwardKinematics([2, 1.5], solution.angles).points.at(-1)!;
                expect(tip[0]).toBeCloseTo(target[0], 9);
                expect(tip[1]).toBeCloseTo(target[1], 9);
            }
        }
        expect(inverseKinematics2(2, 1.5, [4, 0]).reachable).toBe(false);
        expect(inverseKinematics2(2, 1.5, [0.2, 0]).reachable).toBe(false);
    });

    it("three-link IK hits the point with the asked tool heading", () => {
        const ik = inverseKinematics3([1.8, 1.4, 0.6], [2.2, 1], -30);
        expect(ik.solutions.length).toBe(2);
        for (const solution of ik.solutions) {
            const fk = forwardKinematics([1.8, 1.4, 0.6], solution.angles);
            expect(fk.points.at(-1)![0]).toBeCloseTo(2.2, 9);
            expect(fk.points.at(-1)![1]).toBeCloseTo(1, 9);
            expect(normalizeAngle(fk.heading)).toBeCloseTo(-30, 9);
        }
    });

    it("a differential drive goes straight, turns on the spot and drives exact arcs", () => {
        const start = { x: 0, y: 0, theta: 0 };
        const straight = simulateDrive(start, 0.3, [{ left: 0.2, right: 0.2, time: 5 }]).at(-1)!;
        expect(straight.x).toBeCloseTo(1, 9);
        expect(straight.y).toBeCloseTo(0, 9);
        const spin = simulateDrive(start, 0.3, [{ left: -0.15, right: 0.15, time: Math.PI / 2 }]).at(-1)!;
        expect(Math.hypot(spin.x, spin.y)).toBeLessThan(1e-9);
        expect(spin.theta).toBeCloseTo(90, 9);
        const arc = simulateDrive(start, 0.3, [{ left: 0.17, right: 0.23, time: Math.PI / 2 / 0.2 }]).at(-1)!;
        expect(arc.x).toBeCloseTo(1, 6);
        expect(arc.y).toBeCloseTo(1, 6);
    });

    it("PID: P alone sags under load, adding I removes the error", () => {
        const plant = { mass: 1, friction: 0.5, load: 5, maxForce: 20 };
        const pd = pidMetrics(simulatePid(plant, { kp: 20, ki: 0, kd: 6 }, 1, 5));
        expect(pd.steadyError).toBeCloseTo(0.25, 2);
        const pid = pidMetrics(simulatePid(plant, { kp: 25, ki: 15, kd: 8 }, 1, 5));
        expect(pid.steadyError).toBeLessThan(0.01);
    });

    it("complementary filter: the blend beats both pure sensors", () => {
        const signals = imuSignals(DEFAULT_IMU);
        const rms = (alpha: number) => filterMetrics(signals, complementaryFilter(signals, alpha)).rms;
        expect(rms(0.95)).toBeLessThan(rms(0));
        expect(rms(0.95)).toBeLessThan(rms(1));
        expect(imuSignals(DEFAULT_IMU).accel).toEqual(signals.accel);
    });
});

describe("shuffling", () => {
    it("is deterministic per seed and never returns the identity", () => {
        const items = ["a", "b", "c", "d", "e"];
        expect(shuffled(items, "s")).toEqual(shuffled(items, "s"));
        for (const seed of ["1", "2", "3", "4", "5", "6", "7", "8"]) expect(shuffled(items, seed)).not.toEqual(items);
    });
});
