import { plainLine, validateCheatSheet } from "@mastery/app/cheatsheet";
import { loadCatalogs } from "@mastery/i18n/testing";
import { beforeAll, describe, expect, it } from "vitest";

import { CHEAT_SHEET } from "~/content/cheatsheet";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

const CODES = LANGUAGES.map(({ code }) => code);
beforeAll(() => loadCatalogs(catalogs));

describe("the agentic cheat sheet", () => {
    it("is sound in every language: slugs, texts, at least one example per entry", () => {
        expect(validateCheatSheet(CHEAT_SHEET)).toEqual([]);
    });

    it("keeps every syntax on one line (the page shows it on one line; longer code is an example)", () => {
        for (const language of CODES) {
            for (const entry of CHEAT_SHEET.flatMap(group => group.entries)) {
                const syntax = plainLine(entry.syntax ?? "", language);
                expect(syntax, `${language} ${entry.id}`).not.toMatch(/\n/);
                expect(syntax.length, `${language} ${entry.id}`).toBeLessThanOrEqual(80);
            }
        }
    });

    it("shows German labels and prompts in German, and leaves code alone", () => {
        const entry = (id: string) => CHEAT_SHEET.flatMap(group => group.entries).find(item => item.id === id)!;
        const labels = (id: string, language: string) =>
            (entry(id).parts ?? []).map(([label]) => plainLine(label, language));
        expect(labels("prompt-parts", "de")).toEqual([
            "Rolle",
            "Aufgabe",
            "Kontext",
            "Beispiele",
            "Format",
            "Vorgaben",
        ]);
        expect(labels("prompt-parts", "en")[0]).toBe("Role");
        expect(plainLine(entry("permissions").examples[0]![0], "de")).toMatch(/^Führe nie Befehle aus/);
        // Code (a config file, a field name) is the same in both.
        const [config] = entry("mcp-config").examples[0]!;
        expect(plainLine(config, "de")).toBe(plainLine(config, "en"));
        expect(labels("mcp-config", "de")).toEqual(["stdio", "Streamable HTTP", "env / ${VAR}"]);
    });
});
