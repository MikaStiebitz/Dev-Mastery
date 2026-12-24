import "@testing-library/jest-dom/vitest";
import type { ExecOutcome } from "@mastery/sql-engine";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CheatSheetPage } from "~/components/cheatsheet/CheatSheetPage";
import { ClauseOrder } from "~/components/cheatsheet/Visuals";
import { Playground } from "~/components/Playground";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { CHEAT_ENTRIES, exampleFor, findCheatEntry } from "~/lib/cheatsheet/entries";
import { PLAYGROUND_DATASET_KEY, PLAYGROUND_DRAFT_KEY } from "~/lib/errors/links";
import { clearRunCache } from "~/lib/learn/run";
import { CHEAT_UI } from "~/translations/cheatsheet";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
    usePathname: () => "/cheatsheet/",
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ push }),
}));

const answer: ExecOutcome = {
    ok: true,
    results: [
        {
            columns: ["name", "order_id"],
            rows: [["Pocket Glow", null]],
            types: [["text", "null"]],
            display: [["Pocket Glow", "NULL"]],
            truncated: false,
        },
    ],
    changes: 0,
    ms: 1,
};
const engine = vi.hoisted(() => ({
    open: vi.fn(async () => 7),
    close: vi.fn(async () => {}),
    exec: vi.fn(async (): Promise<unknown> => ({ ok: true, results: [], changes: 0, ms: 0 })),
    version: "3.54.1",
    restarts: 0,
}));
vi.mock("~/lib/engine", () => ({
    getEngine: () => engine,
    announceEngineReady: () => {},
    useEngineVersion: () => null,
}));

const ui = Object.fromEntries(Object.entries(CHEAT_UI).map(([key, text]) => [key, text.en])) as Record<
    keyof typeof CHEAT_UI,
    string
>;
const wrap = (node: ReactNode) => render(<LanguageProvider>{node}</LanguageProvider>);
const leftJoin = findCheatEntry("left-join")!;
const escape = (text: string) => text.replace(/[()*.+?[\]|^$\\]/g, "\\$&");
/** The button that opens an entry: its name and title start its accessible name. */
const entryButton = (id: string) => {
    const entry = findCheatEntry(id)!;
    return screen.getByRole("button", { name: new RegExp(`^${escape(entry.name)}\\s*${escape(entry.title.en)}`) });
};

beforeEach(() => {
    localStorage.clear();
    clearRunCache();
    push.mockClear();
    engine.exec.mockClear();
    engine.exec.mockImplementation(async () => ({ ok: true, results: [], changes: 0, ms: 0 }));
    window.history.replaceState(null, "", "/cheatsheet/");
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: query.includes("reduce"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("the cheat sheet page", () => {
    it("lists every entry under its topic, closed", () => {
        wrap(<CheatSheetPage />);
        // In the page itself: the bar has its own menu buttons (the app switcher).
        expect(within(screen.getByRole("main")).getAllByRole("button", { expanded: false })).toHaveLength(CHEAT_ENTRIES.length);
        expect(screen.getByRole("heading", { level: 2, name: /^Joins/ })).toBeInTheDocument();
        expect(screen.getByRole("navigation", { name: ui["cheat.categories"] })).toBeInTheDocument();
    });

    it("opens an entry with its syntax, holes in words, and a drawing", () => {
        wrap(<CheatSheetPage />);
        fireEvent.click(entryButton("left-join"));
        const article = document.getElementById("left-join")!;
        expect(within(article).getAllByText("table").length).toBeGreaterThan(0);
        expect(within(article).getByText(ui["cheat.visual.match"])).toBeInTheDocument();
        expect(within(article).getByText(ui["cheat.visual.nullFilled"])).toBeInTheDocument();
    });

    it("runs the example on a fresh copy of the picked data and shows the result", async () => {
        engine.exec.mockImplementation(async () => answer);
        wrap(<CheatSheetPage />);
        fireEvent.click(entryButton("left-join"));
        const article = document.getElementById("left-join")!;
        fireEvent.click(within(article).getByRole("button", { name: ui["cheat.run"] }));
        await waitFor(() => expect(engine.exec).toHaveBeenCalledWith(7, exampleFor(leftJoin, "byte-shop")));
        expect(engine.open).toHaveBeenCalledWith(expect.stringContaining("CREATE TABLE products"));
        expect(await within(article).findByText("Pocket Glow")).toBeInTheDocument();
    });

    it("runs what the learner changed, and takes it to the playground", async () => {
        wrap(<CheatSheetPage />);
        fireEvent.click(entryButton("left-join"));
        const article = document.getElementById("left-join")!;
        fireEvent.click(within(article).getByRole("button", { name: ui["cheat.edit"] }));
        const box = within(article).getByRole("textbox", { name: ui["cheat.editLabel"] });
        fireEvent.change(box, { target: { value: "SELECT 1;" } });
        fireEvent.keyDown(box, { key: "Enter", ctrlKey: true });
        await waitFor(() => expect(engine.exec).toHaveBeenCalledWith(7, "SELECT 1;"));

        fireEvent.click(within(article).getByRole("button", { name: ui["cheat.toPlayground"] }));
        expect(localStorage.getItem(PLAYGROUND_DRAFT_KEY)).toBe("SELECT 1;");
        expect(localStorage.getItem(PLAYGROUND_DATASET_KEY)).toBe("byte-shop");
        expect(push).toHaveBeenCalledWith("/playground/");
    });

    it("uses the other dataset's own example when that one is picked", () => {
        wrap(<CheatSheetPage />);
        fireEvent.click(screen.getByRole("radio", { name: "Byte Shop Ledger" }));
        fireEvent.click(entryButton("left-join"));
        const article = document.getElementById("left-join")!;
        expect(article.textContent).toContain("FROM customers AS c");
        expect(localStorage.getItem(PLAYGROUND_DATASET_KEY)).toBe("byte-shop-ledger");
    });

    it("searches in both languages and says when nothing fits", () => {
        wrap(<CheatSheetPage />);
        const box = screen.getByRole("searchbox", { name: ui["cheat.search.label"] });
        fireEvent.change(box, { target: { value: "durchschnitt" } });
        const results = screen.getByText(/\d+ match(es)?$/).closest(".sheet") as HTMLElement;
        expect(within(results).getAllByRole("button")[0]).toHaveAccessibleName(/^AVG\(\)/);
        fireEvent.change(box, { target: { value: "xylophone" } });
        expect(screen.getByText(/Nothing found for “xylophone”/)).toBeInTheDocument();
    });

    it("keeps the drawing of the clause order left to right, so its lines meet the right clauses", () => {
        const { container } = render(
            <LanguageProvider>
                <div dir="rtl">
                    <ClauseOrder />
                </div>
            </LanguageProvider>,
        );
        expect(container.querySelector("figure svg")!.closest("[dir]")).toHaveAttribute("dir", "ltr");
    });

    it("opens the entry named in the address", () => {
        window.history.replaceState(null, "", "/cheatsheet/#coalesce");
        wrap(<CheatSheetPage />);
        expect(entryButton("coalesce")).toHaveAttribute("aria-expanded", "true");
    });

    it("lets a pattern be tried against the product names", () => {
        wrap(<CheatSheetPage />);
        fireEvent.click(entryButton("like"));
        const article = document.getElementById("like")!;
        fireEvent.click(within(article).getByRole("button", { name: "S%" }));
        expect(within(article).getByText("3 of 13 match")).toBeInTheDocument();
    });
});

describe("the playground's cheat sheet tab", () => {
    it("puts an example into the editor and runs it there", async () => {
        wrap(<Playground />);
        await waitFor(() => expect(engine.open).toHaveBeenCalled());
        fireEvent.click(screen.getByRole("tab", { name: ui["cheat.nav"] }));
        const panel = screen.getByRole("tabpanel");
        fireEvent.change(within(panel).getByRole("searchbox"), { target: { value: "left join" } });
        fireEvent.click(within(panel).getAllByRole("button", { expanded: false })[0]!);
        await waitFor(() => expect(within(panel).getByRole("button", { name: ui["cheat.runInEditor"] })).toBeEnabled());
        engine.exec.mockClear();
        fireEvent.click(within(panel).getByRole("button", { name: ui["cheat.runInEditor"] }));
        await waitFor(() => expect(engine.exec).toHaveBeenCalledWith(7, exampleFor(leftJoin, "byte-shop")));
    });

    it("goes back to the tables when the builder waits for a pick", () => {
        wrap(<Playground />);
        fireEvent.click(screen.getByRole("tab", { name: ui["cheat.nav"] }));
        expect(screen.getByRole("tab", { name: ui["cheat.nav"] })).toHaveAttribute("aria-selected", "true");
        fireEvent.keyDown(screen.getByRole("tab", { name: ui["cheat.nav"] }), { key: "ArrowLeft" });
        expect(screen.getByRole("tab", { name: /Tables/ })).toHaveAttribute("aria-selected", "true");
    });
});
