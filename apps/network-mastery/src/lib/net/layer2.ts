/**
 * What a switch checks on the way of a frame: the path from one station to another through the
 * switches, and DHCP snooping and ARP inspection along it.
 */
import { isSwitchKind, type InterfaceConfig } from "./model";
import type { Network } from "./network";
import type { Analysis } from "./sim";

/** One switch a frame passes, with the port it came in on and the VLAN it travels in there. */
export interface SwitchHop {
    device: string;
    inPort: string;
    vlan: number;
}

function carriedVlan(analysis: Analysis, device: string, iface: InterfaceConfig, tag: number | null): number | null {
    if (analysis.opMode.get(`${device}|${iface.name}`) !== "trunk") return tag === null ? iface.accessVlan : null;
    const vlan = tag ?? iface.nativeVlan;
    return iface.allowed === null || iface.allowed.includes(vlan) ? vlan : null;
}

/**
 * The switches between `from` (leaving by `fromPort`) and the device `to`. Empty when they share a
 * cable, null when no switched path exists.
 */
export function switchPath(
    network: Network,
    analysis: Analysis,
    from: string,
    fromPort: string,
    to: string,
    /** The VLAN tag the frame leaves with (a router subinterface). */
    tagged?: number,
): SwitchHop[] | null {
    const start = network.peer(from, fromPort);
    if (!start || analysis.ports.get(`${from}|${fromPort}`)?.state !== "up") return null;
    interface Step {
        device: string;
        port: string;
        tag: number | null;
        path: SwitchHop[];
    }
    const queue: Step[] = [{ device: start[0], port: start[1], tag: tagged ?? null, path: [] }];
    const seen = new Set<string>();
    while (queue.length) {
        const { device, port, tag, path } = queue.shift()!;
        if (device === to) return path;
        if (!isSwitchKind(network.spec(device).kind)) continue;
        const config = network.config(device);
        const inbound = config.interfaces[port];
        if (!inbound?.switchport) continue;
        const vlan = carriedVlan(analysis, device, inbound, tag);
        if (vlan === null || !config.vlans[vlan] || seen.has(`${device}|${vlan}`)) continue;
        seen.add(`${device}|${vlan}`);
        const here = [...path, { device, inPort: port, vlan }];
        for (const out of network.spec(device).ports) {
            if (out === port || analysis.ports.get(`${device}|${out}`)?.state !== "up") continue;
            const iface = config.interfaces[out]!;
            const peer = network.peer(device, out);
            if (!peer || !iface.switchport) continue;
            const trunk = analysis.opMode.get(`${device}|${out}`) === "trunk";
            if (trunk ? iface.allowed !== null && !iface.allowed.includes(vlan) : iface.accessVlan !== vlan) continue;
            queue.push({
                device: peer[0],
                port: peer[1],
                tag: trunk && vlan !== iface.nativeVlan ? vlan : null,
                path: here,
            });
        }
    }
    return null;
}

export function snoops(network: Network, device: string, vlan: number): boolean {
    const snooping = network.config(device).snooping;
    return snooping.enabled && snooping.vlans.includes(vlan);
}

/** Would a DHCP server's answer on this path reach the client? Snooping drops it on an untrusted port. */
export function offerPasses(network: Network, path: readonly SwitchHop[]): boolean {
    return path.every(
        hop =>
            !snoops(network, hop.device, hop.vlan) ||
            Boolean(network.config(hop.device).interfaces[hop.inPort]?.dhcpTrust),
    );
}

/**
 * Does the first switch on the client's side add option 82? The path runs from the server to the
 * client, so that switch is the last snooping one.
 */
export function addsOption82(network: Network, path: readonly SwitchHop[]): boolean {
    const access = [...path].reverse().find(hop => snoops(network, hop.device, hop.vlan));
    return Boolean(access && network.config(access.device).snooping.option82);
}

export interface Binding {
    mac: string;
    ip: number;
    vlan: number;
    port: string;
    lease: string;
}

/** The snooping binding table of one switch: the leases it saw being handed out. */
export function bindingsOf(network: Network, analysis: Analysis, device: string): Binding[] {
    const bindings: Binding[] = [];
    for (const lease of analysis.leases) {
        const hop = lease.path?.find(item => item.device === device);
        if (!hop || !snoops(network, device, hop.vlan)) continue;
        // The port towards the client: the switches on the way back, seen from the client.
        const back = switchPath(network, analysis, lease.host, network.spec(lease.host).ports[0]!, lease.via);
        const inPort = back?.find(item => item.device === device)?.inPort;
        const port = inPort && (analysis.bundleOf.get(`${device}|${inPort}`) ?? inPort);
        if (port) bindings.push({ mac: lease.mac, ip: lease.ip, vlan: hop.vlan, port, lease: lease.host });
    }
    return bindings;
}

export function inspectsArp(network: Network, device: string, vlan: number): boolean {
    return network.config(device).arpInspection.includes(vlan);
}

/**
 * Does an ARP message from this station ("this address is at this MAC") get to `to`? Dynamic ARP
 * inspection drops it on an untrusted port unless the pair is in the snooping binding table.
 */
export function arpPasses(
    network: Network,
    analysis: Analysis,
    sender: { device: string; port: string; ip: number; mac: string },
    to: string,
): boolean {
    const path = switchPath(network, analysis, sender.device, sender.port, to);
    if (!path) return true;
    return path.every(hop => {
        if (!inspectsArp(network, hop.device, hop.vlan)) return true;
        if (network.config(hop.device).interfaces[hop.inPort]?.arpTrust) return true;
        return bindingsOf(network, analysis, hop.device).some(
            entry => entry.ip === sender.ip && entry.mac === sender.mac,
        );
    });
}

/** Is any switch in this network inspecting ARP? (Otherwise the path need not be walked.) */
export function anyArpInspection(network: Network): boolean {
    for (const config of network.devices.values()) if (config.arpInspection.length) return true;
    return false;
}
