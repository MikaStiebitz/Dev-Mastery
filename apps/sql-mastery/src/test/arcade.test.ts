import { loadCatalogs } from "@mastery/i18n/testing";
import { localize } from "@mastery/i18n/text";
import { compareResultSets } from "@mastery/sql-engine";
import { createNodeSandboxFactory } from "@mastery/sql-engine/node";
import { describe, expect, it } from "vitest";

import { COURSES, visibleSeed } from "~/content";
import { BUG_PUZZLES, bugQuery, bugWords, drawBugRounds } from "~/lib/arcade/bugHunt";
import { CLAUSE_QUERIES, clauseKind, drawClauseRounds, LOGICAL_ORDER, logicalOrder } from "~/lib/arcade/clauseOrder";
import { ARCADE_GAMES, arcadeCoins, EMPTY_ARCADE, maxArcadeCoins, parseArcade, withRun } from "~/lib/arcade/games";
import {
    allJoinRounds,
    drawJoinRounds,
    JOIN_KINDS,
    JOIN_PAIRS,
    joinQuery,
    joinRows,
    lookalikes,
} from "~/lib/arcade/joinDetective";
import { drawResultRounds, RESULT_PUZZLES } from "~/lib/arcade/resultGuess";
import { draw, maxScore, roundPoints, shuffle } from "~/lib/arcade/scoring";
import { tableSeed } from "~/lib/arcade/types";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

/**
 * The arcade's puzzles are checked by the same SQLite the browser runs. A puzzle whose answer
 * SQLite disagrees with fails here instead of teaching something wrong.
 */

const factory = createNodeSandboxFactory();
const byteShopSeed = visibleSeed(COURSES[0]!);

async function run(seed: string, sql: string) {
    const sandbox = await factory(seed);
    try {
        return await sandbox.exec(sql);
    } finally {
        await sandbox.close();
    }
}

/** A seeded random, so drawing tests are repeatable. */
function seeded(seed = 1) {
    let state = seed;
    return () => {
        state = (state * 16807) % 2147483647;
        return (state - 1) / 2147483646;
    };
}

describe("scoring", () => {
    it("pays a base plus a time bonus, minus wrong tries, and nothing for a miss", () => {
        expect(roundPoints(true, 10)).toBe(150);
        expect(roundPoints(true, 10, 2)).toBe(100);
        expect(roundPoints(true, 0, 9)).toBe(0);
        expect(roundPoints(false, 30)).toBe(0);
        expect(maxScore(30)).toBe(6 * 250);
    });

    it("shuffles and draws without losing or repeating items", () => {
        const items = [1, 2, 3, 4, 5, 6, 7];
        expect(shuffle(items, seeded()).sort()).toEqual(items);
        const picked = draw(items, 4, seeded(3));
        expect(new Set(picked).size).toBe(4);
    });
});

describe("Clause Puzzle", () => {
    it.each(CLAUSE_QUERIES.map(query => [query.id, query] as const))("%s runs on the Byte Shop", async (_, query) => {
        const outcome = await run(byteShopSeed, `${query.clauses.join("\n")};`);
        expect(outcome.ok ? "ok" : outcome.error).toBe("ok");
        if (outcome.ok) expect(outcome.results[0]!.rows.length).toBeGreaterThan(0);
    });

    it("never has two clauses of one kind, so the run order is unambiguous", () => {
        for (const query of CLAUSE_QUERIES) {
            const kinds = query.clauses.map(clauseKind);
            expect(new Set(kinds).size, query.id).toBe(kinds.length);
            // Written order follows SQL's grammar: SELECT first, then the run order of the rest.
            expect(kinds[0], query.id).toBe("SELECT");
            const rest = kinds.slice(1).map(kind => LOGICAL_ORDER.indexOf(kind));
            expect(rest, query.id).toEqual([...rest].sort((a, b) => a - b));
        }
    });

    it("puts FROM first and SELECT after HAVING in run order", () => {
        const revenue = CLAUSE_QUERIES.find(query => query.id === "revenue")!;
        expect(logicalOrder(revenue.clauses).map(clauseKind)).toEqual([
            "FROM",
            "JOIN",
            "WHERE",
            "GROUP BY",
            "HAVING",
            "SELECT",
            "ORDER BY",
        ]);
    });

    it("draws three written rounds, then three run-order rounds, none already solved", () => {
        for (let seed = 1; seed < 40; seed++) {
            const rounds = drawClauseRounds(seeded(seed));
            expect(rounds.map(round => round.mode)).toEqual([
                "written",
                "written",
                "written",
                "logical",
                "logical",
                "logical",
            ]);
            expect(new Set(rounds.map(round => round.query.id)).size).toBe(6);
            for (const round of rounds) {
                expect(round.shuffled).not.toEqual(round.answer);
                expect([...round.shuffled].sort()).toEqual([...round.answer].sort());
            }
        }
    });
});

describe("Bug Hunt", () => {
    it.each(BUG_PUZZLES.map(puzzle => [puzzle.id, puzzle] as const))(
        "%s: the fix runs, the bug fails the way it says",
        async (_, puzzle) => {
            expect(bugWords(puzzle).filter(word => word.bug)).toHaveLength(1);
            const fixed = await run(byteShopSeed, bugQuery(puzzle, true));
            expect(fixed.ok ? "ok" : fixed.error).toBe("ok");
            const buggy = await run(byteShopSeed, bugQuery(puzzle, false));
            if (puzzle.kind === "error") {
                expect(buggy.ok, "the buggy query should fail").toBe(false);
                return;
            }
            expect(buggy.ok ? "ok" : buggy.error).toBe("ok");
            if (!buggy.ok || !fixed.ok) return;
            const comparison = compareResultSets(fixed.results.at(-1)!, buggy.results.at(-1)!, { ordered: true });
            expect(comparison.equal, "the bug should change the result").toBe(false);
        },
    );

    it("has texts in every language and unique ids", async () => {
        await loadCatalogs(catalogs);
        expect(new Set(BUG_PUZZLES.map(puzzle => puzzle.id)).size).toBe(BUG_PUZZLES.length);
        for (const puzzle of BUG_PUZZLES) {
            for (const text of [puzzle.task, puzzle.why]) {
                for (const { code } of LANGUAGES)
                    expect(localize(text, code).trim(), `${puzzle.id} ${code}`).not.toBe("");
            }
        }
        expect(drawBugRounds(seeded())).toHaveLength(6);
    });
});

describe("Guess the Result", () => {
    it.each(RESULT_PUZZLES.map(puzzle => [puzzle.id, puzzle] as const))(
        "%s: SQLite prints the answer",
        async (_, puzzle) => {
            const seed = puzzle.tables.map(tableSeed).join("\n");
            const outcome = await run(seed, puzzle.query);
            expect(outcome.ok ? "ok" : outcome.error).toBe("ok");
            if (!outcome.ok) return;
            const result = outcome.results.at(-1)!;
            expect(result.rows).toHaveLength(1);
            expect(result.columns).toHaveLength(1);
            expect(result.display[0]![0]).toBe(puzzle.answer);
            expect(new Set([puzzle.answer, ...puzzle.wrong]).size).toBe(3);
            for (const { code } of LANGUAGES) expect(localize(puzzle.why, code).trim(), code).not.toBe("");
        },
    );

    it("offers the answer among three options", () => {
        for (const round of drawResultRounds(seeded(5))) {
            expect(round.options).toHaveLength(3);
            expect(round.options).toContain(round.puzzle.answer);
        }
    });
});

describe("Join Detective", () => {
    const cases = JOIN_PAIRS.flatMap(pair => JOIN_KINDS.map(kind => [`${pair.id} ${kind}`, pair, kind] as const));

    it.each(cases)("%s: our rows are SQLite's rows", async (_, pair, kind) => {
        const seed = [pair.left, pair.right].map(tableSeed).join("\n");
        const outcome = await run(seed, joinQuery(pair, kind));
        expect(outcome.ok ? "ok" : outcome.error).toBe("ok");
        if (!outcome.ok) return;
        const ours = joinRows(pair, kind);
        const result = outcome.results.at(-1)!;
        const expected = { ...result, rows: ours, types: [], display: [] };
        expect(compareResultSets(expected, result, { ordered: false }).equal).toBe(true);
    });

    it("asks 'which join?' only where one join fits", () => {
        const rounds = allJoinRounds(seeded());
        const kindRounds = rounds.filter(round => round.type === "kind");
        expect(kindRounds.length).toBeGreaterThanOrEqual(8);
        for (const round of kindRounds) expect(lookalikes(round.pair, round.kind)).toEqual([]);
        for (const round of rounds.filter(round => round.type === "count")) {
            const options = round.options as number[];
            expect(new Set(options).size).toBe(3);
            expect(options).toContain(round.rows.length);
        }
    });

    it("alternates the two questions over six rounds", () => {
        const rounds = drawJoinRounds(seeded(7));
        expect(rounds.map(round => round.type)).toEqual(["kind", "count", "kind", "count", "kind", "count"]);
    });
});

describe("arcade records", () => {
    it("pays a game once, on its first run that scores", () => {
        const zero = withRun(EMPTY_ARCADE, "bug-hunt", 0);
        expect(zero.run.coinsEarned).toBe(0);
        const first = withRun(zero.state, "bug-hunt", 640);
        expect(first.run).toMatchObject({ coinsEarned: 20, previousBest: 0, score: 640 });
        const second = withRun(first.state, "bug-hunt", 900);
        expect(second.run).toMatchObject({ coinsEarned: 0, previousBest: 640 });
        expect(second.state.games["bug-hunt"]).toEqual({ best: 900, plays: 3, paid: true });
        expect(arcadeCoins(second.state)).toBe(20);
    });

    it("reads stored records defensively", () => {
        expect(parseArcade("nonsense")).toEqual(EMPTY_ARCADE);
        expect(parseArcade(JSON.stringify({ version: 2, games: {} }))).toEqual(EMPTY_ARCADE);
        const parsed = parseArcade(
            JSON.stringify({ version: 1, games: { "bug-hunt": { best: 12.6, plays: 2, paid: true }, chess: {} } }),
        );
        expect(parsed.games).toEqual({ "bug-hunt": { best: 13, plays: 2, paid: true } });
    });

    it("can pay at most the sum of the rewards", () => {
        expect(maxArcadeCoins()).toBe(ARCADE_GAMES.reduce((sum, game) => sum + game.coins, 0));
    });
});
