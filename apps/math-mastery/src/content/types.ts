import type { Tier } from "@mastery/app/defineApp";
import type { Localized } from "@mastery/app/registry";

import type { Rng } from "~/lib/math/random";

export type { Localized, Tier };

/**
 * Math Mastery's content model.
 *
 * A level is a short lesson and a handful of tasks. Most tasks are generators: a function that draws
 * fresh numbers from a seeded random source and computes the answer itself, so a learner can practise
 * the same skill again with new numbers, and every answer is computed by code instead of typed in by
 * hand. `src/test/content.test.ts` runs every generator with hundreds of seeds and checks that the
 * computed solution passes the grader and that near misses fail.
 *
 * Text may contain inline math between dollar signs (`$\frac{1}{2}$`, rendered with KaTeX) and
 * **bold**. Decimal points inside math become a decimal comma in German automatically.
 */

/** A piece of text that is shown as it is (math, numbers) or translated (prose). */
export type Text = string | Localized;

export function isLocalized(text: Text): text is Localized {
    return typeof text === "object";
}

/** Text of a language: English as the fallback, a plain string as it is. */
export function textIn(text: Text, language: string): string {
    if (!isLocalized(text)) return text;
    return language === "de" ? text.de : text.en;
}

// ── Figures: the coordinate plane ────────────────────────────────────────────

export type Tone = "cyan" | "lime" | "gold" | "coral" | "grape" | "ink";
export type Pt = readonly [number, number];

export type FigureItem =
    /** The graph of y = f(x); `expr` uses x. `domain` limits it. */
    | { kind: "fn"; expr: string; tone?: Tone; dashed?: boolean; label?: string; domain?: readonly [number, number] }
    | { kind: "point"; at: Pt; tone?: Tone; label?: string; hollow?: boolean }
    | { kind: "segment"; from: Pt; to: Pt; tone?: Tone; dashed?: boolean; label?: string }
    | { kind: "polygon"; points: readonly Pt[]; tone?: Tone; fill?: boolean; labels?: readonly string[] }
    | { kind: "vector"; from?: Pt; to: Pt; tone?: Tone; label?: string }
    | { kind: "circle"; center: Pt; r: number; tone?: Tone; fill?: boolean }
    /** The area between f and g (or the x-axis) from `from` to `to`. */
    | { kind: "area"; expr: string; lower?: string; from: number; to: number; tone?: Tone }
    | { kind: "text"; at: Pt; text: string; tone?: Tone }
    /** A vertical line x = value. */
    | { kind: "vline"; x: number; tone?: Tone; dashed?: boolean };

export interface Figure {
    /** [xmin, xmax, ymin, ymax]. */
    view: readonly [number, number, number, number];
    /** Grid step; 0 hides the grid. Default 1. */
    grid?: number;
    /** Axes with numbers. Default true. */
    axes?: boolean;
    items: readonly FigureItem[];
    /** Accessible description of what the figure shows. */
    alt?: Localized;
}

// ── Lessons ──────────────────────────────────────────────────────────────────

export interface Slider {
    name: string;
    min: number;
    max: number;
    step: number;
    value: number;
}

/** A point of a lab that the learner drags. `axis` keeps it on a horizontal ("x") or vertical ("y") line. */
export interface LabPoint {
    name: string;
    at: Pt;
    /** The grid it snaps to. Default 1. */
    snap?: number;
    axis?: "x" | "y";
    tone?: Tone;
    label?: string;
}

/** A value a lab shows live: a label and its formula or number, as LaTeX. */
export interface LabReadout {
    label: Text;
    tex: string;
    tone?: Tone;
}

export interface LabScene {
    items: readonly FigureItem[];
    readouts?: readonly LabReadout[];
    /** One sentence that reacts to the current state ("the lines are parallel: no solution"). */
    note?: Localized;
}

/**
 * A small experiment in the plane: sliders and draggable points, and a `scene` that redraws the
 * figure and its live values from them. `v` holds the slider values, `p` the points by name.
 */
export interface Lab {
    view: Figure["view"];
    grid?: number;
    axes?: boolean;
    sliders?: readonly (Slider & { label?: Text })[];
    points?: readonly LabPoint[];
    scene: (v: Readonly<Record<string, number>>, p: Readonly<Record<string, Pt>>) => LabScene;
    /** What to try. */
    caption: Localized;
}

/** A chance experiment to run again and again: relative frequencies settle near the probabilities. */
export interface Sim {
    kind: "coin" | "die" | "two-dice";
    caption: Localized;
}

/** A question inside a lesson: answered on the spot, every option says why it is right or wrong. */
export interface QuickCheck {
    question: Localized;
    options: readonly { label: Text; correct?: true; why: Localized }[];
}

export interface WorkedExample {
    title: Localized;
    steps: readonly Localized[];
}

/**
 * What every level explains besides its rules: the idea in plain words, a worked example to step
 * through, something to try, the usual mistakes, questions to check the idea, and what to keep.
 * `src/content/guide/` holds one per level (a test fails for a level without).
 */
export interface Guide {
    /** The idea before any formula: what this is and why it is worth knowing. */
    idea: Localized;
    examples?: readonly WorkedExample[];
    lab?: Lab;
    sim?: Sim;
    /** Typical mistakes, each with what is right instead. */
    mistakes: readonly Localized[];
    checks: readonly QuickCheck[];
    /** The few sentences to remember. */
    recap: readonly Localized[];
}

export type LessonBlock =
    /** A paragraph with inline $math$ and **bold**. */
    | { type: "text"; text: Localized }
    /** Display math, centred: a formula or a short derivation (one line per entry). */
    | { type: "math"; tex: string | readonly string[]; caption?: Localized }
    /** An aside. */
    | { type: "note"; tone: "tip" | "warn"; text: Localized }
    /** A worked example: the problem and its steps. */
    | { type: "example"; title: Localized; steps: readonly Localized[] }
    /** An experiment with sliders and draggable points. */
    | { type: "lab"; lab: Lab }
    /** A chance experiment to repeat. */
    | { type: "sim"; sim: Sim }
    /** A question to answer on the spot. */
    | { type: "check"; check: QuickCheck }
    /** A static drawing in the coordinate plane. */
    | { type: "figure"; figure: Figure; caption?: Localized }
    /** A graph with sliders: `expr` uses x and the slider names. */
    | {
          type: "explore";
          expr: string;
          sliders: readonly Slider[];
          view: Figure["view"];
          caption?: Localized;
          /** Extra fixed items drawn below the graph. */
          items?: readonly FigureItem[];
      }
    /** A small table. Cells hold inline math. */
    | { type: "table"; head: readonly Text[]; rows: readonly (readonly Text[])[]; caption?: Localized };

// ── Tasks ────────────────────────────────────────────────────────────────────

interface TaskBase {
    /** Unique inside its level, a lowercase slug ("t1"). Never renamed once shipped. */
    id: string;
    prompt: Localized;
    figure?: Figure;
    hint?: Localized;
    /** Shown once the task is solved, and in an exam's review: the worked solution. */
    explain: Localized;
}

export interface ChoiceOption {
    label: Text;
    correct?: true;
    /** Why this answer is wrong, shown when it was picked. */
    why?: Localized;
}

/** One right answer among several. */
export interface ChoiceTask extends TaskBase {
    kind: "choice";
    options: readonly ChoiceOption[];
}

/**
 * What a number field accepts besides the value:
 * - `literal` (default): a plain number: 12, -3.5, 3,5 or a fraction 7/4, never a calculation;
 * - `integer`: a whole number;
 * - `fraction`: a fully reduced fraction (or a whole number);
 * - `decimal`: a plain decimal or whole number, never a fraction or a percentage;
 * - `exact`: any expression with the exact value, e.g. 5√2 or π/4 (a rounded decimal is not exact);
 * - `any`: any expression, value within the tolerance.
 */
export type NumberForm = "literal" | "integer" | "fraction" | "decimal" | "exact" | "any";

export interface NumberField {
    /** Shown before the field: "x =", "$a_1$ =". Inline math allowed. */
    label?: string;
    /** The value, as a number or an exact expression ("sqrt(2)/2"). */
    answer: number | string;
    form?: NumberForm;
    /** For a root: it must be simplified, "6√2" and not "√72". */
    simplest?: boolean;
    /** Absolute tolerance: 0.01 for "round to two decimals". Default: exact to 1e-9. */
    tol?: number;
    /** Shown after the field: "cm²". */
    unit?: string;
    /** A fraction field that must not be answered with a mixed number ("write as an improper fraction"). */
    noMixed?: true;
}

/** One or more numbers to type: a result, a solution pair, a vector, a matrix. */
export interface NumberTask extends TaskBase {
    kind: "number";
    fields: readonly NumberField[];
    /** Lay the fields out as a matrix with this many columns. */
    columns?: number;
}

/**
 * What an expression answer must look like beyond having the right value:
 * - `expanded`: no brackets around sums left to multiply out;
 * - `collected`: expanded, and each power of the variables appears once;
 * - `factored`: a product (or power), not a sum.
 */
export type ExprShape = "expanded" | "collected" | "factored";

/** An expression in variables (a derivative, a simplified term). Checked at random points. */
export interface ExprTask extends TaskBase {
    kind: "expr";
    /** The reference expression. */
    answer: string;
    /** The variables the answer may use. Default ["x"]. */
    vars?: readonly string[];
    /** Where to sample each variable. Default [-3, 3]. */
    domain?: Readonly<Record<string, readonly [number, number]>>;
    shape?: ExprShape;
    /** Antiderivatives: answers that differ by a constant are equal, and C may be used. */
    upToConstant?: boolean;
    /** Shown before the field: "f'(x) =". */
    label?: string;
    /** Functions the answer must not use (e.g. "abs"). */
    forbid?: readonly string[];
}

/** All solutions of an equation, in any order; an empty set is "no solution". */
export interface SetTask extends TaskBase {
    kind: "set";
    answer: readonly (number | string)[];
    /** "x" in "x = 2; x = -3". */
    variable?: string;
    form?: NumberForm;
    tol?: number;
}

/**
 * Points to place in the plane by clicking. Either exactly `answer` (in any order), or `count`
 * distinct points on the graph of `onGraph`.
 */
export interface PointsTask extends TaskBase {
    kind: "points";
    view: Figure["view"];
    /** The grid the points snap to. Default 1. */
    snap?: number;
    answer?: readonly Pt[];
    onGraph?: string;
    count?: number;
    /** Items drawn under the points (a graph to read, a shape to mirror). */
    items?: readonly FigureItem[];
}

/**
 * Sliders that shape a graph: set them so the graph is `target`. The graph is compared, not the
 * slider values, so different settings that draw the same curve are all right.
 */
export interface GraphTask extends TaskBase {
    kind: "graph";
    /** The family, using x and the slider names: "m*x + b". */
    expr: string;
    sliders: readonly Slider[];
    /** The slider values that draw the target. */
    target: Readonly<Record<string, number>>;
    view: Figure["view"];
    /** Draw the target curve dashed, to be matched. */
    showTarget?: boolean;
    items?: readonly FigureItem[];
}

export type Task = ChoiceTask | NumberTask | ExprTask | SetTask | PointsTask | GraphTask;
export type TaskKind = Task["kind"];

/** A task drawn fresh from random numbers. The id is the generator's; the task keeps it. */
export interface TaskGenerator {
    id: string;
    gen: (rng: Rng) => Omit<Task, "id">;
}

export type TaskSource = Task | TaskGenerator;

export function isGenerator(source: TaskSource): source is TaskGenerator {
    return "gen" in source;
}

// ── Courses ──────────────────────────────────────────────────────────────────

export interface Level {
    /** A lowercase slug, unique in the app, never renamed: saves, accounts and classes key on it. */
    id: string;
    title: Localized;
    /** One line for the course map. */
    summary: Localized;
    lesson: readonly LessonBlock[];
    /** The explanations around the rules; attached from `src/content/guide/` in courses.ts. */
    guide?: Guide;
    tasks: readonly TaskSource[];
    /** Overrides the course's calculator setting. */
    calculator?: boolean;
}

/** A named run of neighbouring levels inside a course ("Fractions", "Percentages"). */
export interface CourseSection {
    /** Unique inside its course; part of the anchor `#section-<course>-<id>`. */
    id: string;
    title: Localized;
    /** Level ids, in course order. Every level of the course is in exactly one section. */
    levels: readonly string[];
}

export interface Course {
    id: string;
    tier: Tier;
    title: Localized;
    /** The subject in one or two words, for the topic picker ("Fractions and percentages"). */
    topic: Localized;
    /** The course cut into topics, in course order. */
    sections: readonly CourseSection[];
    description: Localized;
    /** The school years or semester it matches, for the course map ("Klasse 5–6"). */
    stage: Localized;
    /** Whether the calculator is open in this course's levels and exam. */
    calculator: boolean;
    levels: readonly Level[];
}
