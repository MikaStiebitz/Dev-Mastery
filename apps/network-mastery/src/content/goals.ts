import { canonicalInterface, type DeviceConfig } from "~/lib/net/model";
import type { Network } from "~/lib/net/network";
import { formatIp, parseCidr, parseIp, prefixToMask } from "~/lib/net/ip";
import { settle } from "~/lib/net/cli";
import { analyze, canConnect, canPing, sshReady } from "~/lib/net/sim";

import type { Goal, Localized } from "./types";

/**
 * Goal builders for labs. Each one reads the live network (never the commands typed), so any
 * correct way of reaching the state counts. `ran` is the exception, for "look at" goals: it sees
 * only what worked, with abbreviations written out (`Network.executed`).
 */

const g = (id: string, text: Localized, check: (network: Network) => boolean): Goal => ({ id, text, check });

const iface = (name: string) => canonicalInterface(name) ?? name;

export function pings(id: string, text: Localized, from: string, to: string): Goal {
    return g(id, text, network => canPing(network, from, to));
}

/** The host's own gateway setting points to an address that answers. */
export function reachesGateway(id: string, text: Localized, host: string): Goal {
    return g(id, text, network => {
        const gateway = analyze(network).hostAddresses.get(host)?.gateway;
        return gateway !== undefined && canPing(network, host, formatIp(gateway));
    });
}

export function noPing(id: string, text: Localized, from: string, to: string): Goal {
    return g(id, text, network => !canPing(network, from, to));
}

export function connects(id: string, text: Localized, from: string, to: string, port: number): Goal {
    return g(id, text, network => canConnect(network, from, to, port));
}

export function refused(id: string, text: Localized, from: string, to: string, port: number): Goal {
    return g(id, text, network => !canConnect(network, from, to, port));
}

/** A command matching `pattern` worked on `device` (for "look at …" goals). */
export function ran(id: string, text: Localized, device: string, pattern: RegExp): Goal {
    return g(id, text, network => (network.executed.get(device) ?? []).some(line => pattern.test(line)));
}

export function hostnameIs(id: string, text: Localized, device: string, name: string): Goal {
    return g(id, text, network => network.config(device).hostname === name);
}

/** The interface is up/up with this address and prefix. */
export function addressed(id: string, text: Localized, device: string, name: string, cidr: string): Goal {
    const want = parseCidr(cidr)!;
    return g(id, text, network => {
        const entry = analyze(network).l3.find(item => item.device === device && item.name === iface(name));
        if (!entry || !entry.up || entry.ip !== want.ip) return false;
        return entry.mask === prefixToMask(want.prefix);
    });
}

export function portUp(id: string, text: Localized, device: string, name: string): Goal {
    return g(id, text, network => {
        const status = analyze(network).ports.get(`${device}|${iface(name)}`);
        return Boolean(status && status.state === "up" && status.protocol);
    });
}

export function portDown(id: string, text: Localized, device: string, name: string, state: "admin-down" | "err-disabled" | "down"): Goal {
    return g(id, text, network => analyze(network).ports.get(`${device}|${iface(name)}`)?.state === state);
}

/** The running config is saved (startup equals running). */
export function saved(id: string, text: Localized, device: string): Goal {
    return g(id, text, network => {
        const startup = network.startup.get(device);
        return Boolean(startup) && JSON.stringify(withoutCounters(startup!)) === JSON.stringify(withoutCounters(network.config(device)));
    });
}

function withoutCounters(config: DeviceConfig) {
    const copy = structuredClone(config);
    for (const acl of Object.values(copy.acls)) for (const entry of acl.entries) entry.matches = 0;
    return copy;
}

export function configIs(id: string, text: Localized, device: string, test: (config: DeviceConfig) => boolean): Goal {
    return g(id, text, network => test(network.config(device)));
}

export function secured(id: string, text: Localized, device: string): Goal {
    return g(id, text, network => {
        const config = network.config(device);
        return Boolean(config.enableSecret) && Boolean(config.console.password) && config.console.login === "line" && config.passwordEncryption;
    });
}

export function sshOnly(id: string, text: Localized, device: string): Goal {
    return g(id, text, network => {
        const config = network.config(device);
        return sshReady(config) && config.vty.transport === "ssh" && config.vty.login === "local" && config.users.length > 0;
    });
}

export function vlanExists(id: string, text: Localized, device: string, vlan: number, name?: string): Goal {
    return g(id, text, network => {
        const entry = network.config(device).vlans[vlan];
        return Boolean(entry) && (name === undefined || entry!.name.toLowerCase() === name.toLowerCase());
    });
}

export function accessIn(id: string, text: Localized, device: string, ports: readonly string[], vlan: number): Goal {
    return g(id, text, network => {
        const analysis = analyze(network);
        return ports.every(port => {
            const config = network.config(device).interfaces[iface(port)];
            return config?.accessVlan === vlan && analysis.opMode.get(`${device}|${iface(port)}`) === "access";
        });
    });
}

export function trunking(id: string, text: Localized, device: string, port: string): Goal {
    return g(id, text, network => analyze(network).opMode.get(`${device}|${iface(port)}`) === "trunk");
}

export function stpRoot(id: string, text: Localized, device: string, vlan: number): Goal {
    return g(id, text, network => analyze(network).stp.get(device)?.get(vlan)?.isRoot === true);
}

export function ospfFull(id: string, text: Localized, device: string, neighbor: string): Goal {
    return g(id, text, network => (analyze(network).neighbors.get(device) ?? []).some(item => item.neighbor === neighbor && item.state === "FULL"));
}

/** `device` has a route to `cidr` with the given code (C, S, O, O IA, S*, O*E2). */
export function hasRoute(id: string, text: Localized, device: string, cidr: string, code?: string): Goal {
    const want = parseCidr(cidr)!;
    return g(id, text, network =>
        (analyze(network).routes.get(device) ?? []).some(route => route.network === want.ip && route.prefix === want.prefix && (!code || route.code === code)),
    );
}

export function dhcpAddress(id: string, text: Localized, host: string, inside?: string, server?: string): Goal {
    const net = inside ? parseCidr(inside) : null;
    return g(id, text, network => {
        const address = analyze(network).hostAddresses.get(host);
        if (!address || address.source !== "dhcp") return false;
        if (server && analyze(network).leases.find(lease => lease.host === host)?.server !== server) return false;
        if (!net) return true;
        return ((address.ip & prefixToMask(net.prefix)) >>> 0) === net.ip;
    });
}

/** The host has this address, mask and default gateway. */
export function hostSettings(id: string, text: Localized, host: string, cidr: string, gateway: string): Goal {
    const want = parseCidr(cidr)!;
    return g(id, text, network => {
        const address = analyze(network).hostAddresses.get(host);
        return address?.ip === want.ip && address.mask === prefixToMask(want.prefix) && address.gateway === parseIp(gateway);
    });
}

/** At least one NAT translation exists on `device` (traffic went through it). */
export function translated(id: string, text: Localized, device: string): Goal {
    return g(id, text, network => (network.translations.get(device) ?? []).length > 0);
}

export function custom(id: string, text: Localized, check: (network: Network) => boolean): Goal {
    return g(id, text, check);
}

/** `name` is a passive OSPF interface on every listed router. */
export function ospfPassive(id: string, text: Localized, devices: readonly string[], name: string): Goal {
    const full = iface(name);
    return g(id, text, network =>
        devices.every(device => {
            const ospf = network.config(device).ospf;
            if (!ospf) return false;
            return ospf.passive.includes(full) || (ospf.passiveDefault && !ospf.activeExceptions.includes(full));
        }),
    );
}

/** A copy of the network with one interface shut down: "what happens when this link fails?" */
export function without(network: Network, device: string, name: string): Network {
    const copy = network.clone();
    const port = copy.config(device).interfaces[iface(name)];
    if (port) port.shutdown = true;
    copy.touch();
    settle(copy);
    return copy;
}

/** The same copy with the interface switched on again afterwards: "and when it comes back?" */
export function restored(network: Network, device: string, name: string): Network {
    const copy = without(network, device, name);
    const port = copy.config(device).interfaces[iface(name)];
    if (port) port.shutdown = false;
    copy.touch();
    settle(copy);
    return copy;
}
