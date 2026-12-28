/**
 * Link aggregation: which ports of a switch are bundled into one logical link (a port channel).
 * A port joins when it is up, the other end is a switch port in a matching channel group, both ends
 * negotiate compatibly and the port is set up like its fellow members.
 */
import { isSwitchKind, type ChannelMode, type InterfaceConfig } from "./model";
import type { Network } from "./network";

export type MemberFlag = "P" | "I" | "s" | "D";

export interface Bundle {
    device: string;
    group: number;
    /** "Port-channel1". */
    name: string;
    protocol: "LACP" | "PAgP" | "-";
    members: { port: string; flag: MemberFlag }[];
    up: boolean;
}

export interface Bundles {
    /** "device|Port-channel1" → bundle. */
    bundles: Map<string, Bundle>;
    /** "device|port" → "Port-channel1", for the ports that actually are bundled. */
    bundleOf: Map<string, string>;
}

export function protocolOf(mode: ChannelMode): Bundle["protocol"] {
    if (mode === "active" || mode === "passive") return "LACP";
    if (mode === "desirable" || mode === "auto") return "PAgP";
    return "-";
}

/** Do these two modes form a bundle? Static "on" only with "on"; negotiation needs one side that asks. */
export function negotiates(a: ChannelMode, b: ChannelMode): boolean {
    if (a === "on" || b === "on") return a === b;
    if (protocolOf(a) !== protocolOf(b)) return false;
    return a === "active" || b === "active" || a === "desirable" || b === "desirable";
}

/** The layer-2 settings every member of a bundle must share with its port channel. */
export const switchportShape = (iface: InterfaceConfig): string =>
    JSON.stringify([iface.switchport, iface.mode, iface.accessVlan, iface.nativeVlan, iface.allowed]);

const shape = (port: string, iface: InterfaceConfig): string => `${port.replace(/\d.*$/, "")}${switchportShape(iface)}`;

export function computeBundles(network: Network, isUp: (device: string, port: string) => boolean): Bundles {
    const bundles = new Map<string, Bundle>();
    const bundleOf = new Map<string, string>();
    for (const [device, config] of network.devices) {
        if (!isSwitchKind(network.spec(device).kind)) continue;
        const groups = new Map<number, string[]>();
        for (const port of network.spec(device).ports) {
            const channel = config.interfaces[port]?.channel;
            if (channel) groups.set(channel.group, [...(groups.get(channel.group) ?? []), port]);
        }
        for (const [group, ports] of groups) {
            const name = `Port-channel${group}`;
            // The first live member with a willing partner decides which neighbour the bundle goes to.
            let partner: string | null = null;
            // The port channel's own settings are what members are measured against.
            const logical = config.interfaces[name];
            let reference: string | null = null;
            const members = ports.map(port => {
                const iface = config.interfaces[port]!;
                if (!isUp(device, port)) return { port, flag: "D" as const };
                const peer = network.peer(device, port);
                const other =
                    peer && isSwitchKind(network.spec(peer[0]).kind)
                        ? network.config(peer[0]).interfaces[peer[1]]
                        : undefined;
                if (!peer || !other?.channel || !negotiates(iface.channel!.mode, other.channel.mode))
                    return { port, flag: "I" as const };
                const there = `${peer[0]}|${other.channel.group}`;
                const kind = `${iface.channel!.mode === "on"}${protocolOf(iface.channel!.mode)}`;
                if (logical && switchportShape(iface) !== switchportShape(logical)) return { port, flag: "s" as const };
                const mine = `${shape(port, iface)}${kind}`;
                partner ??= there;
                reference ??= mine;
                if (there !== partner || mine !== reference) return { port, flag: "s" as const };
                return { port, flag: "P" as const };
            });
            const first = config.interfaces[ports[0]!]!.channel!;
            const up = members.some(member => member.flag === "P");
            bundles.set(`${device}|${name}`, {
                device,
                group,
                name,
                protocol: protocolOf(first.mode),
                members,
                up,
            });
            for (const member of members) if (member.flag === "P") bundleOf.set(`${device}|${member.port}`, name);
        }
    }
    // A link counts as bundled only when both of its ends do.
    for (const [key, name] of bundleOf) {
        const [device, port] = key.split("|") as [string, string];
        const peer = network.peer(device, port)!;
        if (bundleOf.has(`${peer[0]}|${peer[1]}`)) continue;
        bundleOf.delete(key);
        const bundle = bundles.get(`${device}|${name}`)!;
        const member = bundle.members.find(item => item.port === port)!;
        member.flag = "s";
        bundle.up = bundle.members.some(item => item.flag === "P");
    }
    return { bundles, bundleOf };
}

/** The classic spanning-tree cost of a bundle: the more bandwidth, the cheaper. */
export function bundleCost(name: string, members: number): number {
    if (name.startsWith("GigabitEthernet")) return members > 1 ? 3 : 4;
    if (members >= 4) return 8;
    if (members === 3) return 9;
    return members === 2 ? 12 : 19;
}
