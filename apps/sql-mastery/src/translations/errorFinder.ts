import { L, pairTexts, same, type Localized } from "@mastery/i18n/text";

/**
 * Strings of the error finder (/errors/), kept in their own file like every feature module. They are
 * read through `useErrorText` (components/errors/useErrorText.ts) and not through the app's typed
 * `t`, so the file touches neither en.ts nor de.ts. Written as an English and a German table each,
 * and paired into texts, so the catalogs of the other languages list every line. Inline code is
 * marked with backticks and shown by RichText. test/errorFinder.test.ts keeps all languages in step.
 */

/** The prose of one entry. `title` names the problem, `summary` is the line in the list. */
interface EntryProse<Text> {
    title: Text;
    summary: Text;
    /** Why it happens. */
    cause: Text;
    /** What to do instead. */
    fix: Text;
}

export type EntryText = EntryProse<Localized>;

const ui = {
    en: {
        "finder.nav": "Error finder",
        "finder.tab": "errors",
        "finder.title": "Help, my SQL does not work",
        "finder.lead":
            "Paste the message SQLite gave you, or describe what went wrong. You get the cause, a fix, and a level that trains it. Every message here was produced by real SQLite.",
        "finder.search.label": "Search for an error message or a problem",
        "finder.search.placeholder": "Paste an error or describe the problem",
        "finder.search.clear": "Clear search",
        "finder.search.try": "Try:",
        "finder.search.none": "Nothing found for “{query}”. Try a word from the message, or browse the list.",
        "finder.search.count": "{count} matches",
        "finder.search.one": "1 match",
        "finder.browse": "All entries",
        "finder.count": "{count} errors and traps",

        "finder.cat.names": "Names and quotes",
        "finder.cat.syntax": "Syntax",
        "finder.cat.joins": "Joins and subqueries",
        "finder.cat.groups": "Aggregates and groups",
        "finder.cat.nulls": "NULL, types and traps",
        "finder.cat.writes": "Changing data",
        "finder.cat.dialects": "Coming from another database",

        "finder.kind.error": "Error message",
        "finder.kind.silent": "No error, wrong result",

        "finder.detail.back": "All errors",
        "finder.detail.says": "SQLite says",
        "finder.detail.does": "SQLite runs it and returns",
        "finder.detail.why": "Why it happens",
        "finder.detail.fix": "How to fix it",
        "finder.detail.failing": "What you wrote",
        "finder.detail.fixed": "What works",
        "finder.detail.practice": "Practise it",
        "finder.detail.practiceLevel": "Level {code}: {title}",
        "finder.detail.practiceText": "This level makes you write the fix yourself.",
        "finder.detail.playground": "Try it in the playground",
        "finder.detail.playgroundText": "No level trains this one, but you can reproduce it on the Byte Shop data.",
        "finder.detail.tryBad": "Run it yourself",
        "finder.detail.tryGood": "Open the fix",
        "finder.detail.related": "Often next",
        "finder.detail.missing": "Not the error you have? Tell us the message.",
        "finder.detail.prefix": "SQLite:",

        "finder.outcome.value": "one value: {value}",
        "finder.outcome.rows": "{rows} rows, {cols} columns",
        "finder.outcome.rowsOneCol": "{rows} rows, 1 column",
        "finder.outcome.noRows": "no rows",
        "finder.outcome.oneRow": "1 row, {cols} columns",
        "finder.outcome.changes": "{count} rows changed",
        "finder.outcome.oneChange": "1 row changed",

        "finder.console.explain": "Explain this error",
    },
    de: {
        "finder.nav": "Fehlerfinder",
        "finder.tab": "errors",
        "finder.title": "Hilfe, mein SQL geht nicht",
        "finder.lead":
            "Füge die Meldung ein, die SQLite dir gegeben hat, oder beschreibe, was schiefgeht. Du bekommst die Ursache, eine Lösung und ein Level, das es trainiert. Jede Meldung hier stammt von echtem SQLite.",
        "finder.search.label": "Nach einer Fehlermeldung oder einem Problem suchen",
        "finder.search.placeholder": "Fehlermeldung einfügen oder Problem beschreiben",
        "finder.search.clear": "Suche löschen",
        "finder.search.try": "Probier:",
        "finder.search.none":
            "Nichts gefunden für „{query}“. Versuch ein Wort aus der Meldung oder stöbere in der Liste.",
        "finder.search.count": "{count} Treffer",
        "finder.search.one": "1 Treffer",
        "finder.browse": "Alle Einträge",
        "finder.count": "{count} Fehler und Fallen",

        "finder.cat.names": "Namen und Anführungszeichen",
        "finder.cat.syntax": "Syntax",
        "finder.cat.joins": "Joins und Unterabfragen",
        "finder.cat.groups": "Aggregate und Gruppen",
        "finder.cat.nulls": "NULL, Typen und Fallen",
        "finder.cat.writes": "Daten ändern",
        "finder.cat.dialects": "Von einer anderen Datenbank",

        "finder.kind.error": "Fehlermeldung",
        "finder.kind.silent": "Kein Fehler, falsches Ergebnis",

        "finder.detail.back": "Alle Fehler",
        "finder.detail.says": "SQLite sagt",
        "finder.detail.does": "SQLite führt es aus und liefert",
        "finder.detail.why": "Warum das passiert",
        "finder.detail.fix": "So behebst du es",
        "finder.detail.failing": "Das hast du geschrieben",
        "finder.detail.fixed": "Das funktioniert",
        "finder.detail.practice": "Üben",
        "finder.detail.practiceLevel": "Level {code}: {title}",
        "finder.detail.practiceText": "In diesem Level schreibst du die Lösung selbst.",
        "finder.detail.playground": "In der Spielwiese ausprobieren",
        "finder.detail.playgroundText":
            "Kein Level trainiert das, aber du kannst es mit den Daten des Byte Shops nachstellen.",
        "finder.detail.tryBad": "Selbst ausführen",
        "finder.detail.tryGood": "Lösung öffnen",
        "finder.detail.related": "Oft als Nächstes",
        "finder.detail.missing": "Nicht dein Fehler? Schick uns die Meldung.",
        "finder.detail.prefix": "SQLite:",

        "finder.outcome.value": "ein Wert: {value}",
        "finder.outcome.rows": "{rows} Zeilen, {cols} Spalten",
        "finder.outcome.rowsOneCol": "{rows} Zeilen, 1 Spalte",
        "finder.outcome.noRows": "keine Zeilen",
        "finder.outcome.oneRow": "1 Zeile, {cols} Spalten",
        "finder.outcome.changes": "{count} Zeilen geändert",
        "finder.outcome.oneChange": "1 Zeile geändert",

        "finder.console.explain": "Fehler erklären",
    },
} satisfies Record<"en" | "de", Record<string, string>>;

export type FinderKey = keyof (typeof ui)["en"] | "finder.kind.errorShort" | "finder.kind.silentShort";
export const FINDER_UI: Readonly<Record<FinderKey, Localized>> = {
    ...pairTexts(ui.en, ui.de),
    "finder.kind.errorShort": L("error", "Fehler", "badge: SQLite stops with an error message"),
    "finder.kind.silentShort": L("silent", "still", "badge: no error message, but a wrong result"),
};

/** The page's title and description for search engines, which read the static English export. */
export const FINDER_META = {
    title: "SQL error finder · SQL Mastery",
    description:
        "Paste a SQLite error message such as “no such column” or “ambiguous column name” and see why it happens, how to fix it, and where to practise.",
};

/** Searches to try: three messages as SQLite prints them, and one said in words. */
export const FINDER_EXAMPLES: readonly Localized[] = [
    same("no such column: nam"),
    same("ambiguous column name: id"),
    L("WHERE = NULL finds nothing", "WHERE = NULL findet nichts"),
    same("misuse of aggregate function COUNT()"),
];

const e = (en: EntryProse<string>, de: EntryProse<string>): EntryText => pairTexts(en, de);

export const ERROR_TEXT: Record<string, EntryText> = {
    "no-such-column": e(
        {
            title: "A column does not exist",
            summary: "SQLite cannot find the column you named. Usually a typo.",
            cause: "The name after `SELECT`, `WHERE` or `ORDER BY` is not a column of the table. Names must match exactly: `nam` is not `name`, and `product_name` is not either.",
            fix: "Look at the real column names (open the table view, or run `PRAGMA table_info(products);`) and fix the spelling.",
        },
        {
            title: "Eine Spalte gibt es nicht",
            summary: "SQLite findet die Spalte nicht, die du genannt hast. Meist ein Tippfehler.",
            cause: "Der Name hinter `SELECT`, `WHERE` oder `ORDER BY` ist keine Spalte der Tabelle. Namen müssen genau stimmen: `nam` ist nicht `name`, und `product_name` auch nicht.",
            fix: "Sieh dir die echten Spaltennamen an (Tabellenansicht oder `PRAGMA table_info(products);`) und korrigiere die Schreibweise.",
        },
    ),
    "unquoted-text": e(
        {
            title: "Text without quotes",
            summary: "A word that should be text is read as a column name.",
            cause: "Without quotes SQLite takes `Game` for the name of a column. There is no such column, so it stops.",
            fix: "Put text in single quotes: `category = 'Game'`.",
        },
        {
            title: "Text ohne Anführungszeichen",
            summary: "Ein Wort, das Text sein soll, wird als Spaltenname gelesen.",
            cause: "Ohne Anführungszeichen hält SQLite `Game` für den Namen einer Spalte. Die gibt es nicht, also bricht es ab.",
            fix: "Setze Text in einfache Anführungszeichen: `category = 'Game'`.",
        },
    ),
    "double-quoted-text": e(
        {
            title: "Text in double quotes",
            summary: "Double quotes mean a name in SQL, single quotes mean text.",
            cause: 'In standard SQL `"Game"` is an identifier, like a column name. Some databases let it pass as text; this SQLite does not, and even suggests the fix.',
            fix: "Use single quotes for text: `'Game'`. Keep double quotes for names with spaces, such as `\"order date\"`.",
        },
        {
            title: "Text in doppelten Anführungszeichen",
            summary: "Doppelte Anführungszeichen bedeuten einen Namen, einfache bedeuten Text.",
            cause: 'In Standard-SQL ist `"Game"` ein Bezeichner, wie ein Spaltenname. Manche Datenbanken lassen es als Text durchgehen, dieses SQLite nicht und schlägt die Lösung sogar vor.',
            fix: "Nimm einfache Anführungszeichen für Text: `'Game'`. Doppelte brauchst du nur für Namen mit Leerzeichen, etwa `\"order date\"`.",
        },
    ),
    "no-such-table": e(
        {
            title: "A table does not exist",
            summary: "The table name after `FROM` is not in this database.",
            cause: "Usually a typo or a plural: `product` instead of `products`. It can also be a table that was never created, or a database that has other tables.",
            fix: "List the tables with `SELECT name FROM sqlite_master WHERE type = 'table';` and use the exact name.",
        },
        {
            title: "Eine Tabelle gibt es nicht",
            summary: "Der Tabellenname hinter `FROM` steht nicht in dieser Datenbank.",
            cause: "Meist ein Tippfehler oder ein Plural: `product` statt `products`. Oder die Tabelle wurde nie angelegt, oder die Datenbank hat andere Tabellen.",
            fix: "Liste die Tabellen mit `SELECT name FROM sqlite_master WHERE type = 'table';` und nimm den genauen Namen.",
        },
    ),
    "alias-qualified": e(
        {
            title: "Table name used after giving it an alias",
            summary: "Once a table has an alias, only the alias works.",
            cause: "`FROM products AS p` renames the table to `p` for the whole query. `products.name` then points at a table that no longer exists under that name.",
            fix: "Write `p.name` everywhere, or drop the alias.",
        },
        {
            title: "Tabellenname trotz Alias benutzt",
            summary: "Sobald eine Tabelle einen Alias hat, gilt nur noch der Alias.",
            cause: "`FROM products AS p` nennt die Tabelle für die ganze Abfrage in `p` um. `products.name` zeigt dann auf eine Tabelle, die unter diesem Namen nicht mehr existiert.",
            fix: "Schreibe überall `p.name` oder lass den Alias weg.",
        },
    ),
    "ambiguous-column": e(
        {
            title: "A column name exists in two tables",
            summary: "After a join, `id` could mean either table's `id`.",
            cause: "Both `orders` and `customers` have an `id`. SQLite will not guess which one you mean.",
            fix: "Say which table: `orders.id` or `customers.id`. Aliases make that short: `o.id`.",
        },
        {
            title: "Ein Spaltenname steckt in zwei Tabellen",
            summary: "Nach einem Join kann `id` die `id` beider Tabellen sein.",
            cause: "Sowohl `orders` als auch `customers` haben eine `id`. SQLite rät nicht, welche du meinst.",
            fix: "Nenne die Tabelle: `orders.id` oder `customers.id`. Mit Aliasen wird das kurz: `o.id`.",
        },
    ),
    "no-such-function": e(
        {
            title: "A function SQLite does not have",
            summary: "`LEFT`, `NOW`, `DATEDIFF` and friends are other databases' functions.",
            cause: "Every database has its own function names. SQLite has no `LEFT()`, `NOW()`, `ISNULL()` or `DATEDIFF()`.",
            fix: "Use SQLite's own: `SUBSTR(name, 1, 3)` for `LEFT`, `date('now')` for `NOW`, `COALESCE` for `ISNULL`, `julianday(a) - julianday(b)` for `DATEDIFF`.",
        },
        {
            title: "Eine Funktion, die SQLite nicht kennt",
            summary: "`LEFT`, `NOW`, `DATEDIFF` und Co. gehören anderen Datenbanken.",
            cause: "Jede Datenbank hat eigene Funktionsnamen. SQLite kennt kein `LEFT()`, `NOW()`, `ISNULL()` oder `DATEDIFF()`.",
            fix: "Nimm die von SQLite: `SUBSTR(name, 1, 3)` statt `LEFT`, `date('now')` statt `NOW`, `COALESCE` statt `ISNULL`, `julianday(a) - julianday(b)` statt `DATEDIFF`.",
        },
    ),
    "table-exists": e(
        {
            title: "The table is already there",
            summary: "`CREATE TABLE` for a name that is taken.",
            cause: "A table with this name exists, so creating it again would erase or clash with it. SQLite refuses.",
            fix: "Pick another name, or write `CREATE TABLE IF NOT EXISTS ...` to skip it when it exists. To start over, `DROP TABLE` the old one first.",
        },
        {
            title: "Die Tabelle gibt es schon",
            summary: "`CREATE TABLE` mit einem Namen, der schon vergeben ist.",
            cause: "Eine Tabelle mit diesem Namen existiert, noch einmal anlegen würde sie überschreiben oder kollidieren. SQLite verweigert das.",
            fix: "Nimm einen anderen Namen oder schreibe `CREATE TABLE IF NOT EXISTS ...`, dann wird sie übersprungen. Zum Neustart erst die alte mit `DROP TABLE` löschen.",
        },
    ),

    "trailing-comma": e(
        {
            title: "A comma too many",
            summary: "A comma before `FROM` leaves SQLite waiting for another column.",
            cause: "After a comma SQLite expects the next column. It meets `FROM` instead and reports where it got stuck: near `FROM`.",
            fix: "Remove the last comma in the column list. The error points just behind the real mistake, so read the word before it.",
        },
        {
            title: "Ein Komma zu viel",
            summary: "Ein Komma vor `FROM` lässt SQLite auf eine weitere Spalte warten.",
            cause: "Nach einem Komma erwartet SQLite die nächste Spalte. Stattdessen kommt `FROM`, und es meldet, wo es hängt: bei `FROM`.",
            fix: "Entferne das letzte Komma in der Spaltenliste. Die Meldung zeigt knapp hinter den echten Fehler, lies also das Wort davor.",
        },
    ),
    "clause-order": e(
        {
            title: "Clauses in the wrong order",
            summary: "`WHERE` has to come before `ORDER BY`.",
            cause: "A query has a fixed order: `SELECT`, `FROM`, `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`, `LIMIT`. SQLite stops at the first clause that is out of place.",
            fix: "Rearrange the clauses into that order.",
        },
        {
            title: "Klauseln in der falschen Reihenfolge",
            summary: "`WHERE` muss vor `ORDER BY` stehen.",
            cause: "Eine Abfrage hat eine feste Reihenfolge: `SELECT`, `FROM`, `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`, `LIMIT`. SQLite hält bei der ersten Klausel an, die nicht passt.",
            fix: "Bring die Klauseln in diese Reihenfolge.",
        },
    ),
    "incomplete-input": e(
        {
            title: "A bracket is never closed",
            summary: "An opening `(` without its `)`, or a statement that just stops.",
            cause: "SQLite reads on to find the missing `)`. When the statement ends first, it reports `incomplete input`; here the `;` showed up while it still waited for it.",
            fix: "Count the brackets: every `(` needs its `)`. The same message appears when a statement ends right after `WHERE`, `AND` or `ON`.",
        },
        {
            title: "Eine Klammer wird nie geschlossen",
            summary: "Ein `(` ohne sein `)`, oder ein Statement, das einfach aufhört.",
            cause: "SQLite liest weiter, um das fehlende `)` zu finden. Endet das Statement vorher, meldet es `incomplete input`; hier kam das `;`, während es noch darauf wartete.",
            fix: "Zähle die Klammern: Zu jedem `(` gehört ein `)`. Dieselbe Meldung kommt, wenn ein Statement direkt nach `WHERE`, `AND` oder `ON` endet.",
        },
    ),
    "unclosed-quote": e(
        {
            title: "A quote is never closed",
            summary: "Text opened with `'` and never closed.",
            cause: "SQLite reads everything after the opening quote as one long piece of text, up to the end of the script. It cannot find the closing quote, so the token is `unrecognized`.",
            fix: "Close the text with a second `'`. A name with an apostrophe needs it doubled: `'O''Neil'`.",
        },
        {
            title: "Ein Anführungszeichen wird nie geschlossen",
            summary: "Text mit `'` geöffnet und nie geschlossen.",
            cause: "SQLite liest alles hinter dem öffnenden Anführungszeichen als einen langen Text bis zum Ende des Skripts. Das schließende findet es nicht, also ist das Token `unrecognized`.",
            fix: "Schließe den Text mit einem zweiten `'`. Ein Name mit Apostroph braucht ihn doppelt: `'O''Neil'`.",
        },
    ),
    "smart-quotes": e(
        {
            title: "Curly quotes from a document",
            summary: "Quotes copied from Word, a PDF or a blog are not SQL quotes.",
            cause: "Word processors turn `'` into `‘ ’`. They look alike, but SQLite only knows the straight quote.",
            fix: "Retype the quotes by hand or replace them with `'`. In your editor, turn off smart quotes for code.",
        },
        {
            title: "Typografische Anführungszeichen aus einem Dokument",
            summary: "Aus Word, PDF oder Blog kopierte Anführungszeichen sind keine SQL-Zeichen.",
            cause: "Textprogramme machen aus `'` ein `‘ ’`. Sie sehen ähnlich aus, aber SQLite kennt nur das gerade Zeichen.",
            fix: "Tippe die Anführungszeichen neu oder ersetze sie durch `'`. Schalte im Editor die typografischen Zeichen für Code aus.",
        },
    ),
    "like-unquoted": e(
        {
            title: "A pattern without quotes",
            summary: "`LIKE %Super%` needs the pattern in quotes.",
            cause: "`%` is not part of a word, so SQLite sees an operator in a place where it expects a value.",
            fix: "Quote the whole pattern: `LIKE '%Super%'`.",
        },
        {
            title: "Ein Muster ohne Anführungszeichen",
            summary: "`LIKE %Super%` braucht das Muster in Anführungszeichen.",
            cause: "`%` ist kein Teil eines Wortes, SQLite sieht also einen Operator an einer Stelle, an der es einen Wert erwartet.",
            fix: "Setze das ganze Muster in Anführungszeichen: `LIKE '%Super%'`.",
        },
    ),

    "union-columns": e(
        {
            title: "UNION needs the same number of columns",
            summary: "Both sides of a `UNION` must return equally many columns.",
            cause: "`UNION` stacks the results on top of each other, like rows of one table. One side has one column, the other two, so they do not line up.",
            fix: "Select the same number of columns on both sides, in the same order and with matching meaning.",
        },
        {
            title: "UNION braucht gleich viele Spalten",
            summary: "Beide Seiten eines `UNION` müssen gleich viele Spalten liefern.",
            cause: "`UNION` stapelt die Ergebnisse übereinander, wie Zeilen einer Tabelle. Eine Seite hat eine Spalte, die andere zwei, das passt nicht zusammen.",
            fix: "Wähle auf beiden Seiten gleich viele Spalten, in derselben Reihenfolge und mit passender Bedeutung.",
        },
    ),
    "subquery-columns": e(
        {
            title: "A subquery returns too many columns",
            summary: "`IN (SELECT ...)` compares with exactly one column.",
            cause: "`id IN (...)` asks whether `id` is one of a list of values. A list can only have one column.",
            fix: "Select just the column you compare with: `IN (SELECT product_id FROM orders)`.",
        },
        {
            title: "Eine Unterabfrage liefert zu viele Spalten",
            summary: "`IN (SELECT ...)` vergleicht mit genau einer Spalte.",
            cause: "`id IN (...)` fragt, ob `id` einer von mehreren Werten ist. Eine Werteliste hat nur eine Spalte.",
            fix: "Wähle nur die Spalte, mit der du vergleichst: `IN (SELECT product_id FROM orders)`.",
        },
    ),
    "missing-on": e(
        {
            title: "A join without a condition",
            summary: "Every row meets every row: far too many results.",
            cause: "SQLite allows `JOIN` without `ON`. Then it pairs each product with each customer, a cross join of 13 × 12 rows.",
            fix: "Say how the rows belong together: `JOIN customers ON orders.customer_id = customers.id`. Then every order meets only its own customer, and you get one row per order.",
        },
        {
            title: "Ein Join ohne Bedingung",
            summary: "Jede Zeile trifft jede Zeile: viel zu viele Ergebnisse.",
            cause: "SQLite erlaubt `JOIN` ohne `ON`. Dann paart es jedes Produkt mit jedem Kunden, ein Kreuzprodukt aus 13 × 12 Zeilen.",
            fix: "Sag, welche Zeilen zusammengehören: `JOIN customers ON orders.customer_id = customers.id`. Dann trifft jede Bestellung nur ihren eigenen Kunden, und du bekommst eine Zeile pro Bestellung.",
        },
    ),
    "left-join-where": e(
        {
            title: "LEFT JOIN that behaves like an inner join",
            summary: "A `WHERE` on the right table throws away the rows `LEFT JOIN` kept.",
            cause: "`LEFT JOIN` keeps customers without a match, with `NULL` on the right. `WHERE orders.status = ...` is not true for `NULL`, so those rows vanish again.",
            fix: "Move the condition into the join: `LEFT JOIN orders ON ... AND orders.status = 'cancelled'`.",
        },
        {
            title: "LEFT JOIN, der sich wie ein innerer Join verhält",
            summary: "Ein `WHERE` auf die rechte Tabelle wirft weg, was `LEFT JOIN` behalten hat.",
            cause: "`LEFT JOIN` behält Kunden ohne Treffer, rechts mit `NULL`. `WHERE orders.status = ...` ist für `NULL` nicht wahr, also verschwinden diese Zeilen wieder.",
            fix: "Verschiebe die Bedingung in den Join: `LEFT JOIN orders ON ... AND orders.status = 'cancelled'`.",
        },
    ),

    "aggregate-in-where": e(
        {
            title: "COUNT, SUM or AVG in WHERE",
            summary: "`WHERE` filters single rows, it cannot judge a group.",
            cause: "`WHERE` runs before any rows are counted or summed, so an aggregate has nothing to work on yet.",
            fix: "Group first and filter the groups with `HAVING`: `GROUP BY category HAVING COUNT(*) > 1`.",
        },
        {
            title: "COUNT, SUM oder AVG in WHERE",
            summary: "`WHERE` filtert einzelne Zeilen, über eine Gruppe kann es nicht urteilen.",
            cause: "`WHERE` läuft, bevor Zeilen gezählt oder summiert werden, ein Aggregat hat dann noch nichts, womit es rechnen kann.",
            fix: "Gruppiere zuerst und filtere die Gruppen mit `HAVING`: `GROUP BY category HAVING COUNT(*) > 1`.",
        },
    ),
    "aggregate-alias-where": e(
        {
            title: "An alias of an aggregate in WHERE",
            summary: "`n` stands for `COUNT(*)`, and that cannot go into `WHERE`.",
            cause: "SQLite lets you use an alias in `WHERE`, but this alias is a count. That is the same mistake as `WHERE COUNT(*) > 2`, only with a different message.",
            fix: "Filter groups in `HAVING`: `GROUP BY category HAVING n > 2`.",
        },
        {
            title: "Der Alias eines Aggregats in WHERE",
            summary: "`n` steht für `COUNT(*)`, und das gehört nicht in `WHERE`.",
            cause: "SQLite erlaubt einen Alias in `WHERE`, aber dieser Alias ist eine Zählung. Das ist derselbe Fehler wie `WHERE COUNT(*) > 2`, nur mit anderer Meldung.",
            fix: "Filtere Gruppen in `HAVING`: `GROUP BY category HAVING n > 2`.",
        },
    ),
    "having-without-group": e(
        {
            title: "HAVING on single rows",
            summary: "`HAVING` is for groups. For plain rows use `WHERE`.",
            cause: "This query has no `GROUP BY` and no aggregate, so there are no groups to filter. `price > 5` is a condition on rows.",
            fix: "Use `WHERE price > 5`. Use `HAVING` only after `GROUP BY`, for conditions on `COUNT`, `SUM` and the like.",
        },
        {
            title: "HAVING auf einzelnen Zeilen",
            summary: "`HAVING` ist für Gruppen. Für einfache Zeilen nimm `WHERE`.",
            cause: "Diese Abfrage hat kein `GROUP BY` und kein Aggregat, es gibt also keine Gruppen zu filtern. `price > 5` ist eine Bedingung für Zeilen.",
            fix: "Nimm `WHERE price > 5`. `HAVING` kommt nur nach `GROUP BY`, für Bedingungen auf `COUNT`, `SUM` und Co.",
        },
    ),
    "aggregate-in-group-by": e(
        {
            title: "An aggregate inside GROUP BY",
            summary: "You group by a column, not by a count.",
            cause: "`GROUP BY` decides which rows belong together before anything is counted, so it cannot group by the count itself.",
            fix: "Group by the column: `GROUP BY category`. If you want to sort by the count, use `ORDER BY COUNT(*)`.",
        },
        {
            title: "Ein Aggregat in GROUP BY",
            summary: "Du gruppierst nach einer Spalte, nicht nach einer Zählung.",
            cause: "`GROUP BY` bestimmt, welche Zeilen zusammengehören, bevor etwas gezählt wird. Es kann also nicht nach der Zählung selbst gruppieren.",
            fix: "Gruppiere nach der Spalte: `GROUP BY category`. Willst du nach der Anzahl sortieren, nimm `ORDER BY COUNT(*)`.",
        },
    ),
    "bare-column-group": e(
        {
            title: "A column that is neither grouped nor counted",
            summary: "Other databases refuse it. SQLite shows an arbitrary row.",
            cause: "`name` is not in `GROUP BY` and not inside an aggregate, so each group has many names. MySQL and PostgreSQL report an error. SQLite quietly picks one, so the result looks right and is not.",
            fix: "Select only the grouped column and aggregates: `SELECT category, COUNT(*) ... GROUP BY category`. Need a name too? Use `MIN(name)` or `GROUP_CONCAT(name)`.",
        },
        {
            title: "Eine Spalte, die weder gruppiert noch gezählt wird",
            summary: "Andere Datenbanken lehnen es ab. SQLite zeigt eine beliebige Zeile.",
            cause: "`name` steht nicht in `GROUP BY` und nicht in einem Aggregat, jede Gruppe hat also viele Namen. MySQL und PostgreSQL melden einen Fehler. SQLite wählt still einen aus, das Ergebnis sieht richtig aus und ist es nicht.",
            fix: "Wähle nur die gruppierte Spalte und Aggregate: `SELECT category, COUNT(*) ... GROUP BY category`. Brauchst du einen Namen? Nimm `MIN(name)` oder `GROUP_CONCAT(name)`.",
        },
    ),

    "equals-null": e(
        {
            title: "= NULL finds nothing",
            summary: "`NULL` is never equal to anything, not even to `NULL`.",
            cause: "`NULL` means “unknown”. Is an unknown value equal to `NULL`? Unknown, and `WHERE` only keeps rows that are true. So there is no error and no row.",
            fix: "Ask with `IS NULL` or `IS NOT NULL`, not with `=` or `<>`.",
        },
        {
            title: "= NULL findet nichts",
            summary: "`NULL` ist nie gleich etwas, nicht einmal gleich `NULL`.",
            cause: "`NULL` heißt „unbekannt“. Ist ein unbekannter Wert gleich `NULL`? Unbekannt, und `WHERE` behält nur Zeilen, die wahr sind. Also gibt es keinen Fehler und keine Zeile.",
            fix: "Frage mit `IS NULL` oder `IS NOT NULL`, nicht mit `=` oder `<>`.",
        },
    ),
    "not-in-null": e(
        {
            title: "NOT IN with a NULL in the list",
            summary: "One `NULL` among the values and `NOT IN` returns no row at all.",
            cause: "`x NOT IN (a, NULL)` means “x differs from a and from an unknown value”. That is never certainly true, so every row drops out. Here Ben Okafor, a Hamburg customer, has no e-mail.",
            fix: "Keep the NULLs out of the list: `WHERE email IS NOT NULL` in the subquery. `NOT EXISTS` avoids the trap as well.",
        },
        {
            title: "NOT IN mit einem NULL in der Liste",
            summary: "Ein `NULL` unter den Werten, und `NOT IN` liefert gar keine Zeile.",
            cause: "`x NOT IN (a, NULL)` heißt „x ist ungleich a und ungleich einem unbekannten Wert“. Das ist nie sicher wahr, also fällt jede Zeile heraus. Hier hat Ben Okafor aus Hamburg keine E-Mail.",
            fix: "Halte die NULLs aus der Liste: `WHERE email IS NOT NULL` in der Unterabfrage. Auch `NOT EXISTS` umgeht die Falle.",
        },
    ),
    "count-column-null": e(
        {
            title: "COUNT(column) skips NULLs",
            summary: "`COUNT(email)` counts e-mails, not customers.",
            cause: "`COUNT(*)` counts rows. `COUNT(email)` counts only rows where `email` is not `NULL`. `AVG`, `SUM` and `MIN` skip NULLs the same way.",
            fix: "Use `COUNT(*)` for the number of rows. Use `COUNT(column)` only when you want exactly the filled ones.",
        },
        {
            title: "COUNT(Spalte) überspringt NULL",
            summary: "`COUNT(email)` zählt E-Mails, nicht Kunden.",
            cause: "`COUNT(*)` zählt Zeilen. `COUNT(email)` zählt nur Zeilen, in denen `email` nicht `NULL` ist. `AVG`, `SUM` und `MIN` überspringen NULL genauso.",
            fix: "Nimm `COUNT(*)` für die Zahl der Zeilen. `COUNT(Spalte)` nur, wenn du genau die gefüllten willst.",
        },
    ),
    "integer-division": e(
        {
            title: "7 / 2 is 3",
            summary: "Two whole numbers divide to a whole number.",
            cause: "When both sides are integers, SQLite cuts off the decimals. The same happens with columns such as `stock / 2`, and a share of `5 / 100` comes out as `0`.",
            fix: "Make one side a decimal: `7 / 2.0` or `CAST(x AS REAL) / y`.",
        },
        {
            title: "7 / 2 ist 3",
            summary: "Zwei ganze Zahlen ergeben beim Teilen eine ganze Zahl.",
            cause: "Sind beide Seiten Ganzzahlen, schneidet SQLite die Nachkommastellen ab. Dasselbe passiert bei Spalten wie `stock / 2`, und ein Anteil `5 / 100` wird zu `0`.",
            fix: "Mach eine Seite zur Dezimalzahl: `7 / 2.0` oder `CAST(x AS REAL) / y`.",
        },
    ),
    "string-plus": e(
        {
            title: "+ does not join text",
            summary: "`'a' + 'b'` is `0`, not `ab`.",
            cause: "`+` is only for numbers. SQLite turns both texts into numbers, gets `0` and `0`, and adds them. No error.",
            fix: "Join text with `||`: `'a' || 'b'`. A `NULL` on either side makes the whole result `NULL`, so wrap it in `COALESCE(x, '')`.",
        },
        {
            title: "+ verbindet keinen Text",
            summary: "`'a' + 'b'` ist `0`, nicht `ab`.",
            cause: "`+` gibt es nur für Zahlen. SQLite macht beide Texte zu Zahlen, erhält `0` und `0` und addiert. Kein Fehler.",
            fix: "Verbinde Text mit `||`: `'a' || 'b'`. Ein `NULL` auf einer Seite macht alles zu `NULL`, fasse es also in `COALESCE(x, '')`.",
        },
    ),
    "case-sensitive-equals": e(
        {
            title: "'game' is not 'Game'",
            summary: "Text comparison with `=` cares about capitals.",
            cause: "SQLite compares text letter by letter, so `'game'` and `'Game'` are different values. The query is fine and finds nothing.",
            fix: "Match the exact spelling, or compare without case: `category = 'game' COLLATE NOCASE` or `LOWER(category) = 'game'`.",
        },
        {
            title: "'game' ist nicht 'Game'",
            summary: "Der Textvergleich mit `=` achtet auf Groß- und Kleinschreibung.",
            cause: "SQLite vergleicht Text Buchstabe für Buchstabe, `'game'` und `'Game'` sind also verschiedene Werte. Die Abfrage ist in Ordnung und findet nichts.",
            fix: "Triff die genaue Schreibweise oder vergleiche ohne Groß-/Kleinschreibung: `category = 'game' COLLATE NOCASE` oder `LOWER(category) = 'game'`.",
        },
    ),
    "invalid-date": e(
        {
            title: "A date that is not a date",
            summary: "Date functions return `NULL` for text they do not understand.",
            cause: "There is no month 13 and no day 45. `date()`, `strftime()` and friends answer `NULL`, and later comparisons then match nothing.",
            fix: "Use the format `YYYY-MM-DD` (and `YYYY-MM-DD HH:MM:SS` with a time) and check with `SELECT date(...)` first.",
        },
        {
            title: "Ein Datum, das keins ist",
            summary: "Datumsfunktionen liefern `NULL` für Text, den sie nicht verstehen.",
            cause: "Einen Monat 13 und einen Tag 45 gibt es nicht. `date()`, `strftime()` und Co. antworten `NULL`, und spätere Vergleiche treffen nichts.",
            fix: "Nimm das Format `YYYY-MM-DD` (mit Uhrzeit `YYYY-MM-DD HH:MM:SS`) und prüfe vorher mit `SELECT date(...)`.",
        },
    ),

    "unique-constraint": e(
        {
            title: "That id is already taken",
            summary: "A value that must be unique exists already.",
            cause: "`id` is the table's primary key, so no two rows can share it. Product 1 exists, so a second one with `id` 1 is refused.",
            fix: "Leave `id` out and SQLite picks the next free one, or choose an unused value. To change the existing row, use `UPDATE`.",
        },
        {
            title: "Diese id ist schon vergeben",
            summary: "Ein Wert, der eindeutig sein muss, existiert schon.",
            cause: "`id` ist der Primärschlüssel der Tabelle, zwei Zeilen dürfen ihn nicht teilen. Produkt 1 gibt es, eine zweite mit `id` 1 wird abgelehnt.",
            fix: "Lass `id` weg, dann nimmt SQLite die nächste freie, oder wähle einen unbenutzten Wert. Die bestehende Zeile änderst du mit `UPDATE`.",
        },
    ),
    "not-null-constraint": e(
        {
            title: "A required column is missing",
            summary: "A column that must have a value got none.",
            cause: "`name` is declared `NOT NULL`. The `INSERT` does not mention it, so it would be NULL.",
            fix: "Add the column and its value to the `INSERT`. Check the table definition to see which columns are required.",
        },
        {
            title: "Eine Pflichtspalte fehlt",
            summary: "Eine Spalte, die einen Wert haben muss, hat keinen bekommen.",
            cause: "`name` ist als `NOT NULL` angelegt. Das `INSERT` erwähnt sie nicht, sie wäre also NULL.",
            fix: "Nimm die Spalte samt Wert ins `INSERT` auf. Welche Spalten Pflicht sind, siehst du in der Tabellendefinition.",
        },
    ),
    "check-constraint": e(
        {
            title: "A value breaks a table rule",
            summary: "A `CHECK` rule of the table says no.",
            cause: "The table was created with a rule, here `stars BETWEEN 1 AND 5`. The value 9 does not satisfy it, so the row is refused. The message quotes the rule.",
            fix: "Insert a value that satisfies the rule, or change the rule when it is wrong.",
        },
        {
            title: "Ein Wert verletzt eine Tabellenregel",
            summary: "Eine `CHECK`-Regel der Tabelle sagt nein.",
            cause: "Die Tabelle wurde mit einer Regel angelegt, hier `stars BETWEEN 1 AND 5`. Der Wert 9 erfüllt sie nicht, also wird die Zeile abgelehnt. Die Meldung nennt die Regel.",
            fix: "Füge einen Wert ein, der die Regel erfüllt, oder ändere die Regel, wenn sie falsch ist.",
        },
    ),
    "value-count": e(
        {
            title: "Fewer values than columns",
            summary: "The `VALUES` list is shorter than the column list.",
            cause: "You named five columns but gave four values. SQLite lines them up one by one and needs a value for each column.",
            fix: "Count both lists: they need the same length, in the same order.",
        },
        {
            title: "Weniger Werte als Spalten",
            summary: "Die `VALUES`-Liste ist kürzer als die Spaltenliste.",
            cause: "Du hast fünf Spalten genannt, aber vier Werte gegeben. SQLite ordnet sie eins zu eins zu und braucht für jede Spalte einen Wert.",
            fix: "Zähle beide Listen: Sie brauchen dieselbe Länge und Reihenfolge.",
        },
    ),
    "insert-all-columns": e(
        {
            title: "INSERT without a column list needs every column",
            summary: "`INSERT INTO t VALUES (...)` must fill all columns.",
            cause: "Without a column list, SQLite expects one value for each column of the table, in table order. `products` has six columns, and two values arrived.",
            fix: "Name the columns you fill: `INSERT INTO products (id, name, ...) VALUES (...)`. It also survives a later new column.",
        },
        {
            title: "INSERT ohne Spaltenliste braucht jede Spalte",
            summary: "`INSERT INTO t VALUES (...)` muss alle Spalten füllen.",
            cause: "Ohne Spaltenliste erwartet SQLite für jede Spalte der Tabelle einen Wert, in der Reihenfolge der Tabelle. `products` hat sechs Spalten, es kamen zwei Werte.",
            fix: "Nenne die Spalten, die du füllst: `INSERT INTO products (id, name, ...) VALUES (...)`. Das übersteht auch eine später neue Spalte.",
        },
    ),
    "unknown-insert-column": e(
        {
            title: "A column in INSERT does not exist",
            summary: "You tried to fill a column the table does not have.",
            cause: "`colour` is not a column of `products`. Usually a typo, or a column that lives in another table.",
            fix: "Check the column names with `PRAGMA table_info(products);`. To add a new column, use `ALTER TABLE products ADD COLUMN colour TEXT;` first.",
        },
        {
            title: "Eine Spalte im INSERT gibt es nicht",
            summary: "Du wolltest eine Spalte füllen, die die Tabelle nicht hat.",
            cause: "`colour` ist keine Spalte von `products`. Meist ein Tippfehler oder eine Spalte aus einer anderen Tabelle.",
            fix: "Prüfe die Spaltennamen mit `PRAGMA table_info(products);`. Eine neue Spalte legst du vorher mit `ALTER TABLE products ADD COLUMN colour TEXT;` an.",
        },
    ),
    "update-without-where": e(
        {
            title: "UPDATE without WHERE",
            summary: "Every row gets the new value. SQLite does not ask.",
            cause: "Without `WHERE`, `UPDATE` applies to the whole table. There is no error and no undo: all 13 prices are now 9.99.",
            fix: "Always add `WHERE` and check it first with `SELECT ... WHERE ...`. In the playground, `Reset data` brings the original back.",
        },
        {
            title: "UPDATE ohne WHERE",
            summary: "Jede Zeile bekommt den neuen Wert. SQLite fragt nicht nach.",
            cause: "Ohne `WHERE` gilt `UPDATE` für die ganze Tabelle. Es gibt keinen Fehler und kein Zurück: Alle 13 Preise sind jetzt 9.99.",
            fix: "Setze immer ein `WHERE` und prüfe es vorher mit `SELECT ... WHERE ...`. In der Spielwiese holt `Daten zurücksetzen` das Original zurück.",
        },
    ),
    "delete-without-where": e(
        {
            title: "DELETE without WHERE",
            summary: "The whole table is emptied. SQLite does not ask.",
            cause: "Without `WHERE`, `DELETE` removes every row. There is no error and no recycle bin.",
            fix: "Always add `WHERE` and run the same condition as a `SELECT` first. In real databases, wrap risky changes in `BEGIN; ... ROLLBACK;` to test them.",
        },
        {
            title: "DELETE ohne WHERE",
            summary: "Die ganze Tabelle wird geleert. SQLite fragt nicht nach.",
            cause: "Ohne `WHERE` löscht `DELETE` jede Zeile. Es gibt keinen Fehler und keinen Papierkorb.",
            fix: "Setze immer ein `WHERE` und lass dieselbe Bedingung vorher als `SELECT` laufen. In echten Datenbanken testest du Riskantes in `BEGIN; ... ROLLBACK;`.",
        },
    ),

    ilike: e(
        {
            title: "ILIKE is PostgreSQL",
            summary: "SQLite has no `ILIKE`.",
            cause: "`ILIKE` is a case-insensitive `LIKE` from PostgreSQL. SQLite does not know the word, and says the error is at `ILIKE`.",
            fix: "Plain `LIKE` already ignores capitals for the letters A to Z in SQLite: `name LIKE '%box%'` finds “Retro Box”.",
        },
        {
            title: "ILIKE gehört zu PostgreSQL",
            summary: "SQLite hat kein `ILIKE`.",
            cause: "`ILIKE` ist ein `LIKE` ohne Groß-/Kleinschreibung aus PostgreSQL. SQLite kennt das Wort nicht und meldet den Fehler bei `ILIKE`.",
            fix: "Schon ein normales `LIKE` ignoriert in SQLite Groß-/Kleinschreibung bei den Buchstaben A bis Z: `name LIKE '%box%'` findet „Retro Box“.",
        },
    ),
    top: e(
        {
            title: "TOP is SQL Server",
            summary: "SQLite limits rows with `LIMIT` at the end.",
            cause: "`SELECT TOP 5` comes from SQL Server and Access. SQLite reads `TOP` as a column name and then trips over the `5`.",
            fix: "Put `LIMIT 5` at the end of the query, after `ORDER BY`. Oracle's `FETCH FIRST` and `ROWNUM` become `LIMIT` too.",
        },
        {
            title: "TOP gehört zu SQL Server",
            summary: "SQLite begrenzt Zeilen mit `LIMIT` am Ende.",
            cause: "`SELECT TOP 5` kommt aus SQL Server und Access. SQLite liest `TOP` als Spaltennamen und stolpert dann über die `5`.",
            fix: "Setze `LIMIT 5` ans Ende der Abfrage, nach `ORDER BY`. Auch Oracles `FETCH FIRST` und `ROWNUM` werden zu `LIMIT`.",
        },
    ),
    "show-tables": e(
        {
            title: "SHOW TABLES is MySQL",
            summary: "`SHOW` and `DESCRIBE` do not exist in SQLite.",
            cause: "SQLite has no `SHOW TABLES`, `SHOW COLUMNS` or `DESCRIBE`. It keeps its schema in an ordinary table called `sqlite_master`.",
            fix: "Tables: `SELECT name FROM sqlite_master WHERE type = 'table';`. Columns of one table: `PRAGMA table_info(products);`. In the editor, `.tables` and `.schema` do the same.",
        },
        {
            title: "SHOW TABLES gehört zu MySQL",
            summary: "`SHOW` und `DESCRIBE` gibt es in SQLite nicht.",
            cause: "SQLite kennt weder `SHOW TABLES` noch `SHOW COLUMNS` oder `DESCRIBE`. Das Schema liegt in einer gewöhnlichen Tabelle namens `sqlite_master`.",
            fix: "Tabellen: `SELECT name FROM sqlite_master WHERE type = 'table';`. Spalten einer Tabelle: `PRAGMA table_info(products);`. Im Editor erledigen das auch `.tables` und `.schema`.",
        },
    ),
    "update-join": e(
        {
            title: "UPDATE with JOIN is MySQL",
            summary: "SQLite does this with a subquery or `UPDATE ... FROM`, not with `JOIN`.",
            cause: "`UPDATE t JOIN ... SET` is MySQL syntax. In SQLite `UPDATE` takes one table, and `SET` has to follow it directly.",
            fix: "Pick the rows with a subquery: `UPDATE products SET ... WHERE id IN (SELECT product_id FROM orders)`.",
        },
        {
            title: "UPDATE mit JOIN gehört zu MySQL",
            summary: "SQLite macht das mit einer Unterabfrage oder mit `UPDATE ... FROM`, nicht mit `JOIN`.",
            cause: "`UPDATE t JOIN ... SET` ist MySQL-Syntax. In SQLite nimmt `UPDATE` eine Tabelle, und `SET` muss direkt darauf folgen.",
            fix: "Wähle die Zeilen mit einer Unterabfrage: `UPDATE products SET ... WHERE id IN (SELECT product_id FROM orders)`.",
        },
    ),
};
