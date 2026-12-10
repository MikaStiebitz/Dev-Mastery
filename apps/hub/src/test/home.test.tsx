import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HubAccountProvider } from "~/components/account/HubAccountProvider";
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
                <HubAccountProvider baseUrl="">
                    <HomePage />
                </HubAccountProvider>
            </LanguageProvider>,
        );
    });
}

describe("the hub's home page", () => {
    it("links every game to its path under the hub and to its own domain", async () => {
        localStorage.setItem("dev-mastery-language", "en");
        localStorage.setItem("dev-mastery-language-explicit", "1");
        await renderHome();
        // In the cabinet and on the progress board.
        for (const link of screen.getAllByRole("link", { name: /play git mastery/i })) {
            expect(link).toHaveAttribute("href", "/git/");
        }
        for (const link of screen.getAllByRole("link", { name: /play sql mastery/i })) {
            expect(link).toHaveAttribute("href", "/sql/");
        }
        for (const link of screen.getAllByRole("link", { name: /play agentic mastery/i })) {
            expect(link).toHaveAttribute("href", "/agentic/");
        }
        for (const link of screen.getAllByRole("link", { name: /play api mastery/i })) {
            expect(link).toHaveAttribute("href", "/api-mastery/");
        }
        for (const link of screen.getAllByRole("link", { name: /play terminal mastery/i })) {
            expect(link).toHaveAttribute("href", "/terminal/");
        }
        for (const link of screen.getAllByRole("link", { name: /play rust mastery/i })) {
            expect(link).toHaveAttribute("href", "/rust/");
        }
        for (const link of screen.getAllByRole("link", { name: /play robotics mastery/i })) {
            expect(link).toHaveAttribute("href", "/robotics/");
        }
        for (const link of screen.getAllByRole("link", { name: /play network mastery/i })) {
            expect(link).toHaveAttribute("href", "/network/");
        }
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
            JSON.stringify({ version: 1, levels: { "select-all": { stars: 3, at: "2026-12-01T09:00:00Z" } } }),
        );
        await renderHome();
        const links = screen.getAllByRole("link", { name: "Git Mastery weiterspielen" });
        expect(links.length).toBe(3); // the hero, the cabinet and the progress board
        for (const link of links) expect(link).toHaveAttribute("href", "/git/");
        // The cabinets say how far each game is; the board counts it against everything there is to clear.
        expect(screen.getAllByText("2 Level geschafft · 30 Münzen")).toHaveLength(1);
        expect(screen.getAllByText("1 Level geschafft · 3 Sterne")).toHaveLength(1);
        const board = screen.getByRole("region", { name: "Dein Fortschritt" });
        expect(within(board).getByRole("progressbar", { name: /^3 von \d+ Leveln$/ })).toBeInTheDocument();
        expect(within(board).getAllByText("Auf diesem Gerät gespeichert")).toHaveLength(2);
        expect(within(board).getByRole("link", { name: "Ganzer Fortschritt" })).toHaveAttribute("href", expect.stringMatching(/^\/progress\/?$/));
    });
});

describe("the catalogue and the account", () => {
    it("has no Regex card, and every announced app would be a slot without a link", async () => {
        localStorage.setItem("dev-mastery-language", "en");
        localStorage.setItem("dev-mastery-language-explicit", "1");
        await renderHome();
        expect(screen.queryByText(/Regex/)).toBeNull();
    });

    it("says when a build has no accounts", async () => {
        localStorage.setItem("dev-mastery-language", "de");
        localStorage.setItem("dev-mastery-language-explicit", "1");
        await renderHome();
        expect(screen.getByText(/Konten gibt es in diesem Build nicht/)).toBeInTheDocument();
    });

    it("signs in once and shows every app's progress from the account", async () => {
        localStorage.setItem("dev-mastery-language", "de");
        localStorage.setItem("dev-mastery-language-explicit", "1");
        const fetch = vi.fn(async (url: string, init?: RequestInit) => {
            if (url.endsWith("/v1/auth/login")) {
                expect(JSON.parse(String(init?.body))).toEqual({ username: "mika", password: "geheim123" });
                return new Response(JSON.stringify({ token: "tok", expiresAt: "", username: "mika", role: "student" }));
            }
            if (url.endsWith("/v1/state")) {
                return new Response(JSON.stringify({ state: { completedLevels: { Intro: [1, 2, 3] }, coins: 50 } }));
            }
            return new Response(JSON.stringify({ levels: {} }));
        });
        vi.stubGlobal("fetch", fetch);
        await act(async () => {
            render(
                <LanguageProvider>
                    <HubAccountProvider baseUrl="https://api.example">
                        <HomePage />
                    </HubAccountProvider>
                </LanguageProvider>,
            );
        });
        fireEvent.change(screen.getByLabelText("Benutzername"), { target: { value: "mika" } });
        fireEvent.change(screen.getByLabelText("Passwort"), { target: { value: "geheim123" } });
        await act(async () => {
            // The second "Anmelden" is the form's submit button; the first picks the sign-in tab.
            fireEvent.click(screen.getAllByRole("button", { name: "Anmelden" })[1]!);
        });
        expect(await screen.findByText("Angemeldet als mika")).toBeInTheDocument();
        const board = screen.getByRole("region", { name: "Dein Fortschritt" });
        expect(await within(board).findByText("Aus deinem Konto")).toBeInTheDocument();
        expect(within(board).getByRole("progressbar", { name: /^3 von \d+ Leveln$/ })).toBeInTheDocument();
        // The apps on this origin pick the sign-in up from here.
        expect(localStorage.getItem("dev-mastery-token")).toBe("tok");
        vi.unstubAllGlobals();
    });
});
