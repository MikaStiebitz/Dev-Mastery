/**
 * Is this a genuine supporter code? The Worker's copy of `verifySupporterCode` in
 * `packages/supporter/src/code.ts` (the Worker bundles nothing from the packages), reduced to yes or
 * no. `packages/supporter/test/worker-parity.test.ts` keeps the two and their public key equal.
 */

/** The public half of the signing key: it can check a code, never make one. */
export const SUPPORTER_PUBLIC_KEY = "A2zoLwNAMvCwukVQvhVaOxDWidRwO-sN_2AqBFBU7xY";

const MAX_CODE_LENGTH = 400;

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
    if (!/^[A-Za-z0-9_-]+$/.test(text) || text.length % 4 === 1) return null;
    try {
        const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (text.length % 4)) % 4));
        return Uint8Array.from(binary, char => char.charCodeAt(0));
    } catch {
        return null;
    }
}

export async function isSupporterCode(raw: unknown, publicKey: string = SUPPORTER_PUBLIC_KEY): Promise<boolean> {
    if (typeof raw !== "string" || raw.length > MAX_CODE_LENGTH) return false;
    const parts = raw.replace(/[\s"'“”‘’`]+/g, "").split(".");
    if (parts.length !== 3 || parts[0] !== "GM1") return false;
    const payload = fromBase64Url(parts[1]!);
    const signature = fromBase64Url(parts[2]!);
    const keyBytes = fromBase64Url(publicKey);
    if (!payload || !signature || signature.length !== 64 || !keyBytes) return false;
    try {
        const parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(payload)) as {
            v?: unknown;
        } | null;
        if (parsed?.v !== 1) return false;
        const key = await crypto.subtle.importKey("raw", keyBytes, { name: "Ed25519" }, false, ["verify"]);
        return await crypto.subtle.verify({ name: "Ed25519" }, key, signature, payload);
    } catch {
        return false;
    }
}
