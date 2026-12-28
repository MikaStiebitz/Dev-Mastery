import { formatIp, parseIp, type Ip } from "./ip";
import { normalize6 } from "./ipv6";
import { analyze6, roundTrip6, type Interface6 } from "./ipv6net";
import { aaaLogin, communityAllows } from "./services";
import type { Network } from "./network";
import { analyze, commit, roundTrip, type RoundTrip } from "./sim";
import { openRemote, traceHops, type Session } from "./cli";

/**
 * The command prompt of a PC or server: the everyday tools to test a network from an end device
 * (ipconfig, ping, tracert, arp, nslookup, curl, ssh, telnet), with the output a desktop OS prints.
 */

export interface HostState {
    /** A login to a router in progress: ssh or telnet asked for a password. */
    login?: { target: string; via: "ssh" | "telnet"; user?: string; step: "user" | "password"; tries: number };
}

export function newHostState(): HostState {
    return {};
}

const HELP = [
    "Commands of this PC:",
    "  ipconfig [/all | /renew]     show (or renew) the address settings",
    "  ping <address|name>          send 4 echo requests",
    "  tracert <address|name>       show the routers on the way",
    "  arp -a                       show the ARP cache",
    "  nslookup <name>              ask the DNS server for an address",
    "  curl http://<address>        open a web page (also https://, :port)",
    "  ssh -l <user> <address>      log in to a router or switch with SSH",
    "  telnet <address>             log in with Telnet (unencrypted)",
    "  snmpget -v2c -c <community> <address> sysName.0",
    "                               ask a device for a value with SNMP",
    "  hostname                     print this computer's name",
    "  cls                          clear the screen",
];

/** Resolves a name through the PC's DNS server. Null with a reason when it cannot. */
export function resolveName(
    network: Network,
    host: string,
    name: string,
): { ip: Ip } | { error: "no-server" | "timeout" | "nxdomain"; server?: Ip } {
    const literal = parseIp(name);
    if (literal !== null) return { ip: literal };
    const analysis = analyze(network);
    const server = analysis.hostAddresses.get(host)?.dns;
    if (server === undefined) return { error: "no-server" };
    const trip = roundTrip(network, host, server, "udp", 53);
    if (!trip.ok) return { error: "timeout", server };
    const owner = analysis.l3.find(entry => entry.ip === server && entry.up);
    const records = owner && network.hosts.has(owner.device) ? network.host(owner.device).dnsRecords : undefined;
    const ip = records?.[name.toLowerCase().replace(/\.$/, "")];
    return ip === undefined ? { error: "nxdomain", server } : { ip };
}

/** This host's IPv6 card, when anything in the network uses IPv6. */
function ipv6Of(network: Network, host: string): Interface6 | undefined {
    return analyze6(network).interfaces.find(item => item.device === host && item.up);
}

/** "fe80::1%11" → "fe80::1": the zone index names the card, which a PC here has only one of. */
const literal6 = (text: string) => normalize6(text.replace(/%.*$/, ""));

function ping6(network: Network, host: string, target: string, count: number): string[] {
    const dst = literal6(target);
    if (dst === null) return [`Ping request could not find host ${target}. Please check the name and try again.`];
    const lines = ["", `Pinging ${dst} with 32 bytes of data:`];
    const trip = roundTrip6(network, host, dst);
    const reason = trip.there.reason;
    if (reason === "no-address" || reason === "no-gateway")
        return [...lines, "PING: transmit failed. General failure."];
    if (trip.ok) network.done(host, `ping ${dst}`);
    let received = 0;
    for (let k = 0; k < count; k += 1) {
        const last = trip.there.hops[trip.there.hops.length - 1];
        if (trip.ok) {
            lines.push(`Reply from ${dst}: time<1ms`);
            received += 1;
        } else if (reason === "no-route" && trip.there.at !== host && last?.ip) {
            lines.push(`Reply from ${last.ip}: Destination net unreachable.`);
            received += 1;
        } else lines.push("Request timed out.");
    }
    const lost = count - received;
    lines.push(
        "",
        `Ping statistics for ${dst}:`,
        `    Packets: Sent = ${count}, Received = ${received}, Lost = ${lost} (${Math.round((lost / count) * 100)}% loss),`,
    );
    return lines;
}

function tracert6(network: Network, host: string, target: string): string[] {
    const dst = literal6(target);
    if (dst === null) return [`Unable to resolve target system name ${target}.`];
    const lines = ["", `Tracing route to ${dst} over a maximum of 30 hops`, ""];
    const trip = roundTrip6(network, host, dst);
    if (trip.there.reason === "no-address" || trip.there.reason === "no-gateway")
        return [...lines, "Unable to contact IP driver. General failure."];
    if (trip.ok) network.done(host, `tracert ${dst}`);
    const hops = trip.there.hops.slice(1);
    hops.forEach((hop, index) => lines.push(`${String(index + 1).padStart(3)}    <1 ms    <1 ms    <1 ms  ${hop.ip}`));
    if (!trip.ok) lines.push(`${String(hops.length + 1).padStart(3)}     *        *        *     Request timed out.`);
    lines.push("", "Trace complete.");
    return lines;
}

function curl6(network: Network, host: string, scheme: string, target: string, portText: string | undefined): string[] {
    const port = portText ? Number(portText) : scheme === "https" ? 443 : 80;
    const dst = literal6(target);
    if (dst === null) return ["curl: (3) URL using bad/illegal format or missing URL"];
    const trip = roundTrip6(network, host, dst);
    if (!trip.ok) return [`curl: (28) Failed to connect to ${dst} port ${port} after 21045 ms: Timed out`];
    const server = trip.there.at;
    const service = port === 80 ? "http" : port === 443 ? "https" : undefined;
    if (!service || !network.hosts.get(server)?.services.includes(service))
        return [`curl: (7) Failed to connect to ${dst} port ${port} after 0 ms: Connection refused`];
    network.done(host, `curl ${dst}`);
    return [
        `HTTP/1.1 200 OK${scheme === "https" ? "  (TLS 1.3)" : ""}`,
        "Content-Type: text/html",
        "",
        `<html><body><h1>Hello from ${network.name(server)}</h1></body></html>`,
    ];
}

function routersOnTheWay(trip: RoundTrip): number {
    return Math.max(0, trip.there.hops.length - 2);
}

export function hostCommand(network: Network, session: Session, input: string): { lines: string[] } {
    const id = session.device;
    const state = session.host!;
    const analysis = analyze(network);

    if (state.login) return { lines: answerLogin(network, session, input) };

    const trimmed = input.trim();
    if (!trimmed) return { lines: [] };
    network.record(id, trimmed);
    const words = trimmed.split(/\s+/);
    const command = words[0]!.toLowerCase();
    const address = analysis.hostAddresses.get(id);
    const nic = network.spec(id).ports[0]!;
    const linkUp = analysis.ports.get(`${id}|${nic}`)?.state === "up";

    switch (command) {
        case "help":
        case "?":
            return { lines: HELP };
        case "hostname":
            return { lines: [network.name(id)] };
        case "ipconfig": {
            const option = (words[1] ?? "").toLowerCase();
            network.done(id, `ipconfig ${option}`.trim());
            if (option === "/release")
                return {
                    lines: [
                        "",
                        "This simulator renews leases automatically. Use ipconfig /renew to see the current lease.",
                    ],
                };
            const host = network.host(id);
            const lines = ["", "IP Configuration", ""];
            if (option === "/renew") {
                if (!host.dhcp)
                    return {
                        lines: [
                            "",
                            "The operation failed as no adapter is in the state permissible for",
                            "this operation (the address is set by hand, DHCP is off).",
                        ],
                    };
                if (!linkUp || address?.source !== "dhcp")
                    return {
                        lines: [
                            "",
                            "An error occurred while renewing interface Ethernet0 : unable to contact",
                            "your DHCP server. Request has timed out.",
                        ],
                    };
            }
            lines.push("", "Ethernet adapter Ethernet0:", "");
            if (!linkUp) {
                lines.push("   Media State . . . . . . . . . . . : Media disconnected");
                return { lines };
            }
            lines.push("   Connection-specific DNS Suffix  . :");
            const six = ipv6Of(network, id);
            if (option === "/all") {
                lines.push(
                    `   Physical Address. . . . . . . . . : ${network
                        .mac(id, nic)
                        .replace(/\./g, "")
                        .replace(/(..)(?!$)/g, "$1-")
                        .toUpperCase()}`,
                );
                lines.push(`   DHCP Enabled. . . . . . . . . . . : ${host.dhcp ? "Yes" : "No"}`);
            }
            for (const item of six?.addresses ?? [])
                lines.push(`   IPv6 Address. . . . . . . . . . . : ${item.address}`);
            if (six) lines.push(`   Link-local IPv6 Address . . . . . : ${six.linkLocal}%11`);
            const gateway6 = six?.gateway ? `${six.gateway}${six.gateway.startsWith("fe80") ? "%11" : ""}` : undefined;
            if (!address) {
                lines.push(
                    "   IPv4 Address. . . . . . . . . . . : 0.0.0.0",
                    "   Subnet Mask . . . . . . . . . . . : 0.0.0.0",
                    `   Default Gateway . . . . . . . . . : ${gateway6 ?? ""}`.trimEnd(),
                );
                return { lines };
            }
            const label =
                address.source === "apipa"
                    ? "   Autoconfiguration IPv4 Address. . :"
                    : "   IPv4 Address. . . . . . . . . . . :";
            lines.push(`${label} ${formatIp(address.ip)}`);
            lines.push(`   Subnet Mask . . . . . . . . . . . : ${formatIp(address.mask)}`);
            const gateway4 = address.gateway !== undefined ? formatIp(address.gateway) : "";
            if (gateway6) {
                lines.push(`   Default Gateway . . . . . . . . . : ${gateway6}`);
                if (gateway4) lines.push(`${" ".repeat(39)}${gateway4}`);
            } else lines.push(`   Default Gateway . . . . . . . . . : ${gateway4}`);
            if (option === "/all") {
                const lease = analysis.leases.find(l => l.host === id);
                if (lease) {
                    const server = analysis.l3.find(e => e.device === lease.server && e.up);
                    lines.push(`   DHCP Server . . . . . . . . . . . : ${server ? formatIp(server.ip) : ""}`);
                }
                lines.push(
                    `   DNS Servers . . . . . . . . . . . : ${address.dns !== undefined ? formatIp(address.dns) : ""}`,
                );
            }
            return { lines };
        }
        case "arp": {
            if ((words[1] ?? "").toLowerCase() !== "-a") return { lines: ["Usage: arp -a"] };
            const cache = network.arp.get(id)!;
            if (cache.size === 0 || !address) return { lines: ["No ARP Entries Found."] };
            const lines = [
                "",
                `Interface: ${formatIp(address.ip)} --- 0xb`,
                "  Internet Address      Physical Address      Type",
            ];
            for (const [ip, mac] of [...cache].sort((a, b) => a[0] - b[0]))
                lines.push(
                    `  ${formatIp(ip).padEnd(22)}${mac
                        .replace(/\./g, "")
                        .replace(/(..)(?!$)/g, "$1-")
                        .padEnd(22)}dynamic`,
                );
            return { lines };
        }
        case "ping": {
            let target: string | undefined;
            for (let i = 1; i < words.length; i += 1) {
                if (words[i] === "-n") {
                    i += 1;
                    continue;
                }
                if (words[i] === "-6" || words[i] === "-4") continue;
                target ??= words[i];
            }
            if (!target) return { lines: ["Usage: ping <address or name> [-n count]"] };
            const countIndex = words.indexOf("-n");
            const count = countIndex > 0 ? Math.min(10, Math.max(1, Number(words[countIndex + 1]) || 4)) : 4;
            if (target.includes(":")) return { lines: ping6(network, id, target, count) };
            const resolved = resolveName(network, id, target);
            if ("error" in resolved)
                return { lines: [`Ping request could not find host ${target}. Please check the name and try again.`] };
            const dst = resolved.ip;
            const lines = [
                "",
                `Pinging ${parseIp(target) === null ? `${target} [${formatIp(dst)}]` : formatIp(dst)} with 32 bytes of data:`,
            ];
            const trip = roundTrip(network, id, dst, "icmp", undefined, { dry: false });
            commit(network, trip);
            network.touch();
            let received = 0;
            const reason = trip.there.reason;
            if (reason === "no-address" || reason === "no-gateway" || !linkUp)
                return { lines: [...lines, "PING: transmit failed. General failure."] };
            if (trip.ok) network.done(id, `ping ${formatIp(dst)}`);
            for (let k = 0; k < count; k += 1) {
                if (trip.ok) {
                    const ttl = (network.hosts.has(trip.there.at) ? 128 : 255) - routersOnTheWay(trip);
                    lines.push(`Reply from ${formatIp(dst)}: bytes=32 time<1ms TTL=${ttl}`);
                    received += 1;
                } else if (reason === "no-arp" && trip.there.at === id && address) {
                    lines.push(`Reply from ${formatIp(address.ip)}: Destination host unreachable.`);
                    received += 1;
                } else if (trip.there.unreachableFrom !== undefined) {
                    lines.push(`Reply from ${formatIp(trip.there.unreachableFrom)}: Destination host unreachable.`);
                    received += 1;
                } else lines.push("Request timed out.");
            }
            const lost = count - received;
            lines.push(
                "",
                `Ping statistics for ${formatIp(dst)}:`,
                `    Packets: Sent = ${count}, Received = ${received}, Lost = ${lost} (${Math.round((lost / count) * 100)}% loss),`,
            );
            if (trip.ok)
                lines.push(
                    "Approximate round trip times in milli-seconds:",
                    "    Minimum = 0ms, Maximum = 1ms, Average = 0ms",
                );
            return { lines };
        }
        case "tracert":
        case "traceroute": {
            const target = words[1];
            if (!target) return { lines: ["Usage: tracert <address or name>"] };
            if (target.includes(":")) return { lines: tracert6(network, id, target) };
            const resolved = resolveName(network, id, target);
            if ("error" in resolved) return { lines: [`Unable to resolve target system name ${target}.`] };
            const lines = ["", `Tracing route to ${formatIp(resolved.ip)} over a maximum of 30 hops`, ""];
            const trip = roundTrip(network, id, resolved.ip, "icmp", undefined, { dry: false });
            commit(network, trip);
            network.touch();
            if (trip.there.reason === "no-address" || trip.there.reason === "no-gateway")
                return { lines: [...lines, "Unable to contact IP driver. General failure."] };
            if (trip.ok) network.done(id, `tracert ${formatIp(resolved.ip)}`);
            const number = (n: number) => String(n).padStart(3);
            if (trip.there.reason === "no-arp" && trip.there.at === id && address) {
                // Nobody in the own network answers the ARP request.
                lines.push(`${number(1)}  ${formatIp(address.ip)}  reports: Destination host unreachable.`);
            } else {
                for (const hop of traceHops(trip)) {
                    if (hop.ip === undefined)
                        lines.push(`${number(hop.n)}     *        *        *     Request timed out.`);
                    else if (hop.unreachable)
                        lines.push(`${number(hop.n)}  ${formatIp(hop.ip)}  reports: Destination host unreachable.`);
                    else lines.push(`${number(hop.n)}    <1 ms    <1 ms    <1 ms  ${formatIp(hop.ip)}`);
                }
            }
            lines.push("", "Trace complete.");
            return { lines };
        }
        case "nslookup": {
            const name = words[1];
            if (!name) return { lines: ["Usage: nslookup <name>"] };
            network.done(id, `nslookup ${name.toLowerCase()}`);
            const server = address?.dns;
            if (server === undefined)
                return {
                    lines: [
                        "*** Default servers are not available",
                        `*** Can't find ${name}: No DNS server is set on this PC`,
                    ],
                };
            const result = resolveName(network, id, name);
            const head = [`Server:  ${formatIp(server)}`, `Address:  ${formatIp(server)}`, ""];
            if ("ip" in result) return { lines: [...head, `Name:    ${name}`, `Address:  ${formatIp(result.ip)}`] };
            if (result.error === "timeout")
                return {
                    lines: [
                        "DNS request timed out.",
                        "    timeout was 2 seconds.",
                        `*** Request to ${formatIp(server)} timed-out`,
                    ],
                };
            return { lines: [...head, `*** ${formatIp(server)} can't find ${name}: Non-existent domain`] };
        }
        case "curl": {
            const url = words[1];
            const v6 = url?.match(/^(https?):\/\/\[([^\]]+)\](?::(\d+))?(\/.*)?$/i);
            if (v6) return { lines: curl6(network, id, v6[1]!.toLowerCase(), v6[2]!, v6[3]) };
            const m = url?.match(/^(https?):\/\/([^/:]+)(?::(\d+))?(\/.*)?$/i);
            if (!m)
                return {
                    lines: [
                        "curl: (3) URL using bad/illegal format or missing URL",
                        "Usage: curl http://<address>[:port]/",
                    ],
                };
            const scheme = m[1]!.toLowerCase();
            const port = m[3] ? Number(m[3]) : scheme === "https" ? 443 : 80;
            const resolved = resolveName(network, id, m[2]!);
            if ("error" in resolved) return { lines: [`curl: (6) Could not resolve host: ${m[2]}`] };
            const trip = roundTrip(network, id, resolved.ip, "tcp", port, { dry: false });
            commit(network, trip);
            network.touch();
            if (trip.ok) {
                network.done(id, `curl ${m[2]!.toLowerCase()}`);
                const server = trip.there.at;
                return {
                    lines: [
                        `HTTP/1.1 200 OK${scheme === "https" ? "  (TLS 1.3)" : ""}`,
                        "Content-Type: text/html",
                        "",
                        `<html><body><h1>Hello from ${network.name(server)}</h1></body></html>`,
                    ],
                };
            }
            if (trip.there.reason === "refused")
                return {
                    lines: [`curl: (7) Failed to connect to ${m[2]} port ${port} after 0 ms: Connection refused`],
                };
            return { lines: [`curl: (28) Failed to connect to ${m[2]} port ${port} after 21045 ms: Timed out`] };
        }
        case "ssh":
        case "telnet": {
            let user: string | undefined;
            let target: string | undefined;
            if (command === "ssh") {
                const at = words.find(w => w.includes("@"));
                if (at) [user, target] = at.split("@") as [string, string];
                const l = words.indexOf("-l");
                if (l > 0) {
                    user = words[l + 1];
                    target = words.find((w, i) => i > 0 && i !== l && i !== l + 1 && !w.startsWith("-"));
                }
                if (!user || !target) return { lines: ["Usage: ssh -l <user> <address>"] };
            } else {
                target = words[1];
                if (!target) return { lines: ["Usage: telnet <address>"] };
            }
            const resolved = resolveName(network, id, target);
            if ("error" in resolved) return { lines: [`Could not resolve ${target}.`] };
            const port = command === "ssh" ? 22 : 23;
            const trip = roundTrip(network, id, resolved.ip, "tcp", port, { dry: false });
            commit(network, trip);
            network.touch();
            if (!trip.ok) {
                return {
                    lines: [
                        trip.there.reason === "refused"
                            ? `% Connection refused by remote host`
                            : `% Connection timed out; remote host not responding`,
                    ],
                };
            }
            const device = trip.there.at;
            // A server with the port open: the connection works, but servers have no shell here.
            if (!network.devices.has(device))
                return {
                    lines: [
                        `Trying ${formatIp(resolved.ip)} ...Open`,
                        `Connected to ${network.name(device)} on port ${port}. Servers have no login in this simulator, so the session ends here.`,
                    ],
                };
            const config = network.config(device);
            const lines = [`Trying ${formatIp(resolved.ip)} ...Open`];
            if (config.banner) lines.push("", config.banner);
            lines.push("", "User Access Verification", "");
            const named = config.aaa.newModel || config.vty.login === "local";
            if (command === "telnet" && named) state.login = { target: device, via: "telnet", step: "user", tries: 0 };
            else state.login = { target: device, via: command, user, step: "password", tries: 0 };
            return { lines };
        }
        case "snmpget": {
            const usage = { lines: ["Usage: snmpget -v2c -c <community> <address> sysName.0"] };
            const rest = words.slice(1);
            const version = rest.findIndex(word => /^-v(2c|1)?$/i.test(word));
            if (version < 0) return usage;
            rest.splice(version, rest[version] === "-v" ? 2 : 1);
            const flag = rest.indexOf("-c");
            const community = flag >= 0 ? rest[flag + 1] : undefined;
            if (flag >= 0) rest.splice(flag, 2);
            const [target, object] = rest;
            const dst = target ? parseIp(target) : null;
            if (!community || dst === null || !object) return usage;
            const trip = roundTrip(network, id, dst, "udp", 161, { dry: false });
            commit(network, trip);
            network.touch();
            const device = trip.there.at;
            const config = trip.ok ? network.devices.get(device) : undefined;
            // A wrong community and a source the list refuses look the same from outside: silence.
            if (!config || !address || !communityAllows(config, community, address.ip))
                return { lines: [`Timeout: No Response from ${target}.`] };
            const name = object.replace(/^SNMPv2-MIB::/i, "");
            const values: Record<string, string> = {
                "sysName.0": `STRING: ${config.hostname}`,
                "sysLocation.0": `STRING: ${config.monitoring.location ?? ""}`,
                "sysContact.0": `STRING: ${config.monitoring.contact ?? ""}`,
                "sysUpTime.0": "Timeticks: (384000) 1:04:00.00",
            };
            const value = values[name];
            if (value === undefined)
                return { lines: [`SNMPv2-MIB::${name} = No Such Object available on this agent at this OID`] };
            network.done(id, `snmpget ${community} ${formatIp(dst)}`);
            return { lines: [`SNMPv2-MIB::${name} = ${value}`] };
        }
        case "cls":
            return { lines: [] };
        default:
            return {
                lines: [
                    `'${words[0]}' is not recognized as an internal or external command,`,
                    "operable program or batch file. Type help for the list.",
                ],
            };
    }
}

function answerLogin(network: Network, session: Session, input: string): string[] {
    const state = session.host!;
    const login = state.login!;
    const config = network.config(login.target);
    if (login.step === "user") {
        login.user = input.trim();
        login.step = "password";
        return [];
    }
    let ok: boolean;
    const named = config.aaa.newModel || config.vty.login === "local";
    if (config.aaa.newModel)
        ok = aaaLogin(network, login.target, config.vtyAuthList ?? "default", login.user ?? "", input);
    else if (config.vty.login === "local") ok = config.users.some(u => u.name === login.user && u.secret === input);
    else ok = config.vty.password !== undefined && input === config.vty.password;
    if (ok) {
        network.done(session.device, `${login.via} ${login.user ?? ""}@${login.target}`);
        state.login = undefined;
        openRemote(network, session, login.target);
        return [];
    }
    login.tries += 1;
    if (login.tries >= 3) {
        state.login = undefined;
        return ["% Authentication failed", "", `[Connection to ${network.name(login.target)} closed by foreign host]`];
    }
    if (named && login.via === "telnet") {
        login.step = "user";
        return ["% Login invalid", ""];
    }
    return ["% Login invalid", ""];
}

/** The prompt while a PC is in the middle of a login. */
export function hostPrompt(session: Session): string | null {
    const login = session.host?.login;
    if (!login) return null;
    return login.step === "user" ? "Username: " : "Password: ";
}
