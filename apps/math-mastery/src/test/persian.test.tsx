import { withoutMarks } from "@mastery/i18n/bidi";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mathApp } from "~/app.config";
import { CheatSheetPage } from "~/components/cheatsheet/CheatSheetPage";
import { SimView } from "~/components/lesson/Interactive";
import { LessonBlocks } from "~/components/lesson/LessonView";
import { CalculatorPad } from "~/components/math/Calculator";
import { Plane } from "~/components/math/Plane";
import { formulasOf, renderTex } from "~/components/math/Tex";
import { PlotterPage } from "~/components/plotter/PlotterPage";
import { RichText } from "~/components/RichText";
import { TaskCard } from "~/components/tasks/TaskCard";
import { LanguageProvider, useI18n, type Translate } from "~/contexts/LanguageContext";
import type { GraphTask, Localized, NumberTask, PointsTask, SetTask } from "~/content/types";
import type { Language } from "~/lib/languages";
import { certificateSvg, fittingSize } from "~/lib/certificate";
import { progressStore } from "~/lib/progress";

// The pages under test bring the family's bar with them, which asks the router where it is.
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
// The calculator asks whether to put the cursor back after a key, which a phone does not want.
vi.stubGlobal("matchMedia", () => ({ matches: true }));

/** What changes in a right-to-left page, and what must not: maths runs from left to right everywhere. */

const text = (fa: string): Localized => ({ en: "text", de: "Text", fa });

async function renderIn(language: Language, node: React.ReactNode) {
    localStorage.setItem(mathApp.storageKeys.language, language);
    localStorage.setItem(mathApp.storageKeys.languageExplicit, "1");
    const view = render(
        <LanguageProvider>
            {node}
            <Loaded />
        </LanguageProvider>,
    );
    // The catalog of the language loads on demand.
    await screen.findByText(`language: ${language}`);
    return view;
}

/** The words of the page under test: a button is looked for by the name it has in that language. */
let t: Translate;

function Loaded() {
    const i18n = useI18n();
    t = i18n.t;
    return <i>{`language: ${i18n.language}`}</i>;
}

const isLeftToRight = (element: Element | null) => element?.closest("[dir]")?.getAttribute("dir") === "ltr";

beforeEach(() => {
    localStorage.clear();
    progressStore.reset();
});
afterEach(cleanup);

describe("a page in Persian", () => {
    it("keeps the line of an answer field left to right and reads Persian digits", async () => {
        const task: NumberTask = {
            id: "t",
            kind: "number",
            prompt: text("معادلهٔ $x + 3 = 5.5$ را حل کن."),
            explain: text("پس x = 2.5 است."),
            fields: [{ answer: 2.5, label: "$x =$", unit: "cm" }],
        };
        const { container } = await renderIn("fa", <TaskCard task={task} number={1} count={1} onDone={() => {}} />);
        const field = screen.getByRole("textbox");
        expect(isLeftToRight(field)).toBe(true);
        expect(isLeftToRight(screen.getByText("cm"))).toBe(true);
        fireEvent.change(field, { target: { value: "۲٫۵" } });
        fireEvent.keyDown(field, { key: "Enter" });
        // The bare formula in the explanation is an island of its own.
        expect(container.textContent).toContain("پس \u2066x = 2.5\u2069 است.");
    });

    it("keeps typed points and their chips left to right", async () => {
        const task: PointsTask = {
            id: "p",
            kind: "points",
            prompt: text("نقطه را بگذار."),
            explain: text("خوب."),
            view: [-5, 5, -5, 5],
            answer: [[-2, 3]],
        };
        const { container } = await renderIn("fa", <TaskCard task={task} number={1} count={1} onDone={() => {}} />);
        const [x, y] = screen.getAllByRole("textbox");
        expect(isLeftToRight(x!)).toBe(true);
        fireEvent.change(x!, { target: { value: "−۲" } });
        fireEvent.change(y!, { target: { value: "۳" } });
        fireEvent.submit(container.querySelector("form")!);
        expect(isLeftToRight(screen.getByText(/\(-2 \| 3\)/))).toBe(true);
    });

    it("keeps the sign of a slider's value in front of it", async () => {
        const task: GraphTask = {
            id: "g",
            kind: "graph",
            prompt: text("نمودار را جابه‌جا کن."),
            explain: text("خوب."),
            expr: "x + b",
            view: [-5, 5, -5, 5],
            sliders: [{ name: "b", min: -3, max: 3, step: 1, value: -2 }],
            target: { b: 1 },
        };
        await renderIn("fa", <TaskCard task={task} number={1} count={1} onDone={() => {}} />);
        expect(isLeftToRight(screen.getByText("-2", { selector: "span" }))).toBe(true);
        expect(isLeftToRight(screen.getByRole("slider"))).toBe(true);
    });

    it("keeps the calculator, the plotter's table and a table of formulas left to right", async () => {
        await renderIn("fa", <CalculatorPad />);
        expect(isLeftToRight(screen.getByRole("button", { name: "7" }))).toBe(true);
        cleanup();

        const { container } = await renderIn("fa", <PlotterPage />);
        expect(isLeftToRight(container.querySelector("table"))).toBe(true);
        cleanup();

        const lesson = await renderIn(
            "fa",
            <LessonBlocks
                blocks={[
                    { type: "table", head: ["$x$", "$y$"], rows: [["1", "2"]] },
                    { type: "table", head: [text("نام"), text("فرمول")], rows: [[text("مربع"), "$a^2$"]] },
                ]}
            />,
        );
        const [formulas, words] = lesson.container.querySelectorAll("table");
        expect(formulas).toHaveAttribute("dir", "ltr");
        expect(words).not.toHaveAttribute("dir");
    });

    it("gives a Persian or Hindi word in a fraction the height KaTeX cannot know, and Latin words none", () => {
        for (const word of ["مقابل", "सम्मुख"]) {
            const html = renderTex(`\\frac{\\text{${word}}}{2}`);
            // The letters stay in one piece, so they join.
            expect(html).toContain(`>${word}</span>`);
            expect(html).toContain("katex-rule");
        }
        expect(renderTex("\\frac{\\text{opposite}}{2}")).not.toContain("katex-rule");
    });

    it("sets words and formulas of one paragraph side by side", async () => {
        const Mixed = () => <RichText text={useI18n().pick(text("اگر $x > 2$ باشد، **3 + x** بزرگ‌تر از 5 است."))} />;
        const { container } = await renderIn("fa", <Mixed />);
        expect(container.querySelector(".katex")).not.toBeNull();
        expect(container.querySelector("strong")?.textContent).toBe("\u20663 + x\u2069");
    });

    it("takes a Persian semicolon between two solutions, and writes one that keeps the line left to right", async () => {
        const task: SetTask = { id: "s", kind: "set", prompt: text("حل کن."), explain: text("خوب."), answer: [-1, 3] };
        await renderIn("fa", <TaskCard task={task} number={1} count={1} onDone={() => {}} />);
        const field = screen.getByRole("textbox");
        fireEvent.change(field, { target: { value: "-۱؛ ۳" } });
        expect(field).toHaveValue("-۱; ۳");
        fireEvent.keyDown(field, { key: "Enter" });
        expect(screen.getByText(t("task.right"))).toBeInTheDocument();
    });
});

describe("a line with a formula", () => {
    it("never begins with the punctuation behind the formula", async () => {
        const { container } = await renderIn("hi", <RichText text="तब $x = 5$। और $x$ बड़ा है" />);
        // The word joiner stands in front of the danda, and not in front of a space.
        expect(container.textContent?.match(/\u2060./g)).toEqual(["\u2060।"]);
    });

    it("takes a wide one apart at its gaps, but not the rows of an environment", () => {
        expect(formulasOf("a = b \\qquad c = d\\quad e")).toEqual(["a = b", "c = d", "e"]);
        const rows = "\\begin{gathered} a \\quad b \\\\ c \\end{gathered}";
        expect(formulasOf(rows)).toEqual([rows]);
    });
});

describe("numbers on the page", () => {
    it("uses the decimal sign of the language in the calculator", async () => {
        for (const [language, key, result] of [
            ["en", ".", "= 2.5"],
            ["es", ",", "= 2,5"],
            ["tr", ",", "= 2,5"],
            ["fa", ".", "= 2.5"],
        ] as const) {
            await renderIn(language, <CalculatorPad />);
            fireEvent.change(screen.getByRole("textbox"), { target: { value: "5/2" } });
            expect(screen.getByText(result)).toBeInTheDocument();
            fireEvent.change(screen.getByRole("textbox"), { target: { value: "" } });
            // The key types what it shows, and the calculator reads it
            for (const label of ["2", key, "5"]) fireEvent.click(screen.getByText(label, { selector: "button" }));
            expect(screen.getByRole("textbox")).toHaveValue(`2${key}5`);
            expect(screen.getByText(result)).toBeInTheDocument();
            cleanup();
        }
    });

    it("writes the solution it shows and the numbers on an axis with the decimal sign of the language", async () => {
        const task: NumberTask = {
            id: "t",
            kind: "number",
            prompt: text("?"),
            explain: text("!"),
            fields: [{ answer: 2.5 }],
        };
        for (const [language, solution, tick] of [
            ["en", "2.5", "0.2"],
            ["de", "2,5", "0,2"],
            ["pt-BR", "2,5", "0,2"],
            ["fa", "2.5", "0.2"],
        ] as const) {
            await renderIn(
                language,
                <>
                    <TaskCard task={task} number={1} count={1} onDone={() => {}} />
                    <Plane view={[-1, 1, -1, 1]} label="plane" />
                </>,
            );
            const field = screen.getByRole("textbox");
            for (const wrong of ["-99999", "-99998"]) {
                fireEvent.change(field, { target: { value: wrong } });
                fireEvent.click(screen.getAllByRole("button")[0]!);
            }
            fireEvent.click(screen.getByRole("button", { name: t("task.reveal") }));
            expect(field, language).toHaveValue(solution);
            const ticks = [...document.querySelectorAll(".plane-tick")].map(element => element.textContent);
            expect(ticks, language).toContain(tick);
            expect(ticks, language).toContain(`-${tick}`);
            cleanup();
        }
    });

    it("writes the shares of a chance experiment in the digits of the page", async () => {
        const sim = { kind: "coin", caption: text("سکه") } as const;
        for (const [language, number] of [
            ["en", /\d+\.\d/],
            ["de", /\d+,\d/],
            ["pt-BR", /\d+,\d/],
            ["tr", /\d+,\d/],
            ["fa", /[۰-۹]+٫[۰-۹]/],
        ] as const) {
            const { container } = await renderIn(language, <SimView sim={sim} />);
            for (let throws = 0; throws < 5; throws++) fireEvent.click(screen.getAllByRole("button")[0]!);
            const share = withoutMarks(container.querySelector("[role=img] span")!.textContent!);
            // "20,0 %", "20,0%", "%20,0": the sign stands where the language puts it.
            expect(share.replace(number, "…"), language).toBe(withoutMarks(t("sim.percent", { value: "…" })));
            cleanup();
        }
    });
});

describe("the search of the formula collection", () => {
    it("takes prose in either direction and has a name in the language", async () => {
        await renderIn("de", <CheatSheetPage />);
        const search = screen.getByRole("searchbox", { name: "Formel suchen" });
        // The placeholder follows the page, the typed words their own letters
        expect(search).not.toHaveAttribute("dir");
        fireEvent.change(search, { target: { value: "PYTHAGORAS" } });
        expect(search).toHaveAttribute("dir", "auto");
        expect(document.querySelectorAll("article").length).toBeGreaterThan(0);
        expect(screen.getByRole("status")).toBeEmptyDOMElement();
        fireEvent.change(search, { target: { value: "zzz" } });
        expect(screen.getByRole("status")).toHaveTextContent("Nichts gefunden.");
    });
});

describe("the certificate", () => {
    const words = {
        title: "گواهی",
        awarded: "به",
        name: "نام",
        forCompleting: "برای",
        course: "جبر",
        detail: "۳۰ از ۳۰",
        date: "۳ دی",
        id: "RM-ALG-000001",
        footer: "Math Mastery",
    };

    it("sets its lines in the direction of the language, and leaves them as they were otherwise", () => {
        expect(certificateSvg({ ...words, direction: "rtl" })).toContain('direction="rtl"');
        expect(certificateSvg({ ...words, direction: "ltr" })).not.toContain("direction=");
    });

    it("makes a long name smaller instead of letting it run over the frame", () => {
        expect(fittingSize("Ada Lovelace", 112)).toBe(112);
        expect(fittingSize("a".repeat(60), 112)).toBeLessThan(60);
        // Hindi vowel signs take no room of their own.
        expect(fittingSize("कि".repeat(20), 80)).toBe(80);
    });
});
