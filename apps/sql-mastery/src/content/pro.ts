import { byteShopLedger } from "./byteShopLedger";
import type { Course } from "./types";

/** The flat list the normalisation levels take apart, made from the shop's rows so both variants differ. */
const OLD_SHEET =
    "CREATE TABLE old_sheet AS SELECT p.name AS item, p.price, s.name AS vendor, s.country AS vendor_country FROM products p JOIN suppliers s ON s.id = p.supplier_id;";
/** As the first of the two levels leaves it. */
const OLD_SHEET_AND_VENDORS = `${OLD_SHEET}
CREATE TABLE vendors (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, country TEXT NOT NULL);
INSERT INTO vendors (name, country) SELECT DISTINCT vendor, vendor_country FROM old_sheet;`;

/**
 * The pro course: what working analysts and developers reach for once SELECT, JOIN and GROUP BY are
 * second nature. Window functions, WITH and recursion, indexes and query plans, transactions, and
 * designing tables that keep their own rules.
 *
 * It runs on the same Byte Shop Ledger as the advanced course, so the learner already knows the
 * tables and can think about the new idea alone. The usual rules apply: one new idea per level, a
 * lesson example on another table or column than the task, every solution checked against the hidden
 * ledger in src/test/content.test.ts. Levels that build schema (indexes, constraints) are checked
 * through SQLite's own catalog (`pragma_index_list`, `pragma_table_info`, …), so any name the learner
 * picks for an index or a constraint counts.
 */
export const proCourse: Course = {
    id: "sql-pro",
    tier: "pro",
    requires: "sql-advanced",
    title: { en: "Pro", de: "Profi" },
    summary: {
        en: "Window functions, WITH and recursion, indexes and query plans, transactions and schema design: SQL as it is used at work.",
        de: "Fensterfunktionen, WITH und Rekursion, Indizes und Abfragepläne, Transaktionen und Schema-Design: SQL, wie es im Job gebraucht wird.",
    },
    dataset: byteShopLedger,
    stages: [
        {
            id: "window",
            title: { en: "Window Functions", de: "Fensterfunktionen" },
            summary: {
                en: "Calculate across rows without losing them: OVER, PARTITION BY, ROW_NUMBER, RANK, running totals, frames and LAG.",
                de: "Rechne über Zeilen hinweg, ohne sie zu verlieren: OVER, PARTITION BY, ROW_NUMBER, RANK, laufende Summen, Rahmen und LAG.",
            },
            levels: [
                {
                    id: "window-over",
                    title: { en: "Next to the Average", de: "Neben dem Durchschnitt" },
                    goal: {
                        en: "Show every product's `name` and `price`, and next to it the average price of all products as `avg_price`, rounded to 2 decimal places. Every product keeps its own row.",
                        de: "Zeig von jedem Produkt `name` und `price` und daneben den Durchschnittspreis aller Produkte als `avg_price`, auf 2 Nachkommastellen gerundet. Jedes Produkt behält seine eigene Zeile.",
                    },
                    lesson: {
                        en: "`GROUP BY` folds rows into one. Add `OVER ()` to an aggregate and it becomes a window function instead: it still sums or averages over all rows, but every row stays and gets the result next to it: `SELECT name, stock, SUM(stock) OVER () AS total_stock FROM products;`",
                        de: "`GROUP BY` faltet Zeilen zu einer zusammen. Hängst du `OVER ()` an eine Aggregatfunktion, wird sie stattdessen zur Fensterfunktion: Sie summiert oder mittelt weiter über alle Zeilen, aber jede Zeile bleibt stehen und bekommt das Ergebnis daneben: `SELECT name, stock, SUM(stock) OVER () AS total_stock FROM products;`",
                    },
                    story: {
                        en: "I want to see at a glance which products are pricier than our average. Put the average right next to each price.",
                        de: "Ich will auf einen Blick sehen, welche Produkte teurer sind als unser Durchschnitt. Schreib den Durchschnitt direkt neben jeden Preis.",
                    },
                    objectives: [
                        { en: "Use `AVG(price) OVER ()`", de: "Benutze `AVG(price) OVER ()`" },
                        {
                            en: "Keep one row per product, with `avg_price` rounded to 2 places",
                            de: "Behalte eine Zeile pro Produkt, mit `avg_price` auf 2 Stellen gerundet",
                        },
                    ],
                    hints: [
                        {
                            en: "`ROUND(AVG(price) OVER (), 2)` rounds the window's result. No `GROUP BY` this time.",
                            de: "`ROUND(AVG(price) OVER (), 2)` rundet das Ergebnis des Fensters. Diesmal kein `GROUP BY`.",
                        },
                        {
                            en: "`SELECT name, price, ROUND(AVG(price) OVER (), 2) AS avg_price FROM products;`",
                            de: "`SELECT name, price, ROUND(AVG(price) OVER (), 2) AS avg_price FROM products;`",
                        },
                    ],
                    focusTable: "products",
                    task: {
                        kind: "query",
                        solution: "SELECT name, price, ROUND(AVG(price) OVER (), 2) AS avg_price FROM products;",
                        columnNames: true,
                        requireKeywords: ["OVER"],
                    },
                },
                {
                    id: "partition-by",
                    title: { en: "Per Department", de: "Pro Abteilung" },
                    goal: {
                        en: "Show every product's `name`, `category` and `price`, and the average price of its own category as `category_avg`, rounded to 2 decimal places.",
                        de: "Zeig von jedem Produkt `name`, `category` und `price` und den Durchschnittspreis seiner eigenen Kategorie als `category_avg`, auf 2 Nachkommastellen gerundet.",
                    },
                    lesson: {
                        en: "`PARTITION BY` splits the window into groups, like `GROUP BY` does, but again every row stays. Each row sees only the rows of its own group: `SELECT name, city, COUNT(*) OVER (PARTITION BY city) AS neighbours FROM customers;`",
                        de: "`PARTITION BY` teilt das Fenster in Gruppen auf, so wie `GROUP BY`, aber wieder bleibt jede Zeile stehen. Jede Zeile sieht nur die Zeilen ihrer eigenen Gruppe: `SELECT name, city, COUNT(*) OVER (PARTITION BY city) AS neighbours FROM customers;`",
                    },
                    story: {
                        en: "A console at 64 is cheap, a game at 50 is not. Compare each price with its own department.",
                        de: "Eine Konsole für 64 ist günstig, ein Spiel für 50 nicht. Vergleich jeden Preis mit seiner eigenen Abteilung.",
                    },
                    objectives: [
                        {
                            en: "Use `PARTITION BY category` in the window",
                            de: "Benutze `PARTITION BY category` im Fenster",
                        },
                        {
                            en: "Show `category_avg` next to every product",
                            de: "Zeig `category_avg` neben jedem Produkt",
                        },
                    ],
                    hints: [
                        {
                            en: "Put the partition inside the parentheses after `OVER`: `AVG(price) OVER (PARTITION BY category)`.",
                            de: "Die Partition gehört in die Klammern nach `OVER`: `AVG(price) OVER (PARTITION BY category)`.",
                        },
                        {
                            en: "`SELECT name, category, price, ROUND(AVG(price) OVER (PARTITION BY category), 2) AS category_avg FROM products;`",
                            de: "`SELECT name, category, price, ROUND(AVG(price) OVER (PARTITION BY category), 2) AS category_avg FROM products;`",
                        },
                    ],
                    focusTable: "products",
                    task: {
                        kind: "query",
                        solution:
                            "SELECT name, category, price, ROUND(AVG(price) OVER (PARTITION BY category), 2) AS category_avg FROM products;",
                        columnNames: true,
                        requireKeywords: ["PARTITION BY"],
                    },
                },
                {
                    id: "row-number",
                    title: { en: "First, Second, Third Order", de: "Erste, zweite, dritte Bestellung" },
                    goal: {
                        en: "Number each customer's orders by date: show `customer_id`, the order's `id`, `ordered_at` and `order_no`, which is 1 for a customer's first order, 2 for their second, and so on.",
                        de: "Nummerier die Bestellungen jeder Kundin und jedes Kunden nach Datum: Zeig `customer_id`, die `id` der Bestellung, `ordered_at` und `order_no`, die bei der ersten Bestellung einer Person 1 ist, bei der zweiten 2 und so weiter.",
                    },
                    lesson: {
                        en: "`ROW_NUMBER()` counts the rows of a window 1, 2, 3 … in the order given by `ORDER BY` inside `OVER`: `SELECT name, hired_on, ROW_NUMBER() OVER (ORDER BY hired_on) AS seniority FROM staff;` With `PARTITION BY` the count starts again in every group.",
                        de: "`ROW_NUMBER()` zählt die Zeilen eines Fensters 1, 2, 3 … in der Reihenfolge, die das `ORDER BY` in `OVER` vorgibt: `SELECT name, hired_on, ROW_NUMBER() OVER (ORDER BY hired_on) AS seniority FROM staff;` Mit `PARTITION BY` fängt die Zählung in jeder Gruppe neu an.",
                    },
                    story: {
                        en: "Marketing wants to thank people on their third order. First we need to know which order is whose third.",
                        de: "Das Marketing will sich bei der dritten Bestellung bedanken. Erst mal müssen wir wissen, welche Bestellung wessen dritte ist.",
                    },
                    objectives: [
                        { en: "Use `ROW_NUMBER()`", de: "Benutze `ROW_NUMBER()`" },
                        {
                            en: "Start again for every customer and count in date order",
                            de: "Fang für jede Person neu an und zähl in Datumsreihenfolge",
                        },
                    ],
                    hints: [
                        {
                            en: "The window needs both: `PARTITION BY customer_id ORDER BY ordered_at`.",
                            de: "Das Fenster braucht beides: `PARTITION BY customer_id ORDER BY ordered_at`.",
                        },
                        {
                            en: "`SELECT customer_id, id, ordered_at, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at) AS order_no FROM orders;`",
                            de: "`SELECT customer_id, id, ordered_at, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at) AS order_no FROM orders;`",
                        },
                    ],
                    focusTable: "orders",
                    task: {
                        kind: "query",
                        solution:
                            "SELECT customer_id, id, ordered_at, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at) AS order_no FROM orders;",
                        columnNames: true,
                        requireKeywords: ["OVER"],
                    },
                },
                {
                    id: "rank",
                    title: { en: "The Regulars' Podium", de: "Das Stammkunden-Podest" },
                    goal: {
                        en: "Rank the customers by how many orders they placed: show `customer_id`, the number of orders as `orders` and their `place` (1 = the most orders). Customers with the same number share a place, and the next place is skipped (1, 2, 2, 4).",
                        de: "Mach eine Rangliste der Kundschaft nach Anzahl der Bestellungen: Zeig `customer_id`, die Anzahl der Bestellungen als `orders` und ihren Platz als `place` (1 = die meisten Bestellungen). Wer gleich viele Bestellungen hat, teilt sich einen Platz, und der nächste Platz wird übersprungen (1, 2, 2, 4).",
                    },
                    lesson: {
                        en: "Three ways to number: `ROW_NUMBER()` gives every row its own number, `RANK()` gives ties the same number and then skips (1, 2, 2, 4), `DENSE_RANK()` does not skip (1, 2, 2, 3): `SELECT name, price, RANK() OVER (ORDER BY price DESC) AS place FROM products;` A window can also run over the groups of a `GROUP BY`; its `ORDER BY` may then use something like `COUNT(*)`.",
                        de: "Drei Arten zu nummerieren: `ROW_NUMBER()` gibt jeder Zeile eine eigene Nummer, `RANK()` gibt Gleichständen dieselbe Nummer und springt dann weiter (1, 2, 2, 4), `DENSE_RANK()` springt nicht (1, 2, 2, 3): `SELECT name, price, RANK() OVER (ORDER BY price DESC) AS place FROM products;` Ein Fenster kann auch über die Gruppen eines `GROUP BY` laufen; sein `ORDER BY` darf dann zum Beispiel `COUNT(*)` benutzen.",
                    },
                    story: {
                        en: "Our most loyal customers get a little trophy. Ties are fair: same number of orders, same place.",
                        de: "Unsere treuesten Kunden bekommen einen kleinen Pokal. Gleichstand ist fair: gleich viele Bestellungen, gleicher Platz.",
                    },
                    objectives: [
                        { en: "Count the orders per customer", de: "Zähl die Bestellungen pro Person" },
                        {
                            en: "Rank with `RANK()`, highest count first",
                            de: "Ordne mit `RANK()`, die höchste Anzahl zuerst",
                        },
                    ],
                    hints: [
                        {
                            en: "Group `orders` by `customer_id`. The window sorts by the group's count: `RANK() OVER (ORDER BY COUNT(*) DESC)`.",
                            de: "Gruppier `orders` nach `customer_id`. Das Fenster sortiert nach der Anzahl der Gruppe: `RANK() OVER (ORDER BY COUNT(*) DESC)`.",
                        },
                        {
                            en: "`SELECT customer_id, COUNT(*) AS orders, RANK() OVER (ORDER BY COUNT(*) DESC) AS place FROM orders GROUP BY customer_id;`",
                            de: "`SELECT customer_id, COUNT(*) AS orders, RANK() OVER (ORDER BY COUNT(*) DESC) AS place FROM orders GROUP BY customer_id;`",
                        },
                    ],
                    focusTable: "orders",
                    task: {
                        kind: "query",
                        solution:
                            "SELECT customer_id, COUNT(*) AS orders, RANK() OVER (ORDER BY COUNT(*) DESC) AS place FROM orders GROUP BY customer_id;",
                        columnNames: true,
                        requireKeywords: ["OVER"],
                    },
                },
                {
                    id: "running-total",
                    title: { en: "The Running Total", de: "Die laufende Summe" },
                    goal: {
                        en: "For every day with orders show `ordered_at`, that day's `revenue` (the sum of `quantity * unit_price` of its order items) and `running_total`: the revenue of all days up to and including this one. Every order counts, whatever its status.",
                        de: "Zeig für jeden Tag mit Bestellungen `ordered_at`, den Umsatz des Tages als `revenue` (die Summe von `quantity * unit_price` seiner Bestellpositionen) und `running_total`: den Umsatz aller Tage bis einschließlich diesem. Jede Bestellung zählt, egal mit welchem Status.",
                    },
                    lesson: {
                        en: "With `ORDER BY` inside `OVER`, an aggregate only sees the rows up to the current one, so `SUM` becomes a running total, and `COUNT` a running count: `SELECT id, ordered_at, COUNT(*) OVER (ORDER BY ordered_at) AS orders_so_far FROM orders;` Window functions run after `GROUP BY`, so `SUM(SUM(x)) OVER (...)` adds up the group sums.",
                        de: "Mit `ORDER BY` in `OVER` sieht eine Aggregatfunktion nur die Zeilen bis zur aktuellen, und so wird `SUM` zur laufenden Summe und `COUNT` zur laufenden Anzahl: `SELECT id, ordered_at, COUNT(*) OVER (ORDER BY ordered_at) AS orders_so_far FROM orders;` Fensterfunktionen laufen nach `GROUP BY`, deshalb addiert `SUM(SUM(x)) OVER (...)` die Summen der Gruppen.",
                    },
                    story: {
                        en: "The bank wants to see how our revenue grew over the winter, day by day.",
                        de: "Die Bank will sehen, wie unser Umsatz über den Winter gewachsen ist, Tag für Tag.",
                    },
                    objectives: [
                        {
                            en: "Group the order items by the order's date",
                            de: "Gruppier die Bestellpositionen nach dem Datum der Bestellung",
                        },
                        {
                            en: "Add up the daily revenue with `SUM(...) OVER (ORDER BY ...)`",
                            de: "Summier den Tagesumsatz mit `SUM(...) OVER (ORDER BY ...)` auf",
                        },
                    ],
                    hints: [
                        {
                            en: "Join `orders` and `order_items`, group by `o.ordered_at`. The daily revenue is `SUM(i.quantity * i.unit_price)`; wrap that same expression in `SUM(...) OVER (ORDER BY o.ordered_at)`.",
                            de: "Verknüpf `orders` und `order_items` und gruppier nach `o.ordered_at`. Der Tagesumsatz ist `SUM(i.quantity * i.unit_price)`; pack genau diesen Ausdruck in `SUM(...) OVER (ORDER BY o.ordered_at)`.",
                        },
                        {
                            en: "`SELECT o.ordered_at, SUM(i.quantity * i.unit_price) AS revenue, SUM(SUM(i.quantity * i.unit_price)) OVER (ORDER BY o.ordered_at) AS running_total FROM orders o JOIN order_items i ON i.order_id = o.id GROUP BY o.ordered_at;`",
                            de: "`SELECT o.ordered_at, SUM(i.quantity * i.unit_price) AS revenue, SUM(SUM(i.quantity * i.unit_price)) OVER (ORDER BY o.ordered_at) AS running_total FROM orders o JOIN order_items i ON i.order_id = o.id GROUP BY o.ordered_at;`",
                        },
                    ],
                    focusTable: "order_items",
                    task: {
                        kind: "query",
                        solution:
                            "SELECT o.ordered_at, SUM(i.quantity * i.unit_price) AS revenue, SUM(SUM(i.quantity * i.unit_price)) OVER (ORDER BY o.ordered_at) AS running_total FROM orders o JOIN order_items i ON i.order_id = o.id GROUP BY o.ordered_at;",
                        columnNames: true,
                        requireKeywords: ["OVER"],
                    },
                },
                {
                    id: "moving-average",
                    title: { en: "The Mood, Smoothed", de: "Die geglättete Stimmung" },
                    goal: {
                        en: "For every review show `id`, `reviewed_at`, `rating` and `recent_avg`: the average rating of this review and the two written before it (order by `reviewed_at`, then `id`), rounded to 2 decimal places.",
                        de: "Zeig für jede Bewertung `id`, `reviewed_at`, `rating` und `recent_avg`: die durchschnittliche Note dieser und der beiden davor geschriebenen Bewertungen (sortiert nach `reviewed_at`, dann `id`), auf 2 Nachkommastellen gerundet.",
                    },
                    lesson: {
                        en: "A window's frame says which rows around the current one count. With `ORDER BY` alone it reaches from the first row to the current one. `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` makes it three rows wide, which gives a moving value: `SELECT id, price, MAX(price) OVER (ORDER BY id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS recent_top FROM products;` `FOLLOWING` looks ahead the same way, as in `ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING`. The first rows have fewer neighbours and use what there is.",
                        de: "Der Rahmen eines Fensters legt fest, welche Zeilen rund um die aktuelle zählen. Nur mit `ORDER BY` reicht er von der ersten Zeile bis zur aktuellen. `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` macht ihn drei Zeilen breit, so entsteht ein gleitender Wert: `SELECT id, price, MAX(price) OVER (ORDER BY id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS recent_top FROM products;` `FOLLOWING` schaut genauso nach vorn, etwa in `ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING`. Die ersten Zeilen haben weniger Nachbarn und nehmen, was da ist.",
                    },
                    story: {
                        en: "One bad review means nothing. Show me how the mood moves, three reviews at a time.",
                        de: "Eine schlechte Bewertung heißt noch nichts. Zeig mir, wie sich die Stimmung bewegt, immer drei Bewertungen zusammen.",
                    },
                    objectives: [
                        {
                            en: "Order the window by `reviewed_at` and `id`",
                            de: "Sortiere das Fenster nach `reviewed_at` und `id`",
                        },
                        {
                            en: "Average this row and the two before it with a `ROWS` frame",
                            de: "Mittle diese Zeile und die zwei davor mit einem `ROWS`-Rahmen",
                        },
                    ],
                    hints: [
                        {
                            en: "`AVG(rating) OVER (ORDER BY reviewed_at, id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)`, then round it.",
                            de: "`AVG(rating) OVER (ORDER BY reviewed_at, id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)`, dann runden.",
                        },
                        {
                            en: "`SELECT id, reviewed_at, rating, ROUND(AVG(rating) OVER (ORDER BY reviewed_at, id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS recent_avg FROM reviews;`",
                            de: "`SELECT id, reviewed_at, rating, ROUND(AVG(rating) OVER (ORDER BY reviewed_at, id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS recent_avg FROM reviews;`",
                        },
                    ],
                    focusTable: "reviews",
                    task: {
                        kind: "query",
                        solution:
                            "SELECT id, reviewed_at, rating, ROUND(AVG(rating) OVER (ORDER BY reviewed_at, id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS recent_avg FROM reviews;",
                        columnNames: true,
                        requireKeywords: ["OVER", "ROWS"],
                    },
                },
                {
                    id: "last-value",
                    title: { en: "First and Latest", de: "Die erste und die neueste" },
                    goal: {
                        en: "For every order show `customer_id`, `id`, `ordered_at`, the date of the same customer's first order as `first_order` and that of their latest one as `latest_order`. Use `LAST_VALUE` for the latest.",
                        de: "Zeig für jede Bestellung `customer_id`, `id`, `ordered_at`, das Datum der ersten Bestellung desselben Kunden als `first_order` und das seiner neuesten als `latest_order`. Nimm für die neueste `LAST_VALUE`.",
                    },
                    lesson: {
                        en: "`FIRST_VALUE(column)` reads the first row of the frame, `LAST_VALUE(column)` the last one. Here is the trap: with `ORDER BY` the frame ends at the current row, so `LAST_VALUE` just hands back the current row. Widen the frame to the whole partition with `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`: `SELECT name, category, LAST_VALUE(name) OVER (PARTITION BY category ORDER BY price ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS priciest FROM products;`",
                        de: "`FIRST_VALUE(spalte)` liest die erste Zeile des Rahmens, `LAST_VALUE(spalte)` die letzte. Hier lauert die Falle: Mit `ORDER BY` endet der Rahmen bei der aktuellen Zeile, deshalb gibt `LAST_VALUE` einfach die aktuelle Zeile zurück. Zieh den Rahmen mit `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` über die ganze Partition: `SELECT name, category, LAST_VALUE(name) OVER (PARTITION BY category ORDER BY price ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS priciest FROM products;`",
                    },
                    story: {
                        en: "Next to every order I want to see when that customer started with us and when they were last here.",
                        de: "Neben jeder Bestellung will ich sehen, seit wann der Kunde bei uns ist und wann er zuletzt da war.",
                    },
                    objectives: [
                        {
                            en: "`FIRST_VALUE` and `LAST_VALUE` per customer, ordered by date",
                            de: "`FIRST_VALUE` und `LAST_VALUE` pro Kunde, nach Datum sortiert",
                        },
                        {
                            en: "Let the frame reach to the end for `LAST_VALUE`",
                            de: "Lass den Rahmen für `LAST_VALUE` bis zum Ende reichen",
                        },
                    ],
                    hints: [
                        {
                            en: "Both windows are `PARTITION BY customer_id ORDER BY ordered_at`. Only `LAST_VALUE` needs `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` as well.",
                            de: "Beide Fenster sind `PARTITION BY customer_id ORDER BY ordered_at`. Nur `LAST_VALUE` braucht zusätzlich `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`.",
                        },
                        {
                            en: "`SELECT customer_id, id, ordered_at, FIRST_VALUE(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at) AS first_order, LAST_VALUE(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS latest_order FROM orders;`",
                            de: "`SELECT customer_id, id, ordered_at, FIRST_VALUE(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at) AS first_order, LAST_VALUE(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS latest_order FROM orders;`",
                        },
                    ],
                    focusTable: "orders",
                    task: {
                        kind: "query",
                        solution:
                            "SELECT customer_id, id, ordered_at, FIRST_VALUE(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at) AS first_order, LAST_VALUE(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS latest_order FROM orders;",
                        columnNames: true,
                        requireKeywords: ["LAST_VALUE"],
                    },
                },
                {
                    id: "lag",
                    title: { en: "How Long Since Last Time?", de: "Wie lange ist es her?" },
                    goal: {
                        en: "For every order show `customer_id`, `id`, `ordered_at` and `days_since`: the number of days since the same customer's previous order (NULL for their first one).",
                        de: "Zeig für jede Bestellung `customer_id`, `id`, `ordered_at` und `days_since`: die Anzahl der Tage seit der vorigen Bestellung derselben Person (NULL bei ihrer ersten).",
                    },
                    lesson: {
                        en: "`LAG(column)` reads a value from the previous row of the window, `LEAD(column)` from the next one: `SELECT name, price, LAG(price) OVER (ORDER BY price) AS cheaper_neighbour FROM products;` The first row has no previous row and gets NULL. `julianday(a) - julianday(b)` gives the days between two dates.",
                        de: "`LAG(spalte)` liest einen Wert aus der vorigen Zeile des Fensters, `LEAD(spalte)` aus der nächsten: `SELECT name, price, LAG(price) OVER (ORDER BY price) AS cheaper_neighbour FROM products;` Die erste Zeile hat keine vorige und bekommt NULL. `julianday(a) - julianday(b)` ergibt die Tage zwischen zwei Daten.",
                    },
                    story: {
                        en: "Who hasn't been back for a while? First let's see how much time usually passes between two orders.",
                        de: "Wer war lange nicht mehr da? Lass uns zuerst sehen, wie viel Zeit normalerweise zwischen zwei Bestellungen vergeht.",
                    },
                    objectives: [
                        {
                            en: "Read the previous order date with `LAG`",
                            de: "Lies das vorige Bestelldatum mit `LAG`",
                        },
                        {
                            en: "Count the days between the two dates, per customer",
                            de: "Zähl die Tage zwischen den beiden Daten, pro Person",
                        },
                    ],
                    hints: [
                        {
                            en: "`LAG(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at)` is the previous order's date. Subtract it with `julianday()` on both sides.",
                            de: "`LAG(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at)` ist das Datum der vorigen Bestellung. Zieh es ab, mit `julianday()` auf beiden Seiten.",
                        },
                        {
                            en: "`SELECT customer_id, id, ordered_at, julianday(ordered_at) - julianday(LAG(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at)) AS days_since FROM orders;`",
                            de: "`SELECT customer_id, id, ordered_at, julianday(ordered_at) - julianday(LAG(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at)) AS days_since FROM orders;`",
                        },
                    ],
                    focusTable: "orders",
                    task: {
                        kind: "query",
                        solution:
                            "SELECT customer_id, id, ordered_at, julianday(ordered_at) - julianday(LAG(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at)) AS days_since FROM orders;",
                        columnNames: true,
                        requireKeywords: ["OVER"],
                    },
                },
                {
                    id: "top-per-group",
                    title: { en: "The Priciest of Each Kind", de: "Das Teuerste jeder Sorte" },
                    goal: {
                        en: "For each category show the `category`, `name` and `price` of its most expensive product: one row per category.",
                        de: "Zeig für jede Kategorie `category`, `name` und `price` ihres teuersten Produkts: eine Zeile pro Kategorie.",
                    },
                    lesson: {
                        en: "A window function cannot go in the `WHERE` of its own query, because `WHERE` runs first. Number the rows in a subquery, then filter outside: `SELECT name, hired_on FROM (SELECT name, hired_on, ROW_NUMBER() OVER (ORDER BY hired_on DESC) AS rn FROM staff) WHERE rn <= 2;`",
                        de: "Eine Fensterfunktion darf nicht ins `WHERE` ihrer eigenen Abfrage, weil `WHERE` zuerst läuft. Nummerier die Zeilen in einer Unterabfrage und filtere außen: `SELECT name, hired_on FROM (SELECT name, hired_on, ROW_NUMBER() OVER (ORDER BY hired_on DESC) AS rn FROM staff) WHERE rn <= 2;`",
                    },
                    story: {
                        en: "For the shop window I want the top piece of every department. Just one each.",
                        de: "Fürs Schaufenster will ich das Spitzenstück jeder Abteilung. Jeweils nur eins.",
                    },
                    objectives: [
                        {
                            en: "Number the products per category, most expensive first",
                            de: "Nummerier die Produkte pro Kategorie, das teuerste zuerst",
                        },
                        {
                            en: "Keep only number 1 of each category",
                            de: "Behalte nur die Nummer 1 jeder Kategorie",
                        },
                    ],
                    hints: [
                        {
                            en: "Inside: `ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) AS rn`. Outside: `WHERE rn = 1`.",
                            de: "Innen: `ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) AS rn`. Außen: `WHERE rn = 1`.",
                        },
                        {
                            en: "`SELECT category, name, price FROM (SELECT category, name, price, ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) AS rn FROM products) WHERE rn = 1;`",
                            de: "`SELECT category, name, price FROM (SELECT category, name, price, ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) AS rn FROM products) WHERE rn = 1;`",
                        },
                    ],
                    focusTable: "products",
                    task: {
                        kind: "query",
                        solution:
                            "SELECT category, name, price FROM (SELECT category, name, price, ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) AS rn FROM products) WHERE rn = 1;",
                        requireKeywords: ["OVER"],
                    },
                },
            ],
        },
        {
            id: "cte",
            title: { en: "WITH and Recursion", de: "WITH und Rekursion" },
            summary: {
                en: "Name a query and build on it with WITH, then let WITH RECURSIVE walk calendars and org charts.",
                de: "Gib einer Abfrage mit WITH einen Namen und bau darauf auf, dann lass WITH RECURSIVE durch Kalender und Organigramme laufen.",
            },
            levels: [
                {
                    id: "cte",
                    title: { en: "Big Baskets", de: "Volle Warenkörbe" },
                    goal: {
                        en: "Use `WITH` to define `order_totals` (each `order_id` with its `total`, the sum of `quantity * unit_price`), then show `order_id` and `total` of the orders whose total is above 100.",
                        de: "Definier mit `WITH` die Abfrage `order_totals` (jede `order_id` mit ihrem `total`, der Summe von `quantity * unit_price`) und zeig dann `order_id` und `total` der Bestellungen, deren Summe über 100 liegt.",
                    },
                    lesson: {
                        en: "`WITH name AS (query)` gives a query a name for the statement that follows. You then read it like a table. It does what a subquery does, but reads top to bottom: `WITH cheap AS (SELECT name, price FROM products WHERE price < 15) SELECT name FROM cheap;`",
                        de: "`WITH name AS (abfrage)` gibt einer Abfrage einen Namen für die Anweisung, die folgt. Danach liest du sie wie eine Tabelle. Sie kann dasselbe wie eine Unterabfrage, liest sich aber von oben nach unten: `WITH cheap AS (SELECT name, price FROM products WHERE price < 15) SELECT name FROM cheap;`",
                    },
                    story: {
                        en: "Orders over 100 get free shipping. Which ones were they?",
                        de: "Bestellungen über 100 sind versandkostenfrei. Welche waren das?",
                    },
                    objectives: [
                        {
                            en: "Define `order_totals` with `WITH`",
                            de: "Definier `order_totals` mit `WITH`",
                        },
                        {
                            en: "Show `order_id` and `total` of the orders above 100",
                            de: "Zeig `order_id` und `total` der Bestellungen über 100",
                        },
                    ],
                    hints: [
                        {
                            en: "Inside the `WITH`: `SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id`. Below it, an ordinary `SELECT ... FROM order_totals WHERE ...`.",
                            de: "Im `WITH`: `SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id`. Darunter ein ganz normales `SELECT ... FROM order_totals WHERE ...`.",
                        },
                        {
                            en: "`WITH order_totals AS (SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id) SELECT order_id, total FROM order_totals WHERE total > 100;`",
                            de: "`WITH order_totals AS (SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id) SELECT order_id, total FROM order_totals WHERE total > 100;`",
                        },
                    ],
                    focusTable: "order_items",
                    starter: "WITH order_totals AS (\n    SELECT ...\n)\nSELECT ... FROM order_totals;",
                    task: {
                        kind: "query",
                        solution:
                            "WITH order_totals AS (SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id) SELECT order_id, total FROM order_totals WHERE total > 100;",
                        requireKeywords: ["WITH"],
                    },
                },
                {
                    id: "cte-chain",
                    title: { en: "Above the Average Spender", de: "Über dem Durchschnittskunden" },
                    goal: {
                        en: "Count only `shipped` orders. With two named queries, find the customers who spent more than the average customer: show `customer_id` and their `total`.",
                        de: "Zähl nur Bestellungen mit Status `shipped`. Finde mit zwei benannten Abfragen die Personen, die mehr ausgegeben haben als der Durchschnitt: Zeig `customer_id` und ihr `total`.",
                    },
                    lesson: {
                        en: "One `WITH` can define several queries, separated by commas, and each may use the ones before it. That way a long question becomes a few short steps: `WITH per_category AS (SELECT category, COUNT(*) AS n FROM products GROUP BY category), biggest AS (SELECT MAX(n) AS n FROM per_category) SELECT category FROM per_category JOIN biggest USING (n);` Here `USING (n)` is short for `ON per_category.n = biggest.n`.",
                        de: "Ein `WITH` kann mehrere Abfragen definieren, durch Kommas getrennt, und jede darf die vor ihr benutzen. So wird aus einer langen Frage eine Handvoll kurzer Schritte: `WITH per_category AS (SELECT category, COUNT(*) AS n FROM products GROUP BY category), biggest AS (SELECT MAX(n) AS n FROM per_category) SELECT category FROM per_category JOIN biggest USING (n);` Dabei ist `USING (n)` kurz für `ON per_category.n = biggest.n`.",
                    },
                    story: {
                        en: "Our best customers get an invitation to the spring preview. Best means: above average.",
                        de: "Unsere besten Kunden bekommen eine Einladung zur Frühjahrsvorschau. Beste heißt: über dem Durchschnitt.",
                    },
                    objectives: [
                        {
                            en: "Step 1: the total per customer from shipped orders",
                            de: "Schritt 1: die Summe pro Person aus verschickten Bestellungen",
                        },
                        {
                            en: "Step 2: the average of those totals, then the customers above it",
                            de: "Schritt 2: der Durchschnitt dieser Summen, dann die Personen darüber",
                        },
                    ],
                    hints: [
                        {
                            en: "`spent` joins `orders` and `order_items`, keeps `status = 'shipped'` and groups by `customer_id`. `average` is `SELECT AVG(total) AS avg_total FROM spent`.",
                            de: "`spent` verknüpft `orders` und `order_items`, behält `status = 'shipped'` und gruppiert nach `customer_id`. `average` ist `SELECT AVG(total) AS avg_total FROM spent`.",
                        },
                        {
                            en: "`WITH spent AS (SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.status = 'shipped' GROUP BY o.customer_id), average AS (SELECT AVG(total) AS avg_total FROM spent) SELECT customer_id, total FROM spent WHERE total > (SELECT avg_total FROM average);`",
                            de: "`WITH spent AS (SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.status = 'shipped' GROUP BY o.customer_id), average AS (SELECT AVG(total) AS avg_total FROM spent) SELECT customer_id, total FROM spent WHERE total > (SELECT avg_total FROM average);`",
                        },
                    ],
                    focusTable: "orders",
                    task: {
                        kind: "query",
                        solution:
                            "WITH spent AS (SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.status = 'shipped' GROUP BY o.customer_id), average AS (SELECT AVG(total) AS avg_total FROM spent) SELECT customer_id, total FROM spent WHERE total > (SELECT avg_total FROM average);",
                        requireKeywords: ["WITH"],
                    },
                },
                {
                    id: "recursive-days",
                    title: { en: "Every Day Counts", de: "Jeder Tag zählt" },
                    goal: {
                        en: "List every day from 2026-02-01 to 2026-02-07 as `day`, in date order, with the number of orders placed that day as `orders`. Days without orders show 0.",
                        de: "Liste jeden Tag vom 2026-02-01 bis zum 2026-02-07 als `day` auf, nach Datum sortiert, mit der Anzahl der an diesem Tag aufgegebenen Bestellungen als `orders`. Tage ohne Bestellung zeigen 0.",
                    },
                    lesson: {
                        en: "`WITH RECURSIVE` lets a named query read itself: a start row, `UNION ALL`, and a step that makes the next row from the last one, until its `WHERE` stops it. It makes rows that no table holds, like a list of numbers or days. `n(x)` names the query `n` and its column `x`: `WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 5) SELECT x FROM n;`",
                        de: "Mit `WITH RECURSIVE` darf eine benannte Abfrage sich selbst lesen: eine Startzeile, `UNION ALL` und ein Schritt, der aus der letzten Zeile die nächste macht, bis sein `WHERE` ihn stoppt. So entstehen Zeilen, die in keiner Tabelle stehen, etwa eine Liste von Zahlen oder Tagen. `n(x)` nennt die Abfrage `n` und ihre Spalte `x`: `WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 5) SELECT x FROM n;`",
                    },
                    story: {
                        en: "The first week of February felt quiet. Show me every day, the empty ones too, so I can see the gaps.",
                        de: "Die erste Februarwoche kam mir ruhig vor. Zeig mir jeden Tag, auch die leeren, damit ich die Lücken sehe.",
                    },
                    objectives: [
                        {
                            en: "Make the seven days with `WITH RECURSIVE`",
                            de: "Erzeug die sieben Tage mit `WITH RECURSIVE`",
                        },
                        {
                            en: "Count each day's orders, 0 included, in date order",
                            de: "Zähl die Bestellungen jedes Tages, 0 eingeschlossen, nach Datum sortiert",
                        },
                    ],
                    hints: [
                        {
                            en: "Start with `SELECT '2026-02-01'`, step with `SELECT date(day, '+1 day') FROM days WHERE day < '2026-02-07'`. Count with a subquery or a `LEFT JOIN` on `orders`.",
                            de: "Fang mit `SELECT '2026-02-01'` an und geh weiter mit `SELECT date(day, '+1 day') FROM days WHERE day < '2026-02-07'`. Zähl mit einer Unterabfrage oder einem `LEFT JOIN` auf `orders`.",
                        },
                        {
                            en: "`WITH RECURSIVE days(day) AS (SELECT '2026-02-01' UNION ALL SELECT date(day, '+1 day') FROM days WHERE day < '2026-02-07') SELECT day, (SELECT COUNT(*) FROM orders WHERE ordered_at = day) AS orders FROM days ORDER BY day;`",
                            de: "`WITH RECURSIVE days(day) AS (SELECT '2026-02-01' UNION ALL SELECT date(day, '+1 day') FROM days WHERE day < '2026-02-07') SELECT day, (SELECT COUNT(*) FROM orders WHERE ordered_at = day) AS orders FROM days ORDER BY day;`",
                        },
                    ],
                    focusTable: "orders",
                    task: {
                        kind: "query",
                        solution:
                            "WITH RECURSIVE days(day) AS (SELECT '2026-02-01' UNION ALL SELECT date(day, '+1 day') FROM days WHERE day < '2026-02-07') SELECT day, (SELECT COUNT(*) FROM orders WHERE ordered_at = day) AS orders FROM days ORDER BY day;",
                        ordered: true,
                        requireKeywords: ["RECURSIVE", "ORDER BY"],
                    },
                },
                {
                    id: "recursive-tree",
                    title: { en: "The Org Chart", de: "Das Organigramm" },
                    goal: {
                        en: "Starting at the owner (the staff member without a manager), walk down the staff tree: show every staff member's `name` and their `depth`, 0 for the owner, 1 for the people reporting to the owner, and so on.",
                        de: "Fang bei der Inhaberin oder dem Inhaber an (die Person ohne Führungskraft) und lauf den Baum des Teams hinab: Zeig von allen den `name` und ihre Ebene als `depth`, 0 für die Inhaberin oder den Inhaber, 1 für alle, die direkt an sie berichten, und so weiter.",
                    },
                    lesson: {
                        en: "A recursive query can follow a tree: the start row is one person, and each step joins the table to the rows found so far. This one walks up from one trainee to the top: `WITH RECURSIVE up(id, name, manager_id) AS (SELECT id, name, manager_id FROM staff WHERE id = 7 UNION ALL SELECT s.id, s.name, s.manager_id FROM staff s JOIN up ON s.id = up.manager_id) SELECT name FROM up;`",
                        de: "Eine rekursive Abfrage kann einem Baum folgen: Die Startzeile ist eine Person, und jeder Schritt verknüpft die Tabelle mit den bisher gefundenen Zeilen. Diese hier läuft von einer Auszubildenden nach oben bis zur Spitze: `WITH RECURSIVE up(id, name, manager_id) AS (SELECT id, name, manager_id FROM staff WHERE id = 7 UNION ALL SELECT s.id, s.name, s.manager_id FROM staff s JOIN up ON s.id = up.manager_id) SELECT name FROM up;`",
                    },
                    story: {
                        en: "The self-join showed one step at a time. Now I want the whole tree, however deep it goes.",
                        de: "Der Self-Join hat immer nur eine Stufe gezeigt. Jetzt will ich den ganzen Baum, egal wie tief er geht.",
                    },
                    objectives: [
                        {
                            en: "Start at the staff member whose `manager_id` IS NULL",
                            de: "Fang bei der Person an, deren `manager_id` NULL ist",
                        },
                        {
                            en: "Go down one level per step and count the `depth`",
                            de: "Geh pro Schritt eine Ebene tiefer und zähl die `depth` mit",
                        },
                    ],
                    hints: [
                        {
                            en: "Start row: `SELECT id, name, 0 FROM staff WHERE manager_id IS NULL`. Step: join `staff s` on `s.manager_id = chart.id` and add 1 to the depth.",
                            de: "Startzeile: `SELECT id, name, 0 FROM staff WHERE manager_id IS NULL`. Schritt: verknüpf `staff s` über `s.manager_id = chart.id` und zähl 1 zur Tiefe dazu.",
                        },
                        {
                            en: "`WITH RECURSIVE chart(id, name, depth) AS (SELECT id, name, 0 FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, s.name, chart.depth + 1 FROM staff s JOIN chart ON s.manager_id = chart.id) SELECT name, depth FROM chart;`",
                            de: "`WITH RECURSIVE chart(id, name, depth) AS (SELECT id, name, 0 FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, s.name, chart.depth + 1 FROM staff s JOIN chart ON s.manager_id = chart.id) SELECT name, depth FROM chart;`",
                        },
                    ],
                    focusTable: "staff",
                    task: {
                        kind: "query",
                        solution:
                            "WITH RECURSIVE chart(id, name, depth) AS (SELECT id, name, 0 FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, s.name, chart.depth + 1 FROM staff s JOIN chart ON s.manager_id = chart.id) SELECT name, depth FROM chart;",
                        requireKeywords: ["RECURSIVE"],
                    },
                },
                {
                    id: "recursive-path",
                    title: { en: "Chain of Command", de: "Der Dienstweg" },
                    goal: {
                        en: "Show the chain of command for every staff member as one text, `path`: the names from the owner down to them, joined with ` > ` (for example `Mo Kessler > Rita Lange`). The owner's path is just their name.",
                        de: "Zeig den Dienstweg aller im Team als einen Text, `path`: die Namen von der Spitze bis zu ihnen, verbunden mit ` > ` (zum Beispiel `Mo Kessler > Rita Lange`). Der Weg der Inhaberin oder des Inhabers ist nur der eigene Name.",
                    },
                    lesson: {
                        en: "Each step of a recursion can carry text along and add to it with `||`, so the path grows with every level. The `WITH` can list the column names after its own name: `WITH RECURSIVE n(x, word) AS (SELECT 1, 'a' UNION ALL SELECT x + 1, word || 'a' FROM n WHERE x < 3) SELECT word FROM n;`",
                        de: "Jeder Schritt einer Rekursion kann Text mitnehmen und mit `||` verlängern, so wächst der Weg mit jeder Ebene. Das `WITH` kann die Spaltennamen hinter seinem eigenen Namen aufzählen: `WITH RECURSIVE n(x, word) AS (SELECT 1, 'a' UNION ALL SELECT x + 1, word || 'a' FROM n WHERE x < 3) SELECT word FROM n;`",
                    },
                    story: {
                        en: "New people never know whom to ask. A line per person with their whole chain up to the top would help.",
                        de: "Neue wissen nie, wen sie fragen sollen. Eine Zeile pro Person mit dem ganzen Weg bis nach oben würde helfen.",
                    },
                    objectives: [
                        {
                            en: "Carry the path through `WITH RECURSIVE`",
                            de: "Trag den Weg durch `WITH RECURSIVE` mit",
                        },
                        {
                            en: "Add ` > ` and the next name at every step",
                            de: "Häng bei jedem Schritt ` > ` und den nächsten Namen an",
                        },
                    ],
                    hints: [
                        {
                            en: "Start with the owner's `id` and `name` as the path. Step: `chain.path || ' > ' || s.name`.",
                            de: "Fang mit `id` und `name` der Spitze als Weg an. Schritt: `chain.path || ' > ' || s.name`.",
                        },
                        {
                            en: "`WITH RECURSIVE chain(id, path) AS (SELECT id, name FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, chain.path || ' > ' || s.name FROM staff s JOIN chain ON s.manager_id = chain.id) SELECT path FROM chain;`",
                            de: "`WITH RECURSIVE chain(id, path) AS (SELECT id, name FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, chain.path || ' > ' || s.name FROM staff s JOIN chain ON s.manager_id = chain.id) SELECT path FROM chain;`",
                        },
                    ],
                    focusTable: "staff",
                    task: {
                        kind: "query",
                        solution:
                            "WITH RECURSIVE chain(id, path) AS (SELECT id, name FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, chain.path || ' > ' || s.name FROM staff s JOIN chain ON s.manager_id = chain.id) SELECT path FROM chain;",
                        requireKeywords: ["RECURSIVE"],
                    },
                },
            ],
        },
        {
            id: "performance",
            title: { en: "Indexes and Query Plans", de: "Indizes und Abfragepläne" },
            summary: {
                en: "See how SQLite finds rows with EXPLAIN QUERY PLAN, and help it with indexes: single, composite, unique, and dropping them.",
                de: "Sieh mit EXPLAIN QUERY PLAN, wie SQLite Zeilen findet, und hilf ihm mit Indizes: einfach, zusammengesetzt, eindeutig und wie man sie wieder löscht.",
            },
            levels: [
                {
                    id: "explain-plan",
                    title: { en: "How Does SQLite Search?", de: "Wie sucht SQLite?" },
                    goal: {
                        en: "Ask SQLite how it would run `SELECT * FROM orders WHERE customer_id = 3;` by putting `EXPLAIN QUERY PLAN` in front of exactly that query.",
                        de: "Frag SQLite, wie es `SELECT * FROM orders WHERE customer_id = 3;` ausführen würde: Setz `EXPLAIN QUERY PLAN` vor genau diese Abfrage.",
                    },
                    lesson: {
                        en: "`EXPLAIN QUERY PLAN` in front of a query does not run it: it shows the plan. Read the `detail` column. `SCAN orders` means SQLite reads every row of the table; `SEARCH orders USING INDEX ...` means it jumps straight to the matching rows. On ten rows you won't notice; on ten million you will.",
                        de: "`EXPLAIN QUERY PLAN` vor einer Abfrage führt sie nicht aus, sondern zeigt den Plan. Lies die Spalte `detail`. `SCAN orders` heißt, SQLite liest jede Zeile der Tabelle; `SEARCH orders USING INDEX ...` heißt, es springt direkt zu den passenden Zeilen. Bei zehn Zeilen merkst du das nicht, bei zehn Millionen schon.",
                    },
                    story: {
                        en: "The shop is growing. Before we buy a bigger server, let's see how the database looks things up.",
                        de: "Der Laden wächst. Bevor wir einen größeren Server kaufen, schauen wir uns an, wie die Datenbank nachschlägt.",
                    },
                    objectives: [
                        { en: "Use `EXPLAIN QUERY PLAN`", de: "Benutze `EXPLAIN QUERY PLAN`" },
                        {
                            en: "Explain the query from the task and read its `detail`",
                            de: "Lass dir die Abfrage aus der Aufgabe erklären und lies ihr `detail`",
                        },
                    ],
                    hints: [
                        {
                            en: "Write the three words, then the query, unchanged.",
                            de: "Schreib die drei Wörter und dahinter die Abfrage, unverändert.",
                        },
                        {
                            en: "`EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 3;`",
                            de: "`EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 3;`",
                        },
                    ],
                    focusTable: "orders",
                    starter: "EXPLAIN QUERY PLAN SELECT ...;",
                    task: {
                        kind: "query",
                        solution: "EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 3;",
                        requireKeywords: ["EXPLAIN QUERY PLAN"],
                    },
                },
                {
                    id: "create-index",
                    title: { en: "A Shortcut to the Orders", de: "Eine Abkürzung zu den Bestellungen" },
                    goal: {
                        en: "Create an index on the `customer_id` column of `orders`, so looking up one customer's orders no longer scans the whole table. Any name will do.",
                        de: "Leg einen Index auf die Spalte `customer_id` von `orders` an, damit die Suche nach den Bestellungen einer Person nicht mehr die ganze Tabelle durchgeht. Der Name ist egal.",
                    },
                    lesson: {
                        en: "An index is a sorted copy of one or more columns, with a pointer to each row, like the index at the back of a book. `CREATE INDEX idx_reviews_product ON reviews (product_id);` makes lookups by `product_id` fast. Indexes cost space and slow down writes a little, so they go on the columns you search by.",
                        de: "Ein Index ist eine sortierte Kopie einer oder mehrerer Spalten mit einem Verweis auf jede Zeile, wie das Stichwortverzeichnis hinten in einem Buch. `CREATE INDEX idx_reviews_product ON reviews (product_id);` macht Suchen nach `product_id` schnell. Indizes kosten Platz und bremsen das Schreiben etwas, deshalb kommen sie auf die Spalten, nach denen du suchst.",
                    },
                    story: {
                        en: "Customer service looks up one customer's orders a hundred times a day. Give them a shortcut.",
                        de: "Der Kundenservice schlägt hundertmal am Tag die Bestellungen einer Person nach. Gib ihm eine Abkürzung.",
                    },
                    objectives: [
                        { en: "Use `CREATE INDEX`", de: "Benutze `CREATE INDEX`" },
                        {
                            en: "Index `orders (customer_id)`, and check with `EXPLAIN QUERY PLAN` that it is used",
                            de: "Indiziere `orders (customer_id)` und prüf mit `EXPLAIN QUERY PLAN`, dass er benutzt wird",
                        },
                    ],
                    hints: [
                        {
                            en: "`CREATE INDEX name ON table (column);` After that, the plan from the last level says `SEARCH` instead of `SCAN`.",
                            de: "`CREATE INDEX name ON tabelle (spalte);` Danach steht im Plan aus dem letzten Level `SEARCH` statt `SCAN`.",
                        },
                        {
                            en: "`CREATE INDEX idx_orders_customer ON orders (customer_id);`",
                            de: "`CREATE INDEX idx_orders_customer ON orders (customer_id);`",
                        },
                    ],
                    focusTable: "orders",
                    task: {
                        kind: "state",
                        solution: "CREATE INDEX idx_orders_customer ON orders (customer_id);",
                        // The index's columns, whatever its name: SQLite's catalog, not the CREATE text.
                        checkQuery:
                            "SELECT il.\"unique\", ii.seqno, ii.name FROM pragma_index_list('orders') il JOIN pragma_index_info(il.name) ii WHERE il.origin = 'c' ORDER BY il.name, ii.seqno;",
                        ordered: true,
                        requireKeywords: ["CREATE INDEX"],
                    },
                },
                {
                    id: "composite-index",
                    title: { en: "Two Columns, One Index", de: "Zwei Spalten, ein Index" },
                    goal: {
                        en: "The packing team always asks for `WHERE status = 'pending' ORDER BY ordered_at`. Create one index on `orders` that covers both: `status` first, then `ordered_at`.",
                        de: "Das Packteam fragt immer nach `WHERE status = 'pending' ORDER BY ordered_at`. Leg einen Index auf `orders` an, der beides abdeckt: zuerst `status`, dann `ordered_at`.",
                    },
                    lesson: {
                        en: "An index can hold several columns. It is sorted by the first, then by the second within it, like a phone book by last name, then first name. So the order matters: an index on `(a, b)` helps `WHERE a = ...` and `WHERE a = ... ORDER BY b`, but not `WHERE b = ...` alone. Example: `CREATE INDEX idx_reviews_product_date ON reviews (product_id, reviewed_at);`",
                        de: "Ein Index kann mehrere Spalten enthalten. Er ist nach der ersten sortiert und innerhalb davon nach der zweiten, wie ein Telefonbuch nach Nachname und dann Vorname. Darum zählt die Reihenfolge: Ein Index auf `(a, b)` hilft bei `WHERE a = ...` und `WHERE a = ... ORDER BY b`, aber nicht bei `WHERE b = ...` allein. Beispiel: `CREATE INDEX idx_reviews_product_date ON reviews (product_id, reviewed_at);`",
                    },
                    story: {
                        en: "Every morning: all pending orders, oldest first. That query should be instant.",
                        de: "Jeden Morgen: alle offenen Bestellungen, die ältesten zuerst. Diese Abfrage soll sofort da sein.",
                    },
                    objectives: [
                        {
                            en: "Create one index with two columns",
                            de: "Leg einen Index mit zwei Spalten an",
                        },
                        {
                            en: "Put `status` first and `ordered_at` second",
                            de: "Setz `status` an die erste und `ordered_at` an die zweite Stelle",
                        },
                    ],
                    hints: [
                        {
                            en: "List both columns in the parentheses, separated by a comma, in the order the query uses them.",
                            de: "Zähl beide Spalten in den Klammern auf, getrennt durch ein Komma, in der Reihenfolge, in der die Abfrage sie benutzt.",
                        },
                        {
                            en: "`CREATE INDEX idx_orders_status_date ON orders (status, ordered_at);`",
                            de: "`CREATE INDEX idx_orders_status_date ON orders (status, ordered_at);`",
                        },
                    ],
                    focusTable: "orders",
                    task: {
                        kind: "state",
                        solution: "CREATE INDEX idx_orders_status_date ON orders (status, ordered_at);",
                        checkQuery:
                            "SELECT il.\"unique\", ii.seqno, ii.name FROM pragma_index_list('orders') il JOIN pragma_index_info(il.name) ii WHERE il.origin = 'c' ORDER BY il.name, ii.seqno;",
                        ordered: true,
                        requireKeywords: ["CREATE INDEX"],
                    },
                },
                {
                    id: "unique-index",
                    title: { en: "One Account per E-mail", de: "Ein Konto pro E-Mail" },
                    goal: {
                        en: "Make sure no two customers can ever share an e-mail address: create a unique index on `customers (email)`.",
                        de: "Sorg dafür, dass sich nie zwei Personen eine E-Mail-Adresse teilen können: Leg einen eindeutigen Index auf `customers (email)` an.",
                    },
                    lesson: {
                        en: "`CREATE UNIQUE INDEX` is an index and a rule at once: an `INSERT` or `UPDATE` that would repeat a value fails. NULL does not count as a value, so several rows may still have no e-mail. If the column already holds duplicates, creating the index fails. Example: `CREATE UNIQUE INDEX idx_suppliers_name ON suppliers (name);`",
                        de: "`CREATE UNIQUE INDEX` ist Index und Regel zugleich: Ein `INSERT` oder `UPDATE`, das einen Wert wiederholen würde, schlägt fehl. NULL zählt nicht als Wert, mehrere Zeilen dürfen also weiter keine E-Mail haben. Stehen in der Spalte schon Doppelte, schlägt das Anlegen fehl. Beispiel: `CREATE UNIQUE INDEX idx_suppliers_name ON suppliers (name);`",
                    },
                    story: {
                        en: "Someone signed up twice with the same address and now gets every newsletter twice. Never again.",
                        de: "Jemand hat sich zweimal mit derselben Adresse angemeldet und bekommt jetzt jeden Newsletter doppelt. Nie wieder.",
                    },
                    objectives: [
                        { en: "Use `CREATE UNIQUE INDEX`", de: "Benutze `CREATE UNIQUE INDEX`" },
                        { en: "Put it on `customers (email)`", de: "Leg ihn auf `customers (email)`" },
                    ],
                    hints: [
                        {
                            en: "It is `CREATE INDEX` with the word `UNIQUE` in between.",
                            de: "Es ist `CREATE INDEX` mit dem Wort `UNIQUE` dazwischen.",
                        },
                        {
                            en: "`CREATE UNIQUE INDEX idx_customers_email ON customers (email);`",
                            de: "`CREATE UNIQUE INDEX idx_customers_email ON customers (email);`",
                        },
                    ],
                    focusTable: "customers",
                    task: {
                        kind: "state",
                        solution: "CREATE UNIQUE INDEX idx_customers_email ON customers (email);",
                        checkQuery:
                            "SELECT il.\"unique\", ii.seqno, ii.name FROM pragma_index_list('customers') il JOIN pragma_index_info(il.name) ii WHERE il.origin = 'c' ORDER BY il.name, ii.seqno;",
                        ordered: true,
                        requireKeywords: ["UNIQUE"],
                    },
                },
                {
                    id: "drop-index",
                    title: { en: "Dead Weight", de: "Ballast" },
                    goal: {
                        en: "`orders` has two indexes, and one of them sits on `id`. That column is the primary key, which SQLite finds quickly anyway, so the index only costs space. Look up the names in `sqlite_schema` and drop the useless one. Keep the other.",
                        de: "`orders` hat zwei Indizes, und einer davon liegt auf `id`. Diese Spalte ist der Primärschlüssel, den SQLite ohnehin schnell findet, der Index kostet also nur Platz. Schlag die Namen in `sqlite_schema` nach und lösch den nutzlosen. Behalte den anderen.",
                    },
                    lesson: {
                        en: "`DROP INDEX name;` removes an index. The table and its rows stay: an index is only a copy, so queries give the same results, some of them slower. SQLite lists every table, index and view in `sqlite_schema`. This shows the indexes and the statement that made each: `SELECT name, sql FROM sqlite_schema WHERE type = 'index';` An index that `PRIMARY KEY` or `UNIQUE` made by itself cannot be dropped.",
                        de: "`DROP INDEX name;` entfernt einen Index. Die Tabelle und ihre Zeilen bleiben: Ein Index ist nur eine Kopie, Abfragen liefern also dasselbe, manche langsamer. SQLite führt jede Tabelle, jeden Index und jede View in `sqlite_schema`. So siehst du die Indizes und die Anweisung, die jeden angelegt hat: `SELECT name, sql FROM sqlite_schema WHERE type = 'index';` Einen Index, den `PRIMARY KEY` oder `UNIQUE` selbst angelegt hat, kannst du nicht löschen.",
                    },
                    story: {
                        en: "Someone went index-happy. One of them does nothing but slow down every new order.",
                        de: "Da war jemand im Index-Rausch. Einer davon bremst nur jede neue Bestellung.",
                    },
                    objectives: [
                        {
                            en: "Find the index names in `sqlite_schema`",
                            de: "Such die Namen der Indizes in `sqlite_schema`",
                        },
                        { en: "`DROP INDEX` only the one on `id`", de: "Lösch mit `DROP INDEX` nur den auf `id`" },
                    ],
                    hints: [
                        {
                            en: "The `sql` column shows which column each index was built on. The one with `(id)` goes.",
                            de: "Die Spalte `sql` zeigt, auf welcher Spalte jeder Index liegt. Der mit `(id)` muss weg.",
                        },
                        { en: "`DROP INDEX idx_orders_id;`", de: "`DROP INDEX idx_orders_id;`" },
                    ],
                    focusTable: "orders",
                    setup: "CREATE INDEX idx_orders_customer ON orders (customer_id); CREATE INDEX idx_orders_id ON orders (id);",
                    task: {
                        kind: "state",
                        solution: "DROP INDEX idx_orders_id;",
                        checkQuery:
                            "SELECT name FROM sqlite_schema WHERE type = 'index' AND tbl_name = 'orders' ORDER BY name;",
                        ordered: true,
                        requireKeywords: ["DROP INDEX"],
                    },
                },
            ],
        },
        {
            id: "transactions",
            title: { en: "Transactions and Safe Changes", de: "Transaktionen und sichere Änderungen" },
            summary: {
                en: "Change data all at once or not at all: BEGIN, COMMIT, ROLLBACK and SAVEPOINT, upserts with ON CONFLICT, and RETURNING.",
                de: "Ändere Daten ganz oder gar nicht: BEGIN, COMMIT, ROLLBACK und SAVEPOINT, Upserts mit ON CONFLICT und RETURNING.",
            },
            levels: [
                {
                    id: "transaction",
                    title: { en: "All or Nothing", de: "Alles oder nichts" },
                    goal: {
                        en: "In one transaction: record order 31 for customer 4 on `2026-03-02` with status `pending`, add its item (1 × product 4 at 20.00) to `order_items`, and lower product 4's `stock` by 1. Finish with `COMMIT`.",
                        de: "In einer Transaktion: Leg Bestellung 31 für Kunde 4 am `2026-03-02` mit Status `pending` an, füg ihre Position (1 × Produkt 4 zu 20.00) in `order_items` ein und senk den `stock` von Produkt 4 um 1. Schließ mit `COMMIT` ab.",
                    },
                    lesson: {
                        en: "`BEGIN` starts a transaction. Everything after it counts as one change: `COMMIT` saves it all at once, and if the program crashes before that, nothing of it is saved. A statement that fails does not undo the earlier ones by itself: the transaction stays open, so run `ROLLBACK;` to throw it away before you try again. Nobody else ever sees an order without its item, or an item without the lower stock. Example: `BEGIN; UPDATE products SET stock = stock - 1 WHERE id = 1; UPDATE products SET stock = stock + 1 WHERE id = 2; COMMIT;`",
                        de: "`BEGIN` startet eine Transaktion. Alles danach zählt als eine Änderung: `COMMIT` speichert alles auf einmal, und stürzt das Programm vorher ab, wird nichts davon gespeichert. Eine gescheiterte Anweisung macht die früheren nicht von selbst rückgängig: Die Transaktion bleibt offen, also verwirf sie mit `ROLLBACK;`, bevor du es neu versuchst. Niemand sonst sieht je eine Bestellung ohne ihre Position oder eine Position ohne den gesenkten Bestand. Beispiel: `BEGIN; UPDATE products SET stock = stock - 1 WHERE id = 1; UPDATE products SET stock = stock + 1 WHERE id = 2; COMMIT;`",
                    },
                    story: {
                        en: "Last week the till crashed between two steps: an order without items. That must never happen again.",
                        de: "Letzte Woche ist die Kasse zwischen zwei Schritten abgestürzt: eine Bestellung ohne Positionen. Das darf nie wieder passieren.",
                    },
                    objectives: [
                        {
                            en: "Wrap the changes in `BEGIN` and `COMMIT`",
                            de: "Pack die Änderungen zwischen `BEGIN` und `COMMIT`",
                        },
                        {
                            en: "Insert the order and its item, and lower the stock",
                            de: "Füg die Bestellung und ihre Position ein und senk den Bestand",
                        },
                    ],
                    hints: [
                        {
                            en: "Three statements between `BEGIN;` and `COMMIT;`: `INSERT INTO orders ...`, `INSERT INTO order_items ...`, `UPDATE products ...`.",
                            de: "Drei Anweisungen zwischen `BEGIN;` und `COMMIT;`: `INSERT INTO orders ...`, `INSERT INTO order_items ...`, `UPDATE products ...`.",
                        },
                        {
                            en: "`BEGIN; INSERT INTO orders (id, customer_id, ordered_at, status) VALUES (31, 4, '2026-03-02', 'pending'); INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (31, 4, 1, 20.00); UPDATE products SET stock = stock - 1 WHERE id = 4; COMMIT;`",
                            de: "`BEGIN; INSERT INTO orders (id, customer_id, ordered_at, status) VALUES (31, 4, '2026-03-02', 'pending'); INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (31, 4, 1, 20.00); UPDATE products SET stock = stock - 1 WHERE id = 4; COMMIT;`",
                        },
                    ],
                    focusTable: "orders",
                    starter: "BEGIN;\n...\nCOMMIT;",
                    task: {
                        kind: "state",
                        solution:
                            "BEGIN; INSERT INTO orders (id, customer_id, ordered_at, status) VALUES (31, 4, '2026-03-02', 'pending'); INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (31, 4, 1, 20.00); UPDATE products SET stock = stock - 1 WHERE id = 4; COMMIT;",
                        checkQuery:
                            "SELECT 'order', id, customer_id, ordered_at, status FROM orders WHERE id >= 31 UNION ALL SELECT 'item', order_id, product_id, quantity, unit_price FROM order_items WHERE order_id >= 31 UNION ALL SELECT 'stock', id, stock, NULL, NULL FROM products ORDER BY 1, 2, 3;",
                        ordered: true,
                        requireKeywords: ["BEGIN", "COMMIT"],
                        atomic: true,
                    },
                },
                {
                    id: "rollback",
                    title: { en: "Undo!", de: "Rückgängig!" },
                    goal: {
                        en: "Practise the emergency brake in one script: start a transaction, delete every row of `order_items`, count them to see the table is empty, then undo it all with `ROLLBACK`. Afterwards the data must be exactly as before.",
                        de: "Üb die Notbremse in einem Skript: Starte eine Transaktion, lösch alle Zeilen aus `order_items`, zähl sie, um zu sehen, dass die Tabelle leer ist, und mach dann alles mit `ROLLBACK` rückgängig. Danach müssen die Daten genau wie vorher sein.",
                    },
                    lesson: {
                        en: "`ROLLBACK` ends a transaction by throwing away everything since `BEGIN`. Inside the transaction you see your changes; after the rollback they are gone, as if they never happened. It is how you try out a risky change safely: `BEGIN; UPDATE products SET price = 0; ROLLBACK;`",
                        de: "`ROLLBACK` beendet eine Transaktion und verwirft alles seit `BEGIN`. Innerhalb der Transaktion siehst du deine Änderungen; nach dem Rollback sind sie weg, als wären sie nie passiert. So probierst du eine riskante Änderung gefahrlos aus: `BEGIN; UPDATE products SET price = 0; ROLLBACK;`",
                    },
                    story: {
                        en: "Before you ever run a big DELETE for real, I want you to know how to take it back.",
                        de: "Bevor du je ein großes DELETE ernsthaft ausführst, sollst du wissen, wie man es zurücknimmt.",
                    },
                    objectives: [
                        {
                            en: "Delete inside a transaction and look at the result",
                            de: "Lösch innerhalb einer Transaktion und schau dir das Ergebnis an",
                        },
                        {
                            en: "Undo it with `ROLLBACK`, so nothing changed",
                            de: "Mach es mit `ROLLBACK` rückgängig, sodass sich nichts geändert hat",
                        },
                    ],
                    hints: [
                        {
                            en: "Four statements in one script: `BEGIN;`, the `DELETE`, a `SELECT COUNT(*)`, and `ROLLBACK;`.",
                            de: "Vier Anweisungen in einem Skript: `BEGIN;`, das `DELETE`, ein `SELECT COUNT(*)` und `ROLLBACK;`.",
                        },
                        {
                            en: "`BEGIN; DELETE FROM order_items; SELECT COUNT(*) FROM order_items; ROLLBACK;`",
                            de: "`BEGIN; DELETE FROM order_items; SELECT COUNT(*) FROM order_items; ROLLBACK;`",
                        },
                    ],
                    focusTable: "order_items",
                    task: {
                        kind: "state",
                        solution: "BEGIN; DELETE FROM order_items; SELECT COUNT(*) FROM order_items; ROLLBACK;",
                        checkQuery:
                            "SELECT order_id, product_id, quantity, unit_price FROM order_items ORDER BY order_id, product_id;",
                        ordered: true,
                        requireKeywords: ["BEGIN", "DELETE", "ROLLBACK"],
                    },
                },
                {
                    id: "savepoint",
                    title: { en: "Only Half Back", de: "Nur halb zurück" },
                    goal: {
                        en: "In one transaction: add the supplier `Blue Cartridge` from `Portugal` to `suppliers`, set a savepoint, double the `price` of every product, then roll back to the savepoint and `COMMIT`. Afterwards the supplier is saved and every price is as before.",
                        de: "In einer Transaktion: Füg den Lieferanten `Blue Cartridge` aus `Portugal` zu `suppliers` hinzu, setz einen Savepoint, verdopple den `price` jedes Produkts, geh dann zum Savepoint zurück und schließ mit `COMMIT` ab. Danach ist der Lieferant gespeichert und jeder Preis wie vorher.",
                    },
                    lesson: {
                        en: "`SAVEPOINT name;` puts a bookmark inside a transaction. `ROLLBACK TO name;` undoes only what happened after the bookmark, and the transaction goes on, so `COMMIT` still saves what came before. `RELEASE name;` removes a bookmark and keeps the changes. Example: `BEGIN; UPDATE products SET stock = stock + 1; SAVEPOINT risky; DELETE FROM reviews; ROLLBACK TO risky; COMMIT;`",
                        de: "`SAVEPOINT name;` setzt ein Lesezeichen in eine Transaktion. `ROLLBACK TO name;` macht nur rückgängig, was nach dem Lesezeichen passiert ist, und die Transaktion läuft weiter, `COMMIT` speichert also noch, was davor kam. `RELEASE name;` entfernt ein Lesezeichen und behält die Änderungen. Beispiel: `BEGIN; UPDATE products SET stock = stock + 1; SAVEPOINT risky; DELETE FROM reviews; ROLLBACK TO risky; COMMIT;`",
                    },
                    story: {
                        en: "Try out how double prices would look, but the new supplier has to stay whatever happens.",
                        de: "Probier mal aus, wie doppelte Preise aussehen, aber der neue Lieferant muss auf jeden Fall bleiben.",
                    },
                    objectives: [
                        {
                            en: "Add the supplier, then set a `SAVEPOINT`",
                            de: "Füg den Lieferanten ein und setz dann einen `SAVEPOINT`",
                        },
                        {
                            en: "Double the prices, `ROLLBACK TO` the savepoint and `COMMIT`",
                            de: "Verdopple die Preise, geh mit `ROLLBACK TO` zum Savepoint zurück und mach `COMMIT`",
                        },
                    ],
                    hints: [
                        {
                            en: "The order is: `BEGIN;`, the `INSERT`, `SAVEPOINT prices;`, the `UPDATE`, `ROLLBACK TO prices;`, `COMMIT;`.",
                            de: "Die Reihenfolge ist: `BEGIN;`, das `INSERT`, `SAVEPOINT prices;`, das `UPDATE`, `ROLLBACK TO prices;`, `COMMIT;`.",
                        },
                        {
                            en: "`BEGIN; INSERT INTO suppliers (name, country) VALUES ('Blue Cartridge', 'Portugal'); SAVEPOINT prices; UPDATE products SET price = price * 2; ROLLBACK TO prices; COMMIT;`",
                            de: "`BEGIN; INSERT INTO suppliers (name, country) VALUES ('Blue Cartridge', 'Portugal'); SAVEPOINT prices; UPDATE products SET price = price * 2; ROLLBACK TO prices; COMMIT;`",
                        },
                    ],
                    focusTable: "suppliers",
                    starter: "BEGIN;\n...\nSAVEPOINT ...;\n...\nCOMMIT;",
                    task: {
                        kind: "state",
                        solution:
                            "BEGIN; INSERT INTO suppliers (name, country) VALUES ('Blue Cartridge', 'Portugal'); SAVEPOINT prices; UPDATE products SET price = price * 2; ROLLBACK TO prices; COMMIT;",
                        checkQuery:
                            "SELECT 'supplier', name, country FROM suppliers UNION ALL SELECT 'price', id, price FROM products ORDER BY 1, 2;",
                        ordered: true,
                        requireKeywords: ["SAVEPOINT", "ROLLBACK"],
                        atomic: true,
                    },
                },
                {
                    id: "upsert",
                    title: { en: "Insert or Update", de: "Einfügen oder ändern" },
                    goal: {
                        en: "A delivery brings 10 units of product 4 and 10 units of a new product 40, `Pixel Pals` (category `Game`, price 19.99). In one `INSERT ... ON CONFLICT` statement, add 10 to the stock of the product that exists and insert the one that doesn't. Don't change anything else about product 4.",
                        de: "Eine Lieferung bringt 10 Stück von Produkt 4 und 10 Stück des neuen Produkts 40, `Pixel Pals` (Kategorie `Game`, Preis 19.99). Erhöh in einer einzigen `INSERT ... ON CONFLICT`-Anweisung den Bestand des vorhandenen Produkts um 10 und füg das neue ein. Lass an Produkt 4 sonst alles, wie es ist.",
                    },
                    lesson: {
                        en: "An upsert inserts a row, or updates it if one with the same key already exists. `ON CONFLICT (column) DO UPDATE SET ...` names the key and what to change; `excluded` is the row you tried to insert: `INSERT INTO suppliers (id, name, country) VALUES (1, 'Pixel Forge', 'Japan') ON CONFLICT (id) DO UPDATE SET country = excluded.country;`",
                        de: "Ein Upsert fügt eine Zeile ein oder ändert sie, wenn es schon eine mit demselben Schlüssel gibt. `ON CONFLICT (spalte) DO UPDATE SET ...` nennt den Schlüssel und was geändert wird; `excluded` ist die Zeile, die du einfügen wolltest: `INSERT INTO suppliers (id, name, country) VALUES (1, 'Pixel Forge', 'Japan') ON CONFLICT (id) DO UPDATE SET country = excluded.country;`",
                    },
                    story: {
                        en: "The delivery note doesn't say which products are new. One statement should handle both cases.",
                        de: "Auf dem Lieferschein steht nicht, welche Produkte neu sind. Eine Anweisung soll beide Fälle erledigen.",
                    },
                    objectives: [
                        { en: "Use `ON CONFLICT (id) DO UPDATE`", de: "Benutze `ON CONFLICT (id) DO UPDATE`" },
                        {
                            en: "Raise product 4's stock by 10 and add product 40",
                            de: "Erhöh den Bestand von Produkt 4 um 10 und füg Produkt 40 hinzu",
                        },
                    ],
                    hints: [
                        {
                            en: "Insert both rows in one `VALUES` list. Product 4's row needs a name, category and price as well (they are NOT NULL), even though they are ignored on a conflict. Set only `stock = stock + excluded.stock` there.",
                            de: "Füg beide Zeilen in einer `VALUES`-Liste ein. Auch die Zeile für Produkt 4 braucht name, category und price (sie sind NOT NULL), obwohl sie bei einem Konflikt ignoriert werden. Setz dort nur `stock = stock + excluded.stock`.",
                        },
                        {
                            en: "`INSERT INTO products (id, name, category, price, stock) VALUES (4, 'Dungeon Dash', 'Game', 20.00, 10), (40, 'Pixel Pals', 'Game', 19.99, 10) ON CONFLICT (id) DO UPDATE SET stock = stock + excluded.stock;`",
                            de: "`INSERT INTO products (id, name, category, price, stock) VALUES (4, 'Dungeon Dash', 'Game', 20.00, 10), (40, 'Pixel Pals', 'Game', 19.99, 10) ON CONFLICT (id) DO UPDATE SET stock = stock + excluded.stock;`",
                        },
                    ],
                    focusTable: "products",
                    task: {
                        kind: "state",
                        solution:
                            "INSERT INTO products (id, name, category, price, stock) VALUES (4, 'Dungeon Dash', 'Game', 20.00, 10), (40, 'Pixel Pals', 'Game', 19.99, 10) ON CONFLICT (id) DO UPDATE SET stock = stock + excluded.stock;",
                        checkQuery: "SELECT id, name, category, price, stock FROM products ORDER BY id;",
                        ordered: true,
                        requireKeywords: ["ON CONFLICT"],
                    },
                },
                {
                    id: "returning",
                    title: { en: "What Did I Just Change?", de: "Was habe ich gerade geändert?" },
                    goal: {
                        en: "Ship every `pending` order placed before `2026-02-28` (set its `status` to `shipped`) and, in the same statement, return the `id` and `customer_id` of exactly the orders you changed.",
                        de: "Verschick jede Bestellung mit Status `pending`, die vor dem `2026-02-28` aufgegeben wurde (setz ihren `status` auf `shipped`), und gib in derselben Anweisung `id` und `customer_id` genau der geänderten Bestellungen zurück.",
                    },
                    lesson: {
                        en: "`RETURNING` after an `INSERT`, `UPDATE` or `DELETE` gives back the rows it changed, like a `SELECT` that runs on exactly those rows. No second query, no guessing: `UPDATE products SET stock = stock + 5 WHERE stock = 0 RETURNING id, name, stock;`",
                        de: "`RETURNING` hinter einem `INSERT`, `UPDATE` oder `DELETE` gibt die geänderten Zeilen zurück, wie ein `SELECT`, das genau auf diesen Zeilen läuft. Keine zweite Abfrage, kein Raten: `UPDATE products SET stock = stock + 5 WHERE stock = 0 RETURNING id, name, stock;`",
                    },
                    story: {
                        en: "The van leaves now. Mark the old pending orders as shipped, and give me the list for the driver from the same step.",
                        de: "Der Lieferwagen fährt jetzt los. Markier die alten offenen Bestellungen als verschickt und gib mir aus demselben Schritt die Liste für den Fahrer.",
                    },
                    objectives: [
                        {
                            en: "Update the pending orders from before 2026-02-28",
                            de: "Ändere die offenen Bestellungen von vor dem 2026-02-28",
                        },
                        {
                            en: "Return their `id` and `customer_id` with `RETURNING`",
                            de: "Gib ihre `id` und `customer_id` mit `RETURNING` zurück",
                        },
                    ],
                    hints: [
                        {
                            en: "An ordinary `UPDATE ... SET status = 'shipped' WHERE status = 'pending' AND ordered_at < '2026-02-28'`, then `RETURNING id, customer_id`.",
                            de: "Ein ganz normales `UPDATE ... SET status = 'shipped' WHERE status = 'pending' AND ordered_at < '2026-02-28'`, danach `RETURNING id, customer_id`.",
                        },
                        {
                            en: "`UPDATE orders SET status = 'shipped' WHERE status = 'pending' AND ordered_at < '2026-02-28' RETURNING id, customer_id;`",
                            de: "`UPDATE orders SET status = 'shipped' WHERE status = 'pending' AND ordered_at < '2026-02-28' RETURNING id, customer_id;`",
                        },
                    ],
                    focusTable: "orders",
                    task: {
                        kind: "query",
                        solution:
                            "UPDATE orders SET status = 'shipped' WHERE status = 'pending' AND ordered_at < '2026-02-28' RETURNING id, customer_id;",
                        requireKeywords: ["RETURNING"],
                    },
                },
            ],
        },
        {
            id: "design",
            title: { en: "Schema Design", de: "Schema-Design" },
            summary: {
                en: "Tables that keep their own rules: CHECK constraints, foreign keys and composite keys, normalisation, views and triggers.",
                de: "Tabellen, die auf ihre eigenen Regeln achten: CHECK-Constraints, Fremdschlüssel und zusammengesetzte Schlüssel, Normalisierung, Views und Trigger.",
            },
            levels: [
                {
                    id: "check-constraint",
                    title: { en: "Rules in the Table", de: "Regeln in der Tabelle" },
                    goal: {
                        en: "Create a table `coupons` with a text column `code` as its primary key and an integer column `percent` that is required and must be between 1 and 50.",
                        de: "Leg eine Tabelle `coupons` an, mit einer Textspalte `code` als Primärschlüssel und einer Ganzzahlspalte `percent`, die Pflicht ist und zwischen 1 und 50 liegen muss.",
                    },
                    lesson: {
                        en: "Constraints let the table refuse bad data, whoever writes it: `NOT NULL` forbids a missing value, `PRIMARY KEY` and `UNIQUE` forbid duplicates, and `CHECK (condition)` forbids any row for which the condition is false. Example: `CREATE TABLE ratings (stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5));`",
                        de: "Mit Constraints lehnt die Tabelle schlechte Daten ab, egal wer sie schreibt: `NOT NULL` verbietet einen fehlenden Wert, `PRIMARY KEY` und `UNIQUE` verbieten Doppelte, und `CHECK (bedingung)` verbietet jede Zeile, für die die Bedingung falsch ist. Beispiel: `CREATE TABLE ratings (stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5));`",
                    },
                    story: {
                        en: "Last spring someone typed a 100 percent coupon by mistake. The database should simply say no.",
                        de: "Letzten Frühling hat jemand aus Versehen einen 100-Prozent-Gutschein angelegt. Die Datenbank soll einfach Nein sagen.",
                    },
                    objectives: [
                        {
                            en: "Make `code` the primary key and `percent` required",
                            de: "Mach `code` zum Primärschlüssel und `percent` zur Pflicht",
                        },
                        {
                            en: "Allow only 1 to 50 percent with `CHECK`",
                            de: "Erlaube mit `CHECK` nur 1 bis 50 Prozent",
                        },
                    ],
                    hints: [
                        {
                            en: "The rules go right after each column's type: `percent INTEGER NOT NULL CHECK (...)`.",
                            de: "Die Regeln stehen direkt hinter dem Typ jeder Spalte: `percent INTEGER NOT NULL CHECK (...)`.",
                        },
                        {
                            en: "`CREATE TABLE coupons (code TEXT PRIMARY KEY, percent INTEGER NOT NULL CHECK (percent BETWEEN 1 AND 50));`",
                            de: "`CREATE TABLE coupons (code TEXT PRIMARY KEY, percent INTEGER NOT NULL CHECK (percent BETWEEN 1 AND 50));`",
                        },
                    ],
                    focusTable: "products",
                    task: {
                        kind: "state",
                        solution:
                            "CREATE TABLE coupons (code TEXT PRIMARY KEY, percent INTEGER NOT NULL CHECK (percent BETWEEN 1 AND 50));",
                        // Tries rows at and beyond each rule; OR IGNORE skips the ones the table refuses. Only
                        // these rows are read back, so coupons the learner added to try the rules do not count.
                        checkQuery:
                            "INSERT OR IGNORE INTO coupons (code, percent) VALUES ('CHK-0', 0), ('CHK-1', 1), ('CHK-10', 10), ('CHK-50', 50), ('CHK-51', 51), ('CHK-NULL', NULL), ('CHK-10', 20); SELECT code, percent FROM coupons WHERE code LIKE 'CHK-%' ORDER BY code;",
                        ordered: true,
                        requireKeywords: ["CHECK"],
                    },
                },
                {
                    id: "foreign-key",
                    title: { en: "Wish Lists", de: "Wunschzettel" },
                    goal: {
                        en: "Create a table `wishlist` with `customer_id` (referencing `customers`) and `product_id` (referencing `products`). Its primary key is the pair of both columns, so a customer can wish for a product only once.",
                        de: "Leg eine Tabelle `wishlist` an, mit `customer_id` (verweist auf `customers`) und `product_id` (verweist auf `products`). Ihr Primärschlüssel ist das Paar aus beiden Spalten, damit sich eine Person ein Produkt nur einmal wünschen kann.",
                    },
                    lesson: {
                        en: "`REFERENCES table (column)` makes a column a foreign key: it points at a row of another table. A many-to-many link (customers wish for many products, products are wished for by many customers) gets its own table of pairs, and `PRIMARY KEY (a, b)` at the end makes the pair unique: `CREATE TABLE follows (fan_id INTEGER REFERENCES customers (id), star_id INTEGER REFERENCES customers (id), PRIMARY KEY (fan_id, star_id));` Note that SQLite only enforces foreign keys after `PRAGMA foreign_keys = ON`, which this editor does not allow, so here the link is declared but not checked.",
                        de: "`REFERENCES tabelle (spalte)` macht eine Spalte zum Fremdschlüssel: Sie zeigt auf eine Zeile einer anderen Tabelle. Eine Viele-zu-viele-Beziehung (Kunden wünschen sich viele Produkte, Produkte werden von vielen gewünscht) bekommt eine eigene Tabelle aus Paaren, und `PRIMARY KEY (a, b)` am Ende macht das Paar eindeutig: `CREATE TABLE follows (fan_id INTEGER REFERENCES customers (id), star_id INTEGER REFERENCES customers (id), PRIMARY KEY (fan_id, star_id));` Übrigens prüft SQLite Fremdschlüssel erst nach `PRAGMA foreign_keys = ON`, und das erlaubt dieser Editor nicht: Hier wird die Verknüpfung festgehalten, aber nicht kontrolliert.",
                    },
                    story: {
                        en: "Customers keep asking us to remember what they want for their birthday. Let's build wish lists.",
                        de: "Die Kundschaft bittet uns ständig, uns zu merken, was sie sich zum Geburtstag wünscht. Bauen wir Wunschzettel.",
                    },
                    objectives: [
                        {
                            en: "Point both columns at their tables with `REFERENCES`",
                            de: "Lass beide Spalten mit `REFERENCES` auf ihre Tabellen zeigen",
                        },
                        {
                            en: "Make the pair the primary key",
                            de: "Mach das Paar zum Primärschlüssel",
                        },
                    ],
                    hints: [
                        {
                            en: "Two columns, each `INTEGER REFERENCES ...`, then `PRIMARY KEY (customer_id, product_id)` as a last line inside the parentheses.",
                            de: "Zwei Spalten, jede `INTEGER REFERENCES ...`, dann `PRIMARY KEY (customer_id, product_id)` als letzte Zeile in den Klammern.",
                        },
                        {
                            en: "`CREATE TABLE wishlist (customer_id INTEGER NOT NULL REFERENCES customers (id), product_id INTEGER NOT NULL REFERENCES products (id), PRIMARY KEY (customer_id, product_id));`",
                            de: "`CREATE TABLE wishlist (customer_id INTEGER NOT NULL REFERENCES customers (id), product_id INTEGER NOT NULL REFERENCES products (id), PRIMARY KEY (customer_id, product_id));`",
                        },
                    ],
                    focusTable: "customers",
                    task: {
                        kind: "state",
                        solution:
                            "CREATE TABLE wishlist (customer_id INTEGER NOT NULL REFERENCES customers (id), product_id INTEGER NOT NULL REFERENCES products (id), PRIMARY KEY (customer_id, product_id));",
                        // Which column points where, and which columns form the key, from SQLite's catalog.
                        // Names compare in lower case and the key as a set: `REFERENCES Customers` and
                        // `PRIMARY KEY (product_id, customer_id)` are as right as the model solution.
                        checkQuery:
                            "SELECT 'fk', lower(\"from\"), lower(\"table\") || '.' || lower(coalesce(\"to\", 'id')) FROM pragma_foreign_key_list('wishlist') UNION ALL SELECT 'pk', lower(name), 'key' FROM pragma_table_info('wishlist') WHERE pk > 0 ORDER BY 1, 2;",
                        ordered: true,
                        requireKeywords: ["REFERENCES"],
                    },
                },
                {
                    id: "normalise-split",
                    title: { en: "One Fact, One Place", de: "Jede Tatsache nur einmal" },
                    goal: {
                        en: "`old_sheet` is an imported spreadsheet: every line repeats its vendor's country. Give the vendors a table of their own: create `vendors` with `id` (integer primary key), `name` (text, required, unique) and `country` (text, required), and fill it from `old_sheet`, each vendor once.",
                        de: "`old_sheet` ist eine importierte Tabellenkalkulation: Jede Zeile wiederholt das Land des Händlers. Gib den Händlern eine eigene Tabelle: Leg `vendors` an mit `id` (ganzzahliger Primärschlüssel), `name` (Text, Pflicht, eindeutig) und `country` (Text, Pflicht) und füll sie aus `old_sheet`, jeden Händler einmal.",
                    },
                    lesson: {
                        en: "Normalising means storing every fact in one place. If a vendor's country stands on twenty lines, a move takes twenty updates, and the one you miss makes the data contradict itself. Two rules cover most of it: one value per cell (never `'red, blue'` in one), and what describes something else gets its own table, found by an id. `SELECT DISTINCT` returns each combination once, and `INSERT INTO ... SELECT` copies the result over: `SELECT DISTINCT role FROM staff;`",
                        de: "Normalisieren heißt, jede Tatsache nur an einer Stelle zu speichern. Steht das Land eines Händlers in zwanzig Zeilen, braucht ein Umzug zwanzig Änderungen, und die eine, die du vergisst, macht die Daten widersprüchlich. Zwei Regeln decken das meiste ab: ein Wert pro Zelle (nie `'red, blue'` in einer), und was etwas anderes beschreibt, bekommt eine eigene Tabelle, die man über eine id findet. `SELECT DISTINCT` liefert jede Kombination einmal, und `INSERT INTO ... SELECT` kopiert das Ergebnis hinüber: `SELECT DISTINCT role FROM staff;`",
                    },
                    story: {
                        en: "Before we had this database, Rita kept everything in one spreadsheet. I imported it as it was. It is a mess.",
                        de: "Bevor wir die Datenbank hatten, hat Rita alles in einer einzigen Tabelle geführt. Ich habe sie so importiert, wie sie war. Ein Chaos.",
                    },
                    objectives: [
                        {
                            en: "Create `vendors` with a key and a unique `name`",
                            de: "Leg `vendors` mit Schlüssel und eindeutigem `name` an",
                        },
                        { en: "Insert every vendor exactly once", de: "Füg jeden Händler genau einmal ein" },
                    ],
                    hints: [
                        {
                            en: "First the `CREATE TABLE`, then `INSERT INTO vendors (name, country) SELECT DISTINCT vendor, vendor_country FROM old_sheet;`",
                            de: "Erst das `CREATE TABLE`, dann `INSERT INTO vendors (name, country) SELECT DISTINCT vendor, vendor_country FROM old_sheet;`",
                        },
                        {
                            en: "`CREATE TABLE vendors (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, country TEXT NOT NULL); INSERT INTO vendors (name, country) SELECT DISTINCT vendor, vendor_country FROM old_sheet;`",
                            de: "`CREATE TABLE vendors (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, country TEXT NOT NULL); INSERT INTO vendors (name, country) SELECT DISTINCT vendor, vendor_country FROM old_sheet;`",
                        },
                    ],
                    focusTable: "old_sheet",
                    setup: OLD_SHEET,
                    task: {
                        kind: "state",
                        solution:
                            "CREATE TABLE vendors (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, country TEXT NOT NULL); INSERT INTO vendors (name, country) SELECT DISTINCT vendor, vendor_country FROM old_sheet;",
                        // Tries a second row for every vendor and rows with a missing value; OR IGNORE skips what the
                        // table refuses, so anything that got in shows up as an extra row.
                        checkQuery:
                            "INSERT OR IGNORE INTO vendors (name, country) SELECT name, 'CHK' FROM vendors; INSERT OR IGNORE INTO vendors (name, country) VALUES (NULL, 'CHK'), ('CHK', NULL); SELECT 'vendor', name, country, id IS NOT NULL FROM vendors UNION ALL SELECT 'key', lower(name), NULL, NULL FROM pragma_table_info('vendors') WHERE pk > 0 ORDER BY 1, 2, 3;",
                        ordered: true,
                        requireKeywords: ["CREATE TABLE"],
                    },
                },
                {
                    id: "normalise-link",
                    title: { en: "Point, Don't Copy", de: "Verweisen statt abschreiben" },
                    goal: {
                        en: "The vendors now have their own table. Create `parts` with `id` (integer primary key), `name`, `price` and `vendor_id`, which references `vendors`. Fill it from `old_sheet`: one row per line, with the id of its vendor in place of the vendor's name and country.",
                        de: "Die Händler haben jetzt ihre eigene Tabelle. Leg `parts` an mit `id` (ganzzahliger Primärschlüssel), `name`, `price` und `vendor_id`, das auf `vendors` verweist. Füll sie aus `old_sheet`: eine Zeile pro Zeile, mit der id des Händlers anstelle seines Namens und Landes.",
                    },
                    lesson: {
                        en: "The second half of normalising: the old lines keep only what belongs to them and point at the vendor by its id. A `JOIN` on the name finds that id while you copy, and from then on another `JOIN` puts the two back together whenever you need them: `SELECT p.name, s.country FROM products p JOIN suppliers s ON s.id = p.supplier_id;`",
                        de: "Die zweite Hälfte des Normalisierens: Die alten Zeilen behalten nur, was zu ihnen gehört, und zeigen über die id auf den Händler. Ein `JOIN` über den Namen findet diese id beim Kopieren, und danach setzt ein weiteres `JOIN` beides wieder zusammen, wann immer du es brauchst: `SELECT p.name, s.country FROM products p JOIN suppliers s ON s.id = p.supplier_id;`",
                    },
                    story: {
                        en: "Now the sheet itself: each line should just point at its vendor instead of spelling it all out again.",
                        de: "Jetzt die Liste selbst: Jede Zeile soll nur noch auf ihren Händler zeigen, statt alles noch mal auszuschreiben.",
                    },
                    objectives: [
                        {
                            en: "Create `parts` with `vendor_id` referencing `vendors`",
                            de: "Leg `parts` an, mit `vendor_id` als Verweis auf `vendors`",
                        },
                        {
                            en: "Copy every line of `old_sheet` with its vendor's id",
                            de: "Kopiere jede Zeile von `old_sheet` mit der id ihres Händlers",
                        },
                    ],
                    hints: [
                        {
                            en: "After the `CREATE TABLE`, use `INSERT INTO parts (name, price, vendor_id) SELECT o.item, o.price, v.id FROM old_sheet o JOIN vendors v ON v.name = o.vendor;`",
                            de: "Nach dem `CREATE TABLE` hilft `INSERT INTO parts (name, price, vendor_id) SELECT o.item, o.price, v.id FROM old_sheet o JOIN vendors v ON v.name = o.vendor;`",
                        },
                        {
                            en: "`CREATE TABLE parts (id INTEGER PRIMARY KEY, name TEXT NOT NULL, price REAL NOT NULL, vendor_id INTEGER NOT NULL REFERENCES vendors (id)); INSERT INTO parts (name, price, vendor_id) SELECT o.item, o.price, v.id FROM old_sheet o JOIN vendors v ON v.name = o.vendor;`",
                            de: "`CREATE TABLE parts (id INTEGER PRIMARY KEY, name TEXT NOT NULL, price REAL NOT NULL, vendor_id INTEGER NOT NULL REFERENCES vendors (id)); INSERT INTO parts (name, price, vendor_id) SELECT o.item, o.price, v.id FROM old_sheet o JOIN vendors v ON v.name = o.vendor;`",
                        },
                    ],
                    focusTable: "old_sheet",
                    setup: OLD_SHEET_AND_VENDORS,
                    task: {
                        kind: "state",
                        solution:
                            "CREATE TABLE parts (id INTEGER PRIMARY KEY, name TEXT NOT NULL, price REAL NOT NULL, vendor_id INTEGER NOT NULL REFERENCES vendors (id)); INSERT INTO parts (name, price, vendor_id) SELECT o.item, o.price, v.id FROM old_sheet o JOIN vendors v ON v.name = o.vendor;",
                        // Every part with the vendor it points at, the table's columns, its foreign key and its size.
                        checkQuery:
                            "SELECT 'part', p.name, p.price, v.name FROM parts p JOIN vendors v ON v.id = p.vendor_id UNION ALL SELECT 'column', lower(name), NULL, NULL FROM pragma_table_info('parts') UNION ALL SELECT 'fk', lower(\"from\"), lower(\"table\"), lower(coalesce(\"to\", 'id')) FROM pragma_foreign_key_list('parts') UNION ALL SELECT 'rows', COUNT(*), NULL, NULL FROM parts ORDER BY 1, 2, 3, 4;",
                        ordered: true,
                        requireKeywords: ["REFERENCES"],
                    },
                },
                {
                    id: "view",
                    title: { en: "A Saved Question", de: "Eine gespeicherte Frage" },
                    goal: {
                        en: "Create a view `product_ratings` with one row per reviewed product: its `name`, its average rating as `avg_rating` (rounded to 1 decimal place) and its number of reviews as `reviews`.",
                        de: "Leg eine View `product_ratings` an, mit einer Zeile pro bewertetem Produkt: sein `name`, die Durchschnittsbewertung als `avg_rating` (auf 1 Nachkommastelle gerundet) und die Anzahl der Bewertungen als `reviews`.",
                    },
                    lesson: {
                        en: "`CREATE VIEW name AS SELECT ...` saves a query under a name. A view holds no data of its own: every time you select from it, its query runs again on the current rows, so it is never out of date. Example: `CREATE VIEW open_orders AS SELECT id, customer_id FROM orders WHERE status = 'pending';` and from then on `SELECT * FROM open_orders` lists them.",
                        de: "`CREATE VIEW name AS SELECT ...` speichert eine Abfrage unter einem Namen. Eine View hat keine eigenen Daten: Jedes Mal, wenn du aus ihr liest, läuft ihre Abfrage neu auf den aktuellen Zeilen, deshalb ist sie nie veraltet. Beispiel: `CREATE VIEW open_orders AS SELECT id, customer_id FROM orders WHERE status = 'pending';` und ab dann listet `SELECT * FROM open_orders` sie auf.",
                    },
                    story: {
                        en: "Everybody keeps rewriting the same ratings query, a bit differently each time. Let's save it once.",
                        de: "Alle schreiben ständig dieselbe Bewertungsabfrage neu, jedes Mal ein bisschen anders. Speichern wir sie einmal.",
                    },
                    objectives: [
                        { en: "Use `CREATE VIEW`", de: "Benutze `CREATE VIEW`" },
                        {
                            en: "Give it the columns `name`, `avg_rating` and `reviews`",
                            de: "Gib ihr die Spalten `name`, `avg_rating` und `reviews`",
                        },
                    ],
                    hints: [
                        {
                            en: "Write the `SELECT` first: join `products` and `reviews`, group by the product. Then put `CREATE VIEW product_ratings AS` in front.",
                            de: "Schreib zuerst das `SELECT`: Verknüpf `products` und `reviews` und gruppier nach dem Produkt. Dann setz `CREATE VIEW product_ratings AS` davor.",
                        },
                        {
                            en: "`CREATE VIEW product_ratings AS SELECT p.name, ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(*) AS reviews FROM products p JOIN reviews r ON r.product_id = p.id GROUP BY p.id;`",
                            de: "`CREATE VIEW product_ratings AS SELECT p.name, ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(*) AS reviews FROM products p JOIN reviews r ON r.product_id = p.id GROUP BY p.id;`",
                        },
                    ],
                    focusTable: "reviews",
                    task: {
                        kind: "state",
                        solution:
                            "CREATE VIEW product_ratings AS SELECT p.name, ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(*) AS reviews FROM products p JOIN reviews r ON r.product_id = p.id GROUP BY p.id;",
                        checkQuery: "SELECT name, avg_rating, reviews FROM product_ratings ORDER BY name, avg_rating;",
                        ordered: true,
                        requireKeywords: ["CREATE VIEW"],
                    },
                },
                {
                    id: "drop-view",
                    title: { en: "False Alarm", de: "Falscher Alarm" },
                    goal: {
                        en: "The view `low_stock` should warn about products that are running out, but it lists the well stocked ones. Replace it: a view of the same name with the `name` and `stock` of every product with fewer than 5 in stock.",
                        de: "Die View `low_stock` soll vor Produkten warnen, die ausgehen, listet aber die gut gefüllten auf. Ersetz sie: eine View mit demselben Namen, mit `name` und `stock` jedes Produkts, von dem weniger als 5 da sind.",
                    },
                    lesson: {
                        en: "A view cannot be edited. To change one, remove it with `DROP VIEW name;` and create it again. Dropping a view removes only the saved query, never any data. Without the `DROP`, `CREATE VIEW` fails because the name is taken. Example: `CREATE VIEW cheap AS SELECT name FROM products WHERE price < 15; DROP VIEW cheap;`",
                        de: "Eine View lässt sich nicht bearbeiten. Um sie zu ändern, entfernst du sie mit `DROP VIEW name;` und legst sie neu an. Dabei verschwindet nur die gespeicherte Abfrage, niemals Daten. Ohne das `DROP` scheitert `CREATE VIEW`, weil der Name vergeben ist. Beispiel: `CREATE VIEW cheap AS SELECT name FROM products WHERE price < 15; DROP VIEW cheap;`",
                    },
                    story: {
                        en: "This warning list shows me everything we have plenty of. Exactly the wrong way round.",
                        de: "Diese Warnliste zeigt mir alles, wovon wir reichlich haben. Genau verkehrt herum.",
                    },
                    objectives: [
                        { en: "Remove the old view with `DROP VIEW`", de: "Entfern die alte View mit `DROP VIEW`" },
                        {
                            en: "Create `low_stock` again, with a `stock` below 5",
                            de: "Leg `low_stock` neu an, mit einem `stock` unter 5",
                        },
                    ],
                    hints: [
                        {
                            en: "Two statements: `DROP VIEW low_stock;`, then `CREATE VIEW low_stock AS SELECT ...` with `WHERE stock < 5`.",
                            de: "Zwei Anweisungen: `DROP VIEW low_stock;`, dann `CREATE VIEW low_stock AS SELECT ...` mit `WHERE stock < 5`.",
                        },
                        {
                            en: "`DROP VIEW low_stock; CREATE VIEW low_stock AS SELECT name, stock FROM products WHERE stock < 5;`",
                            de: "`DROP VIEW low_stock; CREATE VIEW low_stock AS SELECT name, stock FROM products WHERE stock < 5;`",
                        },
                    ],
                    focusTable: "products",
                    setup: "CREATE VIEW low_stock AS SELECT name, stock FROM products WHERE stock > 5;",
                    task: {
                        kind: "state",
                        solution:
                            "DROP VIEW low_stock; CREATE VIEW low_stock AS SELECT name, stock FROM products WHERE stock < 5;",
                        checkQuery:
                            "SELECT (SELECT type FROM sqlite_schema WHERE name = 'low_stock'), name, stock FROM low_stock ORDER BY name, stock;",
                        ordered: true,
                        requireKeywords: ["DROP VIEW", "CREATE VIEW"],
                    },
                },
                {
                    id: "trigger",
                    title: { en: "Stock That Counts Itself", de: "Bestand, der sich selbst zählt" },
                    goal: {
                        en: "Create a trigger that runs after every insert into `order_items` and lowers the sold product's `stock` by the item's `quantity`.",
                        de: "Leg einen Trigger an, der nach jedem Einfügen in `order_items` läuft und den `stock` des verkauften Produkts um die `quantity` der Position senkt.",
                    },
                    lesson: {
                        en: "A trigger is a small program the database runs by itself when something happens to a table. `AFTER INSERT ON table` fires once per new row, `AFTER UPDATE OF column ON table` once per changed row, and inside `BEGIN ... END;` the row is called `NEW`. This one archives an order the moment it is cancelled: `CREATE TRIGGER archive_cancelled AFTER UPDATE OF status ON orders WHEN NEW.status = 'cancelled' BEGIN INSERT INTO archived_orders VALUES (NEW.id, NEW.customer_id, NEW.ordered_at, NEW.status); END;`",
                        de: "Ein Trigger ist ein kleines Programm, das die Datenbank von selbst ausführt, wenn mit einer Tabelle etwas passiert. `AFTER INSERT ON tabelle` springt einmal pro neuer Zeile an, `AFTER UPDATE OF spalte ON tabelle` einmal pro geänderter Zeile, und in `BEGIN ... END;` heißt die Zeile `NEW`. Dieser hier archiviert eine Bestellung in dem Moment, in dem sie storniert wird: `CREATE TRIGGER archive_cancelled AFTER UPDATE OF status ON orders WHEN NEW.status = 'cancelled' BEGIN INSERT INTO archived_orders VALUES (NEW.id, NEW.customer_id, NEW.ordered_at, NEW.status); END;`",
                    },
                    story: {
                        en: "Every time someone forgets to update the stock, we sell something we don't have. Let the database do it.",
                        de: "Jedes Mal, wenn jemand vergisst, den Bestand anzupassen, verkaufen wir etwas, das wir nicht haben. Lass das die Datenbank machen.",
                    },
                    objectives: [
                        {
                            en: "Use `CREATE TRIGGER ... AFTER INSERT ON order_items`",
                            de: "Benutze `CREATE TRIGGER ... AFTER INSERT ON order_items`",
                        },
                        {
                            en: "Lower the stock by `NEW.quantity` for `NEW.product_id`",
                            de: "Senk den Bestand um `NEW.quantity` bei `NEW.product_id`",
                        },
                    ],
                    hints: [
                        {
                            en: "The body is one `UPDATE products SET stock = stock - NEW.quantity WHERE id = NEW.product_id;` between `BEGIN` and `END;`.",
                            de: "Der Rumpf ist ein einziges `UPDATE products SET stock = stock - NEW.quantity WHERE id = NEW.product_id;` zwischen `BEGIN` und `END;`.",
                        },
                        {
                            en: "`CREATE TRIGGER lower_stock AFTER INSERT ON order_items BEGIN UPDATE products SET stock = stock - NEW.quantity WHERE id = NEW.product_id; END;`",
                            de: "`CREATE TRIGGER lower_stock AFTER INSERT ON order_items BEGIN UPDATE products SET stock = stock - NEW.quantity WHERE id = NEW.product_id; END;`",
                        },
                    ],
                    focusTable: "order_items",
                    task: {
                        kind: "state",
                        solution:
                            "CREATE TRIGGER lower_stock AFTER INSERT ON order_items BEGIN UPDATE products SET stock = stock - NEW.quantity WHERE id = NEW.product_id; END;",
                        // Sells two items after the learner's work and reads how far each stock dropped. The drop
                        // alone, so a sale the learner made to try the trigger does not count against them.
                        checkQuery:
                            "CREATE TEMP TABLE chk_stock AS SELECT id, stock FROM products; INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (1, 1, 2, 29.99), (1, 4, 1, 20.00); SELECT p.id, c.stock - p.stock AS sold FROM products p JOIN chk_stock c ON c.id = p.id ORDER BY p.id;",
                        ordered: true,
                        requireKeywords: ["CREATE TRIGGER"],
                    },
                },
            ],
        },
    ],
};
