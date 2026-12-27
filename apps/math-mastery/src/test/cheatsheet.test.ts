// @vitest-environment node
import { searchCheatSheet, validateCheatSheet } from "@mastery/app/cheatsheet";
import { loadCatalogs } from "@mastery/i18n/testing";
import { beforeAll, describe, expect, it } from "vitest";

import { FORMULA_GROUPS } from "~/content/cheatsheet";
import { catalogs } from "~/locales";

import { expectFormulas, expectSharedTex } from "./texts";

beforeAll(() => loadCatalogs(catalogs));

const entriesFound = (query: string, language: string) =>
    searchCheatSheet(FORMULA_GROUPS, query, language).flatMap(group => group.entries.map(entry => entry.id));

describe("the formula collection", () => {
    it("is sound: slugs, both languages, at least one example per entry", () => {
        expect(validateCheatSheet(FORMULA_GROUPS)).toEqual([]);
    });

    it("covers every area of the course, from arithmetic to university", () => {
        expect(FORMULA_GROUPS.length).toBeGreaterThanOrEqual(10);
        expect(FORMULA_GROUPS.flatMap(group => group.entries).length).toBeGreaterThanOrEqual(50);
    });

    it("typesets every formula, label, example and inline formula with KaTeX, in every language", () => {
        for (const entry of FORMULA_GROUPS.flatMap(group => group.entries)) {
            for (const tex of [
                entry.syntax ?? "",
                ...(entry.parts ?? []).map(([label]) => label),
                ...entry.examples.map(([example]) => example),
            ])
                if (tex) expectSharedTex(tex, entry.id);
            for (const text of [
                entry.summary,
                ...(entry.parts ?? []).map(([, meaning]) => meaning),
                ...entry.examples.map(([, meaning]) => meaning),
            ])
                expectFormulas(text, entry.id);
        }
    });

    it("finds a formula by its English name and in any spelling of the digits", () => {
        const english = entriesFound("pythagoras", "en");
        expect(english.length).toBeGreaterThan(0);
        for (const language of ["es", "fa", "hi", "pt-BR", "tr"])
            expect(entriesFound("Pythagoras", language), language).toEqual(expect.arrayContaining(english));
        expect(entriesFound("۲", "fa")).toEqual(entriesFound("2", "fa"));
        expect(entriesFound("PYTHAGORAS", "de").length).toBeGreaterThan(0);
    });
});
