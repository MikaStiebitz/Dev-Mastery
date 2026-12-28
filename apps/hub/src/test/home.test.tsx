import { HALL_OF_FAME_EVENT } from "@mastery/account/hallOfFame";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccountDialogProvider } from "~/components/account/AccountDialog";
import { HubAccountProvider } from "~/components/account/HubAccountProvider";
import { hasDemo } from "~/components/home/demos";
import { WALL_ORDER } from "~/components/home/GameWall";
import { HomePage } from "~/components/home/HomePage";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { GAMES, UPCOMING } from "~/lib/games";

const API = "https://api.example";
let calm = false;

beforeEach(() => {
    calm = false;
    // jsdom has neither; the select screen only needs them to exist.
    window.matchMedia = ((query: string) =>
        ({
            matches: calm,
            media: query,
            addEventListener() {},
            removeEventListener() {},
        }) as unknown as MediaQueryList) as typeof window.matchMedia;
    window.IntersectionObserver ??= class {
        observe() {}
        disconnect() {}
    } as unknown as typeof IntersectionObserver;
});

afterEach(() => {
    localStorage.clear();
    window.location.hash = "";
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

async function renderHome({ language = "en", baseUrl = "" }: { language?: "en" | "de"; baseUrl?: string } = {}) {
    localStorage.setItem("dev-mastery-language", language);
    localStorage.setItem("dev-mastery-language-explicit", "1");
    await act(async () => {
        render(
            <LanguageProvider>
                <HubAccountProvider baseUrl={baseUrl}>
                    <AccountDialogProvider>
                        <HomePage />
                    </AccountDialogProvider>
                </HubAccountProvider>
            </LanguageProvider>,
        );
    });
}

type Answer = (init: RequestInit | undefined) => Response;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** A Worker that answers these routes ("POST /v1/x" or "/v1/x" for a GET) and 404 to the rest. */
function stubApi(routes: Record<string, Answer>) {
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
        const path = url.replace(API, "");
        const method = init?.method ?? "GET";
        const answer = routes[method === "GET" ? path : `${method} ${path}`];
        return answer ? answer(init) : json({ error: "not_found" }, 404);
    });
    vi.stubGlobal("fetch", fetch);
    return fetch;
}

function signedIn(username = "mika") {
    localStorage.setItem("dev-mastery-token", "tok");
    localStorage.setItem("dev-mastery-username", username);
}

const wall = () => within(screen.getByRole("region", { name: /^(Pick your game|Wähle dein Spiel)$/ }));
const stage = () => within(screen.getByRole("region", { name: /^(Preview|Vorschau)$/ }));

describe("the select screen", () => {
    it("has every live game on the wall, linked to its path under the hub", async () => {
        await renderHome();
        expect([...WALL_ORDER].sort()).toEqual(GAMES.map(game => game.id).sort());
        for (const game of GAMES) {
            expect(wall().getByRole("link", { name: new RegExp(`^Play ${game.name}, \\d+ levels$`) })).toHaveAttribute(
                "href",
                game.path,
            );
        }
        expect(screen.getByRole("link", { name: /pick a game/i })).toHaveAttribute("href", "#games");
    });

    it("has a demo of its own for every live game", () => {
        expect(GAMES.filter(game => !hasDemo(game.id)).map(game => game.id)).toEqual([]);
    });

    it("shows one game on the big screen and leaves the others out of the reading order", async () => {
        await renderHome();
        expect(stage().getAllByRole("heading")).toHaveLength(1);
        expect(stage().getByRole("heading", { name: "Git Mastery" })).toBeInTheDocument();
        expect(stage().getByRole("link", { name: "Play Git Mastery" })).toHaveAttribute("href", "/git/");
        expect(stage().getByRole("link", { name: /gitmastery\.me/i })).toHaveAttribute(
            "href",
            "https://gitmastery.me/",
        );
    });

    it("puts the game you focus or step to on the big screen", async () => {
        await renderHome();
        fireEvent.focus(wall().getByRole("link", { name: /^Play Rust Mastery/ }));
        expect(stage().getByRole("link", { name: "Play Rust Mastery" })).toHaveAttribute("href", "/rust/");
        fireEvent.click(stage().getByRole("button", { name: "Previous game" }));
        const before = GAMES.find(game => game.id === WALL_ORDER[WALL_ORDER.indexOf("rust") - 1])!;
        expect(stage().getByRole("heading", { name: before.name })).toBeInTheDocument();
        fireEvent.click(stage().getByRole("button", { name: "Pause the previews" }));
        expect(stage().getByRole("button", { name: "Play the previews" })).toBeInTheDocument();
    });

    it("picks a random game that is not started yet, at once when motion is unwelcome", async () => {
        calm = true;
        vi.spyOn(Math, "random").mockReturnValue(0);
        localStorage.setItem("git-game-progress", JSON.stringify({ completedLevels: { Intro: [1] }, coins: 0 }));
        localStorage.setItem(
            "sql-mastery-progress",
            JSON.stringify({ version: 1, levels: { "select-all": { stars: 3, at: "2026-12-01T09:00:00Z" } } }),
        );
        await renderHome();
        const first = GAMES.find(game => game.id !== "git" && game.id !== "sql")!;
        fireEvent.click(wall().getByRole("button", { name: "Pick a random game" }));
        expect(wall().getByRole("status")).toHaveTextContent(`It is ${first.name}!`);
        expect(stage().getByRole("link", { name: `Play ${first.name}` })).toHaveFocus();
    });

    it("announces the next app only while there is one", async () => {
        await renderHome();
        expect(screen.queryByText(/Regex/)).toBeNull();
        expect(screen.queryAllByText("Coming next")).toHaveLength(UPCOMING.length === 0 ? 0 : 1);
        // An announced app says what it will cover, and is not a way in yet.
        for (const app of UPCOMING) {
            expect(wall().getByText(app.tagline.en)).toBeInTheDocument();
            expect(wall().queryByRole("link", { name: new RegExp(app.name) })).toBeNull();
        }
    });
});

describe("a returning player", () => {
    it("gets no table of zeros before the first level", async () => {
        await renderHome();
        expect(screen.queryByRole("region", { name: "Your progress" })).toBeNull();
    });

    it("can go on with the game played last, with the progress on this device", async () => {
        localStorage.setItem(
            "git-game-progress",
            JSON.stringify({ completedLevels: { Intro: [1, 2] }, coins: 30, lastSavedAt: "2026-12-07T09:00:00Z" }),
        );
        localStorage.setItem(
            "sql-mastery-progress",
            JSON.stringify({ version: 1, levels: { "select-all": { stars: 3, at: "2026-12-01T09:00:00Z" } } }),
        );
        await renderHome({ language: "de" });
        expect(screen.getByRole("link", { name: "Git weiterspielen" })).toHaveAttribute("href", "/git/");
        expect(stage().getByRole("link", { name: "Git Mastery weiterspielen" })).toHaveAttribute("href", "/git/");
        expect(stage().getByText("2 Level geschafft · 30 Münzen")).toBeInTheDocument();
        expect(wall().getByRole("link", { name: /^SQL Mastery weiterspielen, 1 von \d+$/ })).toBeInTheDocument();

        const band = within(screen.getByRole("region", { name: "Dein Fortschritt" }));
        expect(band.getByRole("progressbar", { name: /^3 von \d+ Leveln$/ })).toBeInTheDocument();
        // Most recently played first, and only what was played.
        const rows = band.getAllByRole("link", { name: /weiterspielen$/ });
        expect(rows.map(row => row.getAttribute("href"))).toEqual(["/git/", "/sql/"]);
        expect(band.getByRole("link", { name: "Ganzer Fortschritt" })).toHaveAttribute(
            "href",
            expect.stringMatching(/^\/progress\/?$/),
        );
    });

    it("counts in words: one level, one star, and no zero coins", async () => {
        localStorage.setItem("git-game-progress", JSON.stringify({ completedLevels: { Intro: [1] }, coins: 0 }));
        localStorage.setItem("sql-mastery-progress", JSON.stringify({ version: 1, levels: { a: { stars: 1 } } }));
        localStorage.setItem(
            "rust-mastery-progress",
            JSON.stringify({ version: 1, levels: { a: { stars: 1 }, b: { stars: 1 } } }),
        );
        await renderHome();
        // The panels of the games that are not on the screen are in the page too.
        expect(screen.getByText("1 level cleared")).toBeInTheDocument();
        expect(screen.getByText("1 level cleared · 1 star")).toBeInTheDocument();
        expect(screen.getByText("2 levels cleared · 2 stars")).toBeInTheDocument();
        expect(screen.queryByText(/\b1 (levels|stars|coins)\b/)).toBeNull();
    });
});

describe("the account on the home page", () => {
    it("offers no sign-in in a build without accounts", async () => {
        await renderHome();
        expect(screen.queryByRole("button", { name: /sign in/i })).toBeNull();
        // The board is still there, with its first place free.
        expect(screen.getByRole("link", { name: /^1ST\s*Your name\?$/ })).toHaveAttribute("href", "/pro/");
    });

    it("signs in once and shows every app's progress from the account", async () => {
        stubApi({
            "POST /v1/auth/login": init => {
                expect(JSON.parse(String(init?.body))).toEqual({ username: "mika", password: "geheim123" });
                return json({ token: "tok", expiresAt: "", username: "mika", role: "student" });
            },
            "/v1/state": () => json({ state: { completedLevels: { Intro: [1, 2, 3] }, coins: 50 } }),
        });
        await renderHome({ language: "de", baseUrl: API });
        fireEvent.click(screen.getByRole("button", { name: "Anmelden" }));
        const dialog = within(await screen.findByRole("dialog", { name: "Dein Konto" }));
        fireEvent.change(dialog.getByLabelText("Benutzername"), { target: { value: "mika" } });
        fireEvent.change(dialog.getByLabelText("Passwort"), { target: { value: "geheim123" } });
        await act(async () => {
            // The second "Anmelden" is the form's submit button; the first picks the sign-in tab.
            fireEvent.click(dialog.getAllByRole("button", { name: "Anmelden" })[1]!);
        });
        expect((await screen.findAllByText("Angemeldet als mika")).length).toBeGreaterThan(0);
        // Nothing is saved on this device, but the page knows the account's progress.
        expect(await screen.findByText("3 Level geschafft · 50 Münzen")).toBeInTheDocument();
        expect(screen.getByText("Dein Fortschritt")).toBeInTheDocument();
        // The apps on this origin pick the sign-in up from here.
        expect(localStorage.getItem("dev-mastery-token")).toBe("tok");
    });

    it("opens the account by itself when a Google sign-in comes back with an error", async () => {
        stubApi({});
        window.location.hash = "#mastery-auth-error=expired";
        await renderHome({ baseUrl: API });
        expect(await screen.findByRole("dialog", { name: "Your account" })).toBeInTheDocument();
    });
});

describe("the hall of fame", () => {
    const entries = [
        { name: "Ada", kind: "pro" },
        { name: "Linus", kind: "supporter" },
    ];

    it("lists who entered, in order, with the next place free", async () => {
        stubApi({ "/v1/supporters": () => json({ entries: [...entries, { name: 4711, kind: "admin" }] }) });
        await renderHome({ baseUrl: API });
        expect((await screen.findByText("Ada")).closest("li")).toHaveTextContent(/^1STAdaPro$/);
        expect(screen.getByText("Linus").closest("li")).toHaveTextContent(/^2NDLinusSupporter$/);
        expect(screen.queryByText("4711")).toBeNull();
        expect(screen.getByRole("link", { name: /^3RD\s*Your name\?$/ })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Sign in and add your name" })).toBeInTheDocument();
        expect(screen.queryByLabelText("Name on the board")).toBeNull();
    });

    it("lets a Pro member enter a name, says where it will be seen, and takes it off again", async () => {
        signedIn();
        const fetch = stubApi({
            "/v1/supporters": () => json({ entries }),
            "/v1/supporters/me": () => json({ available: true, pro: true, name: null }),
            "POST /v1/supporters/me": init => json({ name: JSON.parse(String(init?.body)).name, kind: "pro" }),
            "DELETE /v1/supporters/me": () => new Response(null, { status: 204 }),
        });
        await renderHome({ baseUrl: API });
        const field = await screen.findByLabelText("Name on the board");
        expect(field).toHaveValue("mika");
        expect(screen.getByText(/public on this page/)).toBeInTheDocument();
        expect(screen.queryByLabelText("Your supporter code")).toBeNull();
        fireEvent.change(field, { target: { value: "Mika S" } });
        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Add my name" }));
        });
        expect((await screen.findByText("Mika S")).closest("li")).toHaveTextContent(/^3RDMika SYouPro$/);
        expect(screen.getByText("You are on the board. Thank you!")).toBeInTheDocument();
        const post = fetch.mock.calls.find(
            ([, init]) => init?.method === "POST" && String(init.body).includes("Mika S"),
        );
        expect(JSON.parse(String(post?.[1]?.body))).toEqual({ name: "Mika S" });

        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Take my name off" }));
        });
        await waitFor(() => expect(screen.queryByText("Mika S")).toBeNull());
        expect(screen.getByText("Ada")).toBeInTheDocument();
    });

    it("asks a supporter without Pro for the code, and says when it is wrong", async () => {
        signedIn("learner4711");
        stubApi({
            "/v1/supporters": () => json({ entries: [] }),
            "/v1/supporters/me": () => json({ available: true, pro: false, name: null }),
            "POST /v1/supporters/me": () => json({ error: "supporters_only" }, 403),
        });
        await renderHome({ baseUrl: API });
        fireEvent.click(await screen.findByRole("button", { name: "Add your name" }));
        // A made-up Google username is not offered as a name.
        expect(screen.getByLabelText("Name on the board")).toHaveValue("");
        fireEvent.change(screen.getByLabelText("Name on the board"), { target: { value: "Grace" } });
        fireEvent.change(screen.getByLabelText("Your supporter code"), { target: { value: "GM1.x.y" } });
        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Add my name" }));
        });
        expect(await screen.findByText(/That code does not look right/)).toBeInTheDocument();
    });

    it("shows a name entered through the question after buying, without a reload", async () => {
        signedIn();
        stubApi({
            "/v1/supporters": () => json({ entries }),
            "/v1/supporters/me": () => json({ available: true, pro: true, name: null }),
        });
        await renderHome({ baseUrl: API });
        await screen.findByLabelText("Name on the board");
        act(() => {
            window.dispatchEvent(new CustomEvent(HALL_OF_FAME_EVENT, { detail: { name: "Mika S", kind: "pro" } }));
        });
        expect(screen.getByText("Mika S").closest("li")).toHaveTextContent(/^3RDMika SYouPro$/);
    });

    it("offers no form while the server has no board yet", async () => {
        signedIn();
        stubApi({ "/v1/supporters/me": () => json({ available: false, pro: true, name: null }) });
        await renderHome({ baseUrl: API });
        expect(screen.getByText("Hall of Fame")).toBeInTheDocument();
        expect(screen.queryByLabelText("Name on the board")).toBeNull();
        expect(screen.queryByRole("button", { name: "Add your name" })).toBeNull();
    });
});

describe("links on the Hall of Fame", () => {
    it("shows a person's links beside their name, and leads to their page", async () => {
        stubApi({
            "/v1/supporters": () =>
                json({
                    entries: [
                        {
                            name: "Ada",
                            kind: "pro",
                            profile: "ada",
                            links: [
                                { kind: "github", url: "https://github.com/ada" },
                                { kind: "website", url: "javascript:alert(1)" },
                            ],
                        },
                    ],
                }),
        });
        await renderHome({ baseUrl: API });
        expect(await screen.findByRole("link", { name: "Ada on GitHub" })).toHaveAttribute(
            "href",
            "https://github.com/ada",
        );
        expect(screen.getByRole("link", { name: "Profile of Ada" }).getAttribute("href")).toMatch(/^\/u\/?\?name=ada$/);
        expect(screen.queryByRole("link", { name: "Ada on Website" })).not.toBeInTheDocument();
    });
});
