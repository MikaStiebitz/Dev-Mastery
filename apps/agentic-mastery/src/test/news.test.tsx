import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NewsPage } from "~/components/news/NewsPage";
import { NewsTeaser } from "~/components/news/NewsTeaser";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { feedLanguage, fetchNews, parseNews, weekHighlights, type NewsItem } from "~/lib/news";
import { newsDe, newsEn } from "~/translations/news";

vi.mock("~/env", async original => ({ ...(await original<object>()), ACCOUNT_API_URL: "https://api.test" }));
vi.mock("~/components/layout/PageLayout", () => ({
    PageLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const NOW = Date.parse("2026-12-22T12:00:00Z");
const item = (id: string, daysAgo: number, relevance: number, extra: Partial<NewsItem> = {}): NewsItem => ({
    url: `https://example.com/${id}`,
    title: `Title ${id}`,
    source: "MCP blog",
    publishedAt: new Date(NOW - daysAgo * 86_400_000).toISOString(),
    summary: { en: `English ${id}`, de: `Deutsch ${id}` },
    category: "release",
    course: "",
    relevance,
    ...extra,
});
const respond = (body: unknown, status = 200) =>
    vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response(JSON.stringify(body), { status })),
    );
const inApp = (node: ReactNode) => render(<LanguageProvider>{node}</LanguageProvider>);

describe("news data", () => {
    it("keeps complete items with an https link and drops the rest", () => {
        const good = item("a", 1, 5);
        expect(parseNews({ items: [good, { ...good, url: "javascript:alert(1)" }, { title: "x" }, null] })).toEqual([
            good,
        ]);
        expect(parseNews("nonsense")).toEqual([]);
    });

    it("asks the account API and reports a failure as null", async () => {
        respond({ items: [item("a", 1, 5)] });
        expect(await fetchNews("https://api.test")).toHaveLength(1);
        expect(fetch).toHaveBeenCalledWith("https://api.test/v1/feed");
        respond({ error: "x" }, 500);
        expect(await fetchNews("https://api.test")).toBeNull();
        expect(await fetchNews("")).toBeNull();
    });

    it("picks the week's most relevant items", () => {
        const items = [item("old", 9, 5), item("minor", 1, 3), item("good", 1, 4), item("big", 3, 5)];
        expect(weekHighlights(items, NOW).map(entry => entry.title)).toEqual(["Title big", "Title good"]);
    });

    it("reads the English summary in every language the feed is not written in", () => {
        expect(["en", "de", "es", "pt-BR", "tr", "fa", "hi"].map(language => feedLanguage(language))).toEqual([
            "en",
            "de",
            "en",
            "en",
            "en",
            "en",
            "en",
        ]);
    });

    it("has the same strings in both languages", () => {
        expect(Object.keys(newsDe).sort()).toEqual(Object.keys(newsEn).sort());
    });
});

describe("NewsPage", () => {
    it("lists items with source link, label and the course they touch", async () => {
        respond({ items: [item("a", 1, 3, { course: "toolbox" })] });
        inApp(<NewsPage />);
        const link = await screen.findByRole("link", { name: /Title a/ });
        expect(link).toHaveAttribute("href", "https://example.com/a");
        expect(link).toHaveAttribute("rel", "noopener noreferrer");
        expect(screen.getByText("English a")).toBeInTheDocument();
        // Its name stands apart, so a Persian date behind the dot keeps its order
        expect(link.closest("article")!.querySelector("bdi")).toHaveTextContent("MCP blog");
        expect(screen.getByRole("link", { name: /agent toolbox/i })).toHaveAttribute("href", "/#course-toolbox");
        expect(screen.getByRole("link", { name: "RSS" })).toHaveAttribute(
            "href",
            "https://api.test/v1/feed.xml?lang=en",
        );
    });

    it("says so when there is nothing or the feed cannot be reached", async () => {
        respond({ items: [] });
        inApp(<NewsPage />);
        expect(await screen.findByText("No news yet. Check back tomorrow.")).toBeInTheDocument();
        cleanup();
        respond({}, 500);
        inApp(<NewsPage />);
        expect(await screen.findByText("The news feed cannot be reached right now.")).toBeInTheDocument();
    });
});

describe("NewsTeaser", () => {
    it("shows the three newest items", async () => {
        respond({ items: [item("a", 1, 4), item("b", 2, 4), item("c", 3, 4), item("d", 4, 4)] });
        inApp(<NewsTeaser />);
        const list = await screen.findByRole("list");
        expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    });

    it("shows nothing at all without items", async () => {
        respond({ items: [] });
        const { container } = inApp(<NewsTeaser />);
        await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
        expect(container.textContent).toBe("");
    });
});
