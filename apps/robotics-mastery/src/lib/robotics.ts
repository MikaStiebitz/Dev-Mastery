import { localDecimal } from "@mastery/i18n/numbers";

/**
 * The physics and the math behind every interactive exercise, as pure functions: circuits, PWM,
 * the H-bridge, 2D transforms, arm kinematics, differential drive, the PID loop and the
 * complementary filter. The screens draw what these return; the content tests check every
 * exercise against them, so a level can never ship unsolvable.
 *
 * Angles are in degrees at the edges (what a learner types and sees) and in radians inside.
 */

export const DEG = Math.PI / 180;

export type Vec2 = readonly [number, number];

/* ── Electronics ───────────────────────────────────────────────────────────────────────────── */

/** The E12 series: twelve values per decade, the resistors you can actually buy everywhere. */
export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2] as const;

/** Every E12 value from 10 Ω to 1 MΩ, ascending. */
export const E12_VALUES: readonly number[] = (() => {
    const values: number[] = [];
    for (let decade = 10; decade <= 100_000; decade *= 10) {
        for (const base of E12) values.push(Math.round(base * decade * 100) / 100);
    }
    values.push(1_000_000);
    return values;
})();

/** 4700 → "4.7 kΩ" ("4,7 kΩ" where the language writes a decimal comma). */
export function formatOhms(ohms: number, language = "en"): string {
    const [value, unit] =
        ohms >= 1_000_000 ? [ohms / 1_000_000, "MΩ"] : ohms >= 1000 ? [ohms / 1000, "kΩ"] : [ohms, "Ω"];
    const text = String(Math.round(value * 100) / 100);
    return `${localDecimal(text, language)} ${unit}`;
}

export interface DividerResult {
    vout: number;
    /** Current through the divider, in amperes. */
    current: number;
    /** The divider's output (Thevenin) resistance: R1 ∥ R2. */
    sourceResistance: number;
}

export function divider(vin: number, r1: number, r2: number): DividerResult {
    return {
        vout: (vin * r2) / (r1 + r2),
        current: vin / (r1 + r2),
        sourceResistance: (r1 * r2) / (r1 + r2),
    };
}

export interface LedResult {
    /** Current through the LED in amperes (0 when the supply cannot reach the forward voltage). */
    current: number;
    /** Power burnt in the resistor, in watts. */
    resistorPower: number;
}

export function ledCircuit(supply: number, forward: number, resistor: number): LedResult {
    const current = Math.max(0, (supply - forward) / resistor);
    return { current, resistorPower: current * current * resistor };
}

/** The mean voltage of a PWM signal: the duty cycle (0 to 1) times the supply. */
export function pwmAverage(supply: number, duty: number): number {
    return supply * Math.min(1, Math.max(0, duty));
}

/** Switches of an H-bridge: high-left, low-left, high-right, low-right. */
export interface Bridge {
    hl: boolean;
    ll: boolean;
    hr: boolean;
    lr: boolean;
}

export type BridgeState = "forward" | "reverse" | "brake" | "coast" | "short" | "partial";

/**
 * What the motor does for a switch setting. Both switches of one side on is a short circuit from
 * the supply to ground ("shoot-through"), whatever the other side does.
 */
export function bridgeState(bridge: Bridge): BridgeState {
    if ((bridge.hl && bridge.ll) || (bridge.hr && bridge.lr)) return "short";
    if (bridge.hl && bridge.lr && !bridge.hr && !bridge.ll) return "forward";
    if (bridge.hr && bridge.ll && !bridge.hl && !bridge.lr) return "reverse";
    if ((bridge.ll && bridge.lr && !bridge.hl && !bridge.hr) || (bridge.hl && bridge.hr && !bridge.ll && !bridge.lr))
        return "brake";
    if (!bridge.hl && !bridge.ll && !bridge.hr && !bridge.lr) return "coast";
    return "partial";
}

/** The value an ADC reads for a voltage: `bits` of resolution over 0..vref, clamped and floored. */
export function adcReading(voltage: number, vref: number, bits: number): number {
    const max = 2 ** bits - 1;
    return Math.min(max, Math.max(0, Math.floor((voltage / vref) * (max + 1))));
}

/* ── Transforms ────────────────────────────────────────────────────────────────────────────── */

export interface Pose2 {
    x: number;
    y: number;
    /** Orientation in degrees, counter-clockwise from the x-axis. */
    theta: number;
}

/** A point given in a frame (at `pose`) expressed in the parent frame: p' = R(θ)·p + t. */
export function transformPoint(pose: Pose2, point: Vec2): Vec2 {
    const c = Math.cos(pose.theta * DEG);
    const s = Math.sin(pose.theta * DEG);
    return [c * point[0] - s * point[1] + pose.x, s * point[0] + c * point[1] + pose.y];
}

/** The homogeneous 3×3 matrix of a 2D pose, row by row. */
export function poseMatrix(pose: Pose2): number[][] {
    const c = Math.cos(pose.theta * DEG);
    const s = Math.sin(pose.theta * DEG);
    return [
        [c, -s, pose.x],
        [s, c, pose.y],
        [0, 0, 1],
    ];
}

/** Chains two poses: `b` given in the frame of `a`, expressed in a's parent. */
export function composePoses(a: Pose2, b: Pose2): Pose2 {
    const [x, y] = transformPoint(a, [b.x, b.y]);
    return { x, y, theta: normalizeAngle(a.theta + b.theta) };
}

/** An angle in degrees folded into (-180, 180]. */
export function normalizeAngle(degrees: number): number {
    let a = degrees % 360;
    if (a <= -180) a += 360;
    if (a > 180) a -= 360;
    return a;
}

export function angleDistance(a: number, b: number): number {
    return Math.abs(normalizeAngle(a - b));
}

export function distance(a: Vec2, b: Vec2): number {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/* ── Arm kinematics ────────────────────────────────────────────────────────────────────────── */

/**
 * Forward kinematics of a planar serial arm: every joint angle is relative to the link before it
 * (degrees). Returns the joints' positions from the base (0, 0) to the tip, and the tip's heading.
 */
export function forwardKinematics(
    links: readonly number[],
    angles: readonly number[],
): { points: Vec2[]; heading: number } {
    const points: Vec2[] = [[0, 0]];
    let x = 0;
    let y = 0;
    let heading = 0;
    links.forEach((length, index) => {
        heading += angles[index] ?? 0;
        x += length * Math.cos(heading * DEG);
        y += length * Math.sin(heading * DEG);
        points.push([x, y]);
    });
    return { points, heading: normalizeAngle(heading) };
}

export type Elbow = "up" | "down";

export interface IkSolution {
    /** Joint angles in degrees, each in (-180, 180]. */
    angles: number[];
    /**
     * "up" when θ2 < 0, "down" when θ2 > 0. (For a target to the right of the base, a negative
     * θ2 puts the elbow above the line from base to target.) A straight arm counts as "down".
     */
    elbow: Elbow;
}

export interface IkResult {
    reachable: boolean;
    solutions: IkSolution[];
}

/** Elbow configuration of an angle set: the sign of θ2, read in −180°…180° (so 292° counts as −68°). */
export function elbowOf(angles: readonly number[]): Elbow {
    return normalizeAngle(angles[1] ?? 0) < -1e-9 ? "up" : "down";
}

/**
 * Inverse kinematics of a two-link planar arm, the geometric way: the law of cosines gives θ2,
 * then θ1 is the direction to the target minus the inner angle. Zero, one or two solutions.
 */
export function inverseKinematics2(l1: number, l2: number, target: Vec2): IkResult {
    const [x, y] = target;
    const d2 = x * x + y * y;
    const cos2 = (d2 - l1 * l1 - l2 * l2) / (2 * l1 * l2);
    if (cos2 > 1 + 1e-9 || cos2 < -1 - 1e-9) return { reachable: false, solutions: [] };
    const c = Math.min(1, Math.max(-1, cos2));
    const base = Math.acos(c);
    const solutions: IkSolution[] = [];
    for (const t2 of base < 1e-9 ? [0] : [base, -base]) {
        const t1 = Math.atan2(y, x) - Math.atan2(l2 * Math.sin(t2), l1 + l2 * Math.cos(t2));
        const angles = [normalizeAngle(t1 / DEG), normalizeAngle(t2 / DEG)];
        solutions.push({ angles, elbow: elbowOf(angles) });
    }
    return { reachable: true, solutions };
}

/**
 * Inverse kinematics of a three-link planar arm with a required tool heading φ (degrees): step back
 * from the target by the last link to the wrist, solve the wrist with the two-link formula, and
 * the third joint makes up the heading: θ3 = φ − θ1 − θ2.
 */
export function inverseKinematics3(links: readonly [number, number, number], target: Vec2, heading: number): IkResult {
    const [l1, l2, l3] = links;
    const wrist: Vec2 = [target[0] - l3 * Math.cos(heading * DEG), target[1] - l3 * Math.sin(heading * DEG)];
    const inner = inverseKinematics2(l1, l2, wrist);
    return {
        reachable: inner.reachable,
        solutions: inner.solutions.map(solution => {
            const angles = [...solution.angles, normalizeAngle(heading - solution.angles[0]! - solution.angles[1]!)];
            return { angles, elbow: solution.elbow };
        }),
    };
}

/** The annulus a two-link arm can reach: |l1 − l2| ≤ r ≤ l1 + l2. */
export function reach(links: readonly number[]): { min: number; max: number } {
    const max = links.reduce((sum, length) => sum + length, 0);
    if (links.length === 2) return { min: Math.abs(links[0]! - links[1]!), max };
    return { min: 0, max };
}

/** The 2×2 Jacobian of a two-link arm (∂x/∂θ in units per radian), row by row. */
export function jacobian2(
    l1: number,
    l2: number,
    angles: readonly [number, number],
): [[number, number], [number, number]] {
    const t1 = angles[0] * DEG;
    const t12 = (angles[0] + angles[1]) * DEG;
    return [
        [-l1 * Math.sin(t1) - l2 * Math.sin(t12), -l2 * Math.sin(t12)],
        [l1 * Math.cos(t1) + l2 * Math.cos(t12), l2 * Math.cos(t12)],
    ];
}

/* ── Differential drive ────────────────────────────────────────────────────────────────────── */

export interface DriveSegment {
    /** Left and right wheel speeds in m/s (ground speed of the wheel). */
    left: number;
    right: number;
    /** Duration in seconds. */
    time: number;
}

/**
 * Drives a differential-drive robot through the segments, integrating the exact arc of each one:
 * v = (vR + vL)/2, ω = (vR − vL)/b. Returns the poses along the way for drawing, the last is the end.
 */
export function simulateDrive(
    start: Pose2,
    wheelBase: number,
    segments: readonly DriveSegment[],
    samplesPerSegment = 24,
): Pose2[] {
    const path: Pose2[] = [start];
    let { x, y } = start;
    let theta = start.theta * DEG;
    for (const segment of segments) {
        const v = (segment.right + segment.left) / 2;
        const omega = (segment.right - segment.left) / wheelBase;
        const time = Math.max(0, segment.time);
        const x0 = x;
        const y0 = y;
        const th0 = theta;
        for (let k = 1; k <= samplesPerSegment; k += 1) {
            const t = (time * k) / samplesPerSegment;
            if (Math.abs(omega) < 1e-9) {
                x = x0 + v * Math.cos(th0) * t;
                y = y0 + v * Math.sin(th0) * t;
                theta = th0;
            } else {
                const r = v / omega;
                theta = th0 + omega * t;
                x = x0 + r * (Math.sin(theta) - Math.sin(th0));
                y = y0 - r * (Math.cos(theta) - Math.cos(th0));
            }
            path.push({ x, y, theta: normalizeAngle(theta / DEG) });
        }
    }
    return path;
}

/* ── PID control ───────────────────────────────────────────────────────────────────────────── */

/**
 * The plant: a mass on a rail, pushed by a motor force u, with viscous friction and an optional
 * constant load (gravity on a lift, a spring, a slope):  m·x'' = u − c·x' − load.
 * Position control from x = 0 to the setpoint.
 */
export interface Plant {
    mass: number;
    friction: number;
    /** A constant force against the motor (N). A P controller alone cannot hold against it. */
    load: number;
    /** The motor's force limit |u| ≤ maxForce (N). */
    maxForce: number;
}

export interface Gains {
    kp: number;
    ki: number;
    kd: number;
}

export interface PidRun {
    t: number[];
    x: number[];
    u: number[];
    setpoint: number;
}

export const PID_DT = 0.005;

/**
 * Simulates the closed loop. The derivative acts on the measurement (no kick when the setpoint
 * jumps) and the integrator stops while the motor is saturated (anti-windup), as a real
 * controller would do.
 */
export function simulatePid(plant: Plant, gains: Gains, setpoint: number, duration: number, dt = PID_DT): PidRun {
    const steps = Math.round(duration / dt);
    const t: number[] = [0];
    const x: number[] = [0];
    const u: number[] = [0];
    let pos = 0;
    let vel = 0;
    let integral = 0;
    for (let k = 1; k <= steps; k += 1) {
        const error = setpoint - pos;
        const candidate = integral + error * dt;
        let force = gains.kp * error + gains.ki * candidate - gains.kd * vel;
        const saturated = Math.abs(force) > plant.maxForce;
        if (saturated) force = Math.sign(force) * plant.maxForce;
        // Conditional integration: only integrate when it does not push further into saturation.
        if (!saturated || Math.sign(error) !== Math.sign(force)) integral = candidate;
        const acc = (force - plant.friction * vel - plant.load) / plant.mass;
        vel += acc * dt;
        pos += vel * dt;
        t.push(k * dt);
        x.push(pos);
        u.push(force);
    }
    return { t, x, u, setpoint };
}

export interface PidMetrics {
    /** Overshoot above the setpoint in % of the setpoint (0 when it never passes it). */
    overshoot: number;
    /** When the response last entered the ±band around the setpoint for good (s); Infinity if never. */
    settling: number;
    /** |setpoint − mean of the last 0.5 s|. */
    steadyError: number;
    /** Time to first reach 90 % of the setpoint (s); Infinity if never. */
    rise: number;
}

export function pidMetrics(run: PidRun, bandPercent = 5): PidMetrics {
    const { t, x, setpoint } = run;
    const band = (Math.abs(setpoint) * bandPercent) / 100;
    const peak = Math.max(...x);
    const overshoot = Math.max(0, ((peak - setpoint) / setpoint) * 100);
    let settling = 0;
    for (let k = x.length - 1; k >= 0; k -= 1) {
        if (Math.abs(x[k]! - setpoint) > band) {
            settling = k === x.length - 1 ? Infinity : t[k + 1]!;
            break;
        }
    }
    const duration = t[t.length - 1]!;
    const tail = x.filter((_, k) => t[k]! >= duration - 0.5);
    const mean = tail.reduce((sum, value) => sum + value, 0) / Math.max(1, tail.length);
    const riseIndex = x.findIndex(value => value >= 0.9 * setpoint);
    return {
        overshoot,
        settling,
        steadyError: Math.abs(setpoint - mean),
        rise: riseIndex < 0 ? Infinity : t[riseIndex]!,
    };
}

/* ── Sensor fusion ─────────────────────────────────────────────────────────────────────────── */

/** A seeded normal-ish noise source (sum of uniforms), so every learner sees the same signals. */
export function noiseSource(seed: number): () => number {
    let state = seed >>> 0 || 1;
    const uniform = () => {
        state ^= state << 13;
        state >>>= 0;
        state ^= state >>> 17;
        state ^= state << 5;
        state >>>= 0;
        return state / 4294967296;
    };
    // Irwin–Hall with 6 terms, centred and scaled to unit variance.
    return () => {
        let sum = 0;
        for (let i = 0; i < 6; i += 1) sum += uniform();
        return (sum - 3) * Math.SQRT2;
    };
}

export interface ImuSignals {
    t: number[];
    /** The true tilt angle (degrees). */
    truth: number[];
    /** Rate gyro (°/s): the true rate plus a constant bias plus a little noise. */
    gyro: number[];
    /** The angle from the accelerometer (degrees): right on average, but very noisy. */
    accel: number[];
    dt: number;
}

export interface ImuSpec {
    duration: number;
    dt: number;
    /** Gyro bias in °/s: integrated alone, it drifts by bias × time. */
    gyroBias: number;
    gyroNoise: number;
    accelNoise: number;
    seed: number;
}

export const DEFAULT_IMU: ImuSpec = { duration: 12, dt: 0.01, gyroBias: 2.5, gyroNoise: 0.6, accelNoise: 7, seed: 7 };

export function imuSignals(spec: ImuSpec = DEFAULT_IMU): ImuSignals {
    const noise = noiseSource(spec.seed);
    const steps = Math.round(spec.duration / spec.dt);
    const out: ImuSignals = { t: [], truth: [], gyro: [], accel: [], dt: spec.dt };
    for (let k = 0; k <= steps; k += 1) {
        const time = k * spec.dt;
        const angle = 25 * Math.sin(0.55 * time) + 10 * Math.sin(1.6 * time + 0.4);
        const rate = 25 * 0.55 * Math.cos(0.55 * time) + 10 * 1.6 * Math.cos(1.6 * time + 0.4);
        out.t.push(time);
        out.truth.push(angle);
        out.gyro.push(rate + spec.gyroBias + spec.gyroNoise * noise());
        out.accel.push(angle + spec.accelNoise * noise());
    }
    return out;
}

/** The complementary filter: estimate = α·(estimate + gyro·dt) + (1 − α)·accel. */
export function complementaryFilter(signals: ImuSignals, alpha: number): number[] {
    const estimate: number[] = [];
    let value = signals.accel[0]!;
    for (let k = 0; k < signals.t.length; k += 1) {
        if (k > 0) value = alpha * (value + signals.gyro[k]! * signals.dt) + (1 - alpha) * signals.accel[k]!;
        estimate.push(value);
    }
    return estimate;
}

export interface FilterMetrics {
    /** Root mean square error against the truth after the first second (degrees). */
    rms: number;
    /** Mean error over the last 3 s: how far the estimate has drifted (degrees). */
    drift: number;
}

export function filterMetrics(signals: ImuSignals, estimate: readonly number[]): FilterMetrics {
    let sum = 0;
    let count = 0;
    let tailSum = 0;
    let tailCount = 0;
    const end = signals.t[signals.t.length - 1]!;
    for (let k = 0; k < estimate.length; k += 1) {
        const error = estimate[k]! - signals.truth[k]!;
        if (signals.t[k]! >= 1) {
            sum += error * error;
            count += 1;
        }
        if (signals.t[k]! >= end - 3) {
            tailSum += error;
            tailCount += 1;
        }
    }
    return { rms: Math.sqrt(sum / Math.max(1, count)), drift: Math.abs(tailSum / Math.max(1, tailCount)) };
}

/**
 * The voltage across a capacitor `t` seconds after an RC circuit is switched to `supply` (charging from
 * 0 V); `r` in ohms, `c` in farads.
 */
export function rcCharge(supply: number, r: number, c: number, t: number): number {
    return supply * (1 - Math.exp(-t / (r * c)));
}
