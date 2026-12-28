import type { Localized } from "@mastery/app/registry";
import type { Tier } from "@mastery/app/defineApp";

import type { Gains, ImuSpec, Plant, Pose2 } from "~/lib/robotics";

export type { Localized, Tier };

/**
 * Every visible string is a text made with `l("English", "Deutsch")`; the other languages come from the
 * catalogs. Inline markup in a string: `code` in backticks and **bold**. Nothing else is interpreted
 * (no HTML), see `components/RichText.tsx`. A plain `string` is for what reads the same everywhere:
 * code, formulas without words, titles of English pages.
 */

/* ── Lesson blocks ─────────────────────────────────────────────────────────────────────────── */

/** Live widgets a lesson can embed. They are free to play with and never graded. */
export type DemoId =
    | "ohm"
    | "divider"
    | "led"
    | "pwm"
    | "rc"
    | "hbridge"
    | "adc"
    | "unit-circle"
    | "frame"
    | "arm-fk"
    | "arm-ik"
    | "arm-3"
    | "diffdrive"
    | "pid"
    | "filter";

export type Block =
    | { type: "p"; text: Localized }
    | { type: "h"; text: Localized }
    | { type: "list"; items: readonly Localized[]; ordered?: boolean }
    /**
     * Code (Arduino C++, Python), the same in every language. The `comments` are the English comments
     * that stand in it, in their order; they are shown in the learner's language (`lib/code.ts`).
     */
    | { type: "code"; code: string; label: string; comments?: readonly Localized[] }
    /** A formula in plain Unicode ("U = R · I"), shown large and centred; `note` explains the symbols. */
    | { type: "formula"; tex: string | Localized; note?: Localized }
    /** A control loop: the first part goes into a comparison "(−)", the last one leads back to it. */
    | { type: "loop"; chain: readonly Localized[]; note?: Localized }
    | { type: "callout"; tone: "tip" | "warn" | "note"; text: Localized; title?: Localized }
    | { type: "table"; head: readonly Localized[]; rows: readonly (readonly Localized[])[] }
    | { type: "demo"; demo: DemoId; caption?: Localized }
    /** Official sources to read next. `href` must be https. */
    | { type: "links"; items: readonly { label: string | Localized; href: string; note?: Localized }[] };

/* ── Quiz ──────────────────────────────────────────────────────────────────────────────────── */

export interface Choice {
    text: Localized;
    correct?: boolean;
    /** Shown after answering, for a wrong choice that deserves its own explanation. */
    why?: Localized;
}

export interface Question {
    /** Unique within its level (or exam pool). */
    id: string;
    prompt: Localized;
    /** Optional language-neutral snippet or formula shown under the prompt. */
    code?: string;
    /** 3 to 5 choices; exactly one is `correct`, or two or more when `multiple` is set. */
    choices: readonly Choice[];
    /** Several answers are right: all of them, and nothing else, must be ticked. */
    multiple?: boolean;
    explain: Localized;
}

/* ── Exercises ─────────────────────────────────────────────────────────────────────────────── */

/** One number to work out. Right when |answer − value| ≤ tolerance. */
export interface NumericPart {
    id: string;
    prompt: Localized;
    answer: number;
    /** Absolute tolerance, in the part's unit. Keep it generous enough for sensible rounding. */
    tolerance: number;
    /** Shown after the field ("Ω", "mA", "°"). */
    unit?: string;
    /** Shown after a wrong try. */
    hint?: Localized;
}

/** Calculations with given values. With `calculator`, fields accept expressions and a calculator opens. */
export interface NumericExercise {
    kind: "numeric";
    scenario: Localized;
    /** The given values, as label/value rows ("Supply" / "5 V"). */
    given?: readonly { label: Localized; value: string | Localized }[];
    /** 3×3 matrices shown with the given values ("T_WB"). */
    matrices?: readonly { label: string; rows: number[][] }[];
    parts: readonly NumericPart[];
    calculator?: boolean;
    explain: Localized;
}

/** Pick E12 resistors so the circuit meets every requirement. */
export interface CircuitExercise {
    kind: "circuit";
    scenario: Localized;
    circuit:
        | {
              type: "divider";
              vin: number;
              /** Allowed output voltage range. */
              vout: readonly [number, number];
              /** Highest allowed divider current (mA). */
              maxCurrentMa?: number;
              /** Highest allowed source resistance R1∥R2 (Ω), e.g. what an ADC input wants. */
              maxSourceOhms?: number;
              start: readonly [number, number];
          }
        | {
              type: "led";
              supply: number;
              forward: number;
              /** Allowed LED current range (mA). */
              currentMa: readonly [number, number];
              /** Highest power the resistor may burn (W). */
              maxPowerW?: number;
              start: number;
          };
    /** Show the live values (voltage, current) before checking. Off makes the learner calculate. */
    liveReadout: boolean;
    explain: Localized;
}

/** Set the PWM duty cycle so the average voltage lands in the range. */
export interface PwmExercise {
    kind: "pwm";
    scenario: Localized;
    supply: number;
    target: readonly [number, number];
    liveReadout: boolean;
    explain: Localized;
}

export type BridgeGoal = "forward" | "reverse" | "brake" | "coast";

/** Flip the four switches of an H-bridge for each goal in turn, without a short circuit. */
export interface BridgeExercise {
    kind: "hbridge";
    scenario: Localized;
    goals: readonly BridgeGoal[];
    explain: Localized;
}

/** Place a frame (rotation + translation) so a point given in it lands on a target. */
export interface FrameExercise {
    kind: "frame";
    scenario: Localized;
    /** The point in the local frame. */
    point: readonly [number, number];
    /** Where the point must end up, in the world frame. */
    target: readonly [number, number];
    /** The frame's required orientation (degrees). Without it, any rotation that works is fine. */
    heading?: number;
    /** Distance tolerance (units) and angle tolerance (degrees). */
    tolerance: number;
    start: Pose2;
    explain: Localized;
}

/** Move a planar arm's tip to a target: with joint sliders (FK) or by typing the angles (IK). */
export interface ArmExercise {
    kind: "arm";
    scenario: Localized;
    links: readonly number[];
    /** One or more targets, solved in order. */
    targets: readonly {
        point: readonly [number, number];
        /** Required elbow configuration (two-link arms). */
        elbow?: "up" | "down";
        /** Required tool heading in degrees (three-link arms). */
        heading?: number;
    }[];
    input: "sliders" | "angles";
    tolerance: number;
    /** Joint limits in degrees, per joint. */
    limits?: readonly (readonly [number, number])[];
    calculator?: boolean;
    explain: Localized;
}

/** Program a differential-drive robot with wheel-speed segments to reach a goal pose. */
export interface DriveExercise {
    kind: "diffdrive";
    scenario: Localized;
    wheelBase: number;
    start: Pose2;
    goal: Pose2;
    /** Position tolerance (m) and heading tolerance (degrees). */
    tolerance: { position: number; heading: number };
    /** Most segments the learner may use. */
    maxSegments: number;
    /** Fastest wheel speed (m/s). */
    maxSpeed: number;
    /** Obstacles as axis-aligned boxes [x, y, w, h] the path must avoid. */
    obstacles?: readonly (readonly [number, number, number, number])[];
    calculator?: boolean;
    explain: Localized;
}

export interface PidCriteria {
    /** Highest overshoot in %. */
    overshoot?: number;
    /** Latest settling time into the ±5 % band (s). */
    settling?: number;
    /** Latest time to reach 90 % of the setpoint (s). */
    rise?: number;
    /** Largest remaining error at the end. */
    steadyError?: number;
}

/** Tune the gains until the step response meets every criterion. */
export interface PidExercise {
    kind: "pid";
    scenario: Localized;
    plant: Plant;
    setpoint: number;
    duration: number;
    /** Which gains the learner can change. */
    terms: readonly ("kp" | "ki" | "kd")[];
    start: Gains;
    criteria: PidCriteria;
    /** A tuning known to pass (the content test checks it), never shown. */
    reference: Gains;
    explain: Localized;
}

/** Choose the complementary filter's α so the fused angle is both smooth and drift-free. */
export interface FilterExercise {
    kind: "filter";
    scenario: Localized;
    imu: ImuSpec;
    maxRms: number;
    maxDrift: number;
    start: number;
    /** An α known to pass (checked by the content test). */
    reference: number;
    explain: Localized;
}

/** Put the items in order. The array is the correct order; the screen shows it shuffled. */
export interface OrderExercise {
    kind: "order";
    prompt: Localized;
    items: readonly { id: string; text: Localized }[];
    explain: Localized;
}

/** Match each left item with its right item (one to one). */
export interface MatchExercise {
    kind: "match";
    prompt: Localized;
    pairs: readonly { id: string; left: Localized; right: Localized }[];
    explain: Localized;
}

/** A cell of a grid: [column, row], from the top left, starting at 0. */
export type GridCell = readonly [number, number];

/**
 * Run A* by hand: pick the open cell it expands next, until that cell is the goal. The robot moves up,
 * down, left and right at cost 1, the heuristic is the Manhattan distance, and the start is already
 * expanded. Among cells with the same lowest f = g + h every choice is right.
 */
export interface AstarExercise {
    kind: "astar";
    scenario: Localized;
    cols: number;
    rows: number;
    walls: readonly GridCell[];
    start: GridCell;
    goal: GridCell;
    explain: Localized;
}

export type Exercise =
    | AstarExercise
    | NumericExercise
    | CircuitExercise
    | PwmExercise
    | BridgeExercise
    | FrameExercise
    | ArmExercise
    | DriveExercise
    | PidExercise
    | FilterExercise
    | OrderExercise
    | MatchExercise;

/* ── Levels and courses ────────────────────────────────────────────────────────────────────── */

export interface LessonLevel {
    kind: "lesson";
    /** A lowercase slug, unique in the app, never renamed. */
    id: string;
    title: Localized;
    /** One line under the title in the course list. */
    summary: Localized;
    blocks: readonly Block[];
    /** Two to five one-line takeaways shown at the end. */
    takeaways: readonly Localized[];
}

export interface QuizLevel {
    kind: "quiz";
    id: string;
    title: Localized;
    summary: Localized;
    questions: readonly Question[];
}

export type ExerciseLevel = { id: string; title: Localized; summary: Localized } & {
    kind: "exercise";
    exercise: Exercise;
};

export type LevelContent = LessonLevel | QuizLevel | ExerciseLevel;

export interface CourseContent {
    /** `beginner`, `advanced` or `pro`: the course id equals its tier, and is never renamed. */
    id: string;
    tier: Tier;
    title: Localized;
    description: Localized;
    levels: readonly LevelContent[];
    /** The final exam's question pool: at least 15 questions; each attempt draws `EXAM_QUESTIONS`. */
    exam: readonly Question[];
}

/** Questions per exam attempt, and the share needed to pass. */
export const EXAM_QUESTIONS = 12;
export const EXAM_PASS_PERCENT = 70;
