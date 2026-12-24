import type { CheatEntry } from "../types";

/** Putting tables side by side. */
export const JOINS: CheatEntry[] = [
    {
        id: "inner-join",
        category: "joins",
        name: "JOIN · INNER JOIN",
        title: { en: "Rows that match on both sides", de: "Zeilen, die auf beiden Seiten passen" },
        summary: {
            en: "Pairs each row with the matching rows of another table; rows without a partner drop out.",
            de: "Verbindet jede Zeile mit den passenden Zeilen einer anderen Tabelle; Zeilen ohne Partner fallen weg.",
        },
        syntax: "SELECT {columns}\nFROM {table} AS a\nJOIN {table2} AS b ON b.{column} = a.{column};",
        explain: {
            en: "`ON` says which rows belong together, usually a foreign key and the id it points to. A customer with three orders appears three times, once per pair. `JOIN` alone means `INNER JOIN`.",
            de: "`ON` sagt, welche Zeilen zusammengehören, meist ein Fremdschlüssel und die id, auf die er zeigt. Eine Kundin mit drei Bestellungen taucht dreimal auf, einmal pro Paar. `JOIN` allein heißt `INNER JOIN`.",
        },
        tip: {
            en: "Columns with the same name in both tables (like `id`) need the table name or alias in front: `c.id`. If the key columns have the same name, `USING (column)` replaces the `ON`.",
            de: "Spalten, die in beiden Tabellen gleich heißen (wie `id`), brauchen Tabellenname oder Alias davor: `c.id`. Heißen die Schlüsselspalten gleich, ersetzt `USING (spalte)` das `ON`.",
        },
        example: "SELECT o.id, o.ordered_at, c.name\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id;",
        visual: { kind: "join", join: "inner" },
        related: ["left-join", "multi-join", "alias"],
        terms: ["verbinden", "join", "verknüpfen", "inner", "on", "using", "tabellen verbinden", "junção", "پیوند"],
    },
    {
        id: "left-join",
        category: "joins",
        name: "LEFT JOIN",
        title: { en: "Keep every row of the left table", de: "Alle Zeilen der linken Tabelle behalten" },
        summary: {
            en: "Like `JOIN`, but rows of the first table without a partner stay, filled up with NULL.",
            de: "Wie `JOIN`, aber Zeilen der ersten Tabelle ohne Partner bleiben, mit NULL aufgefüllt.",
        },
        syntax: "SELECT {columns}\nFROM {table} AS a\nLEFT JOIN {table2} AS b ON b.{column} = a.{column};",
        explain: {
            en: 'The table after `FROM` is the left one. Use it for "all X, and their Y if any": every product with its orders, including products nobody ordered. Their columns from the right side are NULL.',
            de: "Die Tabelle nach `FROM` ist die linke. Nimm es für „alle X, und ihre Y, falls vorhanden“: jedes Produkt mit seinen Bestellungen, auch die, die niemand bestellt hat. Deren Spalten von rechts sind NULL.",
        },
        tip: {
            en: "A condition on the right table belongs in `ON`, not in `WHERE`. In `WHERE` it throws the NULL rows out again and you are back to an inner join.",
            de: "Eine Bedingung auf die rechte Tabelle gehört ins `ON`, nicht ins `WHERE`. Im `WHERE` wirft sie die NULL-Zeilen wieder raus, und du hast wieder einen Inner Join.",
        },
        example:
            "SELECT p.name, o.id AS order_id\nFROM products AS p\nLEFT JOIN orders AS o ON o.product_id = p.id\nORDER BY order_id NULLS FIRST;",
        variants: {
            "byte-shop-ledger":
                "SELECT c.name, o.id AS order_id\nFROM customers AS c\nLEFT JOIN orders AS o ON o.customer_id = c.id\nORDER BY order_id NULLS FIRST;",
        },
        visual: { kind: "join", join: "left" },
        related: ["anti-join", "right-join", "coalesce"],
        terms: ["left outer join", "outer", "behalten", "keep", "optional"],
    },
    {
        id: "right-join",
        category: "joins",
        name: "RIGHT JOIN",
        title: { en: "Keep every row of the right table", de: "Alle Zeilen der rechten Tabelle behalten" },
        summary: {
            en: "The mirror image of `LEFT JOIN`.",
            de: "Das Spiegelbild von `LEFT JOIN`.",
        },
        syntax: "SELECT {columns}\nFROM {table} AS a\nRIGHT JOIN {table2} AS b ON b.{column} = a.{column};",
        explain: {
            en: "`A RIGHT JOIN B` gives the same rows as `B LEFT JOIN A`. Most people only write `LEFT JOIN` and put the table they want to keep first. SQLite has supported it since version 3.39.",
            de: "`A RIGHT JOIN B` liefert dieselben Zeilen wie `B LEFT JOIN A`. Die meisten schreiben nur `LEFT JOIN` und stellen die Tabelle, die bleiben soll, nach vorn. SQLite kann es seit Version 3.39.",
        },
        example:
            "SELECT o.id AS order_id, c.name\nFROM orders AS o\nRIGHT JOIN customers AS c ON c.id = o.customer_id\nORDER BY order_id NULLS FIRST;",
        visual: { kind: "join", join: "right" },
        related: ["left-join", "full-join"],
        terms: ["right outer join", "outer", "rechts"],
    },
    {
        id: "full-join",
        category: "joins",
        name: "FULL OUTER JOIN",
        title: { en: "Keep every row of both tables", de: "Alle Zeilen beider Tabellen behalten" },
        summary: {
            en: "Pairs where possible, keeps the rest of both sides with NULL.",
            de: "Paart, wo es geht, und behält den Rest beider Seiten mit NULL.",
        },
        syntax: "SELECT {columns}\nFROM {table} AS a\nFULL OUTER JOIN {table2} AS b ON b.{column} = a.{column};",
        explain: {
            en: "Useful for comparing two lists: what is only on the left, only on the right, and on both. `FULL JOIN` without `OUTER` means the same.",
            de: "Praktisch, um zwei Listen abzugleichen: Was steht nur links, nur rechts, und was in beiden? `FULL JOIN` ohne `OUTER` heißt dasselbe.",
        },
        example:
            "SELECT c.name, o.id AS order_id\nFROM customers AS c\nFULL OUTER JOIN orders AS o ON o.customer_id = c.id\nORDER BY c.name;",
        visual: { kind: "join", join: "full" },
        related: ["left-join", "union"],
        terms: ["full join", "outer", "beide", "abgleich"],
    },
    {
        id: "cross-join",
        category: "joins",
        name: "CROSS JOIN",
        title: { en: "Every combination", de: "Jede Kombination" },
        summary: {
            en: "Pairs every row of one table with every row of the other.",
            de: "Paart jede Zeile der einen Tabelle mit jeder Zeile der anderen.",
        },
        syntax: "SELECT {columns}\nFROM {table}\nCROSS JOIN {table2};",
        explain: {
            en: "3 rows times 4 rows gives 12. Rarely what you want by accident, but handy on purpose, for example for a grid of every category and every status. A `JOIN` without `ON` does the same.",
            de: "3 Zeilen mal 4 Zeilen ergibt 12. Selten aus Versehen gewollt, aber praktisch mit Absicht, etwa für ein Raster aus jeder Kategorie und jedem Status. Ein `JOIN` ohne `ON` tut dasselbe.",
        },
        example:
            "SELECT k.category, s.status\nFROM (SELECT DISTINCT category FROM products) AS k\nCROSS JOIN (SELECT DISTINCT status FROM orders) AS s\nORDER BY k.category, s.status;",
        visual: { kind: "join", join: "cross" },
        related: ["inner-join", "derived-table"],
        terms: ["kartesisch", "cartesian", "kreuzprodukt", "alle kombinationen", "combinations"],
    },
    {
        id: "self-join",
        category: "joins",
        name: "Self join",
        title: { en: "A table with itself", de: "Eine Tabelle mit sich selbst" },
        summary: {
            en: "The same table twice, with two aliases.",
            de: "Dieselbe Tabelle zweimal, mit zwei Aliasen.",
        },
        syntax: "SELECT a.{column}, b.{column}\nFROM {table} AS a\nJOIN {table} AS b ON {condition};",
        explain: {
            en: "Rows of one table related to other rows of the same table: customers from the same city, or staff and their manager (`staff.manager_id` points into `staff`). The aliases keep the two copies apart.",
            de: "Zeilen einer Tabelle, die mit anderen Zeilen derselben Tabelle zusammenhängen: Kunden aus derselben Stadt, oder Mitarbeitende und ihre Vorgesetzten (`staff.manager_id` zeigt in `staff`). Die Aliase halten die beiden Kopien auseinander.",
        },
        tip: {
            en: "`a.id < b.id` lists each pair once instead of twice and leaves out pairing a row with itself.",
            de: "`a.id < b.id` listet jedes Paar einmal statt zweimal und lässt das Paar einer Zeile mit sich selbst weg.",
        },
        example:
            "SELECT a.name, b.name AS same_city_as, a.city\nFROM customers AS a\nJOIN customers AS b ON b.city = a.city AND a.id < b.id;",
        related: ["alias", "recursive"],
        terms: ["selbst", "self", "manager", "chef", "hierarchie", "hierarchy"],
    },
    {
        id: "multi-join",
        category: "joins",
        name: "JOIN … JOIN",
        title: { en: "Three or more tables", de: "Drei oder mehr Tabellen" },
        summary: {
            en: "Joins chain: each one adds a table to what is there so far.",
            de: "Joins hängen aneinander: Jeder fügt eine Tabelle zum bisherigen Ergebnis hinzu.",
        },
        syntax: "SELECT {columns}\nFROM {table} AS a\nJOIN {table2} AS b ON b.{column} = a.{column}\nJOIN {table3} AS c ON c.{column} = b.{column};",
        explain: {
            en: "Follow the keys like a path: order to customer, order to product. Each `ON` may use any table joined before it.",
            de: "Folge den Schlüsseln wie einem Weg: Bestellung zur Kundin, Bestellung zum Produkt. Jedes `ON` darf jede Tabelle nutzen, die vorher dazukam.",
        },
        example:
            "SELECT o.id, c.name AS customer, p.name AS product, o.quantity\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nJOIN products AS p ON p.id = o.product_id\nORDER BY o.id;",
        variants: {
            "byte-shop-ledger":
                "SELECT o.id, c.name AS customer, p.name AS product, i.quantity\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nJOIN order_items AS i ON i.order_id = o.id\nJOIN products AS p ON p.id = i.product_id\nORDER BY o.id;",
        },
        related: ["inner-join", "left-join"],
        terms: ["mehrere", "multiple", "drei tabellen", "three tables", "kette"],
    },
    {
        id: "anti-join",
        category: "joins",
        name: "LEFT JOIN … IS NULL",
        title: { en: "Rows without a partner", de: "Zeilen ohne Partner" },
        summary: {
            en: "Finds what has nothing on the other side: products never ordered.",
            de: "Findet, was auf der anderen Seite nichts hat: nie bestellte Produkte.",
        },
        syntax: "SELECT a.{columns}\nFROM {table} AS a\nLEFT JOIN {table2} AS b ON b.{column} = a.{column}\nWHERE b.{column} IS NULL;",
        explain: {
            en: "The `LEFT JOIN` keeps the lonely rows with NULL on the right, and `WHERE … IS NULL` keeps only those. `NOT EXISTS` gives the same answer and often reads more clearly.",
            de: "Der `LEFT JOIN` behält die einsamen Zeilen mit NULL rechts, und `WHERE … IS NULL` behält nur die. `NOT EXISTS` liefert dasselbe und liest sich oft klarer.",
        },
        example: "SELECT p.name\nFROM products AS p\nLEFT JOIN orders AS o ON o.product_id = p.id\nWHERE o.id IS NULL;",
        variants: {
            "byte-shop-ledger":
                "SELECT c.name\nFROM customers AS c\nLEFT JOIN orders AS o ON o.customer_id = c.id\nWHERE o.id IS NULL;",
        },
        visual: { kind: "antiJoin" },
        related: ["exists", "left-join", "except"],
        terms: ["anti join", "ohne", "without", "nie", "never", "fehlende", "missing"],
    },
];
