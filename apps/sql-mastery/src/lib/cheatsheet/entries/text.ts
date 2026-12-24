import type { CheatEntry } from "../types";

/** Working with text. */
export const TEXT: CheatEntry[] = [
    {
        id: "concat",
        category: "text",
        name: "|| · CONCAT_WS()",
        title: { en: "Join text together", de: "Text zusammenfügen" },
        summary: {
            en: "`||` glues values together; `CONCAT_WS` puts a separator between them.",
            de: "`||` klebt Werte aneinander; `CONCAT_WS` setzt ein Trennzeichen dazwischen.",
        },
        syntax: "{text} || ' ' || {text2}\nCONCAT({text}, {text2})\nCONCAT_WS('{separator}', {text}, {text2})",
        explain: {
            en: "`||` is the standard way and also turns numbers into text. One NULL makes the whole `||` result NULL; `CONCAT` and `CONCAT_WS` skip NULLs instead.",
            de: "`||` ist der Standardweg und macht auch aus Zahlen Text. Ein NULL macht das ganze `||`-Ergebnis zu NULL; `CONCAT` und `CONCAT_WS` überspringen NULL dagegen.",
        },
        tip: {
            en: "In MySQL `||` means OR. There you need `CONCAT()`.",
            de: "In MySQL heißt `||` ODER. Dort brauchst du `CONCAT()`.",
        },
        example:
            "SELECT name || ' (' || city || ')' AS with_city,\n       CONCAT_WS(' · ', name, city, email) AS card\nFROM customers;",
        related: ["group-concat", "printf", "coalesce"],
        terms: ["verketten", "concatenate", "verbinden", "zusammenfügen", "plus", "string", "concatenar"],
    },
    {
        id: "length",
        category: "text",
        name: "LENGTH()",
        title: { en: "Length of a text", de: "Länge eines Textes" },
        summary: {
            en: "Number of characters.",
            de: "Anzahl der Zeichen.",
        },
        syntax: "LENGTH({text})",
        explain: {
            en: "Counts characters, so `é` is one. `LENGTH(NULL)` is NULL, not 0. For the size in bytes there is `OCTET_LENGTH`.",
            de: "Zählt Zeichen, `é` ist also eins. `LENGTH(NULL)` ist NULL, nicht 0. Für die Größe in Bytes gibt es `OCTET_LENGTH`.",
        },
        example: "SELECT name, LENGTH(name) AS characters\nFROM products\nORDER BY characters DESC;",
        related: ["substr", "trim"],
        terms: ["länge", "len", "zeichen", "characters", "char_length"],
    },
    {
        id: "upper-lower",
        category: "text",
        name: "UPPER() · LOWER()",
        title: { en: "Capitals and small letters", de: "Groß- und Kleinbuchstaben" },
        summary: {
            en: "Turns text into capitals or small letters.",
            de: "Macht Text zu Groß- oder Kleinbuchstaben.",
        },
        syntax: "UPPER({text})\nLOWER({text})",
        explain: {
            en: "Handy for comparisons that ignore case: `LOWER(email) = 'anna@example.com'`. Without extra modules SQLite only changes the letters A to Z, so `LOWER('Ä')` stays `Ä`.",
            de: "Praktisch für Vergleiche ohne Groß- und Kleinschreibung: `LOWER(email) = 'anna@example.com'`. Ohne Zusatzmodule ändert SQLite nur A bis Z, `LOWER('Ä')` bleibt also `Ä`.",
        },
        example: "SELECT UPPER(name) AS loud, LOWER(category) AS quiet\nFROM products;",
        related: ["case-insensitive"],
        terms: ["großbuchstaben", "kleinbuchstaben", "uppercase", "lowercase", "ucase", "lcase"],
    },
    {
        id: "substr",
        category: "text",
        name: "SUBSTR()",
        title: { en: "Part of a text", de: "Teil eines Textes" },
        summary: {
            en: "Cuts out characters from a start position, counting from 1.",
            de: "Schneidet Zeichen ab einer Startposition heraus, gezählt ab 1.",
        },
        syntax: "SUBSTR({text}, {start}, {length})",
        explain: {
            en: "`SUBSTR(joined, 1, 4)` is the year of `2023-02-11`. Leave out the length to get the rest of the text; a negative start counts from the end.",
            de: "`SUBSTR(joined, 1, 4)` ist das Jahr aus `2023-02-11`. Ohne Länge bekommst du den Rest des Textes; ein negativer Start zählt vom Ende.",
        },
        example:
            "SELECT name,\n       SUBSTR(name, 1, 3) AS first_three,\n       SUBSTR(email, INSTR(email, '@') + 1) AS domain\nFROM customers\nWHERE email IS NOT NULL;",
        related: ["instr", "strftime", "length"],
        terms: ["substring", "teilstring", "left", "right", "mid", "ausschneiden", "teil"],
    },
    {
        id: "instr",
        category: "text",
        name: "INSTR()",
        title: { en: "Where a text starts", de: "Wo ein Text anfängt" },
        summary: {
            en: "The position of the first occurrence, or 0 if it is not there.",
            de: "Die Position des ersten Vorkommens, oder 0, wenn es nicht vorkommt.",
        },
        syntax: "INSTR({text}, {search})",
        explain: {
            en: "Together with `SUBSTR` it splits text at a character, like an e-mail address at the `@`. `INSTR(name, 'Super') > 0` is the same test as `LIKE '%Super%'`, but case-sensitive.",
            de: "Zusammen mit `SUBSTR` teilt es Text an einem Zeichen, etwa eine E-Mail am `@`. `INSTR(name, 'Super') > 0` prüft dasselbe wie `LIKE '%Super%'`, achtet aber auf Groß- und Kleinschreibung.",
        },
        example: "SELECT email, INSTR(email, '@') AS at_position\nFROM customers\nWHERE email IS NOT NULL;",
        related: ["substr", "like"],
        terms: ["position", "find", "suchen", "index", "charindex", "locate", "strpos"],
    },
    {
        id: "replace",
        category: "text",
        name: "REPLACE()",
        title: { en: "Replace part of a text", de: "Textteil ersetzen" },
        summary: {
            en: "Replaces every occurrence of one text with another.",
            de: "Ersetzt jedes Vorkommen eines Textes durch einen anderen.",
        },
        syntax: "REPLACE({text}, {search}, {replacement})",
        explain: {
            en: "Case-sensitive, and it replaces all occurrences, not just the first. Replace with `''` to delete something.",
            de: "Achtet auf Groß- und Kleinschreibung und ersetzt alle Vorkommen, nicht nur das erste. Mit `''` als Ersatz löschst du etwas.",
        },
        example: "SELECT name, REPLACE(name, 'Super', 'Hyper') AS renamed\nFROM products\nWHERE name LIKE '%Super%';",
        related: ["trim", "update"],
        terms: ["ersetzen", "austauschen", "replace", "substitute"],
    },
    {
        id: "trim",
        category: "text",
        name: "TRIM() · LTRIM() · RTRIM()",
        title: { en: "Remove spaces at the edges", de: "Leerzeichen am Rand entfernen" },
        summary: {
            en: "Cuts spaces (or other characters you name) off the start and end.",
            de: "Schneidet Leerzeichen (oder andere, die du nennst) am Anfang und Ende ab.",
        },
        syntax: "TRIM({text})\nTRIM({text}, '{characters}')",
        explain: {
            en: "`LTRIM` only cleans the left side, `RTRIM` only the right. With a second argument it removes those characters instead of spaces.",
            de: "`LTRIM` putzt nur links, `RTRIM` nur rechts. Mit zweitem Argument entfernt es diese Zeichen statt Leerzeichen.",
        },
        example: "SELECT '[' || TRIM('  Retro Box  ') || ']' AS trimmed,\n       TRIM('--sale--', '-') AS dashes_gone;",
        related: ["replace", "length"],
        terms: ["leerzeichen", "whitespace", "spaces", "strip", "putzen", "säubern"],
    },
    {
        id: "printf",
        category: "text",
        name: "FORMAT() · PRINTF()",
        title: { en: "Format numbers and text", de: "Zahlen und Text formatieren" },
        summary: {
            en: "Builds text from a template with placeholders like `%d`, `%s`, `%.2f`.",
            de: "Baut Text aus einer Vorlage mit Platzhaltern wie `%d`, `%s`, `%.2f`.",
        },
        syntax: "FORMAT('{format}', {value}, …)",
        explain: {
            en: "`%.2f` shows a number with exactly two decimals (`9.90` instead of `9.9`), `%05d` pads with zeros, `%s` inserts text, `%-10s` pads text to a width. `PRINTF` is the older name.",
            de: "`%.2f` zeigt eine Zahl mit genau zwei Nachkommastellen (`9.90` statt `9.9`), `%05d` füllt mit Nullen auf, `%s` setzt Text ein, `%-10s` füllt Text auf eine Breite auf. `PRINTF` ist der ältere Name.",
        },
        example:
            "SELECT FORMAT('%-16s %8.2f €', name, price) AS price_tag,\n       FORMAT('#%05d', id) AS article_no\nFROM products;",
        related: ["round", "concat"],
        terms: [
            "formatieren",
            "format",
            "printf",
            "nachkommastellen",
            "decimals",
            "padding",
            "lpad",
            "rpad",
            "to_char",
        ],
    },
];
