/**
 * What can be bought, what it costs and what it unlocks.
 *
 * There is one product: **Dev Mastery Pro**, a one-time purchase that holds for good. It unlocks the
 * pro parts of every app (which ones is decided per app, in each app's `app.config.ts`), the pro
 * skins in every app, the supporter perks of Git and SQL Mastery, and the supporter badge in the
 * hub. Git and SQL Mastery stay entirely free; the other apps stay free for the most part.
 *
 * Pure on purpose, like `apps.ts`: no database and no request, so every rule is unit-tested
 * directly, and `packages/account/src/entitlements.ts` repeats `covers` for the apps (a parity test
 * keeps the two equal). The routes are in `billingRoutes.ts`, the Stripe calls in `stripe.ts`.
 *
 * The price lives here, not in the Stripe dashboard: Checkout is opened with inline `price_data`, so
 * a price is reviewed in a pull request and nothing has to be clicked together per product.
 */

/** Euro cents, VAT included: Checkout sends them as tax-inclusive, so 15 € is what a learner pays. */
export const PRICE_PRO = 1500;
/** The launch price, while `PRO_EARLY_BIRD_UNTIL` lies in the future. */
export const PRICE_PRO_EARLY_BIRD = 500;
export const CURRENCY = "eur";

/**
 * The Stripe product tax code, on the list Managed Payments accepts: "on demand online courses,
 * written material".
 */
export const TAX_CODE_COURSE = "txcd_20060358";

/** The one product id. Entitlement rows, purchase rows and Checkout metadata all carry it. */
export const PRO_SKU = "pro";

/**
 * Ids granted by hand before Pro was the only product (the "Hub-Pass" of the first plan). They
 * still count as Pro so a grant made from the old README keeps working.
 */
const LEGACY_PRO_SKUS = new Set(["hub-pass"]);

export type Sku = { kind: "pro" };

/**
 * Parse a product id as a client sends it. Only the one real product parses, so nothing invented
 * can ever reach Stripe, a row or a price.
 */
export function parseSku(raw: unknown): Sku | null {
    return raw === PRO_SKU ? { kind: "pro" } : null;
}

export function skuId(_sku: Sku): string {
    return PRO_SKU;
}

/** `PRO_EARLY_BIRD_UNTIL` for a launch price with no end date yet ("Launch price for now, later 15 €"). */
export const EARLY_BIRD_OPEN = "open";

/**
 * When the launch price ends, from config. A plain date ("2027-01-31") is the last day of the launch
 * price, so it ends at midnight after it, Berlin winter time; a full ISO time is taken as it is.
 * "open" (a launch price whose end is not decided yet) has no end.
 */
export function earlyBirdEnd(until: string | undefined): number | null {
    if (!until || until === EARLY_BIRD_OPEN) return null;
    const end = /^\d{4}-\d{2}-\d{2}$/.test(until)
        ? Date.parse(`${until}T00:00:00+01:00`) + 24 * 60 * 60 * 1000
        : Date.parse(until);
    return Number.isFinite(end) ? end : null;
}

/** Is the launch price still on? */
export function earlyBirdActive(until: string | undefined, now: number): boolean {
    if (until === EARLY_BIRD_OPEN) return true;
    const end = earlyBirdEnd(until);
    return end !== null && now < end;
}

export interface Offer {
    sku: string;
    amount: number;
    currency: string;
    /** For the Stripe product: short, in English; the checkout page translates around it. */
    name: string;
    description: string;
    taxCode: string;
    /** Seconds the entitlement lasts, or null for good. */
    duration: number | null;
}

export function offerFor(_sku: Sku, options: { earlyBirdUntil?: string; now: number }): Offer {
    return {
        sku: PRO_SKU,
        amount: earlyBirdActive(options.earlyBirdUntil, options.now) ? PRICE_PRO_EARLY_BIRD : PRICE_PRO,
        currency: CURRENCY,
        name: "Dev Mastery Pro",
        description:
            "One-time purchase for every Dev Mastery app: the AI tutor, the pro courses, the skins and the supporter badge.",
        taxCode: TAX_CODE_COURSE,
        duration: null,
    };
}

/** An entitlement as the API reports it. */
export interface Entitlement {
    sku: string;
    /** ISO time it ends, or null for good. */
    expiresAt: string | null;
}

/** Does holding `held` give access to `wanted`? */
export function covers(held: string, wanted: string): boolean {
    if (held === wanted) return true;
    return wanted === PRO_SKU && LEGACY_PRO_SKUS.has(held);
}

export function hasAccess(entitlements: readonly Entitlement[], wanted: string, now: number): boolean {
    return entitlements.some(
        entitlement =>
            (entitlement.expiresAt === null || Date.parse(entitlement.expiresAt) > now) &&
            covers(entitlement.sku, wanted),
    );
}

/** The catalogue the Pro page shows: the product with its current price. */
export function publicCatalog(options: { earlyBirdUntil?: string; now: number }) {
    const pro = offerFor({ kind: "pro" }, options);
    return {
        currency: CURRENCY,
        pro: {
            amount: pro.amount,
            regularAmount: PRICE_PRO,
            earlyBird: pro.amount < PRICE_PRO,
            // When the launch price ends (an ISO time), so the page can say "until 31 January"
            // instead of striking through a price nobody has paid yet.
            earlyBirdUntil:
                pro.amount < PRICE_PRO && earlyBirdEnd(options.earlyBirdUntil) !== null
                    ? new Date(earlyBirdEnd(options.earlyBirdUntil)!).toISOString()
                    : null,
        },
    };
}
