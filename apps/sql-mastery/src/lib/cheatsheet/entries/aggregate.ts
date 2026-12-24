import type { CheatEntry } from "../types";

/** Many rows into one number: aggregates, GROUP BY and HAVING. */
export const AGGREGATE: CheatEntry[] = [
    {
        id: "count",
        category: "aggregate",
        name: "COUNT()",
        title: { en: "Count rows", de: "Zeilen zählen" },
        summary: {
            en: "`COUNT(*)` counts rows, `COUNT(column)` only values that are not NULL.",
            de: "`COUNT(*)` zählt Zeilen, `COUNT(spalte)` nur Werte, die nicht NULL sind.",
        },
        syntax: "COUNT(*)\nCOUNT({column})\nCOUNT(DISTINCT {column})",
        explain: {
            en: "Without `GROUP BY` the whole table becomes one row with the count. `COUNT(DISTINCT city)` counts different cities. The difference between `*` and a column is exactly the NULLs.",
            de: "Ohne `GROUP BY` wird die ganze Tabelle zu einer Zeile mit der Anzahl. `COUNT(DISTINCT city)` zählt verschiedene Städte. Der Unterschied zwischen `*` und einer Spalte sind genau die NULL-Werte.",
        },
        example:
            "SELECT COUNT(*) AS customers,\n       COUNT(email) AS with_email,\n       COUNT(DISTINCT city) AS cities\nFROM customers;",
        related: ["group-by", "filter-clause", "is-null"],
        terms: ["anzahl", "zählen", "how many", "wie viele", "aggregate", "aggregat", "saymak"],
    },
    {
        id: "sum",
        category: "aggregate",
        name: "SUM() · TOTAL()",
        title: { en: "Add up", de: "Aufsummieren" },
        summary: {
            en: "The sum of a column; NULLs are skipped.",
            de: "Die Summe einer Spalte; NULL-Werte werden übersprungen.",
        },
        syntax: "SUM({expression})\nTOTAL({expression})",
        explain: {
            en: "`SUM` can add a calculation too, such as `SUM(price * stock)`. If there are no values at all, `SUM` gives NULL and SQLite's `TOTAL` gives `0.0`.",
            de: "`SUM` summiert auch Rechnungen, etwa `SUM(price * stock)`. Gibt es gar keine Werte, liefert `SUM` NULL und SQLites `TOTAL` `0.0`.",
        },
        example: "SELECT SUM(stock) AS items,\n       ROUND(SUM(price * stock), 2) AS stock_value\nFROM products;",
        related: ["avg", "group-by", "running-total"],
        terms: ["summe", "total", "addieren", "gesamt"],
    },
    {
        id: "avg",
        category: "aggregate",
        name: "AVG()",
        title: { en: "Average", de: "Durchschnitt" },
        summary: {
            en: "The mean of all values that are not NULL.",
            de: "Der Mittelwert aller Werte, die nicht NULL sind.",
        },
        syntax: "AVG({expression})",
        explain: {
            en: "The result is always a decimal number, so wrap it in `ROUND(…, 2)` for display. NULLs are left out of both the sum and the count, so they do not pull the average down.",
            de: "Das Ergebnis ist immer eine Kommazahl, zur Anzeige also in `ROUND(…, 2)` packen. NULL-Werte fehlen in Summe und Anzahl und ziehen den Schnitt darum nicht nach unten.",
        },
        example: "SELECT category, ROUND(AVG(price), 2) AS avg_price\nFROM products\nGROUP BY category;",
        related: ["round", "median", "group-by"],
        terms: ["durchschnitt", "mittelwert", "mean", "average", "schnitt"],
    },
    {
        id: "min-max",
        category: "aggregate",
        name: "MIN() · MAX()",
        title: { en: "Smallest and largest", de: "Kleinster und größter Wert" },
        summary: {
            en: "Work for numbers, text (alphabetical) and dates.",
            de: "Klappen für Zahlen, Text (alphabetisch) und Daten.",
        },
        syntax: "MIN({column})\nMAX({column})",
        explain: {
            en: "`MAX(price)` gives the highest price, not the product it belongs to. For the whole row, sort and take one (`ORDER BY price DESC LIMIT 1`) or use a subquery.",
            de: "`MAX(price)` liefert den höchsten Preis, nicht das Produkt dazu. Für die ganze Zeile sortieren und eine nehmen (`ORDER BY price DESC LIMIT 1`) oder eine Unterabfrage nutzen.",
        },
        tip: {
            en: "With two or more arguments, `MAX(a, b)` is not an aggregate but picks the largest of the values in one row.",
            de: "Mit zwei oder mehr Argumenten ist `MAX(a, b)` keine Aggregatfunktion, sondern nimmt den größten Wert innerhalb einer Zeile.",
        },
        example:
            "SELECT MIN(price) AS cheapest,\n       MAX(price) AS dearest,\n       MIN(released) AS oldest_year,\n       MIN(name) AS first_name_a_to_z\nFROM products;",
        related: ["limit", "scalar-subquery", "math"],
        terms: [
            "minimum",
            "maximum",
            "kleinste",
            "größte",
            "highest",
            "lowest",
            "höchste",
            "niedrigste",
            "máximo",
            "mínimo",
            "بیشترین",
            "کمترین",
        ],
    },
    {
        id: "group-by",
        category: "aggregate",
        name: "GROUP BY",
        title: { en: "One row per group", de: "Eine Zeile pro Gruppe" },
        summary: {
            en: "Collapses rows with the same value into one, so aggregates count per group.",
            de: "Fasst Zeilen mit gleichem Wert zu einer zusammen, Aggregate rechnen dann pro Gruppe.",
        },
        syntax: "SELECT {column}, COUNT(*)\nFROM {table}\nGROUP BY {column};",
        explain: {
            en: "Every column in the `SELECT` list should either be in `GROUP BY` or inside an aggregate. Grouping by two columns makes one group per combination.",
            de: "Jede Spalte in der `SELECT`-Liste sollte entweder im `GROUP BY` stehen oder in einer Aggregatfunktion. Gruppierst du nach zwei Spalten, gibt es eine Gruppe pro Kombination.",
        },
        tip: {
            en: "SQLite lets you select a column that is neither grouped nor aggregated and silently picks a value from some row. Other databases refuse. Do not rely on it.",
            de: "SQLite erlaubt eine Spalte, die weder gruppiert noch aggregiert ist, und nimmt still einen Wert aus irgendeiner Zeile. Andere Datenbanken verweigern das. Verlass dich nicht darauf.",
        },
        example:
            "SELECT category,\n       COUNT(*) AS products,\n       SUM(stock) AS items\nFROM products\nGROUP BY category;",
        visual: { kind: "groupVsWindow" },
        related: ["having", "count", "partition-by"],
        terms: ["gruppieren", "group", "pro", "per", "je", "zusammenfassen"],
    },
    {
        id: "having",
        category: "aggregate",
        name: "HAVING",
        title: { en: "Filter groups", de: "Gruppen filtern" },
        summary: {
            en: "Like `WHERE`, but for groups, after counting.",
            de: "Wie `WHERE`, aber für Gruppen, nach dem Zählen.",
        },
        syntax: "SELECT {column}, COUNT(*)\nFROM {table}\nGROUP BY {column}\nHAVING COUNT(*) > {n};",
        explain: {
            en: "`WHERE` filters rows before grouping and cannot see `COUNT` or `SUM`. `HAVING` comes after grouping and filters on exactly those. Both can appear in the same query.",
            de: "`WHERE` filtert Zeilen vor dem Gruppieren und kennt `COUNT` oder `SUM` nicht. `HAVING` kommt nach dem Gruppieren und filtert genau darauf. Beide dürfen in derselben Abfrage stehen.",
        },
        example: "SELECT city, COUNT(*) AS customers\nFROM customers\nGROUP BY city\nHAVING COUNT(*) >= 2;",
        related: ["group-by", "where", "clause-order"],
        terms: ["gruppen filtern", "filter groups", "aggregate filter"],
    },
    {
        id: "group-concat",
        category: "aggregate",
        name: "GROUP_CONCAT()",
        title: { en: "Join a group's values into text", de: "Werte einer Gruppe zu Text verbinden" },
        summary: {
            en: "Lists every value of a group in one cell, with a separator.",
            de: "Listet alle Werte einer Gruppe in einer Zelle auf, mit Trennzeichen.",
        },
        syntax: "GROUP_CONCAT({column}, '{separator}')\nSTRING_AGG({column}, '{separator}')",
        explain: {
            en: "Without a separator SQLite uses a comma. `STRING_AGG` is the same function under the name PostgreSQL and SQL Server use. The order inside the text follows the order of the rows, which `ORDER BY` inside the brackets fixes.",
            de: "Ohne Trennzeichen nimmt SQLite ein Komma. `STRING_AGG` ist dieselbe Funktion unter dem Namen aus PostgreSQL und SQL Server. Die Reihenfolge im Text folgt den Zeilen, ein `ORDER BY` in der Klammer legt sie fest.",
        },
        example:
            "SELECT category,\n       GROUP_CONCAT(name, ', ' ORDER BY name) AS products\nFROM products\nGROUP BY category;",
        related: ["group-by", "concat"],
        terms: ["string_agg", "listagg", "verketten", "liste", "comma", "komma"],
    },
    {
        id: "filter-clause",
        category: "aggregate",
        name: "FILTER (WHERE …)",
        title: { en: "Count only some rows", de: "Nur manche Zeilen zählen" },
        summary: {
            en: "An aggregate that only looks at rows matching a condition.",
            de: "Eine Aggregatfunktion, die nur Zeilen mit passender Bedingung ansieht.",
        },
        syntax: "COUNT(*) FILTER (WHERE {condition})\nSUM(CASE WHEN {condition} THEN 1 ELSE 0 END)",
        explain: {
            en: "Several counts with different conditions in one query, without several queries. `SUM(CASE WHEN … THEN 1 ELSE 0 END)` is the older form that works in every database.",
            de: "Mehrere Zählungen mit verschiedenen Bedingungen in einer Abfrage, statt mehrerer Abfragen. `SUM(CASE WHEN … THEN 1 ELSE 0 END)` ist die ältere Form, die in jeder Datenbank läuft.",
        },
        example:
            "SELECT category,\n       COUNT(*) AS products,\n       COUNT(*) FILTER (WHERE stock = 0) AS sold_out\nFROM products\nGROUP BY category;",
        related: ["count", "case", "pivot"],
        terms: ["conditional", "bedingt", "zählen wenn", "countif", "sumif"],
    },
    {
        id: "median",
        category: "aggregate",
        name: "MEDIAN() · PERCENTILE()",
        title: { en: "Median and percentiles", de: "Median und Perzentile" },
        summary: {
            en: "The middle value, or the value below which a given share lies.",
            de: "Der mittlere Wert, oder der Wert, unter dem ein bestimmter Anteil liegt.",
        },
        syntax: "MEDIAN({column})\nPERCENTILE({column}, {percent})",
        explain: {
            en: "Unlike the average, the median does not jump when one value is very large. `PERCENTILE(price, 90)` is the price that 90 percent of products stay under.",
            de: "Anders als der Durchschnitt springt der Median nicht, wenn ein Wert sehr groß ist. `PERCENTILE(price, 90)` ist der Preis, unter dem 90 Prozent der Produkte bleiben.",
        },
        tip: {
            en: "These functions are new in SQLite and missing in many older installations. PostgreSQL writes `percentile_cont(0.5) WITHIN GROUP (ORDER BY price)`.",
            de: "Diese Funktionen sind neu in SQLite und fehlen in vielen älteren Installationen. PostgreSQL schreibt `percentile_cont(0.5) WITHIN GROUP (ORDER BY price)`.",
        },
        example:
            "SELECT ROUND(AVG(price), 2) AS average,\n       MEDIAN(price) AS median,\n       PERCENTILE(price, 90) AS p90\nFROM products;",
        related: ["avg", "ntile"],
        terms: ["median", "perzentil", "quantil", "quantile", "mitte"],
    },
];
