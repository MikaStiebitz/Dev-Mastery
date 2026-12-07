import type { CheatEntry } from "../types";

/** Queries inside queries, and WITH to name them. */
export const SUBQUERIES: CheatEntry[] = [
    {
        id: "scalar-subquery",
        category: "subqueries",
        name: "(SELECT …)",
        title: { en: "A query as a single value", de: "Eine Abfrage als einzelner Wert" },
        summary: {
            en: "A subquery in brackets that returns one value can stand wherever a value can.",
            de: "Eine Unterabfrage in Klammern, die einen Wert liefert, darf überall stehen, wo ein Wert stehen darf.",
        },
        syntax: "WHERE {column} > (SELECT AVG({column}) FROM {table})",
        explain: {
            en: 'SQLite runs the inner query first and uses its answer in the outer one. "More expensive than average" needs exactly this, because `WHERE price > AVG(price)` is not allowed.',
            de: "SQLite führt die innere Abfrage zuerst aus und setzt ihre Antwort in die äußere ein. „Teurer als der Durchschnitt“ braucht genau das, denn `WHERE price > AVG(price)` ist nicht erlaubt.",
        },
        example:
            "SELECT name, price\nFROM products\nWHERE price > (SELECT AVG(price) FROM products)\nORDER BY price DESC;",
        related: ["in-subquery", "correlated", "with"],
        terms: ["unterabfrage", "subquery", "subselect", "verschachtelt", "nested"],
    },
    {
        id: "in-subquery",
        category: "subqueries",
        name: "IN (SELECT …)",
        title: { en: "Values from another query", de: "Werte aus einer anderen Abfrage" },
        summary: {
            en: "The list after `IN` comes from a query that returns one column.",
            de: "Die Liste nach `IN` kommt aus einer Abfrage mit einer Spalte.",
        },
        syntax: "WHERE {column} IN (SELECT {column} FROM {table} WHERE {condition})",
        explain: {
            en: '"Customers who have a cancelled order" in two steps: the inner query finds the customer ids, the outer one their names. Unlike a join, a customer appears only once even with two such orders.',
            de: "„Kunden mit einer stornierten Bestellung“ in zwei Schritten: Die innere Abfrage findet die Kunden-ids, die äußere ihre Namen. Anders als bei einem Join taucht eine Kundin auch mit zwei solchen Bestellungen nur einmal auf.",
        },
        example:
            "SELECT name\nFROM customers\nWHERE id IN (SELECT customer_id FROM orders WHERE status = 'cancelled');",
        related: ["in", "exists", "inner-join"],
        terms: ["unterabfrage", "liste", "semi join"],
    },
    {
        id: "exists",
        category: "subqueries",
        name: "EXISTS · NOT EXISTS",
        title: { en: "Is there at least one?", de: "Gibt es mindestens einen?" },
        summary: {
            en: "True as soon as the subquery finds a row.",
            de: "Wahr, sobald die Unterabfrage eine Zeile findet.",
        },
        syntax: "WHERE EXISTS (SELECT 1 FROM {table2} WHERE {table2}.{column} = {table}.{column})\nWHERE NOT EXISTS (…)",
        explain: {
            en: "The subquery refers to the current row of the outer query, so it runs once per row. What it selects does not matter, so people write `SELECT 1`. `NOT EXISTS` finds rows without a partner and has no trouble with NULL, unlike `NOT IN`.",
            de: "Die Unterabfrage bezieht sich auf die aktuelle Zeile der äußeren und läuft darum einmal pro Zeile. Was sie auswählt, ist egal, darum schreibt man `SELECT 1`. `NOT EXISTS` findet Zeilen ohne Partner und hat kein Problem mit NULL, anders als `NOT IN`.",
        },
        example:
            "SELECT c.name\nFROM customers AS c\nWHERE NOT EXISTS (\n    SELECT 1 FROM orders AS o\n    WHERE o.customer_id = c.id AND o.status = 'shipped'\n);",
        related: ["anti-join", "correlated", "in-subquery"],
        terms: ["existiert", "exists", "mindestens", "any", "keine", "none"],
    },
    {
        id: "correlated",
        category: "subqueries",
        name: "SELECT (SELECT … WHERE … = outer)",
        title: { en: "A subquery per row", de: "Eine Unterabfrage pro Zeile" },
        summary: {
            en: "A subquery that uses a column of the outer row: one answer per row.",
            de: "Eine Unterabfrage, die eine Spalte der äußeren Zeile nutzt: eine Antwort pro Zeile.",
        },
        syntax: "SELECT {column},\n       (SELECT COUNT(*) FROM {table2} WHERE {table2}.{column} = {table}.{column}) AS {name}\nFROM {table};",
        explain: {
            en: "Reads like a sentence: for every customer, count their orders. A `LEFT JOIN` with `GROUP BY` gives the same, and is often faster on big tables.",
            de: "Liest sich wie ein Satz: Für jeden Kunden zähle seine Bestellungen. Ein `LEFT JOIN` mit `GROUP BY` liefert dasselbe und ist bei großen Tabellen oft schneller.",
        },
        example:
            "SELECT c.name,\n       (SELECT COUNT(*) FROM orders AS o WHERE o.customer_id = c.id) AS orders\nFROM customers AS c\nORDER BY orders DESC;",
        related: ["exists", "group-by", "left-join"],
        terms: ["korreliert", "correlated", "pro zeile", "per row"],
    },
    {
        id: "derived-table",
        category: "subqueries",
        name: "FROM (SELECT …) AS t",
        title: { en: "Query the result of a query", de: "Das Ergebnis einer Abfrage abfragen" },
        summary: {
            en: "A subquery after `FROM` acts like a table.",
            de: "Eine Unterabfrage nach `FROM` verhält sich wie eine Tabelle.",
        },
        syntax: "SELECT {columns}\nFROM (SELECT {columns} FROM {table} GROUP BY {column}) AS {alias}\nWHERE {condition};",
        explain: {
            en: "Useful for working on top of a grouped result, for example an average of counts. Give it an alias. `WITH` does the same and is easier to read once there are two steps.",
            de: "Praktisch, um auf einem gruppierten Ergebnis weiterzurechnen, etwa einem Durchschnitt von Anzahlen. Gib ihr einen Alias. `WITH` tut dasselbe und liest sich ab zwei Schritten leichter.",
        },
        example:
            "SELECT ROUND(AVG(n), 2) AS avg_orders_per_customer\nFROM (\n    SELECT customer_id, COUNT(*) AS n\n    FROM orders\n    GROUP BY customer_id\n) AS per_customer;",
        related: ["with", "group-by"],
        terms: ["derived table", "inline view", "unterabfrage", "subquery in from"],
    },
    {
        id: "with",
        category: "subqueries",
        name: "WITH … AS",
        title: { en: "Name a step (CTE)", de: "Einen Zwischenschritt benennen (CTE)" },
        summary: {
            en: "Defines a named query first and uses it like a table below.",
            de: "Definiert zuerst eine benannte Abfrage und nutzt sie darunter wie eine Tabelle.",
        },
        syntax: "WITH {name} AS (\n    SELECT …\n)\nSELECT {columns} FROM {name};",
        explain: {
            en: "A common table expression (CTE) turns a nested query into steps that read top to bottom. It only exists for this one statement. Several steps are separated by commas, and each may use the ones before.",
            de: "Ein Common Table Expression (CTE) macht aus einer verschachtelten Abfrage Schritte, die sich von oben nach unten lesen. Er gilt nur für diese eine Anweisung. Mehrere Schritte trennt ein Komma, und jeder darf die vorherigen nutzen.",
        },
        example:
            "WITH spend AS (\n    SELECT customer_id, COUNT(*) AS orders\n    FROM orders\n    WHERE status <> 'cancelled'\n    GROUP BY customer_id\n),\nbest AS (\n    SELECT MAX(orders) AS most FROM spend\n)\nSELECT c.name, s.orders\nFROM spend AS s\nJOIN customers AS c ON c.id = s.customer_id\nJOIN best ON s.orders = best.most;",
        related: ["derived-table", "recursive", "top-per-group"],
        terms: ["cte", "common table expression", "with clause", "zwischenschritt", "temporär"],
    },
    {
        id: "recursive",
        category: "subqueries",
        name: "WITH RECURSIVE",
        title: { en: "Series and trees", de: "Reihen und Bäume" },
        summary: {
            en: "A CTE that refers to itself: counts up, walks a calendar or a hierarchy.",
            de: "Ein CTE, der sich selbst aufruft: zählt hoch, läuft einen Kalender oder eine Hierarchie ab.",
        },
        syntax: "WITH RECURSIVE {name}({column}) AS (\n    SELECT {start}\n    UNION ALL\n    SELECT {column} + 1 FROM {name} WHERE {condition}\n)\nSELECT * FROM {name};",
        explain: {
            en: "The first `SELECT` is the start row, the second makes the next row from the previous one until the `WHERE` stops it. A calendar of days lets you show days without orders as 0, which a plain `GROUP BY` cannot.",
            de: "Das erste `SELECT` ist die Startzeile, das zweite macht aus der vorigen die nächste, bis das `WHERE` stoppt. Mit einem Kalender aus Tagen zeigst du auch Tage ohne Bestellung als 0, was ein einfaches `GROUP BY` nicht kann.",
        },
        tip: {
            en: "Forget the stop condition and it runs forever. In SQL Mastery a time limit stops it after a second.",
            de: "Ohne Abbruchbedingung läuft es ewig. In SQL Mastery stoppt es ein Zeitlimit nach einer Sekunde.",
        },
        example:
            "WITH RECURSIVE days(day) AS (\n    SELECT '2026-02-01'\n    UNION ALL\n    SELECT date(day, '+1 day') FROM days WHERE day < '2026-02-07'\n)\nSELECT d.day, COUNT(o.id) AS orders\nFROM days AS d\nLEFT JOIN orders AS o ON o.ordered_at = d.day\nGROUP BY d.day;",
        related: ["with", "self-join", "date-modifiers"],
        terms: [
            "rekursiv",
            "recursive",
            "hierarchie",
            "baum",
            "tree",
            "kalender",
            "calendar",
            "series",
            "reihe",
            "generate_series",
        ],
    },
];
