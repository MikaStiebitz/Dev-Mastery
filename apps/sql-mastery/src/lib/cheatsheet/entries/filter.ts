import type { CheatEntry } from "../types";

/** Choosing rows: WHERE and everything that goes after it. */
export const FILTER: CheatEntry[] = [
    {
        id: "where",
        category: "filter",
        name: "WHERE",
        title: { en: "Filter rows", de: "Zeilen filtern" },
        summary: {
            en: "Keeps only the rows for which the condition is true.",
            de: "Behält nur die Zeilen, für die die Bedingung wahr ist.",
        },
        syntax: "SELECT {columns} FROM {table}\nWHERE {condition};",
        explain: {
            en: "SQLite checks the condition row by row. Text values go in single quotes (`'Game'`), numbers without. A row where the condition is false or NULL drops out.",
            de: "SQLite prüft die Bedingung Zeile für Zeile. Textwerte stehen in einfachen Anführungszeichen (`'Game'`), Zahlen ohne. Eine Zeile, für die die Bedingung falsch oder NULL ist, fällt raus.",
        },
        tip: {
            en: "`WHERE` runs before `SELECT`, so in most databases it does not know a column alias from the `SELECT` list. SQLite accepts one, but repeating the calculation works everywhere.",
            de: "`WHERE` läuft vor `SELECT` und kennt darum in den meisten Datenbanken keinen Alias aus der `SELECT`-Liste. SQLite nimmt ihn an, aber die Rechnung zu wiederholen klappt überall.",
        },
        example: "SELECT name, price\nFROM products\nWHERE category = 'Game';",
        related: ["comparison", "and-or-not", "having"],
        terms: ["filter", "bedingung", "condition", "filtern"],
    },
    {
        id: "comparison",
        category: "filter",
        name: "= <> < <= > >=",
        title: { en: "Compare values", de: "Werte vergleichen" },
        summary: {
            en: "Equal, not equal, less than, greater than, for numbers, text and dates.",
            de: "Gleich, ungleich, kleiner, größer, für Zahlen, Text und Datum.",
        },
        syntax: "WHERE {column} = {value}\nWHERE {column} <> {value}\nWHERE {column} >= {value}",
        explain: {
            en: '`<>` and `!=` both mean "not equal". Text compares letter by letter, so dates stored as `YYYY-MM-DD` sort and compare correctly. `<` leaves the value itself out, `<=` keeps it.',
            de: "`<>` und `!=` heißen beide „ungleich“. Text wird Zeichen für Zeichen verglichen, darum lassen sich Daten im Format `YYYY-MM-DD` richtig vergleichen. `<` lässt den Wert selbst weg, `<=` nimmt ihn mit.",
        },
        tip: {
            en: "`=` on text is case-sensitive: `'game'` does not find `'Game'`.",
            de: "`=` auf Text achtet auf Groß- und Kleinschreibung: `'game'` findet `'Game'` nicht.",
        },
        example: "SELECT name, price\nFROM products\nWHERE price <= 20;",
        related: ["where", "between", "case-insensitive"],
        terms: ["gleich", "ungleich", "kleiner", "größer", "equals", "not equal", "operator", "!="],
    },
    {
        id: "and-or-not",
        category: "filter",
        name: "AND · OR · NOT",
        title: { en: "Combine conditions", de: "Bedingungen verknüpfen" },
        summary: {
            en: "`AND`: both must hold. `OR`: one is enough. `NOT`: the opposite.",
            de: "`AND`: beides muss stimmen. `OR`: eins reicht. `NOT`: das Gegenteil.",
        },
        syntax: "WHERE {condition} AND ({condition} OR {condition})\nWHERE NOT {condition}",
        explain: {
            en: "`AND` binds more tightly than `OR`, like times before plus. `a OR b AND c` means `a OR (b AND c)`. Put brackets around every `OR` that sits next to an `AND`, then nobody has to remember the rule.",
            de: "`AND` bindet stärker als `OR`, wie Punkt vor Strich. `a OR b AND c` heißt `a OR (b AND c)`. Setz um jedes `OR` neben einem `AND` Klammern, dann muss sich niemand die Regel merken.",
        },
        example:
            "SELECT name, category, price\nFROM products\nWHERE (category = 'Game' OR category = 'Console')\n  AND price < 30;",
        related: ["in", "null-logic"],
        terms: ["und", "oder", "nicht", "klammern", "precedence", "vorrang", "logik"],
    },
    {
        id: "in",
        category: "filter",
        name: "IN (…)",
        title: { en: "One of several values", de: "Einer von mehreren Werten" },
        summary: {
            en: "Shorter than a chain of `OR`: is the value in this list?",
            de: "Kürzer als eine Kette aus `OR`: Steht der Wert in der Liste?",
        },
        syntax: "WHERE {column} IN ({value1}, {value2})\nWHERE {column} NOT IN ({value1}, {value2})",
        explain: {
            en: "`category IN ('Game', 'Console')` is the same as two conditions joined with `OR`. Instead of a fixed list, a subquery can supply the values.",
            de: "`category IN ('Game', 'Console')` ist dasselbe wie zwei mit `OR` verbundene Bedingungen. Statt einer festen Liste kann auch eine Unterabfrage die Werte liefern.",
        },
        tip: {
            en: "Careful with `NOT IN` and NULL: if the list contains a NULL, `NOT IN` finds nothing at all.",
            de: "Vorsicht bei `NOT IN` und NULL: Steht ein NULL in der Liste, findet `NOT IN` gar nichts.",
        },
        example: "SELECT name, city\nFROM customers\nWHERE city IN ('Berlin', 'Hamburg');",
        related: ["in-subquery", "and-or-not"],
        terms: ["liste", "list", "enthalten", "one of"],
    },
    {
        id: "between",
        category: "filter",
        name: "BETWEEN … AND",
        title: { en: "Within a range", de: "In einem Bereich" },
        summary: {
            en: "From … to …, both ends included.",
            de: "Von … bis …, beide Grenzen eingeschlossen.",
        },
        syntax: "WHERE {column} BETWEEN {low} AND {high}",
        explain: {
            en: "`price BETWEEN 10 AND 30` means `price >= 10 AND price <= 30`. It works for dates in `YYYY-MM-DD` form too. The smaller value must come first, or nothing matches.",
            de: "`price BETWEEN 10 AND 30` bedeutet `price >= 10 AND price <= 30`. Klappt auch mit Daten im Format `YYYY-MM-DD`. Der kleinere Wert muss vorne stehen, sonst passt nichts.",
        },
        tip: {
            en: "With timestamps (`2026-01-31 18:00`), `BETWEEN '2026-01-01' AND '2026-01-31'` misses the whole last day. Use `< '2026-02-01'` for the end instead.",
            de: "Bei Zeitstempeln (`2026-01-31 18:00`) verpasst `BETWEEN '2026-01-01' AND '2026-01-31'` den ganzen letzten Tag. Nimm für das Ende lieber `< '2026-02-01'`.",
        },
        example: "SELECT name, price\nFROM products\nWHERE price BETWEEN 10 AND 30\nORDER BY price;",
        related: ["comparison", "date-compare"],
        terms: ["bereich", "range", "zwischen", "von bis"],
    },
    {
        id: "like",
        category: "filter",
        name: "LIKE",
        title: { en: "Search text with a pattern", de: "Text mit Muster suchen" },
        summary: {
            en: "`%` stands for any number of characters, `_` for exactly one.",
            de: "`%` steht für beliebig viele Zeichen, `_` für genau eines.",
        },
        syntax: "WHERE {column} LIKE '{pattern}'\nWHERE {column} NOT LIKE '{pattern}'",
        explain: {
            en: "`'Super%'` finds text that starts with Super, `'%Super%'` text that contains it anywhere, `'_ixel%'` text whose second to fifth letters are ixel. In SQLite, `LIKE` ignores case for the letters A to Z.",
            de: "`'Super%'` findet Text, der mit Super beginnt, `'%Super%'` Text, der es irgendwo enthält, `'_ixel%'` Text mit ixel an Stelle zwei bis fünf. In SQLite ignoriert `LIKE` Groß- und Kleinschreibung bei A bis Z.",
        },
        tip: {
            en: "Without `%` or `_`, `LIKE` is just a case-insensitive `=`.",
            de: "Ohne `%` oder `_` ist `LIKE` nur ein `=`, das Groß- und Kleinschreibung ignoriert.",
        },
        example: "SELECT name\nFROM products\nWHERE name LIKE '%Super%';",
        visual: { kind: "like" },
        related: ["glob", "instr", "case-insensitive"],
        terms: [
            "muster",
            "pattern",
            "wildcard",
            "platzhalter",
            "contains",
            "enthält",
            "beginnt",
            "starts with",
            "suche",
            "içerir",
        ],
    },
    {
        id: "glob",
        category: "filter",
        name: "GLOB",
        title: { en: "Pattern with exact case", de: "Muster mit genauer Schreibung" },
        summary: {
            en: "Like `LIKE`, but with `*` and `?` and case-sensitive.",
            de: "Wie `LIKE`, aber mit `*` und `?` und achtet auf Groß- und Kleinschreibung.",
        },
        syntax: "WHERE {column} GLOB '{pattern}'",
        explain: {
            en: "`*` means any characters, `?` exactly one, `[0-9]` one character from a set. These are the rules of file names in a terminal. `GLOB` only exists in SQLite.",
            de: "`*` heißt beliebige Zeichen, `?` genau eines, `[0-9]` ein Zeichen aus einer Menge. Das sind die Regeln von Dateinamen im Terminal. `GLOB` gibt es nur in SQLite.",
        },
        example: "SELECT name\nFROM products\nWHERE name GLOB '*[0-9]*';",
        related: ["like"],
        terms: ["wildcard", "muster", "pattern", "regex", "case sensitive"],
    },
    {
        id: "case-insensitive",
        category: "filter",
        name: "COLLATE NOCASE",
        title: { en: "Ignore upper and lower case", de: "Groß- und Kleinschreibung ignorieren" },
        summary: {
            en: "Compare or sort text without caring about case.",
            de: "Text vergleichen oder sortieren, ohne auf Groß- und Kleinschreibung zu achten.",
        },
        syntax: "WHERE {column} = {value} COLLATE NOCASE\nWHERE LOWER({column}) = LOWER({value})",
        explain: {
            en: "`=` and `ORDER BY` treat `a` and `A` as different. `COLLATE NOCASE` after a comparison or a sort column switches that off for A to Z. `LOWER()` on both sides does the same and works in every database.",
            de: "`=` und `ORDER BY` unterscheiden `a` und `A`. `COLLATE NOCASE` hinter einem Vergleich oder einer Sortierspalte schaltet das für A bis Z ab. `LOWER()` auf beiden Seiten tut dasselbe und klappt in jeder Datenbank.",
        },
        example: "SELECT name, category\nFROM products\nWHERE category = 'game' COLLATE NOCASE;",
        related: ["comparison", "upper-lower", "like"],
        terms: ["case", "groß", "klein", "nocase", "collation", "lower", "ilike"],
    },
];
