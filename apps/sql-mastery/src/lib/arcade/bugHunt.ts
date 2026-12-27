import type { Localized } from "~/content";

import { draw, type Random } from "./scoring";

/**
 * Bug Hunt: a query with exactly one wrong word, and the player taps it.
 *
 * The bug is written into the query as `{{wrong|right}}` inside one word (words are split at spaces),
 * so the query splits into tappable words with no guessing. Some bugs make SQLite stop with an error;
 * the sneakier ones run fine and return the wrong rows. test/arcade.test.ts runs both versions of
 * every query on the Byte Shop data and checks which of the two it is.
 */

export interface BugPuzzle {
    id: string;
    query: string;
    /** "error": SQLite refuses the query. "logic": it runs, but answers a different question. */
    kind: "error" | "logic";
    /** What the query is meant to do. */
    task: Localized;
    /** Why the word is wrong, shown after the round. */
    why: Localized;
}

export const BUG_PUZZLES: readonly BugPuzzle[] = [
    {
        id: "selct",
        query: "{{SELCT|SELECT}} name, price FROM products;",
        kind: "error",
        task: { en: "Show every product with its price.", de: "Zeige jedes Produkt mit seinem Preis." },
        why: {
            en: "A typo in a keyword: SQLite reads SELCT as an unknown word and stops with a syntax error.",
            de: "Tippfehler im Schlüsselwort: SQLite kennt SELCT nicht und bricht mit einem Syntaxfehler ab.",
        },
    },
    {
        id: "form",
        query: "SELECT name, stock {{FORM|FROM}} products;",
        kind: "error",
        task: { en: "Show every product with its stock.", de: "Zeige jedes Produkt mit seinem Lagerbestand." },
        why: {
            en: "FORM is not FROM. Letter swaps in keywords are among the most common errors.",
            de: "FORM ist nicht FROM. Vertauschte Buchstaben in Schlüsselwörtern sind einer der häufigsten Fehler.",
        },
    },
    {
        id: "equals-null",
        query: "SELECT name FROM customers WHERE email {{=|IS}} NULL;",
        kind: "logic",
        task: { en: "Find the customers without an email address.", de: "Finde die Kunden ohne E-Mail-Adresse." },
        why: {
            en: "Nothing equals NULL, not even NULL, so `= NULL` finds no row at all. Use IS NULL.",
            de: "Nichts ist gleich NULL, nicht einmal NULL. `= NULL` findet deshalb keine einzige Zeile. Richtig ist IS NULL.",
        },
    },
    {
        id: "where-after-group",
        query: "SELECT category, COUNT(*) FROM products GROUP BY category {{WHERE|HAVING}} COUNT(*) > 3;",
        kind: "error",
        task: {
            en: "Show the categories with more than three products.",
            de: "Zeige die Kategorien mit mehr als drei Produkten.",
        },
        why: {
            en: "Groups are filtered with HAVING. WHERE runs before GROUP BY and cannot come after it.",
            de: "Gruppen filtert man mit HAVING. WHERE läuft vor GROUP BY und darf nicht danach stehen.",
        },
    },
    {
        id: "unquoted-text",
        query: "SELECT name FROM products WHERE category = {{Game|'Game'}};",
        kind: "error",
        task: { en: "Show all games.", de: "Zeige alle Spiele." },
        why: {
            en: "Text needs single quotes. Without them SQLite looks for a column called Game.",
            de: "Text braucht einfache Anführungszeichen. Ohne sie sucht SQLite eine Spalte namens Game.",
        },
    },
    {
        id: "desc-cheapest",
        query: "SELECT name, price FROM products ORDER BY price {{DESC|ASC}} LIMIT 3;",
        kind: "logic",
        task: { en: "Show the three cheapest products.", de: "Zeige die drei günstigsten Produkte." },
        why: {
            en: "DESC sorts from high to low, so LIMIT 3 keeps the three most expensive. The cheapest need ASC (the default).",
            de: "DESC sortiert absteigend, LIMIT 3 behält also die drei teuersten. Für die günstigsten braucht es ASC (der Standard).",
        },
    },
    {
        id: "at-least",
        query: "SELECT name FROM products WHERE price {{>|>=}} 20;",
        kind: "logic",
        task: { en: "Show the products that cost at least 20.", de: "Zeige die Produkte, die mindestens 20 kosten." },
        why: {
            en: "“At least 20” includes 20 itself. With > the product at exactly 20.00 goes missing.",
            de: "„Mindestens 20“ schließt die 20 mit ein. Mit > fehlt das Produkt, das genau 20,00 kostet.",
        },
    },
    {
        id: "wrong-key",
        query: "SELECT c.name, o.quantity FROM orders AS o JOIN customers AS c ON c.id = {{o.product_id|o.customer_id}};",
        kind: "logic",
        task: {
            en: "List each order with the customer who placed it.",
            de: "Zeige jede Bestellung mit dem Kunden, der sie aufgegeben hat.",
        },
        why: {
            en: "The join matches customer ids with product ids. It runs, but pairs orders with the wrong people.",
            de: "Der JOIN vergleicht Kunden-IDs mit Produkt-IDs. Das läuft, verbindet die Bestellungen aber mit den falschen Leuten.",
        },
    },
    {
        id: "like-no-wildcard",
        query: "SELECT name FROM customers WHERE name LIKE {{'A'|'A%'}};",
        kind: "logic",
        task: { en: "Find the customers whose name starts with A.", de: "Finde die Kunden, deren Name mit A beginnt." },
        why: {
            en: "Without % the pattern matches only a name that is exactly “A”. 'A%' means A followed by anything.",
            de: "Ohne % passt das Muster nur auf einen Namen, der genau „A“ heißt. 'A%' heißt: A, dann beliebig viel.",
        },
    },
    {
        id: "missing-comma",
        query: "SELECT {{name|name,}} price FROM products;",
        kind: "logic",
        task: { en: "Show the name and the price of every product.", de: "Zeige Name und Preis jedes Produkts." },
        why: {
            en: "Without the comma, price becomes an alias: one column of names, headed “price”.",
            de: "Ohne Komma wird price zum Alias: eine einzige Spalte mit Namen, die „price“ heißt.",
        },
    },
    {
        id: "or-and",
        query: "SELECT name FROM products WHERE stock = 0 {{OR|AND}} category = 'Game';",
        kind: "logic",
        task: { en: "Find the games that are sold out.", de: "Finde die Spiele, die ausverkauft sind." },
        why: {
            en: "OR is happy with either condition and returns every game plus everything sold out. Both must hold: AND.",
            de: "OR reicht eine der Bedingungen, das liefert alle Spiele und alles Ausverkaufte. Beide müssen gelten: AND.",
        },
    },
    {
        id: "group-by-status",
        query: "SELECT customer_id, SUM(quantity) FROM orders GROUP BY {{status|customer_id}};",
        kind: "logic",
        task: {
            en: "How many items did each customer order in total?",
            de: "Wie viele Stück hat jeder Kunde insgesamt bestellt?",
        },
        why: {
            en: "The groups decide what the sum is per. Grouped by status it sums per status and shows a random customer for each.",
            de: "Die Gruppen bestimmen, wofür summiert wird. Nach status gruppiert gibt es eine Summe je Status und dazu einen zufälligen Kunden.",
        },
    },
    {
        id: "order-by-name",
        query: "SELECT name, price FROM products ORDER BY {{name|price}} DESC LIMIT 1;",
        kind: "logic",
        task: { en: "Find the most expensive product.", de: "Finde das teuerste Produkt." },
        why: {
            en: "Sorted by name, LIMIT 1 keeps the last name in the alphabet, not the highest price.",
            de: "Nach Namen sortiert behält LIMIT 1 den letzten Namen im Alphabet, nicht den höchsten Preis.",
        },
    },
    {
        id: "count-column",
        query: "SELECT COUNT({{email|*}}) FROM customers;",
        kind: "logic",
        task: { en: "How many customers are there?", de: "Wie viele Kunden gibt es?" },
        why: {
            en: "COUNT(email) skips rows where email is NULL. COUNT(*) counts every row.",
            de: "COUNT(email) überspringt Zeilen, in denen email NULL ist. COUNT(*) zählt jede Zeile.",
        },
    },
    {
        id: "between-or",
        query: "SELECT name FROM products WHERE price BETWEEN 10 {{OR|AND}} 30;",
        kind: "error",
        task: { en: "Show the products priced from 10 to 30.", de: "Zeige die Produkte mit Preisen von 10 bis 30." },
        why: {
            en: "BETWEEN always goes with AND: BETWEEN 10 AND 30.",
            de: "Zu BETWEEN gehört immer AND: BETWEEN 10 AND 30.",
        },
    },
    {
        id: "missing-from",
        query: "SELECT name, city {{customers|FROM}} customers;",
        kind: "error",
        task: { en: "Show every customer and their city.", de: "Zeige jeden Kunden mit seiner Stadt." },
        why: {
            en: "The FROM is missing. SQLite reads “customers” as an alias for city and then trips over the second one.",
            de: "Das FROM fehlt. SQLite hält das erste „customers“ für einen Alias von city und stolpert dann über das zweite.",
        },
    },
];

const MARKER = /\{\{([^|}]+)\|([^}]+)\}\}/;

export interface BugWord {
    text: string;
    /** The word to tap. */
    bug: boolean;
    /** The correct word, on the bug only. */
    fix?: string;
}

/** The query as words. Spaces separate words; the marker is one word on its own. */
export function bugWords(puzzle: BugPuzzle): BugWord[] {
    const words = puzzle.query.split(" ").filter(Boolean);
    return words.map(word => {
        const match = MARKER.exec(word);
        if (!match) return { text: word, bug: false };
        // Punctuation around the marker (`COUNT({{email|*}});`) belongs to the same word.
        const before = word.slice(0, match.index);
        const after = word.slice(match.index + match[0].length);
        return { text: before + match[1]! + after, bug: true, fix: before + match[2]! + after };
    });
}

/** The query as shown in the round (with the bug) or after it (fixed). */
export function bugQuery(puzzle: BugPuzzle, fixed: boolean): string {
    return puzzle.query.replace(MARKER, (_, wrong: string, right: string) => (fixed ? right : wrong));
}

export function drawBugRounds(random: Random = Math.random, rounds = 6): BugPuzzle[] {
    return draw(BUG_PUZZLES, rounds, random);
}
