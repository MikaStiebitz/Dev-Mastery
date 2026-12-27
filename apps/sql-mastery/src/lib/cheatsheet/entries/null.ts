import type { CheatEntry } from "../types";

/** NULL: the missing value, and the tools for it. */
export const NULLS: CheatEntry[] = [
    {
        id: "is-null",
        category: "null",
        name: "IS NULL",
        title: { en: "Find missing values", de: "Fehlende Werte finden" },
        summary: {
            en: "Test for NULL with `IS NULL` or `IS NOT NULL`, never with `=`.",
            de: "Auf NULL prüfst du mit `IS NULL` oder `IS NOT NULL`, nie mit `=`.",
        },
        syntax: "WHERE {column} IS NULL\nWHERE {column} IS NOT NULL",
        explain: {
            en: 'NULL means "unknown" or "not filled in", not 0 and not empty text. `email = NULL` never finds anything, because comparing with an unknown value gives an unknown result.',
            de: "NULL heißt „unbekannt“ oder „nicht ausgefüllt“, nicht 0 und nicht leerer Text. `email = NULL` findet nie etwas, denn ein Vergleich mit etwas Unbekanntem ergibt wieder Unbekannt.",
        },
        example: "SELECT name, email\nFROM customers\nWHERE email IS NULL;",
        related: ["null-logic", "coalesce", "is-distinct"],
        terms: ["null", "leer", "empty", "missing", "fehlt", "nicht ausgefüllt", "nulo", "تهی"],
    },
    {
        id: "null-logic",
        category: "null",
        name: "NULL = NULL",
        title: { en: "How NULL behaves", de: "Wie sich NULL verhält" },
        summary: {
            en: 'Almost everything with NULL gives NULL, and NULL counts as "not true".',
            de: "Fast alles mit NULL ergibt NULL, und NULL zählt als „nicht wahr“.",
        },
        syntax: "NULL = NULL      -- NULL\nNULL + 1         -- NULL\nTRUE OR NULL     -- 1\nFALSE AND NULL   -- 0",
        explain: {
            en: "SQL knows three answers: true, false and unknown (NULL). Calculations and comparisons with NULL are unknown. `WHERE` keeps only rows that are true, so unknown drops out just like false. `OR` with a true side and `AND` with a false side still have a clear answer.",
            de: "SQL kennt drei Antworten: wahr, falsch und unbekannt (NULL). Rechnungen und Vergleiche mit NULL sind unbekannt. `WHERE` behält nur wahre Zeilen, unbekannt fliegt also raus wie falsch. `OR` mit einer wahren Seite und `AND` mit einer falschen Seite haben trotzdem eine klare Antwort.",
        },
        tip: {
            en: "`WHERE city <> 'Berlin'` also loses every customer without a city. Add `OR city IS NULL` if you want them.",
            de: "`WHERE city <> 'Berlin'` verliert auch alle Kunden ohne Stadt. Häng `OR city IS NULL` an, wenn du sie willst.",
        },
        example:
            "SELECT NULL = NULL AS equal,\n       NULL IS NULL AS is_null,\n       1 + NULL AS plus,\n       1 OR NULL AS or_true,\n       0 AND NULL AS and_false;",
        visual: { kind: "nullLogic" },
        related: ["is-null", "coalesce", "count"],
        terms: [
            "three valued",
            "dreiwertig",
            "unknown",
            "unbekannt",
            "logik",
            "truth table",
            "wahrheitstabelle",
            "nulo",
        ],
    },
    {
        id: "coalesce",
        category: "null",
        name: "COALESCE()",
        title: { en: "Replace NULL with a value", de: "NULL durch einen Wert ersetzen" },
        summary: {
            en: "Returns the first argument that is not NULL.",
            de: "Gibt das erste Argument zurück, das nicht NULL ist.",
        },
        syntax: "COALESCE({value1}, {value2}, {fallback})",
        explain: {
            en: 'Good for display ("no e-mail" instead of an empty cell) and for calculations, where one NULL would make the whole result NULL. Takes as many arguments as you like and works in every database.',
            de: "Gut für die Anzeige („keine E-Mail“ statt einer leeren Zelle) und für Rechnungen, in denen ein NULL das ganze Ergebnis zu NULL machen würde. Nimmt beliebig viele Argumente und klappt in jeder Datenbank.",
        },
        example: "SELECT name,\n       COALESCE(email, 'no e-mail') AS contact\nFROM customers;",
        related: ["ifnull", "nullif", "is-null"],
        terms: ["ersetzen", "default", "fallback", "standardwert"],
    },
    {
        id: "ifnull",
        category: "null",
        name: "IFNULL()",
        title: { en: "Fallback for one value", de: "Ersatz für einen Wert" },
        summary: {
            en: "`COALESCE` with exactly two arguments.",
            de: "`COALESCE` mit genau zwei Argumenten.",
        },
        syntax: "IFNULL({value}, {fallback})",
        explain: {
            en: "`IFNULL(city, '?')` gives the city, or `?` if there is none. MySQL knows it under the same name, Oracle as `NVL`, SQL Server as `ISNULL`. `COALESCE` is the portable choice.",
            de: "`IFNULL(city, '?')` gibt die Stadt, oder `?`, wenn keine da ist. MySQL kennt das unter demselben Namen, Oracle als `NVL`, SQL Server als `ISNULL`. `COALESCE` läuft überall.",
        },
        example: "SELECT name, IFNULL(city, '?') AS city\nFROM customers;",
        related: ["coalesce"],
        terms: ["nvl", "isnull", "ersatz", "fallback"],
    },
    {
        id: "nullif",
        category: "null",
        name: "NULLIF()",
        title: { en: "Turn a value into NULL", de: "Einen Wert zu NULL machen" },
        summary: {
            en: "Gives NULL when both arguments are equal, otherwise the first.",
            de: "Gibt NULL, wenn beide Argumente gleich sind, sonst das erste.",
        },
        syntax: "NULLIF({value}, {value2})",
        explain: {
            en: "The classic use is dividing by a value that may be 0: `x / NULLIF(y, 0)` gives NULL when y is 0. Without it many databases stop with an error; SQLite gives NULL anyway. `NULLIF` also turns placeholders like `''` into a real NULL.",
            de: "Der Klassiker ist das Teilen durch einen Wert, der 0 sein kann: `x / NULLIF(y, 0)` liefert NULL, wenn y 0 ist. Ohne `NULLIF` brechen viele Datenbanken mit einem Fehler ab, SQLite liefert sowieso NULL. `NULLIF` macht auch Platzhalter wie `''` zu einem echten NULL.",
        },
        example:
            "SELECT name, price, stock,\n       ROUND(price / NULLIF(stock, 0), 2) AS price_per_item\nFROM products;",
        related: ["coalesce", "arithmetic"],
        terms: ["division by zero", "durch null", "teilen"],
    },
    {
        id: "is-distinct",
        category: "null",
        name: "IS · IS NOT",
        title: { en: "Compare with NULL counted as a value", de: "Vergleichen, NULL als Wert gezählt" },
        summary: {
            en: "Like `=` and `<>`, but two NULLs count as equal.",
            de: "Wie `=` und `<>`, aber zwei NULL gelten als gleich.",
        },
        syntax: "{value} IS {value2}\n{value} IS NOT {value2}\n{value} IS DISTINCT FROM {value2}",
        explain: {
            en: "`a IS b` is true when both are equal or both are NULL, and never gives NULL itself. Use it to compare two columns that may be NULL. `IS DISTINCT FROM` is the standard spelling of `IS NOT`.",
            de: "`a IS b` ist wahr, wenn beide gleich oder beide NULL sind, und ergibt selbst nie NULL. Nimm es, um zwei Spalten zu vergleichen, die NULL sein können. `IS DISTINCT FROM` ist die Standard-Schreibweise von `IS NOT`.",
        },
        example:
            "SELECT name, email,\n       email IS NOT 'anna@example.com' AS with_is_not,\n       email <> 'anna@example.com' AS with_unequal\nFROM customers;",
        related: ["null-logic", "comparison"],
        terms: ["null safe", "distinct from", "vergleich"],
    },
    {
        id: "nulls-order",
        category: "null",
        name: "NULLS FIRST · NULLS LAST",
        title: { en: "Where NULLs go when sorting", de: "Wohin NULL beim Sortieren kommt" },
        summary: {
            en: "Decides whether NULL comes first or last.",
            de: "Bestimmt, ob NULL vorne oder hinten landet.",
        },
        syntax: "ORDER BY {column} ASC NULLS LAST\nORDER BY {column} DESC NULLS FIRST",
        explain: {
            en: "SQLite sorts NULL as smaller than everything: first with `ASC`, last with `DESC`. `NULLS FIRST` or `NULLS LAST` after the direction overrides that.",
            de: "SQLite sortiert NULL kleiner als alles andere: bei `ASC` vorne, bei `DESC` hinten. `NULLS FIRST` oder `NULLS LAST` nach der Richtung ändert das.",
        },
        example: "SELECT name, email\nFROM customers\nORDER BY email NULLS LAST;",
        related: ["order-by", "is-null"],
        terms: ["sortieren", "sort", "leer", "empty"],
    },
];
