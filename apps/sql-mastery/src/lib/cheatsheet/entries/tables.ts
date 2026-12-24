import type { CheatEntry } from "../types";

/** Creating and changing tables, indexes and views. */
export const TABLES: CheatEntry[] = [
    {
        id: "create-table",
        category: "tables",
        name: "CREATE TABLE",
        title: { en: "Create a table", de: "Tabelle anlegen" },
        summary: {
            en: "Names a new table and its columns with their types.",
            de: "Benennt eine neue Tabelle und ihre Spalten mit Typ.",
        },
        syntax: "CREATE TABLE {table} (\n    id INTEGER PRIMARY KEY,\n    {column} {type},\n    {column2} {type}\n);",
        explain: {
            en: "`id INTEGER PRIMARY KEY` gives every row a unique number that SQLite fills in by itself. `IF NOT EXISTS` after `TABLE` skips the command instead of failing when the table is already there.",
            de: "`id INTEGER PRIMARY KEY` gibt jeder Zeile eine eindeutige Nummer, die SQLite selbst vergibt. `IF NOT EXISTS` nach `TABLE` überspringt den Befehl, statt zu scheitern, wenn die Tabelle schon da ist.",
        },
        example:
            "CREATE TABLE wishlist (\n    id INTEGER PRIMARY KEY,\n    customer_id INTEGER NOT NULL,\n    product_id INTEGER NOT NULL,\n    added TEXT DEFAULT CURRENT_DATE\n);\nINSERT INTO wishlist (customer_id, product_id) VALUES (1, 2), (1, 9);\n\nSELECT * FROM wishlist;",
        writes: true,
        related: ["data-types", "constraints", "foreign-key"],
        terms: ["anlegen", "erstellen", "create", "neue tabelle", "new table", "schema"],
    },
    {
        id: "data-types",
        category: "tables",
        name: "INTEGER · REAL · TEXT · BLOB",
        title: { en: "Data types", de: "Datentypen" },
        summary: {
            en: "SQLite knows five storage types: integer, real, text, blob and NULL.",
            de: "SQLite kennt fünf Speicherarten: Ganzzahl, Kommazahl, Text, Blob und NULL.",
        },
        syntax: "{column} INTEGER  -- 42\n{column} REAL     -- 29.99\n{column} TEXT     -- 'Berlin', '2026-03-02'\n{column} BLOB     -- {note.bytes}",
        explain: {
            en: "A column's type is only a preference: SQLite converts where it can (`'5'` into an `INTEGER` column becomes 5) and otherwise stores what it gets. Names like `VARCHAR(50)` or `DECIMAL` are accepted and mapped to these. Dates are `TEXT`, booleans are `INTEGER` 0 and 1.",
            de: "Der Typ einer Spalte ist nur ein Wunsch: SQLite wandelt um, wo es geht (`'5'` in einer `INTEGER`-Spalte wird 5), und speichert sonst, was kommt. Namen wie `VARCHAR(50)` oder `DECIMAL` werden akzeptiert und auf diese abgebildet. Daten sind `TEXT`, Wahrheitswerte `INTEGER` 0 und 1.",
        },
        tip: {
            en: "`STRICT` after the closing bracket of `CREATE TABLE` makes SQLite refuse values of the wrong type, like other databases do.",
            de: "`STRICT` nach der schließenden Klammer von `CREATE TABLE` lässt SQLite falsche Typen ablehnen, wie andere Datenbanken es tun.",
        },
        example:
            "CREATE TABLE type_demo (n INTEGER, x REAL, t TEXT);\nINSERT INTO type_demo VALUES ('5', 2, 3.5);\n\nSELECT n, TYPEOF(n), x, TYPEOF(x), t, TYPEOF(t) FROM type_demo;",
        writes: true,
        related: ["typeof", "cast", "create-table"],
        terms: ["typen", "datentyp", "varchar", "int", "float", "decimal", "boolean", "date", "affinity", "strict"],
    },
    {
        id: "constraints",
        category: "tables",
        name: "NOT NULL · UNIQUE · DEFAULT · CHECK",
        title: { en: "Rules for columns", de: "Regeln für Spalten" },
        summary: {
            en: "Constraints stop bad data at the door.",
            de: "Constraints halten schlechte Daten draußen.",
        },
        syntax: "{column} {type} NOT NULL\n{column} {type} UNIQUE\n{column} {type} DEFAULT {value}\n{column} {type} CHECK ({condition})",
        explain: {
            en: "`NOT NULL` requires a value, `UNIQUE` forbids repeats, `DEFAULT` fills in a value when none is given, `CHECK` refuses rows that break a condition. An `INSERT` that breaks a rule fails with an error and changes nothing.",
            de: "`NOT NULL` verlangt einen Wert, `UNIQUE` verbietet Wiederholungen, `DEFAULT` setzt einen Wert ein, wenn keiner kommt, `CHECK` lehnt Zeilen ab, die eine Bedingung verletzen. Ein `INSERT`, das eine Regel bricht, scheitert mit Fehler und ändert nichts.",
        },
        example:
            "CREATE TABLE coupons (\n    code TEXT PRIMARY KEY,\n    percent INTEGER NOT NULL CHECK (percent BETWEEN 1 AND 50),\n    active INTEGER DEFAULT 1\n);\nINSERT INTO coupons (code, percent) VALUES ('SPRING10', 10);\n\nSELECT * FROM coupons;",
        writes: true,
        related: ["create-table", "upsert", "foreign-key"],
        terms: [
            "constraint",
            "regel",
            "einschränkung",
            "pflichtfeld",
            "eindeutig",
            "standardwert",
            "check",
            "primary key",
            "primärschlüssel",
        ],
    },
    {
        id: "foreign-key",
        category: "tables",
        name: "REFERENCES",
        title: { en: "Link tables (foreign key)", de: "Tabellen verknüpfen (Fremdschlüssel)" },
        summary: {
            en: "Says that a column points at the key of another table.",
            de: "Sagt, dass eine Spalte auf den Schlüssel einer anderen Tabelle zeigt.",
        },
        syntax: "{column} INTEGER REFERENCES {table2} (id)",
        explain: {
            en: "`orders.customer_id REFERENCES customers (id)` documents the link that joins follow. Where foreign keys are switched on, the database also refuses orders for customers that do not exist, and `ON DELETE CASCADE` deletes a customer's orders with the customer.",
            de: "`orders.customer_id REFERENCES customers (id)` hält die Verbindung fest, der Joins folgen. Wo Fremdschlüssel eingeschaltet sind, lehnt die Datenbank auch Bestellungen für Kunden ab, die es nicht gibt, und `ON DELETE CASCADE` löscht die Bestellungen einer Kundin mit ihr zusammen.",
        },
        tip: {
            en: "SQLite only enforces foreign keys after `PRAGMA foreign_keys = ON`, which SQL Mastery's sandbox does not allow. Here the link is a promise, not a rule.",
            de: "SQLite prüft Fremdschlüssel erst nach `PRAGMA foreign_keys = ON`, und das erlaubt die Sandbox von SQL Mastery nicht. Hier ist die Verknüpfung ein Versprechen, keine Regel.",
        },
        example:
            'SELECT "table" AS points_to, "from" AS column, "to" AS key\nFROM pragma_foreign_key_list(\'orders\');',
        related: ["inner-join", "constraints", "schema"],
        terms: ["fremdschlüssel", "foreign key", "verknüpfung", "beziehung", "relation", "cascade", "fk"],
    },
    {
        id: "alter-table",
        category: "tables",
        name: "ALTER TABLE",
        title: { en: "Change a table", de: "Tabelle ändern" },
        summary: {
            en: "Adds, renames or drops a column, or renames the table.",
            de: "Fügt eine Spalte hinzu, benennt sie um oder löscht sie, oder benennt die Tabelle um.",
        },
        syntax: "ALTER TABLE {table} ADD COLUMN {column} {type};\nALTER TABLE {table} RENAME COLUMN {column} TO {name};\nALTER TABLE {table} DROP COLUMN {column};\nALTER TABLE {table} RENAME TO {name};",
        explain: {
            en: "A new column is NULL (or its `DEFAULT`) in every existing row. SQLite cannot change a column's type in place; for that, build a new table, copy the data over and swap them.",
            de: "Eine neue Spalte ist in allen bestehenden Zeilen NULL (oder ihr `DEFAULT`). Den Typ einer Spalte kann SQLite nicht direkt ändern; dafür eine neue Tabelle bauen, die Daten rüberkopieren und tauschen.",
        },
        example:
            "ALTER TABLE customers ADD COLUMN newsletter INTEGER DEFAULT 0;\nUPDATE customers SET newsletter = 1 WHERE email LIKE '%example.com';\n\nSELECT name, email, newsletter FROM customers;",
        writes: true,
        related: ["create-table", "drop-table"],
        terms: ["ändern", "spalte hinzufügen", "add column", "umbenennen", "rename", "drop column", "spalte löschen"],
    },
    {
        id: "drop-table",
        category: "tables",
        name: "DROP TABLE",
        title: { en: "Delete a table", de: "Tabelle löschen" },
        summary: {
            en: "Removes a table with all its rows.",
            de: "Entfernt eine Tabelle mit all ihren Zeilen.",
        },
        syntax: "DROP TABLE {table};\nDROP TABLE IF EXISTS {table};",
        explain: {
            en: "Gone is gone: structure and data disappear. `IF EXISTS` avoids the error when the table is not there. `DROP VIEW` and `DROP INDEX` work the same way.",
            de: "Weg ist weg: Aufbau und Daten verschwinden. `IF EXISTS` vermeidet den Fehler, wenn die Tabelle nicht da ist. `DROP VIEW` und `DROP INDEX` gehen genauso.",
        },
        example:
            "CREATE TABLE scratch (note TEXT);\nDROP TABLE IF EXISTS scratch;\n\nSELECT name FROM sqlite_schema WHERE type = 'table';",
        writes: true,
        related: ["delete", "create-table"],
        terms: ["löschen", "drop", "entfernen", "tabelle löschen", "truncate"],
    },
    {
        id: "create-index",
        category: "tables",
        name: "CREATE INDEX",
        title: { en: "Make searches fast", de: "Suchen schnell machen" },
        summary: {
            en: "An index is a sorted register for a column, like the one at the back of a book.",
            de: "Ein Index ist ein sortiertes Register für eine Spalte, wie hinten in einem Buch.",
        },
        syntax: "CREATE INDEX {name} ON {table} ({column});\nCREATE UNIQUE INDEX {name} ON {table} ({column});\nEXPLAIN QUERY PLAN {query};",
        explain: {
            en: "Without an index SQLite reads every row (`SCAN`); with one it jumps straight to the right rows (`SEARCH`). Worth it for columns you often filter, join or sort by. `EXPLAIN QUERY PLAN` shows which way SQLite takes.",
            de: "Ohne Index liest SQLite jede Zeile (`SCAN`); mit Index springt es direkt zu den passenden (`SEARCH`). Lohnt sich für Spalten, nach denen du oft filterst, verbindest oder sortierst. `EXPLAIN QUERY PLAN` zeigt, welchen Weg SQLite nimmt.",
        },
        example:
            "CREATE INDEX orders_by_customer ON orders (customer_id);\n\nEXPLAIN QUERY PLAN\nSELECT * FROM orders WHERE customer_id = 3;",
        writes: true,
        related: ["explain", "constraints"],
        terms: ["index", "schnell", "performance", "geschwindigkeit", "speed", "explain", "query plan"],
    },
    {
        id: "create-view",
        category: "tables",
        name: "CREATE VIEW",
        title: { en: "Save a query as a view", de: "Abfrage als Sicht speichern" },
        summary: {
            en: "A stored query you can select from like a table.",
            de: "Eine gespeicherte Abfrage, aus der du wie aus einer Tabelle lesen kannst.",
        },
        syntax: "CREATE VIEW {name} AS\nSELECT …;",
        explain: {
            en: "A view stores no data, only the query. Every time you read it, it runs again on the current data. Good for a join you need over and over.",
            de: "Eine Sicht speichert keine Daten, nur die Abfrage. Bei jedem Lesen läuft sie neu auf den aktuellen Daten. Gut für einen Join, den du immer wieder brauchst.",
        },
        example:
            "CREATE VIEW order_overview AS\nSELECT o.id, o.ordered_at, o.status, c.name AS customer\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id;\n\nSELECT * FROM order_overview WHERE status = 'pending';",
        writes: true,
        related: ["with", "create-table-as"],
        terms: ["view", "sicht", "ansicht", "gespeicherte abfrage", "saved query", "virtuelle tabelle", "görünüm"],
    },
    {
        id: "create-trigger",
        category: "tables",
        name: "CREATE TRIGGER",
        title: { en: "Run SQL when data changes", de: "SQL bei Änderungen ausführen" },
        summary: {
            en: "Statements the database runs by itself on every `INSERT`, `UPDATE` or `DELETE`.",
            de: "Anweisungen, die die Datenbank bei jedem `INSERT`, `UPDATE` oder `DELETE` von selbst ausführt.",
        },
        syntax: "CREATE TRIGGER {name}\nAFTER UPDATE OF {column} ON {table}\nBEGIN\n    {statements};\nEND;",
        explain: {
            en: "A trigger fires `BEFORE` or `AFTER` a change, once for every changed row. Inside it, `NEW` is the row after the change and `OLD` the row before. Good for logs and for values that must always follow other data.",
            de: "Ein Trigger läuft `BEFORE` oder `AFTER` einer Änderung, einmal für jede geänderte Zeile. Darin ist `NEW` die Zeile nach der Änderung und `OLD` die Zeile davor. Gut für Protokolle und für Werte, die immer anderen Daten folgen müssen.",
        },
        tip: {
            en: "A trigger runs for every app that writes to the table, also the ones that forget the rule. That is its strength, and why a forgotten trigger surprises people.",
            de: "Ein Trigger läuft für jede Anwendung, die in die Tabelle schreibt, auch für die, die die Regel vergessen. Das ist seine Stärke, und deshalb überrascht ein vergessener Trigger.",
        },
        example:
            "CREATE TABLE price_log (product_id INTEGER, old_price REAL, new_price REAL);\n\nCREATE TRIGGER log_price AFTER UPDATE OF price ON products\nBEGIN\n    INSERT INTO price_log VALUES (OLD.id, OLD.price, NEW.price);\nEND;\n\nUPDATE products SET price = price * 1.1 WHERE id = 1;\nSELECT * FROM price_log;",
        writes: true,
        related: ["create-view", "constraints"],
        terms: ["trigger", "auslöser", "on update", "audit", "protokoll", "new", "old"],
    },
    {
        id: "create-table-as",
        category: "tables",
        name: "CREATE TABLE … AS SELECT",
        title: { en: "A new table from a query", de: "Neue Tabelle aus einer Abfrage" },
        summary: {
            en: "Creates a table and fills it with a query's result in one step.",
            de: "Legt eine Tabelle an und füllt sie in einem Schritt mit dem Ergebnis einer Abfrage.",
        },
        syntax: "CREATE TABLE {name} AS\nSELECT {columns} FROM {table} WHERE {condition};",
        explain: {
            en: "Unlike a view, this is a copy: later changes to the source do not show up. Column names come from the query; keys and constraints are not copied.",
            de: "Anders als eine Sicht ist das eine Kopie: Spätere Änderungen an der Quelle tauchen nicht auf. Die Spaltennamen kommen aus der Abfrage; Schlüssel und Constraints werden nicht kopiert.",
        },
        example:
            "CREATE TABLE sold_out AS\nSELECT id, name, category FROM products WHERE stock = 0;\n\nSELECT * FROM sold_out;",
        writes: true,
        related: ["create-view", "insert-select"],
        terms: ["kopie", "copy", "select into", "ctas", "backup", "sicherung"],
    },
    {
        id: "schema",
        category: "tables",
        name: "sqlite_schema · PRAGMA table_info",
        title: { en: "Which tables and columns exist?", de: "Welche Tabellen und Spalten gibt es?" },
        summary: {
            en: "Read the database's own description of itself.",
            de: "Die Beschreibung lesen, die die Datenbank von sich selbst führt.",
        },
        syntax: "SELECT name FROM sqlite_schema WHERE type = 'table';\nSELECT * FROM pragma_table_info('{table}');",
        explain: {
            en: "`sqlite_schema` lists every table, index and view with the SQL that created it. `pragma_table_info` lists a table's columns with type, `NOT NULL` and key. In the editor, `.tables` and `.schema` show the same in short.",
            de: "`sqlite_schema` listet jede Tabelle, jeden Index und jede Sicht mit dem SQL, das sie angelegt hat. `pragma_table_info` listet die Spalten einer Tabelle mit Typ, `NOT NULL` und Schlüssel. Im Editor zeigen `.tables` und `.schema` dasselbe in kurz.",
        },
        example: "SELECT name, pk, type, \"notnull\"\nFROM pragma_table_info('products');",
        related: ["create-table", "foreign-key"],
        terms: [
            "schema",
            "tabellen",
            "spalten",
            "describe",
            "show tables",
            "information_schema",
            ".tables",
            ".schema",
            "struktur",
        ],
    },
    {
        id: "explain",
        category: "tables",
        name: "EXPLAIN QUERY PLAN",
        title: { en: "How SQLite runs a query", de: "Wie SQLite eine Abfrage ausführt" },
        summary: {
            en: "Shows the plan: which tables are scanned, which index is used.",
            de: "Zeigt den Plan: welche Tabellen durchsucht werden, welcher Index genutzt wird.",
        },
        syntax: "EXPLAIN QUERY PLAN {query};",
        explain: {
            en: "`SCAN` means SQLite reads the whole table, `SEARCH … USING INDEX` that it jumps straight to the rows. If a slow query shows `SCAN` on a big table, an index on the filtered column usually helps.",
            de: "`SCAN` heißt, SQLite liest die ganze Tabelle, `SEARCH … USING INDEX`, dass es direkt zu den Zeilen springt. Zeigt eine langsame Abfrage `SCAN` auf einer großen Tabelle, hilft meist ein Index auf der gefilterten Spalte.",
        },
        example:
            "EXPLAIN QUERY PLAN\nSELECT c.name, o.ordered_at\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nWHERE o.status = 'pending';",
        related: ["create-index"],
        terms: ["explain", "plan", "performance", "langsam", "slow", "optimieren", "optimize"],
    },
];
