import type { CheatEntry } from "../types";

/** If-then inside a query. */
export const CONDITIONAL: CheatEntry[] = [
    {
        id: "case",
        category: "conditional",
        name: "CASE WHEN … THEN … END",
        title: { en: "If, then, otherwise", de: "Wenn, dann, sonst" },
        summary: {
            en: "Picks a value by conditions, checked from top to bottom.",
            de: "Wählt einen Wert nach Bedingungen, von oben nach unten geprüft.",
        },
        syntax: "CASE\n    WHEN {condition} THEN {value}\n    WHEN {condition} THEN {value}\n    ELSE {fallback}\nEND",
        explain: {
            en: "The first `WHEN` that is true wins; the rest are skipped. Without `ELSE`, a row that fits no case gets NULL. `CASE` is an expression, so it works in `SELECT`, `WHERE`, `ORDER BY` and inside aggregates.",
            de: "Das erste `WHEN`, das zutrifft, gewinnt; der Rest wird übersprungen. Ohne `ELSE` bekommt eine Zeile, die zu keinem Fall passt, NULL. `CASE` ist ein Ausdruck und klappt in `SELECT`, `WHERE`, `ORDER BY` und in Aggregaten.",
        },
        example:
            "SELECT name, price,\n       CASE\n           WHEN price < 20 THEN 'cheap'\n           WHEN price < 60 THEN 'medium'\n           ELSE 'expensive'\n       END AS price_class\nFROM products\nORDER BY price;",
        related: ["case-simple", "iif", "pivot"],
        terms: ["wenn", "if", "dann", "then", "else", "sonst", "bedingung", "fallunterscheidung", "switch"],
    },
    {
        id: "case-simple",
        category: "conditional",
        name: "CASE {column} WHEN …",
        title: { en: "Translate values", de: "Werte übersetzen" },
        summary: {
            en: "The short form of `CASE` when you only compare one column with fixed values.",
            de: "Die Kurzform von `CASE`, wenn du nur eine Spalte mit festen Werten vergleichst.",
        },
        syntax: "CASE {column}\n    WHEN {value} THEN {result}\n    ELSE {fallback}\nEND",
        explain: {
            en: "Good for turning codes into words. Each `WHEN` compares with `=`, so `WHEN NULL` never matches; use the long form with `IS NULL` for that.",
            de: "Gut, um Codes in Wörter zu übersetzen. Jedes `WHEN` vergleicht mit `=`, darum passt `WHEN NULL` nie; nimm dafür die lange Form mit `IS NULL`.",
        },
        example:
            "SELECT id, status,\n       CASE status\n           WHEN 'shipped' THEN 'on its way'\n           WHEN 'pending' THEN 'being packed'\n           ELSE 'cancelled'\n       END AS for_the_customer\nFROM orders;",
        related: ["case"],
        terms: ["übersetzen", "mapping", "decode", "switch"],
    },
    {
        id: "iif",
        category: "conditional",
        name: "IIF()",
        title: { en: "Short if-then-else", de: "Kurzes Wenn-dann-sonst" },
        summary: {
            en: "`IIF(condition, yes, no)`: a `CASE` with one condition, in one line.",
            de: "`IIF(bedingung, ja, nein)`: ein `CASE` mit einer Bedingung, in einer Zeile.",
        },
        syntax: "IIF({condition}, {value}, {fallback})",
        explain: {
            en: "Exactly the same as `CASE WHEN condition THEN value ELSE fallback END`. Known from Excel's `IF` and from SQL Server.",
            de: "Genau dasselbe wie `CASE WHEN bedingung THEN wert ELSE ersatz END`. Bekannt aus Excels `WENN` und aus SQL Server.",
        },
        example: "SELECT name, stock,\n       IIF(stock = 0, 'sold out', 'available') AS availability\nFROM products;",
        related: ["case"],
        terms: ["if", "wenn", "excel", "ternary"],
    },
    {
        id: "pivot",
        category: "conditional",
        name: "SUM(CASE WHEN …)",
        title: { en: "Turn rows into columns", de: "Zeilen zu Spalten machen" },
        summary: {
            en: "One column per value, by counting with a condition: a pivot table.",
            de: "Eine Spalte pro Wert, durch Zählen mit Bedingung: eine Pivot-Tabelle.",
        },
        syntax: "SELECT {column},\n       SUM(CASE WHEN {condition} THEN 1 ELSE 0 END) AS {name}\nFROM {table}\nGROUP BY {column};",
        explain: {
            en: "Each `CASE` counts only the rows of one status, so the statuses become columns next to each other. SQLite has no `PIVOT` keyword; this works everywhere.",
            de: "Jedes `CASE` zählt nur die Zeilen eines Status, so stehen die Status als Spalten nebeneinander. SQLite hat kein `PIVOT`; das hier klappt überall.",
        },
        example:
            "SELECT strftime('%Y-%m', ordered_at) AS month,\n       SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) AS shipped,\n       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,\n       SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled\nFROM orders\nGROUP BY month;",
        related: ["filter-clause", "case", "strftime"],
        terms: ["pivot", "kreuztabelle", "crosstab", "spalten", "transponieren"],
    },
];
