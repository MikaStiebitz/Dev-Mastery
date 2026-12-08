import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { searchCheatSheet, validateCheatSheet, type CheatGroup } from "../src/cheatsheet";
import { CheatSheet } from "../src/ui/CheatSheet";

const GROUPS: CheatGroup[] = [
    {
        id: "basics",
        title: { en: "Basics", de: "Grundlagen" },
        entries: [
            {
                id: "print",
                name: "print()",
                summary: { en: "Show a value", de: "Einen Wert ausgeben" },
                syntax: "print(value)",
                parts: [["sep", { en: "Between values", de: "Zwischen den Werten" }]],
                examples: [["print(1, 2)", { en: "Prints 1 2", de: "Gibt 1 2 aus" }]],
            },
            {
                id: "len",
                name: "len()",
                summary: { en: "Count the items", de: "Elemente zählen" },
                examples: [["len([1, 2])", { en: "Gives 2", de: "Ergibt 2" }]],
            },
        ],
    },
];

describe("cheat sheet data", () => {
    it("finds entries by name, syntax and either language", () => {
        expect(searchCheatSheet(GROUPS, "")).toHaveLength(1);
        expect(searchCheatSheet(GROUPS, "PRINT")[0]!.entries.map(entry => entry.id)).toEqual(["print"]);
        expect(searchCheatSheet(GROUPS, "zählen")[0]!.entries.map(entry => entry.id)).toEqual(["len"]);
        expect(searchCheatSheet(GROUPS, "nothing like it")).toEqual([]);
    });

    it("accepts a sound sheet and names every problem of a broken one", () => {
        expect(validateCheatSheet(GROUPS)).toEqual([]);
        const broken: CheatGroup[] = [
            {
                id: "a",
                title: { en: "A", de: "" },
                entries: [
                    { id: "Bad Id", name: "x", summary: { en: "x", de: "x" }, examples: [] },
                    { id: "dup", name: "x", summary: { en: "x", de: "x" }, examples: [["x", { en: "x", de: "x" }]] },
                    { id: "dup", name: "x", summary: { en: "x", de: "x" }, examples: [["x", { en: "x", de: "x" }]] },
                ],
            },
        ];
        const problems = validateCheatSheet(broken);
        expect(problems).toContain("group \"a\" title: German text is empty");
        expect(problems).toContain("entry \"Bad Id\": the id must be a lowercase slug");
        expect(problems).toContain("entry \"Bad Id\": no example");
        expect(problems).toContain("entry \"dup\" appears twice");
    });
});

describe("CheatSheet", () => {
    it("shows the entries in the learner's language and filters while they type", () => {
        render(<CheatSheet groups={GROUPS} language="de" title="Python-Spickzettel" intro="Zum Nachschlagen." />);
        expect(screen.getByRole("heading", { name: "Grundlagen" })).toBeInTheDocument();
        expect(screen.getByText("Einen Wert ausgeben")).toBeInTheDocument();
        fireEvent.change(screen.getByRole("searchbox", { name: "Spickzettel durchsuchen" }), { target: { value: "zählen" } });
        expect(screen.queryByText("Einen Wert ausgeben")).toBeNull();
        expect(screen.getByText("Elemente zählen")).toBeInTheDocument();
        fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });
        expect(screen.getByText("Nichts gefunden. Probiere ein kürzeres Wort.")).toBeInTheDocument();
    });
});
