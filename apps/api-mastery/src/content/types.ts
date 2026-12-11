import type { Localized } from "@mastery/app/registry";

import type { HttpRequest } from "~/sim/http";
import type { Exchange, HistoryEntry } from "~/sim/session";
import type { ServerConfig } from "~/sim/server";
import type { SeedName, World } from "~/sim/world";

export type { Localized };

/** What a task can look at to decide whether it is solved. */
export interface Ctx {
    /** Every request that was sent, in order. */
    exchanges: readonly Exchange[];
    /** Requests and waits, in order. */
    history: readonly HistoryEntry[];
    /** The server's data right now. */
    world: World;
    /** The same dataset before anything was sent: what "unchanged" means. */
    baseline: World;
    /** Seconds on the simulated clock. */
    elapsed: number;
    seed: SeedName;
}

/** One line of a task's checklist. A task is solved when every objective holds. */
export interface Objective {
    id: string;
    label: Localized;
    test(ctx: Ctx): boolean;
    /** True when this run can no longer tick the objective, so only a reset of the server helps. */
    lost?(ctx: Ctx): boolean;
}

/** The request editor's starting point. */
export interface Draft {
    method: string;
    url: string;
    headers?: readonly (readonly [string, string])[];
    body?: string;
}

/** What a reference solution may do: it is how the content tests solve every task. */
export interface SolverApi {
    send(method: string, url: string, options?: { headers?: Record<string, string>; json?: unknown; body?: string }): Exchange;
    wait(seconds: number): void;
    readonly world: World;
    /** The raw request form, for solutions that build it by hand. */
    sendRequest(request: HttpRequest): Exchange;
}

/** What a challenge and an exam task have in common. */
export interface TaskBase {
    id: string;
    title: Localized;
    /** The situation, one or two sentences. */
    story: Localized;
    /** What to do, in one clear sentence. */
    goal: Localized;
    hints: readonly Localized[];
    /** Ids of the endpoint docs shown with the task (docs.ts). */
    docs: readonly string[];
    /** The server's rules for this task. */
    server?: ServerConfig;
    starter?: Draft;
    /** Show the clock and the wait controls. */
    clock?: boolean;
    objectives: readonly Objective[];
    /** Statuses of 400 and up that are part of the task and not a mistake. */
    expected?: readonly number[];
    /** Replay a solved task on the hidden dataset (default true). */
    hidden?: boolean;
    /** A reference solution: the content tests run it and demand a perfect result. */
    solve(api: SolverApi): void;
}

export interface ChallengeLevel extends TaskBase {
    kind: "challenge";
    /** The short lesson before the task: a few paragraphs, with `code` and **bold**. */
    lesson: readonly Localized[];
}

export interface QuizOption {
    text: Localized;
    correct?: boolean;
}

export interface QuizQuestion {
    id: string;
    prompt: Localized;
    options: readonly QuizOption[];
    /** Shown after answering. */
    explain: Localized;
}

export interface QuizLevel {
    kind: "quiz";
    id: string;
    title: Localized;
    story: Localized;
    lesson: readonly Localized[];
    questions: readonly QuizQuestion[];
}

export type LevelDef = ChallengeLevel | QuizLevel;

export type Tier = "beginner" | "advanced" | "pro";

export interface CourseDef {
    id: string;
    tier: Tier;
    title: Localized;
    description: Localized;
    levels: readonly LevelDef[];
}

/** A task in the final exam: one of the variants for its slot. */
export interface ExamTask extends TaskBase {
    /** The place in the paper; an attempt draws one task per slot. */
    slot: number;
    /** What it is worth. */
    points: number;
}

export interface ExamDef {
    course: string;
    title: Localized;
    intro: Localized;
    /** Minutes. */
    minutes: number;
    passPercent: number;
    pool: readonly ExamTask[];
}
