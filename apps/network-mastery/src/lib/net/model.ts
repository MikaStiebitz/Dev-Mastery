import type { Localized } from "@mastery/i18n/text";

import type { Ip } from "./ip";

/**
 * The data of a simulated network: what is plugged into what (the topology, fixed per level) and
 * what each device is configured with (the config, changed by the learner's commands). Everything
 * here is plain data; `sim.ts` derives what the network does from it, `cli.ts` changes it.
 */

export type DeviceKind = "router" | "switch" | "l3switch" | "pc" | "server" | "cloud";

export interface DeviceSpec {
    /** Stable id, also the default hostname ("R1"). */
    id: string;
    kind: DeviceKind;
    /** Where the diagram draws it, in a 0..100 × 0..60 box. */
    x: number;
    y: number;
    /** Physical ports, full names ("GigabitEthernet0/0"). PCs and servers have "Ethernet0". */
    ports: readonly string[];
    /** Shown under the device in the diagram: a role ("File server") as a text, an address or a VLAN as it is. */
    label?: string | Localized;
    /** Base MAC (switches: the bridge address that breaks STP ties). Made up from the id when absent. */
    mac?: string;
}

export interface LinkSpec {
    a: readonly [device: string, port: string];
    b: readonly [device: string, port: string];
}

export interface Topology {
    devices: readonly DeviceSpec[];
    links: readonly LinkSpec[];
}

/* ── Config ────────────────────────────────────────────────────────────────────────────────── */

export type SwitchportMode = "access" | "trunk" | "dynamic-auto" | "dynamic-desirable";

export interface PortSecurity {
    enabled: boolean;
    maximum: number;
    violation: "shutdown" | "restrict" | "protect";
    sticky: boolean;
    /** Addresses fixed by hand or learned sticky. */
    macs: string[];
}

export interface InterfaceConfig {
    name: string;
    description?: string;
    shutdown: boolean;
    ip?: { address: Ip; mask: Ip };
    /** Layer-2 port of a switch (false for router ports and `no switchport` ports of a layer-3 switch). */
    switchport: boolean;
    mode: SwitchportMode;
    accessVlan: number;
    /** Trunk allowed VLANs; null means all. */
    allowed: number[] | null;
    nativeVlan: number;
    nonegotiate: boolean;
    /** Layer-3 switches need `switchport trunk encapsulation dot1q` before `mode trunk`. */
    trunkEncapsulation?: boolean;
    /** Router subinterface tag (`encapsulation dot1Q 10`). */
    dot1q?: { vlan: number; native: boolean };
    nat?: "inside" | "outside";
    accessGroup: { in?: string; out?: string };
    helpers: Ip[];
    ospfCost?: number;
    /** `ip ospf 1 area 0` on the interface. */
    ospfArea?: { pid: number; area: number };
    portfast: boolean;
    bpduguard: boolean;
    stpCost?: number;
    portSecurity: PortSecurity;
    /** IPv6 addresses (canonical lowercase text). Present once any `ipv6 …` command was typed. */
    ipv6?: Ipv6Config;
    /** `channel-group <n> mode <mode>`: a member of a link bundle. */
    channel?: { group: number; mode: ChannelMode };
    /** HSRP groups (`standby <group> …`). */
    standby?: Record<number, FhrpGroup>;
    standbyVersion?: 1 | 2;
    /** VRRP groups (`vrrp <group> …`). */
    vrrp?: Record<number, FhrpGroup>;
    /** DHCP snooping and ARP inspection trust this port. */
    dhcpTrust?: boolean;
    arpTrust?: boolean;
    /** Firewall zone the interface belongs to. */
    zone?: string;
    /** `interface tunnel <n>`: a GRE tunnel. */
    tunnel?: { source?: string; destination?: Ip };
}

export interface Ipv6Config {
    /** `ipv6 enable`: a link-local address without a global one. */
    enabled?: boolean;
    linkLocal?: string;
    addresses: { address: string; prefix: number; eui64?: boolean }[];
}

export type ChannelMode = "on" | "active" | "passive" | "desirable" | "auto";

export interface FhrpGroup {
    ip?: Ip;
    priority: number;
    preempt: boolean;
}

export interface Ipv6Route {
    network: string;
    prefix: number;
    nextHop?: string;
    exitInterface?: string;
    distance: number;
}

export interface AaaServer {
    type: "radius" | "tacacs+";
    name: string;
    address?: Ip;
    key?: string;
}

export interface AaaConfig {
    newModel: boolean;
    servers: AaaServer[];
    /** Method lists for logins, by name ("default"): "group tacacs+", "group radius", "local", "enable", "none". */
    login: Record<string, string[]>;
    /** `aaa authorization exec …` and `aaa accounting exec …`, kept as typed. */
    authorization: Record<string, string>;
    accounting: Record<string, string>;
}

export interface FirewallConfig {
    zones: string[];
    classMaps: Record<string, { any: boolean; protocols: string[] }>;
    policyMaps: Record<string, { classes: { name: string; action?: "inspect" | "pass" | "drop" }[] }>;
    zonePairs: Record<string, { source: string; destination: string; policy?: string }>;
}

export interface MonitoringConfig {
    ntpServers: Ip[];
    logHosts: Ip[];
    /** Severity 0 (emergencies) to 7 (debugging): messages up to this number go to the log server. */
    logTrap: number;
    logTimestamps: boolean;
    communities: { name: string; access: "RO" | "RW"; acl?: string }[];
    location?: string;
    contact?: string;
}

export type AclAddress = { kind: "any" } | { kind: "host"; ip: Ip } | { kind: "net"; ip: Ip; wildcard: Ip };

export type AclPort = { op: "eq" | "gt" | "lt" | "neq"; port: number } | { op: "range"; port: number; to: number };

export interface AclEntry {
    seq: number;
    action: "permit" | "deny";
    protocol: "ip" | "icmp" | "tcp" | "udp";
    source: AclAddress;
    sourcePort?: AclPort;
    destination: AclAddress;
    destinationPort?: AclPort;
    /** Packets that matched this line (shown by `show access-lists`). */
    matches: number;
    /** TCP: only replies (ACK set), for return traffic of connections opened from inside. */
    established?: boolean;
    /** ICMP only: just the request or just the reply. */
    icmp?: "echo" | "echo-reply";
}

export interface Acl {
    name: string;
    type: "standard" | "extended";
    /** Named with `ip access-list` (shown as such in the config) or numbered. */
    named: boolean;
    entries: AclEntry[];
    remarks: string[];
}

export interface StaticRoute {
    network: Ip;
    mask: Ip;
    nextHop?: Ip;
    exitInterface?: string;
    distance: number;
}

export interface OspfNetwork {
    address: Ip;
    wildcard: Ip;
    area: number;
}

export interface OspfConfig {
    pid: number;
    routerId?: Ip;
    networks: OspfNetwork[];
    passive: string[];
    passiveDefault: boolean;
    /** Interfaces excluded from `passive-interface default` with `no passive-interface`. */
    activeExceptions: string[];
    defaultOriginate: boolean;
    referenceBandwidth: number;
}

export interface NatConfig {
    statics: { local: Ip; global: Ip }[];
    dynamic: { acl: string; interface?: string; pool?: string; overload: boolean }[];
    pools: { name: string; start: Ip; end: Ip; mask: Ip }[];
}

export interface DhcpPool {
    name: string;
    network?: { address: Ip; mask: Ip };
    defaultRouter?: Ip;
    dns?: Ip;
    domain?: string;
}

export interface LineConfig {
    password?: string;
    login: "none" | "line" | "local";
    transport: "all" | "ssh" | "telnet" | "none";
}

export interface DeviceConfig {
    hostname: string;
    enableSecret?: string;
    enablePassword?: string;
    passwordEncryption: boolean;
    banner?: string;
    domainName?: string;
    rsaBits: number;
    sshVersion: 1 | 2 | null;
    users: { name: string; secret: string; privilege: number }[];
    console: LineConfig;
    vty: LineConfig;
    /** `login authentication <list>` on the vty lines. */
    vtyAuthList?: string;
    noDomainLookup: boolean;
    interfaces: Record<string, InterfaceConfig>;
    /** Layer-3 forwarding: always on for routers, off by default on layer-3 switches. */
    ipRouting: boolean;
    defaultGateway?: Ip;
    vlans: Record<number, { name: string }>;
    staticRoutes: StaticRoute[];
    ospf?: OspfConfig;
    acls: Record<string, Acl>;
    nat: NatConfig;
    dhcpExcluded: [Ip, Ip][];
    dhcpPools: Record<string, DhcpPool>;
    stpMode: "pvst" | "rapid-pvst";
    stpPriority: Record<number, number>;
    ipv6Routing: boolean;
    ipv6Routes: Ipv6Route[];
    snooping: { enabled: boolean; vlans: number[]; option82: boolean };
    /** `ip dhcp relay information trust-all`: accept DHCP requests that carry option 82 without a relay address. */
    relayTrustAll: boolean;
    /** VLANs with dynamic ARP inspection. */
    arpInspection: number[];
    monitoring: MonitoringConfig;
    aaa: AaaConfig;
    firewall: FirewallConfig;
}

/** A PC or server: one network card, configured by hand or by DHCP. */
export interface HostConfig {
    hostname: string;
    dhcp: boolean;
    ip?: Ip;
    mask?: Ip;
    gateway?: Ip;
    dns?: Ip;
    /** Services a server answers: "http", "https", "ssh", "dns", "ftp". PCs answer only pings. */
    services: string[];
    /** A DNS server's A records (name → address), lowercase names. */
    dnsRecords?: Record<string, Ip>;
    /** An IPv6 address set by hand (otherwise the card configures itself from router advertisements). */
    ipv6?: { address: string; prefix: number };
    gateway6?: string;
    /** This host hands out DHCP leases (in the labs: the rogue server). */
    dhcpServer?: { network: Ip; mask: Ip; first: Ip; gateway: Ip; dns?: Ip };
    /** This host answers ARP requests for an address that is not its own (ARP spoofing). */
    arpSpoof?: Ip;
    /** A login server: what it shares with the router and who may log in. */
    aaa?: { type: "radius" | "tacacs+"; key: string; users: Record<string, string> };
}

/* ── Interface names ─────────────────────────────────────────────────────────────────────── */

const TYPES: readonly { full: string; short: string; prefixes: readonly string[] }[] = [
    { full: "GigabitEthernet", short: "Gi", prefixes: ["g", "gi", "gig", "giga", "gigabit", "gigabitethernet"] },
    { full: "FastEthernet", short: "Fa", prefixes: ["f", "fa", "fas", "fast", "fastethernet"] },
    { full: "Ethernet", short: "Eth", prefixes: ["e", "et", "eth", "ethernet"] },
    { full: "Vlan", short: "Vl", prefixes: ["v", "vl", "vla", "vlan"] },
    { full: "Loopback", short: "Lo", prefixes: ["l", "lo", "loop", "loopback"] },
    { full: "Port-channel", short: "Po", prefixes: ["po", "port", "port-channel"] },
    { full: "Tunnel", short: "Tu", prefixes: ["t", "tu", "tun", "tunnel"] },
];

/**
 * "g0/0", "gi 0/0", "GigabitEthernet0/0.10", "vlan10" → the full name, or null. Any unique prefix of
 * the type works, like on IOS ("gigab0/1" too).
 */
export function canonicalInterface(text: string): string | null {
    const match = text
        .trim()
        .toLowerCase()
        .match(/^([a-z]+(?:-[a-z]*)?)\s*(\d+(?:\/\d+){0,2}(?:\.\d+)?)$/);
    if (!match) return null;
    const [, type, number] = match;
    const found = TYPES.filter(entry => entry.full.toLowerCase().startsWith(type!) || entry.prefixes.includes(type!));
    if (found.length !== 1) {
        // "e" alone is ambiguous on IOS too, but our devices have no plain Ethernet ports besides hosts.
        const exact = found.find(entry => entry.prefixes.includes(type!));
        if (!exact) return null;
        return `${exact.full}${number}`;
    }
    return `${found[0]!.full}${number}`;
}

/** "GigabitEthernet0/0" → "Gi0/0" (as in `show ip interface brief`'s neighbours and route lines). */
export function shortInterface(name: string): string {
    for (const entry of TYPES) {
        if (name.startsWith(entry.full)) return `${entry.short}${name.slice(entry.full.length)}`;
    }
    return name;
}

export function isSubinterface(name: string): boolean {
    return /\.\d+$/.test(name);
}

export function parentInterface(name: string): string {
    return name.replace(/\.\d+$/, "");
}

export function isVirtual(name: string): boolean {
    return name.startsWith("Vlan") || name.startsWith("Loopback") || name.startsWith("Tunnel");
}

export function isPortChannel(name: string): boolean {
    return name.startsWith("Port-channel");
}

/** Port speed in kbit/s, for OSPF and STP costs. */
export function bandwidthOf(name: string): number {
    if (name.startsWith("GigabitEthernet")) return 1_000_000;
    if (name.startsWith("FastEthernet")) return 100_000;
    if (name.startsWith("Loopback")) return 8_000_000;
    if (name.startsWith("Vlan")) return 1_000_000;
    if (name.startsWith("Tunnel")) return 100;
    return 100_000;
}

/* ── Defaults ─────────────────────────────────────────────────────────────────────────────── */

export function isHostKind(kind: DeviceKind): boolean {
    return kind === "pc" || kind === "server" || kind === "cloud";
}

export function isSwitchKind(kind: DeviceKind): boolean {
    return kind === "switch" || kind === "l3switch";
}

export function defaultInterface(name: string, kind: DeviceKind): InterfaceConfig {
    const switchport = isSwitchKind(kind) && !isVirtual(name);
    return {
        name,
        // Router ports start shut down; switch ports start up. SVIs start shut down; loopbacks up.
        shutdown: kind === "router" ? !name.startsWith("Loopback") : name.startsWith("Vlan"),
        switchport,
        mode: "dynamic-auto",
        accessVlan: 1,
        allowed: null,
        nativeVlan: 1,
        nonegotiate: false,
        accessGroup: {},
        helpers: [],
        portfast: false,
        bpduguard: false,
        portSecurity: { enabled: false, maximum: 1, violation: "shutdown", sticky: false, macs: [] },
    };
}

export function defaultDeviceConfig(spec: DeviceSpec): DeviceConfig {
    const interfaces: Record<string, InterfaceConfig> = {};
    for (const port of spec.ports) interfaces[port] = defaultInterface(port, spec.kind);
    if (isSwitchKind(spec.kind)) interfaces.Vlan1 = defaultInterface("Vlan1", spec.kind);
    return {
        hostname: spec.id,
        passwordEncryption: false,
        rsaBits: 0,
        sshVersion: null,
        users: [],
        console: { login: "none", transport: "none" },
        vty: { login: "line", transport: "all" },
        noDomainLookup: false,
        interfaces,
        ipRouting: spec.kind === "router",
        vlans: isSwitchKind(spec.kind) ? { 1: { name: "default" } } : {},
        staticRoutes: [],
        acls: {},
        nat: { statics: [], dynamic: [], pools: [] },
        dhcpExcluded: [],
        dhcpPools: {},
        stpMode: "pvst",
        stpPriority: {},
        ipv6Routing: false,
        ipv6Routes: [],
        snooping: { enabled: false, vlans: [], option82: true },
        relayTrustAll: false,
        arpInspection: [],
        monitoring: { ntpServers: [], logHosts: [], logTrap: 6, logTimestamps: false, communities: [] },
        aaa: { newModel: false, servers: [], login: {}, authorization: {}, accounting: {} },
        firewall: { zones: [], classMaps: {}, policyMaps: {}, zonePairs: {} },
    };
}

export function defaultHostConfig(spec: DeviceSpec): HostConfig {
    return { hostname: spec.id, dhcp: false, services: spec.kind === "server" ? ["http", "https"] : [] };
}

/** A stable, made-up MAC per device and port, in IOS notation (0050.7966.6800). */
export function macOf(deviceId: string, port: string): string {
    let hash = 2166136261;
    for (const char of `${deviceId}/${port}`) {
        hash ^= char.charCodeAt(0);
        hash = Math.imul(hash, 16777619);
    }
    const tail = (hash >>> 0).toString(16).padStart(8, "0");
    return `00${tail.slice(0, 2)}.${tail.slice(2, 6)}.${tail.slice(6, 8)}${(deviceId.length * 7 + port.length).toString(16).padStart(2, "0").slice(-2)}`;
}

/** A switch's bridge MAC (lower wins an STP tie, so content can set it explicitly). */
export function bridgeMacOf(deviceId: string): string {
    return macOf(deviceId, "bridge");
}

export function compareMac(a: string, b: string): number {
    return a.replace(/\./g, "").localeCompare(b.replace(/\./g, ""));
}
