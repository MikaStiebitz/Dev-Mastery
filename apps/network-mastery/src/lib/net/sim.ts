import { formatIp, inNetwork, maskToPrefix, networkOf, parseIp, prefixToMask, wildcardMatch, type Ip } from "./ip";
import { bundleCost, computeBundles, type Bundle } from "./etherchannel";
import { electGateways, type Gateway } from "./fhrp";
import { zoneVerdict } from "./firewall";
import { addsOption82, anyArpInspection, arpPasses, offerPasses, switchPath, type SwitchHop } from "./layer2";
import {
    bandwidthOf,
    compareMac,
    isHostKind,
    isSubinterface,
    isSwitchKind,
    parentInterface,
    type Acl,
    type AclAddress,
    type AclPort,
    type DeviceConfig,
    type InterfaceConfig,
} from "./model";
import type { Network, Translation } from "./network";

/**
 * What the network does, derived from its configuration: which ports are up, which ports share a
 * broadcast domain, the spanning tree, every routing table, the DHCP leases, and how a packet
 * travels. `analyze` is pure (cached per network version); `deliver` walks one packet.
 */

/* ── Port status ──────────────────────────────────────────────────────────────────────────── */

export type PortState = "up" | "down" | "admin-down" | "err-disabled";

export interface PortStatus {
    state: PortState;
    /** Line protocol (up only when `state` is up). */
    protocol: boolean;
    reason?: "bpduguard" | "port-security" | "channel-misconfig";
}

/** A layer-3 address on a device: router port, subinterface, SVI, loopback or a host's card. */
export interface L3Interface {
    device: string;
    name: string;
    ip: Ip;
    mask: Ip;
    up: boolean;
    segment: string;
    mac: string;
    /** A virtual gateway address (HSRP/VRRP) held by this router. */
    virtual?: boolean;
}

export interface Route {
    code: "C" | "L" | "S" | "S*" | "O" | "O IA" | "O*E2";
    network: Ip;
    mask: Ip;
    prefix: number;
    distance: number;
    metric: number;
    hops: { ip?: Ip; iface: string }[];
}

export interface OspfNeighbor {
    neighbor: string;
    routerId: Ip;
    address: Ip;
    iface: string;
    role: "DR" | "BDR" | "DROTHER";
    state: "FULL" | "2WAY";
}

export interface OspfInterface {
    name: string;
    area: number;
    cost: number;
    passive: boolean;
    ip: Ip;
    mask: Ip;
    /** This router's own role on the segment (a router alone on a segment elects itself DR). */
    role: "DR" | "BDR" | "DROTHER" | "LOOP";
    /** The elected designated and backup designated router of the segment. */
    dr?: { routerId: Ip; address: Ip };
    bdr?: { routerId: Ip; address: Ip };
}

export interface Lease {
    host: string;
    ip: Ip;
    mask: Ip;
    gateway?: Ip;
    dns?: Ip;
    server: string;
    pool: string;
    mac: string;
    /** The device on the client's own segment that answered or relayed. */
    via: string;
    /** The switches the answer passed, from that device to the client (snooping's view). */
    path?: SwitchHop[];
}

export interface HostAddress {
    ip: Ip;
    mask: Ip;
    gateway?: Ip;
    dns?: Ip;
    source: "static" | "dhcp" | "apipa";
}

export type StpRole = "Root" | "Desg" | "Altn";

export interface StpPort {
    port: string;
    role: StpRole;
    state: "FWD" | "BLK";
    cost: number;
    portId: string;
    edge: boolean;
    /** For a port channel: its bundled ports. */
    members?: string[];
}

export interface StpBridge {
    vlan: number;
    priority: number;
    mac: string;
    rootPriority: number;
    rootMac: string;
    rootCost: number;
    rootPort?: string;
    isRoot: boolean;
    ports: StpPort[];
}

export interface Analysis {
    ports: Map<string, PortStatus>;
    /** Operational switchport mode ("access" or "trunk") after DTP. */
    opMode: Map<string, "access" | "trunk">;
    l3: L3Interface[];
    routes: Map<string, Route[]>;
    routerIds: Map<string, Ip>;
    ospfInterfaces: Map<string, OspfInterface[]>;
    neighbors: Map<string, OspfNeighbor[]>;
    leases: Lease[];
    hostAddresses: Map<string, HostAddress | null>;
    /** device → vlan → bridge */
    stp: Map<string, Map<number, StpBridge>>;
    segmentOf: (node: string) => string;
    bundles: Map<string, Bundle>;
    bundleOf: Map<string, string>;
    gateways: Gateway[];
    /** "device|Tunnel0" → whether the tunnel is up, and whether it routes into itself. */
    tunnels: Map<string, { up: boolean; recursive: boolean }>;
}

const key = (device: string, port: string) => `${device}|${port}`;

/* ── Union-find over layer-2 nodes ────────────────────────────────────────────────────────── */

class Segments {
    private parent = new Map<string, string>();
    find(node: string): string {
        let root = this.parent.get(node) ?? node;
        if (root === node) {
            if (!this.parent.has(node)) this.parent.set(node, node);
            return node;
        }
        root = this.find(root);
        this.parent.set(node, root);
        return root;
    }
    union(a: string, b: string) {
        const ra = this.find(a);
        const rb = this.find(b);
        if (ra !== rb) this.parent.set(ra < rb ? rb : ra, ra < rb ? ra : rb);
    }
}

/* ── Interface helpers ────────────────────────────────────────────────────────────────────── */

export function vlanExists(config: DeviceConfig, vlan: number): boolean {
    return Boolean(config.vlans[vlan]);
}

export function trunkAllows(iface: InterfaceConfig, vlan: number): boolean {
    return iface.allowed === null || iface.allowed.includes(vlan);
}

function isRoutedPort(network: Network, device: string, iface: InterfaceConfig): boolean {
    return !isSwitchKind(network.spec(device).kind) || !iface.switchport;
}

/** Is the cable end administratively enabled (hosts always are)? */
function adminUp(network: Network, device: string, port: string): boolean {
    if (isHostKind(network.spec(device).kind)) return true;
    return !network.config(device).interfaces[port]?.shutdown;
}

/** Does the device on this end send spanning-tree BPDUs out of this port? */
function sendsBpdus(network: Network, device: string, port: string): boolean {
    if (!isSwitchKind(network.spec(device).kind)) return false;
    const iface = network.config(device).interfaces[port];
    return Boolean(iface?.switchport);
}

function physicalStatus(network: Network, device: string, port: string): PortStatus {
    if (!adminUp(network, device, port)) return { state: "admin-down", protocol: false };
    const peer = network.peer(device, port);
    if (!peer || !adminUp(network, peer[0], peer[1])) return { state: "down", protocol: false };
    if (!isHostKind(network.spec(device).kind)) {
        const iface = network.config(device).interfaces[port]!;
        if (iface.switchport && iface.bpduguard && sendsBpdus(network, peer[0], peer[1]))
            return { state: "err-disabled", protocol: false, reason: "bpduguard" };
        const security = iface.portSecurity;
        if (
            iface.switchport &&
            security.enabled &&
            security.violation === "shutdown" &&
            isHostKind(network.spec(peer[0]).kind)
        ) {
            const mac = network.mac(peer[0], peer[1]);
            const known = security.macs.map(m => m.toLowerCase());
            if (!known.includes(mac.toLowerCase()) && known.length >= security.maximum)
                return { state: "err-disabled", protocol: false, reason: "port-security" };
        }
        // Static bundling ("on") towards a port that is not: the switch notices and shuts its ports.
        if (isSwitchKind(network.spec(peer[0]).kind)) {
            const other = network.config(peer[0]).interfaces[peer[1]]!;
            if (iface.switchport && iface.channel?.mode === "on" && other.channel?.mode !== "on")
                return { state: "err-disabled", protocol: false, reason: "channel-misconfig" };
            if (other.switchport && other.channel?.mode === "on" && iface.channel?.mode !== "on")
                return { state: "down", protocol: false };
        }
        // The other side being err-disabled takes the link down here too.
        if (!isHostKind(network.spec(peer[0]).kind)) {
            const other = network.config(peer[0]).interfaces[peer[1]]!;
            if (other.switchport && other.bpduguard && sendsBpdus(network, device, port))
                return { state: "down", protocol: false };
            const security2 = other.portSecurity;
            if (
                other.switchport &&
                security2.enabled &&
                security2.violation === "shutdown" &&
                isHostKind(network.spec(device).kind)
            ) {
                const mac = network.mac(device, port);
                const known = security2.macs.map(m => m.toLowerCase());
                if (!known.includes(mac.toLowerCase()) && known.length >= security2.maximum)
                    return { state: "down", protocol: false };
            }
        }
    }
    return { state: "up", protocol: true };
}

type DtpMode = InterfaceConfig["mode"];

function operationalMode(mine: InterfaceConfig, peerIface: InterfaceConfig | null): "access" | "trunk" {
    if (mine.mode === "trunk") return "trunk";
    if (mine.mode === "access") return "access";
    if (!peerIface || !peerIface.switchport || peerIface.nonegotiate) return "access";
    const other: DtpMode = peerIface.mode;
    if (mine.mode === "dynamic-desirable") return other === "access" ? "access" : "trunk";
    // dynamic auto
    return other === "trunk" || other === "dynamic-desirable" ? "trunk" : "access";
}

/* ── Analysis ─────────────────────────────────────────────────────────────────────────────── */

const cache = new WeakMap<Network, { version: number; analysis: Analysis }>();

export function analyze(network: Network): Analysis {
    const hit = cache.get(network);
    if (hit && hit.version === network.version) return hit.analysis;
    const analysis = compute(network);
    cache.set(network, { version: network.version, analysis });
    return analysis;
}

function compute(network: Network): Analysis {
    const ports = new Map<string, PortStatus>();
    const opMode = new Map<string, "access" | "trunk">();

    // 1. Physical ports.
    for (const spec of network.topology.devices) {
        for (const port of spec.ports) ports.set(key(spec.id, port), physicalStatus(network, spec.id, port));
    }

    // 2. DTP: the operational mode of every layer-2 port.
    for (const [id, config] of network.devices) {
        if (!isSwitchKind(network.spec(id).kind)) continue;
        for (const iface of Object.values(config.interfaces)) {
            if (!iface.switchport) continue;
            const peer = network.peer(id, iface.name);
            let peerIface: InterfaceConfig | null = null;
            if (peer && isSwitchKind(network.spec(peer[0]).kind))
                peerIface = network.config(peer[0]).interfaces[peer[1]] ?? null;
            opMode.set(key(id, iface.name), operationalMode(iface, peerIface));
        }
    }

    const { bundles, bundleOf } = computeBundles(
        network,
        (device, port) => ports.get(key(device, port))?.state === "up",
    );
    for (const bundle of bundles.values()) {
        const first = bundle.members.find(member => member.flag === "P") ?? bundle.members[0]!;
        const mode = opMode.get(key(bundle.device, first.port));
        if (mode) opMode.set(key(bundle.device, bundle.name), mode);
    }

    // 3. Layer-2 domains.
    const segments = new Segments();
    for (const [id, config] of network.devices) {
        if (!isSwitchKind(network.spec(id).kind)) continue;
        for (const vlan of Object.keys(config.vlans)) segments.find(`${id}|vlan${vlan}`);
    }

    /** The domain nodes untagged frames and each tag reach on this device's end of a cable. */
    const carry = (device: string, port: string): { untagged: string | null; tagged: Map<number, string> } => {
        const kind = network.spec(device).kind;
        const tagged = new Map<number, string>();
        if (isHostKind(kind)) return { untagged: `${device}|nic`, tagged };
        const config = network.config(device);
        const iface = config.interfaces[port]!;
        if (isSwitchKind(kind) && iface.switchport) {
            const mode = opMode.get(key(device, port));
            if (mode === "access") {
                return {
                    untagged: vlanExists(config, iface.accessVlan) ? `${device}|vlan${iface.accessVlan}` : null,
                    tagged,
                };
            }
            for (const vlanText of Object.keys(config.vlans)) {
                const vlan = Number(vlanText);
                if (vlan !== iface.nativeVlan && trunkAllows(iface, vlan)) tagged.set(vlan, `${device}|vlan${vlan}`);
            }
            const native =
                vlanExists(config, iface.nativeVlan) && trunkAllows(iface, iface.nativeVlan)
                    ? `${device}|vlan${iface.nativeVlan}`
                    : null;
            return { untagged: native, tagged };
        }
        // Routed port: the port itself untagged, subinterfaces by their tag.
        let untagged: string | null = `${device}|${port}`;
        for (const sub of Object.values(config.interfaces)) {
            if (!sub.dot1q || parentInterface(sub.name) !== port || sub.name === port) continue;
            if (sub.dot1q.native) untagged = `${device}|${sub.name}`;
            else tagged.set(sub.dot1q.vlan, `${device}|${sub.name}`);
        }
        return { untagged, tagged };
    };

    for (const link of network.links) {
        const [a, pa] = link.a;
        const [b, pb] = link.b;
        if (ports.get(key(a, pa))?.state !== "up" || ports.get(key(b, pb))?.state !== "up") continue;
        const ca = carry(a, pa);
        const cb = carry(b, pb);
        if (ca.untagged && cb.untagged) segments.union(ca.untagged, cb.untagged);
        for (const [vlan, node] of ca.tagged) {
            const other = cb.tagged.get(vlan);
            if (other) segments.union(node, other);
        }
    }

    // 4. Layer-3 interfaces.
    const l3: L3Interface[] = [];
    const svIsUp = (device: string, vlan: number): boolean => {
        const config = network.config(device);
        if (!vlanExists(config, vlan)) return false;
        return Object.values(config.interfaces).some(iface => {
            if (!iface.switchport || ports.get(key(device, iface.name))?.state !== "up") return false;
            const mode = opMode.get(key(device, iface.name));
            return mode === "access" ? iface.accessVlan === vlan : trunkAllows(iface, vlan);
        });
    };

    for (const [id, config] of network.devices) {
        const kind = network.spec(id).kind;
        for (const iface of Object.values(config.interfaces)) {
            if (!iface.ip || iface.name.startsWith("Tunnel")) continue;
            let up = false;
            let segment = "";
            if (iface.name.startsWith("Loopback")) {
                up = !iface.shutdown;
                segment = segments.find(`${id}|${iface.name}`);
            } else if (iface.name.startsWith("Vlan")) {
                const vlan = Number(iface.name.slice(4));
                up = !iface.shutdown && svIsUp(id, vlan);
                segment = segments.find(`${id}|vlan${vlan}`);
            } else if (isSubinterface(iface.name)) {
                const parent = parentInterface(iface.name);
                up = !iface.shutdown && ports.get(key(id, parent))?.state === "up" && Boolean(iface.dot1q);
                segment = segments.find(`${id}|${iface.name}`);
            } else if (isRoutedPort(network, id, iface)) {
                up = ports.get(key(id, iface.name))?.state === "up";
                segment = segments.find(`${id}|${iface.name}`);
            } else continue;
            if (isSwitchKind(kind) && !iface.name.startsWith("Vlan") && iface.switchport) continue;
            l3.push({
                device: id,
                name: iface.name,
                ip: iface.ip.address,
                mask: iface.ip.mask,
                up,
                segment,
                mac: network.mac(id, iface.name.startsWith("Vlan") ? "Vlan" : parentInterface(iface.name)),
            });
        }
    }

    // 5. Spanning tree (per VLAN).
    const stp = computeStp(network, ports, carry, bundles, bundleOf);

    // 6. Routing.
    const routers = [...network.devices.keys()].filter(id => network.config(id).ipRouting);
    const ospf = computeOspf(network, l3, routers);
    const routes = new Map<string, Route[]>();
    for (const id of routers) routes.set(id, buildTable(network, id, l3, ospf));
    applyDefaultOrigination(network, routes, ospf);

    const analysis: Analysis = {
        ports,
        opMode,
        l3,
        routes,
        routerIds: ospf.routerIds,
        ospfInterfaces: ospf.interfaces,
        neighbors: ospf.neighbors,
        leases: [],
        hostAddresses: new Map(),
        stp,
        segmentOf: node => segments.find(node),
        bundles,
        bundleOf,
        gateways: [],
        tunnels: new Map(),
    };
    addTunnels(network, analysis, routers);

    // 7. Hosts: static addresses first, then DHCP leases in topology order.
    const hostSegment = (host: string): string | null => {
        const spec = network.spec(host);
        const port = spec.ports[0]!;
        return ports.get(key(host, port))?.state === "up" ? segments.find(`${host}|nic`) : null;
    };
    for (const [id, host] of network.hosts) {
        if (!host.dhcp && host.ip !== undefined && host.mask !== undefined) {
            analysis.hostAddresses.set(id, {
                ip: host.ip,
                mask: host.mask,
                gateway: host.gateway,
                dns: host.dns,
                source: "static",
            });
        }
    }
    for (const [id, host] of network.hosts) {
        if (!host.dhcp) {
            if (!analysis.hostAddresses.has(id)) analysis.hostAddresses.set(id, null);
            continue;
        }
        const segment = hostSegment(id);
        const lease = segment ? findLease(network, analysis, id, segment) : null;
        if (lease) {
            analysis.leases.push(lease);
            analysis.hostAddresses.set(id, {
                ip: lease.ip,
                mask: lease.mask,
                gateway: lease.gateway,
                dns: lease.dns,
                source: "dhcp",
            });
        } else {
            const mac = network.mac(id, network.spec(id).ports[0]!);
            const tail = parseInt(mac.replace(/\./g, "").slice(-4), 16);
            const apipa =
                ((169 << 24) | (254 << 16) | ((((tail >> 8) % 254) + 1) << 8) | (((tail & 255) % 254) + 1)) >>> 0;
            analysis.hostAddresses.set(id, { ip: apipa, mask: prefixToMask(16), source: "apipa" });
        }
    }
    // Hosts are layer-3 stations too.
    for (const [id] of network.hosts) {
        const address = analysis.hostAddresses.get(id);
        if (!address) continue;
        const spec = network.spec(id);
        const port = spec.ports[0]!;
        l3.push({
            device: id,
            name: port,
            ip: address.ip,
            mask: address.mask,
            up: ports.get(key(id, port))?.state === "up",
            segment: segments.find(`${id}|nic`),
            mac: network.mac(id, port),
        });
    }
    // Virtual gateways come last, so a device's own address is always found first.
    analysis.gateways = electGateways(network, l3);
    for (const gateway of analysis.gateways) {
        const leader = gateway.members[0]!;
        if (leader.state === "Init" || leader.owner) continue;
        const real = l3.find(entry => entry.device === leader.device && entry.name === leader.iface)!;
        l3.push({ ...real, ip: gateway.ip, mac: gateway.mac, virtual: true });
    }
    return analysis;
}

/* ── Tunnels ──────────────────────────────────────────────────────────────────────────────── */

/**
 * GRE tunnels sit on top of the routing tables: a tunnel is up when its source interface is up and
 * the destination is routed some other way than through a tunnel. Tunnels that point at each other
 * then form a link of their own, and the tables are built again with it.
 */
function addTunnels(network: Network, analysis: Analysis, routers: string[]) {
    interface End {
        device: string;
        name: string;
        source: Ip;
        destination: Ip;
        ip?: { address: Ip; mask: Ip };
    }
    const ends: End[] = [];
    const { l3, routes } = analysis;
    for (const id of routers) {
        for (const iface of Object.values(network.config(id).interfaces)) {
            if (!iface.name.startsWith("Tunnel")) continue;
            analysis.tunnels.set(key(id, iface.name), { up: false, recursive: false });
            const { source, destination } = iface.tunnel ?? {};
            if (iface.shutdown || !source || destination === undefined) continue;
            const from = l3.find(entry => entry.device === id && entry.name === source && entry.up);
            if (
                !from ||
                !lookup(routes.get(id) ?? [], destination) ||
                l3.some(e => e.device === id && e.ip === destination)
            )
                continue;
            ends.push({ device: id, name: iface.name, source: from.ip, destination, ip: iface.ip });
        }
    }
    if (ends.length === 0) return;
    const underlay = new Map<End, boolean>();
    for (const end of ends) {
        // Nothing has to "listen" on the far end: only the way there counts.
        const packet = { src: end.source, dst: end.destination, protocol: "udp" as const, port: 4754, reply: true };
        underlay.set(end, deliver(network, analysis, end.device, packet, { dry: true }).ok);
    }
    const base = l3.length;
    let live = ends;
    for (;;) {
        l3.length = base;
        for (const end of live) {
            analysis.tunnels.set(key(end.device, end.name), { up: true, recursive: false });
            if (!end.ip) continue;
            const paired = live.some(
                other =>
                    other.source === end.destination &&
                    other.destination === end.source &&
                    underlay.get(end) &&
                    underlay.get(other),
            );
            const pair = [end.source, end.destination].sort((a, b) => a - b).join("-");
            l3.push({
                device: end.device,
                name: end.name,
                ip: end.ip.address,
                mask: end.ip.mask,
                up: true,
                segment: paired ? `tunnel|${pair}` : `tunnel|${end.device}|${end.name}`,
                mac: "0000.0000.0000",
            });
        }
        const ospf = computeOspf(network, l3, routers);
        for (const id of routers) routes.set(id, buildTable(network, id, l3, ospf));
        applyDefaultOrigination(network, routes, ospf);
        analysis.routerIds = ospf.routerIds;
        analysis.ospfInterfaces = ospf.interfaces;
        analysis.neighbors = ospf.neighbors;
        // A route to the far end that leads into the tunnel itself would feed the tunnel into itself.
        const looping = live.filter(end =>
            lookup(routes.get(end.device) ?? [], end.destination)?.hops[0]?.iface.startsWith("Tunnel"),
        );
        if (looping.length === 0) return;
        for (const end of looping) analysis.tunnels.set(key(end.device, end.name), { up: false, recursive: true });
        live = live.filter(end => !looping.includes(end));
    }
}

/** Whether a router's interface is in working order, and which layer-2 domain it sits in. */
export function layer3State(
    network: Network,
    analysis: Analysis,
    device: string,
    name: string,
): { up: boolean; segment: string } {
    const config = network.config(device);
    const iface = config.interfaces[name]!;
    const up = (port: string) => analysis.ports.get(key(device, port))?.state === "up";
    if (name.startsWith("Loopback")) return { up: !iface.shutdown, segment: analysis.segmentOf(`${device}|${name}`) };
    if (name.startsWith("Vlan")) {
        const vlan = Number(name.slice(4));
        const member = Object.values(config.interfaces).some(port => {
            if (!port.switchport || !up(port.name)) return false;
            return analysis.opMode.get(key(device, port.name)) === "trunk"
                ? trunkAllows(port, vlan)
                : port.accessVlan === vlan;
        });
        return {
            up: !iface.shutdown && vlanExists(config, vlan) && member,
            segment: analysis.segmentOf(`${device}|vlan${vlan}`),
        };
    }
    const parent = parentInterface(name);
    const tagged = !isSubinterface(name) || Boolean(iface.dot1q);
    const routed = !isSwitchKind(network.spec(device).kind) || !iface.switchport;
    return { up: !iface.shutdown && routed && tagged && up(parent), segment: analysis.segmentOf(`${device}|${name}`) };
}

/* ── STP ──────────────────────────────────────────────────────────────────────────────────── */

export function portCost(iface: InterfaceConfig): number {
    if (iface.stpCost) return iface.stpCost;
    return iface.name.startsWith("GigabitEthernet") ? 4 : 19;
}

function portNumber(network: Network, device: string, port: string): number {
    return network.spec(device).ports.indexOf(port) + 1;
}

function computeStp(
    network: Network,
    ports: Map<string, PortStatus>,
    carry: (device: string, port: string) => { untagged: string | null; tagged: Map<number, string> },
    bundles: Map<string, Bundle>,
    bundleOf: Map<string, string>,
): Map<string, Map<number, StpBridge>> {
    const bundled = (device: string, port: string): Bundle | undefined => {
        const name = bundleOf.get(key(device, port));
        return name ? bundles.get(key(device, name)) : undefined;
    };
    const cost = (device: string, port: string): number => {
        const iface = network.config(device).interfaces[port]!;
        const bundle = bundled(device, port);
        return bundle ? bundleCost(port, bundle.members.filter(member => member.flag === "P").length) : portCost(iface);
    };
    const result = new Map<string, Map<number, StpBridge>>();
    const switches = [...network.devices.keys()].filter(id => isSwitchKind(network.spec(id).kind));
    const vlans = new Set<number>();
    for (const id of switches) for (const vlan of Object.keys(network.config(id).vlans)) vlans.add(Number(vlan));

    for (const vlan of [...vlans].sort((a, b) => a - b)) {
        const members = switches.filter(id => vlanExists(network.config(id), vlan));
        const bid = (id: string) => ({
            priority: (network.config(id).stpPriority[vlan] ?? 32768) + vlan,
            mac: network.bridgeMac(id),
        });
        const lowerBid = (a: string, b: string) => {
            const x = bid(a);
            const y = bid(b);
            return x.priority !== y.priority ? x.priority - y.priority : compareMac(x.mac, y.mac);
        };

        /** Ports of a switch that carry this VLAN (any up layer-2 port in it). */
        const inVlan = (id: string, port: string): "untagged" | "tagged" | null => {
            const iface = network.config(id).interfaces[port];
            if (!iface?.switchport || ports.get(key(id, port))?.state !== "up") return null;
            const c = carry(id, port);
            if (c.untagged === `${id}|vlan${vlan}`) return "untagged";
            if (c.tagged.get(vlan)) return "tagged";
            return null;
        };

        // Switch-to-switch links that carry the VLAN on both sides.
        interface Edge {
            a: string;
            pa: string;
            b: string;
            pb: string;
        }
        const edges: Edge[] = [];
        /** "device|Port-channel1" → the one of its ports that stands for the whole bundle. */
        const standIn = new Map<string, string>();
        for (const link of network.links) {
            const [a, pa] = link.a;
            const [b, pb] = link.b;
            if (!members.includes(a) || !members.includes(b)) continue;
            const ta = inVlan(a, pa);
            const tb = inVlan(b, pb);
            if (!ta || !tb || ta !== tb) continue;
            const name = bundleOf.get(key(a, pa));
            if (name) {
                if (standIn.has(key(a, name))) continue;
                standIn.set(key(a, name), pa);
                standIn.set(key(b, bundleOf.get(key(b, pb))!), pb);
            }
            edges.push({ a, pa, b, pb });
        }

        // Components and their roots.
        const distance = new Map<string, number>();
        const rootOf = new Map<string, string>();
        const unvisited = new Set(members);
        while (unvisited.size > 0) {
            // Flood a component, then pick its lowest bridge id.
            const start = [...unvisited][0]!;
            const component: string[] = [];
            const queue = [start];
            unvisited.delete(start);
            while (queue.length) {
                const node = queue.shift()!;
                component.push(node);
                for (const edge of edges) {
                    const next = edge.a === node ? edge.b : edge.b === node ? edge.a : null;
                    if (next && unvisited.has(next)) {
                        unvisited.delete(next);
                        queue.push(next);
                    }
                }
            }
            const root = [...component].sort(lowerBid)[0]!;
            for (const node of component) rootOf.set(node, root);
            // Dijkstra for root path costs.
            distance.set(root, 0);
            const done = new Set<string>();
            while (done.size < component.length) {
                let best: string | null = null;
                for (const node of component) {
                    if (done.has(node) || !distance.has(node)) continue;
                    if (best === null || distance.get(node)! < distance.get(best)!) best = node;
                }
                if (best === null) break;
                done.add(best);
                for (const edge of edges) {
                    const [here, there, therePort] =
                        edge.a === best
                            ? [edge.a, edge.b, edge.pb]
                            : edge.b === best
                              ? [edge.b, edge.a, edge.pa]
                              : [null, null, null];
                    if (!here || !there || done.has(there)) continue;
                    const next = distance.get(best)! + cost(there, therePort!);
                    if (!distance.has(there) || next < distance.get(there)!) distance.set(there, next);
                }
            }
        }

        const portId = (id: string, port: string) => `128.${portNumber(network, id, port)}`;

        // Root port per non-root bridge.
        const rootPort = new Map<string, string>();
        for (const id of members) {
            if (rootOf.get(id) === id) continue;
            let best: { port: string; total: number; neighbor: string; neighborPort: number; own: number } | null =
                null;
            for (const edge of edges) {
                const [port, neighbor, neighborPortName] =
                    edge.a === id
                        ? [edge.pa, edge.b, edge.pb]
                        : edge.b === id
                          ? [edge.pb, edge.a, edge.pa]
                          : [null, null, null];
                if (!port || !neighbor) continue;
                const total = (distance.get(neighbor) ?? Infinity) + cost(id, port);
                const candidate = {
                    port,
                    total,
                    neighbor,
                    neighborPort: portNumber(network, neighbor, neighborPortName!),
                    own: portNumber(network, id, port),
                };
                if (
                    !best ||
                    candidate.total < best.total ||
                    (candidate.total === best.total &&
                        (lowerBid(candidate.neighbor, best.neighbor) < 0 ||
                            (candidate.neighbor === best.neighbor &&
                                (candidate.neighborPort < best.neighborPort ||
                                    (candidate.neighborPort === best.neighborPort && candidate.own < best.own)))))
                )
                    best = candidate;
            }
            if (best) rootPort.set(id, best.port);
        }

        // Designated side of every switch-to-switch link; the other side is root or alternate.
        const role = new Map<string, StpRole>();
        for (const edge of edges) {
            const aKey = key(edge.a, edge.pa);
            const bKey = key(edge.b, edge.pb);
            const ca = distance.get(edge.a) ?? Infinity;
            const cb = distance.get(edge.b) ?? Infinity;
            let aWins: boolean;
            if (ca !== cb) aWins = ca < cb;
            else if (edge.a !== edge.b && lowerBid(edge.a, edge.b) !== 0) aWins = lowerBid(edge.a, edge.b) < 0;
            else aWins = portNumber(network, edge.a, edge.pa) < portNumber(network, edge.b, edge.pb);
            const [winKey, loseKey, loser, losePort] = aWins
                ? [aKey, bKey, edge.b, edge.pb]
                : [bKey, aKey, edge.a, edge.pa];
            role.set(winKey, "Desg");
            role.set(loseKey, rootPort.get(loser) === losePort ? "Root" : "Altn");
        }

        for (const id of members) {
            const config = network.config(id);
            const own = bid(id);
            const root = rootOf.get(id)!;
            const rootBid = bid(root);
            const list: StpPort[] = [];
            for (const port of network.spec(id).ports) {
                if (!inVlan(id, port)) continue;
                const iface = config.interfaces[port]!;
                const bundle = bundled(id, port);
                if (bundle && list.some(entry => entry.port === bundle.name)) continue;
                const r = role.get(key(id, (bundle && standIn.get(key(id, bundle.name))) || port)) ?? "Desg";
                list.push({
                    port: bundle?.name ?? port,
                    role: r,
                    state: r === "Altn" ? "BLK" : "FWD",
                    cost: cost(id, port),
                    portId: bundle ? `128.${64 + bundle.group}` : portId(id, port),
                    edge: iface.portfast,
                    members: bundle?.members.filter(member => member.flag === "P").map(member => member.port),
                });
            }
            const bridges = result.get(id) ?? new Map<number, StpBridge>();
            bridges.set(vlan, {
                vlan,
                priority: own.priority,
                mac: own.mac,
                rootPriority: rootBid.priority,
                rootMac: rootBid.mac,
                rootCost: distance.get(id) ?? 0,
                rootPort: rootPort.has(id) ? (bundleOf.get(key(id, rootPort.get(id)!)) ?? rootPort.get(id)) : undefined,
                isRoot: root === id,
                ports: list,
            });
            result.set(id, bridges);
        }
    }
    return result;
}

/* ── OSPF ─────────────────────────────────────────────────────────────────────────────────── */

interface OspfState {
    routerIds: Map<string, Ip>;
    interfaces: Map<string, OspfInterface[]>;
    neighbors: Map<string, OspfNeighbor[]>;
    /** Shortest paths: router → (destination router → { cost, first hops }). */
    paths: Map<string, Map<string, { cost: number; hops: { ip: Ip; iface: string }[] }>>;
}

export function ospfCost(config: DeviceConfig, iface: InterfaceConfig): number {
    if (iface.ospfCost) return iface.ospfCost;
    const reference = (config.ospf?.referenceBandwidth ?? 100) * 1000;
    const bandwidth = iface.name.startsWith("Loopback") ? 8_000_000 : bandwidthOf(parentInterface(iface.name));
    return Math.max(1, Math.floor(reference / bandwidth));
}

function isPassive(config: DeviceConfig, name: string): boolean {
    const ospf = config.ospf;
    if (!ospf) return false;
    if (ospf.passiveDefault) return !ospf.activeExceptions.includes(name);
    return ospf.passive.includes(name);
}

function computeOspf(network: Network, l3: L3Interface[], routers: string[]): OspfState {
    const state: OspfState = { routerIds: new Map(), interfaces: new Map(), neighbors: new Map(), paths: new Map() };
    for (const id of routers) {
        const config = network.config(id);
        if (!config.ospf) continue;
        const ospf = config.ospf;
        const mine = l3.filter(entry => entry.device === id && entry.up);
        const enabled: OspfInterface[] = [];
        for (const entry of mine) {
            const iface = config.interfaces[entry.name]!;
            let area: number | undefined;
            if (iface.ospfArea && iface.ospfArea.pid === ospf.pid) area = iface.ospfArea.area;
            else {
                // The most specific matching network statement wins.
                let bestBits = -1;
                for (const statement of ospf.networks) {
                    if (!wildcardMatch(entry.ip, statement.address, statement.wildcard)) continue;
                    const bits = 32 - popcount(statement.wildcard);
                    if (bits > bestBits) {
                        bestBits = bits;
                        area = statement.area;
                    }
                }
            }
            if (area === undefined) continue;
            enabled.push({
                name: entry.name,
                area,
                cost: ospfCost(config, iface),
                passive: isPassive(config, entry.name) || entry.name.startsWith("Loopback"),
                ip: entry.ip,
                mask: entry.mask,
                role: entry.name.startsWith("Loopback") ? "LOOP" : "DR",
            });
        }
        // Router id: configured, else the highest loopback, else the highest active address.
        let rid = ospf.routerId;
        if (rid === undefined) {
            const loopbacks = mine.filter(entry => entry.name.startsWith("Loopback")).map(entry => entry.ip);
            const pool = loopbacks.length ? loopbacks : mine.map(entry => entry.ip);
            if (pool.length) rid = Math.max(...pool) >>> 0;
        }
        if (rid === undefined) continue;
        state.routerIds.set(id, rid);
        state.interfaces.set(id, enabled);
    }

    // Adjacencies: same segment, same subnet and mask, same area, neither passive, different router ids.
    type Adj = { from: string; to: string; iface: string; cost: number; peerIp: Ip };
    const adjacencies: Adj[] = [];
    const segmentOf = (device: string, name: string) =>
        l3.find(entry => entry.device === device && entry.name === name)!.segment;
    for (const [a, list] of state.interfaces) {
        state.neighbors.set(a, []);
        for (const ia of list) {
            if (ia.passive) continue;
            for (const [b, other] of state.interfaces) {
                if (a === b) continue;
                for (const ib of other) {
                    if (ib.passive || ib.area !== ia.area || ib.mask !== ia.mask) continue;
                    if (networkOf(ia.ip, ia.mask) !== networkOf(ib.ip, ib.mask)) continue;
                    if (segmentOf(a, ia.name) !== segmentOf(b, ib.name)) continue;
                    if (state.routerIds.get(a) === state.routerIds.get(b)) continue;
                    adjacencies.push({ from: a, to: b, iface: ia.name, cost: ia.cost, peerIp: ib.ip });
                }
            }
        }
    }
    // DR/BDR per segment: highest router id wins (all priorities default 1).
    const bySegment = new Map<string, { device: string; iface: string }[]>();
    for (const [device, list] of state.interfaces) {
        for (const entry of list) {
            if (entry.passive) continue;
            const segment = segmentOf(device, entry.name);
            const members = bySegment.get(segment) ?? [];
            members.push({ device, iface: entry.name });
            bySegment.set(segment, members);
        }
    }
    /** The routers that see each other on this interface's segment, highest router id first. */
    const rankedOn = (device: string, iface: string) => {
        const segment = segmentOf(device, iface);
        const members = (bySegment.get(segment) ?? []).filter(member =>
            adjacencies.some(adj => adj.from === member.device && adj.iface === member.iface),
        );
        return [...members].sort((x, y) => state.routerIds.get(y.device)! - state.routerIds.get(x.device)!);
    };
    const roleOf = (device: string, iface: string): OspfNeighbor["role"] => {
        const ranked = rankedOn(device, iface);
        if (ranked[0]?.device === device) return "DR";
        if (ranked[1]?.device === device) return "BDR";
        return "DROTHER";
    };
    for (const [device, list] of state.interfaces) {
        for (const entry of list) {
            if (entry.role === "LOOP") continue;
            const self = { routerId: state.routerIds.get(device)!, address: entry.ip };
            const ranked = entry.passive ? [] : rankedOn(device, entry.name);
            if (ranked.length === 0) {
                // Nobody else speaks OSPF here: after the wait time the router elects itself.
                entry.dr = self;
                continue;
            }
            const describe = (member: { device: string; iface: string } | undefined) => {
                if (!member) return undefined;
                const theirs = state.interfaces.get(member.device)!.find(item => item.name === member.iface)!;
                return { routerId: state.routerIds.get(member.device)!, address: theirs.ip };
            };
            entry.role = roleOf(device, entry.name);
            entry.dr = describe(ranked[0]);
            entry.bdr = describe(ranked[1]);
        }
    }
    for (const adj of adjacencies) {
        const peerIface = state.interfaces.get(adj.to)!.find(entry => entry.ip === adj.peerIp)!;
        const myRole = roleOf(adj.from, adj.iface);
        const theirRole = roleOf(adj.to, peerIface.name);
        state.neighbors.get(adj.from)!.push({
            neighbor: adj.to,
            routerId: state.routerIds.get(adj.to)!,
            address: adj.peerIp,
            iface: adj.iface,
            role: theirRole,
            state: myRole === "DROTHER" && theirRole === "DROTHER" ? "2WAY" : "FULL",
        });
    }

    // Shortest paths from every OSPF router.
    for (const source of state.interfaces.keys()) {
        const dist = new Map<string, { cost: number; hops: { ip: Ip; iface: string }[] }>();
        dist.set(source, { cost: 0, hops: [] });
        const done = new Set<string>();
        for (;;) {
            let best: string | null = null;
            for (const [node, entry] of dist) {
                if (done.has(node)) continue;
                if (best === null || entry.cost < dist.get(best)!.cost) best = node;
            }
            if (best === null) break;
            done.add(best);
            const here = dist.get(best)!;
            for (const adj of adjacencies) {
                if (adj.from !== best || done.has(adj.to)) continue;
                const total = here.cost + adj.cost;
                const hops = best === source ? [{ ip: adj.peerIp, iface: adj.iface }] : here.hops;
                const known = dist.get(adj.to);
                if (!known || total < known.cost) dist.set(adj.to, { cost: total, hops: [...hops] });
                else if (total === known.cost) {
                    for (const hop of hops) {
                        if (!known.hops.some(h => h.ip === hop.ip && h.iface === hop.iface)) known.hops.push(hop);
                    }
                }
            }
        }
        state.paths.set(source, dist);
    }
    return state;
}

function popcount(value: number): number {
    let v = value >>> 0;
    let count = 0;
    while (v) {
        count += v & 1;
        v >>>= 1;
    }
    return count;
}

/* ── Routing tables ───────────────────────────────────────────────────────────────────────── */

const routeKey = (network: Ip, prefix: number) => `${network}/${prefix}`;

/** The longest-prefix match in a table, or undefined. */
export function lookup(table: readonly Route[], destination: Ip): Route | undefined {
    let best: Route | undefined;
    for (const route of table) {
        if (!inNetwork(destination, route.network, route.mask)) continue;
        if (!best || route.prefix > best.prefix) best = route;
    }
    return best;
}

function buildTable(network: Network, id: string, l3: L3Interface[], ospf: OspfState): Route[] {
    const config = network.config(id);
    const candidates = new Map<string, Route[]>();
    const add = (route: Route) => {
        const list = candidates.get(routeKey(route.network, route.prefix)) ?? [];
        list.push(route);
        candidates.set(routeKey(route.network, route.prefix), list);
    };

    const connected: Route[] = [];
    for (const entry of l3) {
        if (entry.device !== id || !entry.up) continue;
        const prefix = maskToPrefix(entry.mask)!;
        const route: Route = {
            code: "C",
            network: networkOf(entry.ip, entry.mask),
            mask: entry.mask,
            prefix,
            distance: 0,
            metric: 0,
            hops: [{ iface: entry.name }],
        };
        connected.push(route);
        add(route);
        if (prefix < 32)
            add({
                code: "L",
                network: entry.ip,
                mask: prefixToMask(32),
                prefix: 32,
                distance: 0,
                metric: 0,
                hops: [{ iface: entry.name }],
            });
    }

    // OSPF routes.
    const myAreas = new Set((ospf.interfaces.get(id) ?? []).map(entry => entry.area));
    const paths = ospf.paths.get(id);
    if (paths) {
        const best = new Map<string, Route>();
        for (const [target, path] of paths) {
            if (target === id) continue;
            for (const stub of ospf.interfaces.get(target) ?? []) {
                const isLoop = stub.name.startsWith("Loopback");
                const mask = isLoop ? prefixToMask(32) : stub.mask;
                const net = networkOf(stub.ip, mask);
                const prefix = maskToPrefix(mask)!;
                const k = routeKey(net, prefix);
                const metric = path.cost + stub.cost;
                const existing = best.get(k);
                const route: Route = {
                    code: myAreas.has(stub.area) ? "O" : "O IA",
                    network: net,
                    mask,
                    prefix,
                    distance: 110,
                    metric,
                    hops: path.hops.map(hop => ({ ...hop })),
                };
                if (!existing || metric < existing.metric) best.set(k, route);
                else if (metric === existing.metric) {
                    for (const hop of route.hops)
                        if (!existing.hops.some(h => h.ip === hop.ip && h.iface === hop.iface)) existing.hops.push(hop);
                }
            }
        }
        for (const route of best.values()) add(route);
    }

    // Static routes: installed when the next hop resolves (through any non-recursive route) or the exit is up.
    const resolvable = (ip: Ip) => {
        const table = [...candidates.values()].flat().filter(route => route.code !== "S" && route.code !== "S*");
        const route = lookup(table, ip);
        return route !== undefined;
    };
    for (const route of config.staticRoutes) {
        const prefix = maskToPrefix(route.mask)!;
        const isDefault = prefix === 0;
        if (route.exitInterface) {
            const up = l3.some(entry => entry.device === id && entry.name === route.exitInterface && entry.up);
            if (!up) continue;
            add({
                code: isDefault ? "S*" : "S",
                network: route.network,
                mask: route.mask,
                prefix,
                distance: route.distance,
                metric: 0,
                hops: [{ iface: route.exitInterface, ip: route.nextHop }],
            });
            continue;
        }
        if (route.nextHop === undefined || !resolvable(route.nextHop)) continue;
        // A next hop that is one of our own addresses is refused by IOS; skip it here as well.
        if (l3.some(entry => entry.device === id && entry.ip === route.nextHop)) continue;
        add({
            code: isDefault ? "S*" : "S",
            network: route.network,
            mask: route.mask,
            prefix,
            distance: route.distance,
            metric: 0,
            hops: [{ ip: route.nextHop, iface: "" }],
        });
    }

    const table: Route[] = [];
    for (const list of candidates.values()) {
        const lowest = Math.min(...list.map(route => route.distance));
        const winners = list.filter(route => route.distance === lowest);
        const first = winners[0]!;
        if (winners.length > 1) {
            const merged: Route = { ...first, hops: winners.flatMap(route => route.hops) };
            table.push(merged);
        } else table.push(first);
    }
    // Resolve the exit interface of recursive next hops.
    for (const route of table) {
        for (const hop of route.hops) {
            if (hop.iface || hop.ip === undefined) continue;
            let target = hop.ip;
            for (let depth = 0; depth < 6; depth += 1) {
                const via = lookup(
                    table.filter(r => r !== route),
                    target,
                );
                if (!via) break;
                const next = via.hops[0]!;
                if (via.code === "C") {
                    hop.iface = next.iface;
                    break;
                }
                if (next.ip === undefined) {
                    hop.iface = next.iface;
                    break;
                }
                target = next.ip;
            }
        }
    }
    return sortTable(table);
}

function sortTable(table: Route[]): Route[] {
    return table.sort(
        (a, b) => a.network - b.network || a.prefix - b.prefix || (a.code === "L" ? 1 : 0) - (b.code === "L" ? 1 : 0),
    );
}

function applyDefaultOrigination(network: Network, routes: Map<string, Route[]>, ospf: OspfState) {
    for (const [origin, table] of routes) {
        const config = network.config(origin);
        if (!config.ospf?.defaultOriginate || !ospf.routerIds.has(origin)) continue;
        const hasDefault = table.some(route => route.prefix === 0 && route.code !== "O*E2");
        if (!hasDefault) continue;
        for (const [id, paths] of ospf.paths) {
            if (id === origin) continue;
            const path = paths.get(origin);
            if (!path) continue;
            const target = routes.get(id)!;
            const existing = target.find(route => route.prefix === 0);
            if (existing && existing.distance <= 110) {
                if (existing.code === "O*E2") {
                    for (const hop of path.hops)
                        if (!existing.hops.some(h => h.ip === hop.ip)) existing.hops.push({ ...hop });
                }
                continue;
            }
            if (existing) target.splice(target.indexOf(existing), 1);
            target.push({
                code: "O*E2",
                network: 0,
                mask: 0,
                prefix: 0,
                distance: 110,
                metric: 1,
                hops: path.hops.map(h => ({ ...h })),
            });
            sortTable(target);
        }
    }
}

/* ── DHCP ─────────────────────────────────────────────────────────────────────────────────── */

function poolFor(
    config: DeviceConfig,
    subnet: Ip,
    mask: Ip,
): { name: string; pool: NonNullable<DeviceConfig["dhcpPools"][string]> } | null {
    for (const pool of Object.values(config.dhcpPools)) {
        if (!pool.network) continue;
        if (pool.network.mask === mask && networkOf(pool.network.address, pool.network.mask) === subnet)
            return { name: pool.name, pool };
    }
    return null;
}

function findLease(network: Network, analysis: Analysis, host: string, segment: string): Lease | null {
    const mac = network.mac(host, network.spec(host).ports[0]!);
    const taken = new Set<Ip>([
        ...analysis.l3.map(entry => entry.ip),
        ...analysis.leases.map(lease => lease.ip),
        ...[...analysis.hostAddresses.values()].flatMap(a => (a ? [a.ip] : [])),
    ]);
    // A server on a PC (the rogue one) answers before anything else on the segment.
    for (const [id, other] of network.hosts) {
        const offer = other.dhcpServer;
        if (!offer || id === host) continue;
        const port = network.spec(id).ports[0]!;
        if (analysis.ports.get(key(id, port))?.state !== "up" || analysis.segmentOf(`${id}|nic`) !== segment) continue;
        const path = switchPath(network, analysis, id, port, host) ?? undefined;
        if (path && !offerPasses(network, path)) continue;
        let candidate = offer.first;
        while (taken.has(candidate)) candidate = (candidate + 1) >>> 0;
        return {
            host,
            ip: candidate,
            mask: offer.mask,
            gateway: offer.gateway,
            dns: offer.dns,
            server: id,
            pool: "",
            mac,
            via: id,
            path,
        };
    }
    const servers = analysis.l3.filter(
        entry =>
            entry.up &&
            entry.segment === segment &&
            !isHostKind(network.spec(entry.device).kind) &&
            network.config(entry.device).ipRouting,
    );
    for (const relay of servers) {
        const config = network.config(relay.device);
        const subnet = networkOf(relay.ip, relay.mask);
        const path = relay.name.startsWith("Vlan")
            ? undefined
            : (switchPath(
                  network,
                  analysis,
                  relay.device,
                  parentInterface(relay.name),
                  host,
                  config.interfaces[relay.name]?.dot1q?.vlan,
              ) ?? undefined);
        if (path && !offerPasses(network, path)) continue;
        // A request with option 82 but no relay address is thrown away, unless the router trusts it.
        if (path && addsOption82(network, path) && !config.relayTrustAll) continue;
        let server = relay.device;
        let found = poolFor(config, subnet, relay.mask);
        if (!found) {
            const iface = config.interfaces[relay.name]!;
            for (const helper of iface.helpers) {
                const owner = analysis.l3.find(
                    entry => entry.ip === helper && entry.up && !isHostKind(network.spec(entry.device).kind),
                );
                if (!owner) continue;
                const quiet = { dry: true, ignoreAcl: true, ignoreDai: true };
                const there = deliver(
                    network,
                    analysis,
                    relay.device,
                    { src: relay.ip, dst: helper, protocol: "udp", port: 67 },
                    quiet,
                );
                if (!there.ok) continue;
                const back = deliver(
                    network,
                    analysis,
                    owner.device,
                    { src: helper, dst: relay.ip, protocol: "udp", port: 68 },
                    quiet,
                );
                if (!back.ok) continue;
                const remote = poolFor(network.config(owner.device), subnet, relay.mask);
                if (remote) {
                    found = remote;
                    server = owner.device;
                    break;
                }
            }
        }
        if (!found?.pool.network) continue;
        const { address, mask } = found.pool.network;
        const serverConfig = network.config(server);
        const base = networkOf(address, mask);
        const top = (base | (~mask >>> 0)) >>> 0;
        for (let candidate = (base + 1) >>> 0; candidate < top; candidate = (candidate + 1) >>> 0) {
            if (taken.has(candidate)) continue;
            if (serverConfig.dhcpExcluded.some(([low, high]) => candidate >= low && candidate <= high)) continue;
            return {
                host,
                ip: candidate,
                mask,
                gateway: found.pool.defaultRouter,
                dns: found.pool.dns,
                server,
                pool: found.name,
                mac,
                via: relay.device,
                path,
            };
        }
    }
    return null;
}

/* ── ACLs ─────────────────────────────────────────────────────────────────────────────────── */

export interface Packet {
    src: Ip;
    dst: Ip;
    protocol: "icmp" | "tcp" | "udp";
    /** Destination port (tcp/udp). */
    port?: number;
    /** Source port (tcp/udp), or the ICMP identifier. */
    sourcePort?: number;
    /** A reply (TCP ACK set): what `established` in an ACL matches. */
    reply?: boolean;
}

function addressMatches(address: AclAddress, ip: Ip): boolean {
    if (address.kind === "any") return true;
    if (address.kind === "host") return address.ip === ip;
    return wildcardMatch(ip, address.ip, address.wildcard);
}

function portMatches(rule: AclPort | undefined, port: number | undefined): boolean {
    if (!rule) return true;
    if (port === undefined) return false;
    switch (rule.op) {
        case "eq":
            return port === rule.port;
        case "neq":
            return port !== rule.port;
        case "gt":
            return port > rule.port;
        case "lt":
            return port < rule.port;
        case "range":
            return port >= rule.port && port <= rule.to;
    }
}

/** The first matching entry (and whether it permits); no match is the implicit deny. */
export function evaluateAcl(acl: Acl | undefined, packet: Packet): { permit: boolean; entry?: number } {
    // An access-group naming a list that does not exist (or has no lines yet) filters nothing.
    if (!acl || acl.entries.length === 0) return { permit: true };
    for (let index = 0; index < acl.entries.length; index += 1) {
        const entry = acl.entries[index]!;
        if (acl.type === "standard") {
            if (addressMatches(entry.source, packet.src)) return { permit: entry.action === "permit", entry: index };
            continue;
        }
        if (entry.protocol !== "ip" && entry.protocol !== packet.protocol) continue;
        if (entry.icmp && (entry.icmp === "echo-reply") !== Boolean(packet.reply)) continue;
        if (!addressMatches(entry.source, packet.src) || !addressMatches(entry.destination, packet.dst)) continue;
        if (entry.protocol === "tcp" || entry.protocol === "udp") {
            if (!portMatches(entry.sourcePort, packet.sourcePort) || !portMatches(entry.destinationPort, packet.port))
                continue;
            if (entry.established && !packet.reply) continue;
        }
        return { permit: entry.action === "permit", entry: index };
    }
    return { permit: false };
}

/* ── Forwarding ───────────────────────────────────────────────────────────────────────────── */

export type DropReason =
    | "no-address"
    | "no-gateway"
    | "no-route"
    | "no-arp"
    | "acl"
    | "firewall"
    | "ttl"
    | "refused"
    | "down";

export interface Hop {
    device: string;
    /** The address the device received the packet on (what traceroute shows). */
    ip?: Ip;
}

export interface Delivery {
    ok: boolean;
    hops: Hop[];
    /** Where it ended: the destination on success, the device that dropped it otherwise. */
    at: string;
    reason?: DropReason;
    /** The address the destination saw as source, after NAT (for the reply). */
    seenSource: Ip;
    /** The destination address after NAT, as delivered. */
    seenDestination: Ip;
    /** The source port (or ICMP id) the destination saw, after NAT. */
    seenSourcePort?: number;
    /** ARP entries learned on the way (device, ip, mac), and NAT translations made. */
    learned: { device: string; ip: Ip; mac: string }[];
    created: { router: string; translation: Translation }[];
    aclHits: { device: string; acl: string; entry: number }[];
    /** A router answered "unreachable" (shown as U by IOS ping, "Destination host unreachable" by hosts). */
    unreachableFrom?: Ip;
    /** Routers whose firewall inspected this packet: they let the reply back in. */
    inspected: string[];
    /** A host that put itself in the middle with a forged ARP answer. */
    interceptedBy?: string;
}

interface DeliverOptions {
    dry?: boolean;
    ignoreAcl?: boolean;
    ignoreDai?: boolean;
    /** Routers that saw the request and therefore expect this reply. */
    sessions?: readonly string[];
    /** Translations made earlier in the same exchange (the way there), not yet committed. */
    staged?: readonly { router: string; translation: Translation }[];
}

/** The address a device would answer on and send from (hosts: their card; routers: any up interface). */
export function ownsAddress(analysis: Analysis, device: string, ip: Ip): boolean {
    return analysis.l3.some(entry => entry.device === device && entry.ip === ip && entry.up);
}

function stationOnSegment(analysis: Analysis, segment: string, ip: Ip): L3Interface | undefined {
    return analysis.l3.find(entry => entry.segment === segment && entry.ip === ip && entry.up);
}

function proxyArp(network: Network, analysis: Analysis, egress: L3Interface, target: Ip): L3Interface | undefined {
    for (const entry of analysis.l3) {
        if (entry.segment !== egress.segment || !entry.up || entry.device === egress.device) continue;
        if (!routes(network, entry.device)) continue;
        const route = lookup(analysis.routes.get(entry.device) ?? [], target);
        if (route && route.hops[0]?.iface !== entry.name) return entry;
    }
    return undefined;
}

/** A device that forwards between subnets (router, or layer-3 switch with `ip routing`). */
function routes(network: Network, device: string): boolean {
    return network.devices.has(device) && network.config(device).ipRouting;
}

/** Hosts and non-routing switches: where do they send a packet for `dst`? */
function hostNextHop(
    network: Network,
    analysis: Analysis,
    device: string,
    dst: Ip,
): { nic: L3Interface; nextHop: Ip } | DropReason {
    const nics = analysis.l3.filter(entry => entry.device === device && entry.up);
    if (nics.length === 0) return "no-address";
    const local = nics.find(entry => inNetwork(dst, entry.ip, entry.mask));
    if (local) return { nic: local, nextHop: dst };
    let gateway: Ip | undefined;
    if (network.hosts.has(device)) gateway = analysis.hostAddresses.get(device)?.gateway;
    else gateway = network.config(device).defaultGateway;
    if (gateway === undefined) return "no-gateway";
    const nic = nics.find(entry => inNetwork(gateway!, entry.ip, entry.mask));
    if (!nic) return "no-gateway";
    return { nic, nextHop: gateway };
}

const EPHEMERAL = 49152;

export function deliver(
    network: Network,
    analysis: Analysis,
    from: string,
    packet: Packet,
    options: DeliverOptions = {},
): Delivery {
    const result: Delivery = {
        ok: false,
        hops: [{ device: from }],
        at: from,
        seenSource: packet.src,
        seenDestination: packet.dst,
        learned: [],
        created: [],
        aclHits: [],
        inspected: [],
    };
    const working = new Map<string, Translation[]>();
    for (const [router, list] of network.translations)
        working.set(
            router,
            list.map(entry => ({ ...entry })),
        );
    for (const { router, translation } of options.staged ?? [])
        working.set(router, [...(working.get(router) ?? []), translation]);

    let current = from;
    let arrivedOn: string | null = null;
    let p: Packet = { ...packet };
    if (p.sourcePort === undefined) p.sourcePort = (p.protocol === "icmp" ? 1 : EPHEMERAL) + (packet.src & 1023);

    for (let ttl = 0; ttl < 32; ttl += 1) {
        result.at = current;
        const isRouter = routes(network, current);

        // Inbound ACL.
        if (isRouter && arrivedOn && !options.ignoreAcl) {
            const iface = network.config(current).interfaces[arrivedOn];
            const name = iface?.accessGroup.in;
            if (name) {
                const verdict = evaluateAcl(network.config(current).acls[name], p);
                if (verdict.entry !== undefined)
                    result.aclHits.push({ device: current, acl: name, entry: verdict.entry });
                if (!verdict.permit) return { ...result, reason: "acl" };
            }
        }

        // NAT, outside → inside: untranslate the destination.
        if (isRouter && arrivedOn && network.config(current).interfaces[arrivedOn]?.nat === "outside") {
            const config = network.config(current);
            const fixed = config.nat.statics.find(entry => entry.global === p.dst);
            if (fixed) p = { ...p, dst: fixed.local };
            else {
                const dynamic = (working.get(current) ?? []).find(
                    entry =>
                        !entry.static &&
                        entry.insideGlobal === p.dst &&
                        entry.protocol === p.protocol &&
                        entry.globalPort === p.port,
                );
                if (dynamic) p = { ...p, dst: dynamic.insideLocal, port: dynamic.localPort };
            }
        }

        // Arrived?
        if (ownsAddress(analysis, current, p.dst)) {
            result.ok = true;
            result.seenSource = p.src;
            result.seenDestination = p.dst;
            result.seenSourcePort = p.sourcePort;
            if (p.protocol !== "icmp" && !p.reply && !answers(network, current, p))
                return { ...result, ok: false, reason: "refused" };
            return result;
        }
        if (!isRouter && arrivedOn) {
            // A host or switch that is not the destination drops it.
            return { ...result, reason: "no-route" };
        }

        // Where next?
        let egress: L3Interface | undefined;
        let nextHop: Ip;
        if (isRouter) {
            const table = analysis.routes.get(current) ?? [];
            const route = lookup(table, p.dst);
            if (!route) {
                const from = arrivedOn
                    ? analysis.l3.find(e => e.device === current && e.name === arrivedOn)?.ip
                    : undefined;
                return { ...result, reason: "no-route", unreachableFrom: from };
            }
            const hop = route.hops[0]!;
            egress = analysis.l3.find(entry => entry.device === current && entry.name === hop.iface && entry.up);
            nextHop = route.code === "C" || hop.ip === undefined ? p.dst : hop.ip;
            if (!egress) return { ...result, reason: "no-route" };
        } else {
            const choice = hostNextHop(network, analysis, current, p.dst);
            if (typeof choice === "string") return { ...result, reason: choice };
            egress = choice.nic;
            nextHop = choice.nextHop;
        }

        // NAT, inside → outside: translate the source.
        if (isRouter && arrivedOn) {
            const config = network.config(current);
            const inIface = config.interfaces[arrivedOn];
            const outIface = config.interfaces[egress.name];
            if (inIface?.nat === "inside" && outIface?.nat === "outside") {
                const fixed = config.nat.statics.find(entry => entry.local === p.src);
                if (fixed) p = { ...p, src: fixed.global };
                else {
                    for (const rule of config.nat.dynamic) {
                        const acl = config.acls[rule.acl];
                        if (!acl || acl.entries.length === 0 || !evaluateAcl(acl, { ...p, dst: p.dst }).permit)
                            continue;
                        let global: Ip | undefined;
                        if (rule.interface)
                            global = analysis.l3.find(
                                e => e.device === current && e.name === rule.interface && e.up,
                            )?.ip;
                        else if (rule.pool) global = config.nat.pools.find(pool => pool.name === rule.pool)?.start;
                        if (global === undefined) continue;
                        const list = working.get(current) ?? [];
                        let entry = list.find(
                            t =>
                                !t.static &&
                                t.insideLocal === p.src &&
                                t.protocol === p.protocol &&
                                t.localPort === p.sourcePort &&
                                t.outsideGlobal === p.dst,
                        );
                        if (!entry) {
                            const used = new Set(list.filter(t => t.insideGlobal === global).map(t => t.globalPort));
                            let port = p.sourcePort ?? EPHEMERAL;
                            while (used.has(port)) port += 1;
                            entry = {
                                protocol: p.protocol,
                                insideLocal: p.src,
                                insideGlobal: global,
                                outsideLocal: p.dst,
                                outsideGlobal: p.dst,
                                localPort: p.sourcePort ?? port,
                                globalPort: port,
                                outsidePort: p.protocol === "icmp" ? port : (p.port ?? 0),
                                static: false,
                            };
                            list.push(entry);
                            working.set(current, list);
                            result.created.push({ router: current, translation: entry });
                        }
                        p = { ...p, src: global, sourcePort: entry.globalPort };
                        break;
                    }
                }
            }
        }

        // Outbound ACL. It filters what the router forwards, never the packets the router sends itself.
        if (isRouter && arrivedOn && !options.ignoreAcl) {
            const name = network.config(current).interfaces[egress.name]?.accessGroup.out;
            if (name) {
                const verdict = evaluateAcl(network.config(current).acls[name], p);
                if (verdict.entry !== undefined)
                    result.aclHits.push({ device: current, acl: name, entry: verdict.entry });
                if (!verdict.permit) return { ...result, reason: "acl" };
            }
        }

        // Zone firewall: what may pass from the zone it came in from to the one it goes out to.
        if (isRouter && arrivedOn && !(p.reply && options.sessions?.includes(current))) {
            const verdict = zoneVerdict(network.config(current), arrivedOn, egress.name, p);
            if (verdict === "drop") return { ...result, reason: "firewall" };
            if (verdict === "inspect") result.inspected.push(current);
        }

        // ARP for the next hop on the egress segment. A router asking for an address that is not on
        // the segment (a static route to an exit interface) gets an answer from a neighbour router
        // that knows the way: proxy ARP, on by default.
        const tunnel = egress.name.startsWith("Tunnel");
        // A tunnel has exactly one other end: nothing to ask for.
        let station = tunnel
            ? analysis.l3.find(e => e.segment === egress.segment && e.device !== current && e.up)
            : stationOnSegment(analysis, egress.segment, nextHop);
        if (!tunnel && !station && isRouter && !inNetwork(nextHop, egress.ip, egress.mask))
            station = proxyArp(network, analysis, egress, nextHop);
        if (!station || station.device === current) return { ...result, reason: "no-arp" };
        if (!tunnel) {
            const mac = station.mac;
            const sender = (entry: { device: string; name: string; ip: Ip; mac: string }) => ({
                device: entry.device,
                port: parentInterface(entry.name),
                ip: entry.ip,
                mac: entry.mac,
            });
            const inspect = !options.ignoreDai && anyArpInspection(network);
            if (
                inspect &&
                !(
                    arpPasses(network, analysis, sender(egress), station.device) &&
                    arpPasses(network, analysis, sender(station), current)
                )
            )
                return { ...result, reason: "no-arp" };
            /** A host that claims `ip` answers ARP for it too, and its answer is the one `asker` keeps. */
            const answering = (ip: Ip, asker: string, real: string) => {
                for (const [id, host] of network.hosts) {
                    if (host.arpSpoof !== ip || id === asker) continue;
                    const port = network.spec(id).ports[0]!;
                    if (
                        analysis.ports.get(key(id, port))?.state !== "up" ||
                        analysis.segmentOf(`${id}|nic`) !== egress.segment
                    )
                        continue;
                    const forged = { device: id, port, ip, mac: network.mac(id, port) };
                    if (inspect && !arpPasses(network, analysis, forged, asker)) continue;
                    result.interceptedBy = id;
                    return forged.mac;
                }
                return real;
            };
            result.learned.push({ device: current, ip: nextHop, mac: answering(nextHop, current, mac) });
            result.learned.push({
                device: station.device,
                ip: egress.ip,
                mac: answering(egress.ip, station.device, egress.mac),
            });
        }
        result.hops.push({ device: station.device, ip: station.ip });
        current = station.device;
        arrivedOn = station.name;
    }
    return { ...result, reason: "ttl" };
}

/** Does the destination accept this TCP/UDP connection? */
function answers(network: Network, device: string, packet: Packet): boolean {
    const port = packet.port ?? 0;
    if (network.hosts.has(device)) {
        const { services, aaa } = network.host(device);
        // A login server listens on the port of its protocol.
        if (aaa && port === (aaa.type === "radius" ? 1812 : 49)) return true;
        const named: Record<number, string> = {
            80: "http",
            443: "https",
            22: "ssh",
            23: "telnet",
            53: "dns",
            21: "ftp",
            25: "smtp",
            49: "tacacs",
            123: "ntp",
            514: "syslog",
            1812: "radius",
        };
        return services.includes(named[port] ?? String(port));
    }
    const config = network.config(device);
    if (port === 22) return sshReady(config) && (config.vty.transport === "ssh" || config.vty.transport === "all");
    if (port === 23)
        return (
            (config.vty.transport === "telnet" || config.vty.transport === "all") &&
            (config.aaa.newModel ||
                (config.vty.login === "local" ? config.users.length > 0 : Boolean(config.vty.password)))
        );
    if (port === 67 || port === 68) return true;
    if (packet.protocol === "udp" && port === 161) return config.monitoring.communities.length > 0;
    return false;
}

/** SSH needs a hostname of its own, a domain name, RSA keys, a local user and `login local`. */
export function sshReady(config: DeviceConfig): boolean {
    const logins = config.aaa.newModel || (config.vty.login === "local" && config.users.length > 0);
    return config.rsaBits >= 768 && Boolean(config.domainName) && logins;
}

/* ── Convenience for checks and tests ─────────────────────────────────────────────────────── */

export function addressOf(network: Network, device: string): Ip | undefined {
    const analysis = analyze(network);
    if (network.hosts.has(device)) return analysis.hostAddresses.get(device)?.ip;
    return analysis.l3.find(entry => entry.device === device && entry.up)?.ip;
}

/** The source address a device uses towards `dst` (a host's card, a router's egress interface). */
export function sourceFor(network: Network, analysis: Analysis, device: string, dst: Ip): Ip | undefined {
    if (routes(network, device)) {
        const route = lookup(analysis.routes.get(device) ?? [], dst);
        const iface = route?.hops[0]?.iface;
        const entry = analysis.l3.find(e => e.device === device && e.name === iface && e.up);
        return entry?.ip ?? analysis.l3.find(e => e.device === device && e.up)?.ip;
    }
    const choice = hostNextHop(network, analysis, device, dst);
    return typeof choice === "string" ? analysis.l3.find(e => e.device === device && e.up)?.ip : choice.nic.ip;
}

export interface RoundTrip {
    ok: boolean;
    there: Delivery;
    back?: Delivery;
    source?: Ip;
}

/** A packet there and the reply back, as a ping or a TCP handshake needs. Dry by default. */
export function roundTrip(
    network: Network,
    from: string,
    dst: Ip,
    protocol: Packet["protocol"] = "icmp",
    port?: number,
    options: DeliverOptions = { dry: true },
): RoundTrip {
    const analysis = analyze(network);
    const src = sourceFor(network, analysis, from, dst);
    if (src === undefined) {
        return {
            ok: false,
            there: {
                ok: false,
                hops: [{ device: from }],
                at: from,
                reason: "no-address",
                seenSource: 0,
                seenDestination: dst,
                learned: [],
                created: [],
                aclHits: [],
                inspected: [],
            },
        };
    }
    const there = deliver(network, analysis, from, { src, dst, protocol, port }, options);
    if (!there.ok) return { ok: false, there, source: src };
    // The reply goes from the destination to whatever source it saw; NAT reverses it on the way.
    const back = deliver(
        network,
        analysis,
        there.at,
        {
            src: there.seenDestination,
            dst: there.seenSource,
            protocol,
            port: there.seenSourcePort,
            sourcePort: port,
            reply: true,
        },
        { ...options, staged: there.created, sessions: there.inspected },
    );
    // The sender only takes the reply when it comes from the address it wrote to: a router that translates
    // one way but not the other (`ip nat inside` missing) breaks the connection.
    return { ok: back.ok && back.at === from && back.seenSource === dst, there, back, source: src };
}

/** True when `from` can ping `dst` (an address or a device id). */
export function targetAddress(network: Network, to: string | Ip): Ip | undefined {
    if (typeof to === "number") return to;
    if (network.has(to)) return addressOf(network, to);
    return parseIp(to) ?? undefined;
}

export function canPing(network: Network, from: string, to: string | Ip): boolean {
    const dst = targetAddress(network, to);
    if (dst === undefined) return false;
    return roundTrip(network, from, dst).ok;
}

/** True when `from` can open a TCP connection to `dst` on `port`. */
export function canConnect(network: Network, from: string, to: string | Ip, port: number): boolean {
    const dst = targetAddress(network, to);
    if (dst === undefined) return false;
    return roundTrip(network, from, dst, "tcp", port).ok;
}

/** Applies what a real (not dry) packet left behind: ARP entries, NAT translations, ACL counters. */
export function commit(network: Network, trip: RoundTrip) {
    for (const delivery of [trip.there, trip.back]) {
        if (!delivery) continue;
        for (const entry of delivery.learned) network.arp.get(entry.device)?.set(entry.ip, entry.mac);
        for (const { router, translation } of delivery.created) {
            const list = network.translations.get(router) ?? [];
            if (!list.includes(translation)) list.push(translation);
            network.translations.set(router, list);
        }
        for (const hit of delivery.aclHits) {
            const entry = network.config(hit.device).acls[hit.acl]?.entries[hit.entry];
            if (entry) entry.matches += 1;
        }
        for (const hop of delivery.hops) network.talked.add(hop.device);
    }
}

export function describeIp(ip: Ip | undefined): string {
    return ip === undefined ? "unassigned" : formatIp(ip);
}
