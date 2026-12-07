import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccountRoot } from "~/components/account/AccountRoot";
import { LeaderboardPage } from "~/components/leaderboard/LeaderboardPage";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { rivalHint } from "~/lib/leaderboardApi";

vi.mock("next/navigation", () => ({
    usePathname: () => "/leaderboard/",
    useSearchParams: () => new URLSearchParams(),
}));
vi.mock("~/env", async importOriginal => ({
    ...(await importOriginal<typeof import("~/env")>()),
    ACCOUNT_API_URL: "https://api.test",
}));

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

const board = (overrides: Record<string, unknown> = {}) => ({
    app: "sql",
    top: [
        { rank: 1, username: "ada", score: 45, levels: 3, achievements: ["first-query", "flawless"] },
        { rank: 2, username: "ben", score: 20, levels: 2, achievements: ["first-query"] },
        { rank: 3, username: "cleo", score: 10, levels: 1, achievements: [] },
    ],
    profiles: {
        ada: { since: "2026-11-01T00:00:00.000Z", score: 45, levels: 3, achievements: ["first-query", "flawless"] },
    },
    total: 3,
    generatedAt: "2026-12-07T10:00:00.000Z",
    nextRefreshInSeconds: 600,
    me: null,
    ...overrides,
});

/** A fake Worker for the board and the account's own sync. Every request is recorded. */
function stubWorker(answer: () => Response | Promise<Response>) {
    const requests: { method: string; path: string; auth?: string; body?: unknown }[] = [];
    vi.stubGlobal(
        "fetch",
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
            const url = new URL(String(input));
            requests.push({
                method: init?.method ?? "GET",
                path: url.pathname,
                auth: (init?.headers as Record<string, string> | undefined)?.Authorization,
                body: init?.body ? JSON.parse(String(init.body)) : undefined,
            });
            if (url.pathname === "/v1/apps/sql/state") return json({ app: "sql", levels: {}, cursor: null });
            if (url.pathname === "/v1/apps/sql/sync")
                return json({ app: "sql", levels: {}, cursor: null, rejected: [] });
            if (url.pathname === "/v1/account/leaderboard") return json({ hidden: true });
            if (url.pathname === "/v1/apps/sql/leaderboard") return answer();
            return json({ error: "not_found" }, 404);
        }),
    );
    return requests;
}

function signIn(username = "ben") {
    localStorage.setItem("sql-mastery-token", "tok");
    localStorage.setItem("sql-mastery-username", username);
    localStorage.setItem("sql-mastery-role", "student");
}

function renderPage(language: "en" | "de" = "en") {
    localStorage.setItem("sql-mastery-language", language);
    localStorage.setItem("sql-mastery-language-explicit", "1");
    return render(
        <LanguageProvider>
            <AccountRoot>
                <LeaderboardPage />
            </AccountRoot>
        </LanguageProvider>,
    );
}

beforeEach(() => localStorage.clear());
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("the leaderboard page", () => {
    it("lists the players without a token when nobody is signed in", async () => {
        const requests = stubWorker(() => json(board()));
        renderPage();

        const list = await screen.findByTestId("leaderboard-list");
        expect(within(list).getAllByRole("listitem")).toHaveLength(3);
        expect(within(list).getByText("ada")).toBeInTheDocument();
        const asked = requests.filter(r => r.path === "/v1/apps/sql/leaderboard");
        expect(asked.length).toBeGreaterThan(0);
        for (const request of asked) expect(request.auth).toBeUndefined();
        expect(screen.getByRole("button", { name: "Sign in to join the board" })).toBeInTheDocument();
    });

    it("shows the signed-in player's own standing, marked in the list", async () => {
        signIn("ben");
        const requests = stubWorker(() => json(board({ me: { score: 20, levels: 2, hidden: false, rank: 2 } })));
        renderPage();

        expect(await screen.findByTestId("leaderboard-standing")).toHaveTextContent("You are number 2 of 3.");
        // The session is restored after mount, so a first guest request may precede the signed-in one.
        expect(requests.filter(r => r.path === "/v1/apps/sql/leaderboard").at(-1)?.auth).toBe("Bearer tok");
        expect(screen.getByText("25 points to pass ada.", { exact: false })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Open the profile of ben" })).toHaveAttribute("data-me", "true");
    });

    it("hides the account through the shared switch and reloads", async () => {
        signIn("ben");
        let hidden = false;
        const requests = stubWorker(() =>
            json(board({ me: { score: 20, levels: 2, hidden, rank: hidden ? null : 2 } })),
        );
        renderPage();

        const toggle = await screen.findByRole("switch");
        expect(toggle).toHaveAttribute("aria-checked", "true");
        hidden = true;
        fireEvent.click(toggle);

        await waitFor(() => expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false"));
        const post = requests.find(r => r.path === "/v1/account/leaderboard");
        expect(post).toMatchObject({ method: "POST", body: { hidden: true }, auth: "Bearer tok" });
        expect(screen.getByTestId("leaderboard-standing")).toHaveTextContent("You are hidden from the board.");
    });

    it("opens a player's profile with their achievements", async () => {
        stubWorker(() => json(board()));
        renderPage("de");

        fireEvent.click(await screen.findByRole("button", { name: "Profil von ada öffnen" }));
        const dialog = await screen.findByRole("dialog");
        expect(within(dialog).getByText("Erfolge (2 von 16)")).toBeInTheDocument();
        expect(within(dialog).getByText("Erste Abfrage")).toBeInTheDocument();
    });

    it("says so when the board is empty", async () => {
        stubWorker(() => json(board({ top: [], total: 0, profiles: {} })));
        renderPage();
        expect(await screen.findByText(/Nobody is on the board yet/)).toBeInTheDocument();
    });

    it("tells a Worker without app boards from a network failure, and retries", async () => {
        let answer: () => Response = () => json({ error: "unknown_app" }, 404);
        stubWorker(() => answer());
        renderPage();

        expect(await screen.findByRole("alert")).toHaveTextContent("not available on the server yet");
        answer = () => json(board());
        fireEvent.click(screen.getByRole("button", { name: "Try again" }));
        expect(await screen.findByText("ada")).toBeInTheDocument();

        cleanup();
        stubWorker(() => json({ error: "internal_error" }, 500));
        renderPage();
        expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
    });

    it("retries as a guest when the saved session is no longer valid", async () => {
        signIn("ben");
        let calls = 0;
        const requests = stubWorker(() => (++calls === 1 ? json({ error: "unauthorized" }, 401) : json(board())));
        renderPage();
        expect(await screen.findByText("ada")).toBeInTheDocument();
        expect(requests.filter(r => r.path === "/v1/apps/sql/leaderboard").length).toBeGreaterThanOrEqual(2);
    });
});

describe("rivalHint", () => {
    const top = [
        { username: "a", score: 50 },
        { username: "b", score: 30 },
    ];
    it("names the nearest player ahead", () => {
        expect(rivalHint({ score: 10, rank: 3, hidden: false }, top)).toEqual({ kind: "ahead", name: "b", points: 20 });
    });
    it("gives the lead over the next player when first", () => {
        expect(rivalHint({ score: 60, rank: 1, hidden: false }, top)).toEqual({ kind: "lead", points: 10 });
    });
    it("measures the way into a full list", () => {
        expect(rivalHint({ score: 5, rank: 99, hidden: false }, top, 2)).toEqual({ kind: "top", points: 25, count: 2 });
    });
    it("says nothing to a hidden or unranked player", () => {
        expect(rivalHint({ score: 10, rank: null, hidden: false }, top)).toBeNull();
        expect(rivalHint({ score: 10, rank: 3, hidden: true }, top)).toBeNull();
    });
});
