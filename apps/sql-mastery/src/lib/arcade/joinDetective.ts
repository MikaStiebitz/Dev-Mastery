import { draw, shuffle, type Random } from "./scoring";
import type { Cell, MiniTable } from "./types";

/**
 * Join Detective: two small tables and the rows a join returned. Which join was it? Other rounds
 * turn it around: here is the join, how many rows come out?
 *
 * The rows are computed here (`joinRows`), and test/arcade.test.ts checks every pair and join kind
 * against SQLite's own LEFT, RIGHT and FULL joins. A round whose rows two kinds share is never asked.
 */

export type JoinKind = "INNER" | "LEFT" | "RIGHT" | "FULL";
export const JOIN_KINDS: readonly JoinKind[] = ["INNER", "LEFT", "RIGHT", "FULL"];

export interface JoinPair {
    id: string;
    left: MiniTable;
    right: MiniTable;
    /** Short names used in the query. */
    leftAlias: string;
    rightAlias: string;
    /** `left.leftKey = right.rightKey`. */
    leftKey: string;
    rightKey: string;
    /** The column shown from each side. */
    leftShow: string;
    rightShow: string;
}

export const JOIN_PAIRS: readonly JoinPair[] = [
    {
        id: "customers-orders",
        left: {
            name: "customers",
            columns: ["id", "name"],
            rows: [
                [1, "Ada"],
                [2, "Bo"],
                [3, "Cy"],
            ],
        },
        right: {
            name: "orders",
            columns: ["id", "customer_id", "item"],
            rows: [
                [10, 1, "Lamp"],
                [11, 1, "Mug"],
                [12, 3, "Desk"],
                [13, 4, "Pen"],
            ],
        },
        leftAlias: "c",
        rightAlias: "o",
        leftKey: "id",
        rightKey: "customer_id",
        leftShow: "name",
        rightShow: "item",
    },
    {
        id: "teams-players",
        left: {
            name: "teams",
            columns: ["id", "team"],
            rows: [
                [1, "Red"],
                [2, "Blue"],
                [3, "Gold"],
            ],
        },
        right: {
            name: "players",
            columns: ["name", "team_id"],
            rows: [
                ["Ida", 1],
                ["Jon", 2],
                ["Kai", null],
            ],
        },
        leftAlias: "t",
        rightAlias: "p",
        leftKey: "id",
        rightKey: "team_id",
        leftShow: "team",
        rightShow: "name",
    },
    {
        id: "products-reviews",
        left: {
            name: "products",
            columns: ["id", "name"],
            rows: [
                [1, "Pad"],
                [2, "Cable"],
                [3, "Dock"],
            ],
        },
        right: {
            name: "reviews",
            columns: ["product_id", "stars"],
            rows: [
                [1, 5],
                [1, 3],
                [3, 4],
                [9, 1],
            ],
        },
        leftAlias: "p",
        rightAlias: "r",
        leftKey: "id",
        rightKey: "product_id",
        leftShow: "name",
        rightShow: "stars",
    },
    {
        id: "authors-books",
        left: {
            name: "authors",
            columns: ["id", "author"],
            rows: [
                [1, "Lem"],
                [2, "Le Guin"],
                [3, "Ende"],
                [4, "Kafka"],
            ],
        },
        right: {
            name: "books",
            columns: ["title", "author_id"],
            rows: [
                ["Solaris", 1],
                ["Momo", 3],
                ["Dune", 7],
            ],
        },
        leftAlias: "a",
        rightAlias: "b",
        leftKey: "id",
        rightKey: "author_id",
        leftShow: "author",
        rightShow: "title",
    },
];

function column(table: MiniTable, name: string): number {
    const index = table.columns.indexOf(name);
    if (index < 0) throw new Error(`${table.name} has no column ${name}`);
    return index;
}

/** The query this pair and kind stand for. */
export function joinQuery(pair: JoinPair, kind: JoinKind | "?"): string {
    const { leftAlias: l, rightAlias: r } = pair;
    const join = kind === "?" ? "??? JOIN" : kind === "INNER" ? "JOIN" : `${kind} JOIN`;
    return (
        `SELECT ${l}.${pair.leftShow}, ${r}.${pair.rightShow}\n` +
        `FROM ${pair.left.name} AS ${l}\n` +
        `${join} ${pair.right.name} AS ${r} ON ${r}.${pair.rightKey} = ${l}.${pair.leftKey};`
    );
}

/**
 * The rows the join returns, in SQLite's order: left rows in table order with their matches, then
 * (RIGHT, FULL) the right rows nothing matched. NULL never matches, not even NULL.
 */
export function joinRows(pair: JoinPair, kind: JoinKind): Cell[][] {
    const lk = column(pair.left, pair.leftKey);
    const rk = column(pair.right, pair.rightKey);
    const ls = column(pair.left, pair.leftShow);
    const rs = column(pair.right, pair.rightShow);
    const matches = (a: Cell, b: Cell) => a !== null && b !== null && a === b;
    const rows: Cell[][] = [];
    const usedRight = new Set<number>();
    for (const left of pair.left.rows) {
        let matched = false;
        pair.right.rows.forEach((right, index) => {
            if (!matches(left[lk]!, right[rk]!)) return;
            matched = true;
            usedRight.add(index);
            rows.push([left[ls]!, right[rs]!]);
        });
        if (!matched && (kind === "LEFT" || kind === "FULL")) rows.push([left[ls]!, null]);
    }
    if (kind === "RIGHT" || kind === "FULL") {
        pair.right.rows.forEach((right, index) => {
            if (!usedRight.has(index)) rows.push([null, right[rs]!]);
        });
    }
    return rows;
}

/** Row multisets compared without order. */
function sameRows(a: Cell[][], b: Cell[][]): boolean {
    const key = (rows: Cell[][]) =>
        rows
            .map(row => JSON.stringify(row))
            .sort()
            .join("\n");
    return key(a) === key(b);
}

/** The kinds that would return exactly the same rows as `kind` on this pair. */
export function lookalikes(pair: JoinPair, kind: JoinKind): JoinKind[] {
    const rows = joinRows(pair, kind);
    return JOIN_KINDS.filter(other => other !== kind && sameRows(rows, joinRows(pair, other)));
}

export type JoinRound =
    | { type: "kind"; pair: JoinPair; kind: JoinKind; rows: Cell[][]; options: readonly JoinKind[] }
    | { type: "count"; pair: JoinPair; kind: JoinKind; rows: Cell[][]; options: readonly number[] };

/** Three row counts to choose from: the right one and two that other joins or a near miss give. */
export function countOptions(pair: JoinPair, kind: JoinKind, random: Random = Math.random): number[] {
    const answer = joinRows(pair, kind).length;
    const others = [...new Set(JOIN_KINDS.map(k => joinRows(pair, k).length))].filter(n => n !== answer);
    const near = [answer + 1, answer - 1, answer + 2].filter(n => n >= 0 && n !== answer);
    const wrong = [...new Set([...shuffle(others, random), ...near])].slice(0, 2);
    return shuffle([answer, ...wrong], random);
}

/** Every round that has exactly one right answer. */
export function allJoinRounds(random: Random = Math.random): JoinRound[] {
    const rounds: JoinRound[] = [];
    for (const pair of JOIN_PAIRS) {
        for (const kind of JOIN_KINDS) {
            const rows = joinRows(pair, kind);
            if (lookalikes(pair, kind).length === 0) {
                rounds.push({ type: "kind", pair, kind, rows, options: JOIN_KINDS });
            }
            rounds.push({ type: "count", pair, kind, rows, options: countOptions(pair, kind, random) });
        }
    }
    return rounds;
}

/** Six rounds, half "which join?" and half "how many rows?", alternating. */
export function drawJoinRounds(random: Random = Math.random, rounds = 6): JoinRound[] {
    const all = allJoinRounds(random);
    const kinds = draw(
        all.filter(round => round.type === "kind"),
        Math.ceil(rounds / 2),
        random,
    );
    const counts = draw(
        all.filter(round => round.type === "count"),
        Math.floor(rounds / 2),
        random,
    );
    const mixed: JoinRound[] = [];
    for (let index = 0; index < rounds; index++) {
        const next = index % 2 === 0 ? kinds[index / 2] : counts[(index - 1) / 2];
        if (next) mixed.push(next);
    }
    return mixed;
}
