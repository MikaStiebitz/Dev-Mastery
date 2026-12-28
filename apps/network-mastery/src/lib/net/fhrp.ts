/**
 * First-hop redundancy: several routers share one virtual gateway address (HSRP "standby", VRRP).
 * One of them answers for it (HSRP: active, VRRP: master), the next in line waits.
 */
import { inNetwork, type Ip } from "./ip";
import type { FhrpGroup } from "./model";
import type { Network } from "./network";
import type { L3Interface } from "./sim";

export type FhrpProtocol = "standby" | "vrrp";

export interface GatewayMember {
    device: string;
    iface: string;
    ip: Ip;
    priority: number;
    preempt: boolean;
    state: "Active" | "Standby" | "Listen" | "Master" | "Backup" | "Init";
    /** VRRP: the virtual address is this router's own one. */
    owner: boolean;
}

export interface Gateway {
    protocol: FhrpProtocol;
    group: number;
    /** The virtual address, as configured. */
    ip: Ip;
    segment: string;
    mac: string;
    version: 1 | 2;
    /** Best first: the one in charge, then by priority. */
    members: GatewayMember[];
}

export const holderKey = (gateway: Pick<Gateway, "protocol" | "group" | "ip">): string =>
    `${gateway.protocol}|${gateway.group}|${gateway.ip}`;

const hex = (value: number, width: number) => value.toString(16).padStart(width, "0");

export function virtualMac(protocol: FhrpProtocol, group: number, version: 1 | 2): string {
    if (protocol === "vrrp") return `0000.5e00.01${hex(group, 2)}`;
    return version === 2 ? `0000.0c9f.f${hex(group, 3)}` : `0000.0c07.ac${hex(group, 2)}`;
}

/** Every virtual gateway and who holds it. `l3` are the real addresses, down ones included. */
export function electGateways(network: Network, l3: readonly L3Interface[]): Gateway[] {
    const found = new Map<string, Gateway>();
    const waiting: { key: string; member: GatewayMember }[] = [];
    for (const [device, config] of network.devices) {
        if (!config.ipRouting) continue;
        for (const iface of Object.values(config.interfaces)) {
            for (const protocol of ["standby", "vrrp"] as const) {
                for (const [number, settings] of Object.entries(iface[protocol] ?? {}) as [string, FhrpGroup][]) {
                    if (settings.ip === undefined) continue;
                    const entry = l3.find(item => item.device === device && item.name === iface.name);
                    if (!entry) continue;
                    const group = Number(number);
                    const owner = protocol === "vrrp" && entry.ip === settings.ip;
                    const member: GatewayMember = {
                        device,
                        iface: iface.name,
                        ip: entry.ip,
                        priority: owner ? 255 : settings.priority,
                        preempt: owner || settings.preempt,
                        state: "Init",
                        owner,
                    };
                    const version = protocol === "standby" ? (iface.standbyVersion ?? 1) : 1;
                    const key = `${entry.segment}|${protocol}|${group}|${settings.ip}`;
                    // Down, or the virtual address is not in this interface's subnet: not taking part.
                    if (!entry.up || !inNetwork(settings.ip, entry.ip, entry.mask)) {
                        waiting.push({ key, member });
                        continue;
                    }
                    const gateway = found.get(key) ?? {
                        protocol,
                        group,
                        ip: settings.ip,
                        segment: entry.segment,
                        mac: virtualMac(protocol, group, version),
                        version,
                        members: [],
                    };
                    gateway.members.push(member);
                    found.set(key, gateway);
                }
            }
        }
    }
    const gateways = [...found.values()];
    for (const gateway of gateways) {
        const best = (a: GatewayMember, b: GatewayMember) => b.priority - a.priority || (b.ip >>> 0) - (a.ip >>> 0);
        const ranked = [...gateway.members].sort(best);
        const holder = ranked.find(member => member.device === network.gatewayHolders.get(holderKey(gateway)));
        let leader = holder ?? ranked[0]!;
        if (holder) {
            // Without preemption the holder keeps the job, however good the newcomer is.
            const challenger = ranked.find(member => member.preempt && member.priority > holder.priority);
            if (challenger) leader = challenger;
        }
        const rest = ranked.filter(member => member !== leader);
        leader.state = gateway.protocol === "standby" ? "Active" : "Master";
        rest.forEach((member, index) => {
            member.state = gateway.protocol === "vrrp" ? "Backup" : index === 0 ? "Standby" : "Listen";
        });
        gateway.members = [leader, ...rest];
    }
    // Members that cannot take part are listed too (as "Init"), so `show` can report them.
    for (const { key, member } of waiting) found.get(key)?.members.push(member);
    return gateways;
}
