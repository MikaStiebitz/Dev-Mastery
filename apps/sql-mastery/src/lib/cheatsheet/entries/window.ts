import type { CheatEntry } from "../types";

/** Window functions: a value from other rows, while every row stays. */
export const WINDOW: CheatEntry[] = [
    {
        id: "over",
        category: "window",
        name: "OVER ()",
        title: { en: "An aggregate next to every row", de: "Ein Aggregat neben jeder Zeile" },
        summary: {
            en: "`SUM(…) OVER ()` computes over all rows but keeps every row.",
            de: "`SUM(…) OVER ()` rechnet über alle Zeilen, behält aber jede Zeile.",
        },
        syntax: "{aggregate}({column}) OVER ()",
        explain: {
            en: "`GROUP BY` collapses rows into one per group; `OVER` leaves them all and writes the result next to each one. So one query can compare every row with the whole: each product's price with the average.",
            de: "`GROUP BY` fasst Zeilen zu einer pro Gruppe zusammen; `OVER` lässt alle stehen und schreibt das Ergebnis neben jede. So kann eine Abfrage jede Zeile mit dem Ganzen vergleichen: den Preis jedes Produkts mit dem Durchschnitt.",
        },
        example:
            "SELECT name, price,\n       ROUND(AVG(price) OVER (), 2) AS avg_price,\n       ROUND(price - AVG(price) OVER (), 2) AS difference\nFROM products;",
        visual: { kind: "groupVsWindow" },
        related: ["partition-by", "group-by"],
        terms: ["window", "fenster", "fensterfunktion", "analytic", "over"],
    },
    {
        id: "partition-by",
        category: "window",
        name: "OVER (PARTITION BY …)",
        title: { en: "Per group, without collapsing", de: "Pro Gruppe, ohne Zusammenfassen" },
        summary: {
            en: "Like `GROUP BY` inside the window: each row sees only its group.",
            de: "Wie `GROUP BY` im Fenster: Jede Zeile sieht nur ihre Gruppe.",
        },
        syntax: "{aggregate}({column}) OVER (PARTITION BY {column})",
        explain: {
            en: "Each product next to the average of its own category, or its share of the category's stock. The rows stay as they are; only the window is split.",
            de: "Jedes Produkt neben dem Durchschnitt seiner eigenen Kategorie, oder sein Anteil am Bestand der Kategorie. Die Zeilen bleiben, wie sie sind; nur das Fenster wird geteilt.",
        },
        example:
            "SELECT name, category, price,\n       ROUND(AVG(price) OVER (PARTITION BY category), 2) AS category_avg\nFROM products\nORDER BY category, price;",
        visual: { kind: "groupVsWindow" },
        related: ["over", "row-number", "group-by"],
        terms: ["partition", "gruppe", "pro kategorie", "per group"],
    },
    {
        id: "row-number",
        category: "window",
        name: "ROW_NUMBER()",
        title: { en: "Number the rows", de: "Zeilen nummerieren" },
        summary: {
            en: "1, 2, 3 … in the order you give, starting again in every partition.",
            de: "1, 2, 3 … in der Reihenfolge, die du angibst, in jeder Partition neu.",
        },
        syntax: "ROW_NUMBER() OVER (PARTITION BY {column} ORDER BY {column})",
        explain: {
            en: "Every row gets its own number, even when values tie. The `ORDER BY` inside `OVER` decides the numbering, not the order of the result.",
            de: "Jede Zeile bekommt eine eigene Nummer, auch bei gleichen Werten. Das `ORDER BY` im `OVER` bestimmt die Nummerierung, nicht die Reihenfolge des Ergebnisses.",
        },
        example:
            "SELECT ROW_NUMBER() OVER (PARTITION BY category ORDER BY price) AS nr,\n       category, name, price\nFROM products;",
        related: ["rank", "top-per-group"],
        terms: ["nummer", "number", "zeilennummer", "rownum", "index", "laufende nummer"],
    },
    {
        id: "rank",
        category: "window",
        name: "RANK() · DENSE_RANK()",
        title: { en: "Ranks with ties", de: "Ränge mit Gleichstand" },
        summary: {
            en: "Equal values share a rank; `RANK` then skips numbers, `DENSE_RANK` does not.",
            de: "Gleiche Werte teilen sich einen Rang; `RANK` überspringt danach Nummern, `DENSE_RANK` nicht.",
        },
        syntax: "RANK() OVER (ORDER BY {column} DESC)\nDENSE_RANK() OVER (ORDER BY {column} DESC)",
        explain: {
            en: "Three products with stock 0 all get rank 1. The next one gets 4 with `RANK` (like a sports table) and 2 with `DENSE_RANK`. `ROW_NUMBER` would number them 1, 2, 3 in no fixed order.",
            de: "Drei Produkte mit Bestand 0 bekommen alle Rang 1. Das nächste bekommt mit `RANK` die 4 (wie eine Sporttabelle) und mit `DENSE_RANK` die 2. `ROW_NUMBER` würde sie 1, 2, 3 nummerieren, in keiner festen Reihenfolge.",
        },
        example:
            "SELECT name, stock,\n       RANK() OVER (ORDER BY stock) AS rank,\n       DENSE_RANK() OVER (ORDER BY stock) AS dense_rank,\n       ROW_NUMBER() OVER (ORDER BY stock) AS row_number\nFROM products\nORDER BY stock;",
        related: ["row-number", "ntile"],
        terms: ["rang", "rangliste", "ranking", "platz", "gleichstand", "ties"],
    },
    {
        id: "running-total",
        category: "window",
        name: "SUM() OVER (ORDER BY …)",
        title: { en: "Running total", de: "Laufende Summe" },
        summary: {
            en: "With `ORDER BY` in the window, an aggregate adds up row by row.",
            de: "Mit `ORDER BY` im Fenster rechnet ein Aggregat Zeile für Zeile auf.",
        },
        syntax: "SUM({column}) OVER (ORDER BY {column})\nCOUNT(*) OVER (ORDER BY {column})",
        explain: {
            en: 'Once the window has an `ORDER BY`, it only reaches from the first row to the current one. That turns `SUM` into a running total and `COUNT(*)` into "so far": how many customers the shop had on each joining date.',
            de: "Sobald das Fenster ein `ORDER BY` hat, reicht es nur von der ersten bis zur aktuellen Zeile. So wird `SUM` zur laufenden Summe und `COUNT(*)` zu „bisher“: wie viele Kunden der Shop an jedem Beitrittstag hatte.",
        },
        tip: {
            en: "Rows with the same sort value count together (the default frame is `RANGE`). Add a second sort column, or write `ROWS UNBOUNDED PRECEDING`, to go strictly row by row.",
            de: "Zeilen mit gleichem Sortierwert zählen zusammen (der Standardrahmen ist `RANGE`). Nimm eine zweite Sortierspalte dazu oder schreib `ROWS UNBOUNDED PRECEDING`, um streng Zeile für Zeile zu gehen.",
        },
        example:
            "SELECT name, joined,\n       COUNT(*) OVER (ORDER BY joined) AS customers_so_far\nFROM customers\nORDER BY joined;",
        related: ["frame", "sum"],
        terms: ["kumuliert", "cumulative", "running", "fortlaufend", "laufend", "bisher"],
    },
    {
        id: "lag-lead",
        category: "window",
        name: "LAG() · LEAD()",
        title: { en: "The previous or next row", de: "Die vorige oder nächste Zeile" },
        summary: {
            en: "Reads a value from the row before or after, in the window's order.",
            de: "Liest einen Wert aus der Zeile davor oder danach, in der Reihenfolge des Fensters.",
        },
        syntax: "LAG({column}) OVER (ORDER BY {column})\nLEAD({column}, {n}, {fallback}) OVER (ORDER BY {column})",
        explain: {
            en: "Good for differences between neighbours: days since the previous customer joined, change against last month. The first row has no previous row and gets NULL, or the fallback you pass as third argument.",
            de: "Gut für Unterschiede zwischen Nachbarn: Tage seit dem vorigen Neukunden, Veränderung zum Vormonat. Die erste Zeile hat keine vorige und bekommt NULL, oder den Ersatzwert aus dem dritten Argument.",
        },
        example:
            "SELECT name, joined,\n       LAG(joined) OVER (ORDER BY joined) AS previous,\n       julianday(joined) - julianday(LAG(joined) OVER (ORDER BY joined)) AS days_between\nFROM customers\nORDER BY joined;",
        related: ["julianday", "running-total"],
        terms: ["vorherige", "nächste", "previous", "next", "vorgänger", "nachfolger", "differenz"],
    },
    {
        id: "ntile",
        category: "window",
        name: "NTILE()",
        title: { en: "Split into equal buckets", de: "In gleich große Gruppen teilen" },
        summary: {
            en: "Deals the rows into n groups of (almost) the same size.",
            de: "Verteilt die Zeilen auf n (fast) gleich große Gruppen.",
        },
        syntax: "NTILE({n}) OVER (ORDER BY {column})",
        explain: {
            en: "`NTILE(4)` gives quartiles: 1 for the cheapest quarter, 4 for the most expensive. If the rows do not divide evenly, the first groups get one more.",
            de: "`NTILE(4)` liefert Quartile: 1 für das günstigste Viertel, 4 für das teuerste. Gehen die Zeilen nicht auf, bekommen die ersten Gruppen eine mehr.",
        },
        example:
            "SELECT name, price,\n       NTILE(3) OVER (ORDER BY price) AS price_band\nFROM products\nORDER BY price;",
        related: ["rank", "median"],
        terms: ["quartil", "quartile", "gruppen", "buckets", "einteilen", "percentile"],
    },
    {
        id: "first-value",
        category: "window",
        name: "FIRST_VALUE() · LAST_VALUE()",
        title: { en: "The first or last value of the window", de: "Erster oder letzter Wert im Fenster" },
        summary: {
            en: "The value from the first or last row of the window, next to every row.",
            de: "Der Wert aus der ersten oder letzten Zeile des Fensters, neben jeder Zeile.",
        },
        syntax: "FIRST_VALUE({column}) OVER (PARTITION BY {column} ORDER BY {column})",
        explain: {
            en: "Each product next to the cheapest of its category. `NTH_VALUE(column, 2)` gives the second one.",
            de: "Jedes Produkt neben dem günstigsten seiner Kategorie. `NTH_VALUE(spalte, 2)` liefert das zweite.",
        },
        tip: {
            en: "`LAST_VALUE` usually surprises: with `ORDER BY` the window ends at the current row, so it returns the current value. Add `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`.",
            de: "`LAST_VALUE` überrascht meistens: Mit `ORDER BY` endet das Fenster an der aktuellen Zeile, also kommt der aktuelle Wert. Ergänze `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`.",
        },
        example:
            "SELECT category, name, price,\n       FIRST_VALUE(name) OVER (PARTITION BY category ORDER BY price) AS cheapest\nFROM products\nORDER BY category, price;",
        related: ["frame", "top-per-group"],
        terms: ["erster", "letzter", "first", "last", "nth_value"],
    },
    {
        id: "frame",
        category: "window",
        name: "ROWS BETWEEN …",
        title: { en: "Set the window's frame", de: "Den Rahmen des Fensters festlegen" },
        summary: {
            en: "Which neighbouring rows the window includes: for moving averages and the like.",
            de: "Welche Nachbarzeilen das Fenster umfasst: für gleitende Durchschnitte und Ähnliches.",
        },
        syntax: "{aggregate}({column}) OVER (\n    ORDER BY {column}\n    ROWS BETWEEN {n} PRECEDING AND CURRENT ROW\n)",
        explain: {
            en: "`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` looks at the current row and the two before it: a moving average over three. `UNBOUNDED PRECEDING` means from the very first row, `FOLLOWING` counts forward.",
            de: "`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` sieht die aktuelle Zeile und die zwei davor: ein gleitender Durchschnitt über drei. `UNBOUNDED PRECEDING` heißt ab der allerersten Zeile, `FOLLOWING` zählt nach vorn.",
        },
        tip: {
            en: "Several columns with the same window? Name it once at the end: `WINDOW w AS (ORDER BY price)` and write `OVER w`.",
            de: "Mehrere Spalten mit demselben Fenster? Benenne es einmal am Ende: `WINDOW w AS (ORDER BY price)` und schreib `OVER w`.",
        },
        example:
            "SELECT name, price,\n       ROUND(AVG(price) OVER (\n           ORDER BY price\n           ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING\n       ), 2) AS avg_with_neighbours\nFROM products\nORDER BY price;",
        visual: { kind: "frame" },
        related: ["running-total", "first-value"],
        terms: ["rahmen", "frame", "gleitend", "moving average", "rolling", "preceding", "following"],
    },
    {
        id: "top-per-group",
        category: "window",
        name: "ROW_NUMBER() … WHERE nr <= n",
        title: { en: "Top n per group", de: "Die besten n pro Gruppe" },
        summary: {
            en: "Number per group in a CTE, then keep the first n.",
            de: "In einem CTE pro Gruppe nummerieren, dann die ersten n behalten.",
        },
        syntax: "WITH ranked AS (\n    SELECT *, ROW_NUMBER() OVER (PARTITION BY {column} ORDER BY {column}) AS nr\n    FROM {table}\n)\nSELECT * FROM ranked WHERE nr <= {n};",
        explain: {
            en: 'A window function cannot stand in `WHERE`, because `WHERE` runs first. So number the rows in a first step and filter in the second. This is the answer to "the two cheapest products of every category".',
            de: "Eine Fensterfunktion darf nicht im `WHERE` stehen, denn `WHERE` läuft vorher. Also im ersten Schritt nummerieren und im zweiten filtern. Das ist die Antwort auf „die zwei günstigsten Produkte jeder Kategorie“.",
        },
        example:
            "WITH ranked AS (\n    SELECT category, name, price,\n           ROW_NUMBER() OVER (PARTITION BY category ORDER BY price) AS nr\n    FROM products\n)\nSELECT category, name, price\nFROM ranked\nWHERE nr <= 2;",
        related: ["row-number", "with", "limit"],
        terms: ["top n", "beste", "günstigste", "pro gruppe", "greatest n per group", "qualify"],
    },
];
