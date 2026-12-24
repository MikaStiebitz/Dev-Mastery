import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccountDialogProvider } from "~/components/account/AccountDialog";
import { HubAccountProvider } from "~/components/account/HubAccountProvider";
import { CertificatesPage } from "~/components/certificates/CertificatesPage";
import { CertificateView } from "~/components/certificates/CertificateView";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { linkedInAddUrl } from "~/lib/certificates";

beforeEach(() => {
    localStorage.setItem("dev-mastery-language", "en");
    localStorage.setItem("dev-mastery-language-explicit", "1");
});

afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
});

function signIn() {
    localStorage.setItem("dev-mastery-token", "tok");
    localStorage.setItem("dev-mastery-username", "ada");
}

interface Share {
    id: string;
    name: string | null;
}

function fakeWorker(pro: boolean) {
    const state: { share: Share | null; posted: unknown[] } = { share: null, posted: [] };
    vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string, init?: RequestInit) => {
            const path = new URL(url).pathname;
            const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
            if (path === "/v1/certificates") {
                return json({
                    pro,
                    certificates: [
                        { app: "git", course: "beginner", issuedAt: "2026-11-05T10:00:00.000Z", share: state.share },
                    ],
                });
            }
            if (path === "/v1/certificates/share") {
                if (init?.method === "DELETE") {
                    state.share = null;
                    return new Response(null, { status: 204 });
                }
                const body = JSON.parse(String(init?.body)) as { name?: string };
                state.posted.push(body);
                state.share = { id: "abcdefabcdefabcdefab", name: body.name || null };
                return json(state.share);
            }
            if (path === "/v1/certificates/public/abcdefabcdefabcdefab") {
                return json({
                    app: "git",
                    course: "beginner",
                    name: "Ada Lovelace",
                    issuedAt: "2026-11-05T10:00:00.000Z",
                });
            }
            return json({ error: "not_found" }, 404);
        }),
    );
    return state;
}

async function show(page: React.ReactNode) {
    await act(async () => {
        render(
            <LanguageProvider>
                <HubAccountProvider baseUrl="https://api.example">
                    <AccountDialogProvider>{page}</AccountDialogProvider>
                </HubAccountProvider>
            </LanguageProvider>,
        );
    });
}

/** The app's name stands in an element of its own, so the text runs over two nodes. */
const courseName = (name: string) => (_: string, element: Element | null) =>
    element?.textContent === name && element.querySelector("bdi")?.parentElement === element;

describe("adding a certificate to LinkedIn", () => {
    it("fills LinkedIn's form with the course, the issuer, the month and the page", () => {
        const url = new URL(
            linkedInAddUrl({
                name: "Git Mastery: Beginner",
                issuedAt: "2026-11-05T10:00:00.000Z",
                url: "https://devmastery.org/certificate/?id=abc",
                id: "abc",
            }),
        );
        expect(url.origin + url.pathname).toBe("https://www.linkedin.com/profile/add");
        expect(Object.fromEntries(url.searchParams)).toEqual({
            startTask: "CERTIFICATION_NAME",
            name: "Git Mastery: Beginner",
            organizationName: "Dev Mastery",
            issueYear: "2026",
            issueMonth: "11",
            certUrl: "https://devmastery.org/certificate/?id=abc",
            certId: "abc",
        });
    });

    it("leaves the date out when none is known", () => {
        const url = new URL(linkedInAddUrl({ name: "x", issuedAt: null, url: "https://x.test", id: "1" }));
        expect(url.searchParams.has("issueYear")).toBe(false);
        expect(url.searchParams.has("issueMonth")).toBe(false);
    });
});

describe("the certificates page", () => {
    it("asks a visitor to sign in", async () => {
        fakeWorker(false);
        await show(<CertificatesPage />);
        expect(await screen.findByText("Sign in to see the certificates of your account.")).toBeInTheDocument();
    });

    it("offers Pro to a free account instead of a public page", async () => {
        fakeWorker(false);
        signIn();
        await show(<CertificatesPage />);
        expect(await screen.findByText(courseName("Git Mastery: Beginner"))).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Get Pro" })).toHaveAttribute("href", "/pro/");
        expect(screen.queryByRole("button", { name: "Create public page" })).toBeNull();
    });

    it("publishes with the released name, then offers the link, LinkedIn and deleting", async () => {
        const worker = fakeWorker(true);
        signIn();
        await show(<CertificatesPage />);
        const name = await screen.findByLabelText("Name on the page (optional)");
        expect(name).toHaveValue("");
        fireEvent.change(name, { target: { value: "Ada Lovelace" } });
        fireEvent.click(screen.getByRole("button", { name: "Create public page" }));

        const link = await screen.findByRole("link", { name: /certificate\/\?id=/ });
        expect(worker.posted).toEqual([{ app: "git", course: "beginner", name: "Ada Lovelace" }]);
        expect(link.getAttribute("href")).toBe(`${window.location.origin}/certificate/?id=abcdefabcdefabcdefab`);
        expect(screen.getByRole("link", { name: "Add to LinkedIn" }).getAttribute("href")).toContain(
            "linkedin.com/profile/add",
        );

        fireEvent.click(screen.getByRole("button", { name: "Delete page" }));
        expect(await screen.findByRole("button", { name: "Create public page" })).toBeInTheDocument();
    });
});

describe("the public certificate page", () => {
    it("shows who finished what, and never calls it verified", async () => {
        fakeWorker(false);
        window.history.replaceState(null, "", "/certificate/?id=abcdefabcdefabcdefab");
        await show(<CertificateView />);
        expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
        expect(screen.getByText(courseName("Git Mastery: Beginner"))).toBeInTheDocument();
        expect(screen.getByText(/not independently checked/)).toBeInTheDocument();
        expect(document.body.textContent).not.toMatch(/verified/i);
    });

    it("says when there is no such page", async () => {
        fakeWorker(false);
        window.history.replaceState(null, "", "/certificate/?id=zzzzzzzzzzzzzzzzzzzz");
        await show(<CertificateView />);
        expect(await screen.findByText("This certificate page does not exist or was taken down.")).toBeInTheDocument();
    });
});
