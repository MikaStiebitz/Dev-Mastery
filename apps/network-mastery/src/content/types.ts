import type { Localized } from "@mastery/app/registry";
import type { Tier } from "@mastery/app/defineApp";

import type { Network } from "~/lib/net/network";
import type { HostSetup, Scenario } from "~/lib/net/scenario";

export type { Localized, Tier };

/**
 * Every visible string is a text (`l` in l.ts). Inline markup in a string: `code` in backticks and **bold**.
 * Nothing else is interpreted (no HTML), see `components/RichText.tsx`.
 */

/* ── Lesson blocks ─────────────────────────────────────────────────────────────────────────── */

/** Live widgets a lesson can embed. They are free to play with and never graded. */
export type DemoId = "subnet-calc" | "binary" | "osi" | "cli";

export type Block =
    | { type: "p"; text: Localized }
    | { type: "h"; text: Localized }
    | { type: "list"; items: readonly Localized[]; ordered?: boolean }
    /** A console transcript or config snippet, language-neutral; `label` is its prompt, command or device. */
    | { type: "code"; code: string; label: string }
    /** A formula or rule in plain Unicode, shown large and centred; `note` explains it. */
    | { type: "formula"; tex: string; note?: Localized }
    | { type: "callout"; tone: "tip" | "warn" | "note"; text: Localized; title?: Localized }
    | { type: "table"; head: readonly Localized[]; rows: readonly (readonly Localized[])[] }
    | { type: "demo"; demo: DemoId; caption?: Localized }
    /** A network drawn as a diagram (not interactive). */
    | { type: "topology"; network: Scenario; caption?: Localized }
    /** Official sources to read next. `href` must be https. */
    | { type: "links"; items: readonly { label: string; href: string; note?: Localized }[] };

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

/** One thing the lab checks on the live network, shown as a task with a tick. */
export interface Goal {
    id: string;
    text: Localized;
    check: (network: Network) => boolean;
}

/**
 * A hands-on lab: a network, a console on every device, and goals checked on the simulated
 * network after every command. The solution is never shown; tests replay it to prove the lab is
 * solvable and that the goals start unmet.
 */
export interface LabExercise {
    kind: "lab";
    scenario: Localized;
    network: Scenario;
    goals: readonly Goal[];
    /** Revealed one at a time; each one costs a star step like a mistake. The last one may give the commands. */
    hints: readonly Localized[];
    /** Commands per device, typed from the first prompt, plus PC address settings. */
    solution: { commands: Readonly<Record<string, readonly string[]>>; hosts?: Readonly<Record<string, HostSetup>> };
    /** The device whose console opens first. */
    focus?: string;
    explain: Localized;
}

export type SubnetField = "network" | "broadcast" | "first" | "last" | "hosts" | "mask" | "prefix" | "wildcard";

/** Random addresses, work out the facts of their subnet. A new set on every visit. */
export interface SubnetExercise {
    kind: "subnet";
    scenario: Localized;
    fields: readonly SubnetField[];
    /** Prefix lengths to draw from. */
    prefixes: readonly [number, number];
    rounds: number;
    explain: Localized;
}

/** Converts between decimal octets and binary, in rounds. */
export interface BinaryExercise {
    kind: "binary";
    scenario: Localized;
    direction: "to-binary" | "to-decimal" | "mixed";
    rounds: number;
    explain: Localized;
}

export type FillFormat = "ip" | "number" | "text" | "ipv6" | "cidr" | "mac";

/** Typed answers with a fixed solution: an address, a number, a short word. */
export interface FillExercise {
    kind: "fill";
    scenario: Localized;
    /** Optional transcript or table to read (a show output, a JSON reply). */
    code?: string;
    given?: readonly { label: Localized; value: string }[];
    parts: readonly { id: string; prompt: Localized; answer: string; format: FillFormat; hint?: Localized }[];
    explain: Localized;
}

/** Split an address block into subnets that fit the departments, largest first. */
export interface VlsmExercise {
    kind: "vlsm";
    scenario: Localized;
    block: string;
    needs: readonly { id: string; name: Localized; hosts: number }[];
    explain: Localized;
}

/** For each destination, pick the route a router uses (longest prefix match). */
export interface LpmExercise {
    kind: "lpm";
    scenario: Localized;
    routes: readonly { prefix: string; via: string }[];
    destinations: readonly string[];
    explain: Localized;
}

/** Read a switched network: click the root bridge, the root ports, the blocked port. */
export interface StpExercise {
    kind: "stp";
    scenario: Localized;
    network: Scenario;
    vlan: number;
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

export type Exercise =
    | LabExercise
    | SubnetExercise
    | BinaryExercise
    | FillExercise
    | VlsmExercise
    | LpmExercise
    | StpExercise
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
