/** The `show` commands for the features of `cli-services.ts`, in the layout routers and switches print them. */
import type { CliApi, Ctx } from "./cli";
import { formatIp } from "./ip";
import { network6, show6 } from "./ipv6";
import { analyze6, type Route6 } from "./ipv6net";
import { bindingsOf, inspectsArp } from "./layer2";
import { shortInterface, type InterfaceConfig } from "./model";
import { LOG_LEVELS, ntpSource, syslogReaches } from "./services";
import { interfaceStatus, sortInterfaces } from "./show";
import { analyze } from "./sim";
import type { Gateway, GatewayMember } from "./fhrp";

const pad = (text: string | number, width: number) => String(text).padEnd(width);
const padStart = (text: string | number, width: number) => String(text).padStart(width);

/** An interface name typed after a show command that this device does not have. */
function unknownInterface(c: Ctx): boolean {
    if (c.cfg.interfaces[String(c.v.if)]) return false;
    c.out.push(`${" ".repeat(c.column + (c.at.if ?? 0))}^`, "% Invalid input detected at '^' marker.");
    return true;
}

const sorted = (c: Ctx): InterfaceConfig[] =>
    sortInterfaces(Object.keys(c.cfg.interfaces)).map(name => c.cfg.interfaces[name]!);

/* ── IPv6 ─────────────────────────────────────────────────────────────────────────────────── */

function ipv6Brief(c: Ctx): string[] {
    const analysis = analyze(c.net);
    const six = analyze6(c.net).interfaces.filter(item => item.device === c.id);
    return sorted(c).flatMap(iface => {
        const { status, protocol } = interfaceStatus(c.net, analysis, c.id, iface.name);
        const state = `[${status === "up" ? "up" : status}/${protocol.startsWith("up") ? "up" : "down"}]`;
        const entry = six.find(item => item.name === iface.name);
        const addresses = entry
            ? [entry.linkLocal, ...entry.addresses.map(item => item.address)].map(show6)
            : ["unassigned"];
        return [`${pad(iface.name, 23)}${state}`, ...addresses.map(address => `    ${address}`)];
    });
}

/** The group a router listens on to be asked for one of its addresses (neighbour discovery). */
function solicitedNode(address: string): string {
    const full = address.split("::");
    const head = full[0] ? full[0].split(":") : [];
    const tail = full[1] ? full[1].split(":") : [];
    const groups = full.length > 1 ? [...head, ...Array(8 - head.length - tail.length).fill("0"), ...tail] : head;
    const low = [groups[6]!, groups[7]!].map(group => parseInt(group, 16));
    return `FF02::1:FF${((low[0]! & 0xff) >>> 0).toString(16).padStart(2, "0")}:${low[1]!.toString(16)}`.toUpperCase();
}

function ipv6Interface(c: Ctx): string[] {
    if (unknownInterface(c)) return [];
    const name = String(c.v.if);
    const { status, protocol } = interfaceStatus(c.net, analyze(c.net), c.id, name);
    const lines = [`${name} is ${status}, line protocol is ${protocol}`];
    const entry = analyze6(c.net).interfaces.find(item => item.device === c.id && item.name === name);
    if (!entry) return [...lines, "  IPv6 is disabled"];
    lines.push(`  IPv6 is enabled, link-local address is ${show6(entry.linkLocal)}`);
    lines.push("  No Virtual link-local address(es):");
    if (entry.addresses.length) {
        lines.push("  Global unicast address(es):");
        for (const item of entry.addresses)
            lines.push(
                `    ${show6(item.address)}, subnet is ${show6(network6(item.address, item.prefix))}/${item.prefix}`,
            );
    } else lines.push("  No global unicast address is configured");
    lines.push("  Joined group address(es):", "    FF02::1");
    if (c.cfg.ipv6Routing) lines.push("    FF02::2");
    for (const group of new Set([entry.linkLocal, ...entry.addresses.map(item => item.address)].map(solicitedNode)))
        lines.push(`    ${group}`);
    lines.push("  MTU is 1500 bytes");
    if (c.cfg.ipv6Routing) lines.push("  Hosts use stateless autoconfig for addresses.");
    return lines;
}

function ipv6RouteLines(route: Route6): string[] {
    const head = `${pad(route.code, 4)}${show6(route.network)}/${route.prefix} [${route.distance}/0]`;
    const via =
        route.code === "C"
            ? `via ${route.iface}, directly connected`
            : route.code === "L"
              ? `via ${route.iface}, receive`
              : route.nextHop
                ? route.nextHop.startsWith("fe80")
                    ? `via ${show6(route.nextHop)}, ${route.iface}`
                    : `via ${show6(route.nextHop)}`
                : `via ${route.iface}, directly connected`;
    return [head, `     ${via}`];
}

function ipv6Routes(c: Ctx, only?: Route6["code"]): string[] {
    const table = analyze6(c.net).routes.get(c.id) ?? [];
    const routes = table.filter(route => !only || route.code === only);
    routes.sort((a, b) => a.network.localeCompare(b.network) || a.prefix - b.prefix);
    const lines = [
        `IPv6 Routing Table - default - ${table.length + 1} entries`,
        "Codes: C - Connected, L - Local, S - Static, U - Per-user Static route",
        ...routes.flatMap(ipv6RouteLines),
    ];
    if (!only) lines.push("L   FF00::/8 [0/0]", "     via Null0, receive");
    return lines;
}

/* ── Link bundles ─────────────────────────────────────────────────────────────────────────── */

function etherchannelSummary(c: Ctx): string[] {
    const bundles = [...analyze(c.net).bundles.values()]
        .filter(bundle => bundle.device === c.id)
        .sort((a, b) => a.group - b.group);
    return [
        "Flags:  D - down        P - bundled in port-channel",
        "        I - stand-alone s - suspended",
        "        H - Hot-standby (LACP only)",
        "        R - Layer3      S - Layer2",
        "        U - in use      f - failed to allocate aggregator",
        "",
        `Number of channel-groups in use: ${bundles.length}`,
        `Number of aggregators:           ${bundles.length}`,
        "",
        "Group  Port-channel  Protocol    Ports",
        "------+-------------+-----------+-----------------------------------------------",
        ...bundles.map(bundle => {
            const logical = `Po${bundle.group}(S${bundle.up ? "U" : "D"})`;
            const members = bundle.members
                .map(member => pad(`${shortInterface(member.port)}(${member.flag})`, 12))
                .join("");
            return `${pad(bundle.group, 7)}${pad(logical, 14)}${padStart(bundle.protocol, 7)}     ${members}`.trimEnd();
        }),
    ];
}

/* ── Gateway redundancy ───────────────────────────────────────────────────────────────────── */

interface Own {
    gateway: Gateway;
    member: GatewayMember;
}

/** The groups this router has configured, as elected (a group alone on a dead interface is "Init"). */
function ownGroups(c: Ctx, protocol: "standby" | "vrrp"): Own[] {
    const elected = analyze(c.net).gateways;
    const own: Own[] = [];
    for (const iface of sorted(c)) {
        for (const [number, settings] of Object.entries(iface[protocol] ?? {})) {
            if (settings.ip === undefined) continue;
            const group = Number(number);
            const gateway = elected.find(
                item =>
                    item.protocol === protocol &&
                    item.group === group &&
                    item.members.some(member => member.device === c.id && member.iface === iface.name),
            );
            const member = gateway?.members.find(item => item.device === c.id && item.iface === iface.name);
            if (gateway && member) own.push({ gateway, member });
            else {
                const lonely: GatewayMember = {
                    device: c.id,
                    iface: iface.name,
                    ip: iface.ip?.address ?? 0,
                    priority: settings.priority,
                    preempt: settings.preempt,
                    state: "Init",
                    owner: false,
                };
                own.push({
                    member: lonely,
                    gateway: { protocol, group, ip: settings.ip, segment: "", mac: "", version: 1, members: [lonely] },
                });
            }
        }
    }
    return own;
}

/** "local" for this router, "unknown" when nobody has the role. */
function holder(c: Ctx, gateway: Gateway, state: GatewayMember["state"]): { text: string; member?: GatewayMember } {
    const member = gateway.members.find(item => item.state === state);
    if (!member) return { text: "unknown" };
    return { text: member.device === c.id ? "local" : formatIp(member.ip), member };
}

function standbyBrief(c: Ctx): string[] {
    return [
        "                     P indicates configured to preempt.",
        "                     |",
        "Interface   Grp  Pri P State   Active          Standby         Virtual IP",
        ...ownGroups(c, "standby").map(({ gateway, member }) =>
            [
                pad(shortInterface(member.iface), 12),
                pad(gateway.group, 5),
                pad(member.priority, 4),
                pad(member.preempt ? "P" : "", 2),
                pad(member.state, 8),
                pad(holder(c, gateway, "Active").text, 16),
                pad(holder(c, gateway, "Standby").text, 16),
                formatIp(gateway.ip),
            ].join(""),
        ),
    ];
}

function standbyDetail(c: Ctx): string[] {
    return ownGroups(c, "standby").flatMap(({ gateway, member }) => {
        const role = (state: "Active" | "Standby") => {
            const found = holder(c, gateway, state);
            return found.member && found.text !== "local"
                ? `${found.text}, priority ${found.member.priority}`
                : found.text;
        };
        return [
            `${member.iface} - Group ${gateway.group}${gateway.version === 2 ? " (version 2)" : ""}`,
            `  State is ${member.state}`,
            `  Virtual IP address is ${formatIp(gateway.ip)}`,
            ...(gateway.mac ? [`  Active virtual MAC address is ${gateway.mac}`] : []),
            "  Hello time 3 sec, hold time 10 sec",
            `  Preemption ${member.preempt ? "enabled" : "disabled"}`,
            `  Active router is ${role("Active")}`,
            `  Standby router is ${role("Standby")}`,
            `  Priority ${member.priority} (${member.priority === 100 ? "default 100" : `configured ${member.priority}`})`,
        ];
    });
}

function vrrpBrief(c: Ctx): string[] {
    return [
        "Interface          Grp Pri Time  Own Pre State   Master addr     Group addr",
        ...ownGroups(c, "vrrp").map(({ gateway, member }) => {
            const master = gateway.members.find(item => item.state === "Master");
            // Three advertisements of one second, plus a little more the lower the priority.
            const time = 3000 + Math.floor(((256 - member.priority) * 1000) / 256);
            return [
                pad(shortInterface(member.iface), 19),
                pad(gateway.group, 4),
                pad(member.priority, 4),
                pad(time, 6),
                pad(member.owner ? "Y" : "", 4),
                pad(member.preempt ? "Y" : "", 4),
                pad(member.state, 8),
                pad(master ? formatIp(master.ip) : "0.0.0.0", 16),
                formatIp(gateway.ip),
            ].join("");
        }),
    ];
}

function vrrpDetail(c: Ctx): string[] {
    return ownGroups(c, "vrrp").flatMap(({ gateway, member }) => {
        const master = gateway.members.find(item => item.state === "Master");
        return [
            `${member.iface} - Group ${gateway.group}`,
            `  State is ${member.state}`,
            `  Virtual IP address is ${formatIp(gateway.ip)}`,
            ...(gateway.mac ? [`  Virtual MAC address is ${gateway.mac}`] : []),
            "  Advertisement interval is 1.000 sec",
            `  Preemption ${member.preempt ? "enabled" : "disabled"}`,
            `  Priority is ${member.priority}`,
            master
                ? `  Master Router is ${formatIp(master.ip)}${master.device === c.id ? " (local)" : ""}, priority is ${master.priority}`
                : "  Master Router is unknown",
        ];
    });
}

/* ── DHCP snooping and ARP inspection ─────────────────────────────────────────────────────── */

const vlanText = (vlans: number[]) => (vlans.length ? vlans.join(",") : "none");

function snooping(c: Ctx): string[] {
    const settings = c.cfg.snooping;
    const trusted = sorted(c).filter(iface => iface.dhcpTrust);
    return [
        `Switch DHCP snooping is ${settings.enabled ? "enabled" : "disabled"}`,
        "DHCP snooping is configured on following VLANs:",
        vlanText(settings.vlans),
        "DHCP snooping is operational on following VLANs:",
        vlanText(settings.enabled ? settings.vlans.filter(vlan => c.cfg.vlans[vlan]) : []),
        `Insertion of option 82 is ${settings.option82 ? "enabled" : "disabled"}`,
        "",
        "Interface                  Trusted    Allow option    Rate limit (pps)",
        "-----------------------    -------    ------------    ----------------",
        ...trusted.map(iface => `${pad(iface.name, 27)}${pad("yes", 11)}${pad("yes", 16)}unlimited`),
    ];
}

const colonMac = (mac: string) => mac.replace(/\./g, "").match(/../g)!.join(":").toUpperCase();

function snoopingBindings(c: Ctx): string[] {
    const bindings = bindingsOf(c.net, analyze(c.net), c.id);
    return [
        "MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface",
        "------------------  ---------------  ----------  -------------  ----  --------------------",
        ...bindings.map(
            entry =>
                `${pad(colonMac(entry.mac), 20)}${pad(formatIp(entry.ip), 17)}${pad(86400, 12)}${pad("dhcp-snooping", 15)}${pad(entry.vlan, 6)}${entry.port}`,
        ),
        `Total number of bindings: ${bindings.length}`,
    ];
}

function arpInspection(c: Ctx, only?: number[]): string[] {
    const vlans = only ?? c.cfg.arpInspection;
    return [
        "Source Mac Validation      : Disabled",
        "Destination Mac Validation : Disabled",
        "IP Address Validation      : Disabled",
        "",
        " Vlan     Configuration    Operation   ACL Match          Static ACL",
        " ----     -------------    ---------   ---------          ----------",
        ...vlans.map(vlan => {
            const on = inspectsArp(c.net, c.id, vlan);
            return `${padStart(vlan, 5)}     ${pad(on ? "Enabled" : "Disabled", 17)}${on && c.cfg.vlans[vlan] ? "Active" : "Inactive"}`;
        }),
    ];
}

function arpInterfaces(c: Ctx): string[] {
    return [
        " Interface        Trust State     Rate (pps)    Burst Interval",
        " ---------------  -----------     ----------    --------------",
        ...sorted(c)
            .filter(iface => iface.switchport)
            .map(
                iface =>
                    ` ${pad(shortInterface(iface.name), 17)}${pad(iface.arpTrust ? "Trusted" : "Untrusted", 16)}${padStart(iface.arpTrust ? "None" : "15", 10)}    ${padStart(iface.arpTrust ? "N/A" : "1", 14)}`,
            ),
    ];
}

/* ── Time, logging, monitoring ────────────────────────────────────────────────────────────── */

function ntpStatus(c: Ctx): string[] {
    const source = ntpSource(c.net, c.id);
    if (source === undefined) return ["Clock is unsynchronized, stratum 16, no reference clock"];
    return [
        `Clock is synchronized, stratum 3, reference is ${formatIp(source)}`,
        "nominal freq is 250.0000 Hz, actual freq is 250.0000 Hz, precision is 2**10",
        "reference time is EB0F1A2B.1F7CED91 (10:42:17.123 UTC Thu Dec 10 2026)",
    ];
}

function ntpAssociations(c: Ctx): string[] {
    const source = ntpSource(c.net, c.id);
    return [
        "  address         ref clock       st   when   poll reach  delay  offset   disp",
        ...c.cfg.monitoring.ntpServers.map(server =>
            server === source
                ? `*~${pad(formatIp(server), 16)}${pad("127.127.1.1", 16)}2     12     64   377  1.000   0.500  0.004`
                : ` ~${pad(formatIp(server), 16)}${pad(".INIT.", 16)}16     -     64     0  0.000   0.000 15937.`,
        ),
        " * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured",
    ];
}

function logging(c: Ctx): string[] {
    const settings = c.cfg.monitoring;
    return [
        "Syslog logging: enabled (0 messages dropped, 0 messages rate-limited, 0 flushes)",
        "",
        "    Console logging: level debugging",
        `    Trap logging: level ${LOG_LEVELS[settings.logTrap]}`,
        ...settings.logHosts.map(
            host =>
                `        Logging to ${formatIp(host)}  (udp port 514, audit disabled, link ${syslogReaches(c.net, c.id, host) ? "up" : "down"})`,
        ),
    ];
}

function snmpCommunity(c: Ctx): string[] {
    return c.cfg.monitoring.communities.flatMap(entry => [
        `Community name: ${entry.name}`,
        `storage-type: nonvolatile\t active${entry.acl ? ` access-list: ${entry.acl}` : ""}`,
        "",
    ]);
}

/* ── Zone firewall ────────────────────────────────────────────────────────────────────────── */

function zones(c: Ctx): string[] {
    const members = (zone: string) => sorted(c).filter(iface => iface.zone === zone);
    return [
        "zone self",
        "  Description: System defined zone",
        "",
        ...c.cfg.firewall.zones.flatMap(zone => [
            `zone ${zone}`,
            "  Member Interfaces:",
            ...members(zone).map(iface => `    ${iface.name}`),
            "",
        ]),
    ];
}

function zonePairs(c: Ctx): string[] {
    return Object.entries(c.cfg.firewall.zonePairs).flatMap(([name, pair]) => [
        `Zone-pair name ${name}`,
        `    Source-Zone ${pair.source}  Destination-Zone ${pair.destination}`,
        `    service-policy ${pair.policy ?? "not configured"}`,
    ]);
}

function zonePairPolicies(c: Ctx): string[] {
    const { zonePairs: pairs, policyMaps, classMaps } = c.cfg.firewall;
    return Object.entries(pairs).flatMap(([name, pair]) => {
        const policy = pair.policy ? policyMaps[pair.policy] : undefined;
        const lines = [`policy exists on zp ${name}`, ` Zone-pair: ${name}`];
        if (!policy) return lines;
        lines.push(`  Service-policy inspect : ${pair.policy}`);
        const classes = policy.classes.some(item => item.name === "class-default")
            ? policy.classes
            : [...policy.classes, { name: "class-default", action: undefined }];
        for (const item of [...classes].sort(
            (a, b) => Number(a.name === "class-default") - Number(b.name === "class-default"),
        )) {
            const map = classMaps[item.name];
            lines.push(`    Class-map: ${item.name} (${map && !map.any ? "match-all" : "match-any"})`);
            if (item.name === "class-default") lines.push("      Match: any");
            else for (const protocol of map?.protocols ?? []) lines.push(`      Match: protocol ${protocol}`);
            const action = item.action ?? "drop";
            lines.push(`      ${action[0]!.toUpperCase()}${action.slice(1)}`);
        }
        return lines;
    });
}

export function registerServiceShows(show: CliApi["show"]) {
    const ROUTING = ["router", "l3switch"] as const;
    const SWITCHES = ["switch", "l3switch"] as const;
    show("ipv6 interface brief", ipv6Brief);
    show("ipv6 interface <iface:if>", ipv6Interface, ROUTING);
    show("ipv6 route", c => ipv6Routes(c), ROUTING);
    show("ipv6 route static", c => ipv6Routes(c, "S"), ROUTING);
    show("ipv6 route connected", c => ipv6Routes(c, "C"), ROUTING);
    show("etherchannel summary", etherchannelSummary, SWITCHES);
    show("standby", standbyDetail, ROUTING);
    show("standby brief", standbyBrief, ROUTING);
    show("vrrp", vrrpDetail, ROUTING);
    show("vrrp brief", vrrpBrief, ROUTING);
    show("ip dhcp snooping", snooping, SWITCHES);
    show("ip dhcp snooping binding", snoopingBindings, SWITCHES, true);
    show("ip arp inspection", c => arpInspection(c), SWITCHES, true);
    show(
        "ip arp inspection vlan <list:list>",
        c => arpInspection(c, String(c.v.list).split(",").map(Number).filter(Number.isFinite)),
        SWITCHES,
        true,
    );
    show("ip arp inspection interfaces", arpInterfaces, SWITCHES, true);
    show("ntp status", ntpStatus);
    show("ntp associations", ntpAssociations);
    show("logging", logging, undefined, true);
    show("snmp community", snmpCommunity, undefined, true);
    show("zone security", zones, ["router"], true);
    show("zone-pair security", zonePairs, ["router"], true);
    show("policy-map type inspect zone-pair", zonePairPolicies, ["router"], true);
}
