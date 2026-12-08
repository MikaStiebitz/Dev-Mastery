import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccountDialogProvider } from "~/components/account/AccountDialog";
import { HubAccountProvider } from "~/components/account/HubAccountProvider";
import { Navbar } from "~/components/layout/Navbar";
import { LanguageProvider } from "~/contexts/LanguageContext";

beforeEach(() => {
    localStorage.setItem("dev-mastery-language", "en");
    localStorage.setItem("dev-mastery-language-explicit", "1");
});

afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
});

async function renderBar(baseUrl: string) {
    await act(async () => {
        render(
            <LanguageProvider>
                <HubAccountProvider baseUrl={baseUrl}>
                    <AccountDialogProvider>
                        <Navbar />
                    </AccountDialogProvider>
                </HubAccountProvider>
            </LanguageProvider>,
        );
    });
}

describe("the account in the hub's bar", () => {
    it("shows no account chip in a build without accounts", async () => {
        await renderBar("");
        expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
        expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
    });

    it("opens a sign-in dialog from the bar, signs in and then names the account", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async (url: string, init?: RequestInit) => {
                if (url.endsWith("/v1/auth/login")) {
                    expect(JSON.parse(String(init?.body))).toEqual({ username: "mika", password: "geheim123" });
                    return new Response(
                        JSON.stringify({ token: "tok", expiresAt: "", username: "mika", role: "student" }),
                    );
                }
                return new Response(JSON.stringify({ levels: {} }));
            }),
        );
        await renderBar("https://api.example");

        fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
        const dialog = await screen.findByRole("dialog", { name: "Your account" });
        expect(dialog).toBeInTheDocument();
        // Sign in and register, like in every Mastery app.
        expect(screen.getAllByRole("button", { name: "Create account" }).length).toBeGreaterThan(0);

        fireEvent.change(screen.getByLabelText("Username"), { target: { value: "mika" } });
        fireEvent.change(screen.getByLabelText("Password"), { target: { value: "geheim123" } });
        await act(async () => {
            // The second "Sign in" is the form's submit button; the first picks the sign-in tab.
            fireEvent.click(screen.getAllByRole("button", { name: "Sign in" }).at(-1)!);
        });

        expect(await screen.findByText("Signed in as mika")).toBeInTheDocument();
        expect(localStorage.getItem("dev-mastery-token")).toBe("tok");
        // The chip in the bar (behind the open dialog) now carries the name instead of "Sign in".
        expect(screen.getByRole("button", { name: "Your account: mika", hidden: true })).toBeInTheDocument();
    });
});
