import { describe, expect, it, vi } from "vitest";

import { createBillingClient, formatPrice, readReturnSignal, takeReturnSignal } from "../src/billing";

function recorder(respond: (path: string, init: RequestInit) => Response | Promise<Response>) {
    const calls: { path: string; method: string; headers: Record<string, string>; body: unknown }[] = [];
    const fetch = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const url = new URL(String(input));
        calls.push({
            path: url.pathname + url.search,
            method: init.method ?? "GET",
            headers: (init.headers ?? {}) as Record<string, string>,
            body: init.body ? JSON.parse(String(init.body)) : undefined,
        });
        return respond(url.pathname, init);
    }) as unknown as typeof globalThis.fetch;
    return { fetch, calls };
}

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("createBillingClient", () => {
    it("is off without a base URL and asks nothing", async () => {
        const { fetch, calls } = recorder(() => json({}));
        const client = createBillingClient({ baseUrl: "", fetch });
        expect(client.enabled).toBe(false);
        expect(await client.catalog()).toMatchObject({ ok: false, code: "accounts_disabled" });
        expect(calls).toEqual([]);
    });

    it("sends the token, the body and the right method to each route", async () => {
        const { fetch, calls } = recorder(() => json({ url: "https://checkout.stripe.test/x" }));
        const client = createBillingClient({ baseUrl: "https://api.test/", fetch });
        await client.checkout("tok", "pro", "https://sql.test/learn");
        await client.setEmail("tok", "a@b.test", "pw");
        await client.startOAuth("github", "https://sql.test/", { bind: "b", link: true, token: "tok" });
        await client.receipt("tok", "cs_1&x");
        expect(calls).toEqual([
            {
                path: "/v1/billing/checkout",
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: "Bearer tok" },
                body: { sku: "pro", returnTo: "https://sql.test/learn" },
            },
            {
                path: "/v1/account/email",
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: "Bearer tok" },
                body: { email: "a@b.test", password: "pw" },
            },
            {
                path: "/v1/auth/github/start",
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: "Bearer tok" },
                body: { returnTo: "https://sql.test/", bind: "b", link: true },
            },
            {
                path: "/v1/billing/receipt?id=cs_1%26x",
                method: "GET",
                headers: { Authorization: "Bearer tok" },
                body: undefined,
            },
        ]);
    });

    it("turns error answers and network failures into results", async () => {
        let mode: "error" | "rate" | "throw" = "error";
        const { fetch } = recorder(() => {
            if (mode === "throw") throw new TypeError("offline");
            return mode === "rate" ? json({ error: "rate_limited" }, 429) : json({ error: "already_owned" }, 409);
        });
        const client = createBillingClient({ baseUrl: "https://api.test", fetch });
        expect(await client.checkout("t", "pro", "")).toEqual({
            ok: false,
            code: "already_owned",
            status: 409,
            retryable: false,
        });
        mode = "rate";
        expect(await client.portal("t", "")).toMatchObject({ ok: false, code: "rate_limited", retryable: true });
        mode = "throw";
        expect(await client.catalog()).toEqual({ ok: false, code: "network_error", status: 0, retryable: true });
    });

    it("cleans the entitlement list it is given", async () => {
        const { fetch } = recorder(() =>
            json({ entitlements: [{ sku: "hub-pass", expiresAt: null }, { sku: 1 }, "x"] }),
        );
        const client = createBillingClient({ baseUrl: "https://api.test", fetch });
        expect(await client.entitlements("t")).toEqual({
            ok: true,
            entitlements: [{ sku: "hub-pass", expiresAt: null }],
        });
    });

    it("accepts a sign-in code only for a well-formed session", async () => {
        let body: unknown = { token: "s", username: "ada", expiresAt: "2030-01-01T00:00:00.000Z", role: "teacher" };
        const { fetch } = recorder(() => json(body));
        const client = createBillingClient({ baseUrl: "https://api.test", fetch });
        expect(await client.exchangeOAuthCode("c", "b")).toEqual({
            ok: true,
            token: "s",
            username: "ada",
            expiresAt: "2030-01-01T00:00:00.000Z",
            role: "teacher",
        });
        body = { token: 5 };
        expect(await client.exchangeOAuthCode("c", "b")).toMatchObject({ ok: false, code: "bad_response" });
    });
});

describe("return signals", () => {
    it("reads what the Worker put in the fragment and nothing else", () => {
        expect(readReturnSignal("#mastery-login=abcdefghijklmnop")).toEqual({
            kind: "login",
            code: "abcdefghijklmnop",
        });
        expect(readReturnSignal("#mastery-login=short")).toBeNull();
        expect(readReturnSignal("#mastery-login=<script>alert(1)</script>xxxxxxxx")).toBeNull();
        expect(readReturnSignal("#mastery-link=abcdefghijklmnop")).toEqual({
            kind: "link",
            code: "abcdefghijklmnop",
        });
        expect(readReturnSignal("#mastery-auth-error=email_in_use")).toEqual({
            kind: "auth-error",
            code: "email_in_use",
        });
        expect(readReturnSignal("#mastery-auth-error=Bad Code")).toBeNull();
        expect(readReturnSignal("#mastery-purchase=done")).toEqual({ kind: "purchase", outcome: "done" });
        expect(readReturnSignal("#mastery-purchase=maybe")).toBeNull();
        expect(readReturnSignal("#level-3")).toBeNull();
        expect(readReturnSignal("")).toBeNull();
    });

    it("takes the signal out of the address bar once read", () => {
        window.history.replaceState(null, "", "/learn?x=1#mastery-purchase=cancelled");
        expect(takeReturnSignal()).toEqual({ kind: "purchase", outcome: "cancelled" });
        expect(window.location.hash).toBe("");
        expect(window.location.search).toBe("?x=1");
        expect(takeReturnSignal()).toBeNull();
    });
});

describe("formatPrice", () => {
    it("writes whole euros without cents and in the person's language", () => {
        expect(formatPrice(1200, "eur", "en")).toBe("€12");
        expect(formatPrice(1950, "eur", "en")).toBe("€19.50");
        expect(formatPrice(1200, "eur", "de").replace(/\s/g, " ")).toBe("12 €");
    });
});
