/**
 * The router and switch commands for IPv6, link bundles, gateway redundancy, tunnels, snooping and
 * ARP inspection, time and logging, central logins and the zone firewall. `cli.ts` registers them.
 */
import type { CliApi, Ctx } from "./cli";
import { MATCH_PROTOCOLS } from "./firewall";
import { inNetwork } from "./ip";
import { isLinkLocal, isMulticast6, network6, normalize6, parsePrefix6, show6 } from "./ipv6";
import { protocolOf } from "./etherchannel";
import {
    canonicalInterface,
    type AaaServer,
    type ChannelMode,
    type FhrpGroup,
    type InterfaceConfig,
    type Ipv6Route,
} from "./model";
import { LOG_LEVELS, askServers } from "./services";
import { registerServiceShows } from "./show-services";

export function registerServices(api: CliApi) {
    const { def, show, eachIface, invalid, parseVlanList, IFACE_MODES, ROUTING, SWITCHES } = api;
    const touch = (c: Ctx) => c.net.touch();

    /* ── IPv6 ─────────────────────────────────────────────────────────────────────────────── */

    for (const on of [true, false]) {
        def(
            ["config"],
            `${on ? "" : "no "}ipv6 unicast-routing`,
            c => {
                c.cfg.ipv6Routing = on;
                touch(c);
            },
            ROUTING,
        );
    }

    const six = (iface: InterfaceConfig) => (iface.ipv6 ??= { addresses: [] });

    /** IPv6 addresses belong on routed interfaces, one at a time. */
    const routed = (c: Ctx, apply: (iface: InterfaceConfig) => string | void) => {
        if (c.s.ifaces.length !== 1) return void c.out.push("% Cannot set one address on a range of interfaces.");
        eachIface(c, iface =>
            iface.switchport ? "% IPv6 addresses may not be configured on L2 links." : apply(iface),
        );
    };

    const linkLocal = (c: Ctx) => {
        const address = normalize6(String(c.v.addr));
        if (address === null || !isLinkLocal(address)) return void c.out.push("% Invalid link-local address");
        routed(c, iface => void (six(iface).linkLocal = address));
    };

    const globalAddress = (c: Ctx, eui64: boolean) => {
        const parsed = parsePrefix6(String(c.v.addr));
        if (!parsed) return invalid(c, c.at.addr);
        if (isLinkLocal(parsed.address)) return void c.out.push("% Invalid link-local address");
        if (isMulticast6(parsed.address)) return invalid(c, c.at.addr);
        if (eui64 && parsed.prefix !== 64) return void c.out.push("% Prefix length must be 64 for EUI-64.");
        const address = eui64 ? network6(parsed.address, 64) : parsed.address;
        const own = network6(parsed.address, parsed.prefix);
        for (const other of Object.values(c.cfg.interfaces)) {
            if (c.s.ifaces.includes(other.name)) continue;
            if (
                other.ipv6?.addresses.some(
                    item => item.prefix === parsed.prefix && network6(item.address, item.prefix) === own,
                )
            )
                return void c.out.push(`% ${show6(own)}/${parsed.prefix} overlaps with ${other.name}`);
        }
        routed(c, iface => {
            const list = six(iface).addresses.filter(
                item => !(item.address === address && item.prefix === parsed.prefix),
            );
            list.push({ address, prefix: parsed.prefix, eui64: eui64 || undefined });
            six(iface).addresses = list;
        });
    };

    def(IFACE_MODES, "ipv6 address <word:addr>", c => globalAddress(c, false), ROUTING);
    def(IFACE_MODES, "ipv6 address <word:addr> eui-64", c => globalAddress(c, true), ROUTING);
    def(IFACE_MODES, "ipv6 address <word:addr> link-local", c => linkLocal(c), ROUTING);
    def(IFACE_MODES, "ipv6 enable", c => routed(c, iface => void (six(iface).enabled = true)), ROUTING);
    def(
        IFACE_MODES,
        "no ipv6 enable",
        c => eachIface(c, iface => void (iface.ipv6 && (iface.ipv6.enabled = false))),
        ROUTING,
    );
    def(IFACE_MODES, "no ipv6 address", c => eachIface(c, iface => void (iface.ipv6 = undefined)), ROUTING);
    const removeAddress = (c: Ctx) => {
        const parsed = parsePrefix6(String(c.v.addr));
        const local = normalize6(String(c.v.addr));
        if (!parsed && local === null) return invalid(c, c.at.addr);
        eachIface(c, iface => {
            if (!iface.ipv6) return;
            if (local !== null && iface.ipv6.linkLocal === local) iface.ipv6.linkLocal = undefined;
            iface.ipv6.addresses = iface.ipv6.addresses.filter(
                item =>
                    !parsed ||
                    item.prefix !== parsed.prefix ||
                    network6(item.address, item.prefix) !== network6(parsed.address, parsed.prefix),
            );
        });
    };
    for (const suffix of ["", " eui-64", " link-local"])
        def(IFACE_MODES, `no ipv6 address <word:addr>${suffix}`, removeAddress, ROUTING);

    const staticRoute6 = (c: Ctx, remove: boolean) => {
        const parsed = parsePrefix6(String(c.v.prefix));
        if (!parsed) return invalid(c, c.at.prefix);
        const words = String(c.v.via).split(/\s+/);
        const route: Ipv6Route = {
            network: network6(parsed.address, parsed.prefix),
            prefix: parsed.prefix,
            distance: 1,
        };
        let index = 0;
        const hop = normalize6(words[0]!);
        if (hop === null) {
            let name = canonicalInterface(words[0]!);
            if (!name && words[1]) {
                name = canonicalInterface(`${words[0]}${words[1]}`);
                if (name) index += 1;
            }
            if (!name || !c.cfg.interfaces[name]) return invalid(c, c.at.via);
            route.exitInterface = name;
            index += 1;
            const after = words[index] ? normalize6(words[index]!) : null;
            if (after !== null) {
                route.nextHop = after;
                index += 1;
            }
        } else {
            if (isLinkLocal(hop)) return void c.out.push("% Interface has to be specified for a link-local nexthop");
            route.nextHop = hop;
            index = 1;
        }
        if (words[index]) {
            const distance = Number(words[index]);
            if (!/^\d+$/.test(words[index]!) || distance < 1 || distance > 254 || words[index + 1])
                return invalid(c, c.at.via);
            route.distance = distance;
        }
        const same = (r: Ipv6Route) =>
            r.network === route.network &&
            r.prefix === route.prefix &&
            r.nextHop === route.nextHop &&
            r.exitInterface === route.exitInterface;
        c.cfg.ipv6Routes = c.cfg.ipv6Routes.filter(r => !same(r));
        if (!remove) c.cfg.ipv6Routes.push(route);
        touch(c);
    };
    def(["config"], "ipv6 route <word:prefix> <rest:via>", c => staticRoute6(c, false), ROUTING);
    def(["config"], "no ipv6 route <word:prefix> <rest:via>", c => staticRoute6(c, true), ROUTING);
    def(
        ["config"],
        "no ipv6 route <word:prefix>",
        c => {
            const parsed = parsePrefix6(String(c.v.prefix));
            if (!parsed) return invalid(c, c.at.prefix);
            const own = network6(parsed.address, parsed.prefix);
            c.cfg.ipv6Routes = c.cfg.ipv6Routes.filter(r => !(r.network === own && r.prefix === parsed.prefix));
            touch(c);
        },
        ROUTING,
    );

    /* ── Link bundles ─────────────────────────────────────────────────────────────────────── */

    for (const mode of ["on", "active", "passive", "desirable", "auto"] as const satisfies readonly ChannelMode[]) {
        def(
            ["if", "if-range"],
            `channel-group <num:group:1-48> mode ${mode}`,
            c => joinChannel(c, Number(c.v.group), mode),
            SWITCHES,
        );
    }
    def(["if", "if-range"], "no channel-group", c => eachIface(c, iface => void (iface.channel = undefined)), SWITCHES);

    function joinChannel(c: Ctx, group: number, mode: ChannelMode) {
        const name = `Port-channel${group}`;
        const members = () => Object.values(c.cfg.interfaces).filter(item => item.channel?.group === group);
        for (const port of c.s.ifaces) {
            const iface = c.cfg.interfaces[port]!;
            if (!iface.switchport || port.startsWith("Port-channel"))
                return void c.out.push("% Command rejected: this port cannot join a channel group.");
            if (
                members().some(
                    other => !c.s.ifaces.includes(other.name) && protocolOf(other.channel!.mode) !== protocolOf(mode),
                )
            )
                return void c.out.push(
                    `Command rejected (the interface ${port} cannot be added to group ${group}: the other ports use a different protocol)`,
                );
        }
        const existing = c.cfg.interfaces[name];
        if (!existing) c.out.push(`Creating a port-channel interface Port-channel ${group}`);
        // A port channel set up before its first port hands its settings on; a new one takes the port's.
        const template = existing && members().length === 0 ? existing : undefined;
        for (const port of c.s.ifaces) {
            const iface = c.cfg.interfaces[port]!;
            if (template) api.copySwitchport(template, iface);
            iface.channel = { group, mode };
        }
        if (!existing) {
            const first = c.cfg.interfaces[c.s.ifaces[0]!]!;
            const logical = api.defaultInterface(name, c.kind);
            api.copySwitchport(first, logical);
            c.cfg.interfaces[name] = logical;
        }
        touch(c);
    }

    /* ── Gateway redundancy ───────────────────────────────────────────────────────────────── */

    const L3_MODES = IFACE_MODES;
    const group = (iface: InterfaceConfig, protocol: "standby" | "vrrp", number: number): FhrpGroup => {
        const groups = (iface[protocol] ??= {});
        return (groups[number] ??= { priority: 100, preempt: protocol === "vrrp" });
    };
    for (const protocol of ["standby", "vrrp"] as const) {
        const number = protocol === "standby" ? "<num:g:0-255>" : "<num:g:1-255>";
        const onRouted = (c: Ctx, apply: (iface: InterfaceConfig, settings: FhrpGroup) => string | void) =>
            eachIface(c, iface =>
                iface.switchport
                    ? "% Invalid input: this is a layer-2 port."
                    : apply(iface, group(iface, protocol, Number(c.v.g))),
            );
        def(
            L3_MODES,
            `${protocol} ${number} ip <ip:vip>`,
            c => {
                const vip = Number(c.v.vip);
                onRouted(c, (iface, settings) => {
                    if (!iface.ip) c.out.push("% Warning: this interface has no IP address yet.");
                    else if (protocol === "standby" && iface.ip.address === vip)
                        return "% address cannot equal interface IP address";
                    else if (!inNetwork(vip, iface.ip.address, iface.ip.mask))
                        c.out.push("% Warning: address is not within a subnet on this interface");
                    settings.ip = vip;
                });
            },
            ROUTING,
        );
        const max = protocol === "standby" ? 255 : 254;
        def(
            L3_MODES,
            `${protocol} ${number} priority <num:p:${protocol === "standby" ? 0 : 1}-${max}>`,
            c => onRouted(c, (_, settings) => void (settings.priority = Number(c.v.p))),
            ROUTING,
        );
        def(
            L3_MODES,
            `${protocol} ${number} preempt`,
            c => onRouted(c, (_, settings) => void (settings.preempt = true)),
            ROUTING,
        );
        def(
            L3_MODES,
            `no ${protocol} ${number} preempt`,
            c => onRouted(c, (_, settings) => void (settings.preempt = false)),
            ROUTING,
        );
        def(
            L3_MODES,
            `no ${protocol} ${number} priority`,
            c => onRouted(c, (_, settings) => void (settings.priority = 100)),
            ROUTING,
        );
        const drop = (c: Ctx) => eachIface(c, iface => void delete iface[protocol]?.[Number(c.v.g)]);
        def(L3_MODES, `no ${protocol} ${number}`, drop, ROUTING);
        def(L3_MODES, `no ${protocol} ${number} ip`, drop, ROUTING);
    }
    def(
        L3_MODES,
        "standby version <num:v:1-2>",
        c => eachIface(c, i => void (i.standbyVersion = Number(c.v.v) as 1 | 2)),
        ROUTING,
    );

    /* ── Tunnels ──────────────────────────────────────────────────────────────────────────── */

    const tunnel = (c: Ctx, apply: (settings: NonNullable<InterfaceConfig["tunnel"]>) => void) =>
        eachIface(c, iface => {
            if (!iface.name.startsWith("Tunnel")) return "% Invalid input: this is not a tunnel interface.";
            apply((iface.tunnel ??= {}));
        });
    def(
        ["if"],
        "tunnel source <iface:if>",
        c => {
            const name = String(c.v.if);
            if (!c.cfg.interfaces[name] || name.startsWith("Tunnel")) return invalid(c, c.at.if);
            tunnel(c, settings => void (settings.source = name));
        },
        ["router"],
    );
    def(
        ["if"],
        "tunnel destination <ip:dst>",
        c => tunnel(c, settings => void (settings.destination = Number(c.v.dst))),
        ["router"],
    );
    def(["if"], "tunnel mode gre ip", c => tunnel(c, () => {}), ["router"]);
    def(["if"], "no tunnel source", c => tunnel(c, settings => void (settings.source = undefined)), ["router"]);
    def(["if"], "no tunnel destination", c => tunnel(c, settings => void (settings.destination = undefined)), [
        "router",
    ]);

    /* ── DHCP snooping and ARP inspection ─────────────────────────────────────────────────── */

    for (const on of [true, false]) {
        const no = on ? "" : "no ";
        def(
            ["config"],
            `${no}ip dhcp snooping`,
            c => {
                c.cfg.snooping.enabled = on;
                touch(c);
            },
            SWITCHES,
        );
        def(
            ["config"],
            `${no}ip dhcp snooping information option`,
            c => {
                c.cfg.snooping.option82 = on;
                touch(c);
            },
            SWITCHES,
        );
        const vlans = (list: number[]) => (current: number[]) =>
            on ? [...new Set([...current, ...list])].sort((a, b) => a - b) : current.filter(v => !list.includes(v));
        def(
            ["config"],
            `${no}ip dhcp snooping vlan <list:list>`,
            c => {
                c.cfg.snooping.vlans = vlans(parseVlanList(String(c.v.list)) ?? [])(c.cfg.snooping.vlans);
                touch(c);
            },
            SWITCHES,
        );
        def(
            ["config"],
            `${no}ip arp inspection vlan <list:list>`,
            c => {
                c.cfg.arpInspection = vlans(parseVlanList(String(c.v.list)) ?? [])(c.cfg.arpInspection);
                touch(c);
            },
            SWITCHES,
        );
        def(
            ["if", "if-range"],
            `${no}ip dhcp snooping trust`,
            c => eachIface(c, i => void (i.dhcpTrust = on)),
            SWITCHES,
        );
        def(
            ["if", "if-range"],
            `${no}ip arp inspection trust`,
            c => eachIface(c, i => void (i.arpTrust = on)),
            SWITCHES,
        );
        def(
            ["config"],
            `${no}ip dhcp relay information trust-all`,
            c => {
                c.cfg.relayTrustAll = on;
                touch(c);
            },
            ROUTING,
        );
    }
    def(["if", "if-range"], "ip dhcp snooping limit rate <num:r:1-2048>", () => {}, SWITCHES);

    /* ── Time, logging, monitoring ────────────────────────────────────────────────────────── */

    def(["config"], "ntp server <ip:server>", c => {
        const server = Number(c.v.server);
        if (!c.cfg.monitoring.ntpServers.includes(server)) c.cfg.monitoring.ntpServers.push(server);
        touch(c);
    });
    def(["config"], "no ntp server <ip:server>", c => {
        c.cfg.monitoring.ntpServers = c.cfg.monitoring.ntpServers.filter(s => s !== Number(c.v.server));
        touch(c);
    });
    for (const [pattern, on] of [
        ["service timestamps log datetime msec", true],
        ["service timestamps log datetime", true],
        ["service timestamps log uptime", false],
        ["no service timestamps log", false],
        ["no service timestamps", false],
    ] as const) {
        def(["config"], pattern, c => {
            c.cfg.monitoring.logTimestamps = on;
            touch(c);
        });
    }
    def(["config"], "service timestamps debug datetime msec", () => {});
    for (const pattern of ["logging host <ip:server>", "logging <ip:server>"]) {
        def(["config"], pattern, c => {
            const server = Number(c.v.server);
            if (!c.cfg.monitoring.logHosts.includes(server)) c.cfg.monitoring.logHosts.push(server);
            touch(c);
        });
        def(["config"], `no ${pattern}`, c => {
            c.cfg.monitoring.logHosts = c.cfg.monitoring.logHosts.filter(s => s !== Number(c.v.server));
            touch(c);
        });
    }
    def(["config"], "logging trap <word:level>", c => {
        const text = String(c.v.level).toLowerCase();
        const named = LOG_LEVELS.findIndex(level => level.startsWith(text));
        const level = /^[0-7]$/.test(text) ? Number(text) : text.length >= 2 ? named : -1;
        if (level < 0) return invalid(c, c.at.level);
        c.cfg.monitoring.logTrap = level;
        touch(c);
    });
    def(["config"], "no logging trap", c => {
        c.cfg.monitoring.logTrap = 6;
        touch(c);
    });
    for (const access of ["ro", "rw"] as const) {
        const set = (c: Ctx, acl?: string) => {
            const name = String(c.v.community);
            const list = c.cfg.monitoring.communities.filter(item => item.name !== name);
            list.push({ name, access: access === "ro" ? "RO" : "RW", acl });
            c.cfg.monitoring.communities = list;
            touch(c);
        };
        def(["config"], `snmp-server community <word:community> ${access}`, c => set(c));
        def(["config"], `snmp-server community <word:community> ${access} <word:acl>`, c => set(c, String(c.v.acl)));
    }
    for (const pattern of [
        "no snmp-server community <word:community>",
        "no snmp-server community <word:community> <rest:rest>",
    ]) {
        def(["config"], pattern, c => {
            c.cfg.monitoring.communities = c.cfg.monitoring.communities.filter(
                item => item.name !== String(c.v.community),
            );
            touch(c);
        });
    }
    def(["config"], "snmp-server location <rest:text>", c => {
        c.cfg.monitoring.location = String(c.v.text);
        touch(c);
    });
    def(["config"], "snmp-server contact <rest:text>", c => {
        c.cfg.monitoring.contact = String(c.v.text);
        touch(c);
    });

    /* ── AAA ──────────────────────────────────────────────────────────────────────────────── */

    def(["config"], "aaa new-model", c => {
        c.cfg.aaa.newModel = true;
        touch(c);
    });
    def(["config"], "no aaa new-model", c => {
        c.cfg.aaa = { newModel: false, servers: c.cfg.aaa.servers, login: {}, authorization: {}, accounting: {} };
        c.cfg.vtyAuthList = undefined;
        touch(c);
    });
    for (const [word, type, mode] of [
        ["radius", "radius", "radius"],
        ["tacacs", "tacacs+", "tacacs"],
    ] as const) {
        def(["config"], `${word} server <word:name>`, c => {
            const name = String(c.v.name);
            if (!c.cfg.aaa.servers.some(s => s.type === type && s.name === name))
                c.cfg.aaa.servers.push({ type, name });
            c.s.mode = mode;
            c.s.server = name;
            touch(c);
        });
        def(["config"], `no ${word} server <word:name>`, c => {
            c.cfg.aaa.servers = c.cfg.aaa.servers.filter(s => !(s.type === type && s.name === c.v.name));
            touch(c);
        });
    }
    const server = (c: Ctx, apply: (entry: AaaServer) => void) => {
        const type = c.s.mode === "radius" ? "radius" : "tacacs+";
        const entry = c.cfg.aaa.servers.find(s => s.type === type && s.name === c.s.server);
        if (entry) apply(entry);
        touch(c);
    };
    def(["radius", "tacacs"], "address ipv4 <ip:ip>", c => server(c, s => void (s.address = Number(c.v.ip))));
    def(["radius"], "address ipv4 <ip:ip> auth-port <num:a:1-65535> acct-port <num:b:1-65535>", c =>
        server(c, s => void (s.address = Number(c.v.ip))),
    );
    def(["radius", "tacacs"], "key <rest:key>", c =>
        server(c, s => void (s.key = String(c.v.key).replace(/^0\s+/, ""))),
    );

    /** AAA commands exist only once `aaa new-model` is on. */
    const newModel = (c: Ctx, run: () => void) => {
        if (!c.cfg.aaa.newModel) return invalid(c, c.tokens[1]?.start);
        run();
        touch(c);
    };
    def(["config"], "aaa authentication login <word:list> <rest:methods>", c => {
        newModel(c, () => {
            const words = String(c.v.methods).split(/\s+/);
            const methods: string[] = [];
            for (let i = 0; i < words.length; i += 1) {
                const word = words[i]!.toLowerCase();
                const next = words[i + 1]?.toLowerCase();
                if (word === "group" && (next === "tacacs+" || next === "radius")) {
                    methods.push(`group ${next}`);
                    i += 1;
                } else if (word === "local" || word === "enable" || word === "none") methods.push(word);
                else return invalid(c, c.at.methods);
            }
            c.cfg.aaa.login[String(c.v.list)] = methods;
        });
    });
    def(["config"], "no aaa authentication login <word:list>", c =>
        newModel(c, () => delete c.cfg.aaa.login[String(c.v.list)]),
    );
    for (const kind of ["authorization", "accounting"] as const) {
        def(["config"], `aaa ${kind} exec <word:list> <rest:methods>`, c => {
            newModel(c, () => {
                const methods = String(c.v.methods).toLowerCase();
                const group = "group (tacacs\\+|radius)";
                const valid =
                    kind === "accounting"
                        ? new RegExp(`^(start-stop|stop-only) ${group}$`)
                        : new RegExp(`^(${group}( local)?|local|none)$`);
                if (!valid.test(methods)) return invalid(c, c.at.methods);
                c.cfg.aaa[kind][`exec ${c.v.list}`] = methods;
            });
        });
        def(["config"], `no aaa ${kind} exec <word:list>`, c =>
            newModel(c, () => delete c.cfg.aaa[kind][`exec ${c.v.list}`]),
        );
    }
    def(["line"], "login authentication <word:list>", c => {
        if (!c.cfg.aaa.newModel || c.s.line !== "vty") return invalid(c, c.tokens[1]?.start);
        c.cfg.vtyAuthList = String(c.v.list);
        touch(c);
    });
    def(["line"], "no login authentication", c => {
        c.cfg.vtyAuthList = undefined;
        touch(c);
    });
    def(["priv"], "test aaa group <word:type> <word:user> <rest:password>", c => {
        const type = String(c.v.type).toLowerCase();
        if (type !== "tacacs+" && type !== "radius") return invalid(c, c.at.type);
        const password = String(c.v.password).replace(/\s+(legacy|new-code)$/, "");
        const answer = askServers(c.net, c.id, type, String(c.v.user), password);
        c.out.push(`Attempting authentication test to server-group ${type} using ${type}`);
        c.out.push(
            answer === "accept"
                ? "User was successfully authenticated."
                : answer === "reject"
                  ? "User authentication request was rejected by server."
                  : "No authoritative response from any server.",
        );
    });

    /* ── Zone firewall ────────────────────────────────────────────────────────────────────── */

    const fw = (c: Ctx) => c.cfg.firewall;
    def(
        ["config"],
        "zone security <word:name>",
        c => {
            const name = String(c.v.name);
            if (!fw(c).zones.includes(name)) fw(c).zones.push(name);
            c.s.mode = "zone";
            touch(c);
        },
        ["router"],
    );
    def(
        ["config"],
        "no zone security <word:name>",
        c => {
            fw(c).zones = fw(c).zones.filter(zone => zone !== c.v.name);
            for (const iface of Object.values(c.cfg.interfaces)) if (iface.zone === c.v.name) iface.zone = undefined;
            touch(c);
        },
        ["router"],
    );
    for (const [pattern, any] of [
        ["class-map type inspect match-any <word:name>", true],
        ["class-map type inspect match-all <word:name>", false],
        ["class-map type inspect <word:name>", false],
    ] as const) {
        def(
            ["config"],
            pattern,
            c => {
                const name = String(c.v.name);
                const existing = fw(c).classMaps[name];
                fw(c).classMaps[name] = {
                    any: pattern.includes("match-") || !existing ? any : existing.any,
                    protocols: existing?.protocols ?? [],
                };
                c.s.mode = "cmap";
                c.s.map = name;
                touch(c);
            },
            ["router"],
        );
    }
    def(
        ["config"],
        "no class-map type inspect <word:name>",
        c => {
            delete fw(c).classMaps[String(c.v.name)];
            touch(c);
        },
        ["router"],
    );
    def(["cmap"], "match protocol <word:protocol>", c => {
        const protocol = String(c.v.protocol).toLowerCase();
        if (!MATCH_PROTOCOLS[protocol]) return invalid(c, c.at.protocol);
        const map = fw(c).classMaps[c.s.map!]!;
        if (!map.protocols.includes(protocol)) map.protocols.push(protocol);
        touch(c);
    });
    def(["cmap"], "no match protocol <word:protocol>", c => {
        const map = fw(c).classMaps[c.s.map!]!;
        map.protocols = map.protocols.filter(p => p !== String(c.v.protocol).toLowerCase());
        touch(c);
    });
    def(
        ["config"],
        "policy-map type inspect <word:name>",
        c => {
            const name = String(c.v.name);
            fw(c).policyMaps[name] ??= { classes: [] };
            c.s.mode = "pmap";
            c.s.map = name;
            touch(c);
        },
        ["router"],
    );
    def(
        ["config"],
        "no policy-map type inspect <word:name>",
        c => {
            delete fw(c).policyMaps[String(c.v.name)];
            touch(c);
        },
        ["router"],
    );
    const openClass = (c: Ctx, name: string) => {
        const map = fw(c).policyMaps[c.s.map!]!;
        if (name !== "class-default" && !fw(c).classMaps[name])
            return void c.out.push(`% class map ${name} is not defined`);
        if (!map.classes.some(item => item.name === name)) map.classes.push({ name });
        c.s.mode = "pmap-c";
        c.s.policyClass = name;
        touch(c);
    };
    def(["pmap", "pmap-c"], "class type inspect <word:name>", c => openClass(c, String(c.v.name)));
    def(["pmap", "pmap-c"], "class class-default", c => openClass(c, "class-default"));
    for (const action of ["inspect", "pass", "drop"] as const) {
        const set = (c: Ctx) => {
            const item = fw(c).policyMaps[c.s.map!]!.classes.find(entry => entry.name === c.s.policyClass)!;
            if (action === "inspect" && item.name === "class-default")
                return void c.out.push("% Inspect is not allowed for class-default here.");
            item.action = action;
            touch(c);
        };
        def(["pmap-c"], action, set);
        if (action === "drop") def(["pmap-c"], "drop log", set);
    }
    def(
        ["config"],
        "zone-pair security <word:name> source <word:from> destination <word:to>",
        c => {
            for (const key of ["from", "to"] as const) {
                const zone = String(c.v[key]);
                if (zone !== "self" && !fw(c).zones.includes(zone))
                    return void c.out.push(`% Zone ${zone} has not been defined`);
            }
            const name = String(c.v.name);
            const source = String(c.v.from);
            const destination = String(c.v.to);
            const same = Object.entries(fw(c).zonePairs).find(
                ([other, pair]) => other !== name && pair.source === source && pair.destination === destination,
            );
            if (same) return void c.out.push(`% Zone-pair ${same[0]} already uses this source and destination`);
            const previous = fw(c).zonePairs[name];
            fw(c).zonePairs[name] = { source, destination, policy: previous?.policy };
            c.s.mode = "zpair";
            c.s.map = name;
            touch(c);
        },
        ["router"],
    );
    def(
        ["config"],
        "no zone-pair security <word:name>",
        c => {
            delete fw(c).zonePairs[String(c.v.name)];
            touch(c);
        },
        ["router"],
    );
    def(["zpair"], "service-policy type inspect <word:policy>", c => {
        const policy = String(c.v.policy);
        if (!fw(c).policyMaps[policy]) return void c.out.push(`% policy map ${policy} not configured`);
        fw(c).zonePairs[c.s.map!]!.policy = policy;
        touch(c);
    });
    def(["zpair"], "no service-policy type inspect <word:policy>", c => {
        fw(c).zonePairs[c.s.map!]!.policy = undefined;
        touch(c);
    });
    def(
        IFACE_MODES,
        "zone-member security <word:zone>",
        c => {
            const zone = String(c.v.zone);
            if (!fw(c).zones.includes(zone)) return void c.out.push(`% Zone ${zone} does not exist.`);
            eachIface(c, iface => void (iface.zone = zone));
        },
        ["router"],
    );
    for (const pattern of ["no zone-member security", "no zone-member security <word:zone>"]) {
        def(IFACE_MODES, pattern, c => eachIface(c, iface => void (iface.zone = undefined)), ["router"]);
    }

    /* ── Show ─────────────────────────────────────────────────────────────────────────────── */

    registerServiceShows(show);
}
