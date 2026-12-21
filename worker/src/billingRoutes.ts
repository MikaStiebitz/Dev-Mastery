/**
 * Buying things: Stripe Checkout, the webhook that fulfils it, receipts and restoring purchases.
 *
 *   GET  /v1/billing/catalog        public: what is on sale, at what price
 *   GET  /v1/billing/entitlements   what this account holds
 *   POST /v1/billing/checkout       open a Checkout Session for Pro; a signed-in account is enough
 *   POST /v1/billing/portal         Stripe's customer portal: invoices, receipts, payment methods
 *   POST /v1/billing/restore        ask Stripe again and grant whatever was paid and is missing
 *   GET  /v1/billing/purchases      this account's paid and refunded purchases
 *   GET  /v1/billing/receipt        the Stripe receipt of one purchase
 *   POST /v1/billing/webhook        Stripe's events, signature-checked
 *
 * Nothing is granted on the client's word. The success page the browser returns to grants nothing;
 * only a signed webhook or a restore, both of which read the session from Stripe itself, move a
 * purchase to 'paid', and only that move writes an entitlement (`fulfilmentStatements`).
 */

import { type Authed } from "./authCore";
import { hasAccess, offerFor, parseSku, publicCatalog, skuId } from "./billing";
import { proThanksMail, requestLanguage, sendMail, type MailLanguage } from "./mail";
import { safeReturnTo } from "./googleAuth";
import { errorResponse, json, nowSeconds, readJson } from "./http";
import { billingGate } from "./ratelimit";
import {
    createStripeClient,
    verifyStripeSignature,
    type CheckoutSession,
    type StripeClient,
    type StripeEvent,
} from "./stripe";
import type { Env } from "./types";
import * as accounts from "./accountDb";

/** Webhook bodies are small JSON; anything far larger is not from Stripe. */
const MAX_WEBHOOK_BYTES = 256 * 1024;
/** Stripe's minimum lifetime for a Checkout Session. */
const CHECKOUT_TTL_SECONDS = 30 * 60;

type StripeFactory = (secretKey: string) => StripeClient;
let stripeFactory: StripeFactory = secretKey => createStripeClient(secretKey);

/** For tests: replace how the Stripe client is made. Returns a function that restores the default. */
export function setStripeFactoryForTests(factory: StripeFactory): () => void {
    const previous = stripeFactory;
    stripeFactory = factory;
    return () => {
        stripeFactory = previous;
    };
}

/**
 * Whether this Worker may sell with the configured key. A test-mode key (sk_test_, rk_test_) only
 * counts where `STRIPE_ALLOW_TEST_MODE` is "true" (wrangler dev, a staging Worker): in production a
 * sandbox key would let anyone "buy" Pro with Stripe's test card, so there the shop stays closed.
 */
export function billingKey(env: Env): string | null {
    const key = env.STRIPE_SECRET_KEY?.trim() ?? "";
    if (/^(sk|rk)_live_/.test(key)) return key;
    if (/^(sk|rk)_test_/.test(key) && env.STRIPE_ALLOW_TEST_MODE === "true") return key;
    return null;
}

function stripeFor(env: Env): StripeClient | null {
    const key = billingKey(env);
    return key ? stripeFactory(key) : null;
}

function rateLimited(request: Request, env: Env, retryAfter: number): Response {
    return errorResponse("rate_limited", 429, request, env, { "Retry-After": String(retryAfter) });
}

function withFragment(url: string, fragment: string): string {
    return `${url}#${fragment}`;
}

async function handleCatalog(request: Request, env: Env): Promise<Response> {
    return json(
        {
            ...publicCatalog({ earlyBirdUntil: env.PRO_EARLY_BIRD_UNTIL, now: Date.now() }),
            enabled: billingKey(env) !== null,
        },
        200,
        request,
        env,
    );
}

async function handleEntitlements(request: Request, env: Env, auth: Authed): Promise<Response> {
    return json({ entitlements: await accounts.listEntitlements(env.DB, auth.session.userId) }, 200, request, env);
}

async function handleCheckout(request: Request, env: Env, auth: Authed): Promise<Response> {
    const stripe = stripeFor(env);
    if (!stripe) return errorResponse("billing_unavailable", 503, request, env);
    const gate = await billingGate(env, auth.session.userId);
    if (!gate.ok) return rateLimited(request, env, gate.retryAfter);

    const body = await readJson(request);
    if (typeof body !== "object" || body === null) return errorResponse("malformed", 400, request, env);
    const { sku: rawSku, returnTo: rawReturn } = body as { sku?: unknown; returnTo?: unknown };
    const sku = parseSku(rawSku);
    if (!sku) return errorResponse("unknown_product", 400, request, env);
    const returnTo = safeReturnTo(request, env, rawReturn);
    if (!returnTo) return errorResponse("invalid_return_to", 400, request, env);

    const account = await accounts.findAccount(env.DB, auth.session.userId);
    if (!account) return errorResponse("unauthorized", 401, request, env);
    // No password and no confirmed address first: paying needs a card the buyer holds, so a stolen
    // session buys nothing for anyone, and Stripe asks for the address the receipt goes to. A
    // confirmed address of the account is filled in for them.
    const verifiedEmail = account.email && account.email_verified_at > 0 ? account.email : null;

    const id = skuId(sku);
    const held = await accounts.listEntitlements(env.DB, account.id);
    // Pro holds for good: buying it twice would only take money for nothing.
    if (hasAccess(held, id, Date.now())) return errorResponse("already_owned", 409, request, env);

    const offer = offerFor(sku, { earlyBirdUntil: env.PRO_EARLY_BIRD_UNTIL, now: Date.now() });
    const managed = env.STRIPE_MANAGED_PAYMENTS === "true";
    // The language the thank-you mail is written in: the one this request came in.
    const metadata = { user_id: String(account.id), sku: id, lang: requestLanguage(request) };
    // The Dev Mastery mark: next to the product and as the icon of the checkout page.
    const logo = `${(env.HUB_URL || "https://devmastery.org").replace(/\/$/, "")}/logo-512.png`;
    const session = {
        mode: "payment",
        line_items: [
            {
                quantity: 1,
                price_data: {
                    currency: offer.currency,
                    unit_amount: offer.amount,
                    // The price a learner sees is the price they pay; VAT comes out of it.
                    tax_behavior: "inclusive",
                    product_data: {
                        name: offer.name,
                        description: offer.description,
                        tax_code: offer.taxCode,
                        images: [logo],
                        metadata: { sku: id },
                    },
                },
            },
        ],
        client_reference_id: String(account.id),
        metadata,
        payment_intent_data: { metadata },
        ...(account.stripe_customer_id
            ? { customer: account.stripe_customer_id }
            : { ...(verifiedEmail ? { customer_email: verifiedEmail } : {}), customer_creation: "always" }),
        // Managed Payments issues its own invoices and receipts; plain Stripe needs asking for one.
        ...(managed ? { managed_payments: { enabled: true } } : { invoice_creation: { enabled: true } }),
        success_url: withFragment(returnTo, "mastery-purchase=done"),
        cancel_url: withFragment(returnTo, "mastery-purchase=cancelled"),
        expires_at: nowSeconds() + CHECKOUT_TTL_SECONDS + 60,
        locale: "auto",
    };
    let created = await stripe.post<CheckoutSession>("/v1/checkout/sessions", {
        ...session,
        branding_settings: checkoutBranding(logo),
    });
    // The look must never cost a sale: should Stripe refuse it, open the plain checkout instead.
    if (!created.ok && created.status === 400) {
        created = await stripe.post<CheckoutSession>("/v1/checkout/sessions", session);
    }
    if (!created.ok || !created.value.url) return errorResponse("checkout_failed", 502, request, env);

    await accounts.recordOpenPurchase(env.DB, {
        sessionId: created.value.id,
        userId: account.id,
        sku: id,
        amount: offer.amount,
        currency: offer.currency,
    });
    return json({ url: created.value.url }, 200, request, env);
}

/** Stripe's hosted checkout in Dev Mastery's colours (apps/hub/src/styles/theme.css). */
function checkoutBranding(logo: string) {
    return {
        // The seller stays in the name: Mikkon Studios sells Dev Mastery.
        display_name: "Dev Mastery · Mikkon Studios",
        background_color: "#0d0911",
        button_color: "#b7f652",
        border_style: "rounded",
        font_family: "inter",
        icon: { type: "url", url: logo },
    };
}

async function handlePortal(request: Request, env: Env, auth: Authed): Promise<Response> {
    const stripe = stripeFor(env);
    if (!stripe) return errorResponse("billing_unavailable", 503, request, env);
    const gate = await billingGate(env, auth.session.userId);
    if (!gate.ok) return rateLimited(request, env, gate.retryAfter);

    const body = await readJson(request);
    const returnTo = safeReturnTo(request, env, (body as { returnTo?: unknown } | null)?.returnTo);
    if (!returnTo) return errorResponse("invalid_return_to", 400, request, env);
    const account = await accounts.findAccount(env.DB, auth.session.userId);
    if (!account) return errorResponse("unauthorized", 401, request, env);
    if (!account.stripe_customer_id) return errorResponse("no_purchases", 404, request, env);

    const portal = await stripe.post<{ url?: string }>("/v1/billing_portal/sessions", {
        customer: account.stripe_customer_id,
        return_url: returnTo,
    });
    if (!portal.ok || !portal.value.url) return errorResponse("portal_unavailable", 502, request, env);
    return json({ url: portal.value.url }, 200, request, env);
}

interface ParsedSession {
    session: CheckoutSession;
    userId: number;
    sku: string;
}

/** The parts of a paid session this Worker opened, or null for anything else. */
function readPaidSession(session: CheckoutSession): ParsedSession | null {
    if (session.object !== "checkout.session" || session.mode !== "payment") return null;
    if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return null;
    const sku = parseSku(session.metadata?.sku);
    const userId = Number(session.client_reference_id ?? session.metadata?.user_id);
    if (!sku || !Number.isSafeInteger(userId) || userId <= 0) return null;
    return { session, userId, sku: skuId(sku) };
}

function fulfilment(env: Env, parsed: ParsedSession, userId = parsed.userId) {
    const sku = parseSku(parsed.sku)!;
    const offer = offerFor(sku, { earlyBirdUntil: env.PRO_EARLY_BIRD_UNTIL, now: Date.now() });
    return accounts.fulfilmentStatements(env.DB, {
        sessionId: parsed.session.id,
        userId,
        sku: parsed.sku,
        amount: parsed.session.amount_total ?? offer.amount,
        currency: parsed.session.currency ?? offer.currency,
        paymentIntentId: parsed.session.payment_intent,
        customerId: parsed.session.customer,
        duration: offer.duration,
    });
}

async function sessionsOf(stripe: StripeClient, customer: string): Promise<CheckoutSession[]> {
    const listed = await stripe.get<{ data?: CheckoutSession[] }>("/v1/checkout/sessions", {
        customer,
        status: "complete",
        limit: 100,
    });
    return listed.ok && Array.isArray(listed.value.data) ? listed.value.data : [];
}

/**
 * Restore purchases: read this account's completed sessions from Stripe and fulfil every paid one
 * that is missing here (a webhook that never arrived, a Worker that was down).
 *
 * With a verified address it also looks for sessions of the same address whose account no longer
 * exists, so someone who deleted their account and made a new one keeps what they paid for. A
 * session of another account that still exists is never moved: verified addresses are unique, so
 * that would be a different person's purchase.
 */
async function handleRestore(request: Request, env: Env, auth: Authed): Promise<Response> {
    const stripe = stripeFor(env);
    if (!stripe) return errorResponse("billing_unavailable", 503, request, env);
    const gate = await billingGate(env, auth.session.userId);
    if (!gate.ok) return rateLimited(request, env, gate.retryAfter);

    const account = await accounts.findAccount(env.DB, auth.session.userId);
    if (!account) return errorResponse("unauthorized", 401, request, env);
    const verifiedEmail = account.email && account.email_verified_at > 0 ? account.email : null;

    const customers = new Set<string>();
    if (account.stripe_customer_id) customers.add(account.stripe_customer_id);
    if (verifiedEmail) {
        const found = await stripe.get<{ data?: { id: string }[] }>("/v1/customers", {
            email: verifiedEmail,
            limit: 10,
        });
        if (found.ok) for (const customer of found.value.data ?? []) customers.add(customer.id);
    }

    let restored = 0;
    for (const customer of customers) {
        for (const session of await sessionsOf(stripe, customer)) {
            const parsed = readPaidSession(session);
            if (!parsed) continue;
            if (parsed.userId !== account.id) {
                const sameAddress =
                    verifiedEmail !== null && session.customer_details?.email?.toLowerCase() === verifiedEmail;
                const previousOwner = await accounts.findAccount(env.DB, parsed.userId);
                if (!sameAddress || previousOwner) continue;
                // The purchase of a deleted account: hand its row to this one, then fulfil it here.
                await env.DB.prepare(
                    `UPDATE purchases SET user_id = ?1, status = 'open'
                      WHERE session_id = ?2 AND user_id IS NULL AND status = 'paid'`,
                )
                    .bind(account.id, session.id)
                    .run();
            }
            const before = await accounts.findPurchase(env.DB, session.id);
            if (before && before.status !== "open") continue;
            if (before && before.user_id !== account.id) continue;
            await env.DB.batch(fulfilment(env, parsed, account.id));
            restored += 1;
        }
    }

    return json({ restored, entitlements: await accounts.listEntitlements(env.DB, account.id) }, 200, request, env);
}

async function handlePurchases(request: Request, env: Env, auth: Authed): Promise<Response> {
    const rows = await accounts.listPurchases(env.DB, auth.session.userId);
    return json(
        {
            purchases: rows.map(row => ({
                id: row.session_id,
                sku: row.sku,
                amount: row.amount,
                currency: row.currency,
                status: row.status,
                paidAt: row.paid_at === null ? null : new Date(row.paid_at * 1000).toISOString(),
            })),
        },
        200,
        request,
        env,
    );
}

async function handleReceipt(request: Request, env: Env, auth: Authed, url: URL): Promise<Response> {
    const stripe = stripeFor(env);
    if (!stripe) return errorResponse("billing_unavailable", 503, request, env);
    const gate = await billingGate(env, auth.session.userId);
    if (!gate.ok) return rateLimited(request, env, gate.retryAfter);

    const sessionId = url.searchParams.get("id") ?? "";
    if (!/^cs_[A-Za-z0-9_]{1,200}$/.test(sessionId)) return errorResponse("not_found", 404, request, env);
    const purchase = await accounts.findPurchase(env.DB, sessionId);
    if (!purchase || purchase.user_id !== auth.session.userId || !purchase.payment_intent_id) {
        return errorResponse("not_found", 404, request, env);
    }
    const intent = await stripe.get<{ latest_charge?: { receipt_url?: string | null } | null }>(
        `/v1/payment_intents/${encodeURIComponent(purchase.payment_intent_id)}`,
        { expand: ["latest_charge"] },
    );
    const receipt = intent.ok ? intent.value.latest_charge?.receipt_url : null;
    if (!receipt) return errorResponse("receipt_unavailable", 502, request, env);
    return json({ url: receipt }, 200, request, env);
}

/**
 * Stripe's events. Answers 2xx to everything it has checked, handled or not, so Stripe stops
 * retrying; answers 400 to anything unsigned, so a forgery gets nothing.
 */
async function handleWebhook(request: Request, env: Env): Promise<Response> {
    const plain = (status: number, body = "") =>
        new Response(body, {
            status,
            headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        });

    if (!env.STRIPE_WEBHOOK_SECRET) return plain(503, "not configured");
    const declared = Number(request.headers.get("Content-Length") ?? "0");
    if (declared > MAX_WEBHOOK_BYTES) return plain(413);
    const payload = await request.text();
    if (payload.length > MAX_WEBHOOK_BYTES) return plain(413);

    const signed = await verifyStripeSignature(
        payload,
        request.headers.get("Stripe-Signature"),
        env.STRIPE_WEBHOOK_SECRET,
        nowSeconds(),
    );
    if (!signed) return plain(400, "bad signature");

    let event: StripeEvent;
    try {
        event = JSON.parse(payload) as StripeEvent;
    } catch {
        return plain(400, "bad payload");
    }
    if (typeof event.id !== "string" || typeof event.type !== "string" || !event.data?.object)
        return plain(400, "bad payload");
    // A sandbox event never grants anything where test mode is not allowed, signed or not.
    if (event.livemode !== true && env.STRIPE_ALLOW_TEST_MODE !== "true") return plain(200, "ignored test event");
    if (await accounts.eventSeen(env.DB, event.id)) return plain(200, "duplicate");

    const record = accounts.recordEventStatement(env.DB, event.id, event.type);
    const object = event.data.object;

    switch (event.type) {
        case "checkout.session.completed":
        case "checkout.session.async_payment_succeeded": {
            const parsed = readPaidSession(object as unknown as CheckoutSession);
            // Completed but not yet paid (a bank transfer): the async event will bring it.
            const before = parsed ? await accounts.findPurchase(env.DB, parsed.session.id) : null;
            await env.DB.batch(parsed ? [...fulfilment(env, parsed), record] : [record]);
            // A thank-you once, for the purchase this event just turned into Pro. Stripe sends the
            // receipt itself; this only says what Pro unlocks and where.
            if (parsed && (!before || before.status === "open")) await thankBuyer(env, parsed);
            break;
        }
        case "checkout.session.expired":
        case "checkout.session.async_payment_failed": {
            const id = typeof object.id === "string" ? object.id : "";
            await env.DB.batch([
                env.DB.prepare(
                    "UPDATE purchases SET status = 'expired' WHERE session_id = ?1 AND status = 'open'",
                ).bind(id),
                record,
            ]);
            break;
        }
        case "charge.refunded":
        case "charge.dispute.created": {
            const intent = typeof object.payment_intent === "string" ? object.payment_intent : null;
            // A partial refund is a goodwill gesture, not a return: what was bought stays.
            const full = event.type === "charge.dispute.created" || object.refunded === true;
            await env.DB.batch(intent && full ? [...accounts.revocationStatements(env.DB, intent), record] : [record]);
            break;
        }
        default:
            await env.DB.batch([record]);
    }
    return plain(200, "ok");
}

/** The language a buyer read the checkout page in, as far as Stripe says. */
function sessionLanguage(session: CheckoutSession): MailLanguage {
    return session.metadata?.lang === "de" ? "de" : "en";
}

async function thankBuyer(env: Env, parsed: ParsedSession): Promise<void> {
    const to = parsed.session.customer_details?.email;
    if (!to) return;
    const account = await accounts.findAccount(env.DB, parsed.userId);
    if (!account) return;
    await sendMail(env, to, proThanksMail(sessionLanguage(parsed.session), account.username, env.HUB_URL));
}

/** Routes that need no session. Null when not one of them. */
export function routePublicBilling(request: Request, env: Env, path: string, method: string) {
    if (path === "/v1/billing/catalog" && method === "GET") return handleCatalog(request, env);
    if (path === "/v1/billing/webhook" && method === "POST") return handleWebhook(request, env);
    return null;
}

export function routeBilling(request: Request, env: Env, auth: Authed, path: string, method: string, url: URL) {
    if (path === "/v1/billing/entitlements" && method === "GET") return handleEntitlements(request, env, auth);
    if (path === "/v1/billing/checkout" && method === "POST") return handleCheckout(request, env, auth);
    if (path === "/v1/billing/portal" && method === "POST") return handlePortal(request, env, auth);
    if (path === "/v1/billing/restore" && method === "POST") return handleRestore(request, env, auth);
    if (path === "/v1/billing/purchases" && method === "GET") return handlePurchases(request, env, auth);
    if (path === "/v1/billing/receipt" && method === "GET") return handleReceipt(request, env, auth, url);
    return null;
}
