/**
 * What can be bought, what it costs and what it unlocks.
 *
 * Pure on purpose, like `apps.ts`: no database and no request, so every rule is unit-tested
 * directly, and `packages/account/src/entitlements.ts` repeats `covers` for the apps (a parity test
 * keeps the two equal). The routes are in `billingRoutes.ts`, the Stripe calls in `stripe.ts`.
 *
 * The free tier is the product, not a trial. Every beginner and advanced course, its exam, its
 * achievements, the progress sync, classrooms and the printable certificate stay free for good.
 * What costs money is the extra mile: an app's pro course, a certificate someone else can verify,
 * and the teacher plan's extras. Prices are one-time, never a subscription, except that the
 * teacher plan runs one school year because schools budget per year.
 *
 * Prices live here, not in the Stripe dashboard: Checkout is opened with inline `price_data`, so
 * a price is reviewed in a pull request and nothing has to be clicked together per product.
 */

import { findExtrasApp } from "./extras";

/** Euro cents, VAT included: Checkout sends them as tax-inclusive, so 12 € is what a learner pays. */
export const PRICE_PRO_COURSE = 1200;
export const PRICE_VERIFIED_CERTIFICATE = 600;
export const PRICE_HUB_PASS = 2900;
export const PRICE_HUB_PASS_EARLY_BIRD = 1900;
export const PRICE_TEACHER = 4900;
export const CURRENCY = "eur";

/** The teacher plan is a school year, and a little slack for a school year that starts late. */
export const TEACHER_PLAN_SECONDS = 380 * 24 * 60 * 60;

/**
 * Stripe product tax codes, all on the list Managed Payments accepts. Courses are "on demand online
 * courses, written material"; the teacher plan is software a school uses, so SaaS for business.
 */
export const TAX_CODE_COURSE = "txcd_20060358";
export const TAX_CODE_TEACHER = "txcd_10103001";

export type Sku =
    | { kind: "hub-pass" }
    | { kind: "pro"; app: string }
    | { kind: "cert"; app: string; course: string }
    | { kind: "teacher" };

const SEGMENT = /^[a-z][a-z0-9-]{0,31}$/;

/**
 * Parse a product id as a client sends it. Only ids that name a real app and a real course parse,
 * so nothing invented can ever reach Stripe, a row or a price.
 */
export function parseSku(raw: unknown): Sku | null {
    if (typeof raw !== "string" || raw.length > 80) return null;
    if (raw === "hub-pass") return { kind: "hub-pass" };
    if (raw === "teacher") return { kind: "teacher" };
    const parts = raw.split(":");
    if (parts[0] === "pro" && parts.length === 2) {
        const app = parts[1]!;
        return SEGMENT.test(app) && findExtrasApp(app) ? { kind: "pro", app } : null;
    }
    if (parts[0] === "cert" && parts.length === 3) {
        const [, app, course] = parts as [string, string, string];
        if (!SEGMENT.test(app) || !SEGMENT.test(course)) return null;
        const known = findExtrasApp(app);
        return known?.courses.has(course) ? { kind: "cert", app, course } : null;
    }
    return null;
}

export function skuId(sku: Sku): string {
    switch (sku.kind) {
        case "hub-pass":
            return "hub-pass";
        case "teacher":
            return "teacher";
        case "pro":
            return `pro:${sku.app}`;
        case "cert":
            return `cert:${sku.app}:${sku.course}`;
    }
}

/** Is the early-bird price for the Hub-Pass still on? `until` is an ISO date from config. */
export function earlyBirdActive(until: string | undefined, now: number): boolean {
    if (!until) return false;
    const end = Date.parse(until);
    return Number.isFinite(end) && now < end;
}

/** "SQL Mastery" for "sql": how the product is named on the checkout page and the receipt. */
export function appDisplayName(app: string): string {
    const word = app === "sql" || app === "api" ? app.toUpperCase() : app.charAt(0).toUpperCase() + app.slice(1);
    return `${word} Mastery`;
}

export interface Offer {
    sku: string;
    amount: number;
    currency: string;
    /** For the Stripe product: short, in English; the checkout page translates around it. */
    name: string;
    taxCode: string;
    /** Seconds the entitlement lasts, or null for good. */
    duration: number | null;
}

export function offerFor(sku: Sku, options: { earlyBirdUntil?: string; now: number }): Offer {
    const id = skuId(sku);
    switch (sku.kind) {
        case "hub-pass":
            return {
                sku: id,
                amount: earlyBirdActive(options.earlyBirdUntil, options.now)
                    ? PRICE_HUB_PASS_EARLY_BIRD
                    : PRICE_HUB_PASS,
                currency: CURRENCY,
                name: "Dev Mastery Hub-Pass (every pro course and verified certificate, for good)",
                taxCode: TAX_CODE_COURSE,
                duration: null,
            };
        case "pro":
            return {
                sku: id,
                amount: PRICE_PRO_COURSE,
                currency: CURRENCY,
                name: `${appDisplayName(sku.app)} pro course`,
                taxCode: TAX_CODE_COURSE,
                duration: null,
            };
        case "cert":
            return {
                sku: id,
                amount: PRICE_VERIFIED_CERTIFICATE,
                currency: CURRENCY,
                name: `${appDisplayName(sku.app)} verified certificate (${sku.course})`,
                taxCode: TAX_CODE_COURSE,
                duration: null,
            };
        case "teacher":
            return {
                sku: id,
                amount: PRICE_TEACHER,
                currency: CURRENCY,
                name: "Dev Mastery teacher plan (one school year)",
                taxCode: TAX_CODE_TEACHER,
                duration: TEACHER_PLAN_SECONDS,
            };
    }
}

/** An entitlement as the API reports it. */
export interface Entitlement {
    sku: string;
    /** ISO time it ends, or null for good. */
    expiresAt: string | null;
}

/**
 * Does holding `held` give access to `wanted`?
 *
 * The Hub-Pass covers every pro course and every verified certificate, in every app, including
 * apps that do not exist yet. The teacher plan covers every pro course (a teacher has to see what
 * they assign) but not certificates, which certify a learner and not their teacher.
 */
export function covers(held: string, wanted: string): boolean {
    if (held === wanted) return true;
    if (held === "hub-pass") return wanted.startsWith("pro:") || wanted.startsWith("cert:");
    if (held === "teacher") return wanted.startsWith("pro:");
    return false;
}

export function hasAccess(entitlements: readonly Entitlement[], wanted: string, now: number): boolean {
    return entitlements.some(
        entitlement =>
            (entitlement.expiresAt === null || Date.parse(entitlement.expiresAt) > now) &&
            covers(entitlement.sku, wanted),
    );
}

/** The catalogue the paywall shows: every product kind with its current price. */
export function publicCatalog(options: { earlyBirdUntil?: string; now: number }) {
    const hubPass = offerFor({ kind: "hub-pass" }, options);
    return {
        currency: CURRENCY,
        hubPass: { amount: hubPass.amount, regularAmount: PRICE_HUB_PASS, earlyBird: hubPass.amount < PRICE_HUB_PASS },
        proCourse: { amount: PRICE_PRO_COURSE },
        verifiedCertificate: { amount: PRICE_VERIFIED_CERTIFICATE },
        teacher: { amount: PRICE_TEACHER, days: Math.round(TEACHER_PLAN_SECONDS / 86_400) },
    };
}
