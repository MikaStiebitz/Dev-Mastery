import { describe, expect, it } from "vitest";

import { findLevel } from "~/content";
import { PLAYGROUND_DATASET_KEY, PLAYGROUND_DRAFT_KEY } from "~/lib/errors/links";
import { ERROR_ENTRIES, entriesByCategory } from "~/lib/errors/entries";
import { search } from "~/lib/errors/search";
import { errorIndex } from "~/lib/errors/searchDocs";
import { ERROR_CATEGORIES } from "~/lib/errors/types";
import { ERROR_TEXT, FINDER_UI } from "~/translations/errorFinder";

/**
 * The error finder's data. The entries are run against real SQLite in errorFinderData.test.ts;
 * this file checks everything around them: texts in both languages, links that lead somewhere,
 * and that the search finds the entry a pasted message belongs to.
 */

const slugs = ERROR_ENTRIES.map(entry => entry.slug);
const top = (query: string) => search(errorIndex, query)[0]?.id;

describe("entries", () => {
    it("have unique slugs that are safe in a URL", () => {
        expect(new Set(slugs).size).toBe(slugs.length);
        for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    });

    it("have an error message exactly when they are errors, and an outcome when they are silent", () => {
        for (const entry of ERROR_ENTRIES) {
            if (entry.kind === "error") {
                expect(entry.message, entry.slug).toBeTruthy();
                expect(entry.bad, entry.slug).toBeUndefined();
            } else {
                expect(entry.message, entry.slug).toBeUndefined();
                expect(entry.bad, entry.slug).toBeDefined();
                expect(entry.good, entry.slug).toBeDefined();
            }
        }
    });

    it("never repeat an error message", () => {
        const messages = ERROR_ENTRIES.flatMap(entry => (entry.message ? [entry.message] : []));
        expect(new Set(messages).size).toBe(messages.length);
    });

    it("put every entry in a known category, and every category has entries", () => {
        for (const entry of ERROR_ENTRIES) expect(ERROR_CATEGORIES).toContain(entry.category);
        expect(
            entriesByCategory()
                .map(group => group.category)
                .sort(),
        ).toEqual([...ERROR_CATEGORIES].sort());
    });

    it("only point to levels that exist, or to the playground", () => {
        for (const entry of ERROR_ENTRIES) {
            if (!entry.practice || entry.practice === "playground") continue;
            expect(findLevel(entry.practice), `${entry.slug} → ${entry.practice}`).toBeDefined();
        }
    });

    it("only list related entries that exist, never themselves", () => {
        for (const entry of ERROR_ENTRIES) {
            for (const related of entry.related) {
                expect(slugs, `${entry.slug} → ${related}`).toContain(related);
                expect(related).not.toBe(entry.slug);
            }
        }
    });
});

describe("texts", () => {
    it("exist in German and English for every entry, and for nothing else", () => {
        expect(Object.keys(ERROR_TEXT).sort()).toEqual([...slugs].sort());
        for (const slug of slugs) {
            for (const language of ["en", "de"] as const) {
                const text = ERROR_TEXT[slug]![language];
                for (const field of ["title", "summary", "cause", "fix"] as const) {
                    expect(text[field].trim().length, `${slug} ${language} ${field}`).toBeGreaterThan(8);
                    // Inline code is marked with backticks; an odd count would swallow the rest of the line.
                    expect(text[field].split("`").length % 2, `${slug} ${language} ${field}`).toBe(1);
                }
            }
        }
    });

    it("have the same interface keys and placeholders in both languages", () => {
        expect(Object.keys(FINDER_UI.de).sort()).toEqual(Object.keys(FINDER_UI.en).sort());
        const placeholders = (value: string) => [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
        for (const key of Object.keys(FINDER_UI.en) as (keyof typeof FINDER_UI.en)[]) {
            expect(placeholders(FINDER_UI.de[key]), key).toEqual(placeholders(FINDER_UI.en[key]));
        }
    });

    it("name every category", () => {
        for (const category of ERROR_CATEGORIES) {
            expect(FINDER_UI.en[`finder.cat.${category}` as keyof typeof FINDER_UI.en]).toBeTruthy();
        }
    });
});

describe("playground hand-off", () => {
    it("uses the keys the playground reads", async () => {
        const { PLAYGROUND_DATASET_KEY: datasetKey } = await import("~/components/Playground");
        const { DRAFT_KEY_PREFIX } = await import("~/components/console/useSqlConsole");
        expect(PLAYGROUND_DATASET_KEY).toBe(datasetKey);
        expect(PLAYGROUND_DRAFT_KEY).toBe(`${DRAFT_KEY_PREFIX}playground`);
    });
});

describe("search", () => {
    it("finds an entry by the exact message SQLite printed", () => {
        for (const entry of ERROR_ENTRIES) {
            if (entry.message) expect(top(entry.message), entry.message).toBe(entry.slug);
        }
    });

    it("finds a message with its prefix, as the sqlite3 shell and other tools print it", () => {
        expect(top("Error: no such column: price2")).toBe("no-such-column");
        expect(top('Parse error: near "FROM": syntax error')).toBe("trailing-comma");
        expect(top("Runtime error: UNIQUE constraint failed: customers.email")).toBe("unique-constraint");
    });

    it("finds an entry by what people say, in English and German", () => {
        expect(top("where null finds nothing")).toBe("equals-null");
        expect(
            search(errorIndex, "count in where")
                .slice(0, 2)
                .map(hit => hit.id),
        ).toContain("aggregate-in-where");
        expect(top("show tables")).toBe("show-tables");
        expect(top("limit 5 top sql server")).toBe("top");
        expect(top("spalte gibt es nicht")).toBe("no-such-column");
        expect(top("anführungszeichen word kopiert")).toBe("smart-quotes");
        expect(top("alles gelöscht ohne where")).toBe("delete-without-where");
    });

    it("forgives a typo and a half-typed word", () => {
        expect(top("ambigous column")).toBe("ambiguous-column");
        expect(top("unique constr")).toBe("unique-constraint");
    });

    it("returns nothing for words that mean nothing", () => {
        expect(search(errorIndex, "zzzzzz qqqqq")).toEqual([]);
    });
});
