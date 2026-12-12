// @vitest-environment node
import { validateCheatSheet } from "@mastery/app/cheatsheet";
import katex from "katex";
import { describe, expect, it } from "vitest";

import { localizeTex } from "~/components/math/Tex";

import { FORMULA_GROUPS } from "~/content/cheatsheet";

function renders(tex: string): string | null {
    const german = localizeTex(tex, "de");
    if (/\\gcd|\\operatorname\{lcm\}|\\text\{ of \}|\\text\{(opposite|adjacent|hypotenuse|distance)\}/.test(german)) {
        return `"${tex}": English words left in the German formula`;
    }
    for (const variant of [tex, german]) {
        try {
            katex.renderToString(variant, { throwOnError: true, strict: "ignore" });
        } catch (error) {
            return `"${variant}": ${(error as Error).message}`;
        }
    }
    return null;
}

const inline = (text: string) => [...text.matchAll(/(?<!\\)\$([^$]+?)(?<!\\)\$/g)].map(match => match[1]!);

describe("the formula collection", () => {
    it("is sound: slugs, both languages, at least one example per entry", () => {
        expect(validateCheatSheet(FORMULA_GROUPS)).toEqual([]);
    });

    it("covers every area of the course, from arithmetic to university", () => {
        expect(FORMULA_GROUPS.length).toBeGreaterThanOrEqual(10);
        expect(FORMULA_GROUPS.flatMap(group => group.entries).length).toBeGreaterThanOrEqual(50);
    });

    it("typesets every formula, label, example and inline formula with KaTeX, in both languages", () => {
        const problems: string[] = [];
        for (const entry of FORMULA_GROUPS.flatMap(group => group.entries)) {
            const tex = [
                entry.syntax ?? "",
                ...(entry.parts ?? []).map(([label]) => label),
                ...entry.examples.map(([example]) => example),
            ];
            const prose = [
                entry.summary,
                ...(entry.parts ?? []).map(([, meaning]) => meaning),
                ...entry.examples.map(([, meaning]) => meaning),
            ].flatMap(text => [text.en, text.de]);
            for (const formula of [...tex.filter(Boolean), ...prose.flatMap(inline)]) {
                const problem = renders(formula);
                if (problem) problems.push(`${entry.id}: ${problem}`);
            }
        }
        expect(problems).toEqual([]);
    });
});
