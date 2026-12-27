import type { CheatEntry } from "../types";

/** Stacking results on top of each other. */
const GAMES = "SELECT name FROM products WHERE category = 'Game'";
const CHEAP = "SELECT name FROM products WHERE price < 20";

export const SETS: CheatEntry[] = [
    {
        id: "union",
        category: "sets",
        name: "UNION",
        title: { en: "Stack two results, without duplicates", de: "Zwei Ergebnisse stapeln, ohne Doppelte" },
        summary: {
            en: "Rows from both queries, each different row once.",
            de: "Zeilen aus beiden Abfragen, jede unterschiedliche Zeile einmal.",
        },
        syntax: "SELECT {columns} FROM {table}\nUNION\nSELECT {columns} FROM {table2};",
        explain: {
            en: "Both queries need the same number of columns; the names come from the first. Joins put tables side by side, `UNION` puts results on top of each other. An `ORDER BY` at the very end sorts the whole thing.",
            de: "Beide Abfragen brauchen gleich viele Spalten, die Namen kommen von der ersten. Joins stellen Tabellen nebeneinander, `UNION` stapelt Ergebnisse übereinander. Ein `ORDER BY` ganz am Ende sortiert das Ganze.",
        },
        example: `${GAMES}\nUNION\n${CHEAP}\nORDER BY name;`,
        visual: { kind: "set", op: "union" },
        related: ["union-all", "intersect", "except"],
        terms: ["vereinigung", "union", "stapeln", "kombinieren", "combine", "união"],
    },
    {
        id: "union-all",
        category: "sets",
        name: "UNION ALL",
        title: { en: "Stack two results, keep everything", de: "Zwei Ergebnisse stapeln, alles behalten" },
        summary: {
            en: "Like `UNION`, but duplicates stay, and it is faster.",
            de: "Wie `UNION`, aber Doppelte bleiben, und es ist schneller.",
        },
        syntax: "SELECT {columns} FROM {table}\nUNION ALL\nSELECT {columns} FROM {table2};",
        explain: {
            en: "Here the cheap games appear twice, once from each query. Take `UNION ALL` whenever duplicates cannot happen or should be counted; `UNION` has to sort to find them.",
            de: "Hier tauchen die günstigen Spiele zweimal auf, einmal aus jeder Abfrage. Nimm `UNION ALL`, wenn es keine Doppelten geben kann oder sie mitzählen sollen; `UNION` muss sortieren, um sie zu finden.",
        },
        example: `${GAMES}\nUNION ALL\n${CHEAP}\nORDER BY name;`,
        visual: { kind: "set", op: "unionAll" },
        related: ["union", "recursive"],
        terms: ["alle", "duplikate behalten", "keep duplicates"],
    },
    {
        id: "intersect",
        category: "sets",
        name: "INTERSECT",
        title: { en: "Only rows in both results", de: "Nur Zeilen, die in beiden stehen" },
        summary: {
            en: "The overlap: rows that both queries return.",
            de: "Die Schnittmenge: Zeilen, die beide Abfragen liefern.",
        },
        syntax: "SELECT {columns} FROM {table}\nINTERSECT\nSELECT {columns} FROM {table2};",
        explain: {
            en: "Games that are also cheap. With one table, `AND` in the `WHERE` does the same; `INTERSECT` shines when the two lists come from different tables.",
            de: "Spiele, die auch günstig sind. Bei einer Tabelle tut ein `AND` im `WHERE` dasselbe; `INTERSECT` glänzt, wenn die beiden Listen aus verschiedenen Tabellen kommen.",
        },
        example: `${GAMES}\nINTERSECT\n${CHEAP};`,
        visual: { kind: "set", op: "intersect" },
        related: ["except", "exists"],
        terms: ["schnittmenge", "intersection", "beide", "both"],
    },
    {
        id: "except",
        category: "sets",
        name: "EXCEPT",
        title: {
            en: "Rows of the first result that the second lacks",
            de: "Zeilen der ersten, die der zweiten fehlen",
        },
        summary: {
            en: "The difference: first query minus second query.",
            de: "Die Differenz: erste Abfrage minus zweite.",
        },
        syntax: "SELECT {columns} FROM {table}\nEXCEPT\nSELECT {columns} FROM {table2};",
        explain: {
            en: "Games that are not cheap. The order matters: swapped, you get cheap products that are not games. Oracle calls it `MINUS`.",
            de: "Spiele, die nicht günstig sind. Die Reihenfolge zählt: Vertauscht bekommst du günstige Produkte, die keine Spiele sind. Oracle nennt es `MINUS`.",
        },
        example: `${GAMES}\nEXCEPT\n${CHEAP};`,
        visual: { kind: "set", op: "except" },
        related: ["anti-join", "exists"],
        terms: ["differenz", "difference", "minus", "ohne", "abziehen"],
    },
];
