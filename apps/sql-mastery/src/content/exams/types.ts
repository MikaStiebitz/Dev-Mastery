import type { SqlTask } from "@mastery/sql-engine";

import type { Localized } from "../types";

/**
 * One task of a course's final exam. Unlike a level it has no lesson, no objectives and no hints:
 * only what to do. It is graded the way levels are, by what the learner's SQL produces on the data
 * they see and on the hidden variant.
 */
export interface ExamTask {
    /** Stable id, saved in a running attempt and in the last attempt's record. */
    id: string;
    /**
     * Which part of the course the task tests. An attempt draws one task per slot, so every attempt
     * covers the same skills in the same order; a slot has several variants so a retake differs.
     */
    slot: number;
    title: Localized;
    goal: Localized;
    /** Which table the table view opens on. */
    focusTable: string;
    task: SqlTask;
    /** SQL that runs on the hidden variant before this task is graded, for a case the shop's rows do not have. */
    hiddenExtra?: string;
}

/** A course's final exam: its rules and its pool of tasks. */
export interface ExamPaper {
    /** The course id this exam belongs to. */
    course: string;
    /** Time for the whole exam. */
    minutes: number;
    /** Tasks that must be solved to pass, out of one per slot. */
    passMark: number;
    pool: readonly ExamTask[];
}
