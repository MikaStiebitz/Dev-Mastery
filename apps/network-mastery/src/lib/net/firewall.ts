/**
 * A zone firewall: interfaces belong to zones, and traffic between two zones passes only when a
 * zone pair with a policy allows it. `inspect` also lets the replies back in; `pass` does not.
 */
import type { DeviceConfig } from "./model";
import type { Packet } from "./sim";

export type ZoneVerdict = "pass" | "inspect" | "drop";

/** The protocols `match protocol` knows, as transport protocol and port. */
export const MATCH_PROTOCOLS: Record<string, { protocol: Packet["protocol"]; port?: number }> = {
    http: { protocol: "tcp", port: 80 },
    https: { protocol: "tcp", port: 443 },
    ssh: { protocol: "tcp", port: 22 },
    telnet: { protocol: "tcp", port: 23 },
    ftp: { protocol: "tcp", port: 21 },
    smtp: { protocol: "tcp", port: 25 },
    dns: { protocol: "udp", port: 53 },
    icmp: { protocol: "icmp" },
    tcp: { protocol: "tcp" },
    udp: { protocol: "udp" },
};

function matches(map: DeviceConfig["firewall"]["classMaps"][string] | undefined, packet: Packet): boolean {
    if (!map || map.protocols.length === 0) return false;
    const one = (name: string) => {
        const rule = MATCH_PROTOCOLS[name]!;
        return rule.protocol === packet.protocol && (rule.port === undefined || rule.port === packet.port);
    };
    // match-all asks for every line at once: two protocols can never both be true.
    return map.any ? map.protocols.some(one) : map.protocols.every(one);
}

/** What happens to a packet that came in on `from` and would leave by `to`. */
export function zoneVerdict(config: DeviceConfig, from: string, to: string, packet: Packet): ZoneVerdict {
    const source = config.interfaces[from]?.zone;
    const destination = config.interfaces[to]?.zone;
    if (source === destination) return "pass";
    // A zone member and an interface in no zone never talk to each other.
    if (!source || !destination) return "drop";
    const pair = Object.values(config.firewall.zonePairs).find(
        item => item.source === source && item.destination === destination,
    );
    const policy = pair?.policy ? config.firewall.policyMaps[pair.policy] : undefined;
    if (!policy) return "drop";
    const chosen =
        policy.classes.find(
            item => item.name !== "class-default" && matches(config.firewall.classMaps[item.name], packet),
        ) ?? policy.classes.find(item => item.name === "class-default");
    return chosen?.action ?? "drop";
}
