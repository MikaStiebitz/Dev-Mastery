/**
 * The few Stripe calls this Worker makes, over plain `fetch`, and the webhook signature check.
 *
 * No SDK: the Worker needs four endpoints and one HMAC, and a dependency that size would be most of
 * the bundle. Every call pins the API version, so a dashboard upgrade cannot change a shape under a
 * deployed Worker; the webhook endpoint must be created with the same version (worker/README.md).
 */

/** Managed Payments on Checkout Sessions is generally available from this version on. */
export const STRIPE_API_VERSION = "2026-08-26.dahlia";

/** How old a signed webhook may be. Stripe's own libraries use five minutes. */
export const WEBHOOK_TOLERANCE_SECONDS = 300;

const encoder = new TextEncoder();

/**
 * Flatten a nested object into Stripe's form encoding: `line_items[0][price_data][currency]=eur`.
 * Undefined values are left out, so optional fields can be written inline.
 */
export function formEncode(value: Record<string, unknown>): string {
    const pairs: string[] = [];
    const walk = (prefix: string, current: unknown) => {
        if (current === undefined || current === null) return;
        if (Array.isArray(current)) {
            current.forEach((item, index) => walk(`${prefix}[${index}]`, item));
        } else if (typeof current === "object") {
            for (const [key, inner] of Object.entries(current as Record<string, unknown>)) {
                walk(prefix ? `${prefix}[${key}]` : key, inner);
            }
        } else {
            pairs.push(`${encodeURIComponent(prefix)}=${encodeURIComponent(String(current))}`);
        }
    };
    walk("", value);
    return pairs.join("&");
}

export type StripeResult<T> = { ok: true; value: T } | { ok: false; status: number; code: string };

export interface StripeClient {
    post<T>(path: string, body: Record<string, unknown>, idempotencyKey?: string): Promise<StripeResult<T>>;
    get<T>(path: string, query?: Record<string, unknown>): Promise<StripeResult<T>>;
}

export function createStripeClient(
    secretKey: string,
    doFetch: typeof fetch = (...args) => fetch(...args),
): StripeClient {
    const headers = {
        Authorization: `Bearer ${secretKey}`,
        "Stripe-Version": STRIPE_API_VERSION,
    };

    async function send<T>(request: Request): Promise<StripeResult<T>> {
        let response: Response;
        try {
            response = await doFetch(request);
        } catch {
            return { ok: false, status: 0, code: "stripe_unreachable" };
        }
        const body = (await response.json().catch(() => null)) as
            | (T & { error?: { code?: string; type?: string } })
            | null;
        if (!response.ok || !body) {
            // Logged by type only: a Stripe error message can quote request parameters back.
            console.error("stripe", response.status, body?.error?.type ?? "no_body");
            return { ok: false, status: response.status, code: body?.error?.code ?? "stripe_error" };
        }
        return { ok: true, value: body };
    }

    return {
        post<T>(path: string, body: Record<string, unknown>, idempotencyKey?: string) {
            return send<T>(
                new Request(`https://api.stripe.com${path}`, {
                    method: "POST",
                    headers: {
                        ...headers,
                        "Content-Type": "application/x-www-form-urlencoded",
                        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
                    },
                    body: formEncode(body),
                }),
            );
        },
        get<T>(path: string, query?: Record<string, unknown>) {
            const search = query ? `?${formEncode(query)}` : "";
            return send<T>(new Request(`https://api.stripe.com${path}${search}`, { method: "GET", headers }));
        },
    };
}

function hexToBytes(hex: string): Uint8Array | null {
    if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) return null;
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return bytes;
}

export async function hmacSha256(secret: string, message: string): Promise<Uint8Array> {
    const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
        "sign",
    ]);
    return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}

/** Constant-time equality for two byte strings; false, never a throw, on a length mismatch. */
export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
    if (a.byteLength !== b.byteLength) return false;
    try {
        return crypto.subtle.timingSafeEqual(a as BufferSource, b as BufferSource);
    } catch {
        return false;
    }
}

/**
 * Check a `Stripe-Signature` header against the raw body.
 *
 * The header is `t=<unix>,v1=<hex>[,v1=<hex>...]`: more than one `v1` while a secret is being
 * rolled. The signed message is `<t>.<body>` exactly as received, which is why the route reads the
 * body as text and parses it only after this returns true. A timestamp outside the tolerance is
 * refused, so a captured delivery cannot be replayed later.
 */
export async function verifyStripeSignature(
    payload: string,
    header: string | null,
    secret: string,
    nowSeconds: number,
    tolerance = WEBHOOK_TOLERANCE_SECONDS,
): Promise<boolean> {
    if (!header || header.length > 1024) return false;
    let timestamp: number | null = null;
    const signatures: Uint8Array[] = [];
    for (const part of header.split(",")) {
        const [key, value] = part.split("=", 2) as [string, string | undefined];
        if (key === "t" && value && /^\d{1,12}$/.test(value)) timestamp = Number(value);
        if (key === "v1" && value) {
            const bytes = hexToBytes(value);
            if (bytes) signatures.push(bytes);
        }
    }
    if (timestamp === null || signatures.length === 0) return false;
    if (Math.abs(nowSeconds - timestamp) > tolerance) return false;

    const expected = await hmacSha256(secret, `${timestamp}.${payload}`);
    // Every candidate is compared, not just until the first match, so the time taken does not say
    // which one matched.
    let valid = false;
    for (const signature of signatures) valid = bytesEqual(expected, signature) || valid;
    return valid;
}

/** The parts of a Checkout Session this Worker reads. */
export interface CheckoutSession {
    id: string;
    object: "checkout.session";
    mode: string;
    status: string | null;
    payment_status: string;
    client_reference_id: string | null;
    customer: string | null;
    customer_details?: { email?: string | null } | null;
    payment_intent: string | null;
    amount_total: number | null;
    currency: string | null;
    metadata: Record<string, string> | null;
    url?: string | null;
}

export interface StripeEvent {
    id: string;
    type: string;
    /** false for a sandbox (test-mode) event. */
    livemode?: boolean;
    data: { object: Record<string, unknown> };
}
