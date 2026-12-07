import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { HomePage } from "~/components/home/HomePage";
import { LanguageProvider } from "~/contexts/LanguageContext";

beforeEach(() => {
    // jsdom has neither; the attract screens only need them to exist.
    window.matchMedia ??= ((query: string) =>
        ({
            matches: false,
            media: query,
            addEventListener() {},
            removeEventListener() {},
        }) as unknown as MediaQueryList) as typeof window.matchMedia;
    window.IntersectionObserver ??= class {
        observe() {}
        disconnect() {}
    } as unknown as typeof IntersectionObserver;
});

afterEach(() => localStorage.clear());

async function renderHome() {
    await act(async () => {
        render(
            <LanguageProvider>
                <HomePage />
            </LanguageProvider>,
        );
    });
}

describe("the hub's home page", () => {
    it("links every game to its path under the hub and to its own domain", async () => {
        localStorage.setItem("dev-mastery-language", "en");
        localStorage.setItem("dev-mastery-language-explicit", "1");
        await renderHome();
        expect(screen.getByRole("link", { name: /play git mastery/i })).toHaveAttribute("href", "/git/");
        expect(screen.getByRole("link", { name: /play sql mastery/i })).toHaveAttribute("href", "/sql/");
        expect(screen.getByRole("link", { name: /gitmastery\.me/i })).toHaveAttribute("href", "https://gitmastery.me/");
        expect(screen.getByRole("link", { name: /pick a game/i })).toHaveAttribute("href", "#games");
    });

    it("offers to continue the game played last, with the progress on this device", async () => {
        localStorage.setItem("dev-mastery-language", "de");
        localStorage.setItem("dev-mastery-language-explicit", "1");
        localStorage.setItem(
            "git-game-progress",
            JSON.stringify({ completedLevels: { Intro: [1, 2] }, coins: 30, lastSavedAt: "2026-12-07T09:00:00Z" }),
        );
        localStorage.setItem(
            "sql-mastery-progress",
            JSON.stringify({ version: 1, levels: { a: { stars: 3, at: "2026-12-01T09:00:00Z" } } }),
        );
        await renderHome();
        const links = screen.getAllByRole("link", { name: "Git Mastery weiterspielen" });
        expect(links.length).toBe(2); // the hero and the cabinet
        for (const link of links) expect(link).toHaveAttribute("href", "/git/");
        expect(screen.getByText("2 Level geschafft · 30 Münzen")).toBeInTheDocument();
        expect(screen.getByText("1 Level geschafft · 3 Sterne")).toBeInTheDocument();
    });
});
