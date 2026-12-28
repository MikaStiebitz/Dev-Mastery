import { slashAsPoint } from "@mastery/i18n/numbers";

import type {
    ArmExercise,
    AstarExercise,
    CircuitExercise,
    DriveExercise,
    FilterExercise,
    FrameExercise,
    GridCell,
    MatchExercise,
    NumericPart,
    OrderExercise,
    PidExercise,
    PwmExercise,
    Question,
} from "~/content/types";

import { evaluate, plainInput, type AngleMode } from "./calc";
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

export type NumberInput =
    /** `alt` is a second reading: "۵/۲" is 5.2, and may also be the calculation 5 / 2. */
    { ok: true; value: number; alt?: number } | { ok: false; reason: "empty" | "invalid" | "unit" };

/**
 * Unit spellings a learner may type after a number, as [quantity, factor to the base unit].
 * "50 mA", "0,05 A" and "50" are then the same answer in a field that asks for mA.
 */
const UNITS: Record<string, readonly [string, number]> = {
    A: ["current", 1],
    mA: ["current", 1e-3],
    µA: ["current", 1e-6],
    V: ["voltage", 1],
    mV: ["voltage", 1e-3],
    kV: ["voltage", 1e3],
    W: ["power", 1],
    mW: ["power", 1e-3],
    kW: ["power", 1e3],
    Ω: ["resistance", 1],
    mΩ: ["resistance", 1e-3],
    kΩ: ["resistance", 1e3],
    MΩ: ["resistance", 1e6],
    ohm: ["resistance", 1],
    Ohm: ["resistance", 1],
    kOhm: ["resistance", 1e3],
    MOhm: ["resistance", 1e6],
    C: ["charge", 1],
    mC: ["charge", 1e-3],
    µC: ["charge", 1e-6],
    uC: ["charge", 1e-6],
    nC: ["charge", 1e-9],
    Hz: ["frequency", 1],
    kHz: ["frequency", 1e3],
    MHz: ["frequency", 1e6],
    m: ["length", 1],
    mm: ["length", 1e-3],
    cm: ["length", 1e-2],
    km: ["length", 1e3],
    s: ["time", 1],
    ms: ["time", 1e-3],
    min: ["time", 60],
    h: ["time", 3600],
    "°": ["angle", 1],
    deg: ["angle", 1],
    Grad: ["angle", 1],
    rad: ["angle", 180 / Math.PI],
    "m/s": ["speed", 1],
    "cm/s": ["speed", 1e-2],
    "mm/s": ["speed", 1e-3],
    "km/h": ["speed", 1 / 3.6],
    "N·m": ["torque", 1],
    "N*m": ["torque", 1],
    "N m": ["torque", 1],
    Nm: ["torque", 1],
    rpm: ["rotation", 1],
    "U/min": ["rotation", 1],
    "1/min": ["rotation", 1],
    "°/s": ["angular speed", 1],
    "deg/s": ["angular speed", 1],
    "rad/s": ["angular speed", 180 / Math.PI],
    "°/s³": ["angular jerk", 1],
    "°/s^3": ["angular jerk", 1],
    "deg/s³": ["angular jerk", 1],
    "deg/s^3": ["angular jerk", 1],
};

/**
 * The same units as learners write them in the other languages ("90 derece", "4,7 kohmios", "۲۰ میلی‌آمپر").
 * Persian words stand without the zero-width joint, which `plainInput` takes out of what was typed.
 */
const UNIT_WORDS: Record<string, readonly string[]> = {
    A: ["آمپر", "एम्पियर", "ऐम्पियर"],
    mA: ["میلیآمپر", "میلی آمپر", "मिलीएम्पियर", "मिली एम्पियर"],
    V: ["ولت", "वोल्ट"],
    mV: ["میلیولت", "میلی ولت", "मिलीवोल्ट"],
    W: ["وات", "वाट"],
    Ω: ["ohms", "ohmio", "ohmios", "اهم", "ओम", "ओह्म"],
    kΩ: ["kohms", "kohmios", "کیلواهم", "کیلو اهم", "किलोओम", "किलोओह्म"],
    MΩ: ["مگااهم", "مگا اهم", "मेगाओम", "मेगाओह्म"],
    m: ["متر", "मीटर"],
    mC: ["میلیکولن", "میلی کولن", "मिलीकूलॉम"],
    µC: ["میکروکولن", "میکرو کولن", "माइक्रोकूलॉम"],
    Hz: ["hertz", "hercios", "هرتز", "हर्ट्ज़", "हर्ट्ज"],
    kHz: ["کیلوهرتز", "کیلو هرتز", "किलोहर्ट्ज़", "किलोहर्ट्ज"],
    cm: ["سانتیمتر", "سانتی متر", "सेमी", "सेंटीमीटर"],
    mm: ["میلیمتر", "میلی متر", "मिमी", "मिलीमीटर"],
    s: ["sn", "ثانیه", "सेकंड"],
    ms: ["میلیثانیه", "میلی ثانیه", "मिलीसेकंड"],
    min: ["dk", "دقیقه", "मिनट"],
    h: ["sa", "ساعت", "घंटे", "घंटा"],
    "°": ["grado", "grados", "grau", "graus", "derece", "درجه", "डिग्री"],
    "m/s": ["m/sn", "متر بر ثانیه", "मी/से"],
    "cm/s": ["cm/sn", "سانتیمتر بر ثانیه", "सेमी/से"],
    "mm/s": ["mm/sn", "میلیمتر بر ثانیه", "मिमी/से"],
    "N·m": ["نیوتن متر", "نیوتنمتر", "न्यूटन मीटर"],
    rpm: ["r/min", "rev/min", "dev/dk", "d/dk", "دور بر دقیقه", "دور در دقیقه"],
    "°/s": ["°/sn", "derece/sn", "grados/s", "graus/s", "درجه بر ثانیه", "डिग्री/से"],
    "rad/s": ["rad/sn", "رادیان بر ثانیه"],
};
for (const [symbol, words] of Object.entries(UNIT_WORDS)) for (const word of words) UNITS[word] = UNITS[symbol]!;

const UNIT_NAMES = Object.keys(UNITS).sort((a, b) => b.length - a.length);

/** Lower-case spellings that name exactly one unit ("ma" is mA; "mω" could be milli or mega, so it is left out). */
const UNITS_ANY_CASE = (() => {
    const seen = new Map<string, string | null>();
    for (const name of UNIT_NAMES) {
        const lower = name.toLowerCase();
        seen.set(lower, seen.has(lower) ? null : name);
    }
    return seen;
})();

/** Splits "50 mA" into the number text and the unit; null when the text does not end in a known unit. */
function splitUnit(text: string): { rest: string; unit: string } | null {
    const clean = text.replace(/\u03bc/g, "\u00b5").replace(/\u2126/g, "\u03a9");
    for (const exact of [true, false]) {
        for (const name of UNIT_NAMES) {
            if (clean.length <= name.length) continue;
            const tail = clean.slice(-name.length);
            const unit = exact ? (tail === name ? name : null) : (UNITS_ANY_CASE.get(tail.toLowerCase()) ?? null);
            if (unit !== name) continue;
            const rest = clean.slice(0, -name.length);
            // The unit has to follow a number or a closing bracket: "2pi" does not end in a unit.
            if (/[\d.,)\s]$/.test(rest) && rest.trim()) return { rest: rest.trim(), unit: name };
        }
    }
    return null;
}

function readBare(text: string, allowExpressions: boolean, mode: AngleMode): number | null {
    if (!allowExpressions) {
        const plain = text.replace(/\s/g, "").replace(",", ".").replace(/[−–]/g, "-");
        if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(plain)) return null;
        // "1e400" is Infinity: not a number anyone means, so it is unreadable rather than wrong.
        return Number.isFinite(Number(plain)) ? Number(plain) : null;
    }
    const result = evaluate(text, mode);
    return result.ok ? result.value : null;
}

/**
 * Reads what a learner typed into a number field. With the calculator, any expression the
 * calculator understands is fine ("5/0,02"); without it, only a plain number (dot or comma, in the
 * digits of any keyboard: "۱۲٫۵").
 *
 * `unit` is the unit the field asks for. The learner may leave it out or type it, also with
 * another prefix: a field in mA takes "50", "50 mA" and "0,05 A". A unit for a different
 * quantity ("50 V") is reported as `unit`, so the field can say what it expects.
 *
 * One number with a Persian slash in it ("۳/۲۲") is the decimal; inside a longer calculation, and with
 * spaces around it ("۵ / ۲۲۰"), the slash divides.
 */
export function readNumber(
    text: string,
    allowExpressions: boolean,
    mode: AngleMode = "deg",
    unit?: string,
): NumberInput {
    const pointed = slashAsPoint(text);
    // "۱ ۲/۵" is a mixed number, not 12.5
    if (pointed !== text && !/[\u06f0-\u06f9]\s+[\u06f0-\u06f9]/.test(text)) {
        const decimal = readNumber(pointed, false, mode, unit);
        if (!allowExpressions) return decimal;
        if (decimal.ok) {
            const quotient = readNumber(plainInput(text), true, mode, unit);
            return quotient.ok ? { ...decimal, alt: quotient.value } : decimal;
        }
    }
    const trimmed = plainInput(text).trim();
    if (!trimmed) return { ok: false, reason: "empty" };
    const bare = readBare(trimmed, allowExpressions, mode);
    if (bare !== null) return { ok: true, value: bare };
    const expected = unit ? UNITS[unit] : undefined;
    if (!expected) return { ok: false, reason: "invalid" };
    if (expected[0] === "resistance") {
        // Resistor shorthand: 4k7 = 4.7 kΩ, 4.7k, 1M, 220R, also with the Ω after it ("4k7Ω").
        const short = trimmed
            .replace(/\s/g, "")
            .replace(/(Ω|\u2126|ohm)$/i, "")
            .match(/^(\d+)([kKMR])(\d*)$|^(\d+[.,]?\d*)([kKM])$/);
        if (short) {
            const letter = (short[2] ?? short[5])!;
            const factor = letter === "M" ? 1e6 : letter === "R" ? 1 : 1e3;
            const digits = short[4] ? short[4].replace(",", ".") : `${short[1]}.${short[3] || "0"}`;
            return { ok: true, value: (Number(digits) * factor) / expected[1] };
        }
    }
    const split = splitUnit(trimmed);
    if (!split) return { ok: false, reason: "invalid" };
    const value = readBare(split.rest, allowExpressions, mode);
    if (value === null) return { ok: false, reason: "invalid" };
    const typed = UNITS[split.unit]!;
    if (typed[0] !== expected[0]) return { ok: false, reason: "unit" };
    return { ok: true, value: (value * typed[1]) / expected[1] };
}

/** `alt` is the second reading of `readNumber`, when there is one. */
export function numericCorrect(part: NumericPart, value: number, alt = value): boolean {
    return [value, alt].some(read => Math.abs(read - part.answer) <= part.tolerance + 1e-9);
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
    if (circuit.maxPowerW !== undefined)
        checks.push({ id: "power", ok: result.resistorPower <= circuit.maxPowerW + 1e-9 });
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
            ok: exercise.limits.every(
                ([low, high], index) => (angles[index] ?? 0) >= low - 1e-9 && (angles[index] ?? 0) <= high + 1e-9,
            ),
        });
    return checks;
}

/* ── Differential drive ── */

/** The drawn robot is a square this many wheel bases wide; the obstacle check uses the circle inside it. */
export const DRIVE_BODY = 1.2;

/** Distance from a point to an axis-aligned box [x, y, width, height]; 0 inside it. */
function boxDistance(point: Vec2, box: readonly [number, number, number, number]): number {
    const dx = Math.max(box[0] - point[0], 0, point[0] - (box[0] + box[2]));
    const dy = Math.max(box[1] - point[1], 0, point[1] - (box[1] + box[3]));
    return Math.hypot(dx, dy);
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
            // The body counts, not only the centre: a path that clips a corner with the chassis fails.
            ok: !path.some(pose =>
                exercise.obstacles!.some(
                    box => boxDistance([pose.x, pose.y], box) < (exercise.wheelBase * DRIVE_BODY) / 2 - 1e-9,
                ),
            ),
        });
    checks.push({
        id: "speed",
        ok: segments.every(
            s => Math.abs(s.left) <= exercise.maxSpeed + 1e-9 && Math.abs(s.right) <= exercise.maxSpeed + 1e-9,
        ),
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

/* ── A* ── */

const cellKey = ([x, y]: GridCell) => `${x},${y}`;

/** How far A* has got: the cost and predecessor of every cell seen, the open and the expanded cells. */
export interface AstarState {
    g: ReadonlyMap<string, number>;
    parent: ReadonlyMap<string, string>;
    open: ReadonlySet<string>;
    closed: ReadonlySet<string>;
    /** The goal has been picked: the path is found. */
    done: boolean;
}

/** The Manhattan distance from a cell to the goal. */
export function astarHeuristic(exercise: AstarExercise, [x, y]: GridCell): number {
    return Math.abs(exercise.goal[0] - x) + Math.abs(exercise.goal[1] - y);
}

export function astarExpand(exercise: AstarExercise, state: AstarState, cell: GridCell): AstarState {
    const key = cellKey(cell);
    const g = new Map(state.g);
    const parent = new Map(state.parent);
    const open = new Set(state.open);
    const closed = new Set(state.closed).add(key);
    open.delete(key);
    if (key === cellKey(exercise.goal)) return { g, parent, open, closed, done: true };
    const cost = g.get(key)! + 1;
    for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
    ] as const) {
        const next: GridCell = [cell[0] + dx, cell[1] + dy];
        const nextKey = cellKey(next);
        if (next[0] < 0 || next[1] < 0 || next[0] >= exercise.cols || next[1] >= exercise.rows) continue;
        if (closed.has(nextKey) || exercise.walls.some(wall => cellKey(wall) === nextKey)) continue;
        if (cost >= (g.get(nextKey) ?? Infinity)) continue;
        g.set(nextKey, cost);
        parent.set(nextKey, key);
        open.add(nextKey);
    }
    return { g, parent, open, closed, done: false };
}

/** The state at the beginning: the start is expanded, its neighbours are open. */
export function astarStart(exercise: AstarExercise): AstarState {
    const key = cellKey(exercise.start);
    const blank = { g: new Map([[key, 0]]), parent: new Map<string, string>(), closed: new Set<string>() };
    return astarExpand(exercise, { ...blank, open: new Set([key]), done: false }, exercise.start);
}

/** The values of an open cell, and whether A* may expand it now: no open cell has a smaller f. */
export function astarChoice(exercise: AstarExercise, state: AstarState, cell: GridCell) {
    const f = (key: string) => {
        const [x, y] = key.split(",").map(Number) as [number, number];
        return state.g.get(key)! + astarHeuristic(exercise, [x, y]);
    };
    const key = cellKey(cell);
    const g = state.g.get(key) ?? 0;
    const h = astarHeuristic(exercise, cell);
    const ok = !state.done && state.open.has(key) && f(key) === Math.min(...[...state.open].map(f));
    return { g, h, f: g + h, ok };
}

/** The cells of the path from the start to the goal, once the goal is reached. */
export function astarPath(exercise: AstarExercise, state: AstarState): string[] {
    const path: string[] = [];
    for (let key: string | undefined = cellKey(exercise.goal); key; key = state.parent.get(key)) path.unshift(key);
    return state.done ? path : [];
}

export const allOk = (checks: readonly Check[]) => checks.every(check => check.ok);
