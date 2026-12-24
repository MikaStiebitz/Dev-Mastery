import type { ExamPaper } from "./types";

/**
 * The beginner course's final exam, on the Byte Shop data: one task each for filtering, missing
 * values and patterns, sorting with a limit, and changing data. Every task names the columns to
 * return, because there is no hint to ask.
 */
export const beginnerExam: ExamPaper = {
    course: "beginner",
    minutes: 12,
    passMark: 3,
    pool: [
        {
            id: "exam-b-games-in-stock",
            slot: 1,
            title: { en: "Games on the shelf", de: "Spiele im Regal" },
            goal: {
                en: "List every product in the category `Game` with more than 10 in stock. Show `name` and `stock`.",
                de: "Liste alle Produkte der Kategorie `Game` mit mehr als 10 Stück auf Lager. Zeige `name` und `stock`.",
            },
            focusTable: "products",
            task: {
                kind: "query",
                solution: "SELECT name, stock FROM products WHERE category = 'Game' AND stock > 10;",
            },
        },
        {
            id: "exam-b-no-email-north",
            slot: 1,
            title: { en: "Missing e-mails", de: "Fehlende E-Mails" },
            goal: {
                en: "Find the customers from `Berlin` or `Hamburg` who have no e-mail address. Show `name` and `city`.",
                de: "Finde die Kundinnen und Kunden aus `Berlin` oder `Hamburg`, die keine E-Mail-Adresse haben. Zeige `name` und `city`.",
            },
            focusTable: "customers",
            task: {
                kind: "query",
                solution: "SELECT name, city FROM customers WHERE email IS NULL AND city IN ('Berlin', 'Hamburg');",
            },
        },
        {
            id: "exam-b-super-anywhere",
            slot: 2,
            title: { en: "Anything Super", de: "Alles mit Super" },
            goal: {
                en: "List the products that have `Super` anywhere in their name, at the start or in the middle. Show `name` and `price`.",
                de: "Liste die Produkte, in deren Namen irgendwo `Super` vorkommt, am Anfang oder mittendrin. Zeige `name` und `price`.",
            },
            focusTable: "products",
            task: { kind: "query", solution: "SELECT name, price FROM products WHERE name LIKE '%Super%';" },
        },
        {
            id: "exam-b-price-band",
            slot: 2,
            title: { en: "The middle shelf", de: "Das mittlere Regal" },
            goal: {
                en: "List the products that cost at least 20 and at most 40. Show `name` and `price`.",
                de: "Liste die Produkte, die mindestens 20 und höchstens 40 kosten. Zeige `name` und `price`.",
            },
            focusTable: "products",
            task: { kind: "query", solution: "SELECT name, price FROM products WHERE price >= 20 AND price <= 40;" },
        },
        {
            id: "exam-b-cheapest-games",
            slot: 3,
            title: { en: "Bargain bin", de: "Grabbelkiste" },
            goal: {
                en: "Show the three cheapest products in the category `Game`, cheapest first. Show `name` and `price`.",
                de: "Zeige die drei günstigsten Produkte der Kategorie `Game`, das günstigste zuerst. Zeige `name` und `price`.",
            },
            focusTable: "products",
            task: {
                kind: "query",
                solution: "SELECT name, price FROM products WHERE category = 'Game' ORDER BY price LIMIT 3;",
                ordered: true,
            },
        },
        {
            id: "exam-b-newest-customers",
            slot: 3,
            title: { en: "New faces", de: "Neue Gesichter" },
            goal: {
                en: "Show the five customers who joined most recently, newest first. Show `name` and `joined`.",
                de: "Zeige die fünf Kundinnen und Kunden, die zuletzt dazugekommen sind, die neuesten zuerst. Zeige `name` und `joined`.",
            },
            focusTable: "customers",
            task: {
                kind: "query",
                solution: "SELECT name, joined FROM customers ORDER BY joined DESC LIMIT 5;",
                ordered: true,
            },
        },
        {
            id: "exam-b-restock-consoles",
            slot: 4,
            title: { en: "Delivery day", de: "Liefertag" },
            goal: {
                en: "A delivery came in: every console (category `Console`) that was sold out now has 10 in stock. Change the data, leave everything else as it is.",
                de: "Eine Lieferung ist da: Jede Konsole (Kategorie `Console`), die ausverkauft war, hat jetzt 10 Stück auf Lager. Ändere die Daten, alles andere bleibt, wie es ist.",
            },
            focusTable: "products",
            task: {
                kind: "state",
                solution: "UPDATE products SET stock = 10 WHERE category = 'Console' AND stock = 0;",
                checkQuery: "SELECT id, name, category, price, stock FROM products ORDER BY id;",
                ordered: true,
            },
        },
        {
            id: "exam-b-old-cancellations",
            slot: 4,
            title: { en: "January clean-up", de: "Aufräumen im Januar" },
            goal: {
                en: "Delete the cancelled orders (status `cancelled`) that were placed before 1 February 2026. Keep every other order.",
                de: "Lösche die stornierten Bestellungen (Status `cancelled`), die vor dem 1. Februar 2026 aufgegeben wurden. Alle anderen Bestellungen bleiben.",
            },
            focusTable: "orders",
            task: {
                kind: "state",
                solution: "DELETE FROM orders WHERE status = 'cancelled' AND ordered_at < '2026-02-01';",
                checkQuery: "SELECT id, status, ordered_at FROM orders ORDER BY id;",
                ordered: true,
            },
        },
    ],
};
