import type { QuizQuestion } from "@mastery/app/quiz";

/**
 * The one-minute placement quiz (`@mastery/app/quiz`): spot checks across the three courses. The
 * right option comes first here; the quiz shuffles. The behaviour behind each answer was checked
 * against real SQLite.
 */

const L = (en: string, de: string) => ({ en, de });

export const SQL_PLACEMENT_QUIZ: readonly QuizQuestion[] = [
    {
        id: "where",
        tier: "beginner",
        topic: L("Filtering", "Filtern"),
        prompt: L(
            "Which clause keeps only the rows with a price below 10?",
            "Welche Klausel behält nur die Zeilen mit einem Preis unter 10?",
        ),
        options: [
            L("WHERE price < 10", "WHERE price < 10"),
            L("ORDER BY price < 10", "ORDER BY price < 10"),
            L("LIMIT price < 10", "LIMIT price < 10"),
            L("IF price < 10", "IF price < 10"),
        ],
        answer: 0,
    },
    {
        id: "order-desc",
        tier: "beginner",
        topic: L("Sorting", "Sortieren"),
        prompt: L("What comes first with this?", "Was kommt hier zuerst?"),
        code: "SELECT name FROM products ORDER BY price DESC;",
        options: [
            L("The most expensive product", "Das teuerste Produkt"),
            L("The cheapest product", "Das günstigste Produkt"),
            L("The product added last", "Das zuletzt angelegte Produkt"),
            L("A random product", "Ein zufälliges Produkt"),
        ],
        answer: 0,
    },
    {
        id: "is-null",
        tier: "beginner",
        topic: L("NULL", "NULL"),
        prompt: L(
            "How do you find customers without an e-mail address (NULL)?",
            "Wie findest du Kunden ohne E-Mail-Adresse (NULL)?",
        ),
        options: [
            L("WHERE email IS NULL", "WHERE email IS NULL"),
            L("WHERE email = NULL", "WHERE email = NULL"),
            L("WHERE email = ''", "WHERE email = ''"),
            L("WHERE NOT email", "WHERE NOT email"),
        ],
        answer: 0,
    },
    {
        id: "update-all",
        tier: "beginner",
        topic: L("Changing data", "Daten ändern"),
        prompt: L("What does this do?", "Was passiert hier?"),
        code: "UPDATE products SET price = 0;",
        options: [
            L("Every product now costs 0", "Jedes Produkt kostet jetzt 0"),
            L("An error: UPDATE needs a WHERE", "Ein Fehler: UPDATE braucht ein WHERE"),
            L("Only the first row changes", "Nur die erste Zeile ändert sich"),
            L("Nothing, until you add a WHERE", "Nichts, bis ein WHERE dazukommt"),
        ],
        answer: 0,
    },
    {
        id: "offset",
        tier: "beginner",
        topic: L("LIMIT and OFFSET", "LIMIT und OFFSET"),
        prompt: L("Which rows does this return (sorted by id)?", "Welche Zeilen liefert das (nach id sortiert)?"),
        code: "SELECT * FROM products ORDER BY id LIMIT 10 OFFSET 10;",
        options: [
            L("Rows 11 to 20", "Zeilen 11 bis 20"),
            L("Rows 10 to 20", "Zeilen 10 bis 20"),
            L("Rows 1 to 20", "Zeilen 1 bis 20"),
            L("Rows 1 to 10", "Zeilen 1 bis 10"),
        ],
        answer: 0,
    },
    {
        id: "count-column",
        tier: "advanced",
        topic: L("COUNT", "COUNT"),
        prompt: L(
            "Which rows does COUNT(email) leave out, unlike COUNT(*)?",
            "Welche Zeilen lässt COUNT(email) weg, anders als COUNT(*)?",
        ),
        options: [
            L("Rows where email is NULL", "Zeilen, in denen email NULL ist"),
            L("Rows with a duplicate e-mail", "Zeilen mit doppelter E-Mail"),
            L("Rows where email is an empty text", "Zeilen, in denen email ein leerer Text ist"),
            L("None, both count the same", "Keine, beide zählen gleich"),
        ],
        answer: 0,
    },
    {
        id: "having",
        tier: "advanced",
        topic: L("HAVING", "HAVING"),
        prompt: L(
            "After GROUP BY customer_id, keep only customers with more than 5 orders:",
            "Nach GROUP BY customer_id nur Kunden mit mehr als 5 Bestellungen behalten:",
        ),
        options: [
            L("HAVING COUNT(*) > 5", "HAVING COUNT(*) > 5"),
            L("WHERE COUNT(*) > 5", "WHERE COUNT(*) > 5"),
            L("LIMIT 5", "LIMIT 5"),
            L("ORDER BY COUNT(*) > 5", "ORDER BY COUNT(*) > 5"),
        ],
        answer: 0,
    },
    {
        id: "left-join",
        tier: "advanced",
        topic: L("LEFT JOIN", "LEFT JOIN"),
        prompt: L(
            "A customer without orders, in this query, appears…",
            "Ein Kunde ohne Bestellungen erscheint in dieser Abfrage …",
        ),
        code: "SELECT c.name, o.id\nFROM customers c LEFT JOIN orders o ON o.customer_id = c.id;",
        options: [
            L("once, with NULL as o.id", "einmal, mit NULL als o.id"),
            L("not at all", "gar nicht"),
            L("once for every order in the table", "einmal pro Bestellung der Tabelle"),
            L("as an error", "als Fehler"),
        ],
        answer: 0,
    },
    {
        id: "group-by",
        tier: "advanced",
        topic: L("GROUP BY", "GROUP BY"),
        prompt: L("What does this return?", "Was liefert das?"),
        code: "SELECT city, COUNT(*) FROM customers GROUP BY city;",
        options: [
            L("One row per city, with its number of customers", "Eine Zeile pro Stadt, mit ihrer Kundenzahl"),
            L("One row per customer", "Eine Zeile pro Kunde"),
            L("One single row with the total", "Eine einzige Zeile mit der Summe"),
            L("An error", "Einen Fehler"),
        ],
        answer: 0,
    },
    {
        id: "coalesce",
        tier: "advanced",
        topic: L("COALESCE", "COALESCE"),
        prompt: L("What does COALESCE(phone, 'none') return?", "Was liefert COALESCE(phone, 'none')?"),
        options: [
            L("phone, or 'none' when phone is NULL", "phone, oder 'none', wenn phone NULL ist"),
            L("Always 'none'", "Immer 'none'"),
            L("NULL when phone is 'none'", "NULL, wenn phone 'none' ist"),
            L("Both values glued together", "Beide Werte aneinandergehängt"),
        ],
        answer: 0,
    },
    {
        id: "row-number",
        tier: "pro",
        topic: L("Window functions", "Fensterfunktionen"),
        prompt: L("What does this column hold?", "Was steht in dieser Spalte?"),
        code: "ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC)",
        options: [
            L("1, 2, 3 … per department, starting again in each one", "1, 2, 3 … pro Abteilung, in jeder neu ab 1"),
            L("One row per department", "Eine Zeile pro Abteilung"),
            L("The total salary of the department", "Die Gehaltssumme der Abteilung"),
            L("The same number for equal salaries", "Dieselbe Zahl bei gleichem Gehalt"),
        ],
        answer: 0,
    },
    {
        id: "cte",
        tier: "pro",
        topic: L("WITH (CTEs)", "WITH (CTEs)"),
        prompt: L("What does WITH big AS (SELECT …) define?", "Was legt WITH big AS (SELECT …) an?"),
        options: [
            L("A named subquery for this one statement", "Eine benannte Unterabfrage nur für diese Anweisung"),
            L("A new permanent table", "Eine neue dauerhafte Tabelle"),
            L("A view saved in the database", "Eine in der Datenbank gespeicherte View"),
            L("An index", "Einen Index"),
        ],
        answer: 0,
    },
    {
        id: "index",
        tier: "pro",
        topic: L("Indexes", "Indizes"),
        prompt: L(
            "What does an index on orders(customer_id) speed up?",
            "Was beschleunigt ein Index auf orders(customer_id)?",
        ),
        options: [
            L("Finding orders by customer_id", "Bestellungen über customer_id finden"),
            L("Inserting new orders", "Neue Bestellungen einfügen"),
            L("Every query on any table", "Jede Abfrage auf jeder Tabelle"),
            L("Dropping the table", "Die Tabelle löschen"),
        ],
        answer: 0,
    },
    {
        id: "rollback",
        tier: "pro",
        topic: L("Transactions", "Transaktionen"),
        prompt: L("After this, the products are…", "Danach sind die Produkte …"),
        code: "BEGIN;\nUPDATE products SET price = price * 2;\nROLLBACK;",
        options: [
            L("exactly as before the BEGIN", "genau wie vor dem BEGIN"),
            L("twice as expensive", "doppelt so teuer"),
            L("half updated", "zur Hälfte geändert"),
            L("locked until the next COMMIT", "bis zum nächsten COMMIT gesperrt"),
        ],
        answer: 0,
    },
    {
        id: "unique",
        tier: "pro",
        topic: L("Constraints", "Constraints"),
        prompt: L(
            "Which constraint stops two accounts with the same e-mail?",
            "Welcher Constraint verhindert zwei Konten mit derselben E-Mail?",
        ),
        options: [L("UNIQUE", "UNIQUE"), L("DEFAULT", "DEFAULT"), L("NOT NULL", "NOT NULL"), L("COLLATE", "COLLATE")],
        answer: 0,
    },
];
