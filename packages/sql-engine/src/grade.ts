/**
 * Grades a learner's work in a SQL level by what it produces, not by what was typed.
 *
 * Every level has a model solution. The learner's scripts are replayed on a fresh copy of the
 * level's data and compared with the solution's outcome, twice: once on the data the learner sees,
 * and once on a hidden variant with different rows. A query that returns the right rows for the
 * visible data but hard-codes them (`SELECT 'Anna'`) fails on the hidden variant, and the result
 * says so, so the hint can explain it instead of just saying "wrong".
 *
 * Two kinds of task:
 * - `query`: the answer is the last result set of the learner's latest script.
 * - `state`: the answer is what a check query sees after all of the learner's scripts ran
 *   (INSERT, UPDATE, DELETE, CREATE TABLE …). This mirrors the Git final exam, which only looks at
 *   the repository's state, never at the commands.
 *
 * Replaying the whole history (failed scripts included, because a failed script can leave earlier
 * statements applied) on a fresh database keeps grading independent of whatever the live console
 * database went through, and works the same in the browser and in Node.
 */
import { compareResultSets, type Comparison, type CompareOptions } from "./compare";
import { usesKeyword } from "./lexer";
import type { ExecOutcome, ResultSet, SandboxFactory, SqlSandbox } from "./types";

export interface SqlTask {
    kind: "query" | "state";
    /** The model solution, run on each dataset to produce the expected answer. */
    solution: string;
    /** For `state` tasks: the query whose result is compared. Should have an ORDER BY. */
    checkQuery?: string;
    /** Row order is part of the answer. */
    ordered?: boolean;
    /** Column names are part of the answer. */
    columnNames?: boolean;
    /** The task names no column order, so the right columns in any order count (see `CompareOptions`). */
    anyColumnOrder?: boolean;
    /**
     * Keyword phrases the learner's SQL must use, e.g. `["JOIN"]` or `["GROUP BY"]`: in the latest
     * script of a `query` task, in any script of a `state` task.
     */
    requireKeywords?: string[];
    /**
     * For `state` tasks that say "together or not at all": the changes must have been saved as one
     * transaction, not statement by statement.
     */
    atomic?: boolean;
}

export interface SqlDatasets {
    /** The data the learner sees and plays with. */
    visible: string;
    /** Same tables, different rows. Catches answers that only fit the visible rows. */
    hidden?: string;
}

export interface GradeInput {
    factory: SandboxFactory;
    datasets: SqlDatasets;
    task: SqlTask;
    /** Every script the learner ran in this level, oldest first; the last one is being graded. */
    history: string[];
}

export interface DatasetVerdict {
    comparison: Comparison;
    /** The learner's answer, for showing next to the expected one. */
    actual?: ResultSet;
    expected?: ResultSet;
    /** The learner's latest script failed on this dataset (message from SQLite). */
    error?: string;
    /** `state` tasks: a transaction was still open after the last script, so it was not saved. */
    openTransaction?: boolean;
    /** How many transactions with changed rows the learner's scripts committed. */
    commits?: number;
}

export interface GradeResult {
    passed: boolean;
    visible: DatasetVerdict;
    /** Absent when the level has no hidden dataset, or when the visible one already failed. */
    hidden?: DatasetVerdict;
    /** Required keyword phrases the learner did not use (see `SqlTask.requireKeywords`). */
    missingKeywords: string[];
    /** The task is `atomic` and the changes were not saved as one transaction. */
    notAtomic?: boolean;
}

async function withSandbox<T>(factory: SandboxFactory, seed: string, use: (box: SqlSandbox) => Promise<T>): Promise<T> {
    const box = await factory(seed);
    try {
        return await use(box);
    } finally {
        await box.close();
    }
}

const lastSet = (outcome: ExecOutcome): ResultSet | undefined =>
    outcome.ok ? outcome.results[outcome.results.length - 1] : undefined;

async function answerOf(box: SqlSandbox, task: SqlTask, scripts: string[]) {
    let last: ExecOutcome | undefined;
    let commits = 0;
    for (const script of scripts) {
        last = await box.exec(script);
        commits += last.commits ?? 0;
    }
    if (task.kind === "query") {
        if (!last) return { error: undefined, set: undefined };
        return { error: last.ok ? undefined : last.error, set: lastSet(last) };
    }
    if (!task.checkQuery) throw new Error("A state task needs a checkQuery.");
    // What a state task asks for has to be saved: an open transaction is thrown away first, as
    // closing the database would. ROLLBACK succeeds only when there is one.
    const openTransaction = (await box.exec("ROLLBACK;")).ok;
    const check = await box.exec(task.checkQuery);
    if (!check.ok) return { error: check.error, set: undefined, openTransaction, commits };
    return { error: last && !last.ok ? last.error : undefined, set: lastSet(check), openTransaction, commits };
}

async function verdictOn(input: GradeInput, seed: string): Promise<DatasetVerdict> {
    const { factory, task, history } = input;
    const expected = await withSandbox(factory, seed, async box => {
        const answer = await answerOf(box, task, [task.solution]);
        if (answer.error || !answer.set) {
            throw new Error(`The model solution fails on its own data: ${answer.error ?? "no result"}`);
        }
        return answer.set;
    });
    const actual = await withSandbox(factory, seed, box => answerOf(box, task, history));
    const options: CompareOptions = {
        ordered: task.ordered ?? false,
        columnNames: task.columnNames ?? false,
        anyColumnOrder: task.anyColumnOrder ?? false,
    };
    return {
        comparison: compareResultSets(actual.set, expected, options),
        actual: actual.set,
        expected,
        ...(actual.error ? { error: actual.error } : {}),
        ...(actual.openTransaction ? { openTransaction: true } : {}),
        ...(actual.commits === undefined ? {} : { commits: actual.commits }),
    };
}

export async function gradeAttempt(input: GradeInput): Promise<GradeResult> {
    const latest = input.history[input.history.length - 1] ?? "";
    // A query task is answered by its latest script, so that is where the keyword must be. A state
    // task is answered by everything that ran: `ALTER TABLE` in one run and the `UPDATE` in the next
    // is as right as both in one script, and the first cannot be run a second time.
    const scripts = input.task.kind === "state" ? input.history : [latest];
    const missingKeywords = (input.task.requireKeywords ?? []).filter(
        phrase => !scripts.some(script => usesKeyword(script, phrase)),
    );

    const visible = await verdictOn(input, input.datasets.visible);
    // One transaction saved all of it: none would be no change at all, two or more mean a moment
    // where only half had happened.
    const notAtomic = input.task.atomic === true && visible.commits !== 1;
    const clean = missingKeywords.length === 0 && !notAtomic;
    const flags = notAtomic ? { notAtomic } : {};
    if (!visible.comparison.equal || !input.datasets.hidden) {
        return { passed: visible.comparison.equal && clean, visible, missingKeywords, ...flags };
    }
    const hidden = await verdictOn(input, input.datasets.hidden);
    return { passed: hidden.comparison.equal && clean, visible, hidden, missingKeywords, ...flags };
}
