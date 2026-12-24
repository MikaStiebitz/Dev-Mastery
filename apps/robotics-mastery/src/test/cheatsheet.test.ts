import { validateCheatSheet } from "@mastery/app/cheatsheet";
import { loadCatalogs } from "@mastery/i18n/testing";
import { beforeAll, describe, expect, it } from "vitest";

import { CHEAT_GROUPS } from "~/content/cheatsheet";
import { cheatSheetIn } from "~/lib/cheatsheet";
import { LANGUAGES } from "~/lib/languages";
import { bridgeState } from "~/lib/robotics";
import { catalogs } from "~/locales";

beforeAll(() => loadCatalogs(catalogs));

describe("the robotics formula sheet", () => {
    it.each(LANGUAGES.map(language => language.code))("is sound in %s: slugs, no empty text, examples", language => {
        const groups = cheatSheetIn(CHEAT_GROUPS, language);
        expect(validateCheatSheet(groups)).toEqual([]);
        for (const entry of groups.flatMap(group => group.entries)) {
            for (const line of [entry.syntax ?? "-", ...(entry.parts ?? []), ...entry.examples].map(part =>
                typeof part === "string" ? part : part[0],
            ))
                expect(line.trim(), entry.id).not.toBe("");
            const labels = (entry.parts ?? []).map(part => part[0]);
            expect(new Set(labels).size, `${entry.id}: labels differ`).toBe(labels.length);
        }
    });

    it("shows the words in a formula in the learner's language", () => {
        const pid = (language: string) =>
            cheatSheetIn(CHEAT_GROUPS, language)
                .flatMap(group => group.entries)
                .find(entry => entry.id === "pid")!;
        expect(pid("en").syntax).toContain("e = setpoint − measurement");
        expect(pid("de").syntax).toContain("e = Sollwert − Messwert");
    });
});

it("names the H-bridge switches the way the exercise's model reads them", () => {
    const keys = { S1: "hl", S2: "ll", S3: "hr", S4: "lr" } as const;
    const rows = CHEAT_GROUPS.flatMap(group => group.entries).find(entry => entry.id === "h-bridge")!.parts!;
    const states = (label: string) =>
        label.split(", ").map(combo => {
            const bridge = { hl: false, ll: false, hr: false, lr: false };
            for (const name of combo.split(" + ")) bridge[keys[name as keyof typeof keys]] = true;
            return bridgeState(bridge);
        });
    // The switches are plain strings; "all open" is the one label in words.
    const combos = rows.flatMap(([label]) => (typeof label === "string" ? [label] : []));
    expect(combos.map(states)).toEqual([["forward"], ["reverse"], ["brake"], ["short", "short"]]);
});
