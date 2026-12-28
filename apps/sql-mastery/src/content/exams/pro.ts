import type { ExamPaper } from "./types";

/**
 * The pro course's final exam, on the Byte Shop Ledger data: window functions, CTEs (one of them
 * recursive), changing data safely in one go, and designing the schema. The hidden ledger has a staff
 * tree one level deeper, other pending orders and another product 2, so answers that hard-code
 * depths, ids or names fail there.
 */
export const proExam: ExamPaper = {
    course: "sql-pro",
    minutes: 20,
    passMark: 3,
    pool: [
        {
            id: "exam-p-price-rank",
            slot: 1,
            title: { en: "Price ladder", de: "Preisleiter" },
            goal: {
                en: "For every product: its `name`, `category`, `price`, and its place by price within its own category (1 = the dearest; equal prices share a place).",
                de: "Für jedes Produkt: `name`, `category`, `price` und sein Platz nach Preis innerhalb der eigenen Kategorie (1 = das teuerste; gleiche Preise teilen sich einen Platz).",
            },
            focusTable: "products",
            task: {
                kind: "query",
                solution:
                    "SELECT name, category, price, RANK() OVER (PARTITION BY category ORDER BY price DESC) FROM products;",
            },
            // The shop's prices are unique. Two equal ones at the end of a category: they share a place for RANK
            // and for DENSE_RANK (the goal does not say which number comes after a shared place), not for ROW_NUMBER.
            hiddenExtra:
                "INSERT INTO products (name, category, price, stock, released) VALUES ('Pixel Socks', 'Merch', 11.00, 6, 2021);",
        },
        {
            id: "exam-p-previous-order",
            slot: 1,
            title: { en: "Last time", de: "Letztes Mal" },
            goal: {
                en: "For every order: `customer_id`, the order's `id`, `ordered_at`, and the date of the same customer's order before it (NULL for their first order).",
                de: "Für jede Bestellung: `customer_id`, die `id` der Bestellung, `ordered_at` und das Datum der vorherigen Bestellung derselben Person (NULL bei ihrer ersten Bestellung).",
            },
            focusTable: "orders",
            task: {
                kind: "query",
                solution:
                    "SELECT customer_id, id, ordered_at, LAG(ordered_at) OVER (PARTITION BY customer_id ORDER BY ordered_at) FROM orders;",
            },
        },
        {
            id: "exam-p-staff-depth",
            slot: 2,
            title: { en: "Chain of command", de: "Dienstweg" },
            goal: {
                en: "How many steps below the owner is each member of staff? Show every `name` with that number (the owner, who has no manager, is 0).",
                de: "Wie viele Stufen unter der Chefin oder dem Chef steht jede Person im Team? Zeige jeden `name` mit dieser Zahl (wer keinen `manager_id` hat, steht ganz oben und hat 0).",
            },
            focusTable: "staff",
            task: {
                kind: "query",
                solution: `WITH RECURSIVE chain(id, name, depth) AS (
    SELECT id, name, 0 FROM staff WHERE manager_id IS NULL
    UNION ALL
    SELECT s.id, s.name, c.depth + 1 FROM staff s JOIN chain c ON s.manager_id = c.id
)
SELECT name, depth FROM chain;`,
            },
        },
        {
            id: "exam-p-big-spenders",
            slot: 2,
            title: { en: "Above average", de: "Über dem Schnitt" },
            goal: {
                en: "Each customer's spend is the sum of `quantity * unit_price` over their shipped orders (status `shipped`). Which customers spent more than the average of those per-customer totals? Show `customer_id` and their total, rounded to 2 decimal places.",
                de: "Was eine Person ausgegeben hat, ist die Summe von `quantity * unit_price` über ihre verschickten Bestellungen (Status `shipped`). Wer hat mehr ausgegeben als der Durchschnitt dieser Summen pro Person? Zeige `customer_id` und die Summe, auf 2 Nachkommastellen gerundet.",
            },
            focusTable: "order_items",
            task: {
                kind: "query",
                solution: `WITH totals AS (
    SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total
    FROM orders o JOIN order_items i ON i.order_id = o.id
    WHERE o.status = 'shipped'
    GROUP BY o.customer_id
)
SELECT customer_id, ROUND(total, 2) FROM totals WHERE total > (SELECT AVG(total) FROM totals);`,
            },
        },
        {
            id: "exam-p-archive-pending",
            slot: 3,
            title: { en: "Clear the backlog", de: "Rückstand räumen" },
            goal: {
                en: "Move every `pending` order placed before `2026-02-26` from `orders` into `archived_orders`, with all its columns unchanged. Afterwards it is in `archived_orders` and no longer in `orders`; make both changes together or not at all.",
                de: "Verschieb jede Bestellung mit Status `pending`, die vor dem `2026-02-26` aufgegeben wurde, von `orders` nach `archived_orders`, mit allen Spalten unverändert. Danach steht sie in `archived_orders` und nicht mehr in `orders`; mach beide Änderungen gemeinsam oder gar nicht.",
            },
            focusTable: "orders",
            task: {
                kind: "state",
                solution: `BEGIN;
INSERT INTO archived_orders SELECT * FROM orders WHERE status = 'pending' AND ordered_at < '2026-02-26';
DELETE FROM orders WHERE status = 'pending' AND ordered_at < '2026-02-26';
COMMIT;`,
                checkQuery:
                    "SELECT 'archived', id, customer_id, ordered_at, status FROM archived_orders UNION ALL SELECT 'orders', id, customer_id, ordered_at, status FROM orders ORDER BY 1, 2;",
                ordered: true,
                atomic: true,
            },
        },
        {
            id: "exam-p-price-list",
            slot: 3,
            title: { en: "New price list", de: "Neue Preisliste" },
            goal: {
                en: "The price list says: product 2 now costs 139.00, and product 17 is new (`Pixel Pin`, category `Accessory`, price 4.50, stock 40, released 2026, supplier 3). Bring `products` up to date. Product 2 keeps its name, category and stock.",
                de: "Die Preisliste sagt: Produkt 2 kostet jetzt 139.00, und Produkt 17 ist neu (`Pixel Pin`, Kategorie `Accessory`, Preis 4.50, Bestand 40, erschienen 2026, Lieferant 3). Bring `products` auf den neuen Stand. Produkt 2 behält Namen, Kategorie und Bestand.",
            },
            focusTable: "products",
            task: {
                kind: "state",
                solution: `BEGIN;
UPDATE products SET price = 139.00 WHERE id = 2;
INSERT INTO products (id, name, category, price, stock, released, supplier_id)
VALUES (17, 'Pixel Pin', 'Accessory', 4.50, 40, 2026, 3);
COMMIT;`,
                checkQuery: "SELECT id, name, category, price, stock, released, supplier_id FROM products ORDER BY id;",
                ordered: true,
            },
        },
        {
            id: "exam-p-order-index",
            slot: 4,
            title: { en: "Faster order history", de: "Schnellere Bestellhistorie" },
            goal: {
                en: "The shop often looks up one customer's orders sorted by date. Create one index on `orders` that serves both: `customer_id` first, then `ordered_at`.",
                de: "Der Shop sucht oft die Bestellungen einer Person, nach Datum sortiert. Leg einen Index auf `orders` an, der beides abdeckt: zuerst `customer_id`, dann `ordered_at`.",
            },
            focusTable: "orders",
            task: {
                kind: "state",
                solution: "CREATE INDEX idx_orders_customer_date ON orders (customer_id, ordered_at);",
                checkQuery:
                    "SELECT il.\"unique\", ii.seqno, ii.name FROM pragma_index_list('orders') il JOIN pragma_index_info(il.name) ii WHERE il.origin = 'c' ORDER BY il.name, ii.seqno;",
                ordered: true,
            },
        },
        {
            id: "exam-p-revenue-view",
            slot: 4,
            title: { en: "Revenue at a glance", de: "Umsatz auf einen Blick" },
            goal: {
                en: "Create a view `product_revenue` with the columns `product_id` and `revenue`: for every product that sold in a shipped order (status `shipped`), the sum of `quantity * unit_price` over those orders. It must be a view, so it stays current as orders change.",
                de: "Leg eine View `product_revenue` an mit den Spalten `product_id` und `revenue`: für jedes Produkt, das in einer verschickten Bestellung (Status `shipped`) verkauft wurde, die Summe von `quantity * unit_price` über diese Bestellungen. Es muss eine View sein, damit sie aktuell bleibt, wenn sich Bestellungen ändern.",
            },
            focusTable: "order_items",
            task: {
                kind: "state",
                solution: `CREATE VIEW product_revenue AS
SELECT i.product_id, SUM(i.quantity * i.unit_price) AS revenue
FROM order_items i JOIN orders o ON o.id = i.order_id
WHERE o.status = 'shipped'
GROUP BY i.product_id;`,
                checkQuery:
                    "SELECT (SELECT type FROM sqlite_master WHERE name = 'product_revenue'), product_id, ROUND(revenue, 2) FROM product_revenue ORDER BY product_id;",
                ordered: true,
            },
        },
    ],
};
