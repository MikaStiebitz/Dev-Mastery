import { configure, settle } from "./cli";
import { parseCidr, parseIp, prefixToMask, type Ip } from "./ip";
import { normalize6, parsePrefix6 } from "./ipv6";
import { canonicalInterface, type DeviceSpec, type LinkSpec, type Topology } from "./model";
import { Network } from "./network";

/**
 * Small builders so a level can describe its network in a few lines: devices with their usual ports,
 * cables by short port names, the starting configuration as the commands an admin would have typed,
 * and the hosts' address settings.
 */

type Label = DeviceSpec["label"];

export function router(id: string, x: number, y: number, extra: { ports?: number; label?: Label } = {}): DeviceSpec {
    const count = extra.ports ?? 3;
    return {
        id,
        kind: "router",
        x,
        y,
        label: extra.label,
        ports: Array.from({ length: count }, (_, i) => `GigabitEthernet0/${i}`),
    };
}

/** An access switch: 24 FastEthernet ports and two GigabitEthernet uplinks. */
export function switch2(
    id: string,
    x: number,
    y: number,
    extra: { label?: Label; mac?: string; fast?: number } = {},
): DeviceSpec {
    const fast = extra.fast ?? 24;
    return {
        id,
        kind: "switch",
        x,
        y,
        label: extra.label,
        mac: extra.mac,
        ports: [
            ...Array.from({ length: fast }, (_, i) => `FastEthernet0/${i + 1}`),
            "GigabitEthernet0/1",
            "GigabitEthernet0/2",
        ],
    };
}

/** A layer-3 (multilayer) switch: 24 GigabitEthernet ports. */
export function l3switch(id: string, x: number, y: number, extra: { label?: Label; mac?: string } = {}): DeviceSpec {
    return {
        id,
        kind: "l3switch",
        x,
        y,
        label: extra.label,
        mac: extra.mac,
        ports: Array.from({ length: 24 }, (_, i) => `GigabitEthernet0/${i + 1}`),
    };
}

export function pc(id: string, x: number, y: number, label?: Label): DeviceSpec {
    return { id, kind: "pc", x, y, label, ports: ["Ethernet0"] };
}

export function server(id: string, x: number, y: number, label?: Label): DeviceSpec {
    return { id, kind: "server", x, y, label, ports: ["Ethernet0"] };
}

/** A stand-in for "the internet" or a provider host: a server that answers pings and web requests. */
export function cloud(id: string, x: number, y: number, label?: Label): DeviceSpec {
    return { id, kind: "cloud", x, y, label, ports: ["Ethernet0"] };
}

/** A cable: `link("R1", "g0/0", "S1", "g0/1")`. Host ends may leave the port out. */
export function link(a: string, pa: string, b: string, pb: string): LinkSpec {
    const name = (port: string) =>
        port === "eth0" || port === "nic" ? "Ethernet0" : (canonicalInterface(port) ?? port);
    return { a: [a, name(pa)], b: [b, name(pb)] };
}

export interface HostSetup {
    /** "192.168.1.10/24" */
    ip?: string;
    gateway?: string;
    dns?: string;
    dhcp?: boolean;
    services?: readonly string[];
    records?: Readonly<Record<string, string>>;
    hostname?: string;
    /** "2001:db8:2::80/64" */
    ipv6?: string;
    gateway6?: string;
    /** Hands out DHCP leases from `first` on, naming `gateway` as the default gateway. */
    dhcpServer?: { network: string; first: string; gateway: string; dns?: string };
    /** Claims this address in its ARP answers. */
    arpSpoof?: string;
    aaa?: { type: "radius" | "tacacs+"; key: string; users: Readonly<Record<string, string>> };
}

export interface Scenario {
    topology: Topology;
    /** Commands per device, typed in global configuration mode. */
    config?: Readonly<Record<string, readonly string[]>>;
    hosts?: Readonly<Record<string, HostSetup>>;
    /** Devices whose starting configuration is also saved to startup-config. */
    saved?: readonly string[] | "all";
}

export function applyHost(network: Network, id: string, setup: HostSetup) {
    const host = network.host(id);
    if (setup.hostname) host.hostname = setup.hostname;
    if (setup.dhcp) host.dhcp = true;
    if (setup.ip) {
        const cidr = parseCidr(setup.ip);
        if (!cidr) throw new Error(`Bad host address ${setup.ip} for ${id}`);
        host.ip = cidr.ip;
        host.mask = prefixToMask(cidr.prefix);
    }
    if (setup.gateway) host.gateway = must(parseIp(setup.gateway), setup.gateway);
    if (setup.dns) host.dns = must(parseIp(setup.dns), setup.dns);
    if (setup.services) host.services = [...setup.services];
    if (setup.records) {
        host.dnsRecords = {};
        for (const [name, ip] of Object.entries(setup.records))
            host.dnsRecords[name.toLowerCase()] = must(parseIp(ip), ip);
    }
    if (setup.ipv6) {
        const address = parsePrefix6(setup.ipv6);
        if (!address) throw new Error(`Bad host address ${setup.ipv6} for ${id}`);
        host.ipv6 = { address: address.address, prefix: address.prefix };
    }
    if (setup.gateway6) host.gateway6 = must6(setup.gateway6);
    if (setup.dhcpServer) {
        const net = parseCidr(setup.dhcpServer.network)!;
        host.dhcpServer = {
            network: net.ip,
            mask: prefixToMask(net.prefix),
            first: must(parseIp(setup.dhcpServer.first), setup.dhcpServer.first),
            gateway: must(parseIp(setup.dhcpServer.gateway), setup.dhcpServer.gateway),
            dns: setup.dhcpServer.dns ? must(parseIp(setup.dhcpServer.dns), setup.dhcpServer.dns) : undefined,
        };
    }
    if (setup.arpSpoof) host.arpSpoof = must(parseIp(setup.arpSpoof), setup.arpSpoof);
    if (setup.aaa) host.aaa = { type: setup.aaa.type, key: setup.aaa.key, users: { ...setup.aaa.users } };
    network.touch();
}

function must6(text: string): string {
    const address = normalize6(text);
    if (address === null) throw new Error(`Bad address ${text}`);
    return address;
}

function must(ip: Ip | null, text: string): Ip {
    if (ip === null) throw new Error(`Bad address ${text}`);
    return ip;
}

/** Builds the network a level starts with. Throws when a starting command is not accepted. */
export function buildNetwork(scenario: Scenario): Network {
    const network = new Network(scenario.topology);
    const errors: string[] = [];
    for (const [device, commands] of Object.entries(scenario.config ?? {}))
        errors.push(...configure(network, device, commands));
    if (errors.length) throw new Error(`Scenario setup failed:\n${errors.join("\n")}`);
    for (const [id, setup] of Object.entries(scenario.hosts ?? {})) applyHost(network, id, setup);
    network.touch();
    settle(network);
    const saved = scenario.saved === "all" ? [...network.devices.keys()] : (scenario.saved ?? []);
    for (const id of saved) network.startup.set(id, structuredClone(network.config(id)));
    // What was typed to build the lab is not the learner's history.
    for (const list of network.history.values()) list.length = 0;
    for (const list of network.executed.values()) list.length = 0;
    network.touch();
    return network;
}
