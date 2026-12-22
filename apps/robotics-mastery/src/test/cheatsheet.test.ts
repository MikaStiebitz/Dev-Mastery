import { validateCheatSheet } from "@mastery/app/cheatsheet";
import { describe, expect, it } from "vitest";

import { CHEAT_GROUPS } from "~/content/cheatsheet";
import { bridgeState } from "~/lib/robotics";

describe("the robotics formula sheet", () => {
    it("is sound: slugs, both languages, at least one example per entry", () => {
        expect(validateCheatSheet(CHEAT_GROUPS)).toEqual([]);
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
    expect(rows.filter(row => row[0] !== "all open").map(row => states(row[0]))).toEqual([
        ["forward"],
        ["reverse"],
        ["brake"],
        ["short", "short"],
    ]);
});
