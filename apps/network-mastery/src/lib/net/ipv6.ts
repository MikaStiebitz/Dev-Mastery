/**
 * IPv6 address arithmetic on canonical text (RFC 5952: lowercase, "::" for the longest zero run).
 * Addresses are stored as that text, so configs stay plain data; the eight 16-bit groups are used
 * only for the maths.
 */
import { compressIpv6, eui64, parseIpv6 } from "./ip";

/** The canonical form, or null when the text is not an IPv6 address. */
export function normalize6(text: string): string | null {
    const groups = parseIpv6(text);
    return groups ? compressIpv6(groups) : null;
}

/** "2001:db8:1::1/64" → canonical address and prefix length. */
export function parsePrefix6(text: string): { address: string; prefix: number } | null {
    const match = text.match(/^([^/]+)\/(\d{1,3})$/);
    if (!match) return null;
    const address = normalize6(match[1]!);
    const prefix = Number(match[2]);
    return address !== null && prefix <= 128 ? { address, prefix } : null;
}

/** The network part of an address: everything after `prefix` bits set to zero. */
export function network6(address: string, prefix: number): string {
    const groups = parseIpv6(address)!;
    return compressIpv6(
        groups.map((group, index) => {
            const bits = Math.max(0, Math.min(16, prefix - index * 16));
            return group & ((0xffff << (16 - bits)) & 0xffff);
        }),
    );
}

export function inPrefix6(address: string, network: string, prefix: number): boolean {
    return network6(address, prefix) === network6(network, prefix);
}

export function isLinkLocal(address: string): boolean {
    return (parseIpv6(address)![0]! & 0xffc0) === 0xfe80;
}

export function isMulticast6(address: string): boolean {
    return (parseIpv6(address)![0]! & 0xff00) === 0xff00;
}

/** A /64 prefix (or fe80::) followed by the modified EUI-64 interface id of a MAC. */
export function addressFromMac(network: string, mac: string): string {
    const head = parseIpv6(network)!.slice(0, 4);
    return compressIpv6([...head, ...eui64(mac)!]);
}

export const linkLocalOf = (mac: string): string => addressFromMac("fe80::", mac);

/** The way the console prints it: the same short form, in capitals. */
export const show6 = (address: string): string => address.toUpperCase();
