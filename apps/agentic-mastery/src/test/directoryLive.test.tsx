import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DIRECTORY } from "~/content/directory";
import { READING_LIST } from "~/content/reading";
import { DirectoryPage } from "~/components/directory/DirectoryPage";
import { NewsPage } from "~/components/news/NewsPage";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { fetchDirectoryStatus, parseDirectoryStatus } from "~/lib/directoryStatus";

vi.mock("~/env", async importOriginal => ({
    ...(await importOriginal<object>()),
    ACCOUNT_API_URL: "https://api.test",
}));

vi.mock("~/components/layout/PageLayout", () => ({
    PageLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

const answer = (body: unknown, ok = true) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 }));

const [first, second] = DIRECTORY;

const inApp = (node: ReactNode) => render(<LanguageProvider>{node}</LanguageProvider>);

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("what the link check says", () => {
    it("keeps only complete answers", () => {
        const good = { checkedAt: "2026-12-22T10:00:00.000Z", ok: true, version: "v1" };
        expect(parseDirectoryStatus({ entries: { a: good, b: { ok: true }, c: null } })).toEqual({ a: good });
        expect(parseDirectoryStatus(null)).toEqual({});
    });

    it("is empty when the API is missing or fails", async () => {
        const fetcher = answer({}, false);
        vi.stubGlobal("fetch", fetcher);
        expect(await fetchDirectoryStatus("")).toEqual({});
        expect(fetcher).not.toHaveBeenCalled();
        expect(await fetchDirectoryStatus("https://api.test")).toEqual({});
        expect(fetcher).toHaveBeenCalledWith("https://api.test/v1/directory");
    });
});

describe("the directory page with the link check", () => {
    it("shows when a link was checked, the latest version and a dead link", async () => {
        vi.stubGlobal(
            "fetch",
            answer({
                entries: {
                    [first!.id]: { checkedAt: "2026-12-22T10:00:00.000Z", ok: true, version: "v9.1.0" },
                    [second!.id]: { checkedAt: "2026-12-21T10:00:00.000Z", ok: false, version: "" },
                },
            }),
        );
        inApp(<DirectoryPage />);
        const card = (id: string) => within(document.getElementById(`entry-${id}`)!);
        expect(await screen.findByText(/v9\.1\.0/)).toBeInTheDocument();
        expect(card(first!.id).getByText(/Link checked December 22/)).toBeInTheDocument();
        expect(card(second!.id).getByText(/did not answer on December 21/)).toBeInTheDocument();
    });
});

describe("the reading list", () => {
    it("is there also when the feed is not", async () => {
        vi.stubGlobal("fetch", answer({}, false));
        inApp(<NewsPage />);
        expect(await screen.findByText("The news feed cannot be reached right now.")).toBeInTheDocument();
        for (const entry of READING_LIST) {
            expect(screen.getByRole("link", { name: new RegExp(entry.name) })).toHaveAttribute("href", entry.url);
        }
        expect(READING_LIST.every(entry => entry.url.startsWith("https://"))).toBe(true);
    });
});
