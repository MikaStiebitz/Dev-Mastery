import { describe, expect, it } from "vitest";

import { gradeAttempt, type SqlDatasets, type SqlTask } from "../src/grade";
import { createNodeSandboxFactory } from "../src/node";

const SCHEMA = "CREATE TABLE kunden (id INTEGER PRIMARY KEY, name TEXT NOT NULL, stadt TEXT, punkte INTEGER);";
const datasets: SqlDatasets = {
    visible: `${SCHEMA} INSERT INTO kunden VALUES (1,'Anna','Berlin',30),(2,'Ben','Hamburg',20),(3,'Cem','Berlin',10);`,
    hidden: `${SCHEMA} INSERT INTO kunden VALUES (1,'Dora','Berlin',5),(2,'Emil','Köln',50),(3,'Finn','Berlin',15),(4,'Gül','Berlin',25);`,
};
const factory = createNodeSandboxFactory();

const berlinTask: SqlTask = {
    kind: "query",
    solution: "SELECT name FROM kunden WHERE stadt = 'Berlin';",
    requireKeywords: ["WHERE"],
};

describe("gradeAttempt for query tasks", () => {
    it("passes a correct query written differently from the solution", async () => {
        const result = await gradeAttempt({
            factory,
            datasets,
            task: berlinTask,
            history: ["select k.name as wer from kunden k where k.stadt in ('Berlin') order by punkte;"],
        });
        expect(result.passed).toBe(true);
        expect(result.hidden?.comparison).toEqual({ equal: true });
    });

    it("catches an answer that only fits the visible rows", async () => {
        const result = await gradeAttempt({
            factory,
            datasets,
            task: berlinTask,
            history: ["SELECT name FROM kunden WHERE id IN (1, 3);"],
        });
        expect(result.passed).toBe(false);
        expect(result.visible.comparison).toEqual({ equal: true });
        expect(result.hidden?.comparison).toEqual({
            equal: false,
            mismatch: { kind: "rowCount", expected: 3, actual: 2 },
        });
    });

    it("explains a wrong answer on the visible data and skips the hidden one", async () => {
        const result = await gradeAttempt({
            factory,
            datasets,
            task: berlinTask,
            history: ["SELECT name, stadt FROM kunden WHERE stadt = 'Berlin';"],
        });
        expect(result.passed).toBe(false);
        expect(result.visible.comparison).toEqual({
            equal: false,
            mismatch: { kind: "columnCount", expected: 1, actual: 2 },
        });
        expect(result.hidden).toBeUndefined();
    });

    it("grades only the latest script but replays the earlier ones", async () => {
        const result = await gradeAttempt({
            factory,
            datasets,
            task: berlinTask,
            history: [
                "SELECT * FROM kunden;",
                "CREATE VIEW berliner AS SELECT * FROM kunden WHERE stadt = 'Berlin';",
                "SELECT name FROM berliner WHERE 1;",
            ],
        });
        expect(result.passed).toBe(true);
    });

    it("requires keywords in the latest script", async () => {
        const result = await gradeAttempt({
            factory,
            datasets,
            task: { ...berlinTask, requireKeywords: ["WHERE", "ORDER BY"] },
            history: ["SELECT name FROM kunden WHERE stadt = 'Berlin';"],
        });
        expect(result.passed).toBe(false);
        expect(result.missingKeywords).toEqual(["ORDER BY"]);
    });

    it("respects order only when the task asks for it", async () => {
        const task: SqlTask = {
            kind: "query",
            solution: "SELECT name FROM kunden ORDER BY punkte DESC;",
            ordered: true,
        };
        const wrongOrder = await gradeAttempt({
            factory,
            datasets,
            task,
            history: ["SELECT name FROM kunden ORDER BY punkte;"],
        });
        expect(wrongOrder.visible.comparison).toEqual({ equal: false, mismatch: { kind: "order" } });
        const right = await gradeAttempt({
            factory,
            datasets,
            task,
            history: ["SELECT name FROM kunden ORDER BY 0 - punkte;"],
        });
        expect(right.passed).toBe(true);
    });

    it("reports the SQLite error of a failing latest script", async () => {
        const result = await gradeAttempt({
            factory,
            datasets,
            task: berlinTask,
            history: ["SELECT nam FROM kunden WHERE 1;"],
        });
        expect(result.passed).toBe(false);
        expect(result.visible.error).toBe("no such column: nam");
        expect(result.visible.comparison).toEqual({ equal: false, mismatch: { kind: "noResult" } });
    });

    it("refuses a level whose solution does not run", async () => {
        await expect(
            gradeAttempt({
                factory,
                datasets,
                task: { kind: "query", solution: "SELECT nope;" },
                history: ["SELECT 1;"],
            }),
        ).rejects.toThrow(/model solution fails/);
    });
});

describe("gradeAttempt for state tasks", () => {
    const task: SqlTask = {
        kind: "state",
        solution: "UPDATE kunden SET punkte = punkte + 5 WHERE stadt = 'Berlin';",
        checkQuery: "SELECT id, punkte FROM kunden ORDER BY id;",
        ordered: true,
    };

    it("compares the resulting table, however it was reached", async () => {
        const result = await gradeAttempt({
            factory,
            datasets,
            task,
            history: [
                "SELECT * FROM kunden;",
                "UPDATE kunden SET punkte = punkte + 2 WHERE stadt = 'Berlin';",
                "UPDATE kunden SET punkte = punkte + 3 WHERE stadt = 'Berlin';",
            ],
        });
        expect(result.passed).toBe(true);
    });

    it("catches an update that hard-codes ids", async () => {
        const result = await gradeAttempt({
            factory,
            datasets,
            task,
            history: ["UPDATE kunden SET punkte = punkte + 5 WHERE id IN (1, 3);"],
        });
        expect(result.visible.comparison.equal).toBe(true);
        expect(result.passed).toBe(false);
        expect(result.hidden?.comparison).toMatchObject({ equal: false, mismatch: { kind: "rows" } });
    });

    it("replays a failed script's earlier statements, which SQLite kept", async () => {
        const result = await gradeAttempt({
            factory,
            datasets,
            task,
            history: ["UPDATE kunden SET punkte = punkte + 5 WHERE stadt = 'Berlin'; SELECT * FROM nope;"],
        });
        expect(result.passed).toBe(true);
        expect(result.visible.error).toBe("no such table: nope");
    });

    it("finds a required keyword in any script of a state task, not only the latest", async () => {
        const twoSteps: SqlTask = {
            kind: "state",
            solution:
                "ALTER TABLE kunden ADD COLUMN vip INTEGER DEFAULT 0; UPDATE kunden SET vip = 1 WHERE punkte >= 20;",
            checkQuery: "SELECT id, vip FROM kunden ORDER BY id;",
            ordered: true,
            requireKeywords: ["ALTER TABLE"],
        };
        // Run one after the other, the way a learner checks each step: the ALTER cannot be repeated.
        const stepByStep = await gradeAttempt({
            factory,
            datasets,
            task: twoSteps,
            history: [
                "ALTER TABLE kunden ADD COLUMN vip INTEGER DEFAULT 0;",
                "UPDATE kunden SET vip = 1 WHERE punkte >= 20;",
            ],
        });
        expect(stepByStep.missingKeywords).toEqual([]);
        expect(stepByStep.passed).toBe(true);

        // Still required: the right state reached without the keyword does not pass.
        const without = await gradeAttempt({
            factory,
            datasets,
            task: { ...twoSteps, requireKeywords: ["ALTER TABLE", "CASE"] },
            history: [
                "ALTER TABLE kunden ADD COLUMN vip INTEGER DEFAULT 0;",
                "UPDATE kunden SET vip = 1 WHERE punkte >= 20;",
            ],
        });
        expect(without.passed).toBe(false);
        expect(without.missingKeywords).toEqual(["CASE"]);
    });

    it("replays a script stopped by the time budget up to the statement that was stopped", async () => {
        // The live console keeps the UPDATE of such a script, so the grader has to as well.
        const runaway = "WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c) SELECT count(*) FROM c;";
        const result = await gradeAttempt({
            factory: createNodeSandboxFactory(undefined, { budgetMs: 100 }),
            datasets,
            task,
            history: [`UPDATE kunden SET punkte = punkte + 5 WHERE stadt = 'Berlin'; ${runaway}`],
        });
        expect(result.passed).toBe(true);
        expect(result.visible.error).toBe("interrupted");
    });
});

describe("state tasks and transactions", () => {
    const moveTask: SqlTask = {
        kind: "state",
        solution:
            "BEGIN; CREATE TABLE IF NOT EXISTS alt (id INTEGER, name TEXT); INSERT INTO alt SELECT id, name FROM kunden WHERE punkte < 25; DELETE FROM kunden WHERE punkte < 25; COMMIT;",
        checkQuery: "SELECT 'alt', name FROM alt UNION ALL SELECT 'neu', name FROM kunden ORDER BY 1, 2;",
        ordered: true,
        atomic: true,
    };
    const withTable: SqlDatasets = {
        visible: `${datasets.visible} CREATE TABLE alt (id INTEGER, name TEXT);`,
        hidden: `${datasets.hidden} CREATE TABLE alt (id INTEGER, name TEXT);`,
    };
    const insert = "INSERT INTO alt SELECT id, name FROM kunden WHERE punkte < 25;";
    const remove = "DELETE FROM kunden WHERE punkte < 25;";
    const grade = (history: string[]) => gradeAttempt({ factory, datasets: withTable, task: moveTask, history });

    it.each([
        ["one script", [`BEGIN; ${insert} ${remove} COMMIT;`]],
        ["one statement per run", ["BEGIN;", insert, remove, "COMMIT;"]],
        ["END instead of COMMIT", [`BEGIN IMMEDIATE; ${insert} ${remove} END;`]],
        ["a savepoint as the transaction", [`SAVEPOINT s; ${insert} ${remove} RELEASE s;`]],
        ["a rolled back try first", [`BEGIN; ${remove} ROLLBACK;`, `BEGIN; ${insert} ${remove} COMMIT;`]],
        ["the block run twice", [`BEGIN; ${insert} ${remove} COMMIT;`, `BEGIN; ${insert} ${remove} COMMIT;`]],
    ])("accepts changes saved together: %s", async (_name, history) => {
        const result = await grade(history);
        expect(result.notAtomic).toBeUndefined();
        expect(result.passed).toBe(true);
    });

    it.each([
        ["statement by statement", [insert, remove]],
        ["an empty transaction in front", [`BEGIN; COMMIT; ${insert} ${remove}`]],
        ["two transactions", [`BEGIN; ${insert} COMMIT; BEGIN; ${remove} COMMIT;`]],
        ["half inside", [`${insert} BEGIN; ${remove} COMMIT;`]],
    ])("refuses changes saved apart: %s", async (_name, history) => {
        const result = await grade(history);
        expect(result.visible.comparison).toEqual({ equal: true });
        expect(result.notAtomic).toBe(true);
        expect(result.passed).toBe(false);
    });

    it("does not count what was never committed", async () => {
        const result = await grade([`BEGIN; ${insert} ${remove}`]);
        expect(result.passed).toBe(false);
        expect(result.visible.openTransaction).toBe(true);
    });

    it("discards an open transaction for any state task", async () => {
        const task: SqlTask = { ...moveTask, atomic: false };
        const result = await gradeAttempt({ factory, datasets: withTable, task, history: [`BEGIN; ${insert}`] });
        expect(result.visible.openTransaction).toBe(true);
        expect(result.notAtomic).toBeUndefined();
        expect(result.passed).toBe(false);
    });
});
