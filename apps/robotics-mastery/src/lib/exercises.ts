import type {
    ArmExercise,
    CircuitExercise,
    DriveExercise,
    FilterExercise,
    FrameExercise,
    MatchExercise,
    NumericPart,
    OrderExercise,
    PidExercise,
    PwmExercise,
    Question,
} from "~/content/types";

import { evaluate, type AngleMode } from "./calc";
import {
    angleDistance,
    complementaryFilter,
    distance,
    divider,
    elbowOf,
    filterMetrics,
    forwardKinematics,
    imuSignals,
    ledCircuit,
    pidMetrics,
    pwmAverage,
    simulateDrive,
    simulatePid,
    transformPoint,
    type DriveSegment,
    type FilterMetrics,
    type Gains,
    type PidMetrics,
    type PidRun,
    type Pose2,
    type Vec2,
} from "./robotics";

/** Pure helpers for the interactive exercises: grading and the stable shuffle. */

/** A small seeded generator, so a level shows the same scrambled order on every render and in tests. */
export function seededRandom(seed: string): () => number {
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i += 1) {
        h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
    }
    let a = h >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** A shuffle that is never the identity (for two or more items), so "already solved" never shows. */
export function shuffled<T>(items: readonly T[], seed: string): T[] {
    if (items.length < 2) return [...items];
    const random = seededRandom(seed);
    for (let attempt = 0; attempt < 20; attempt += 1) {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(random() * (i + 1));
            [copy[i], copy[j]] = [copy[j]!, copy[i]!];
        }
        if (copy.some((item, index) => item !== items[index])) return copy;
    }
    return [...items.slice(1), items[0]!];
}

/* ── Quiz ── */

export function correctIndexes(question: Question): number[] {
    return question.choices.flatMap((choice, index) => (choice.correct ? [index] : []));
}

export function isAnswerCorrect(question: Question, picked: readonly number[]): boolean {
    const right = correctIndexes(question);
    return picked.length === right.length && right.every(index => picked.includes(index));
}

/* ── Order ── */

export function orderCorrect(exercise: OrderExercise, ids: readonly string[]): boolean {
    return ids.length === exercise.items.length && exercise.items.every((item, index) => ids[index] === item.id);
}

/** How many items sit in the right place. */
export function orderPlaced(exercise: OrderExercise, ids: readonly string[]): number {
    return exercise.items.filter((item, index) => ids[index] === item.id).length;
}

/* ── Match ── */

/** `assignment` maps a pair's left id to the right id the learner chose for it. */
export function matchCorrect(exercise: MatchExercise, assignment: Readonly<Record<string, string>>): boolean {
    return exercise.pairs.every(pair => assignment[pair.id] === pair.id);
}

/* ── Numbers ── */

export type NumberInput = { ok: true; value: number } | { ok: false; reason: "empty" | "invalid" };

/**
 * Reads what a learner typed into a number field. With the calculator, any expression the
 * calculator understands is fine ("5/0,02"); without it, only a plain number (dot or comma).
 */
export function readNumber(text: string, allowExpressions: boolean, mode: AngleMode = "deg"): NumberInput {
    const trimmed = text.trim();
    if (!trimmed) return { ok: false, reason: "empty" };
    if (!allowExpressions) {
        const plain = trimmed.replace(/\s/g, "").replace(",", ".");
        if (!/^[-+−]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(plain)) return { ok: false, reason: "invalid" };
        return { ok: true, value: Number(plain.replace("−", "-")) };
    }
    const result = evaluate(trimmed, mode);
    return result.ok ? { ok: true, value: result.value } : { ok: false, reason: "invalid" };
}

export function numericCorrect(part: NumericPart, value: number): boolean {
    return Math.abs(value - part.answer) <= part.tolerance + 1e-9;
}

/* ── Circuits ── */

export interface Check {
    id: string;
    ok: boolean;
}

/** Each requirement of a circuit exercise, met or not, for the chosen resistor value(s). */
export function circuitChecks(exercise: CircuitExercise, resistors: readonly number[]): Check[] {
    const circuit = exercise.circuit;
    if (circuit.type === "divider") {
        const result = divider(circuit.vin, resistors[0]!, resistors[1]!);
        const checks: Check[] = [{ id: "vout", ok: result.vout >= circuit.vout[0] && result.vout <= circuit.vout[1] }];
        if (circuit.maxCurrentMa !== undefined)
            checks.push({ id: "current", ok: result.current * 1000 <= circuit.maxCurrentMa + 1e-9 });
        if (circuit.maxSourceOhms !== undefined)
            checks.push({ id: "source", ok: result.sourceResistance <= circuit.maxSourceOhms + 1e-9 });
        return checks;
    }
    const result = ledCircuit(circuit.supply, circuit.forward, resistors[0]!);
    const ma = result.current * 1000;
    const checks: Check[] = [{ id: "led", ok: ma >= circuit.currentMa[0] - 1e-9 && ma <= circuit.currentMa[1] + 1e-9 }];
    if (circuit.maxPowerW !== undefined) checks.push({ id: "power", ok: result.resistorPower <= circuit.maxPowerW + 1e-9 });
    return checks;
}

export function pwmCorrect(exercise: PwmExercise, dutyPercent: number): boolean {
    const average = pwmAverage(exercise.supply, dutyPercent / 100);
    return average >= exercise.target[0] - 1e-9 && average <= exercise.target[1] + 1e-9;
}

/* ── Frames ── */

export function frameChecks(exercise: FrameExercise, pose: Pose2): Check[] {
    const landed = transformPoint(pose, exercise.point);
    const checks: Check[] = [{ id: "point", ok: distance(landed, exercise.target) <= exercise.tolerance + 1e-9 }];
    if (exercise.heading !== undefined)
        checks.push({ id: "heading", ok: angleDistance(pose.theta, exercise.heading) <= 1 + 1e-9 });
    return checks;
}

/* ── Arms ── */

export function armChecks(exercise: ArmExercise, targetIndex: number, angles: readonly number[]): Check[] {
    const target = exercise.targets[targetIndex]!;
    const { points, heading } = forwardKinematics(exercise.links, angles);
    const tip = points[points.length - 1]!;
    const checks: Check[] = [{ id: "reach", ok: distance(tip, target.point) <= exercise.tolerance + 1e-9 }];
    if (target.elbow) checks.push({ id: "elbow", ok: elbowOf(angles) === target.elbow });
    if (target.heading !== undefined) checks.push({ id: "heading", ok: angleDistance(heading, target.heading) <= 2 });
    if (exercise.limits)
        checks.push({
            id: "limits",
            ok: exercise.limits.every(([low, high], index) => (angles[index] ?? 0) >= low - 1e-9 && (angles[index] ?? 0) <= high + 1e-9),
        });
    return checks;
}

/* ── Differential drive ── */

function insideBox(point: Vec2, box: readonly [number, number, number, number]): boolean {
    return point[0] >= box[0] && point[0] <= box[0] + box[2] && point[1] >= box[1] && point[1] <= box[1] + box[3];
}

export interface DriveResult {
    path: Pose2[];
    end: Pose2;
    checks: Check[];
}

export function driveResult(exercise: DriveExercise, segments: readonly DriveSegment[]): DriveResult {
    const path = simulateDrive(exercise.start, exercise.wheelBase, segments);
    const end = path[path.length - 1]!;
    const checks: Check[] = [
        {
            id: "position",
            ok: distance([end.x, end.y], [exercise.goal.x, exercise.goal.y]) <= exercise.tolerance.position + 1e-9,
        },
        { id: "heading", ok: angleDistance(end.theta, exercise.goal.theta) <= exercise.tolerance.heading + 1e-9 },
    ];
    if (exercise.obstacles?.length)
        checks.push({
            id: "obstacles",
            ok: !path.some(pose => exercise.obstacles!.some(box => insideBox([pose.x, pose.y], box))),
        });
    checks.push({
        id: "speed",
        ok: segments.every(s => Math.abs(s.left) <= exercise.maxSpeed + 1e-9 && Math.abs(s.right) <= exercise.maxSpeed + 1e-9),
    });
    return { path, end, checks };
}

/* ── PID ── */

export interface PidResult {
    run: PidRun;
    metrics: PidMetrics;
    checks: Check[];
}

export function pidResult(exercise: PidExercise, gains: Gains): PidResult {
    const run = simulatePid(exercise.plant, gains, exercise.setpoint, exercise.duration);
    const metrics = pidMetrics(run);
    const { criteria } = exercise;
    const checks: Check[] = [];
    if (criteria.rise !== undefined) checks.push({ id: "rise", ok: metrics.rise <= criteria.rise });
    if (criteria.overshoot !== undefined) checks.push({ id: "overshoot", ok: metrics.overshoot <= criteria.overshoot });
    if (criteria.settling !== undefined) checks.push({ id: "settling", ok: metrics.settling <= criteria.settling });
    if (criteria.steadyError !== undefined)
        checks.push({ id: "steadyError", ok: metrics.steadyError <= criteria.steadyError });
    return { run, metrics, checks };
}

/* ── Complementary filter ── */

export interface FilterResult {
    estimate: number[];
    metrics: FilterMetrics;
    checks: Check[];
}

export function filterResult(exercise: FilterExercise, alpha: number): FilterResult {
    const signals = imuSignals(exercise.imu);
    const estimate = complementaryFilter(signals, alpha);
    const metrics = filterMetrics(signals, estimate);
    return {
        estimate,
        metrics,
        checks: [
            { id: "rms", ok: metrics.rms <= exercise.maxRms },
            { id: "drift", ok: metrics.drift <= exercise.maxDrift },
        ],
    };
}

export const allOk = (checks: readonly Check[]) => checks.every(check => check.ok);
