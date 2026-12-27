import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
    LINK_KINDS as WORKER_KINDS,
    MAX_LINKS as WORKER_MAX_LINKS,
    profileLinkUrl,
} from "../../../../worker/src/profileLinks";
import { AccountDialogProvider } from "~/components/account/AccountDialog";
import { HubAccountProvider } from "~/components/account/HubAccountProvider";
import { ProfileEditor } from "~/components/profile/ProfileEditor";
import { ProfileView } from "~/components/profile/ProfileView";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { LINK_KINDS, linkField, linkLabel, MAX_LINKS, readLinks } from "~/lib/profile";

const API = "https://api.example";

afterEach(() => {
    localStorage.clear();
    window.history.replaceState(null, "", "/");
    vi.unstubAllGlobals();
});

type Answer = (init: RequestInit | undefined) => Response;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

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

async function show(page: React.ReactNode) {
    await act(async () => {
        render(
            <LanguageProvider>
                <HubAccountProvider baseUrl={API}>
                    <AccountDialogProvider>{page}</AccountDialogProvider>
                </HubAccountProvider>
            </LanguageProvider>,
        );
    });
}

function signedIn(username = "ada") {
    localStorage.setItem("dev-mastery-token", "tok");
    localStorage.setItem("dev-mastery-username", username);
}

const own = (state: object) => () =>
    json({ available: true, pro: true, supporter: false, username: "ada", profile: null, ...state });

describe("the link list", () => {
    it("is the Worker's", () => {
        expect(LINK_KINDS).toEqual(WORKER_KINDS);
        expect(MAX_LINKS).toBe(WORKER_MAX_LINKS);
    });

    it("fills a field with something that builds the same address again", () => {
        const typed = { website: "ada.dev/about", mastodon: "@ada@chaos.social", bluesky: "ada", linkedin: "jürgen" };
        for (const kind of LINK_KINDS) {
            const url = profileLinkUrl(kind, typed[kind as keyof typeof typed] ?? "adalovelace")!;
            expect(profileLinkUrl(kind, linkField({ kind, url })), kind).toBe(url);
        }
    });

    it("shows a handle or a domain, and only ever links to https", () => {
        expect(linkLabel("github", "https://github.com/ada")).toBe("ada");
        expect(linkLabel("youtube", "https://www.youtube.com/@fireship")).toBe("fireship");
        expect(linkLabel("mastodon", "https://chaos.social/@ada")).toBe("@ada@chaos.social");
        expect(linkLabel("website", "https://ada.dev/about")).toBe("ada.dev");
        expect(
            readLinks([
                { kind: "github", url: "javascript:alert(1)" },
                { kind: "myspace", url: "https://a.de" },
                { kind: "website", url: "https://ada.dev/" },
            ]),
        ).toEqual([{ kind: "website", url: "https://ada.dev/" }]);
    });
});

describe("a public profile", () => {
    it("shows what its owner published, with links that pass on no ranking", async () => {
        window.history.replaceState(null, "", "/u/?name=Ada");
        stubApi({
            "/v1/profiles/Ada": () =>
                json({
                    username: "ada",
                    name: "Ada Lovelace",
                    bio: "Notes on engines.",
                    accent: "cyan",
                    links: [{ kind: "github", url: "https://github.com/ada" }],
                    certificates: [{ app: "git", course: "beginner", issuedAt: null }],
                    progress: [{ app: "sql", levels: 3 }],
                }),
        });
        await show(<ProfileView />);
        expect(await screen.findByRole("heading", { level: 1, name: "Ada Lovelace" })).toBeInTheDocument();
        const link = screen.getByRole("link", { name: /GitHub: ?ada/ });
        expect(link).toHaveAttribute("href", "https://github.com/ada");
        expect(link.getAttribute("rel")).toContain("nofollow");
        expect(screen.getByText("Notes on engines.")).toBeInTheDocument();
        expect(screen.getByRole("progressbar", { name: "SQL Mastery" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Report this profile" })).toHaveAttribute(
            "href",
            "mailto:support@devmastery.org?subject=Profile%3A%20ada",
        );
    });

    it("says so when there is none", async () => {
        window.history.replaceState(null, "", "/u/?name=nobody");
        stubApi({});
        await show(<ProfileView />);
        expect(await screen.findByText("There is no public profile here.")).toBeInTheDocument();
    });
});

describe("the profile editor", () => {
    it("asks a visitor to sign in", async () => {
        stubApi({});
        await show(<ProfileEditor />);
        expect(screen.getByText("Sign in to set up your profile.")).toBeInTheDocument();
    });

    it("sends an account without Pro to the offer", async () => {
        signedIn();
        stubApi({ "/v1/profile/me": own({ pro: false }) });
        await show(<ProfileEditor />);
        expect((await screen.findByRole("link", { name: "Get Pro" })).getAttribute("href")).toMatch(/^\/pro\/?$/);
        expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
    });

    it("saves what was typed and shows the address of the published page", async () => {
        signedIn();
        const fetch = stubApi({
            "/v1/profile/me": own({}),
            "POST /v1/profile/me": init => {
                const sent = JSON.parse(String(init?.body));
                return json({
                    profile: {
                        ...sent,
                        links: [{ kind: "github", url: "https://github.com/ada-l" }],
                        hidden: false,
                    },
                });
            },
        });
        await show(<ProfileEditor />);
        fireEvent.change(await screen.findByRole("textbox", { name: "GitHub" }), { target: { value: "@ada-l" } });
        const preview = within(screen.getByRole("region", { name: "Preview" }));
        expect(preview.getByText("ada-l")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Save" }));
        await waitFor(() => expect(screen.getByText("Saved. Your page is public.")).toBeInTheDocument());
        const post = fetch.mock.calls.find(([, init]) => init?.method === "POST")!;
        expect(JSON.parse(String(post[1]!.body))).toMatchObject({
            name: "ada",
            links: [{ kind: "github", value: "@ada-l" }],
            published: true,
        });
        // The field now holds what the Worker made of the input.
        expect(screen.getByRole("textbox", { name: "GitHub" })).toHaveValue("ada-l");
        expect(screen.getByRole("link", { name: "devmastery.org/u/?name=ada" })).toBeInTheDocument();
    });

    it("names the field the Worker refused", async () => {
        signedIn();
        stubApi({
            "/v1/profile/me": own({}),
            "POST /v1/profile/me": () => json({ error: "bad_link", reason: "github" }, 400),
        });
        await show(<ProfileEditor />);
        fireEvent.change(await screen.findByRole("textbox", { name: "GitHub" }), { target: { value: "a b" } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));
        expect(await screen.findByText(/^GitHub: please enter your username/)).toBeInTheDocument();
        expect(screen.getByRole("textbox", { name: "GitHub" })).toHaveAttribute("aria-invalid", "true");
    });

    it("offers a supporter without Pro their links only", async () => {
        signedIn();
        stubApi({ "/v1/profile/me": own({ pro: false, supporter: true }) });
        await show(<ProfileEditor />);
        expect(await screen.findByRole("textbox", { name: "GitHub" })).toBeInTheDocument();
        expect(screen.queryByRole("switch", { name: "Publish my page" })).not.toBeInTheDocument();
    });
});
