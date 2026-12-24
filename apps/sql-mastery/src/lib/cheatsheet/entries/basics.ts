import type { CheatEntry } from "../types";

/** Reading a table: the parts of every query. */
export const BASICS: CheatEntry[] = [
    {
        id: "select",
        category: "basics",
        name: "SELECT … FROM",
        title: { en: "Read columns from a table", de: "Spalten aus einer Tabelle lesen" },
        summary: {
            en: "The start of every query: which columns, from which table.",
            de: "Der Anfang jeder Abfrage: welche Spalten, aus welcher Tabelle.",
        },
        syntax: "SELECT {columns} FROM {table};",
        explain: {
            en: "`SELECT` names the columns you want, separated by commas, `FROM` the table they come from. The result is a new table with exactly those columns, one row per row of the source.",
            de: "`SELECT` nennt die Spalten, die du sehen willst, getrennt durch Kommas, `FROM` die Tabelle, aus der sie kommen. Heraus kommt eine neue Tabelle mit genau diesen Spalten, eine Zeile pro Zeile der Quelle.",
        },
        tip: {
            en: "Keywords are not case-sensitive: `select` works too. Writing them in capitals just makes them easy to spot.",
            de: "Groß- und Kleinschreibung ist bei Schlüsselwörtern egal, `select` geht auch. Großgeschrieben fallen sie nur besser auf.",
        },
        example: "SELECT name, price\nFROM products;",
        related: ["select-star", "alias", "clause-order"],
        terms: ["query", "abfrage", "lesen", "spalten"],
    },
    {
        id: "select-star",
        category: "basics",
        name: "SELECT *",
        title: { en: "All columns", de: "Alle Spalten" },
        summary: {
            en: "`*` stands for every column of the table, in the table's order.",
            de: "`*` steht für alle Spalten der Tabelle, in ihrer Reihenfolge.",
        },
        syntax: "SELECT * FROM {table};",
        explain: {
            en: "Handy for a first look at a table. In real code, name the columns: the query keeps working when someone adds a column, and you only fetch what you need.",
            de: "Praktisch für einen ersten Blick in eine Tabelle. Im echten Code besser die Spalten nennen: Dann läuft die Abfrage weiter, wenn jemand eine Spalte ergänzt, und du holst nur, was du brauchst.",
        },
        example: "SELECT *\nFROM customers\nLIMIT 5;",
        related: ["select", "limit"],
        terms: ["star", "stern", "alles", "all columns"],
    },
    {
        id: "alias",
        category: "basics",
        name: "AS",
        title: { en: "Rename a column or table", de: "Spalte oder Tabelle umbenennen" },
        summary: {
            en: "Gives a column or table a new name for this query.",
            de: "Gibt einer Spalte oder Tabelle für diese Abfrage einen neuen Namen.",
        },
        syntax: "SELECT {expression} AS {name} FROM {table} AS {alias};",
        explain: {
            en: "A column alias names a calculated column in the result. A table alias is a short name you use in the rest of the query, which joins need all the time (`customers AS c`).",
            de: "Ein Spalten-Alias benennt eine berechnete Spalte im Ergebnis. Ein Tabellen-Alias ist ein Kurzname für den Rest der Abfrage, den man bei Joins ständig braucht (`customers AS c`).",
        },
        tip: {
            en: 'A name with spaces needs double quotes: `AS "Unit price"`. Single quotes are for text values.',
            de: 'Ein Name mit Leerzeichen braucht doppelte Anführungszeichen: `AS "Preis pro Stück"`. Einfache sind für Textwerte.',
        },
        example: "SELECT p.name AS product,\n       p.price * p.stock AS stock_value\nFROM products AS p;",
        related: ["expressions", "inner-join"],
        terms: ["alias", "umbenennen", "rename", "apelido", "उपनाम"],
    },
    {
        id: "expressions",
        category: "basics",
        name: "price * stock",
        title: { en: "Calculated columns", de: "Berechnete Spalten" },
        summary: {
            en: "A column in the result can be any calculation, not just a stored column.",
            de: "Eine Ergebnisspalte darf jede Rechnung sein, nicht nur eine gespeicherte Spalte.",
        },
        syntax: "SELECT {column} * {value} AS {name} FROM {table};",
        explain: {
            en: "Columns, numbers, text and functions can be combined with `+ - * /` and `||` (joins text). SQLite works it out for every row; the table itself does not change.",
            de: "Spalten, Zahlen, Text und Funktionen lassen sich mit `+ - * /` und `||` (verbindet Text) kombinieren. SQLite rechnet das für jede Zeile aus, die Tabelle selbst bleibt unverändert.",
        },
        example:
            "SELECT name,\n       price,\n       ROUND(price * 1.19, 2) AS gross,\n       'ID-' || id AS code\nFROM products;",
        related: ["alias", "arithmetic", "concat"],
        terms: ["rechnen", "calculate", "formel", "formula"],
    },
    {
        id: "distinct",
        category: "basics",
        name: "DISTINCT",
        title: { en: "Remove duplicates", de: "Doppelte entfernen" },
        summary: {
            en: "Keeps each different row only once.",
            de: "Behält jede unterschiedliche Zeile nur einmal.",
        },
        syntax: "SELECT DISTINCT {columns} FROM {table};",
        explain: {
            en: "`DISTINCT` applies to the whole row of the result, not to one column: with two columns, a pair is a duplicate only if both values repeat. NULLs count as equal here.",
            de: "`DISTINCT` gilt für die ganze Ergebniszeile, nicht für eine Spalte: Bei zwei Spalten ist ein Paar nur doppelt, wenn sich beide Werte wiederholen. NULL-Werte gelten hier als gleich.",
        },
        example: "SELECT DISTINCT category\nFROM products;",
        related: ["count", "group-by", "union"],
        terms: ["unique", "eindeutig", "duplikate", "duplicates", "duplicados"],
    },
    {
        id: "order-by",
        category: "basics",
        name: "ORDER BY",
        title: { en: "Sort the result", de: "Ergebnis sortieren" },
        summary: {
            en: "Sorts by one or more columns, ascending (`ASC`) or descending (`DESC`).",
            de: "Sortiert nach einer oder mehreren Spalten, aufsteigend (`ASC`) oder absteigend (`DESC`).",
        },
        syntax: "SELECT {columns} FROM {table}\nORDER BY {column} DESC, {column2} ASC;",
        explain: {
            en: "Without `ORDER BY` the order of rows is not guaranteed, even if it looks sorted. With several columns, the second one only decides between rows that tie on the first.",
            de: "Ohne `ORDER BY` ist die Reihenfolge der Zeilen nicht festgelegt, auch wenn sie sortiert aussieht. Bei mehreren Spalten entscheidet die zweite nur zwischen Zeilen, die in der ersten gleich sind.",
        },
        tip: {
            en: "You can sort by an alias from the `SELECT` list, or by a calculation that is not shown at all.",
            de: "Du kannst nach einem Alias aus der `SELECT`-Liste sortieren oder nach einer Rechnung, die gar nicht angezeigt wird.",
        },
        example: "SELECT name, category, price\nFROM products\nORDER BY category ASC, price DESC;",
        related: ["limit", "nulls-order", "case-insensitive"],
        terms: ["sort", "sortieren", "asc", "desc", "absteigend", "aufsteigend"],
    },
    {
        id: "limit",
        category: "basics",
        name: "LIMIT … OFFSET",
        title: { en: "Only the first rows", de: "Nur die ersten Zeilen" },
        summary: {
            en: "`LIMIT n` keeps n rows, `OFFSET k` skips k rows first.",
            de: "`LIMIT n` behält n Zeilen, `OFFSET k` überspringt vorher k Zeilen.",
        },
        syntax: "SELECT {columns} FROM {table}\nORDER BY {column}\nLIMIT {n} OFFSET {k};",
        explain: {
            en: 'Together with `ORDER BY` this answers "the three most expensive" or builds pages: page 2 with 10 rows each is `LIMIT 10 OFFSET 10`. Without `ORDER BY` you get some rows, not the first ones.',
            de: "Zusammen mit `ORDER BY` beantwortet das „die drei teuersten“ oder baut Seiten: Seite 2 mit je 10 Zeilen ist `LIMIT 10 OFFSET 10`. Ohne `ORDER BY` bekommst du irgendwelche Zeilen, nicht die ersten.",
        },
        tip: {
            en: "Other databases write `TOP 3` (SQL Server) or `FETCH FIRST 3 ROWS ONLY`. SQLite only knows `LIMIT`.",
            de: "Andere Datenbanken schreiben `TOP 3` (SQL Server) oder `FETCH FIRST 3 ROWS ONLY`. SQLite kennt nur `LIMIT`.",
        },
        example: "SELECT name, price\nFROM products\nORDER BY price DESC\nLIMIT 3;",
        related: ["order-by", "top-per-group"],
        terms: ["top", "first", "erste", "paging", "seiten", "pagination", "fetch"],
    },
    {
        id: "clause-order",
        category: "basics",
        name: "SELECT … LIMIT",
        title: { en: "Order of the clauses", de: "Reihenfolge der Klauseln" },
        summary: {
            en: "How the parts must be written, and the different order in which SQLite runs them.",
            de: "In welcher Reihenfolge die Teile stehen müssen, und in welcher anderen SQLite sie ausführt.",
        },
        syntax: "SELECT {columns}\nFROM {table}\nWHERE {condition}\nGROUP BY {column}\nHAVING {condition}\nORDER BY {column}\nLIMIT {n};",
        explain: {
            en: "Every part is optional except `SELECT`, but the ones you use must come in this order. SQLite runs them differently: first `FROM` and `WHERE`, then grouping, and `SELECT` almost last. That is why `ORDER BY` can use an alias from `SELECT`, but in most databases `WHERE` cannot. SQLite allows it there too.",
            de: "Bis auf `SELECT` ist jeder Teil optional, aber die genutzten müssen in dieser Reihenfolge stehen. Ausgeführt wird anders: zuerst `FROM` und `WHERE`, dann das Gruppieren, `SELECT` erst fast am Schluss. Darum kann `ORDER BY` einen Alias aus `SELECT` benutzen, `WHERE` in den meisten Datenbanken aber nicht. SQLite erlaubt ihn auch dort.",
        },
        example:
            "SELECT category, COUNT(*) AS products\nFROM products\nWHERE price < 100\nGROUP BY category\nHAVING COUNT(*) > 1\nORDER BY products DESC\nLIMIT 3;",
        visual: { kind: "clauseOrder" },
        related: ["where", "group-by", "having"],
        terms: ["reihenfolge", "order", "execution", "ausführung", "syntax", "aufbau"],
    },
    {
        id: "comments",
        category: "basics",
        name: "-- /* */",
        title: { en: "Comments", de: "Kommentare" },
        summary: {
            en: "Notes in the code that SQLite skips.",
            de: "Notizen im Code, die SQLite überspringt.",
        },
        syntax: "-- {comment}\n/* {comment} */",
        explain: {
            en: "`--` comments out the rest of the line, `/* … */` everything in between. Good for explaining why a query does something, or for switching a line off while you try things.",
            de: "`--` macht den Rest der Zeile zum Kommentar, `/* … */` alles dazwischen. Gut, um zu erklären, warum eine Abfrage etwas tut, oder um beim Ausprobieren eine Zeile abzuschalten.",
        },
        example: "SELECT name, price -- EUR\nFROM products\n/* WHERE stock > 0 */\nLIMIT 3;",
        terms: ["kommentar", "comment", "notiz"],
    },
];
