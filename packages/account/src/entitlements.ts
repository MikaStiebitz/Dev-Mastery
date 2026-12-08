/**
 * What an account's purchases unlock, decided the same way the Worker decides it.
 *
 * A copy of `covers` and `hasAccess` in `worker/src/billing.ts` (the Worker bundles nothing from the
 * apps), kept equal by `test/entitlements-parity.test.ts`. The Worker's answer is the one that
 * counts for anything it serves; this one decides what the app shows, offline too.
 */

export interface Entitlement {
    /** 'hub-pass', 'pro:sql', 'cert:sql:sql-pro', 'teacher'. */
    sku: string;
    /** ISO time it ends, or null for good. */
    expiresAt: string | null;
}

/** The product that unlocks an app's pro course. */
export function proSku(app: string): string {
    return `pro:${app}`;
}

/** The product that makes one course's certificate verifiable. */
export function certSku(app: string, course: string): string {
    return `cert:${app}:${course}`;
}

/**
 * Does holding `held` give access to `wanted`? The Hub-Pass covers every pro course and every
 * verified certificate, in every app; the teacher plan covers every pro course.
 */
export function covers(held: string, wanted: string): boolean {
    if (held === wanted) return true;
    if (held === "hub-pass") return wanted.startsWith("pro:") || wanted.startsWith("cert:");
    if (held === "teacher") return wanted.startsWith("pro:");
    return false;
}

export function hasAccess(entitlements: readonly Entitlement[], wanted: string, now: number = Date.now()): boolean {
    return entitlements.some(
        entitlement =>
            (entitlement.expiresAt === null || Date.parse(entitlement.expiresAt) > now) &&
            covers(entitlement.sku, wanted),
    );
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
