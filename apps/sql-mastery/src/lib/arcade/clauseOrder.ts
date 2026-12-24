import { draw, shuffle, type Random } from "./scoring";

/**
 * Clause Puzzle: a query's clauses come shuffled and the player taps them back in order.
 *
 * The first rounds ask for the order the clauses are *written* in. The later ones ask for the order
 * the database *runs* them in (FROM first, SELECT late), which is why most databases refuse an alias
 * from SELECT in WHERE (SQLite allows it). Every query runs on the Byte Shop data in test/arcade.test.ts.
 */

export type ClauseKind = "SELECT" | "FROM" | "JOIN" | "WHERE" | "GROUP BY" | "HAVING" | "ORDER BY" | "LIMIT";

/** The order SQL evaluates a query's clauses in. */
export const LOGICAL_ORDER: readonly ClauseKind[] = [
    "FROM",
    "JOIN",
    "WHERE",
    "GROUP BY",
    "HAVING",
    "SELECT",
    "ORDER BY",
    "LIMIT",
];

export interface ClauseQuery {
    id: string;
    /** The clauses in written order. */
    clauses: readonly string[];
}

export const CLAUSE_QUERIES: readonly ClauseQuery[] = [
    { id: "price-filter", clauses: ["SELECT name, price", "FROM products", "WHERE price > 20", "ORDER BY price DESC"] },
    { id: "sold-out", clauses: ["SELECT name", "FROM products", "WHERE stock = 0", "ORDER BY name"] },
    { id: "newest-customers", clauses: ["SELECT name, joined", "FROM customers", "ORDER BY joined DESC", "LIMIT 3"] },
    {
        id: "cities",
        clauses: ["SELECT DISTINCT city", "FROM customers", "WHERE email IS NOT NULL", "ORDER BY city"],
    },
    {
        id: "categories",
        clauses: [
            "SELECT category, COUNT(*) AS n",
            "FROM products",
            "GROUP BY category",
            "HAVING COUNT(*) > 3",
            "ORDER BY n DESC",
        ],
    },
    {
        id: "status-items",
        clauses: ["SELECT status, SUM(quantity) AS items", "FROM orders", "GROUP BY status", "ORDER BY items DESC"],
    },
    {
        id: "top-in-stock",
        clauses: [
            "SELECT category, MAX(price) AS top",
            "FROM products",
            "WHERE stock > 0",
            "GROUP BY category",
            "ORDER BY top DESC",
        ],
    },
    {
        id: "shipped",
        clauses: [
            "SELECT c.name, o.quantity",
            "FROM orders AS o",
            "JOIN customers AS c ON c.id = o.customer_id",
            "WHERE o.status = 'shipped'",
            "ORDER BY o.quantity DESC",
            "LIMIT 5",
        ],
    },
    {
        id: "revenue",
        clauses: [
            "SELECT p.category, SUM(o.quantity * p.price) AS revenue",
            "FROM orders AS o",
            "JOIN products AS p ON p.id = o.product_id",
            "WHERE o.status <> 'cancelled'",
            "GROUP BY p.category",
            "HAVING revenue > 50",
            "ORDER BY revenue DESC",
        ],
    },
    {
        id: "popular",
        clauses: [
            "SELECT p.name, COUNT(o.id) AS sold",
            "FROM products AS p",
            "LEFT JOIN orders AS o ON o.product_id = p.id",
            "GROUP BY p.id",
            "ORDER BY sold DESC",
            "LIMIT 3",
        ],
    },
    {
        id: "big-buyers",
        clauses: [
            "SELECT customer_id, SUM(quantity) AS items",
            "FROM orders",
            "WHERE status = 'shipped'",
            "GROUP BY customer_id",
            "HAVING SUM(quantity) >= 2",
        ],
    },
    {
        id: "cheap-games",
        clauses: ["SELECT name, price", "FROM products", "WHERE category = 'Game'", "ORDER BY price", "LIMIT 3"],
    },
];

/** The clause's kind, read from its first keyword. */
export function clauseKind(clause: string): ClauseKind {
    const upper = clause.trim().toUpperCase();
    if (/^(LEFT |RIGHT |FULL |INNER |CROSS )?(OUTER )?JOIN\b/.test(upper)) return "JOIN";
    for (const kind of ["SELECT", "FROM", "WHERE", "GROUP BY", "HAVING", "ORDER BY", "LIMIT"] as const) {
        if (upper.startsWith(kind)) return kind;
    }
    throw new Error(`Unknown clause: ${clause}`);
}

export type ClauseMode = "written" | "logical";

export interface ClauseRound {
    query: ClauseQuery;
    mode: ClauseMode;
    /** The clauses as the player sees them, shuffled. */
    shuffled: readonly string[];
    /** The clauses in the order this round asks for. */
    answer: readonly string[];
}

/** The clauses in the order the database runs them. */
export function logicalOrder(clauses: readonly string[]): string[] {
    return [...clauses].sort((a, b) => LOGICAL_ORDER.indexOf(clauseKind(a)) - LOGICAL_ORDER.indexOf(clauseKind(b)));
}

function makeRound(query: ClauseQuery, mode: ClauseMode, random: Random): ClauseRound {
    const answer = mode === "written" ? [...query.clauses] : logicalOrder(query.clauses);
    let shuffled = shuffle(answer, random);
    // A shuffle that lands on the answer is no puzzle: rotate it by one.
    if (shuffled.every((clause, index) => clause === answer[index])) shuffled = [...answer.slice(1), answer[0]!];
    return { query, mode, shuffled, answer };
}

/**
 * Three rounds in written order, then three in run order. The run-order rounds use queries whose two
 * orders differ, so each of them actually asks something new.
 */
export function drawClauseRounds(random: Random = Math.random, rounds = 6): ClauseRound[] {
    const half = Math.ceil(rounds / 2);
    const differs = (query: ClauseQuery) => logicalOrder(query.clauses).some((c, i) => c !== query.clauses[i]);
    const written = draw(CLAUSE_QUERIES, half, random);
    const logicalPool = CLAUSE_QUERIES.filter(query => !written.includes(query) && differs(query));
    const logical = draw(logicalPool, rounds - half, random);
    return [
        ...written.map(query => makeRound(query, "written", random)),
        ...logical.map(query => makeRound(query, "logical", random)),
    ];
}
