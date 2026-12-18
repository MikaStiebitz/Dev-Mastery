import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { AccountServicesProvider } from "../src/services";
import { PRO_SKIN_ATTRIBUTE, PRO_SKIN_KEY } from "../src/skins";
import { resetShopOpenForTests } from "../src/shopOpen";
import { ENTITLEMENTS_CACHE_PREFIX, resetEntitlementsForTests } from "../src/useEntitlements";
import { ProCheckout, ProGate, ProSection, ProSkinPicker, safeBackPath } from "../src/ui/Pro";
import { ProSkinEffect } from "../src/ui/ProSkinEffect";

/**
 * Dev Mastery Pro in the apps: the lock in front of pro levels, the skins that only an account with
 * Pro wears, and the buying card. Run against the services provider Git Mastery and the hub use,
 * with a fake Worker.
 */

interface Call {
    path: string;
    body: unknown;
}

function fakeWorker(answers: { entitlements?: unknown[]; checkoutUrl?: string; shopOpen?: boolean }) {
    const calls: Call[] = [];
    const fetch = (async (url: string, init?: RequestInit) => {
        const path = new URL(url).pathname;
        calls.push({ path, body: init?.body ? JSON.parse(String(init.body)) : undefined });
        const reply = (body: unknown, status = 200) =>
            new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
        if (path === "/v1/billing/entitlements") return reply({ entitlements: answers.entitlements ?? [] });
        if (path === "/v1/billing/catalog")
            return reply({
                enabled: answers.shopOpen ?? true,
                currency: "eur",
                pro: { amount: 500, regularAmount: 1500, earlyBird: true, earlyBirdUntil: "2027-02-01T00:00:00.000Z" },
            });
        if (path === "/v1/billing/checkout") return reply({ url: answers.checkoutUrl ?? "https://checkout.test/1" });
        return reply({ error: "not_found" }, 404);
    }) as typeof globalThis.fetch;
    return { fetch, calls };
}

function Harness({
    username,
    fetch,
    children,
    language = "en",
}: {
    username: string | null;
    fetch: typeof globalThis.fetch;
    children: React.ReactNode;
    language?: string;
}) {
    return (
        <AccountServicesProvider
            baseUrl="https://api.test"
            language={language}
            session={username ? { token: "tok", username } : null}
            onSession={() => {}}
            fetch={fetch}>
            <ProSkinEffect />
            {children}
        </AccountServicesProvider>
    );
}

beforeEach(() => {
    window.localStorage.clear();
    resetEntitlementsForTests();
    resetShopOpenForTests();
    document.documentElement.removeAttribute(PRO_SKIN_ATTRIBUTE);
});

afterEach(() => {
    document.documentElement.removeAttribute(PRO_SKIN_ATTRIBUTE);
});

describe("the Pro lock", () => {
    it("lets free levels through and locks pro ones for an account without Pro", async () => {
        const { fetch } = fakeWorker({ entitlements: [] });
        render(
            <Harness username="ada" fetch={fetch}>
                <ProGate locked={false}>free level</ProGate>
                <ProGate locked>pro level</ProGate>
            </Harness>,
        );
        expect(screen.getByText("free level")).toBeTruthy();
        expect(screen.queryByText("pro level")).toBeNull();
        expect(await screen.findByRole("heading", { name: "This is a Pro level" })).toBeTruthy();
        expect(screen.getByRole("link", { name: /Get Pro/ }).getAttribute("href")).toBe("https://devmastery.org/pro");
    });

    it("locks nothing while Pro is not on sale yet", async () => {
        const { fetch } = fakeWorker({ entitlements: [], shopOpen: false });
        render(
            <Harness username="ada" fetch={fetch}>
                <ProGate locked>pro level</ProGate>
            </Harness>,
        );
        expect(await screen.findByText("pro level")).toBeTruthy();
        expect(screen.queryByRole("heading", { name: "This is a Pro level" })).toBeNull();
    });

    it("opens for an account with Pro, at once from the device's cache", async () => {
        window.localStorage.setItem(
            ENTITLEMENTS_CACHE_PREFIX + "ben",
            JSON.stringify([{ sku: "pro", expiresAt: null }]),
        );
        const { fetch } = fakeWorker({ entitlements: [{ sku: "pro", expiresAt: null }] });
        render(
            <Harness username="ben" fetch={fetch}>
                <ProGate locked>pro level</ProGate>
            </Harness>,
        );
        expect(screen.getByText("pro level")).toBeTruthy();
    });

    it("asks the Worker once, however many parts of the page want to know", async () => {
        const { fetch, calls } = fakeWorker({ entitlements: [{ sku: "pro", expiresAt: null }] });
        render(
            <Harness username="cleo" fetch={fetch}>
                <ProGate locked>
                    <p>one</p>
                </ProGate>
                <ProGate locked>
                    <p>two</p>
                </ProGate>
                <ProGate locked>
                    <p>three</p>
                </ProGate>
            </Harness>,
        );
        await waitFor(() => expect(screen.getByText("three")).toBeTruthy());
        expect(calls.filter(call => call.path === "/v1/billing/entitlements")).toHaveLength(1);
    });
});

describe("Pro skins", () => {
    it("are worn only while the account has Pro", async () => {
        window.localStorage.setItem(PRO_SKIN_KEY, "synthwave");
        const without = fakeWorker({ entitlements: [] });
        const { unmount } = render(
            <Harness username="dora" fetch={without.fetch}>
                <span />
            </Harness>,
        );
        await waitFor(() => expect(without.calls.length).toBeGreaterThan(0));
        expect(document.documentElement.getAttribute(PRO_SKIN_ATTRIBUTE)).toBeNull();
        unmount();

        const withPro = fakeWorker({ entitlements: [{ sku: "pro", expiresAt: null }] });
        render(
            <Harness username="eve" fetch={withPro.fetch}>
                <ProSection />
            </Harness>,
        );
        await waitFor(() => expect(document.documentElement.getAttribute(PRO_SKIN_ATTRIBUTE)).toBe("synthwave"));

        // Picking another one in the account dialog switches the page at once.
        fireEvent.click(screen.getByRole("radio", { name: /Phosphor/ }));
        await waitFor(() => expect(document.documentElement.getAttribute(PRO_SKIN_ATTRIBUTE)).toBe("phosphor"));
        expect(window.localStorage.getItem(PRO_SKIN_KEY)).toBe("phosphor");
        fireEvent.click(screen.getByRole("radio", { name: "App look" }));
        await waitFor(() => expect(document.documentElement.getAttribute(PRO_SKIN_ATTRIBUTE)).toBeNull());
    });

    it("are offered but disabled without Pro", async () => {
        const { fetch } = fakeWorker({ entitlements: [] });
        render(
            <Harness username="finn" fetch={fetch}>
                <ProSection />
            </Harness>,
        );
        await screen.findByText("Skins come with Pro.");
        expect((screen.getByRole("radio", { name: /Midnight/ }) as HTMLButtonElement).disabled).toBe(true);
    });
});

describe("buying Pro", () => {
    it("shows the launch price and asks a signed-out visitor to sign in", async () => {
        const { fetch } = fakeWorker({});
        let asked = 0;
        render(
            <Harness username={null} fetch={fetch} language="de">
                <ProCheckout onSignIn={() => (asked += 1)} />
            </Harness>,
        );
        fireEvent.click(await screen.findByRole("button", { name: "Zum Kaufen anmelden" }));
        expect(asked).toBe(1);
        expect(screen.getByText("Launch-Preis")).toBeTruthy();
        expect(screen.getByText(/^5\s€$/)).toBeTruthy();
        // No struck-through "instead of" price: the launch price says when it ends and what comes after.
        expect(screen.getByText(/Launch-Preis bis 31\. Januar 2027, danach 15\s€\./)).toBeTruthy();
        expect(screen.getByText("inkl. MwSt.")).toBeTruthy();
    });

    it("sends a signed-in account to Stripe with only the product and the way back", async () => {
        const { fetch, calls } = fakeWorker({ entitlements: [] });
        const assign = Object.getOwnPropertyDescriptor(window, "location");
        const visited: string[] = [];
        Object.defineProperty(window, "location", {
            configurable: true,
            value: { ...window.location, assign: (url: string) => visited.push(url) },
        });
        try {
            render(
                <Harness username="gus" fetch={fetch}>
                    <ProCheckout onSignIn={() => {}} />
                </Harness>,
            );
            const buy = await screen.findByRole("button", { name: "Buy Pro" });
            await waitFor(() => expect((buy as HTMLButtonElement).disabled).toBe(false));
            await act(async () => fireEvent.click(buy));
            await waitFor(() => expect(visited).toEqual(["https://checkout.test/1"]));
            const checkout = calls.find(call => call.path === "/v1/billing/checkout");
            expect(Object.keys(checkout!.body as object).sort()).toEqual(["returnTo", "sku"]);
            expect((checkout!.body as { sku: string }).sku).toBe("pro");
        } finally {
            if (assign) Object.defineProperty(window, "location", assign);
        }
    });
});

describe("after buying Pro", () => {
    it("says thank you, waits for the webhook, then shows what is unlocked", async () => {
        window.location.hash = "#mastery-purchase=done";
        let owned = false;
        const base = fakeWorker({});
        const fetch = (async (url: string, init?: RequestInit) => {
            if (new URL(url).pathname === "/v1/billing/entitlements")
                return new Response(JSON.stringify({ entitlements: owned ? [{ sku: "pro", expiresAt: null }] : [] }), {
                    headers: { "Content-Type": "application/json" },
                });
            return base.fetch(url, init);
        }) as typeof globalThis.fetch;
        render(
            <Harness username="ida" fetch={fetch}>
                <ProCheckout onSignIn={() => {}} continueHref="/python/level/pro-1" />
            </Harness>,
        );
        const dialog = await screen.findByRole("dialog");
        expect(dialog.textContent).toContain("unlocking Pro for you");
        owned = true;
        expect(
            await screen.findByRole("heading", { name: "Thank you! You're Pro now." }, { timeout: 6000 }),
        ).toBeTruthy();
        expect(screen.getByText(/I build Dev Mastery on my own/)).toBeTruthy();
        expect(screen.getByRole("link", { name: /Back to my level/ }).getAttribute("href")).toBe("/python/level/pro-1");
        fireEvent.click(screen.getByRole("button", { name: "Let's go" }));
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        expect(screen.getByText("You have Pro")).toBeTruthy();
    }, 10000);

    it("lets a visitor without Pro try a skin on the page, without keeping it", async () => {
        const { fetch } = fakeWorker({ entitlements: [] });
        const { unmount } = render(
            <Harness username="finn" fetch={fetch}>
                <ProSkinPicker enabled={false} preview t={key => key} language="en" />
            </Harness>,
        );
        fireEvent.click(screen.getByRole("radio", { name: /Synthwave/ }));
        await waitFor(() => expect(document.documentElement.getAttribute(PRO_SKIN_ATTRIBUTE)).toBe("synthwave"));
        expect(window.localStorage.getItem(PRO_SKIN_KEY)).toBeNull();
        unmount();
        expect(document.documentElement.getAttribute(PRO_SKIN_ATTRIBUTE)).toBeNull();
    });
});

describe("the way back from the Pro page", () => {
    it("accepts only paths on this origin", () => {
        expect(safeBackPath("/rust/levels/box-rc/")).toBe("/rust/levels/box-rc/");
        expect(safeBackPath("//evil.example/")).toBeNull();
        expect(safeBackPath("https://evil.example/")).toBeNull();
        expect(safeBackPath("/\\evil")).toBeNull();
        expect(safeBackPath(null)).toBeNull();
    });
});
