import {
    bridgeMacOf,
    defaultDeviceConfig,
    defaultHostConfig,
    isHostKind,
    macOf,
    type DeviceConfig,
    type DeviceSpec,
    type HostConfig,
    type LinkSpec,
    type Topology,
} from "./model";
import type { Ip } from "./ip";

/** A NAT translation a router made while forwarding (kept until `clear ip nat translation *`). */
export interface Translation {
    protocol: "icmp" | "tcp" | "udp";
    insideLocal: Ip;
    insideGlobal: Ip;
    outsideLocal: Ip;
    outsideGlobal: Ip;
    localPort: number;
    globalPort: number;
    /** The outside host's port (TCP/UDP: the destination port; ICMP: the echo identifier). */
    outsidePort: number;
    static: boolean;
}

/**
 * One simulated network: the fixed topology, every device's configuration and the little runtime
 * state real devices keep between commands (ARP caches, NAT translations, which stations already
 * sent traffic, the saved startup-config). `version` goes up on every change, so derived views
 * (`analyze` in sim.ts) can be cached.
 */
export class Network {
    readonly topology: Topology;
    readonly devices = new Map<string, DeviceConfig>();
    readonly hosts = new Map<string, HostConfig>();
    readonly startup = new Map<string, DeviceConfig | null>();
    readonly arp = new Map<string, Map<Ip, string>>();
    readonly translations = new Map<string, Translation[]>();
    /** Stations that sent or answered traffic: the switches' MAC tables know them. */
    readonly talked = new Set<string>();
    /** Every command typed per device, as typed (for `show history`). */
    readonly history = new Map<string, string[]>();
    /**
     * What actually worked per device, for goals such as "look at the routing table": accepted
     * commands with abbreviations written out, and on PCs only the pings, pages and logins that
     * succeeded.
     */
    readonly executed = new Map<string, string[]>();
    /**
     * Which router holds each virtual gateway ("standby|1|<address>"). Kept because without preemption
     * the first one stays in charge, even when a better one comes along.
     */
    readonly gatewayHolders = new Map<string, string>();
    version = 0;

    private readonly specs = new Map<string, DeviceSpec>();
    private readonly peers = new Map<string, readonly [string, string]>();

    constructor(topology: Topology) {
        this.topology = topology;
        for (const spec of topology.devices) {
            this.specs.set(spec.id, spec);
            if (isHostKind(spec.kind)) this.hosts.set(spec.id, defaultHostConfig(spec));
            else {
                this.devices.set(spec.id, defaultDeviceConfig(spec));
                this.startup.set(spec.id, null);
            }
            this.arp.set(spec.id, new Map());
            this.history.set(spec.id, []);
            this.executed.set(spec.id, []);
        }
        for (const link of topology.links) {
            this.checkPort(link.a);
            this.checkPort(link.b);
            this.peers.set(`${link.a[0]}|${link.a[1]}`, link.b);
            this.peers.set(`${link.b[0]}|${link.b[1]}`, link.a);
        }
    }

    private checkPort([device, port]: readonly [string, string]) {
        const spec = this.specs.get(device);
        if (!spec) throw new Error(`Link to unknown device ${device}`);
        if (!spec.ports.includes(port)) throw new Error(`${device} has no port ${port}`);
        if (this.peers.has(`${device}|${port}`)) throw new Error(`${device} ${port} is linked twice`);
    }

    spec(id: string): DeviceSpec {
        const spec = this.specs.get(id);
        if (!spec) throw new Error(`Unknown device ${id}`);
        return spec;
    }

    has(id: string): boolean {
        return this.specs.has(id);
    }

    config(id: string): DeviceConfig {
        const config = this.devices.get(id);
        if (!config) throw new Error(`${id} is not a network device`);
        return config;
    }

    host(id: string): HostConfig {
        const host = this.hosts.get(id);
        if (!host) throw new Error(`${id} is not a host`);
        return host;
    }

    /** The device and port at the other end of a cable, or undefined when nothing is plugged in. */
    peer(device: string, port: string): readonly [string, string] | undefined {
        return this.peers.get(`${device}|${port}`);
    }

    get links(): readonly LinkSpec[] {
        return this.topology.links;
    }

    mac(device: string, port: string): string {
        const spec = this.spec(device);
        if (spec.mac && isHostKind(spec.kind)) return spec.mac;
        return macOf(device, port);
    }

    bridgeMac(device: string): string {
        return this.spec(device).mac ?? bridgeMacOf(device);
    }

    /** The hostname shown in prompts and outputs. */
    name(id: string): string {
        return this.devices.get(id)?.hostname ?? this.hosts.get(id)?.hostname ?? id;
    }

    /** Finds a device by its current hostname or id (case-insensitive). */
    findByName(name: string): string | undefined {
        const lower = name.toLowerCase();
        for (const spec of this.topology.devices) {
            if (spec.id.toLowerCase() === lower || this.name(spec.id).toLowerCase() === lower) return spec.id;
        }
        return undefined;
    }

    touch() {
        this.version += 1;
    }

    record(device: string, line: string) {
        this.history.get(device)?.push(line);
    }

    done(device: string, line: string) {
        this.executed.get(device)?.push(line);
    }

    /** A deep copy (configs, caches, history): for "what would happen if" without side effects. */
    clone(): Network {
        const copy = new Network(this.topology);
        for (const [id, config] of this.devices) copy.devices.set(id, structuredClone(config));
        for (const [id, host] of this.hosts) copy.hosts.set(id, structuredClone(host));
        for (const [id, saved] of this.startup) copy.startup.set(id, saved ? structuredClone(saved) : null);
        for (const [id, cache] of this.arp) copy.arp.set(id, new Map(cache));
        for (const [id, list] of this.translations)
            copy.translations.set(
                id,
                list.map(entry => ({ ...entry })),
            );
        for (const id of this.talked) copy.talked.add(id);
        for (const [id, list] of this.history) copy.history.set(id, [...list]);
        for (const [id, list] of this.executed) copy.executed.set(id, [...list]);
        for (const [group, holder] of this.gatewayHolders) copy.gatewayHolders.set(group, holder);
        copy.version = this.version;
        return copy;
    }
}
