import type { CheatEntry } from "../types";

/** Changing data: INSERT, UPDATE, DELETE and friends. Each example ends with a SELECT that shows the effect. */
export const CHANGE: CheatEntry[] = [
    {
        id: "insert",
        category: "change",
        name: "INSERT INTO … VALUES",
        title: { en: "Add a row", de: "Eine Zeile einfügen" },
        summary: {
            en: "Adds new rows; columns and values in the same order.",
            de: "Fügt neue Zeilen ein; Spalten und Werte in derselben Reihenfolge.",
        },
        syntax: "INSERT INTO {table} ({column}, {column2})\nVALUES ({value}, {value2});",
        explain: {
            en: "Name the columns, then the values. Leave out the `id` and SQLite picks the next free number. Columns you skip get their default or NULL. Several rows: separate the brackets with commas, `VALUES (…), (…)`.",
            de: "Erst die Spalten nennen, dann die Werte. Lässt du die `id` weg, nimmt SQLite die nächste freie Nummer. Ausgelassene Spalten bekommen ihren Standardwert oder NULL. Mehrere Zeilen: Klammern mit Kommas trennen, `VALUES (…), (…)`.",
        },
        example:
            "INSERT INTO customers (name, city, joined)\nVALUES ('Mira Costa', 'Berlin', '2026-03-02'),\n       ('Oskar Lund', 'Kiel', '2026-03-02');\n\nSELECT * FROM customers ORDER BY id DESC LIMIT 3;",
        writes: true,
        related: ["insert-select", "returning", "upsert"],
        terms: ["einfügen", "hinzufügen", "add", "neu", "new row", "anlegen", "डालना"],
    },
    {
        id: "insert-select",
        category: "change",
        name: "INSERT INTO … SELECT",
        title: { en: "Insert the result of a query", de: "Das Ergebnis einer Abfrage einfügen" },
        summary: {
            en: "Copies rows from a query into a table in one go.",
            de: "Kopiert Zeilen aus einer Abfrage auf einen Schlag in eine Tabelle.",
        },
        syntax: "INSERT INTO {table} ({columns})\nSELECT {columns} FROM {table2} WHERE {condition};",
        explain: {
            en: "Instead of `VALUES`, a `SELECT` supplies the rows. Its columns must match the list in number and order. Good for archiving, copying or deriving data.",
            de: "Statt `VALUES` liefert ein `SELECT` die Zeilen. Seine Spalten müssen in Anzahl und Reihenfolge zur Liste passen. Gut zum Archivieren, Kopieren oder Ableiten von Daten.",
        },
        example:
            "INSERT INTO products (name, category, price, stock, released)\nSELECT name || ' (used)', category, ROUND(price * 0.6, 2), 1, released\nFROM products\nWHERE category = 'Console';\n\nSELECT name, price, stock FROM products WHERE name LIKE '%(used)';",
        writes: true,
        related: ["insert", "create-table-as"],
        terms: ["kopieren", "copy", "archivieren", "archive", "insert select"],
    },
    {
        id: "update",
        category: "change",
        name: "UPDATE … SET",
        title: { en: "Change rows", de: "Zeilen ändern" },
        summary: {
            en: "Sets new values in every row that matches the `WHERE`.",
            de: "Setzt neue Werte in jeder Zeile, auf die das `WHERE` passt.",
        },
        syntax: "UPDATE {table}\nSET {column} = {value}, {column2} = {value2}\nWHERE {condition};",
        explain: {
            en: "The new value may use the old one: `SET price = price * 0.9`. Without `WHERE` every row of the table changes. Run the `WHERE` as a `SELECT` first to see which rows you will hit.",
            de: "Der neue Wert darf den alten benutzen: `SET price = price * 0.9`. Ohne `WHERE` ändert sich jede Zeile der Tabelle. Probier das `WHERE` erst als `SELECT` aus, dann siehst du, welche Zeilen du triffst.",
        },
        tip: {
            en: "No `WHERE`, no mercy: `UPDATE products SET price = 0` changes all products. In the playground, the reset button brings them back.",
            de: "Kein `WHERE`, keine Gnade: `UPDATE products SET price = 0` ändert alle Produkte. In der Spielwiese holt der Zurücksetzen-Knopf sie wieder.",
        },
        example:
            "UPDATE products\nSET price = ROUND(price * 0.9, 2)\nWHERE category = 'Game';\n\nSELECT name, price FROM products WHERE category = 'Game';",
        writes: true,
        related: ["delete", "transaction", "returning"],
        terms: ["ändern", "aktualisieren", "change", "modify", "set", "bearbeiten", "به‌روزرسانی", "अपडेट"],
    },
    {
        id: "delete",
        category: "change",
        name: "DELETE FROM",
        title: { en: "Delete rows", de: "Zeilen löschen" },
        summary: {
            en: "Removes every row that matches the `WHERE`.",
            de: "Entfernt jede Zeile, auf die das `WHERE` passt.",
        },
        syntax: "DELETE FROM {table}\nWHERE {condition};",
        explain: {
            en: "Without `WHERE` the table is empty afterwards, but still exists (that is `DROP TABLE`'s job). There is no undo outside a transaction.",
            de: "Ohne `WHERE` ist die Tabelle danach leer, aber noch da (das macht erst `DROP TABLE`). Rückgängig machen geht nur in einer Transaktion.",
        },
        example:
            "DELETE FROM orders\nWHERE status = 'cancelled';\n\nSELECT status, COUNT(*) AS orders FROM orders GROUP BY status;",
        writes: true,
        related: ["update", "transaction", "drop-table"],
        terms: ["löschen", "entfernen", "remove", "delete", "truncate", "پاک کردن"],
    },
    {
        id: "upsert",
        category: "change",
        name: "ON CONFLICT DO UPDATE",
        title: { en: "Insert or update (upsert)", de: "Einfügen oder ändern (Upsert)" },
        summary: {
            en: "Inserts a row, or updates the existing one if the key is taken.",
            de: "Fügt eine Zeile ein oder ändert die vorhandene, wenn der Schlüssel schon vergeben ist.",
        },
        syntax: "INSERT INTO {table} ({columns}) VALUES ({values})\nON CONFLICT ({column}) DO UPDATE SET {column} = excluded.{column};",
        explain: {
            en: "The conflict column must be a primary key or `UNIQUE`. `excluded` is the row you tried to insert, the table name the row that is already there. `DO NOTHING` skips the insert silently.",
            de: "Die Konfliktspalte muss ein Primärschlüssel oder `UNIQUE` sein. `excluded` ist die Zeile, die du einfügen wolltest, der Tabellenname die, die schon da ist. `DO NOTHING` lässt das Einfügen still aus.",
        },
        example:
            "INSERT INTO products (id, name, category, price, stock)\nVALUES (7, 'Memory Card', 'Accessory', 9.99, 10)\nON CONFLICT (id) DO UPDATE SET stock = products.stock + excluded.stock;\n\nSELECT id, name, stock FROM products WHERE id = 7;",
        writes: true,
        related: ["insert-or", "constraints"],
        terms: ["upsert", "merge", "on duplicate key", "konflikt", "conflict", "einfügen oder ändern"],
    },
    {
        id: "insert-or",
        category: "change",
        name: "INSERT OR IGNORE · OR REPLACE",
        title: { en: "What to do on a conflict", de: "Was bei einem Konflikt passiert" },
        summary: {
            en: "SQLite's short forms: skip the row, or replace the old one.",
            de: "SQLites Kurzformen: die Zeile auslassen oder die alte ersetzen.",
        },
        syntax: "INSERT OR IGNORE INTO {table} …\nINSERT OR REPLACE INTO {table} …",
        explain: {
            en: "`OR IGNORE` drops rows that would break a key, without an error. `OR REPLACE` deletes the old row and inserts the new one, so columns you do not name become NULL or their default. That is the difference to an upsert.",
            de: "`OR IGNORE` verwirft Zeilen, die einen Schlüssel verletzen würden, ohne Fehler. `OR REPLACE` löscht die alte Zeile und fügt die neue ein, nicht genannte Spalten werden also NULL oder Standardwert. Das ist der Unterschied zum Upsert.",
        },
        example:
            "INSERT OR IGNORE INTO customers (id, name, joined)\nVALUES (1, 'Somebody Else', '2026-03-02'),\n       (99, 'New Customer', '2026-03-02');\n\nSELECT id, name FROM customers WHERE id IN (1, 99);",
        writes: true,
        related: ["upsert", "insert"],
        terms: ["ignore", "replace", "ersetzen", "ignorieren", "konflikt", "insert ignore"],
    },
    {
        id: "returning",
        category: "change",
        name: "RETURNING",
        title: { en: "See what you changed", de: "Sehen, was du geändert hast" },
        summary: {
            en: "`INSERT`, `UPDATE` and `DELETE` return the rows they touched.",
            de: "`INSERT`, `UPDATE` und `DELETE` geben die Zeilen zurück, die sie berührt haben.",
        },
        syntax: "UPDATE {table} SET {column} = {value} WHERE {condition}\nRETURNING {columns};",
        explain: {
            en: "Saves a second query: you get the new id after an insert, or the new prices after an update, straight away. `RETURNING *` returns all columns.",
            de: "Spart eine zweite Abfrage: Du bekommst die neue id nach einem Insert oder die neuen Preise nach einem Update sofort. `RETURNING *` liefert alle Spalten.",
        },
        example: "UPDATE products\nSET stock = stock + 5\nWHERE stock = 0\nRETURNING id, name, stock;",
        writes: true,
        related: ["insert", "update", "delete"],
        terms: ["returning", "output", "zurückgeben", "neue id", "last insert id"],
    },
    {
        id: "transaction",
        category: "change",
        name: "BEGIN · COMMIT · ROLLBACK",
        title: { en: "All or nothing", de: "Alles oder nichts" },
        summary: {
            en: "Groups changes so that they all count, or none of them.",
            de: "Bündelt Änderungen, sodass alle gelten oder keine.",
        },
        syntax: "BEGIN;\n    {statements}\nCOMMIT;   -- {note.keep}\nROLLBACK; -- {note.undo}",
        explain: {
            en: "After `BEGIN`, changes are only provisional. `COMMIT` makes them permanent, `ROLLBACK` throws them all away, as if nothing happened. The classic case is a transfer: take from one account and add to another, never just one of the two.",
            de: "Nach `BEGIN` sind Änderungen nur vorläufig. `COMMIT` macht sie dauerhaft, `ROLLBACK` wirft alle weg, als wäre nichts passiert. Der Klassiker ist eine Überweisung: von einem Konto abbuchen und auf ein anderes buchen, nie nur eins von beiden.",
        },
        example:
            "BEGIN;\nDELETE FROM products;\nSELECT COUNT(*) AS products_inside FROM products;\nROLLBACK;\n\nSELECT COUNT(*) AS products_after_rollback FROM products;",
        writes: true,
        related: ["update", "delete"],
        terms: ["transaktion", "transaction", "commit", "rollback", "rückgängig", "undo", "atomar"],
    },
];
