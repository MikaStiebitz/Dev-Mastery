import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { searchCheatSheet, showLine, validateCheatSheet, type CheatGroup } from "../src/cheatsheet";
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
    it("finds entries by name, syntax and words in the learner's language or English", () => {
        const found = (query: string, language: string) =>
            searchCheatSheet(GROUPS, query, language).flatMap(group => group.entries.map(entry => entry.id));
        expect(found("", "en")).toHaveLength(2);
        expect(found("PRINT", "de")).toEqual(["print"]);
        expect(found("zählen", "de")).toEqual(["len"]);
        expect(found("zahlen", "de")).toEqual(["len"]);
        expect(found("count", "de")).toEqual(["len"]);
        expect(found("nothing like it", "en")).toEqual([]);
        const coded: CheatGroup[] = [
            { ...GROUPS[0]!, entries: [{ ...GROUPS[0]!.entries[0]!, summary: { en: "Use `sep` here", de: "" } }] },
        ];
        expect(searchCheatSheet(coded, "use sep here", "en")).toHaveLength(1);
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
        expect(problems).toContain('group "a" title: German text is empty');
        expect(problems).toContain('entry "Bad Id": the id must be a lowercase slug');
        expect(problems).toContain('entry "Bad Id": no example');
        expect(problems).toContain('entry "dup" appears twice');
    });

    it("takes a text where code has words in it: in search and in the checks", () => {
        const entry = GROUPS[0]!.entries[0]!;
        const sheet = (syntax: { en: string; de: string }): CheatGroup[] => [
            { ...GROUPS[0]!, entries: [{ ...entry, syntax, parts: [[syntax, entry.summary]] }] },
        ];
        const formula = sheet({ en: "e = setpoint − measurement", de: "e = Sollwert − Messwert" });
        expect(validateCheatSheet(formula)).toEqual([]);
        expect(searchCheatSheet(formula, "sollwert", "de")).toHaveLength(1);
        expect(searchCheatSheet(formula, "setpoint", "de")).toHaveLength(1);
        expect(validateCheatSheet(sheet({ en: "e = 1", de: "" }))).toContain('entry "print": part 1 has no label');
    });

    it("draws code and formulas from left to right, a prompt in words like a sentence", () => {
        const line = (fa: string) => showLine({ en: "x", de: "x", fa }, "fa");
        expect(showLine("git add .", "fa")).toEqual({ text: "git add .", dir: "ltr" });
        expect(showLine({ en: "Role", de: "Rolle" }, "de")).toEqual({ text: "Rolle", dir: "ltr" });
        expect(line("e = هدف − مقدار")).toEqual({ text: "e = \u2068هدف\u2069 − \u2068مقدار\u2069", dir: "ltr" });
        expect(line("فایل `.env` را نخوان.")).toEqual({ text: "فایل `.env` را نخوان.", dir: "rtl" });
        expect(line("سریع با 2xx جواب بده")).toEqual({ text: "سریع با \u20662xx\u2069 جواب بده", dir: "rtl" });
    });
});

describe("CheatSheet", () => {
    it("shows the entries in the learner's language and filters while they type", () => {
        render(<CheatSheet groups={GROUPS} language="de" title="Python-Spickzettel" intro="Zum Nachschlagen." />);
        expect(screen.getByRole("heading", { name: "Grundlagen" })).toBeInTheDocument();
        expect(screen.getByText("Einen Wert ausgeben")).toBeInTheDocument();
        fireEvent.change(screen.getByRole("searchbox", { name: "Spickzettel durchsuchen" }), {
            target: { value: "zählen" },
        });
        expect(screen.queryByText("Einen Wert ausgeben")).toBeNull();
        expect(screen.getByText("Elemente zählen")).toBeInTheDocument();
        fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });
        expect(screen.getByText("Nichts gefunden. Probiere ein kürzeres Wort.")).toBeInTheDocument();
    });

    it("copies a line without the direction marks in it", async () => {
        const writeText = vi.fn(() => Promise.resolve());
        vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { clipboard: { writeText } }));
        const entry = GROUPS[0]!.entries[0]!;
        const groups: CheatGroup[] = [
            {
                ...GROUPS[0]!,
                entries: [{ ...entry, syntax: { en: "I = U / R", de: "I = U / R", fa: "شدت = U / R" } }],
            },
        ];
        render(<CheatSheet groups={groups} language="fa" title="برگه" intro="" />);
        fireEvent.click(screen.getByRole("button", { name: /شدت = U/ }));
        expect(writeText).toHaveBeenCalledWith("شدت = U / R");
        await waitFor(() => expect(screen.getAllByRole("status").some(status => status.textContent)).toBe(true));
        vi.unstubAllGlobals();
    });

    it("shows code in a sentence as code, and a sheet of plain code in its own order in Persian", () => {
        const groups: CheatGroup[] = [
            {
                id: "cli",
                title: { en: "Commands", de: "Befehle" },
                entries: [
                    {
                        id: "no",
                        name: "no",
                        summary: {
                            en: "`no` undoes a command",
                            de: "`no` nimmt zurück",
                            fa: "`no` فرمان را لغو می‌کند",
                        },
                        examples: [["no shutdown", { en: "up/up", de: "up/up", same: true }]],
                    },
                ],
            },
        ];
        render(<CheatSheet groups={groups} language="fa" title="برگه تقلب" intro="" />);
        expect(screen.getByText("no", { selector: "p code" })).toBeInTheDocument();
        expect(screen.getByText("no shutdown")).toHaveAttribute("dir", "ltr");
    });
});
