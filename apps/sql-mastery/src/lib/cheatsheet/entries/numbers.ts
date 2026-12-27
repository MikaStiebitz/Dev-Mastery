import type { CheatEntry } from "../types";

/** Numbers, rounding and types. */
export const NUMBERS: CheatEntry[] = [
    {
        id: "arithmetic",
        category: "numbers",
        name: "+ − * / %",
        title: { en: "Arithmetic", de: "Rechnen" },
        summary: {
            en: "The four basic operations and `%` for the remainder.",
            de: "Die vier Grundrechenarten und `%` für den Rest.",
        },
        syntax: "{value} + {value2}\n{value} / {value2}\n{value} % {value2}",
        explain: {
            en: "Watch out with `/`: two whole numbers give a whole number, `7 / 2` is `3`. As soon as one side is a decimal (`7 / 2.0` or `7 * 1.0 / 2`), you get `3.5`. Dividing by 0 gives NULL in SQLite, not an error.",
            de: "Vorsicht bei `/`: Zwei ganze Zahlen ergeben eine ganze Zahl, `7 / 2` ist `3`. Sobald eine Seite eine Kommazahl ist (`7 / 2.0` oder `7 * 1.0 / 2`), kommt `3.5` heraus. Teilen durch 0 ergibt in SQLite NULL, keinen Fehler.",
        },
        example:
            "SELECT 7 / 2 AS whole,\n       7 / 2.0 AS decimal,\n       7 % 2 AS remainder,\n       7 / 0 AS by_zero;",
        related: ["round", "cast", "nullif"],
        terms: [
            "rechnen",
            "division",
            "teilen",
            "modulo",
            "rest",
            "plus",
            "minus",
            "mal",
            "ganzzahl",
            "integer division",
        ],
    },
    {
        id: "round",
        category: "numbers",
        name: "ROUND()",
        title: { en: "Round", de: "Runden", context: "to round a number" },
        summary: {
            en: "Rounds to a number of decimals; without one, to a whole number.",
            de: "Rundet auf eine Zahl von Nachkommastellen; ohne Angabe auf eine ganze Zahl.",
        },
        syntax: "ROUND({value})\nROUND({value}, {digits})",
        explain: {
            en: "`ROUND(2.5)` is `3.0`, `ROUND(-2.5)` is `-3.0`: halves go away from zero. The result is still a decimal number; `CAST(ROUND(x) AS INTEGER)` makes it a whole one.",
            de: "`ROUND(2.5)` ist `3.0`, `ROUND(-2.5)` ist `-3.0`: Halbe runden weg von der Null. Das Ergebnis bleibt eine Kommazahl; `CAST(ROUND(x) AS INTEGER)` macht eine ganze daraus.",
        },
        tip: {
            en: "Rounding does not fix the display of trailing zeros: `ROUND(9.9, 2)` stays `9.9`. For `9.90` use `FORMAT('%.2f', 9.9)`.",
            de: "Runden ändert nicht, wie Nullen am Ende angezeigt werden: `ROUND(9.9, 2)` bleibt `9.9`. Für `9.90` nimm `FORMAT('%.2f', 9.9)`.",
        },
        example:
            "SELECT name, price,\n       ROUND(price) AS whole,\n       ROUND(price * 0.85, 2) AS with_discount\nFROM products;",
        related: ["ceil-floor", "printf", "avg"],
        terms: ["runden", "round", "nachkommastellen", "decimals"],
    },
    {
        id: "ceil-floor",
        category: "numbers",
        name: "CEIL() · FLOOR() · TRUNC()",
        title: { en: "Round up or down", de: "Auf- oder abrunden" },
        summary: {
            en: "`CEIL` always rounds up, `FLOOR` always down, `TRUNC` cuts the decimals off.",
            de: "`CEIL` rundet immer auf, `FLOOR` immer ab, `TRUNC` schneidet die Nachkommastellen ab.",
        },
        syntax: "CEIL({value})\nFLOOR({value})\nTRUNC({value})",
        explain: {
            en: 'Good for "how many boxes do I need" (`CEIL(items / 10.0)`) or price bands (`FLOOR(price / 10) * 10`). For negative numbers `FLOOR(-2.5)` is `-3`, `TRUNC(-2.5)` is `-2`.',
            de: "Gut für „wie viele Kartons brauche ich“ (`CEIL(stueck / 10.0)`) oder Preisstufen (`FLOOR(price / 10) * 10`). Bei negativen Zahlen ist `FLOOR(-2.5)` gleich `-3`, `TRUNC(-2.5)` gleich `-2`.",
        },
        example:
            "SELECT name, price,\n       CEIL(price) AS up,\n       FLOOR(price) AS down,\n       FLOOR(price / 10) * 10 AS price_band\nFROM products;",
        related: ["round", "math"],
        terms: ["aufrunden", "abrunden", "ceiling", "floor", "truncate", "abschneiden"],
    },
    {
        id: "math",
        category: "numbers",
        name: "ABS() · POWER() · SQRT() …",
        title: { en: "Maths functions", de: "Mathe-Funktionen" },
        summary: {
            en: "Absolute value, powers, roots, logarithms, and the largest or smallest of several values.",
            de: "Betrag, Potenzen, Wurzeln, Logarithmen und der größte oder kleinste von mehreren Werten.",
        },
        syntax: "ABS({value})  SIGN({value})\nPOWER({value}, {n})  SQRT({value})\nLN({value})  LOG10({value})  PI()\nMAX({value}, {value2})  MIN({value}, {value2})",
        explain: {
            en: "`ABS` drops the minus sign, `SIGN` gives -1, 0 or 1. `MAX(a, b)` with several arguments picks the largest value within the row: `MAX(stock - 5, 0)`, for example, never goes below zero.",
            de: "`ABS` entfernt das Minus, `SIGN` liefert -1, 0 oder 1. `MAX(a, b)` mit mehreren Argumenten nimmt den größten Wert innerhalb der Zeile, `MAX(stock - 5, 0)` fällt also nie unter null.",
        },
        example:
            "SELECT name, stock,\n       ABS(stock - 10) AS distance_to_10,\n       MAX(stock - 5, 0) AS after_selling_5,\n       ROUND(SQRT(price), 2) AS root_of_price\nFROM products;",
        related: ["arithmetic", "ceil-floor"],
        terms: [
            "betrag",
            "absolute",
            "potenz",
            "power",
            "wurzel",
            "root",
            "logarithmus",
            "greatest",
            "least",
            "größter",
            "pi",
        ],
    },
    {
        id: "cast",
        category: "numbers",
        name: "CAST(… AS …)",
        title: { en: "Change the type", de: "Typ umwandeln" },
        summary: {
            en: "Turns text into a number, a number into text, a decimal into a whole number.",
            de: "Macht aus Text eine Zahl, aus einer Zahl Text, aus einer Kommazahl eine ganze.",
        },
        syntax: "CAST({value} AS INTEGER)\nCAST({value} AS REAL)\nCAST({value} AS TEXT)",
        explain: {
            en: "`CAST('42' AS INTEGER)` is the number 42. Casting to `INTEGER` cuts off decimals instead of rounding. Text that is not a number becomes 0, not an error.",
            de: "`CAST('42' AS INTEGER)` ist die Zahl 42. Ein Cast nach `INTEGER` schneidet Nachkommastellen ab, statt zu runden. Text, der keine Zahl ist, wird zu 0, nicht zu einem Fehler.",
        },
        example:
            "SELECT CAST('42' AS INTEGER) AS number,\n       CAST(29.99 AS INTEGER) AS cut_off,\n       CAST(7 AS REAL) / 2 AS decimal_division,\n       CAST(SUBSTR(joined, 1, 4) AS INTEGER) + 1 AS next_year\nFROM customers\nLIMIT 3;",
        related: ["typeof", "arithmetic", "data-types"],
        terms: ["umwandeln", "konvertieren", "convert", "type", "typ", "to_number", "int", "text zu zahl"],
    },
    {
        id: "typeof",
        category: "numbers",
        name: "TYPEOF()",
        title: { en: "What type is this value?", de: "Welchen Typ hat dieser Wert?" },
        summary: {
            en: "Says `integer`, `real`, `text`, `blob` or `null`.",
            de: "Sagt `integer`, `real`, `text`, `blob` oder `null`.",
        },
        syntax: "TYPEOF({value})",
        explain: {
            en: "In SQLite every value has its own type, not every column. `TYPEOF` shows what is really stored, which helps when a comparison behaves strangely because a number was saved as text.",
            de: "In SQLite hat jeder Wert seinen eigenen Typ, nicht jede Spalte. `TYPEOF` zeigt, was wirklich gespeichert ist, und hilft, wenn ein Vergleich seltsam reagiert, weil eine Zahl als Text gespeichert wurde.",
        },
        example:
            "SELECT price, TYPEOF(price),\n       released, TYPEOF(released),\n       '12', TYPEOF('12')\nFROM products\nLIMIT 3;",
        related: ["cast", "data-types"],
        terms: ["typ", "type", "datentyp", "art"],
    },
    {
        id: "random",
        category: "numbers",
        name: "RANDOM()",
        title: { en: "Random numbers and rows", de: "Zufallszahlen und -zeilen" },
        summary: {
            en: "A random whole number; `ORDER BY RANDOM()` shuffles the rows.",
            de: "Eine zufällige ganze Zahl; `ORDER BY RANDOM()` mischt die Zeilen.",
        },
        syntax: "ORDER BY RANDOM() LIMIT {n}\nABS(RANDOM()) % {n}",
        explain: {
            en: "`RANDOM()` returns a huge number, positive or negative. `ABS(RANDOM()) % 6 + 1` rolls a die. `ORDER BY RANDOM() LIMIT 3` picks three random rows.",
            de: "`RANDOM()` liefert eine riesige Zahl, positiv oder negativ. `ABS(RANDOM()) % 6 + 1` würfelt. `ORDER BY RANDOM() LIMIT 3` wählt drei zufällige Zeilen.",
        },
        tip: {
            en: 'In SQL Mastery the dice are loaded on purpose: the same query gives the same "random" result every time, so your work can be checked.',
            de: "In SQL Mastery ist der Zufall absichtlich festgelegt: Dieselbe Abfrage liefert jedes Mal dasselbe „zufällige“ Ergebnis, damit deine Arbeit prüfbar bleibt.",
        },
        example: "SELECT name, ABS(RANDOM()) % 6 + 1 AS dice\nFROM products\nORDER BY RANDOM()\nLIMIT 3;",
        related: ["limit", "arithmetic"],
        terms: ["zufall", "random", "würfeln", "dice", "shuffle", "mischen", "rand", "aleatorio"],
    },
];
