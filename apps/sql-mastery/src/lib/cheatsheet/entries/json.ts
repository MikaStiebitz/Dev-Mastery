import type { CheatEntry } from "../types";

/** JSON: reading and building it. Built into SQLite. */
export const JSON_ENTRIES: CheatEntry[] = [
    {
        id: "json-extract",
        category: "json",
        name: "->> · JSON_EXTRACT()",
        title: { en: "Read a value from JSON", de: "Einen Wert aus JSON lesen" },
        summary: {
            en: "Takes one field out of JSON text by its path, like `$.city`.",
            de: "Holt ein Feld über seinen Pfad aus JSON-Text, etwa `$.city`.",
        },
        syntax: "{json} ->> '$.{field}'\nJSON_EXTRACT({json}, '$.{field}')",
        explain: {
            en: "`->>` returns a plain value (text, number), `->` returns JSON again, which is useful for nested data. `$.tags[0]` reads the first element of an array.",
            de: "`->>` liefert einen einfachen Wert (Text, Zahl), `->` wieder JSON, praktisch für verschachtelte Daten. `$.tags[0]` liest das erste Element einer Liste.",
        },
        example:
            'WITH events(data) AS (\n    VALUES (\'{"user": "anna", "items": 3, "tags": ["sale", "gift"]}\'),\n           (\'{"user": "ben", "items": 1, "tags": []}\')\n)\nSELECT data ->> \'$.user\' AS user,\n       data ->> \'$.items\' AS items,\n       data ->> \'$.tags[0]\' AS first_tag\nFROM events;',
        related: ["json-build", "json-each"],
        terms: ["json", "extract", "pfad", "path", "feld", "field", "->", "->>"],
    },
    {
        id: "json-build",
        category: "json",
        name: "JSON_OBJECT() · JSON_GROUP_ARRAY()",
        title: { en: "Build JSON from rows", de: "JSON aus Zeilen bauen" },
        summary: {
            en: "Turns columns into a JSON object and a group of rows into a JSON array.",
            de: "Macht aus Spalten ein JSON-Objekt und aus einer Gruppe von Zeilen eine JSON-Liste.",
        },
        syntax: "JSON_OBJECT('{name}', {column}, …)\nJSON_GROUP_ARRAY({value})",
        explain: {
            en: "Ready for an app or an API: one row per category with all its products as a list. `JSON_GROUP_ARRAY` is an aggregate, so it goes with `GROUP BY`.",
            de: "Fertig für eine App oder eine API: eine Zeile pro Kategorie mit allen Produkten als Liste. `JSON_GROUP_ARRAY` ist eine Aggregatfunktion und gehört zu `GROUP BY`.",
        },
        example:
            "SELECT category,\n       JSON_GROUP_ARRAY(JSON_OBJECT('name', name, 'price', price)) AS products\nFROM products\nGROUP BY category;",
        related: ["json-extract", "group-concat"],
        terms: ["json", "objekt", "array", "liste", "api", "export"],
    },
    {
        id: "json-each",
        category: "json",
        name: "JSON_EACH()",
        title: { en: "One row per JSON element", de: "Eine Zeile pro JSON-Element" },
        summary: {
            en: "Unpacks a JSON array into rows you can filter, join and count.",
            de: "Packt eine JSON-Liste in Zeilen aus, die du filtern, verbinden und zählen kannst.",
        },
        syntax: "SELECT value FROM JSON_EACH({json})",
        explain: {
            en: "`JSON_EACH` is a table function: it stands after `FROM` or in a join and returns a `value` column (plus `key` and others). Handy for lists stored in one cell.",
            de: "`JSON_EACH` ist eine Tabellenfunktion: Sie steht nach `FROM` oder in einem Join und liefert eine Spalte `value` (plus `key` und weitere). Praktisch für Listen, die in einer Zelle stecken.",
        },
        example: "SELECT p.name\nFROM products AS p\nJOIN JSON_EACH('[1, 4, 7]') AS wish ON wish.value = p.id;",
        related: ["json-extract", "in"],
        terms: ["json", "unnest", "explode", "array to rows", "liste auspacken", "table function"],
    },
];
