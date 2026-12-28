/**
 * What a router does with the services around it: asking a time server, sending its log, answering
 * monitoring requests, and checking logins against a login server.
 */
import type { Ip } from "./ip";
import type { DeviceConfig } from "./model";
import type { Network } from "./network";
import { analyze, evaluateAcl, roundTrip } from "./sim";

/** Does `device` get an answer from this UDP or TCP service? */
function reaches(network: Network, device: string, to: Ip, protocol: "udp" | "tcp", port: number): boolean {
    return roundTrip(network, device, to, protocol, port).ok;
}

/** The time server the clock is synchronised to, or undefined. */
export function ntpSource(network: Network, device: string): Ip | undefined {
    return network.config(device).monitoring.ntpServers.find(server => reaches(network, device, server, "udp", 123));
}

export function syslogReaches(network: Network, device: string, server: Ip): boolean {
    return reaches(network, device, server, "udp", 514);
}

export const LOG_LEVELS = [
    "emergencies",
    "alerts",
    "critical",
    "errors",
    "warnings",
    "notifications",
    "informational",
    "debugging",
] as const;

/** Would a monitoring request from `source` with this community be answered? */
export function communityAllows(config: DeviceConfig, community: string, source: Ip): boolean {
    return config.monitoring.communities.some(entry => {
        if (entry.name !== community) return false;
        if (entry.acl === undefined) return true;
        const acl = config.acls[entry.acl];
        return evaluateAcl(acl, { src: source, dst: 0, protocol: "udp", port: 161 }).permit;
    });
}

const SERVER_PORT = { radius: { protocol: "udp", port: 1812 }, "tacacs+": { protocol: "tcp", port: 49 } } as const;

export type ServerAnswer = "accept" | "reject" | "silent";

/** Asks the configured servers of one type. "silent": none is configured right or reachable. */
export function askServers(
    network: Network,
    device: string,
    type: "radius" | "tacacs+",
    user: string,
    password: string,
): ServerAnswer {
    const analysis = analyze(network);
    for (const server of network.config(device).aaa.servers) {
        if (server.type !== type || server.address === undefined || !server.key) continue;
        const owner = analysis.l3.find(
            entry => entry.ip === server.address && entry.up && network.hosts.has(entry.device),
        );
        const login = owner && network.host(owner.device).aaa;
        const { protocol, port } = SERVER_PORT[type];
        // A wrong key is no better than no server: the messages cannot be read.
        if (
            !login ||
            login.type !== type ||
            login.key !== server.key ||
            !reaches(network, device, server.address, protocol, port)
        )
            continue;
        return login.users[user] === password ? "accept" : "reject";
    }
    return "silent";
}

/**
 * A login through the method list: the next method is tried only when the one before gives no
 * answer. A server that says no, means no.
 */
export function aaaLogin(network: Network, device: string, list: string, user: string, password: string): boolean {
    const config = network.config(device);
    const methods = config.aaa.login[list] ?? config.aaa.login.default ?? ["local"];
    for (const method of methods) {
        if (method === "local") {
            const account = config.users.find(item => item.name === user);
            if (account) return account.secret === password;
        } else if (method === "group tacacs+" || method === "group radius") {
            const answer = askServers(
                network,
                device,
                method === "group radius" ? "radius" : "tacacs+",
                user,
                password,
            );
            if (answer !== "silent") return answer === "accept";
        } else if (method === "enable") {
            if (config.enableSecret !== undefined) return config.enableSecret === password;
        } else if (method === "none") return true;
    }
    return false;
}
