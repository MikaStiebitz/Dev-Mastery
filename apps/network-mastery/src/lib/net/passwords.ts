/**
 * How IOS shows passwords in the configuration. Type 7 (`service password-encryption`) is the real,
 * reversible Vigenère scheme, which is exactly why lessons warn about it. Type 5 secrets are shown as
 * a made-up but stable hash: the point is that they cannot be read back, not the algorithm.
 */

const XLAT = "dsfd;kfoA,.iyewrkldJKDHSUBsgvca69834ncxv9873254k;fg87";

export function type7Encode(password: string, seed = 2): string {
    let out = seed.toString().padStart(2, "0");
    for (let i = 0; i < password.length; i += 1) {
        const code = password.charCodeAt(i) ^ XLAT.charCodeAt((seed + i) % XLAT.length);
        out += code.toString(16).toUpperCase().padStart(2, "0");
    }
    return out;
}

export function type7Decode(encoded: string): string | null {
    if (!/^\d{2}([0-9A-Fa-f]{2})*$/.test(encoded)) return null;
    const seed = Number(encoded.slice(0, 2));
    let out = "";
    for (let i = 2; i < encoded.length; i += 2) {
        const value = parseInt(encoded.slice(i, i + 2), 16);
        out += String.fromCharCode(value ^ XLAT.charCodeAt((seed + (i - 2) / 2) % XLAT.length));
    }
    return out;
}

const ALPHABET = "./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/** A stable, irreversible-looking "$1$salt$hash" for a secret. */
export function type5Display(secret: string): string {
    let a = 0x811c9dc5;
    let b = 0x1234567;
    for (const char of secret) {
        a = Math.imul(a ^ char.charCodeAt(0), 16777619) >>> 0;
        b = Math.imul(b + char.charCodeAt(0), 2654435761) >>> 0;
    }
    const pick = (seed: number, length: number) => {
        let out = "";
        let x = seed;
        for (let i = 0; i < length; i += 1) {
            out += ALPHABET[x % 64];
            x = Math.imul(x ^ (x >>> 7), 2246822519) >>> 0;
            if (x === 0) x = 1;
        }
        return out;
    };
    return `$1$${pick(a, 4)}$${pick((b ^ a) >>> 0, 22)}`;
}
