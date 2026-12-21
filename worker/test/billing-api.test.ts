import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { setStripeFactoryForTests } from "../src/billingRoutes";
import { PRICE_PRO } from "../src/billing";
import { hmacSha256, type CheckoutSession, type StripeClient } from "../src/stripe";
import type { Env } from "../src/types";
import {
    PASSWORD,
    baseEnv,
    call,
    count,
    mailbox,
    openDatabase,
    register,
    tokenFromMail,
    type Account,
} from "./harness";

/**
 * Buying, end to end, against a fake Stripe. The properties that matter: nothing is granted on the
 * client's word or without a valid signature, a redelivered or raced fulfilment grants once, a
 * refund takes back exactly what it paid for, and restore finds what a lost webhook missed.
 */

const sqlite = await openDatabase();
const WEBHOOK_SECRET = "whsec_test_billing";
const RETURN_TO = "https://devmastery.org/sql/";

interface FakeStripe {
    posts: { path: string; body: Record<string, unknown> }[];
    gets: { path: string; query?: Record<string, unknown> }[];
    sessions: CheckoutSession[];
    customersByEmail: Record<string, string[]>;
    fail: boolean;
    refuseBranding?: boolean;
}

function fakeStripe(state: FakeStripe): StripeClient {
    let next = 0;
    return {
        async post<T>(path: string, body: Record<string, unknown>) {
            state.posts.push({ path, body });
            if (state.fail) return { ok: false as const, status: 500, code: "api_error" };
            if (state.refuseBranding && body.branding_settings)
                return { ok: false as const, status: 400, code: "parameter_unknown" };
            if (path === "/v1/checkout/sessions") {
                next += 1;
                return {
                    ok: true as const,
                    value: { id: `cs_test_${next}`, url: `https://checkout.stripe.test/${next}` } as T,
                };
            }
            if (path === "/v1/billing_portal/sessions")
                return { ok: true as const, value: { url: "https://billing.stripe.test/p" } as T };
            return { ok: false as const, status: 404, code: "resource_missing" };
        },
        async get<T>(path: string, query?: Record<string, unknown>) {
            state.gets.push({ path, query });
            if (path === "/v1/customers") {
                const ids = state.customersByEmail[String(query?.email)] ?? [];
                return { ok: true as const, value: { data: ids.map(id => ({ id })) } as T };
            }
            if (path === "/v1/checkout/sessions") {
                return {
                    ok: true as const,
                    value: { data: state.sessions.filter(s => s.customer === query?.customer) } as T,
                };
            }
            if (path.startsWith("/v1/payment_intents/")) {
                return {
                    ok: true as const,
                    value: { latest_charge: { receipt_url: "https://pay.stripe.test/receipt" } } as T,
                };
            }
            return { ok: false as const, status: 404, code: "resource_missing" };
        },
    };
}

function paidSession(id: string, userId: number, sku: string, extra: Partial<CheckoutSession> = {}): CheckoutSession {
    return {
        id,
        object: "checkout.session",
        mode: "payment",
        status: "complete",
        payment_status: "paid",
        client_reference_id: String(userId),
        customer: "cus_1",
        customer_details: { email: "ada@example.org" },
        payment_intent: `pi_${id}`,
        amount_total: PRICE_PRO,
        currency: "eur",
        metadata: { user_id: String(userId), sku },
        ...extra,
    };
}

async function signed(event: unknown, secret = WEBHOOK_SECRET, at = Math.floor(Date.now() / 1000)) {
    const payload = JSON.stringify(event);
    const bytes = await hmacSha256(secret, `${at}.${payload}`);
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
    return { payload, header: `t=${at},v1=${hex}` };
}

describe.skipIf(sqlite === null)("billing", () => {
    let env: Env;
    let stripe: FakeStripe;
    let restore: () => void;
    let ada: Account;
    let ben: Account;
    let eventCounter = 0;
    let box: ReturnType<typeof mailbox>;

    beforeAll(async () => {
        box = mailbox();
        env = baseEnv(sqlite!, {
            EMAIL: box.binding,
            HUB_URL: "https://devmastery.org",
            STRIPE_SECRET_KEY: "sk_test_x",
            STRIPE_ALLOW_TEST_MODE: "true",
            STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
            STRIPE_MANAGED_PAYMENTS: "true",
        });
        restore = setStripeFactoryForTests(() => fakeStripe(stripe));
        stripe = { posts: [], gets: [], sessions: [], customersByEmail: {}, fail: false };
        ada = await register(env, sqlite!, "ada_buys");
        ben = await register(env, sqlite!, "ben_buys");
        // Ada verifies her address the real way, once.
        await call("POST", "/v1/account/email", {
            env,
            token: ada.token,
            body: { email: "ada@example.org", password: PASSWORD },
        });
        await call("POST", "/v1/auth/email/verify", { env, body: { token: tokenFromMail(box.sent[0]) } });
    }, 30_000);

    afterAll(() => restore());

    beforeEach(() => {
        sqlite!.exec(`DELETE FROM entitlements; DELETE FROM purchases; DELETE FROM stripe_events;
                      UPDATE users SET stripe_customer_id = NULL;`);
        stripe = { posts: [], gets: [], sessions: [], customersByEmail: {}, fail: false };
    });

    const checkout = (account: Account, sku = "pro") =>
        call("POST", "/v1/billing/checkout", {
            env,
            token: account.token,
            body: { sku, returnTo: RETURN_TO },
        });
    const entitlements = async (account: Account) =>
        (await call("GET", "/v1/billing/entitlements", { env, token: account.token })).body.entitlements as {
            sku: string;
            expiresAt: string | null;
        }[];

    async function deliver(type: string, object: unknown, id = `evt_${++eventCounter}`) {
        const { payload, header } = await signed({ id, type, data: { object } });
        return call("POST", "/v1/billing/webhook", { env, raw: payload, headers: { "Stripe-Signature": header } });
    }

    it("publishes the catalogue without a session", async () => {
        const reply = await call("GET", "/v1/billing/catalog", { env });
        expect(reply.status).toBe(200);
        expect(reply.body).toMatchObject({
            enabled: true,
            currency: "eur",
            pro: { amount: 1500, regularAmount: 1500, earlyBird: false, earlyBirdUntil: null },
        });
    });

    describe("checkout", () => {
        it("needs neither a password nor a confirmed address: Stripe asks for the address itself", async () => {
            const reply = await checkout(ben);
            expect(reply.status).toBe(200);
            const { body } = stripe.posts[0]!;
            expect(body.customer_email).toBeUndefined();
            expect(body.customer_creation).toBe("always");
        });

        it("refuses unknown products and foreign return addresses", async () => {
            for (const sku of ["pro:sql", "hub-pass", "teacher", "cert:sql:sql-pro"]) {
                expect((await checkout(ada, sku)).body.error).toBe("unknown_product");
            }
            const foreign = await call("POST", "/v1/billing/checkout", {
                env,
                token: ada.token,
                body: { sku: "pro", returnTo: "https://evil.example/" },
            });
            expect(foreign.body.error).toBe("invalid_return_to");
        });

        it("opens a Managed Payments session priced by the server and records it as open", async () => {
            const reply = await checkout(ada, "pro");
            expect(reply.status).toBe(200);
            expect(reply.body.url).toBe("https://checkout.stripe.test/1");
            const { body } = stripe.posts[0]!;
            expect(body).toMatchObject({
                mode: "payment",
                client_reference_id: String(ada.id),
                customer_email: "ada@example.org",
                customer_creation: "always",
                managed_payments: { enabled: true },
                metadata: { user_id: String(ada.id), sku: "pro", lang: "en" },
                success_url: `${RETURN_TO}#mastery-purchase=done`,
            });
            const item = (
                body.line_items as {
                    price_data: {
                        unit_amount: number;
                        tax_behavior: string;
                        product_data: { name: string; tax_code: string };
                    };
                }[]
            )[0]!;
            expect(item.price_data.unit_amount).toBe(PRICE_PRO);
            // The listed price is the price paid: VAT is inside it, never added at checkout.
            expect(item.price_data.tax_behavior).toBe("inclusive");
            expect(item.price_data.product_data.name).toBe("Dev Mastery Pro");
            expect(item.price_data.product_data.tax_code).toBe("txcd_20060358");
            expect(
                count(sqlite!, "SELECT COUNT(*) FROM purchases WHERE status = 'open' AND user_id = ?1", ada.id),
            ).toBe(1);
            // Opening a session grants nothing.
            expect(await entitlements(ada)).toEqual([]);
        });

        it("dresses the checkout page in Dev Mastery's look, and sells without it if Stripe refuses", async () => {
            await checkout(ada, "pro");
            expect(stripe.posts[0]!.body.branding_settings).toMatchObject({
                display_name: "Dev Mastery · Mikkon Studios",
                background_color: "#0d0911",
                icon: { type: "url", url: expect.stringContaining("/logo-512.png") },
            });

            stripe.refuseBranding = true;
            stripe.posts.length = 0;
            const reply = await checkout(ben, "pro");
            expect(reply.status).toBe(200);
            expect(stripe.posts).toHaveLength(2);
            expect(stripe.posts[1]!.body.branding_settings).toBeUndefined();
        });

        it("says when Stripe fails", async () => {
            stripe.fail = true;
            expect((await checkout(ada, "pro")).status).toBe(502);
        });
    });

    describe("the webhook", () => {
        it("refuses anything without a valid signature", async () => {
            const event = {
                id: "evt_forged",
                type: "checkout.session.completed",
                data: { object: paidSession("cs_x", ada.id, "pro") },
            };
            const { payload, header } = await signed(event, "whsec_wrong");
            const forged = await call("POST", "/v1/billing/webhook", {
                env,
                raw: payload,
                headers: { "Stripe-Signature": header },
            });
            expect(forged.status).toBe(400);
            const unsigned = await call("POST", "/v1/billing/webhook", { env, raw: payload });
            expect(unsigned.status).toBe(400);
            const stale = await signed(event, WEBHOOK_SECRET, Math.floor(Date.now() / 1000) - 3600);
            expect(
                (
                    await call("POST", "/v1/billing/webhook", {
                        env,
                        raw: stale.payload,
                        headers: { "Stripe-Signature": stale.header },
                    })
                ).status,
            ).toBe(400);
            expect(await entitlements(ada)).toEqual([]);
        });

        it("grants on a paid session, once, however often it is delivered", async () => {
            await checkout(ada, "pro");
            const session = paidSession("cs_test_1", ada.id, "pro");
            expect((await deliver("checkout.session.completed", session, "evt_a")).status).toBe(200);
            expect((await deliver("checkout.session.completed", session, "evt_a")).text).toBe("duplicate");
            // A different event for the same session (the async success after completed) grants nothing more.
            expect((await deliver("checkout.session.async_payment_succeeded", session, "evt_b")).status).toBe(200);
            expect(await entitlements(ada)).toEqual([{ sku: "pro", expiresAt: null }]);
            expect(count(sqlite!, "SELECT COUNT(*) FROM purchases WHERE status = 'paid'")).toBe(1);
            // The customer Stripe created is remembered for the portal and the next purchase.
            expect(
                count(sqlite!, "SELECT COUNT(*) FROM users WHERE id = ?1 AND stripe_customer_id = 'cus_1'", ada.id),
            ).toBe(1);
        });

        it("waits for the money on a completed but unpaid session", async () => {
            await deliver(
                "checkout.session.completed",
                paidSession("cs_slow", ada.id, "pro", { payment_status: "unpaid" }),
            );
            expect(await entitlements(ada)).toEqual([]);
            await deliver("checkout.session.async_payment_succeeded", paidSession("cs_slow", ada.id, "pro"));
            expect((await entitlements(ada)).map(e => e.sku)).toEqual(["pro"]);
        });

        it("takes back exactly what a full refund paid for, and keeps it on a partial one", async () => {
            await deliver("checkout.session.completed", paidSession("cs_r1", ada.id, "pro"));
            await deliver("checkout.session.completed", paidSession("cs_r2", ben.id, "pro"));
            await deliver("charge.refunded", {
                id: "ch_1",
                payment_intent: "pi_cs_r1",
                refunded: false,
                amount_refunded: 100,
            });
            expect((await entitlements(ada)).map(e => e.sku)).toEqual(["pro"]);
            await deliver("charge.refunded", { id: "ch_1", payment_intent: "pi_cs_r1", refunded: true });
            expect(await entitlements(ada)).toEqual([]);
            expect((await entitlements(ben)).map(e => e.sku)).toEqual(["pro"]);
            await deliver("charge.dispute.created", { id: "dp_1", payment_intent: "pi_cs_r2" });
            expect(await entitlements(ben)).toEqual([]);
        });

        it("ignores sessions it did not open and survives a deleted buyer", async () => {
            await deliver("checkout.session.completed", {
                ...paidSession("cs_alien", ada.id, "pro"),
                metadata: { sku: "free-money" },
            });
            expect(await entitlements(ada)).toEqual([]);
            const reply = await deliver("checkout.session.completed", paidSession("cs_gone", 999_999, "pro"));
            expect(reply.status).toBe(200);
            expect(
                count(
                    sqlite!,
                    "SELECT COUNT(*) FROM purchases WHERE session_id = 'cs_gone' AND user_id IS NULL AND status = 'paid'",
                ),
            ).toBe(1);
        });
    });

    it("does not sell what is already owned, an old Hub-Pass grant included", async () => {
        await deliver("checkout.session.completed", paidSession("cs_p", ada.id, "pro"));
        const reply = await checkout(ada);
        expect(reply.status).toBe(409);
        expect(reply.body.error).toBe("already_owned");
        sqlite!.exec(`INSERT INTO entitlements (user_id, sku, source) VALUES (${ben.id}, 'hub-pass', 'sponsor')`);
        expect((await checkout(ben)).status).toBe(409);
    });

    it("thanks the buyer once, at the address they paid with", async () => {
        const before = box.sent.length;
        const session = paidSession("cs_thanks", ada.id, "pro", {
            customer_details: { email: "paid@example.org" },
            metadata: { user_id: String(ada.id), sku: "pro", lang: "de" },
        });
        await deliver("checkout.session.completed", session, "evt_thanks");
        await deliver("checkout.session.async_payment_succeeded", session, "evt_thanks_2");
        const mails = box.sent.slice(before);
        expect(mails).toHaveLength(1);
        expect(mails[0]).toMatchObject({ to: "paid@example.org", subject: "Dev Mastery Pro gehört dir" });
        expect(mails[0]!.text).toContain("https://devmastery.org/pro");
    });

    describe("restore", () => {
        it("fulfils a paid session whose webhook never arrived, once", async () => {
            await checkout(ada, "pro");
            sqlite!.exec(`UPDATE users SET stripe_customer_id = 'cus_1' WHERE id = ${ada.id}`);
            stripe.sessions = [
                paidSession("cs_test_1", ada.id, "pro"),
                paidSession("cs_open", ada.id, "pro", { payment_status: "unpaid" }),
            ];
            const first = await call("POST", "/v1/billing/restore", { env, token: ada.token });
            expect(first.body.restored).toBe(1);
            expect(first.body.entitlements).toEqual([{ sku: "pro", expiresAt: null }]);
            const second = await call("POST", "/v1/billing/restore", { env, token: ada.token });
            expect(second.body.restored).toBe(0);
        });

        it("brings over a deleted account's purchase by the verified address, but never a living account's", async () => {
            stripe.customersByEmail["ada@example.org"] = ["cus_old"];
            stripe.sessions = [
                paidSession("cs_deleted", 999_998, "pro", { customer: "cus_old" }),
                paidSession("cs_bens", ben.id, "pro", { customer: "cus_old" }),
            ];
            const reply = await call("POST", "/v1/billing/restore", { env, token: ada.token });
            expect(reply.body.entitlements.map((e: { sku: string }) => e.sku)).toEqual(["pro"]);
            expect(await entitlements(ben)).toEqual([]);
        });

        it("does not bring back a refunded purchase", async () => {
            await deliver("checkout.session.completed", paidSession("cs_ref", ada.id, "pro"));
            await deliver("charge.refunded", { payment_intent: "pi_cs_ref", refunded: true });
            stripe.sessions = [paidSession("cs_ref", ada.id, "pro")];
            sqlite!.exec(`UPDATE users SET stripe_customer_id = 'cus_1' WHERE id = ${ada.id}`);
            await call("POST", "/v1/billing/restore", { env, token: ada.token });
            expect(await entitlements(ada)).toEqual([]);
        });
    });

    it("lists purchases, finds a receipt and opens the portal only for the buyer", async () => {
        await deliver("checkout.session.completed", paidSession("cs_list", ada.id, "pro"));
        const list = await call("GET", "/v1/billing/purchases", { env, token: ada.token });
        expect(list.body.purchases).toHaveLength(1);
        expect(list.body.purchases[0]).toMatchObject({ id: "cs_list", sku: "pro", status: "paid", amount: 1500 });

        expect((await call("GET", "/v1/billing/receipt?id=cs_list", { env, token: ada.token })).body.url).toBe(
            "https://pay.stripe.test/receipt",
        );
        expect((await call("GET", "/v1/billing/receipt?id=cs_list", { env, token: ben.token })).status).toBe(404);

        const portal = await call("POST", "/v1/billing/portal", {
            env,
            token: ada.token,
            body: { returnTo: RETURN_TO },
        });
        expect(portal.body.url).toBe("https://billing.stripe.test/p");
        expect(
            (await call("POST", "/v1/billing/portal", { env, token: ben.token, body: { returnTo: RETURN_TO } })).status,
        ).toBe(404);
    });

    it("is off without Stripe keys", async () => {
        const off = baseEnv(sqlite!);
        expect((await call("POST", "/v1/billing/checkout", { env: off, token: ada.token, body: {} })).status).toBe(503);
        expect((await call("POST", "/v1/billing/webhook", { env: off, raw: "{}" })).status).toBe(503);
    });

    it("keeps the shop closed in production with a sandbox key, and ignores sandbox events", async () => {
        const production = baseEnv(sqlite!, {
            STRIPE_SECRET_KEY: "sk_test_x",
            STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
            STRIPE_MANAGED_PAYMENTS: "true",
        });
        const catalog = await call("GET", "/v1/billing/catalog", { env: production });
        expect((catalog.body as { enabled: boolean }).enabled).toBe(false);
        expect(
            (await call("POST", "/v1/billing/checkout", { env: production, token: ben.token, body: { sku: "pro" } }))
                .status,
        ).toBe(503);

        const event = {
            id: "evt_sandbox_in_production",
            type: "checkout.session.completed",
            livemode: false,
            data: { object: paidSession("cs_sandbox_prod", ben.id, "pro") },
        };
        const { payload, header } = await signed(event);
        const response = await call("POST", "/v1/billing/webhook", {
            env: production,
            raw: payload,
            headers: { "Stripe-Signature": header },
        });
        expect(response.status).toBe(200);
        expect(response.text).toBe("ignored test event");
        expect(await entitlements(ben)).toEqual([]);

        const live = baseEnv(sqlite!, { STRIPE_SECRET_KEY: "sk_live_x", STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET });
        const liveCatalog = await call("GET", "/v1/billing/catalog", { env: live });
        expect((liveCatalog.body as { enabled: boolean }).enabled).toBe(true);
    });

    it("rate-limits Stripe calls per account", async () => {
        const limited = baseEnv(sqlite!, {
            ...env,
            RL_BILLING_USER: { limit: async () => ({ success: false }) } as unknown as RateLimit,
        });
        expect((await call("POST", "/v1/billing/checkout", { env: limited, token: ada.token, body: {} })).status).toBe(
            429,
        );
    });

    it("deletes entitlements with the account but keeps the payment record", async () => {
        const carl = await register(env, sqlite!, "carl_buys");
        await deliver("checkout.session.completed", paidSession("cs_carl", carl.id, "pro"));
        expect(await entitlements(carl)).toHaveLength(1);
        await call("DELETE", "/v1/account", { env, token: carl.token, body: { password: PASSWORD } });
        expect(count(sqlite!, "SELECT COUNT(*) FROM entitlements WHERE user_id = ?1", carl.id)).toBe(0);
        expect(count(sqlite!, "SELECT COUNT(*) FROM purchases WHERE session_id = 'cs_carl' AND user_id IS NULL")).toBe(
            1,
        );
    });
});
