/**
 * IPv4 and IPv6 arithmetic. Addresses are unsigned 32-bit numbers (`>>> 0` everywhere), so every
 * helper here is exact and cheap. Nothing in this file knows about devices or commands.
 */

export type Ip = number;

export function parseIp(text: string): Ip | null {
    const parts = text.trim().split(".");
    if (parts.length !== 4) return null;
    let value = 0;
    for (const part of parts) {
        if (!/^\d{1,3}$/.test(part)) return null;
        const octet = Number(part);
        if (octet > 255) return null;
        value = value * 256 + octet;
    }
    return value >>> 0;
}

export function formatIp(ip: Ip): string {
    return [ip >>> 24, (ip >>> 16) & 255, (ip >>> 8) & 255, ip & 255].join(".");
}

/** The mask of a prefix length: 24 → 255.255.255.0. */
export function prefixToMask(prefix: number): Ip {
    if (prefix <= 0) return 0;
    if (prefix >= 32) return 0xffffffff;
    return (0xffffffff << (32 - prefix)) >>> 0;
}

/** The prefix length of a contiguous mask, or null when the ones are not contiguous. */
export function maskToPrefix(mask: Ip): number | null {
    const inverted = ~mask >>> 0;
    // A contiguous mask inverted is 2^n − 1: adding one leaves a single bit (or zero).
    if (((inverted + 1) & inverted) >>> 0 !== 0) return null;
    let prefix = 0;
    for (let bit = 31; bit >= 0; bit -= 1) {
        if ((mask >>> bit) & 1) prefix += 1;
        else break;
    }
    return prefix;
}

export function isValidMask(mask: Ip): boolean {
    return maskToPrefix(mask) !== null;
}

export function parseMask(text: string): Ip | null {
    const trimmed = text.trim();
    if (/^\/?\d{1,2}$/.test(trimmed)) {
        const prefix = Number(trimmed.replace("/", ""));
        return prefix <= 32 ? prefixToMask(prefix) : null;
    }
    const mask = parseIp(trimmed);
    return mask !== null && isValidMask(mask) ? mask : null;
}

export function wildcardOf(mask: Ip): Ip {
    return ~mask >>> 0;
}

export function networkOf(ip: Ip, mask: Ip): Ip {
    return (ip & mask) >>> 0;
}

export function broadcastOf(ip: Ip, mask: Ip): Ip {
    return ((ip & mask) | ~mask) >>> 0;
}

export function sameSubnet(a: Ip, b: Ip, mask: Ip): boolean {
    return networkOf(a, mask) === networkOf(b, mask);
}

export function inNetwork(ip: Ip, network: Ip, mask: Ip): boolean {
    return networkOf(ip, mask) === networkOf(network, mask);
}

/** Usable hosts in a subnet: 2^(32−prefix) − 2, except /31 (2, point-to-point) and /32 (1). */
export function usableHosts(prefix: number): number {
    if (prefix >= 32) return 1;
    if (prefix === 31) return 2;
    return 2 ** (32 - prefix) - 2;
}

export interface SubnetFacts {
    network: Ip;
    broadcast: Ip;
    first: Ip;
    last: Ip;
    mask: Ip;
    wildcard: Ip;
    prefix: number;
    hosts: number;
}

export function subnetFacts(ip: Ip, prefix: number): SubnetFacts {
    const mask = prefixToMask(prefix);
    const network = networkOf(ip, mask);
    const broadcast = broadcastOf(ip, mask);
    const pointToPoint = prefix >= 31;
    return {
        network,
        broadcast,
        first: pointToPoint ? network : (network + 1) >>> 0,
        last: pointToPoint ? broadcast : (broadcast - 1) >>> 0,
        mask,
        wildcard: wildcardOf(mask),
        prefix,
        hosts: usableHosts(prefix),
    };
}

/** Does an ACL-style address/wildcard pair match `ip`? (A wildcard bit of 1 means "ignore this bit".) */
export function wildcardMatch(ip: Ip, address: Ip, wildcard: Ip): boolean {
    const care = ~wildcard >>> 0;
    return ((ip & care) >>> 0) === ((address & care) >>> 0);
}

/** Private ranges from RFC 1918. */
export function isPrivate(ip: Ip): boolean {
    return (
        inNetwork(ip, parseIp("10.0.0.0")!, prefixToMask(8)) ||
        inNetwork(ip, parseIp("172.16.0.0")!, prefixToMask(12)) ||
        inNetwork(ip, parseIp("192.168.0.0")!, prefixToMask(16))
    );
}

/** The classful class of an address (A–E), still asked in exams and used by `show ip route` headers. */
export function addressClass(ip: Ip): "A" | "B" | "C" | "D" | "E" {
    const first = ip >>> 24;
    if (first < 128) return "A";
    if (first < 192) return "B";
    if (first < 224) return "C";
    if (first < 240) return "D";
    return "E";
}

/** "11000000" for 192. */
export function toBinaryOctet(value: number): string {
    return (value & 255).toString(2).padStart(8, "0");
}

export function formatIpBinary(ip: Ip): string {
    return formatIp(ip)
        .split(".")
        .map(octet => toBinaryOctet(Number(octet)))
        .join(".");
}

/** "10.1.0.0/16" → [network, prefix]; also accepts "10.1.0.0 255.255.0.0". */
export function parseCidr(text: string): { ip: Ip; prefix: number } | null {
    const trimmed = text.trim();
    const slash = trimmed.match(/^(\S+)\s*\/\s*(\d{1,2})$/);
    if (slash) {
        const ip = parseIp(slash[1]!);
        const prefix = Number(slash[2]);
        return ip !== null && prefix <= 32 ? { ip, prefix } : null;
    }
    const spaced = trimmed.split(/\s+/);
    if (spaced.length === 2) {
        const ip = parseIp(spaced[0]!);
        const mask = parseMask(spaced[1]!);
        if (ip !== null && mask !== null) return { ip, prefix: maskToPrefix(mask)! };
    }
    return null;
}

export function formatCidr(network: Ip, prefix: number): string {
    return `${formatIp(network)}/${prefix}`;
}

/* ── IPv6 ─────────────────────────────────────────────────────────────────────────────────── */

/** Eight 16-bit groups, or null when the text is not an IPv6 address. */
export function parseIpv6(text: string): number[] | null {
    const trimmed = text.trim().toLowerCase();
    if (!/^[0-9a-f:]+$/.test(trimmed) || trimmed.includes(":::")) return null;
    const halves = trimmed.split("::");
    if (halves.length > 2) return null;
    const read = (part: string): number[] | null => {
        if (part === "") return [];
        const groups = part.split(":");
        const out: number[] = [];
        for (const group of groups) {
            if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
            out.push(parseInt(group, 16));
        }
        return out;
    };
    const head = read(halves[0]!);
    const tail = halves.length === 2 ? read(halves[1]!) : [];
    if (!head || !tail) return null;
    if (halves.length === 1) return head.length === 8 ? head : null;
    const missing = 8 - head.length - tail.length;
    if (missing < 1) return null;
    return [...head, ...new Array<number>(missing).fill(0), ...tail];
}

/** All eight groups, four hex digits each: 2001:0db8:0000:…. */
export function expandIpv6(groups: readonly number[]): string {
    return groups.map(group => group.toString(16).padStart(4, "0")).join(":");
}

/**
 * The canonical short form (RFC 5952): leading zeros dropped, the longest run of two or more zero
 * groups replaced by "::" (the first one on a tie), lowercase.
 */
export function compressIpv6(groups: readonly number[]): string {
    let bestStart = -1;
    let bestLength = 0;
    for (let i = 0; i < groups.length; ) {
        if (groups[i] !== 0) {
            i += 1;
            continue;
        }
        let j = i;
        while (j < groups.length && groups[j] === 0) j += 1;
        if (j - i > bestLength) {
            bestStart = i;
            bestLength = j - i;
        }
        i = j;
    }
    const hex = groups.map(group => group.toString(16));
    if (bestLength < 2) return hex.join(":");
    const head = hex.slice(0, bestStart).join(":");
    const tail = hex.slice(bestStart + bestLength).join(":");
    return `${head}::${tail}`;
}

/** The modified EUI-64 interface id from a MAC ("0050.7966.6800" or "00:50:79:66:68:00"). */
export function eui64(mac: string): number[] | null {
    const hex = mac.toLowerCase().replace(/[^0-9a-f]/g, "");
    if (hex.length !== 12) return null;
    const bytes = hex.match(/../g)!.map(pair => parseInt(pair, 16));
    bytes[0] = bytes[0]! ^ 0x02;
    const full = [...bytes.slice(0, 3), 0xff, 0xfe, ...bytes.slice(3)];
    return [0, 1, 2, 3].map(i => (full[i * 2]! << 8) | full[i * 2 + 1]!);
}
