import type { Localized } from "~/content";

import { draw, shuffle, type Random } from "./scoring";
import type { MiniTable } from "./types";

/**
 * Guess the Result: a tiny table, a query, three possible answers. The traps are the ones that bite
 * in real work: NULL in counts, sums and comparisons, integer division, NULL as its own group.
 *
 * Every query returns one value. `answer` is written exactly as SQLite prints it (REAL `7.0` stays
 * `7.0`, NULL is `NULL`); test/arcade.test.ts runs each query in SQLite and compares.
 */

export interface ResultPuzzle {
    id: string;
    /** The tables the query reads. Empty for a query on literals alone. */
    tables: readonly MiniTable[];
    query: string;
    answer: string;
    /** Two wrong answers that a reasonable guess would give. */
    wrong: readonly [string, string];
    why: Localized;
}

export const PLAYERS: MiniTable = {
    name: "players",
    columns: ["name", "team", "points"],
    rows: [
        ["Ada", "red", 10],
        ["Bo", "blue", null],
        ["Cy", "red", 7],
        ["Di", null, 4],
    ],
};

export const RESULT_PUZZLES: readonly ResultPuzzle[] = [
    {
        id: "count-star",
        tables: [PLAYERS],
        query: "SELECT COUNT(*) FROM players;",
        answer: "4",
        wrong: ["3", "2"],
        why: {
            en: "COUNT(*) counts rows, whatever is in them: 4.",
            de: "COUNT(*) zählt Zeilen, egal was drinsteht: 4.",
        },
    },
    {
        id: "count-column",
        tables: [PLAYERS],
        query: "SELECT COUNT(points) FROM players;",
        answer: "3",
        wrong: ["4", "NULL"],
        why: {
            en: "COUNT(column) skips NULL. Bo has no points, so 3.",
            de: "COUNT(spalte) überspringt NULL. Bo hat keine Punkte, also 3.",
        },
    },
    {
        id: "avg-null",
        tables: [PLAYERS],
        query: "SELECT AVG(points) FROM players;",
        answer: "7.0",
        wrong: ["5.25", "NULL"],
        why: {
            en: "AVG ignores NULL: 21 divided by 3 rows with points, not by 4.",
            de: "AVG ignoriert NULL: 21 geteilt durch 3 Zeilen mit Punkten, nicht durch 4.",
        },
    },
    {
        id: "distinct-team",
        tables: [PLAYERS],
        query: "SELECT COUNT(DISTINCT team) FROM players;",
        answer: "2",
        wrong: ["3", "4"],
        why: {
            en: "DISTINCT keeps red and blue. COUNT skips the NULL, so 2.",
            de: "DISTINCT behält red und blue. COUNT überspringt das NULL, also 2.",
        },
    },
    {
        id: "not-red",
        tables: [PLAYERS],
        query: "SELECT COUNT(*) FROM players WHERE team <> 'red';",
        answer: "1",
        wrong: ["2", "3"],
        why: {
            en: "Di's team is NULL, and NULL <> 'red' is not true but unknown. Only Bo counts.",
            de: "Dis Team ist NULL, und NULL <> 'red' ist nicht wahr, sondern unbekannt. Nur Bo zählt.",
        },
    },
    {
        id: "group-null",
        tables: [PLAYERS],
        query: "SELECT COUNT(*) FROM (SELECT team FROM players GROUP BY team);",
        answer: "3",
        wrong: ["2", "4"],
        why: {
            en: "GROUP BY puts all NULLs into one group of their own: red, blue and NULL.",
            de: "GROUP BY steckt alle NULL-Werte in eine eigene Gruppe: red, blue und NULL.",
        },
    },
    {
        id: "order-null-first",
        tables: [PLAYERS],
        query: "SELECT name FROM players ORDER BY points LIMIT 1;",
        answer: "Bo",
        wrong: ["Di", "Ada"],
        why: {
            en: "SQLite sorts NULL before every number when sorting upwards, so Bo comes first.",
            de: "SQLite sortiert NULL aufsteigend vor jede Zahl, deshalb kommt Bo zuerst.",
        },
    },
    {
        id: "sum-empty",
        tables: [PLAYERS],
        query: "SELECT SUM(points) FROM players WHERE team = 'green';",
        answer: "NULL",
        wrong: ["0", "21"],
        why: {
            en: "No row matches, and SUM of nothing is NULL, not 0. TOTAL() would give 0.0.",
            de: "Keine Zeile passt, und SUM über nichts ist NULL, nicht 0. TOTAL() gäbe 0.0.",
        },
    },
    {
        id: "in-null",
        tables: [PLAYERS],
        query: "SELECT COUNT(*) FROM players WHERE team IN ('red', NULL);",
        answer: "2",
        wrong: ["3", "1"],
        why: {
            en: "IN compares with =, and = NULL is never true. Di is not found, only the two reds.",
            de: "IN vergleicht mit =, und = NULL ist nie wahr. Di wird nicht gefunden, nur die zwei Roten.",
        },
    },
    {
        id: "coalesce",
        tables: [PLAYERS],
        query: "SELECT COALESCE(team, 'none') FROM players WHERE name = 'Di';",
        answer: "none",
        wrong: ["NULL", "Di"],
        why: {
            en: "COALESCE returns its first argument that is not NULL.",
            de: "COALESCE liefert sein erstes Argument, das nicht NULL ist.",
        },
    },
    {
        id: "integer-division",
        tables: [],
        query: "SELECT 7 / 2;",
        answer: "3",
        wrong: ["3.5", "4"],
        why: {
            en: "Two integers divide as integers and the rest is dropped. 7 / 2.0 would give 3.5.",
            de: "Zwei ganze Zahlen werden ganzzahlig geteilt, der Rest fällt weg. 7 / 2.0 ergäbe 3.5.",
        },
    },
    {
        id: "null-equals-null",
        tables: [],
        query: "SELECT NULL = NULL;",
        answer: "NULL",
        wrong: ["1", "0"],
        why: {
            en: "Comparing with NULL gives NULL (unknown), even NULL with itself. That is why IS NULL exists.",
            de: "Ein Vergleich mit NULL ergibt NULL (unbekannt), sogar NULL mit sich selbst. Dafür gibt es IS NULL.",
        },
    },
    {
        id: "concat-null",
        tables: [],
        query: "SELECT 'SQL' || NULL;",
        answer: "NULL",
        wrong: ["SQL", "SQLNULL"],
        why: {
            en: "Almost anything combined with NULL becomes NULL, text too.",
            de: "Fast alles, was mit NULL verknüpft wird, wird NULL, auch Text.",
        },
    },
    {
        id: "round-half",
        tables: [],
        query: "SELECT ROUND(2.5);",
        answer: "3.0",
        wrong: ["2.0", "2.5"],
        why: {
            en: "SQLite rounds halves away from zero, and ROUND returns a REAL: 3.0.",
            de: "SQLite rundet Hälften von der Null weg, und ROUND liefert eine Kommazahl: 3.0.",
        },
    },
    {
        id: "null-and-false",
        tables: [],
        query: "SELECT NULL AND 0;",
        answer: "0",
        wrong: ["NULL", "1"],
        why: {
            en: "Whatever the unknown is, AND with false is false: 0. NULL AND 1 would stay NULL.",
            de: "Was auch immer das Unbekannte ist, AND mit falsch bleibt falsch: 0. NULL AND 1 bliebe NULL.",
        },
    },
];

export interface ResultRound {
    puzzle: ResultPuzzle;
    /** The answer and the two wrong ones, shuffled. */
    options: readonly string[];
}

export function drawResultRounds(random: Random = Math.random, rounds = 6): ResultRound[] {
    return draw(RESULT_PUZZLES, rounds, random).map(puzzle => ({
        puzzle,
        options: shuffle([puzzle.answer, ...puzzle.wrong], random),
    }));
}
