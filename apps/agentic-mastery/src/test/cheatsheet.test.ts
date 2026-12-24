import { validateCheatSheet } from "@mastery/app/cheatsheet";
import { loadCatalogs } from "@mastery/i18n/testing";
import { beforeAll, describe, expect, it } from "vitest";

import { CHEAT_SHEET, cheatGroups, cheatSheetFor } from "~/content/cheatsheet";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

const CODES = LANGUAGES.map(({ code }) => code);
beforeAll(() => loadCatalogs(catalogs));

describe("the agentic cheat sheet", () => {
    it("is sound in every language: slugs, texts, at least one example per entry", () => {
        for (const language of CODES) expect(validateCheatSheet(cheatGroups(language)), language).toEqual([]);
    });

    it("keeps every syntax on one line (the page shows it on one line; longer code is an example)", () => {
        for (const language of CODES) {
            for (const group of cheatGroups(language)) {
                for (const entry of group.entries) {
                    expect(entry.syntax ?? "", `${language} ${entry.id}`).not.toMatch(/\n/);
                    expect((entry.syntax ?? "").length, `${language} ${entry.id}`).toBeLessThanOrEqual(80);
                }
            }
        }
    });

    it("shows German labels and prompts in German, and leaves code alone", () => {
        const german = cheatGroups("de").flatMap(group => group.entries);
        const english = cheatGroups("en").flatMap(group => group.entries);
        const entry = (list: typeof german, id: string) => list.find(item => item.id === id)!;
        expect(entry(german, "prompt-parts").parts?.map(([label]) => label)).toEqual([
            "Rolle",
            "Aufgabe",
            "Kontext",
            "Beispiele",
            "Format",
            "Grenzen",
        ]);
        expect(entry(english, "prompt-parts").parts?.[0]?.[0]).toBe("Role");
        expect(entry(german, "permissions").examples[0]?.[0]).toMatch(/^Führe nie Befehle aus/);
        // Code (a config file, a field name) is the same in both.
        expect(entry(german, "mcp-config").examples[0]?.[0]).toBe(entry(english, "mcp-config").examples[0]?.[0]);
        expect(entry(german, "mcp-config").parts?.map(([label]) => label)).toEqual([
            "stdio",
            "Streamable HTTP",
            "env / ${VAR}",
        ]);
        // Every label or prompt written for both languages really has both.
        for (const group of CHEAT_SHEET) {
            for (const item of group.entries) {
                const texts = [
                    item.syntax,
                    ...(item.parts ?? []).map(([label]) => label),
                    ...item.examples.map(([code]) => code),
                ];
                for (const text of texts) {
                    if (text === undefined || typeof text === "string") continue;
                    expect(text.en.trim(), item.id).not.toBe("");
                    expect(text.de.trim(), item.id).not.toBe("");
                }
            }
        }
    });

    it("hands the page the same array for a language every time", () => {
        for (const language of CODES) expect(cheatSheetFor(language), language).toBe(cheatSheetFor(language));
        expect(cheatSheetFor("en")).toBe(cheatSheetFor("fr"));
        expect(cheatSheetFor("de")).not.toBe(cheatSheetFor("en"));
    });
});
