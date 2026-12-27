import { loadCatalogs } from "@mastery/i18n/testing";
import { localize, registerCatalog, textId } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import { DATASETS } from "~/content";
import { CHEAT_ENTRIES, cheatCategories, findCheatEntry } from "~/lib/cheatsheet/entries";
import { searchCheatSheet } from "~/lib/cheatsheet/search";
import { CHEAT_CATEGORIES } from "~/lib/cheatsheet/types";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";
import { CHEAT_UI, type CheatKey } from "~/translations/cheatsheet";

const codes = LANGUAGES.map(language => language.code);
const placeholders = (value: string) => [...value.matchAll(/\{([\w.]+)\}/g)].map(match => match[1]!).sort();
const backticks = (value: string) => (value.match(/`/g) ?? []).length;

beforeAll(() => loadCatalogs(catalogs));

describe("cheat sheet entries", () => {
    it("have unique ids that work as anchors", () => {
        const ids = CHEAT_ENTRIES.map(entry => entry.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
    });

    it("fill every topic, and every topic has a name", () => {
        expect(cheatCategories().map(group => group.category)).toEqual([...CHEAT_CATEGORIES]);
        for (const category of CHEAT_CATEGORIES) {
            expect(CHEAT_UI[`cheat.cat.${category}`]?.en).toBeTruthy();
        }
    });

    it("point only at entries that exist, and never at themselves", () => {
        for (const entry of CHEAT_ENTRIES) {
            for (const id of entry.related ?? []) {
                expect(findCheatEntry(id), `${entry.id} → ${id}`).toBeDefined();
                expect(id).not.toBe(entry.id);
            }
        }
    });

    it("have every text in every language, with code marks that close", () => {
        for (const entry of CHEAT_ENTRIES) {
            for (const field of ["title", "summary", "explain", "tip"] as const) {
                const text = entry[field];
                if (!text) continue;
                for (const language of codes) {
                    expect(localize(text, language).trim(), `${entry.id}.${field}.${language}`).not.toBe("");
                    expect(backticks(localize(text, language)) % 2, `${entry.id}.${field}.${language}`).toBe(0);
                }
            }
        }
    });

    it("name every hole and every comment of their syntax", () => {
        for (const entry of CHEAT_ENTRIES) {
            for (const hole of placeholders(entry.syntax)) {
                const key = `cheat.${hole.startsWith("note.") ? hole : `hole.${hole}`}` as CheatKey;
                expect(CHEAT_UI[key]?.en, `${entry.id}: {${hole}}`).toBeTruthy();
            }
        }
    });

    it("only give variants for datasets the playground has", () => {
        const ids = DATASETS.map(dataset => dataset.id);
        for (const entry of CHEAT_ENTRIES) {
            for (const id of Object.keys(entry.variants ?? {})) expect(ids, entry.id).toContain(id);
        }
    });
});

describe("cheat sheet strings", () => {
    it("have the same placeholders in every language", () => {
        for (const [key, text] of Object.entries(CHEAT_UI)) {
            for (const language of codes) {
                const shown = localize(text, language);
                expect(shown.trim(), `${key} ${language}`).not.toBe("");
                expect(placeholders(shown), `${key} ${language}`).toEqual(placeholders(text.en));
            }
        }
    });
});

describe("cheat sheet search", () => {
    const first = (query: string, language: "en" | "de" = "en") =>
        searchCheatSheet(CHEAT_ENTRIES, query, language)[0]?.id;

    it("puts the entry whose name was typed first", () => {
        expect(first("left join")).toBe("left-join");
        expect(first("GROUP BY")).toBe("group-by");
        expect(first("coalesce")).toBe("coalesce");
        expect(first("having")).toBe("having");
        expect(first("lag")).toBe("lag-lead");
    });

    it("understands words in either language, accents and ß included", () => {
        expect(first("zählen", "de")).toBe("count");
        expect(first("durchschnitt", "de")).toBe("avg");
        expect(first("average", "de")).toBe("avg");
        expect(first("größter", "de")).toBe("min-max");
        expect(first("GRÖSSTER", "de")).toBe("min-max");
    });

    it("finds names other databases use", () => {
        expect(first("nvl")).toBe("ifnull");
        expect(first("datediff")).toBe("julianday");
        const top = searchCheatSheet(CHEAT_ENTRIES, "top", "en").map(entry => entry.id);
        expect(top.slice(0, 2)).toEqual(expect.arrayContaining(["limit", "top-per-group"]));
    });

    it("needs every word to match, and an empty query finds nothing", () => {
        expect(searchCheatSheet(CHEAT_ENTRIES, "join xylophone", "en")).toEqual([]);
        expect(searchCheatSheet(CHEAT_ENTRIES, "   ", "en")).toEqual([]);
    });

    it("reads the language on screen and English", () => {
        const { en } = findCheatEntry("avg")!.title;
        const withTitle = (language: "fa" | "hi" | "tr", title: string, query: string) => {
            registerCatalog(language, { ui: {}, text: { [textId(en)]: title } });
            return searchCheatSheet(CHEAT_ENTRIES, query, language)[0]?.id;
        };
        expect(withTitle("tr", "Işıklı Ortalama", "ISIKLI ORTALAMA")).toBe("avg");
        expect(withTitle("fa", "میانگینِ ستون‌ها", "ميانگين، ستونها")).toBe("avg");
        expect(withTitle("hi", "औसत निकालना", "औसत")).toBe("avg");
        expect(withTitle("hi", "औसत निकालना", "average")).toBe("avg");
    });
});
