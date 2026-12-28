/**
 * IPv6 on top of the same cables and VLANs: interface addresses, router advertisements (SLAAC),
 * connected and static routes, and walking a packet there and back. No ACLs, NAT or firewall here:
 * the labs do not use them with IPv6.
 */
import { addressFromMac, inPrefix6, isLinkLocal, linkLocalOf, network6 } from "./ipv6";
import { isHostKind, parentInterface } from "./model";
import type { Network } from "./network";
import { analyze, layer3State } from "./sim";

export interface Interface6 {
    device: string;
    name: string;
    linkLocal: string;
    /** Global (and unique local) addresses with their prefix length. */
    addresses: { address: string; prefix: number }[];
    up: boolean;
    segment: string;
    /** Hosts only: the default gateway. */
    gateway?: string;
    /** Hosts only: the address came from a router advertisement. */
    slaac?: boolean;
}

export interface Route6 {
    code: "C" | "L" | "S";
    network: string;
    prefix: number;
    distance: number;
    iface: string;
    nextHop?: string;
}

export interface Analysis6 {
    /** Does anything here use IPv6? PCs only report their link-local address when something does. */
    active: boolean;
    interfaces: Interface6[];
    routes: Map<string, Route6[]>;
}

const cache = new WeakMap<Network, { version: number; analysis: Analysis6 }>();

export function analyze6(network: Network): Analysis6 {
    const hit = cache.get(network);
    if (hit && hit.version === network.version) return hit.analysis;
    const analysis = compute(network);
    cache.set(network, { version: network.version, analysis });
    return analysis;
}

function compute(network: Network): Analysis6 {
    const base = analyze(network);
    const interfaces: Interface6[] = [];
    for (const [device, config] of network.devices) {
        for (const iface of Object.values(config.interfaces)) {
            const six = iface.ipv6;
            if (!six || (!six.enabled && !six.linkLocal && six.addresses.length === 0)) continue;
            const mac = network.mac(device, iface.name.startsWith("Vlan") ? "Vlan" : parentInterface(iface.name));
            interfaces.push({
                device,
                name: iface.name,
                linkLocal: six.linkLocal ?? linkLocalOf(mac),
                addresses: six.addresses.map(item => ({
                    address: item.eui64 ? addressFromMac(item.address, mac) : item.address,
                    prefix: item.prefix,
                })),
                ...layer3State(network, base, device, iface.name),
            });
        }
    }
    const active = interfaces.length > 0 || [...network.hosts.values()].some(host => host.ipv6);
    if (active) {
        const routers = [...interfaces];
        for (const [device, host] of network.hosts) {
            const port = network.spec(device).ports[0]!;
            const up = base.ports.get(`${device}|${port}`)?.state === "up";
            const segment = base.segmentOf(`${device}|nic`);
            const mac = network.mac(device, port);
            const entry: Interface6 = { device, name: port, linkLocal: linkLocalOf(mac), addresses: [], up, segment };
            if (host.ipv6) {
                entry.addresses = [host.ipv6];
                entry.gateway = host.gateway6;
            } else if (up) {
                // Stateless autoconfiguration: a routing router announces its /64 and itself.
                for (const router of routers) {
                    if (!router.up || router.segment !== segment || !network.config(router.device).ipv6Routing)
                        continue;
                    for (const address of router.addresses) {
                        if (address.prefix !== 64) continue;
                        entry.addresses.push({
                            address: addressFromMac(network6(address.address, 64), mac),
                            prefix: 64,
                        });
                        entry.gateway ??= router.linkLocal;
                        entry.slaac = true;
                    }
                }
            }
            interfaces.push(entry);
        }
    }
    const routes = new Map<string, Route6[]>();
    for (const [device, config] of network.devices) {
        if (!config.ipRouting) continue;
        const table: Route6[] = [];
        for (const iface of interfaces) {
            if (iface.device !== device || !iface.up) continue;
            for (const address of iface.addresses) {
                table.push({
                    code: "C",
                    network: network6(address.address, address.prefix),
                    prefix: address.prefix,
                    distance: 0,
                    iface: iface.name,
                });
                table.push({ code: "L", network: address.address, prefix: 128, distance: 0, iface: iface.name });
            }
        }
        const statics = [...config.ipv6Routes].sort((a, b) => a.distance - b.distance);
        for (const route of statics) {
            // A better source (connected, or a static with a lower distance) already has this prefix.
            if (
                table.some(
                    item =>
                        item.prefix === route.prefix &&
                        item.network === route.network &&
                        item.distance < route.distance,
                )
            )
                continue;
            let iface = route.exitInterface;
            if (iface) {
                if (!interfaces.some(item => item.device === device && item.name === iface && item.up)) continue;
            } else {
                iface = lookup6(table, route.nextHop!)?.iface;
                if (!iface) continue;
            }
            table.push({
                code: "S",
                network: route.network,
                prefix: route.prefix,
                distance: route.distance,
                iface,
                nextHop: route.nextHop,
            });
        }
        routes.set(device, table);
    }
    return { active, interfaces, routes };
}

export function lookup6(table: readonly Route6[], destination: string): Route6 | undefined {
    let best: Route6 | undefined;
    for (const route of table) {
        if (!inPrefix6(destination, route.network, route.prefix)) continue;
        if (!best || route.prefix > best.prefix) best = route;
    }
    return best;
}

export type Drop6 = "no-address" | "no-gateway" | "no-route" | "no-neighbor" | "ttl";

export interface Delivery6 {
    ok: boolean;
    at: string;
    hops: { device: string; ip?: string }[];
    reason?: Drop6;
}

const holds = (iface: Interface6, address: string) =>
    iface.up && (iface.linkLocal === address || iface.addresses.some(item => item.address === address));

export function deliver6(network: Network, from: string, destination: string): Delivery6 {
    const { interfaces, routes } = analyze6(network);
    const hops: Delivery6["hops"] = [{ device: from }];
    let current = from;
    for (let ttl = 0; ttl < 32; ttl += 1) {
        const mine = interfaces.filter(item => item.device === current && item.up);
        const fail = (reason: Drop6): Delivery6 => ({ ok: false, at: current, hops, reason });
        if (mine.some(item => holds(item, destination))) return { ok: true, at: current, hops };
        let egress: Interface6 | undefined;
        let next = destination;
        if (isHostKind(network.spec(current).kind)) {
            if (current !== from) return fail("no-route");
            egress = mine[0];
            if (!egress) return fail("no-address");
            const local =
                isLinkLocal(destination) || egress.addresses.some(a => inPrefix6(destination, a.address, a.prefix));
            if (!local) {
                if (!egress.gateway) return fail("no-gateway");
                next = egress.gateway;
            }
        } else {
            if (current !== from && (!network.config(current).ipv6Routing || isLinkLocal(destination)))
                return fail("no-route");
            if (isLinkLocal(destination)) {
                // A link-local address says nothing about the link: take the one where it answers.
                egress = mine.find(item =>
                    interfaces.some(o => o.device !== current && o.segment === item.segment && holds(o, destination)),
                );
                if (!egress) return fail("no-neighbor");
            } else {
                const route = lookup6(routes.get(current) ?? [], destination);
                if (!route) return fail("no-route");
                egress = mine.find(item => item.name === route.iface);
                next = route.code === "S" && route.nextHop ? route.nextHop : destination;
                if (!egress) return fail("no-route");
            }
        }
        const segment = egress.segment;
        const station = interfaces.find(
            item => item.device !== current && item.segment === segment && holds(item, next),
        );
        if (!station) return fail("no-neighbor");
        hops.push({ device: station.device, ip: station.addresses[0]?.address ?? station.linkLocal });
        current = station.device;
    }
    return { ok: false, at: current, hops, reason: "ttl" };
}

/** The address a device sends from towards `destination`. */
export function sourceFor6(network: Network, from: string, destination: string): string | undefined {
    const { interfaces, routes } = analyze6(network);
    const mine = interfaces.filter(item => item.device === from && item.up);
    let egress = mine[0];
    if (!isHostKind(network.spec(from).kind)) {
        const route = lookup6(routes.get(from) ?? [], destination);
        egress = mine.find(item => item.name === route?.iface) ?? egress;
    }
    if (!egress) return undefined;
    if (isLinkLocal(destination)) return egress.linkLocal;
    return egress.addresses[0]?.address ?? mine.flatMap(item => item.addresses)[0]?.address;
}

export interface RoundTrip6 {
    ok: boolean;
    source?: string;
    there: Delivery6;
    back?: Delivery6;
}

export function roundTrip6(network: Network, from: string, destination: string): RoundTrip6 {
    const source = sourceFor6(network, from, destination);
    if (source === undefined)
        return { ok: false, there: { ok: false, at: from, hops: [{ device: from }], reason: "no-address" } };
    const there = deliver6(network, from, destination);
    if (!there.ok) return { ok: false, source, there };
    const back = there.at === from ? there : deliver6(network, there.at, source);
    return { ok: back.ok && back.at === from, source, there, back };
}
