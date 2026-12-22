import { describe, expect, it } from "vitest";

import { ALL_LEVELS, COURSES, EXAM_QUESTIONS, type Exercise, type Question } from "~/content";
import {
    allOk,
    armChecks,
    circuitChecks,
    correctIndexes,
    driveResult,
    filterResult,
    frameChecks,
    matchCorrect,
    numericCorrect,
    orderCorrect,
    pidResult,
    pwmCorrect,
    shuffled,
} from "~/lib/exercises";
import { DEG, E12_VALUES, adcReading, divider, forwardKinematics, jacobian2, ledCircuit, transformPoint, type Vec2 } from "~/lib/robotics";

import { DRIVE_REFERENCES, armAnswer, circuitAnswer } from "./solutions";

const SLUG = /^[a-z][a-z0-9-]{0,63}$/;

/** Every `{ en, de }` pair found anywhere in a value, with where it was found. */
function localizedTexts(value: unknown, path = "content"): { path: string; en: unknown; de: unknown }[] {
    if (typeof value !== "object" || value === null) return [];
    const record = value as Record<string, unknown>;
    if ("en" in record || "de" in record) {
        if (Object.keys(record).every(key => key === "en" || key === "de")) {
            return [{ path, en: record.en, de: record.de }];
        }
    }
    return Object.entries(record).flatMap(([key, inner]) => localizedTexts(inner, `${path}.${key}`));
}

function checkQuestion(question: Question, where: string) {
    expect(question.id, where).toMatch(SLUG);
    expect(question.choices.length, `${where}: 3 to 5 choices`).toBeGreaterThanOrEqual(3);
    expect(question.choices.length, `${where}: 3 to 5 choices`).toBeLessThanOrEqual(5);
    const right = correctIndexes(question).length;
    if (question.multiple) expect(right, `${where}: multiple needs 2+ correct`).toBeGreaterThanOrEqual(2);
    else expect(right, `${where}: exactly one correct`).toBe(1);
    expect(right, `${where}: not everything is correct`).toBeLessThan(question.choices.length);
}

function checkExercise(exercise: Exercise, where: string) {
    switch (exercise.kind) {
        case "numeric": {
            expect(exercise.parts.length, `${where}: 1 to 8 parts`).toBeGreaterThanOrEqual(1);
            expect(exercise.parts.length, `${where}: 1 to 8 parts`).toBeLessThanOrEqual(8);
            expect(new Set(exercise.parts.map(part => part.id)).size, where).toBe(exercise.parts.length);
            for (const part of exercise.parts) {
                expect(part.tolerance, `${where}.${part.id}: tolerance`).toBeGreaterThan(0);
                expect(Number.isFinite(part.answer), `${where}.${part.id}`).toBe(true);
            }
            break;
        }
        case "circuit": {
            const answer = circuitAnswer(exercise);
            expect(answer, `${where}: some E12 choice solves it`).toBeDefined();
            const start = exercise.circuit.type === "divider" ? [...exercise.circuit.start] : [exercise.circuit.start];
            for (const value of start) expect(E12_VALUES, `${where}: start is an E12 value`).toContain(value);
            expect(allOk(circuitChecks(exercise, start)), `${where}: the start is not already right`).toBe(false);
            break;
        }
        case "pwm": {
            const duties = Array.from({ length: 101 }, (_, duty) => duty).filter(duty => pwmCorrect(exercise, duty));
            expect(duties.length, `${where}: a whole-percent duty works`).toBeGreaterThan(0);
            expect(pwmCorrect(exercise, 20), `${where}: the slider's start (20 %) is wrong`).toBe(false);
            break;
        }
        case "hbridge": {
            expect(exercise.goals.length, where).toBeGreaterThanOrEqual(2);
            expect(exercise.goals[0], `${where}: the start (all open, coast) is not the first goal`).not.toBe("coast");
            break;
        }
        case "frame": {
            const theta = exercise.heading ?? 0;
            const rotated = transformPoint({ x: 0, y: 0, theta }, exercise.point);
            const pose = { x: exercise.target[0] - rotated[0], y: exercise.target[1] - rotated[1], theta };
            expect(allOk(frameChecks(exercise, pose)), `${where}: the worked solution passes`).toBe(true);
            // The sliders move x and y in steps of 0.5 between −4 and 8, θ in steps of 5°.
            for (const value of [pose.x, pose.y]) {
                expect(Math.abs(value * 2 - Math.round(value * 2)), `${where}: on the slider grid`).toBeLessThan(1e-9);
                expect(value).toBeGreaterThanOrEqual(-4);
                expect(value).toBeLessThanOrEqual(8);
            }
            expect(theta % 5, `${where}: θ on the slider grid`).toBe(0);
            expect(allOk(frameChecks(exercise, exercise.start)), `${where}: the start is not already right`).toBe(false);
            break;
        }
        case "arm": {
            expect([2, 3]).toContain(exercise.links.length);
            if (exercise.links.length === 3) expect(exercise.input, `${where}: three links are typed`).toBe("angles");
            exercise.targets.forEach((target, index) => {
                if (exercise.links.length === 3) expect(target.heading, `${where}: a three-link target has a heading`).toBeDefined();
                expect(armAnswer(exercise, index), `${where}: target ${index} is solvable`).toBeDefined();
                // The arm's start (45°, 30°, …) does not already solve it.
                const start = exercise.links.map((_, i) => (i === 0 ? 45 : 30));
                expect(allOk(armChecks(exercise, index, start)), `${where}: target ${index} not solved at the start`).toBe(false);
            });
            break;
        }
        case "diffdrive": {
            const reference = DRIVE_REFERENCES[where];
            expect(reference, `${where}: the test has a reference program`).toBeDefined();
            expect(reference!.length).toBeLessThanOrEqual(exercise.maxSegments);
            expect(allOk(driveResult(exercise, reference!).checks), `${where}: the reference program passes`).toBe(true);
            if (exercise.obstacles?.length) {
                // Driving straight ahead first (the obvious plan) runs into the obstacle.
                const straight = driveResult(exercise, [{ left: 0.2, right: 0.2, time: 5 }]);
                expect(straight.checks.find(check => check.id === "obstacles")?.ok, `${where}: the obstacle is in the way`).toBe(false);
            }
            break;
        }
        case "pid": {
            expect(allOk(pidResult(exercise, exercise.reference).checks), `${where}: the reference tuning passes`).toBe(true);
            expect(allOk(pidResult(exercise, exercise.start).checks), `${where}: the start does not`).toBe(false);
            for (const term of ["kp", "ki", "kd"] as const) {
                if (!exercise.terms.includes(term))
                    expect(exercise.reference[term], `${where}: a locked gain keeps its start value`).toBe(exercise.start[term]);
            }
            break;
        }
        case "filter": {
            expect(allOk(filterResult(exercise, exercise.reference).checks), `${where}: the reference α passes`).toBe(true);
            expect(allOk(filterResult(exercise, exercise.start).checks), `${where}: the start α does not`).toBe(false);
            expect(allOk(filterResult(exercise, 1).checks), `${where}: the pure gyro does not`).toBe(false);
            expect(allOk(filterResult(exercise, 0).checks), `${where}: the pure accelerometer does not`).toBe(false);
            break;
        }
        case "order": {
            expect(exercise.items.length, `${where}: 4 to 8 items`).toBeGreaterThanOrEqual(4);
            expect(exercise.items.length, `${where}: 4 to 8 items`).toBeLessThanOrEqual(8);
            const ids = exercise.items.map(item => item.id);
            expect(new Set(ids).size, where).toBe(ids.length);
            expect(orderCorrect(exercise, ids), where).toBe(true);
            expect(orderCorrect(exercise, shuffled(ids, where)), `${where}: the shuffle is not solved`).toBe(false);
            break;
        }
        case "match": {
            expect(exercise.pairs.length, `${where}: 4 to 6 pairs`).toBeGreaterThanOrEqual(4);
            expect(exercise.pairs.length, `${where}: 4 to 6 pairs`).toBeLessThanOrEqual(6);
            expect(new Set(exercise.pairs.map(pair => pair.right.en)).size, `${where}: right sides differ`).toBe(exercise.pairs.length);
            expect(matchCorrect(exercise, Object.fromEntries(exercise.pairs.map(pair => [pair.id, pair.id]))), where).toBe(true);
            break;
        }
    }
}

describe.each(COURSES.map(course => [course.id, course] as const))("course %s", (_id, course) => {
    it("has an id equal to its tier and a sensible size", () => {
        expect(course.id).toBe(course.tier);
        expect(course.levels.length).toBeGreaterThanOrEqual(12);
        expect(course.levels.length).toBeLessThanOrEqual(26);
    });

    it("has de and en for every string, and no untranslated copies of prose", () => {
        const texts = localizedTexts(course);
        expect(texts.length).toBeGreaterThan(100);
        for (const text of texts) {
            expect(typeof text.en === "string" && text.en.trim().length > 0, `${text.path}.en`).toBe(true);
            expect(typeof text.de === "string" && text.de.trim().length > 0, `${text.path}.de`).toBe(true);
            if (typeof text.en === "string" && text.en.length > 60) {
                expect(text.de, `${text.path}: German is a copy of the English`).not.toBe(text.en);
            }
        }
    });

    it("has unique, well-formed level ids and a mix of level kinds", () => {
        const ids = course.levels.map(level => level.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(SLUG);
        const kinds = new Set(course.levels.map(level => (level.kind === "exercise" ? level.exercise.kind : level.kind)));
        expect(kinds.has("lesson")).toBe(true);
        expect(kinds.has("quiz")).toBe(true);
        expect(kinds.size).toBeGreaterThanOrEqual(5);
    });

    it("never has more than two lessons in a row", () => {
        let run = 0;
        for (const level of course.levels) {
            run = level.kind === "lesson" ? run + 1 : 0;
            expect(run, `${level.id}: three lessons in a row`).toBeLessThanOrEqual(2);
        }
    });

    for (const level of course.levels) {
        it(`level ${level.id} is complete`, () => {
            const where = level.id;
            if (level.kind === "lesson") {
                expect(level.blocks.length, where).toBeGreaterThanOrEqual(4);
                expect(level.takeaways.length, where).toBeGreaterThanOrEqual(2);
                expect(level.takeaways.length, where).toBeLessThanOrEqual(5);
                for (const block of level.blocks) {
                    if (block.type === "links") for (const link of block.items) expect(link.href, where).toMatch(/^https:\/\//);
                }
            } else if (level.kind === "quiz") {
                expect(level.questions.length, where).toBeGreaterThanOrEqual(5);
                expect(level.questions.length, where).toBeLessThanOrEqual(8);
                expect(new Set(level.questions.map(question => question.id)).size, where).toBe(level.questions.length);
                level.questions.forEach(question => checkQuestion(question, `${where}.${question.id}`));
            } else {
                checkExercise(level.exercise, where);
            }
        });
    }

    it("has an exam pool of at least 15 valid questions", () => {
        expect(course.exam.length).toBeGreaterThanOrEqual(Math.max(15, EXAM_QUESTIONS));
        expect(new Set(course.exam.map(question => question.id)).size).toBe(course.exam.length);
        course.exam.forEach(question => checkQuestion(question, `exam.${question.id}`));
    });
});

describe("across the app", () => {
    it("never repeats a level id between courses", () => {
        const ids = ALL_LEVELS.map(entry => entry.level.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("has the three courses in teaching order", () => {
        expect(COURSES.map(course => course.id)).toEqual(["beginner", "advanced", "pro"]);
    });

    it("has a demo in a lesson for every widget the lessons can embed", () => {
        const used = new Set(
            ALL_LEVELS.flatMap(entry => (entry.level.kind === "lesson" ? entry.level.blocks : [])).flatMap(block =>
                block.type === "demo" ? [block.demo] : [],
            ),
        );
        for (const demo of ["ohm", "divider", "led", "pwm", "hbridge", "adc", "unit-circle", "frame", "arm-fk", "arm-ik", "diffdrive", "pid", "filter"])
            expect(used.has(demo as never), demo).toBe(true);
    });
});

/**
 * The numbers in the numeric exercises are typed in by hand. These recompute the ones that come from
 * the app's own models, so a typo in an answer cannot slip through.
 */
describe("worked answers agree with the maths", () => {
    const part = (levelId: string, partId: string) => {
        const level = ALL_LEVELS.find(entry => entry.level.id === levelId)?.level;
        if (level?.kind !== "exercise" || level.exercise.kind !== "numeric") throw new Error(`${levelId} is not numeric`);
        const found = level.exercise.parts.find(p => p.id === partId);
        if (!found) throw new Error(`${levelId}.${partId} missing`);
        return found;
    };
    const near = (levelId: string, partId: string, value: number) => {
        const p = part(levelId, partId);
        expect(Math.abs(p.answer - value), `${levelId}.${partId}: ${p.answer} vs ${value}`).toBeLessThanOrEqual(p.tolerance / 2);
    };

    it("electronics", () => {
        expect(divider(5, 1200, 2200).vout).toBeCloseTo(3.235, 3);
        expect(ledCircuit(5, 2, 220).current * 1000).toBeCloseTo(13.64, 2);
        expect(adcReading(1.65, 3.3, 10)).toBe(512);
        near("adc-readings", "half", adcReading(1.65, 3.3, 10));
        near("adc-readings", "steps", (3.3 / 1024) * 1000);
        near("adc-readings", "back", (300 * 3.3) / 1024);
    });

    it("trigonometry and rotations", () => {
        near("trig-practice", "x", 2.5 * Math.cos(40 * DEG));
        near("trig-practice", "y", 2.5 * Math.sin(40 * DEG));
        near("trig-practice", "theta", Math.atan2(4, -3) / DEG);
        const rot = (p: Vec2, deg: number) => transformPoint({ x: 0, y: 0, theta: deg }, p);
        near("rotate-points", "a-x", rot([2, 0], 30)[0]);
        near("rotate-points", "a-y", rot([2, 0], 30)[1]);
        near("rotate-points", "b-x", rot([1, 2], 90)[0]);
        near("rotate-points", "b-y", rot([1, 2], 90)[1]);
        near("rotate-points", "c-x", rot([3, 1], -45)[0]);
        near("rotate-points", "c-y", rot([3, 1], -45)[1]);
    });

    it("frames and forward kinematics", () => {
        const a = transformPoint({ x: 2, y: 1, theta: 90 }, [1.5, 0]);
        const b = transformPoint({ x: 4, y: -1, theta: 30 }, [2, 0.5]);
        near("sensor-to-world", "a-x", a[0]);
        near("sensor-to-world", "a-y", a[1]);
        near("sensor-to-world", "b-x", b[0]);
        near("sensor-to-world", "b-y", b[1]);
        const { points } = forwardKinematics([2, 1.5], [30, 45]);
        near("fk-practice", "elbow-x", points[1]![0]);
        near("fk-practice", "elbow-y", points[1]![1]);
        near("fk-practice", "tip-x", points[2]![0]);
        near("fk-practice", "tip-y", points[2]![1]);
    });

    it("the Jacobian", () => {
        const j = jacobian2(2, 1.5, [30, 60]);
        near("jacobian-practice", "j11", j[0][0]);
        near("jacobian-practice", "j12", j[0][1]);
        near("jacobian-practice", "j21", j[1][0]);
        near("jacobian-practice", "j22", j[1][1]);
        near("jacobian-practice", "vx", j[0][0] * 0.5);
        near("jacobian-practice", "vy", j[1][0] * 0.5);
        near("jacobian-practice", "det", j[0][0] * j[1][1] - j[0][1] * j[1][0]);
    });

    it("trajectories and torque", () => {
        near("trapezoid-profile", "tacc", 30 / 60);
        near("trapezoid-profile", "sacc", 30 ** 2 / (2 * 60));
        near("trapezoid-profile", "total", 2 * 0.5 + (90 - 2 * 7.5) / 30);
        near("trapezoid-profile", "a3", (-2 * 90) / 2 ** 3);
        near("trapezoid-profile", "vpeak", (1.5 * 90) / 2);
        const torque = 0.3 * 9.81 * 0.2 + 0.5 * 9.81 * 0.4;
        near("torque-practice", "torque", torque);
        near("torque-practice", "ratio", Math.ceil(torque / (0.05 * 0.8)));
        near("torque-practice", "rpm", 6000 / Math.ceil(torque / (0.05 * 0.8)));
        // "Round up to a whole number": the unrounded ratio is not accepted.
        expect(numericCorrect(part("torque-practice", "ratio"), torque / (0.05 * 0.8))).toBe(false);
    });
});
