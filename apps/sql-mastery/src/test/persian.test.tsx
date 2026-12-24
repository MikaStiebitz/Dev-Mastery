import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ArcadePage } from "~/components/arcade/ArcadePage";
import { CheatSearchField } from "~/components/cheatsheet/CheatSearchField";
import { SqlCode } from "~/components/cheatsheet/SqlCode";
import { createState, EditorView, type EditorCallbacks } from "~/components/console/codemirror";
import { SqlEditor } from "~/components/console/SqlEditor";
import type { ConsoleEntry, SqlConsoleState } from "~/components/console/useSqlConsole";
import { ErrorFinder } from "~/components/errors/ErrorFinder";
import { CertificatePanel } from "~/components/exam/CertificatePanel";
import { ShopPage } from "~/components/shop/ShopPage";
import { ALL_LEVELS, courseLevels, findCourse } from "~/content";
import { LanguageProvider, useI18n } from "~/contexts/LanguageContext";
import { getCertificate, issueCertificate } from "~/lib/certificate";
import type { Language } from "~/lib/languages";
import { completeLevel } from "~/lib/progress";

vi.mock("next/navigation", () => ({
    usePathname: () => "/",
    useRouter: () => ({ push: () => {} }),
    useSearchParams: () => new URLSearchParams(),
}));

/** What a right-to-left page must keep apart: SQLite's English words, names of tables, numbers. */

function Loaded() {
    return <i>{`language: ${useI18n().language}`}</i>;
}

async function show(language: Language, node: React.ReactNode) {
    localStorage.setItem("sql-mastery-language", language);
    localStorage.setItem("sql-mastery-language-explicit", "1");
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

beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, "", "/errors/");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-07T10:00:00Z"));
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe("the join detective", () => {
    it("keeps the left table on the left", async () => {
        await show("fa", <ArcadePage />);
        fireEvent.click(screen.getByTestId("play-join-detective"));
        fireEvent.click(screen.getByTestId("arcade-start"));
        const [left, right] = screen.getAllByRole("table");
        const pair = left!.closest(".grid")!;
        expect(pair).toContainElement(right!);
        expect(pair).toHaveAttribute("dir", "ltr");
    });
});

describe("a query with Persian words in it", () => {
    it("draws every word of a pattern apart, so column = value stays in this order", async () => {
        const { container } = await show("fa", <SqlCode sql="WHERE {column} = {value}" />);
        expect([...container.querySelectorAll("bdi")].map(word => word.textContent)).toEqual(["ستون", "مقدار"]);
    });

    it("does the same in the editor, where a quoted text is one piece", () => {
        const view = new EditorView({
            state: createState({
                doc: "UPDATE جدول SET ستون = 'سلام دنیا' WHERE id = 1 -- یک یادداشت",
                callbacks: () => ({}) as EditorCallbacks,
                placeholder: "",
                attributes: {},
                editable: true,
            }),
        });
        const words = [...view.contentDOM.querySelectorAll("[dir=auto]")].map(word => word.textContent);
        expect(words).toEqual(["جدول", "ستون", "سلام دنیا", "یک یادداشت"]);
        view.destroy();
    });
});

describe("an error of SQLite", () => {
    const failed = (id: number, error: string): ConsoleEntry => ({
        id,
        run: id,
        kind: "sql",
        input: "SELECT 1 FORM t;",
        outcome: { ok: false, error, timedOut: false, ms: 0 },
    });
    const state: SqlConsoleState = {
        status: "ready",
        entries: [failed(1, 'near "FORM": syntax error'), failed(2, "no such column: nam")],
        history: [],
        schema: [],
        busy: false,
        dataVersion: 0,
        dbId: 1,
        run: async () => {},
        reset: async () => {},
    };

    it("stands apart from the Persian words around it, now, in the list of runs and when read out", async () => {
        const { container } = await show("fa", <SqlEditor console={state} path="shop.db" />);
        const shown = container.textContent!;
        // The entry itself, once more in the folded run, and the line of the list
        expect(shown.split('\u2066near "FORM": syntax error\u2069')).toHaveLength(3);
        expect(shown.split("\u2066no such column: nam\u2069")).toHaveLength(3);
        expect(shown).not.toMatch(/[^\u2066]no such column: nam/);
        expect(screen.getByRole("status")).toHaveTextContent("\u2066no such column: nam\u2069");
    });

    it("comes without marks in English", async () => {
        const { container } = await show("en", <SqlEditor console={state} path="shop.db" />);
        expect(container.textContent).toContain("Error: no such column: nam");
        expect(container.textContent).not.toMatch(/[\u2066-\u2069]/);
    });
});

describe("the shop", () => {
    it("writes prices and points in the digits and the direction of the language", async () => {
        completeLevel(ALL_LEVELS[0]!.level.id, 3);
        await show("fa", <ShopPage />);
        const prices = document.querySelectorAll("[data-testid*='-item-'] .text-gm-gold.tabular-nums");
        // The shop's own shelf, and the theme of the season
        expect(prices.length).toBeGreaterThan(3);
        expect(within(screen.getByTestId("season-item-ledger")).getByText("۱۲۰")).toBeInTheDocument();
        for (const price of prices) expect(price.textContent).toMatch(/^[۰-۹]+$/);
        const points = document.querySelector("main bdi")!;
        expect(points.textContent).toMatch(/^[۰-۹]+ XP$/);
        expect(points).toHaveAttribute("dir", "rtl");
    });
});

describe("the certificate panel", () => {
    it("dates the certificate in the calendar of the language", async () => {
        const course = findCourse("beginner")!;
        const levels = Object.fromEntries(
            courseLevels(course).map(({ level }) => [level.id, { stars: 3 as const, at: "2026-01-01T00:00:00Z" }]),
        );
        const exams = { beginner: { passed: true, bestSolved: 4, total: 4, attempts: 1, lastTaskIds: [] } };
        const certificate = getCertificate(course, { version: 1, levels }, exams)!;
        issueCertificate("beginner", "Ada Lovelace");
        await show("fa", <CertificatePanel certificate={certificate} />);
        expect(document.body).toHaveTextContent("۱۶ آذر ۱۴۰۵");
        expect(document.body).not.toHaveTextContent("2026-12-07");
        cleanup();
        await show("de", <CertificatePanel certificate={certificate} />);
        expect(document.body).toHaveTextContent("2026-12-07");
    });
});

describe("the search fields", () => {
    it("take an example of the error finder without the invisible marks", async () => {
        await show("fa", <ErrorFinder />);
        const example = screen.getByRole("button", { name: /^\u2066misuse of aggregate function COUNT\(\)\u2069$/ });
        fireEvent.click(example);
        expect(screen.getByRole("searchbox")).toHaveValue("misuse of aggregate function COUNT()");
        expect(window.location.search).toBe("?q=misuse+of+aggregate+function+COUNT%28%29");
    });

    it("follow the page until something is typed, and then the typed words", async () => {
        await show("fa", <ErrorFinder />);
        const search = screen.getByRole("searchbox");
        expect(search).toHaveAttribute("dir", "rtl");
        act(() => void fireEvent.change(search, { target: { value: "no such column" } }));
        expect(search).toHaveAttribute("dir", "auto");
        cleanup();
        await show("fa", <CheatSearchField value="" onChange={() => {}} />);
        expect(screen.getByRole("searchbox")).not.toHaveAttribute("dir");
        cleanup();
        await show("fa", <CheatSearchField value="join" onChange={() => {}} />);
        expect(screen.getByRole("searchbox")).toHaveAttribute("dir", "auto");
    });
});
