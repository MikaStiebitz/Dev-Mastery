import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ErrorDetail } from "~/components/errors/ErrorDetail";
import { ErrorFinder } from "~/components/errors/ErrorFinder";
import { ExplainErrorLink } from "~/components/errors/ExplainErrorLink";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { ERROR_ENTRIES } from "~/lib/errors/entries";
import { PLAYGROUND_DATASET_KEY, PLAYGROUND_DRAFT_KEY, errorSearchPath } from "~/lib/errors/links";

const push = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => "/errors/", useRouter: () => ({ push }) }));

/** next/link drops the trailing slash outside a real build, which sets trailingSlash. */
const path = (element: HTMLElement) => (element.getAttribute("href") ?? "").replace(/\/(?=\?|$)/, "");

const wrap = (node: React.ReactNode) => <LanguageProvider>{node}</LanguageProvider>;

beforeEach(() => {
    localStorage.clear();
    push.mockClear();
    window.history.replaceState(null, "", "/errors/");
});
afterEach(cleanup);

describe("the finder page", () => {
    it("lists every entry before anything is typed, grouped, with its SQLite message", () => {
        render(wrap(<ErrorFinder />));
        const links = screen
            .getAllByRole("link")
            .filter(link => path(link).startsWith("/errors/") && path(link) !== "/errors");
        expect(links).toHaveLength(ERROR_ENTRIES.length);
        expect(screen.getAllByText("no such column: nam").length).toBeGreaterThan(0);
    });

    it("answers a pasted message with the entry it belongs to, first", () => {
        render(wrap(<ErrorFinder />));
        fireEvent.change(screen.getByRole("searchbox"), { target: { value: "ambiguous column name: id" } });
        const results = screen.getByText(/\d match(es)?$/).closest(".sheet") as HTMLElement;
        expect(path(within(results).getAllByRole("link")[0]!)).toBe("/errors/ambiguous-column");
        expect(window.location.search).toBe("?q=ambiguous+column+name%3A+id");
    });

    it("starts from the message in the address, as the console's link sends it", () => {
        window.history.replaceState(null, "", errorSearchPath("misuse of aggregate function COUNT()"));
        render(wrap(<ErrorFinder />));
        expect(screen.getByRole("searchbox")).toHaveValue("misuse of aggregate function COUNT()");
        expect(screen.getAllByRole("link", { name: /COUNT, SUM or AVG in WHERE/ }).length).toBeGreaterThan(0);
    });

    it("says so when nothing fits, and keeps the list to browse", () => {
        render(wrap(<ErrorFinder />));
        fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzzzzz qqqqq" } });
        expect(screen.getByText(/Nothing found for “zzzzzz qqqqq”/)).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: /All entries/ })).toBeInTheDocument();
    });

    it("clears the search and the address together", () => {
        render(wrap(<ErrorFinder />));
        fireEvent.change(screen.getByRole("searchbox"), { target: { value: "no such table" } });
        fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
        expect(screen.getByRole("searchbox")).toHaveValue("");
        expect(window.location.search).toBe("");
    });

    it("speaks German when the interface does", () => {
        localStorage.setItem("sql-mastery-language", "de");
        localStorage.setItem("sql-mastery-language-explicit", "1");
        render(wrap(<ErrorFinder />));
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Hilfe, mein SQL geht nicht");
    });
});

describe("an entry page", () => {
    it("counts one column as one column", () => {
        render(wrap(<ErrorDetail slug="not-in-null" />));
        expect(screen.getByText(/8 rows, 1 column$/)).toBeInTheDocument();
    });

    it("shows the message, the cause, the fix and a level that trains it", () => {
        render(wrap(<ErrorDetail slug="ambiguous-column" />));
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("A column name exists in two tables");
        expect(screen.getByText("ambiguous column name: id")).toBeInTheDocument();
        expect(path(screen.getByRole("link", { name: /Level \d\.\d\d/ }))).toBe("/levels/inner-join");
    });

    it("says what a silent trap returns instead of an error", () => {
        render(wrap(<ErrorDetail slug="integer-division" />));
        expect(screen.getAllByText(/one value: 3/).length).toBeGreaterThan(0);
        expect(screen.getByText(/one value: 3\.5/)).toBeInTheDocument();
        expect(path(screen.getByRole("link", { name: /Try it in the playground/ }))).toBe("/playground");
    });

    it("hands the script to the playground and opens it", () => {
        render(wrap(<ErrorDetail slug="no-such-column" />));
        fireEvent.click(screen.getByRole("button", { name: "Run it yourself" }));
        expect(localStorage.getItem(PLAYGROUND_DRAFT_KEY)).toBe("SELECT nam FROM products;");
        expect(localStorage.getItem(PLAYGROUND_DATASET_KEY)).toBe("byte-shop");
        expect(push).toHaveBeenCalledWith("/playground/");
    });

    it("renders for every entry in both languages", () => {
        for (const language of ["en", "de"]) {
            localStorage.setItem("sql-mastery-language", language);
            localStorage.setItem("sql-mastery-language-explicit", "1");
            for (const entry of ERROR_ENTRIES) {
                const { unmount } = render(wrap(<ErrorDetail slug={entry.slug} />));
                expect(screen.getByRole("heading", { level: 1 }).textContent?.length, entry.slug).toBeGreaterThan(5);
                unmount();
            }
        }
    });
});

describe("the console link", () => {
    it("opens the finder with the message filled in", () => {
        render(wrap(<ExplainErrorLink error="no such table: orderz" />));
        const link = screen.getByRole("link", { name: "Explain this error" });
        const url = new URL(link.getAttribute("href")!, "https://example.test");
        expect(url.pathname.replace(/\/$/, "")).toBe("/errors");
        expect(url.searchParams.get("q")).toBe("no such table: orderz");
    });
});
