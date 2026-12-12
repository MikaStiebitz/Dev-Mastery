/**
 * What an account's purchases unlock, decided the same way the Worker decides it.
 *
 * There is one product, Dev Mastery Pro (`pro`). A copy of `covers` and `hasAccess` in
 * `worker/src/billing.ts` (the Worker bundles nothing from the apps), kept equal by
 * `test/entitlements-parity.test.ts`. The Worker's answer is the one that counts for anything it
 * serves; this one decides what the app shows, offline too.
 */

export interface Entitlement {
    /** "pro"; an old hand-made grant may still read "hub-pass". */
    sku: string;
    /** ISO time it ends, or null for good. */
    expiresAt: string | null;
}

/** The one product: Pro in every app. */
export const PRO_SKU = "pro";

/** Grants made before Pro was the only product. They still count as Pro. */
const LEGACY_PRO_SKUS = new Set(["hub-pass"]);

/** Does holding `held` give access to `wanted`? */
export function covers(held: string, wanted: string): boolean {
    if (held === wanted) return true;
    return wanted === PRO_SKU && LEGACY_PRO_SKUS.has(held);
}

export function hasAccess(entitlements: readonly Entitlement[], wanted: string, now: number = Date.now()): boolean {
    return entitlements.some(
        entitlement =>
            (entitlement.expiresAt === null || Date.parse(entitlement.expiresAt) > now) &&
            covers(entitlement.sku, wanted),
    );
}

/** Does this account have Pro? */
export function isPro(entitlements: readonly Entitlement[], now: number = Date.now()): boolean {
    return hasAccess(entitlements, PRO_SKU, now);
}

/** Only well-formed entries of an untrusted list (an API answer, a cached copy). */
export function sanitizeEntitlements(raw: unknown): Entitlement[] {
    if (!Array.isArray(raw)) return [];
    const out: Entitlement[] = [];
    for (const item of raw) {
        if (!item || typeof item !== "object") continue;
        const { sku, expiresAt } = item as { sku?: unknown; expiresAt?: unknown };
        if (typeof sku !== "string" || sku.length === 0 || sku.length > 80) continue;
        if (expiresAt !== null && (typeof expiresAt !== "string" || Number.isNaN(Date.parse(expiresAt)))) continue;
        out.push({ sku, expiresAt: expiresAt as string | null });
    }
    return out;
}
