import type { ExamPaper } from "./types";

/**
 * The advanced course's final exam, on the Byte Shop Ledger data: grouping, joins, joins with
 * aggregates, and subqueries (one of them changing data). The hidden ledger has two customers with
 * the same name, a status the visible data lacks and no supplier from Japan, so answers that group
 * by name, list statuses or hard-code ids fail there.
 */
export const advancedExam: ExamPaper = {
    course: "sql-advanced",
    minutes: 15,
    passMark: 3,
    pool: [
        {
            id: "exam-a-category-stats",
            slot: 1,
            title: { en: "Shelf report", de: "Regalbericht" },
            goal: {
                en: "For each category: the category, how many products it has, and their average price rounded to 2 decimal places.",
                de: "Für jede Kategorie: die Kategorie, wie viele Produkte sie hat, und deren Durchschnittspreis auf 2 Nachkommastellen gerundet.",
            },
            focusTable: "products",
            task: {
                kind: "query",
                solution: "SELECT category, COUNT(*), ROUND(AVG(price), 2) FROM products GROUP BY category;",
            },
        },
        {
            id: "exam-a-regulars",
            slot: 1,
            title: { en: "Regulars", de: "Stammkundschaft" },
            goal: {
                en: "Which customers placed at least three orders, whatever their status? Show `customer_id` and the number of orders.",
                de: "Wer hat mindestens drei Bestellungen aufgegeben, egal mit welchem Status? Zeige `customer_id` und die Anzahl der Bestellungen.",
            },
            focusTable: "orders",
            task: {
                kind: "query",
                solution: "SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id HAVING COUNT(*) >= 3;",
            },
        },
        {
            id: "exam-a-shipped-with-names",
            slot: 2,
            title: { en: "Shipping list", de: "Versandliste" },
            goal: {
                en: "List every shipped order (status `shipped`) with the name of the customer who placed it. Show the order's `id` and the customer's `name`.",
                de: "Liste jede verschickte Bestellung (Status `shipped`) mit dem Namen der Person, die sie aufgegeben hat. Zeige die `id` der Bestellung und den `name` der Kundin oder des Kunden.",
            },
            focusTable: "orders",
            task: {
                kind: "query",
                solution:
                    "SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.status = 'shipped';",
            },
        },
        {
            id: "exam-a-unreviewed",
            slot: 2,
            title: { en: "No reviews yet", de: "Noch ohne Bewertung" },
            goal: {
                en: "Which products have no review at all? Show their `name`.",
                de: "Welche Produkte haben noch gar keine Bewertung? Zeige ihren `name`.",
            },
            focusTable: "reviews",
            task: {
                kind: "query",
                solution:
                    "SELECT p.name FROM products p LEFT JOIN reviews r ON r.product_id = p.id WHERE r.id IS NULL;",
            },
        },
        {
            id: "exam-a-customer-revenue",
            slot: 3,
            title: { en: "Best customers", de: "Beste Kundschaft" },
            goal: {
                en: "How much did each customer spend on shipped orders (status `shipped`)? An item costs `quantity * unit_price`. Show the customer's `name` and the total, rounded to 2 decimal places. Customers without a shipped order do not appear. Two customers may share a name.",
                de: "Wie viel hat jede Kundin und jeder Kunde für verschickte Bestellungen (Status `shipped`) ausgegeben? Ein Posten kostet `quantity * unit_price`. Zeige den `name` und die Summe, auf 2 Nachkommastellen gerundet. Wer keine verschickte Bestellung hat, taucht nicht auf. Zwei Personen können gleich heißen.",
            },
            focusTable: "order_items",
            task: {
                kind: "query",
                solution: `SELECT c.name, ROUND(SUM(i.quantity * i.unit_price), 2)
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN order_items i ON i.order_id = o.id
WHERE o.status = 'shipped'
GROUP BY c.id;`,
            },
        },
        {
            id: "exam-a-top-rated",
            slot: 3,
            title: { en: "Top rated", de: "Bestens bewertet" },
            goal: {
                en: "Which products have an average rating of 4 or more? Show the product's `name` and its average rating, rounded to 2 decimal places.",
                de: "Welche Produkte haben im Schnitt eine Bewertung von 4 oder mehr? Zeige den `name` des Produkts und die Durchschnittsbewertung, auf 2 Nachkommastellen gerundet.",
            },
            focusTable: "reviews",
            task: {
                kind: "query",
                solution: `SELECT p.name, ROUND(AVG(r.rating), 2)
FROM products p
JOIN reviews r ON r.product_id = p.id
GROUP BY p.id
HAVING AVG(r.rating) >= 4;`,
            },
        },
        {
            id: "exam-a-never-ordered",
            slot: 4,
            title: { en: "Still window shopping", de: "Nur am Schauen" },
            goal: {
                en: "Which customers have never placed an order? Show their `name`.",
                de: "Wer hat noch nie etwas bestellt? Zeige den `name`.",
            },
            focusTable: "customers",
            task: {
                kind: "query",
                solution: "SELECT name FROM customers WHERE id NOT IN (SELECT customer_id FROM orders);",
            },
        },
        {
            id: "exam-a-japan-prices",
            slot: 4,
            title: { en: "Import costs", de: "Importkosten" },
            goal: {
                en: "Shipping from Japan got dearer: raise the price of every product whose supplier is in `Japan` by 10 percent. Leave all other products as they are.",
                de: "Der Versand aus Japan ist teurer geworden: Erhöhe den Preis aller Produkte, deren Lieferant in `Japan` sitzt, um 10 Prozent. Alle anderen Produkte bleiben, wie sie sind.",
            },
            focusTable: "suppliers",
            task: {
                kind: "state",
                solution:
                    "UPDATE products SET price = price * 1.1 WHERE supplier_id IN (SELECT id FROM suppliers WHERE country = 'Japan');",
                checkQuery: "SELECT id, ROUND(price, 2), stock, supplier_id FROM products ORDER BY id;",
                ordered: true,
            },
        },
    ],
};
