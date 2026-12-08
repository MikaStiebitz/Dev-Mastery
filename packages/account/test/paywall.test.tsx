import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { AuthProvider, useAccount } from "../src/AuthProvider";
import type { Entitlement } from "../src/entitlements";
import { mergeEntry, type LevelEntry } from "../src/levels";
import { createOutbox } from "../src/outbox";
import { AccountDialogProvider } from "../src/ui/AccountDialog";
import { AccountSecurity } from "../src/ui/AccountExtras";
import { Paywall } from "../src/ui/Paywall";
import { createMemoryProgress, createMockServer, type MockServer } from "./mockServer";

const PASSWORD = "correct horse battery";

/** The billing half of the Worker, on top of the mock account server. */
interface Billing {
    enabled: boolean;
    earlyBird: boolean;
    email: string | null;
    verified: boolean;
    hasPassword: boolean;
    entitlements: Entitlement[];
    checkoutError: string | null;
    requests: { path: string; body: Record<string, unknown> }[];
}

let server: MockServer;
let billing: Billing;
const outbox = createOutbox<LevelEntry>({ storageKey: "paywall-outbox", keyOf: entry => entry.id, merge: mergeEntry });

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function billingFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
    const path = new URL(String(input)).pathname;
    const body = init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    const authed = Boolean((init.headers as Record<string, string> | undefined)?.Authorization);
    if (path === "/v1/billing/catalog") {
        return json({
            enabled: billing.enabled,
            currency: "eur",
            hubPass: { amount: billing.earlyBird ? 1900 : 2900, regularAmount: 2900, earlyBird: billing.earlyBird },
            proCourse: { amount: 1200 },
            verifiedCertificate: { amount: 600 },
            teacher: { amount: 4900, days: 380 },
        });
    }
    if (
        path.startsWith("/v1/billing/") ||
        path.startsWith("/v1/account/profile") ||
        path.startsWith("/v1/account/email")
    ) {
        if (!authed) return json({ error: "unauthorized" }, 401);
        billing.requests.push({ path, body });
        if (path === "/v1/billing/entitlements") return json({ entitlements: billing.entitlements });
        if (path === "/v1/account/profile") {
            return json({
                username: "ada",
                role: "student",
                email: billing.email,
                emailVerified: billing.verified,
                hasPassword: billing.hasPassword,
                google: !billing.hasPassword,
                entitlements: billing.entitlements,
            });
        }
        if (path === "/v1/account/email") {
            if (billing.hasPassword && body.password !== PASSWORD) return json({ error: "invalid_credentials" }, 401);
            billing.email = String(body.email);
            billing.verified = false;
            return json({ email: billing.email, emailVerified: false, sent: true });
        }
        if (path === "/v1/billing/checkout") {
            if (billing.checkoutError) return json({ error: billing.checkoutError }, 409);
            return json({ url: "https://checkout.stripe.test/c/pay/cs_test_1" });
        }
        if (path === "/v1/billing/restore") {
            billing.entitlements = [{ sku: "pro:sql", expiresAt: null }];
            return json({ restored: 1, entitlements: billing.entitlements });
        }
    }
    return server.fetch(input, init);
}

function SignIn() {
    const account = useAccount();
    return (
        <button type="button" onClick={() => void account.signIn("ada", PASSWORD)}>
            sign in
        </button>
    );
}

function Harness({ children }: { children: React.ReactNode }) {
    return (
        <AuthProvider
            baseUrl="https://api.test"
            app="sql"
            appName="SQL Mastery"
            progress={createMemoryProgress()}
            outbox={outbox}
            language="en"
            fetch={billingFetch as typeof fetch}
            debounceMs={10}>
            <AccountDialogProvider>
                <SignIn />
                {children}
            </AccountDialogProvider>
        </AuthProvider>
    );
}

const proPaywall = (
    <Harness>
        <Paywall product={{ kind: "pro" }}>
            <p>the pro course</p>
        </Paywall>
    </Harness>
);

async function signIn() {
    fireEvent.click(screen.getByText("sign in"));
    await waitFor(() =>
        expect(billing.requests.some(request => request.path === "/v1/billing/entitlements")).toBe(true),
    );
}

beforeEach(() => {
    server = createMockServer();
    server.users.set("ada", { password: PASSWORD, levels: {} });
    billing = {
        enabled: true,
        earlyBird: true,
        email: null,
        verified: false,
        hasPassword: true,
        entitlements: [],
        checkoutError: null,
        requests: [],
    };
    window.history.replaceState(null, "", "/");
});

describe("Paywall", () => {
    it("offers the course and the Hub-Pass with their prices, and asks a visitor to sign in", async () => {
        render(proPaywall);
        expect(await screen.findByText("€12")).toBeInTheDocument();
        expect(screen.getByText("SQL Mastery pro course")).toBeInTheDocument();
        expect(screen.getByText("€19")).toBeInTheDocument();
        expect(screen.getByText("€29").tagName).toBe("S");
        expect(screen.getByText("Early bird")).toBeInTheDocument();
        expect(screen.queryByText("the pro course")).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Sign in to buy" }));
        expect(await screen.findByRole("dialog")).toBeInTheDocument();
    });

    it("shows the content to an account that owns it, through the Hub-Pass too", async () => {
        billing.entitlements = [{ sku: "hub-pass", expiresAt: null }];
        render(proPaywall);
        await signIn();
        expect(await screen.findByText("the pro course")).toBeInTheDocument();
        expect(screen.queryByText("€12")).toBeNull();
    });

    it("does not count an expired teacher plan", async () => {
        billing.entitlements = [{ sku: "teacher", expiresAt: "2020-01-01T00:00:00.000Z" }];
        render(proPaywall);
        await signIn();
        expect(await screen.findByText("€12")).toBeInTheDocument();
        expect(screen.queryByText("the pro course")).toBeNull();
    });

    it("says buying is off when the Worker has no Stripe yet", async () => {
        billing.enabled = false;
        render(proPaywall);
        expect(await screen.findByText("Buying is not available yet.")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /Choose/ })).toBeNull();
    });

    it("needs a confirmed email, then the password, before it opens Checkout", async () => {
        render(proPaywall);
        await signIn();
        fireEvent.click(await screen.findByRole("button", { name: "Choose: Hub-Pass" }));

        expect(await screen.findByText("Add your email first")).toBeInTheDocument();
        fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@example.test" } });
        fireEvent.change(screen.getByLabelText("Current password"), { target: { value: PASSWORD } });
        fireEvent.click(screen.getByRole("button", { name: "Save email" }));
        expect(await screen.findByText(/Open the link we sent to ada@example.test/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "I have confirmed it" }));
        expect(await screen.findByText(/Not confirmed yet\. Open the link in the mail first\./)).toBeInTheDocument();

        billing.verified = true;
        fireEvent.click(screen.getByRole("button", { name: "I have confirmed it" }));
        expect(await screen.findByText("Confirm it is you")).toBeInTheDocument();
        const pay = screen.getByRole("button", { name: "Continue to payment" });
        expect(pay).toBeDisabled();
        fireEvent.change(screen.getByLabelText("Current password"), { target: { value: PASSWORD } });
        await act(async () => fireEvent.click(pay));

        const checkout = billing.requests.find(request => request.path === "/v1/billing/checkout");
        expect(checkout?.body).toMatchObject({ sku: "hub-pass", password: PASSWORD });
        expect(String(checkout?.body.returnTo)).toMatch(/^http:\/\/localhost/);
    });

    it("goes straight to the password with a confirmed email, and shows the Worker's refusal", async () => {
        billing.email = "ada@example.test";
        billing.verified = true;
        billing.checkoutError = "already_owned";
        render(proPaywall);
        await signIn();
        fireEvent.click(await screen.findByRole("button", { name: "Choose: SQL Mastery pro course" }));
        fireEvent.change(await screen.findByLabelText("Current password"), { target: { value: PASSWORD } });
        fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
        expect(await screen.findByText("You already own this.")).toBeInTheDocument();
        expect(billing.requests.find(request => request.path === "/v1/billing/checkout")?.body).toMatchObject({
            sku: "pro:sql",
        });
    });

    it("asks a Google-only account for no password", async () => {
        billing.email = "ada@example.test";
        billing.verified = true;
        billing.hasPassword = false;
        render(proPaywall);
        await signIn();
        fireEvent.click(await screen.findByRole("button", { name: "Choose: Hub-Pass" }));
        expect(await screen.findByText("You pay on Stripe's secure page.")).toBeInTheDocument();
        expect(screen.queryByLabelText("Current password")).toBeNull();
        expect(screen.getByRole("button", { name: "Continue to payment" })).toBeEnabled();
    });

    it("says so when the learner comes back from a cancelled payment", async () => {
        window.history.replaceState(null, "", "/learn#mastery-purchase=cancelled");
        render(proPaywall);
        expect(await screen.findByText("Payment cancelled. Nothing was charged.")).toBeInTheDocument();
        expect(window.location.hash).toBe("");
    });

    it("offers a certificate for a course", async () => {
        render(
            <Harness>
                <Paywall product={{ kind: "cert", course: "sql-pro" }} />
            </Harness>,
        );
        expect(await screen.findByText("Get a verified certificate")).toBeInTheDocument();
        expect(screen.getByText("€6")).toBeInTheDocument();
    });
});

describe("AccountSecurity", () => {
    it("restores purchases and says how many came back", async () => {
        render(
            <Harness>
                <AccountSecurity />
            </Harness>,
        );
        await signIn();
        fireEvent.click(await screen.findByRole("button", { name: "Restore purchases" }));
        expect(await screen.findByText("Restored purchases: 1.")).toBeInTheDocument();
    });

    it("asks for the current password before it changes the email", async () => {
        render(
            <Harness>
                <AccountSecurity />
            </Harness>,
        );
        await signIn();
        const field = await screen.findByRole("textbox", { name: "Email" });
        fireEvent.change(field, { target: { value: "ada@example.test" } });
        const save = screen.getByRole("button", { name: "Save email" });
        expect(save).toBeDisabled();
        fireEvent.change(screen.getByLabelText("Current password"), { target: { value: PASSWORD } });
        fireEvent.click(save);
        expect(await screen.findByText("We sent a confirmation link to ada@example.test.")).toBeInTheDocument();
        expect(billing.email).toBe("ada@example.test");
    });
});
