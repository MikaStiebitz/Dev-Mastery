import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { WorkbenchView } from "~/components/workbench/Workbench";
import { LanguageProvider, useLanguage } from "~/contexts/LanguageContext";
import { formatClock } from "~/lib/clock";
import { requestFrom, withPairs, type EditorDraft } from "~/lib/draft";
import { useWorkbench } from "~/lib/useWorkbench";

const starter = { method: "GET", url: "/books/3" };

function Bench() {
    return (
        <div lang={useLanguage().language} data-testid="bench">
            <WorkbenchView wb={useWorkbench({ starter })} clock />
        </div>
    );
}

async function show(language: string) {
    localStorage.setItem("api-mastery-language", language);
    await act(async () => {
        render(
            <LanguageProvider>
                <Bench />
            </LanguageProvider>,
        );
    });
    // Its catalog is a chunk of its own, which can take a moment on a busy machine
    await waitFor(() => expect(screen.getByTestId("bench")).toHaveAttribute("lang", language), { timeout: 4000 });
}

/** The address field: the one with a path as its example. */
const address = () => screen.getByPlaceholderText("/books");
const press = (key: string) => fireEvent.keyDown(address(), { key });

beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = () => undefined;
    window.matchMedia ??= () => ({ matches: false }) as MediaQueryList;
});
afterEach(cleanup);

describe("a request typed on a Persian or Hindi keyboard", () => {
    const draft = (change: Partial<EditorDraft>): EditorDraft => ({
        method: "GET",
        url: "/books",
        headers: [],
        body: "",
        ...change,
    });

    it("goes out with the digits 0-9 in the address, the headers and the numbers of the JSON", () => {
        const sent = requestFrom(
            draft({
                url: "/books/۳?per_page=१०",
                headers: [["X-Test", "۱۲"]],
                body: '{ "year": ۱۹۳۵, "rating": ۴٫۸ }',
            }),
        );
        expect(sent.url).toBe("/books/3?per_page=10");
        expect(sent.headers["x-test"]).toBe("12");
        expect(sent.body).toBe('{ "year": 1935, "rating": 4.8 }');
    });

    it("keeps the words in quotes as they are", () => {
        expect(requestFrom(draft({ body: '{ "title": "سال ۱۹۸۴ \\"۲\\"", "year": ۱۹۴۹ }' })).body).toBe(
            '{ "title": "سال ۱۹۸۴ \\"۲\\"", "year": 1949 }',
        );
    });

    it("takes them in the parameter rows too", () => {
        expect(withPairs(draft({}), [["min_rating", "۴٫۴"]]).url).toBe("/books?min_rating=4.4");
    });

    it("keeps the caret in place when a parameter is corrected", async () => {
        await show("en");
        fireEvent.change(address(), { target: { value: "/books?per_page=134" } });
        const field = screen.getByLabelText<HTMLInputElement>("Value 1");
        fireEvent.change(field, { target: { value: "1۲34", selectionStart: 2, selectionEnd: 2 } });
        expect([field.value, field.selectionStart]).toEqual(["1234", 2]);
        expect(address()).toHaveValue("/books?per_page=1234");
    });
});

describe("the clock", () => {
    it("shows minutes and seconds in the digits of the language", () => {
        expect(formatClock(65, "en")).toBe("1:05");
        expect(formatClock(1800, "de")).toBe("30:00");
        expect(formatClock(65, "fa")).toBe("۱:۰۵");
        expect(formatClock(-3, "en")).toBe("0:00");
    });
});

describe("the workbench in a right-to-left page", () => {
    it("keeps the address, the picture of the exchange and the data left to right", async () => {
        await show("fa");
        press("Enter");
        expect(address().closest("[dir]")).toHaveAttribute("dir", "ltr");
        expect(screen.getAllByText("200 OK").every(node => node.closest("[dir]") !== null)).toBe(true);
        expect(screen.getByRole("table").closest("[dir]")).toHaveAttribute("dir", "ltr");
        expect(document.querySelector("figure ol")).toHaveAttribute("dir", "ltr");
    });

    it("moves to the tab on the side of the arrow key", async () => {
        await show("fa");
        const tabs = () => within(screen.getAllByRole("tablist")[0]!).getAllByRole("tab");
        fireEvent.keyDown(tabs()[0]!, { key: "ArrowLeft" });
        expect(tabs()[1]).toHaveAttribute("aria-selected", "true");
        fireEvent.keyDown(tabs()[1]!, { key: "ArrowRight" });
        expect(tabs()[0]).toHaveAttribute("aria-selected", "true");
        cleanup();
        await show("en");
        fireEvent.keyDown(tabs()[0]!, { key: "ArrowRight" });
        expect(tabs()[1]).toHaveAttribute("aria-selected", "true");
    });
});

describe("a request to a host that is not there", () => {
    it("says so like a real client, and explains the practice network in the language", async () => {
        await show("de");
        fireEvent.change(address(), { target: { value: "https://elsewhere.test/books" } });
        press("Enter");
        const panel = screen.getByText(/Could not resolve host: elsewhere\.test/);
        expect(panel).toHaveTextContent("Dieses Übungsnetz kennt nur api.shelf.test.");
        fireEvent.click(within(screen.getAllByRole("tablist")[1]!).getAllByRole("tab")[2]!);
        expect(screen.getByText(/Could not resolve host: elsewhere\.test/)).toBeInTheDocument();
    });
});
