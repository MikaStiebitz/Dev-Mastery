import { formatIp, maskToPrefix, networkOf, parseIp, parseMask, prefixToMask, broadcastOf, type Ip } from "./ip";
import {
    canonicalInterface,
    defaultInterface,
    isHostKind,
    isSubinterface,
    isSwitchKind,
    parentInterface,
    type Acl,
    type AclAddress,
    type AclEntry,
    type AclPort,
    type DeviceConfig,
    type DeviceKind,
    type InterfaceConfig,
    type LineConfig,
} from "./model";
import type { Network } from "./network";
import {
    showAccessLists,
    showArp,
    showCdpNeighbors,
    showLldpNeighbors,
    showDhcpBinding,
    showInterface,
    showInterfaceSwitchport,
    showInterfacesStatus,
    showInterfacesTrunk,
    showIpInterfaceBrief,
    showIpProtocols,
    showIpRoute,
    showIpSsh,
    showMacTable,
    showNatStatistics,
    showNatTranslations,
    showOspfInterface,
    showOspfInterfaceBrief,
    showOspfNeighbors,
    showPortSecurity,
    showSpanningTree,
    showVersion,
    showVlanBrief,
    interfaceStatus,
    runningConfig,
    sortInterfaces,
} from "./show";
import { registerServices } from "./cli-services";
import { switchportShape } from "./etherchannel";
import { holderKey } from "./fhrp";
import { normalize6, show6 } from "./ipv6";
import { roundTrip6 } from "./ipv6net";
import { ntpSource } from "./services";
import { analyze, commit, roundTrip, sshReady, type RoundTrip } from "./sim";
import { hostCommand, hostPrompt, newHostState, type HostState } from "./host";

/**
 * The IOS-style command line of routers and switches. Commands are registered as patterns
 * ("ip route <ip:net> <mask:mask> <rest:via>") and compiled into a tree per mode, which gives IOS's
 * behaviour for free: any unique prefix of a keyword works ("conf t", "sh ip int br"), an ambiguous
 * one says so, `?` lists what may come next and Tab completes.
 */

export type Mode =
    | "user"
    | "priv"
    | "config"
    | "if"
    | "if-range"
    | "subif"
    | "line"
    | "router"
    | "vlan"
    | "dhcp"
    | "std-nacl"
    | "ext-nacl"
    | "radius"
    | "tacacs"
    | "cmap"
    | "pmap"
    | "pmap-c"
    | "zone"
    | "zpair";

type Pending =
    | { kind: "enable"; tries: number }
    | { kind: "return" }
    | { kind: "console"; tries: number }
    | { kind: "remote-user"; target: string; via: "ssh" | "telnet" }
    | { kind: "remote-password"; target: string; via: "ssh" | "telnet"; user?: string; tries: number };

export interface Session {
    device: string;
    mode: Mode;
    ifaces: string[];
    line?: "con" | "vty";
    vlans: number[];
    pool?: string;
    acl?: string;
    /** The AAA server, class map, policy map or zone pair being configured. */
    server?: string;
    map?: string;
    policyClass?: string;
    pending?: Pending;
    /** On a PC: the router session opened with ssh/telnet, if any. */
    remote?: Session;
    /** This session is a remote (vty) login. */
    vty?: boolean;
    /** PCs keep their own small state (e.g. a released DHCP lease). */
    host?: HostState;
}

export function newSession(network: Network, device: string): Session {
    const kind = network.spec(device).kind;
    return {
        device,
        mode: "user",
        ifaces: [],
        vlans: [],
        host: isHostKind(kind) ? newHostState() : undefined,
    };
}

/* ── Prompts ──────────────────────────────────────────────────────────────────────────────── */

const MODE_SUFFIX: Record<Mode, string> = {
    user: ">",
    priv: "#",
    config: "(config)#",
    if: "(config-if)#",
    "if-range": "(config-if-range)#",
    subif: "(config-subif)#",
    line: "(config-line)#",
    router: "(config-router)#",
    vlan: "(config-vlan)#",
    dhcp: "(dhcp-config)#",
    "std-nacl": "(config-std-nacl)#",
    "ext-nacl": "(config-ext-nacl)#",
    radius: "(config-radius-server)#",
    tacacs: "(config-server-tacacs)#",
    cmap: "(config-cmap)#",
    pmap: "(config-pmap)#",
    "pmap-c": "(config-pmap-c)#",
    zone: "(config-sec-zone)#",
    zpair: "(config-sec-zone-pair)#",
};

export function promptOf(network: Network, session: Session): string {
    if (session.remote) return promptOf(network, session.remote);
    const login = hostPrompt(session);
    if (login !== null) return login;
    const pending = session.pending;
    if (pending?.kind === "enable" || pending?.kind === "console" || pending?.kind === "remote-password")
        return "Password: ";
    if (pending?.kind === "remote-user") return "Username: ";
    if (pending?.kind === "return") return "";
    if (isHostKind(network.spec(session.device).kind)) return "C:\\>";
    return `${network.name(session.device)}${MODE_SUFFIX[session.mode]}`;
}

/** True when the next input is a password (the terminal hides what is typed). */
export function expectsSecret(session: Session): boolean {
    const active = session.remote ?? session;
    if (!session.remote && session.host?.login?.step === "password") return true;
    const kind = active.pending?.kind;
    return kind === "enable" || kind === "console" || kind === "remote-password";
}

/* ── Patterns and the command tree ────────────────────────────────────────────────────────── */

type ParamType = "ip" | "mask" | "wild" | "num" | "word" | "iface" | "rest" | "list";

interface Param {
    type: ParamType;
    name: string;
    min?: number;
    max?: number;
}

type Values = Record<string, string | number>;

export interface Ctx {
    net: Network;
    s: Session;
    id: string;
    cfg: DeviceConfig;
    kind: DeviceKind;
    v: Values;
    out: string[];
    /** The words as typed, and where each parameter began in the line (for the `^` marker). */
    tokens: Token[];
    at: Record<string, number>;
    /** The screen column of the line's first character (prompt and leading blanks). */
    column: number;
}

const INVALID = "% Invalid input detected at '^' marker.";

/** Rejects the line the usual way: a `^` under the word that is wrong, then the message. */
function invalid(c: Ctx, position: number | undefined) {
    c.out.push(`${" ".repeat(c.column + (position ?? 0))}^`, INVALID);
}

interface Def {
    modes: readonly Mode[];
    pattern: string;
    kinds?: readonly DeviceKind[];
    run: (c: Ctx) => void;
}

interface TNode {
    kw?: string;
    param?: Param;
    children: TNode[];
    def?: Def;
}

const ROUTING: readonly DeviceKind[] = ["router", "l3switch"];
const SWITCHES: readonly DeviceKind[] = ["switch", "l3switch"];
const IFACE_MODES: readonly Mode[] = ["if", "if-range", "subif"];
const CONFIG_MODES: readonly Mode[] = [
    ...(["config", "if", "if-range", "subif", "line", "router", "vlan", "dhcp", "std-nacl", "ext-nacl"] as const),
    ...(["radius", "tacacs", "cmap", "pmap", "pmap-c", "zone", "zpair"] as const),
];
const EXEC: readonly Mode[] = ["user", "priv"];

function parsePattern(pattern: string): (string | Param)[] {
    return pattern.split(" ").map(token => {
        const match = token.match(/^<(\w+):(\w+)(?::(\d+)-(\d+))?>$/);
        if (!match) return token;
        return {
            type: match[1] as ParamType,
            name: match[2]!,
            min: match[3] !== undefined ? Number(match[3]) : undefined,
            max: match[4] !== undefined ? Number(match[4]) : undefined,
        };
    });
}

function insert(root: TNode, def: Def) {
    let node = root;
    for (const part of parsePattern(def.pattern)) {
        let child =
            typeof part === "string"
                ? node.children.find(c => c.kw === part)
                : node.children.find(c => c.param && c.param.type === part.type && c.param.name === part.name);
        if (!child) {
            child = typeof part === "string" ? { kw: part, children: [] } : { param: part, children: [] };
            node.children.push(child);
        }
        node = child;
    }
    node.def = def;
}

/* ── Matching ─────────────────────────────────────────────────────────────────────────────── */

interface Token {
    text: string;
    start: number;
}

function tokenize(line: string): Token[] {
    return [...line.matchAll(/\S+/g)].map(m => ({ text: m[0], start: m.index ?? 0 }));
}

type MatchResult =
    | { kind: "ok"; def: Def; values: Values; at: Record<string, number>; words: string[] }
    | { kind: "invalid"; at: number; offset: number }
    | { kind: "ambiguous" }
    | { kind: "incomplete" };

function paramConsume(
    param: Param,
    tokens: Token[],
    index: number,
    line: string,
): { value: string | number; used: number } | null {
    const token = tokens[index];
    if (!token) return null;
    const text = token.text;
    switch (param.type) {
        case "ip":
        case "wild": {
            const ip = parseIp(text);
            return ip === null ? null : { value: ip, used: 1 };
        }
        case "mask": {
            const ip = parseIp(text);
            if (ip === null) return null;
            return { value: ip, used: 1 };
        }
        case "num": {
            if (!/^\d+$/.test(text)) return null;
            const value = Number(text);
            if (param.min !== undefined && value < param.min) return null;
            if (param.max !== undefined && value > param.max) return null;
            return { value, used: 1 };
        }
        case "word":
            return { value: text, used: 1 };
        case "list":
            return parseVlanList(text) ? { value: text, used: 1 } : null;
        case "iface": {
            const one = canonicalInterface(text);
            if (one) return { value: one, used: 1 };
            const next = tokens[index + 1];
            if (next && /^[a-z]+(-[a-z]*)?$/i.test(text)) {
                const two = canonicalInterface(`${text}${next.text}`);
                if (two) return { value: two, used: 2 };
            }
            return null;
        }
        case "rest":
            return { value: line.slice(token.start).trim(), used: tokens.length - index };
    }
}

/** How many leading characters of `text` still fit some keyword: the `^` goes under the first that does not. */
function keywordOverlap(node: TNode, text: string): number {
    let best = 0;
    for (const child of node.children) {
        if (!child.kw) continue;
        const keyword = child.kw.toLowerCase();
        let length = 0;
        while (length < text.length && length < keyword.length && keyword[length] === text[length]) length += 1;
        best = Math.max(best, length);
    }
    return best < text.length ? best : 0;
}

function match(root: TNode, tokens: Token[], line: string): MatchResult {
    let node = root;
    const values: Values = {};
    const at: Record<string, number> = {};
    /** The line with keywords and interface names written out in full. */
    const words: string[] = [];
    let index = 0;
    while (index < tokens.length) {
        const text = tokens[index]!.text.toLowerCase();
        const keywords = node.children.filter(child => child.kw && child.kw.toLowerCase().startsWith(text));
        const exact = keywords.find(child => child.kw!.toLowerCase() === text);
        if (exact || keywords.length === 1) {
            node = exact ?? keywords[0]!;
            words.push(node.kw!);
            index += 1;
            continue;
        }
        if (keywords.length > 1) {
            // A parameter may still take it (a word param next to keywords): keywords win only when unique.
            const param = node.children.find(
                child => child.param && child.param.type !== "word" && child.param.type !== "rest",
            );
            if (!param || !paramConsume(param.param!, tokens, index, line)) return { kind: "ambiguous" };
        }
        let moved = false;
        for (const child of node.children) {
            if (!child.param) continue;
            const consumed = paramConsume(child.param, tokens, index, line);
            if (!consumed) continue;
            values[child.param.name] = consumed.value;
            at[child.param.name] = tokens[index]!.start;
            node = child;
            if (child.param.type === "iface") words.push(String(consumed.value));
            else words.push(...tokens.slice(index, index + consumed.used).map(token => token.text));
            index += consumed.used;
            moved = true;
            break;
        }
        if (!moved) return { kind: "invalid", at: index, offset: keywordOverlap(node, text) };
    }
    if (!node.def) return { kind: "incomplete" };
    return { kind: "ok", def: node.def, values, at, words };
}

/* ── Command definitions ──────────────────────────────────────────────────────────────────── */

const DEFS: Def[] = [];

function def(modes: readonly Mode[], pattern: string, run: (c: Ctx) => void, kinds?: readonly DeviceKind[]) {
    DEFS.push({ modes, pattern, run, kinds });
}

const touch = (c: Ctx) => c.net.touch();

/* Exec */

def(["user"], "enable", c => {
    const { cfg, s } = c;
    if (cfg.enableSecret || cfg.enablePassword) {
        s.pending = { kind: "enable", tries: 0 };
        return;
    }
    if (s.vty) {
        c.out.push("% No password set");
        return;
    }
    s.mode = "priv";
});
// Already privileged: nothing happens, as on a real device.
def(["priv"], "enable", () => {});
def(["priv"], "disable", c => {
    c.s.mode = "user";
});
def(EXEC, "exit", c => endSession(c));
def(EXEC, "logout", c => endSession(c));
def(["priv"], "configure terminal", c => {
    c.out.push("Enter configuration commands, one per line.  End with CNTL/Z.");
    c.s.mode = "config";
});
def(["priv"], "configure", c => {
    c.out.push(
        "Configuring from terminal, memory, or network [terminal]? ",
        "Enter configuration commands, one per line.  End with CNTL/Z.",
    );
    c.s.mode = "config";
});
def(EXEC, "ping <word:target>", c =>
    String(c.v.target).includes(":") ? ping6(c, String(c.v.target)) : ping(c, String(c.v.target)),
);
def(EXEC, "ping ipv6 <word:target>", c => ping6(c, String(c.v.target)));
def(EXEC, "traceroute <word:target>", c =>
    String(c.v.target).includes(":") ? traceroute6(c, String(c.v.target)) : traceroute(c, String(c.v.target)),
);
def(EXEC, "traceroute ipv6 <word:target>", c => traceroute6(c, String(c.v.target)));
def(["priv"], "copy running-config startup-config", c => save(c));
def(["priv"], "write memory", c => save(c));
def(["priv"], "write", c => save(c));
def(["priv"], "copy startup-config running-config", c => {
    const saved = c.net.startup.get(c.id);
    if (!saved) {
        c.out.push("%Error opening nvram:/startup-config (No such file or directory)");
        return;
    }
    c.net.devices.set(c.id, structuredClone(saved));
    c.out.push(
        `Destination filename [running-config]? `,
        `${Object.keys(saved.interfaces).length * 40} bytes copied in 0.416 secs`,
    );
    touch(c);
});
def(["priv"], "erase startup-config", c => {
    c.net.startup.set(c.id, null);
    c.out.push(
        "Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]",
        "[OK]",
        "Erase of nvram: complete",
    );
});
def(["priv"], "write erase", c => {
    c.net.startup.set(c.id, null);
    c.out.push(
        "Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]",
        "[OK]",
        "Erase of nvram: complete",
    );
});
def(["priv"], "reload", c => {
    const saved = c.net.startup.get(c.id);
    const current = runningConfig(c.net, c.id).slice(3).join("\n");
    const stored = saved ? runningConfig(c.net, c.id, saved).slice(3).join("\n") : null;
    if (current !== stored) c.out.push("System configuration has been modified. Save? [yes/no]: no");
    c.out.push("Proceed with reload? [confirm]", "", "System Bootstrap, booting...", "");
    const spec = c.net.spec(c.id);
    const fresh = saved ? structuredClone(saved) : freshConfig(c.net, spec.id);
    c.net.devices.set(c.id, fresh);
    c.net.arp.get(c.id)?.clear();
    c.net.translations.delete(c.id);
    touch(c);
    if (!saved)
        c.out.push(
            "         --- System Configuration Dialog ---",
            "",
            "% Please answer 'yes' or 'no'.",
            "Would you like to enter the initial configuration dialog? [yes/no]: no",
            "",
        );
    c.out.push("Press RETURN to get started!");
    c.s.mode = "user";
});
def(["priv"], "clear ip nat translation *", c => {
    c.net.translations.delete(c.id);
    touch(c);
});
def(["priv"], "clear ip ospf process", c => c.out.push("Reset ALL OSPF processes? [no]: yes"), ROUTING);
def(["priv"], "clear arp-cache", c => {
    c.net.arp.get(c.id)?.clear();
});
def(["priv"], "clear mac address-table dynamic", c => {
    c.net.talked.clear();
    touch(c);
});
def(EXEC, "terminal length <num:n:0-512>", () => {});
def(EXEC, "terminal monitor", () => {});

/* Show */

const SHOW_MODES: readonly Mode[] = ["user", "priv"];
function show(pattern: string, render: (c: Ctx) => string[], kinds?: readonly DeviceKind[], privOnly = false) {
    def(privOnly ? ["priv"] : SHOW_MODES, `show ${pattern}`, c => c.out.push(...render(c)), kinds);
}

show("running-config", c => runningConfig(c.net, c.id), undefined, true);
show(
    "running-config interface <iface:if>",
    c => {
        const lines = runningConfig(c.net, c.id);
        const start = lines.indexOf(`interface ${c.v.if}`);
        if (start < 0) {
            invalid(c, c.at.if);
            return [];
        }
        const end = lines.indexOf("!", start);
        return ["Building configuration...", "", ...lines.slice(start, end), "end"];
    },
    undefined,
    true,
);
show(
    "startup-config",
    c => {
        const saved = c.net.startup.get(c.id);
        return saved
            ? ["Using 1024 out of 262136 bytes", ...runningConfig(c.net, c.id, saved).slice(3)]
            : ["startup-config is not present"];
    },
    undefined,
    true,
);
show("ip interface brief", c => showIpInterfaceBrief(c.net, c.id));
show("interfaces", c =>
    sortInterfaces(Object.keys(c.cfg.interfaces)).flatMap(name => showInterface(c.net, c.id, name)),
);
/** An interface the device does not have gets the usual marker under its name. */
const known = (c: Ctx, render: () => string[]): string[] => {
    if (c.cfg.interfaces[String(c.v.if)]) return render();
    invalid(c, c.at.if);
    return [];
};
show("interfaces <iface:if>", c => known(c, () => showInterface(c.net, c.id, String(c.v.if))));
show(
    "interfaces <iface:if> switchport",
    c => known(c, () => showInterfaceSwitchport(c.net, c.id, String(c.v.if))),
    SWITCHES,
);
show("interfaces status", c => showInterfacesStatus(c.net, c.id), SWITCHES);
show("interfaces trunk", c => showInterfacesTrunk(c.net, c.id), SWITCHES);
show("vlan brief", c => showVlanBrief(c.net, c.id), SWITCHES);
show("vlan", c => showVlanBrief(c.net, c.id), SWITCHES);
show("vlan id <num:vlan:1-4094>", c => showVlanBrief(c.net, c.id, Number(c.v.vlan)), SWITCHES);
show("ip route", c => showIpRoute(c.net, c.id));
show("ip route connected", c => showIpRoute(c.net, c.id, "connected"), ROUTING);
show("ip route static", c => showIpRoute(c.net, c.id, "static"), ROUTING);
show("ip route ospf", c => showIpRoute(c.net, c.id, "ospf"), ROUTING);
show("ip ospf neighbor", c => showOspfNeighbors(c.net, c.id), ROUTING);
show("ip ospf interface brief", c => showOspfInterfaceBrief(c.net, c.id), ROUTING);
show("ip ospf interface", c => showOspfInterface(c.net, c.id), ROUTING);
show("ip ospf interface <iface:if>", c => known(c, () => showOspfInterface(c.net, c.id, String(c.v.if))), ROUTING);
show("ip protocols", c => showIpProtocols(c.net, c.id), ROUTING);
show("access-lists", c => showAccessLists(c.net, c.id));
show("access-lists <word:name>", c => showAccessLists(c.net, c.id, String(c.v.name)));
show("ip access-lists", c => showAccessLists(c.net, c.id));
show("ip nat translations", c => showNatTranslations(c.net, c.id), ROUTING);
show("ip nat statistics", c => showNatStatistics(c.net, c.id), ROUTING);
show("ip dhcp binding", c => showDhcpBinding(c.net, c.id));
show("spanning-tree", c => showSpanningTree(c.net, c.id), SWITCHES);
show("spanning-tree vlan <num:vlan:1-4094>", c => showSpanningTree(c.net, c.id, Number(c.v.vlan)), SWITCHES);
show("mac address-table", c => showMacTable(c.net, c.id), SWITCHES);
show("arp", c => showArp(c.net, c.id));
show("ip arp", c => showArp(c.net, c.id));
show("cdp neighbors", c => showCdpNeighbors(c.net, c.id));
show("lldp neighbors", c => showLldpNeighbors(c.net, c.id));
show("version", c => showVersion(c.net, c.id));
show("port-security", c => showPortSecurity(c.net, c.id), SWITCHES);
show(
    "port-security interface <iface:if>",
    c => known(c, () => showPortSecurity(c.net, c.id, String(c.v.if))),
    SWITCHES,
);
show("ip ssh", c => showIpSsh(c.net, c.id));
show("history", c => (c.net.history.get(c.id) ?? []).slice(-10).map(line => `  ${line}`));
// The star marks a clock nobody has set from a time server.
show("clock", c => [`${ntpSource(c.net, c.id) ? "" : "*"}10:42:17.123 UTC Thu Dec 10 2026`]);

/* Leaving modes */

def(CONFIG_MODES, "end", c => {
    c.s.mode = "priv";
    c.s.ifaces = [];
});
def(CONFIG_MODES, "exit", c => {
    if (c.s.mode === "config") c.s.mode = "priv";
    else if (c.s.mode === "pmap-c") c.s.mode = "pmap";
    else c.s.mode = "config";
    c.s.ifaces = [];
});
def(CONFIG_MODES, "do <rest:command>", c => {
    const saved = c.s.mode;
    c.s.mode = "priv";
    const lines = execute(c.net, c.s, String(c.v.command), c.column + (c.at.command ?? 0));
    c.s.mode = c.s.mode === "priv" ? saved : c.s.mode;
    c.out.push(...lines);
});

/* Global configuration */

def(["config"], "hostname <word:name>", c => {
    const name = String(c.v.name);
    if (!/^[A-Za-z][A-Za-z0-9-]{0,62}$/.test(name)) {
        c.out.push("% Hostname contains one or more illegal characters.");
        return;
    }
    c.cfg.hostname = name;
    touch(c);
});
def(["config"], "no hostname", c => {
    c.cfg.hostname = c.id;
    touch(c);
});
def(["config"], "enable secret <rest:pw>", c => {
    c.cfg.enableSecret = String(c.v.pw).replace(/^0\s+/, "");
    touch(c);
});
def(["config"], "enable password <rest:pw>", c => {
    const pw = String(c.v.pw).replace(/^0\s+/, "");
    if (c.cfg.enableSecret && c.cfg.enableSecret === pw)
        c.out.push(
            "The enable password you have chosen is the same as your enable secret.",
            "This is not recommended.  Re-enter the enable password.",
        );
    c.cfg.enablePassword = pw;
    touch(c);
});
def(["config"], "no enable secret", c => {
    c.cfg.enableSecret = undefined;
    touch(c);
});
def(["config"], "no enable password", c => {
    c.cfg.enablePassword = undefined;
    touch(c);
});
def(["config"], "service password-encryption", c => {
    c.cfg.passwordEncryption = true;
    touch(c);
});
def(["config"], "no service password-encryption", c => {
    c.cfg.passwordEncryption = false;
    touch(c);
});
def(["config"], "banner motd <rest:text>", c => {
    const raw = String(c.v.text);
    const delimiter = raw[0]!;
    const end = raw.indexOf(delimiter, 1);
    if (raw.length < 2 || end < 0) {
        c.out.push(
            `Enter TEXT message.  End with the character '${delimiter}'.`,
            "% Banner text must end with the delimiter on the same line in this simulator.",
        );
        return;
    }
    c.cfg.banner = raw.slice(1, end);
    touch(c);
});
def(["config"], "no banner motd", c => {
    c.cfg.banner = undefined;
    touch(c);
});
for (const pattern of ["ip domain-name <word:name>", "ip domain name <word:name>"]) {
    def(["config"], pattern, c => {
        c.cfg.domainName = String(c.v.name);
        touch(c);
    });
}
for (const pattern of [
    "no ip domain-name",
    "no ip domain-name <word:name>",
    "no ip domain name",
    "no ip domain name <word:name>",
]) {
    def(["config"], pattern, c => {
        c.cfg.domainName = undefined;
        touch(c);
    });
}
def(["config"], "no ip domain-lookup", c => {
    c.cfg.noDomainLookup = true;
    touch(c);
});
def(["config"], "ip domain-lookup", c => {
    c.cfg.noDomainLookup = false;
    touch(c);
});
const generateKeys = (c: Ctx, bits: number) => {
    if (!c.cfg.domainName) {
        c.out.push("% Please define a domain-name first.");
        return;
    }
    c.out.push(
        `The name for the keys will be: ${c.cfg.hostname}.${c.cfg.domainName}`,
        "",
        `% The key modulus size is ${bits} bits`,
        `% Generating ${bits} bit RSA keys, keys will be non-exportable...[OK]`,
    );
    if (bits < 768) c.out.push("% SSH version 2 needs keys of at least 768 bits.");
    c.cfg.rsaBits = bits;
    if (!c.cfg.sshVersion && bits >= 768) c.out.push("*Mar 1 0:12:01.123: %SSH-5-ENABLED: SSH 1.99 has been enabled");
    touch(c);
};
def(["config"], "crypto key generate rsa", c => {
    c.out.push("How many bits in the modulus [512]: 1024");
    generateKeys(c, 1024);
});
def(["config"], "crypto key generate rsa modulus <num:bits:360-4096>", c => generateKeys(c, Number(c.v.bits)));
def(["config"], "crypto key generate rsa general-keys modulus <num:bits:360-4096>", c =>
    generateKeys(c, Number(c.v.bits)),
);
def(["config"], "crypto key zeroize rsa", c => {
    c.cfg.rsaBits = 0;
    touch(c);
});
def(["config"], "ip ssh version <num:v:1-2>", c => {
    if (c.cfg.rsaBits < 768 && Number(c.v.v) === 2) {
        c.out.push("Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).");
        return;
    }
    c.cfg.sshVersion = Number(c.v.v) as 1 | 2;
    touch(c);
});
def(["config"], "no ip ssh version", c => {
    c.cfg.sshVersion = null;
    touch(c);
});
const addUser = (c: Ctx, privilege: number) => {
    const name = String(c.v.user);
    const secret = String(c.v.pw).replace(/^0\s+/, "");
    const existing = c.cfg.users.find(u => u.name === name);
    if (existing) {
        existing.secret = secret;
        existing.privilege = privilege;
    } else c.cfg.users.push({ name, secret, privilege });
    touch(c);
};
def(["config"], "username <word:user> secret <rest:pw>", c => addUser(c, 1));
def(["config"], "username <word:user> password <rest:pw>", c => addUser(c, 1));
def(["config"], "username <word:user> privilege <num:p:0-15> secret <rest:pw>", c => addUser(c, Number(c.v.p)));
def(["config"], "username <word:user> privilege <num:p:0-15> password <rest:pw>", c => addUser(c, Number(c.v.p)));
def(["config"], "no username <word:user>", c => {
    c.cfg.users = c.cfg.users.filter(u => u.name !== c.v.user);
    touch(c);
});
def(["config"], "line console <num:n:0-0>", c => {
    c.s.mode = "line";
    c.s.line = "con";
});
def(["config"], "line vty <num:a:0-15> <num:b:0-15>", c => {
    c.s.mode = "line";
    c.s.line = "vty";
});
def(["config"], "line vty <num:a:0-15>", c => {
    c.s.mode = "line";
    c.s.line = "vty";
});

def(CONFIG_MODES, "interface <iface:if>", c => enterInterface(c, String(c.v.if)));
def(CONFIG_MODES, "interface range <rest:range>", c => {
    const names = parseRange(String(c.v.range));
    if (!names || names.some(name => !c.cfg.interfaces[name])) {
        c.out.push("% Command rejected: invalid interface range.");
        return;
    }
    c.s.mode = "if-range";
    c.s.ifaces = names;
});
def(["config"], "no interface <iface:if>", c => {
    const name = String(c.v.if);
    if (!isSubinterface(name) && !name.startsWith("Loopback") && !name.startsWith("Vlan")) {
        c.out.push("% Physical interfaces cannot be removed.");
        return;
    }
    delete c.cfg.interfaces[name];
    touch(c);
});

def(
    ["config"],
    "vlan <list:list>",
    c => {
        const list = parseVlanList(String(c.v.list));
        if (!list || list.some(v => v < 1 || v > 4094 || (v >= 1002 && v <= 1005))) {
            c.out.push("% Invalid VLAN id(s).");
            return;
        }
        for (const vlan of list)
            if (!c.cfg.vlans[vlan]) c.cfg.vlans[vlan] = { name: `VLAN${String(vlan).padStart(4, "0")}` };
        c.s.mode = "vlan";
        c.s.vlans = list;
        touch(c);
    },
    SWITCHES,
);
def(
    ["config"],
    "no vlan <list:list>",
    c => {
        const list = parseVlanList(String(c.v.list)) ?? [];
        for (const vlan of list) {
            if (vlan === 1) {
                c.out.push("%Default VLAN 1 may not be deleted.");
                continue;
            }
            delete c.cfg.vlans[vlan];
        }
        touch(c);
    },
    SWITCHES,
);
def(["vlan"], "name <word:name>", c => {
    for (const vlan of c.s.vlans) c.cfg.vlans[vlan] = { name: String(c.v.name) };
    touch(c);
});
def(["vlan"], "no name", c => {
    for (const vlan of c.s.vlans) c.cfg.vlans[vlan] = { name: `VLAN${String(vlan).padStart(4, "0")}` };
    touch(c);
});

def(
    ["config"],
    "ip routing",
    c => {
        c.cfg.ipRouting = true;
        touch(c);
    },
    ["l3switch", "router"],
);
def(
    ["config"],
    "no ip routing",
    c => {
        c.cfg.ipRouting = false;
        touch(c);
    },
    ["l3switch"],
);
def(
    ["config"],
    "ip default-gateway <ip:gw>",
    c => {
        c.cfg.defaultGateway = Number(c.v.gw);
        touch(c);
    },
    SWITCHES,
);
for (const pattern of ["no ip default-gateway", "no ip default-gateway <ip:gw>"]) {
    def(
        ["config"],
        pattern,
        c => {
            c.cfg.defaultGateway = undefined;
            touch(c);
        },
        SWITCHES,
    );
}

def(["config"], "ip route <ip:net> <mask:mask> <rest:via>", c => staticRoute(c, false), ROUTING);
def(["config"], "no ip route <ip:net> <mask:mask> <rest:via>", c => staticRoute(c, true), ROUTING);
def(
    ["config"],
    "no ip route <ip:net> <mask:mask>",
    c => {
        c.cfg.staticRoutes = c.cfg.staticRoutes.filter(
            r => !(r.network === Number(c.v.net) && r.mask === Number(c.v.mask)),
        );
        touch(c);
    },
    ROUTING,
);

def(
    ["config"],
    "router ospf <num:pid:1-65535>",
    c => {
        const pid = Number(c.v.pid);
        if (c.cfg.ospf && c.cfg.ospf.pid !== pid) {
            c.out.push(`% This simulator runs one OSPF process; process ${c.cfg.ospf.pid} already exists.`);
            return;
        }
        c.cfg.ospf ??= {
            pid,
            networks: [],
            passive: [],
            passiveDefault: false,
            activeExceptions: [],
            defaultOriginate: false,
            referenceBandwidth: 100,
        };
        c.s.mode = "router";
        touch(c);
    },
    ROUTING,
);
def(
    ["config"],
    "no router ospf <num:pid:1-65535>",
    c => {
        c.cfg.ospf = undefined;
        touch(c);
    },
    ROUTING,
);
def(["router"], "network <ip:ip> <wild:wild> area <num:area:0-4294967295>", c => {
    let wildcard = Number(c.v.wild);
    // IOS 15 accepts a subnet mask here and turns it into the wildcard.
    if (wildcard !== 0 && wildcard !== 0xffffffff && wildcard >>> 31 === 1 && maskToPrefix(wildcard) !== null)
        wildcard = ~wildcard >>> 0;
    const address = (Number(c.v.ip) & ~wildcard) >>> 0;
    const ospf = c.cfg.ospf!;
    if (!ospf.networks.some(n => n.address === address && n.wildcard === wildcard))
        ospf.networks.push({ address, wildcard, area: Number(c.v.area) });
    touch(c);
});
def(["router"], "no network <ip:ip> <wild:wild> area <num:area:0-4294967295>", c => {
    const ospf = c.cfg.ospf!;
    ospf.networks = ospf.networks.filter(
        n => !(n.address === (Number(c.v.ip) & ~Number(c.v.wild)) >>> 0 && n.wildcard === Number(c.v.wild)),
    );
    touch(c);
});
def(["router"], "router-id <ip:rid>", c => {
    // A real router only needs the reset once it has neighbours; here the new ID applies at once.
    if ((analyze(c.net).neighbors.get(c.id) ?? []).length > 0)
        c.out.push('% OSPF: Reload or use "clear ip ospf process" command, for this to take effect');
    c.cfg.ospf!.routerId = Number(c.v.rid);
    touch(c);
});
def(["router"], "no router-id", c => {
    c.cfg.ospf!.routerId = undefined;
    touch(c);
});
def(["router"], "passive-interface default", c => {
    c.cfg.ospf!.passiveDefault = true;
    c.cfg.ospf!.activeExceptions = [];
    touch(c);
});
def(["router"], "no passive-interface default", c => {
    c.cfg.ospf!.passiveDefault = false;
    touch(c);
});
def(["router"], "passive-interface <iface:if>", c => {
    const ospf = c.cfg.ospf!;
    const name = String(c.v.if);
    if (!c.cfg.interfaces[name]) return void c.out.push("% Invalid interface.");
    if (ospf.passiveDefault) ospf.activeExceptions = ospf.activeExceptions.filter(n => n !== name);
    else if (!ospf.passive.includes(name)) ospf.passive.push(name);
    touch(c);
});
def(["router"], "no passive-interface <iface:if>", c => {
    const ospf = c.cfg.ospf!;
    const name = String(c.v.if);
    if (ospf.passiveDefault) {
        if (!ospf.activeExceptions.includes(name)) ospf.activeExceptions.push(name);
    } else ospf.passive = ospf.passive.filter(n => n !== name);
    touch(c);
});
def(["router"], "default-information originate", c => {
    c.cfg.ospf!.defaultOriginate = true;
    touch(c);
});
def(["router"], "no default-information originate", c => {
    c.cfg.ospf!.defaultOriginate = false;
    touch(c);
});
def(["router"], "no auto-cost reference-bandwidth", c => {
    c.cfg.ospf!.referenceBandwidth = 100;
    touch(c);
});
def(["router"], "auto-cost reference-bandwidth <num:bw:1-4294967>", c => {
    c.cfg.ospf!.referenceBandwidth = Number(c.v.bw);
    c.out.push(
        "% OSPF: Reference bandwidth is changed.",
        "        Please ensure reference bandwidth is consistent across all routers.",
    );
    touch(c);
});

/* ACLs */

def(["config"], "access-list <num:n:1-2699> remark <rest:text>", c => {
    const acl = ensureAcl(c, String(c.v.n), false);
    if (acl) {
        acl.remarks.push(String(c.v.text));
        touch(c);
    }
});
def(["config"], "access-list <num:n:1-2699> <rest:entry>", c => {
    const name = String(c.v.n);
    const acl = ensureAcl(c, name, false);
    if (!acl) return;
    const parsed = parseAclEntry(String(c.v.entry), acl.type);
    if (typeof parsed === "string") {
        if (acl.entries.length === 0 && acl.remarks.length === 0) delete c.cfg.acls[name];
        aclError(c, String(c.v.entry), parsed);
        return;
    }
    parsed.seq = (acl.entries.at(-1)?.seq ?? 0) + 10;
    acl.entries.push(parsed);
    touch(c);
});
def(["config"], "no access-list <num:n:1-2699>", c => {
    delete c.cfg.acls[String(c.v.n)];
    touch(c);
});
for (const type of ["standard", "extended"] as const) {
    def(["config"], `ip access-list ${type} <word:name>`, c => {
        const name = String(c.v.name);
        const numeric = /^\d+$/.test(name);
        if (numeric && aclTypeOf(Number(name)) !== type) {
            c.out.push(`% Invalid access list number for ${type} access list.`);
            return;
        }
        const existing = c.cfg.acls[name];
        if (existing && existing.type !== type) {
            c.out.push(`% A named ${existing.type} IP access list with this name already exists`);
            return;
        }
        c.cfg.acls[name] ??= { name, type, named: !numeric, entries: [], remarks: [] };
        c.s.mode = type === "standard" ? "std-nacl" : "ext-nacl";
        c.s.acl = name;
        touch(c);
    });
    def(["config"], `no ip access-list ${type} <word:name>`, c => {
        delete c.cfg.acls[String(c.v.name)];
        touch(c);
    });
}
for (const action of ["permit", "deny"] as const) {
    def(["std-nacl", "ext-nacl"], `${action} <rest:entry>`, c => namedEntry(c, `${action} ${c.v.entry}`, undefined));
    def(["std-nacl", "ext-nacl"], `<num:seq:1-2147483647> ${action} <rest:entry>`, c =>
        namedEntry(c, `${action} ${c.v.entry}`, Number(c.v.seq)),
    );
}
def(["std-nacl", "ext-nacl"], "remark <rest:text>", c => {
    c.cfg.acls[c.s.acl!]!.remarks.push(String(c.v.text));
    touch(c);
});
for (const action of ["permit", "deny"] as const) {
    // `no permit …` / `no deny …` takes the matching line out, without knowing its number.
    def(["std-nacl", "ext-nacl"], `no ${action} <rest:entry>`, c => {
        const acl = c.cfg.acls[c.s.acl!]!;
        const text = `${action} ${c.v.entry}`;
        const parsed = parseAclEntry(text, acl.type);
        if (typeof parsed === "string") return aclError(c, text, parsed);
        const shape = (e: AclEntry) =>
            JSON.stringify([
                e.action,
                e.protocol,
                e.source,
                e.sourcePort,
                e.destination,
                e.destinationPort,
                e.established,
                e.icmp,
            ]);
        acl.entries = acl.entries.filter(e => shape(e) !== shape(parsed));
        touch(c);
    });
}
def(["std-nacl", "ext-nacl"], "no <num:seq:1-2147483647>", c => {
    const acl = c.cfg.acls[c.s.acl!]!;
    acl.entries = acl.entries.filter(e => e.seq !== Number(c.v.seq));
    touch(c);
});

/* NAT */

def(
    ["config"],
    "ip nat inside source static <ip:local> <ip:global>",
    c => {
        const local = Number(c.v.local);
        const global = Number(c.v.global);
        if (c.cfg.nat.statics.some(e => e.global === global && e.local !== local)) {
            c.out.push(`% similar static entry (${formatIp(local)} -> ${formatIp(global)}) already exists`);
            return;
        }
        if (!c.cfg.nat.statics.some(e => e.local === local)) c.cfg.nat.statics.push({ local, global });
        touch(c);
    },
    ["router"],
);
def(
    ["config"],
    "no ip nat inside source static <ip:local> <ip:global>",
    c => {
        c.cfg.nat.statics = c.cfg.nat.statics.filter(
            e => !(e.local === Number(c.v.local) && e.global === Number(c.v.global)),
        );
        touch(c);
    },
    ["router"],
);
const natRule = (c: Ctx, rule: { interface?: string; pool?: string; overload: boolean }) => {
    const acl = String(c.v.acl);
    c.cfg.nat.dynamic = c.cfg.nat.dynamic.filter(r => r.acl !== acl);
    c.cfg.nat.dynamic.push({ acl, ...rule });
    touch(c);
};
def(
    ["config"],
    "ip nat inside source list <word:acl> interface <iface:if> overload",
    c => natRule(c, { interface: String(c.v.if), overload: true }),
    ["router"],
);
def(
    ["config"],
    "ip nat inside source list <word:acl> interface <iface:if>",
    c => natRule(c, { interface: String(c.v.if), overload: true }),
    ["router"],
);
def(
    ["config"],
    "ip nat inside source list <word:acl> pool <word:pool> overload",
    c => natRule(c, { pool: String(c.v.pool), overload: true }),
    ["router"],
);
def(
    ["config"],
    "ip nat inside source list <word:acl> pool <word:pool>",
    c => natRule(c, { pool: String(c.v.pool), overload: false }),
    ["router"],
);
def(
    ["config"],
    "no ip nat inside source list <word:acl> <rest:rest>",
    c => {
        c.cfg.nat.dynamic = c.cfg.nat.dynamic.filter(r => r.acl !== String(c.v.acl));
        touch(c);
    },
    ["router"],
);
def(
    ["config"],
    "ip nat pool <word:name> <ip:start> <ip:end> netmask <mask:mask>",
    c => {
        const name = String(c.v.name);
        c.cfg.nat.pools = c.cfg.nat.pools.filter(p => p.name !== name);
        c.cfg.nat.pools.push({ name, start: Number(c.v.start), end: Number(c.v.end), mask: Number(c.v.mask) });
        touch(c);
    },
    ["router"],
);
def(
    ["config"],
    "ip nat pool <word:name> <ip:start> <ip:end> prefix-length <num:len:1-32>",
    c => {
        const name = String(c.v.name);
        c.cfg.nat.pools = c.cfg.nat.pools.filter(p => p.name !== name);
        c.cfg.nat.pools.push({
            name,
            start: Number(c.v.start),
            end: Number(c.v.end),
            mask: prefixToMask(Number(c.v.len)),
        });
        touch(c);
    },
    ["router"],
);

/* DHCP */

def(["config"], "ip dhcp excluded-address <ip:low>", c => {
    c.cfg.dhcpExcluded.push([Number(c.v.low), Number(c.v.low)]);
    touch(c);
});
def(["config"], "ip dhcp excluded-address <ip:low> <ip:high>", c => {
    const low = Number(c.v.low);
    const high = Number(c.v.high);
    if (high < low) return void c.out.push("% Invalid address range.");
    c.cfg.dhcpExcluded.push([low, high]);
    touch(c);
});
def(["config"], "no ip dhcp excluded-address <ip:low>", c => {
    c.cfg.dhcpExcluded = c.cfg.dhcpExcluded.filter(([low]) => low !== Number(c.v.low));
    touch(c);
});
def(["config"], "no ip dhcp excluded-address <ip:low> <ip:high>", c => {
    c.cfg.dhcpExcluded = c.cfg.dhcpExcluded.filter(
        ([low, high]) => !(low === Number(c.v.low) && high === Number(c.v.high)),
    );
    touch(c);
});
def(["config"], "ip dhcp pool <word:name>", c => {
    const name = String(c.v.name);
    c.cfg.dhcpPools[name] ??= { name };
    c.s.mode = "dhcp";
    c.s.pool = name;
    touch(c);
});
def(["config"], "no ip dhcp pool <word:name>", c => {
    delete c.cfg.dhcpPools[String(c.v.name)];
    touch(c);
});
def(["dhcp"], "network <ip:ip> <rest:mask>", c => {
    const mask = parseMask(String(c.v.mask));
    if (mask === null) return void c.out.push("% Invalid mask.");
    c.cfg.dhcpPools[c.s.pool!]!.network = { address: networkOf(Number(c.v.ip), mask), mask };
    touch(c);
});
def(["dhcp"], "default-router <ip:ip>", c => {
    c.cfg.dhcpPools[c.s.pool!]!.defaultRouter = Number(c.v.ip);
    touch(c);
});
def(["dhcp"], "dns-server <ip:ip>", c => {
    c.cfg.dhcpPools[c.s.pool!]!.dns = Number(c.v.ip);
    touch(c);
});
def(["dhcp"], "domain-name <word:name>", c => {
    c.cfg.dhcpPools[c.s.pool!]!.domain = String(c.v.name);
    touch(c);
});
def(["dhcp"], "lease <rest:time>", () => {});
for (const [pattern, clear] of [
    ["no network", (pool: DeviceConfig["dhcpPools"][string]) => void (pool.network = undefined)],
    ["no default-router", (pool: DeviceConfig["dhcpPools"][string]) => void (pool.defaultRouter = undefined)],
    ["no dns-server", (pool: DeviceConfig["dhcpPools"][string]) => void (pool.dns = undefined)],
    ["no domain-name", (pool: DeviceConfig["dhcpPools"][string]) => void (pool.domain = undefined)],
] as const) {
    for (const full of [pattern, `${pattern} <rest:value>`]) {
        def(["dhcp"], full, c => {
            clear(c.cfg.dhcpPools[c.s.pool!]!);
            touch(c);
        });
    }
}

/* Spanning tree */

def(
    ["config"],
    "spanning-tree mode pvst",
    c => {
        c.cfg.stpMode = "pvst";
        touch(c);
    },
    SWITCHES,
);
def(
    ["config"],
    "spanning-tree mode rapid-pvst",
    c => {
        c.cfg.stpMode = "rapid-pvst";
        touch(c);
    },
    SWITCHES,
);
def(
    ["config"],
    "spanning-tree vlan <list:list> priority <num:p:0-61440>",
    c => {
        const priority = Number(c.v.p);
        if (priority % 4096 !== 0) {
            c.out.push(
                "% Bridge Priority must be in increments of 4096.",
                "% Allowed values are:",
                "  0     4096  8192  12288 16384 20480 24576 28672",
                "  32768 36864 40960 45056 49152 53248 57344 61440",
            );
            return;
        }
        for (const vlan of parseVlanList(String(c.v.list)) ?? []) c.cfg.stpPriority[vlan] = priority;
        touch(c);
    },
    SWITCHES,
);
def(
    ["config"],
    "spanning-tree vlan <list:list> root primary",
    c => {
        const analysis = analyze(c.net);
        for (const vlan of parseVlanList(String(c.v.list)) ?? []) {
            const bridge = analysis.stp.get(c.id)?.get(vlan);
            const rootPriority = bridge ? bridge.rootPriority - vlan : 32768;
            let priority = 24576;
            if (bridge && !bridge.isRoot && rootPriority <= 24576) priority = Math.max(0, rootPriority - 4096);
            c.cfg.stpPriority[vlan] = priority;
        }
        touch(c);
    },
    SWITCHES,
);
def(
    ["config"],
    "spanning-tree vlan <list:list> root secondary",
    c => {
        for (const vlan of parseVlanList(String(c.v.list)) ?? []) c.cfg.stpPriority[vlan] = 28672;
        touch(c);
    },
    SWITCHES,
);
def(
    ["config"],
    "no spanning-tree vlan <list:list> priority",
    c => {
        for (const vlan of parseVlanList(String(c.v.list)) ?? []) delete c.cfg.stpPriority[vlan];
        touch(c);
    },
    SWITCHES,
);
for (const pattern of [
    "no spanning-tree vlan <list:list> root",
    "no spanning-tree vlan <list:list> root primary",
    "no spanning-tree vlan <list:list> root secondary",
    "no spanning-tree vlan <list:list> priority <num:p:0-61440>",
]) {
    def(
        ["config"],
        pattern,
        c => {
            for (const vlan of parseVlanList(String(c.v.list)) ?? []) delete c.cfg.stpPriority[vlan];
            touch(c);
        },
        SWITCHES,
    );
}
def(["config"], "cdp run", () => {});
def(["config"], "no cdp run", () => {});
def(["config"], "lldp run", () => {});
def(["config"], "no lldp run", () => {});

/* Interface configuration (applies to every interface of a range) */

/** Settings typed on a port channel also go to its member ports. */
function eachIface(c: Ctx, apply: (iface: InterfaceConfig) => string | void, own = false) {
    const names = own ? c.s.ifaces : withMembers(c);
    for (const name of names) {
        const iface = c.cfg.interfaces[name];
        if (!iface) continue;
        const message = apply(iface);
        if (message) {
            c.out.push(message);
            if (c.s.ifaces.length === 1) return;
        }
    }
    touch(c);
}

function withMembers(c: Ctx): string[] {
    const names = [...c.s.ifaces];
    for (const name of c.s.ifaces) {
        const group = name.match(/^Port-channel(\d+)$/)?.[1];
        if (!group) continue;
        for (const iface of Object.values(c.cfg.interfaces))
            if (iface.channel?.group === Number(group) && !names.includes(iface.name)) names.push(iface.name);
    }
    return names;
}

def(IFACE_MODES, "description <rest:text>", c => eachIface(c, i => void (i.description = String(c.v.text)), true));
def(IFACE_MODES, "no description", c => eachIface(c, i => void (i.description = undefined), true));
def(IFACE_MODES, "shutdown", c => eachIface(c, i => void (i.shutdown = true)));
def(IFACE_MODES, "no shutdown", c => eachIface(c, i => void (i.shutdown = false)));
def(IFACE_MODES, "ip address <ip:ip> <mask:mask>", c => setAddress(c));
def(IFACE_MODES, "no ip address", c => eachIface(c, i => void (i.ip = undefined)));
def(IFACE_MODES, "no ip address <ip:ip> <mask:mask>", c => eachIface(c, i => void (i.ip = undefined)));
def(IFACE_MODES, "duplex <word:d>", () => {});
def(IFACE_MODES, "speed <word:s>", () => {});

const l2 = (c: Ctx, apply: (iface: InterfaceConfig) => string | void) =>
    eachIface(c, iface => {
        if (!iface.switchport) return "% Invalid input: this is a routed port.";
        return apply(iface);
    });

def(["if", "if-range"], "switchport mode access", c => l2(c, i => void (i.mode = "access")), SWITCHES);
def(
    ["if", "if-range"],
    "switchport mode trunk",
    c =>
        l2(c, i => {
            if (c.kind === "l3switch" && !i.trunkEncapsulation)
                return `Command rejected: An interface whose trunk encapsulation is "Auto" can not be configured to "trunk" mode.`;
            i.mode = "trunk";
        }),
    SWITCHES,
);
def(["if", "if-range"], "no switchport mode", c => l2(c, i => void (i.mode = "dynamic-auto")), SWITCHES);
def(["if", "if-range"], "switchport mode dynamic auto", c => l2(c, i => void (i.mode = "dynamic-auto")), SWITCHES);
def(
    ["if", "if-range"],
    "switchport mode dynamic desirable",
    c => l2(c, i => void (i.mode = "dynamic-desirable")),
    SWITCHES,
);
def(["if", "if-range"], "switchport trunk encapsulation dot1q", c => l2(c, i => void (i.trunkEncapsulation = true)), [
    "l3switch",
]);
def(["if", "if-range"], "switchport nonegotiate", c => l2(c, i => void (i.nonegotiate = true)), SWITCHES);
def(["if", "if-range"], "no switchport nonegotiate", c => l2(c, i => void (i.nonegotiate = false)), SWITCHES);
def(
    ["if", "if-range"],
    "switchport access vlan <num:vlan:1-4094>",
    c => {
        const vlan = Number(c.v.vlan);
        if (!c.cfg.vlans[vlan]) {
            c.out.push("% Access VLAN does not exist. Creating vlan " + vlan);
            c.cfg.vlans[vlan] = { name: `VLAN${String(vlan).padStart(4, "0")}` };
        }
        l2(c, i => void (i.accessVlan = vlan));
    },
    SWITCHES,
);
def(["if", "if-range"], "no switchport access vlan", c => l2(c, i => void (i.accessVlan = 1)), SWITCHES);
def(
    ["if", "if-range"],
    "switchport trunk native vlan <num:vlan:1-4094>",
    c => l2(c, i => void (i.nativeVlan = Number(c.v.vlan))),
    SWITCHES,
);
def(["if", "if-range"], "no switchport trunk native vlan", c => l2(c, i => void (i.nativeVlan = 1)), SWITCHES);
def(
    ["if", "if-range"],
    "switchport trunk allowed vlan <rest:list>",
    c => {
        const text = String(c.v.list).trim();
        l2(c, iface => {
            const current = iface.allowed ?? range(1, 4094);
            const words = text.split(/\s+/);
            const op = words[0]!.toLowerCase();
            if (op === "all") iface.allowed = null;
            else if (op === "none") iface.allowed = [];
            else if (op === "add" || op === "remove" || op === "except") {
                const list = parseVlanList(words.slice(1).join(""));
                if (!list) return "% Invalid VLAN list.";
                if (op === "add") iface.allowed = [...new Set([...current, ...list])].sort((a, b) => a - b);
                else if (op === "remove") iface.allowed = current.filter(v => !list.includes(v));
                else iface.allowed = range(1, 4094).filter(v => !list.includes(v));
                if (iface.allowed.length === 4094) iface.allowed = null;
            } else {
                const list = parseVlanList(text.replace(/\s+/g, ""));
                if (!list) return "% Invalid VLAN list.";
                iface.allowed = list;
            }
        });
    },
    SWITCHES,
);
def(["if", "if-range"], "no switchport trunk allowed vlan", c => l2(c, i => void (i.allowed = null)), SWITCHES);
def(
    ["if", "if-range"],
    "no switchport",
    c =>
        eachIface(c, iface => {
            if (iface.name.startsWith("Vlan")) return "% Invalid input.";
            if (iface.channel || iface.name.startsWith("Port-channel"))
                return "% Layer-3 port channels are not part of this simulator.";
            iface.switchport = false;
            iface.shutdown = false;
        }),
    ["l3switch"],
);
def(
    ["if", "if-range"],
    "switchport",
    c =>
        eachIface(c, iface => {
            iface.switchport = true;
            iface.ip = undefined;
        }),
    ["l3switch"],
);
const security = (c: Ctx, apply: (iface: InterfaceConfig) => string | void) =>
    l2(c, iface => {
        if (iface.mode !== "access" && iface.mode !== "trunk")
            return `Command rejected: ${iface.name} is a dynamic port.`;
        return apply(iface);
    });
def(
    ["if", "if-range"],
    "switchport port-security",
    c => security(c, i => void (i.portSecurity.enabled = true)),
    SWITCHES,
);
def(
    ["if", "if-range"],
    "no switchport port-security",
    c => l2(c, i => void (i.portSecurity.enabled = false)),
    SWITCHES,
);
def(
    ["if", "if-range"],
    "switchport port-security maximum <num:max:1-132>",
    c => security(c, i => void (i.portSecurity.maximum = Number(c.v.max))),
    SWITCHES,
);
for (const violation of ["shutdown", "restrict", "protect"] as const) {
    def(
        ["if", "if-range"],
        `switchport port-security violation ${violation}`,
        c => security(c, i => void (i.portSecurity.violation = violation)),
        SWITCHES,
    );
}
def(
    ["if", "if-range"],
    "switchport port-security mac-address sticky",
    c => security(c, i => void (i.portSecurity.sticky = true)),
    SWITCHES,
);
def(
    ["if", "if-range"],
    "no switchport port-security maximum",
    c => l2(c, i => void (i.portSecurity.maximum = 1)),
    SWITCHES,
);
def(
    ["if", "if-range"],
    "no switchport port-security violation",
    c => l2(c, i => void (i.portSecurity.violation = "shutdown")),
    SWITCHES,
);
def(
    ["if", "if-range"],
    "no switchport port-security mac-address sticky",
    c =>
        l2(c, i => {
            i.portSecurity.sticky = false;
            i.portSecurity.macs = [];
        }),
    SWITCHES,
);
def(
    ["if", "if-range"],
    "no switchport port-security mac-address <word:mac>",
    c => {
        const mac = normaliseMac(String(c.v.mac));
        if (!mac) return void c.out.push("% Invalid MAC address.");
        l2(c, i => void (i.portSecurity.macs = i.portSecurity.macs.filter(known => known !== mac)));
    },
    SWITCHES,
);
def(
    ["if", "if-range"],
    "switchport port-security mac-address <word:mac>",
    c => {
        const mac = normaliseMac(String(c.v.mac));
        if (!mac) return void c.out.push("% Invalid MAC address.");
        security(c, i => {
            if (!i.portSecurity.macs.includes(mac)) i.portSecurity.macs.push(mac);
        });
    },
    SWITCHES,
);
def(
    ["if", "if-range"],
    "spanning-tree portfast",
    c => {
        l2(c, i => void (i.portfast = true));
        c.out.push(
            "%Warning: portfast should only be enabled on ports connected to a single",
            " host. Connecting hubs, concentrators, switches, bridges, etc... to this",
            " interface  when portfast is enabled, can cause temporary bridging loops.",
            " Use with CAUTION",
        );
    },
    SWITCHES,
);
def(["if", "if-range"], "no spanning-tree portfast", c => l2(c, i => void (i.portfast = false)), SWITCHES);
def(["if", "if-range"], "spanning-tree bpduguard enable", c => l2(c, i => void (i.bpduguard = true)), SWITCHES);
def(["if", "if-range"], "spanning-tree bpduguard disable", c => l2(c, i => void (i.bpduguard = false)), SWITCHES);
def(["if", "if-range"], "no spanning-tree bpduguard", c => l2(c, i => void (i.bpduguard = false)), SWITCHES);
def(
    ["if", "if-range"],
    "spanning-tree cost <num:cost:1-200000000>",
    c => l2(c, i => void (i.stpCost = Number(c.v.cost))),
    SWITCHES,
);
def(["if", "if-range"], "no spanning-tree cost", c => l2(c, i => void (i.stpCost = undefined)), SWITCHES);

def(["subif"], "encapsulation dot1Q <num:vlan:1-4094>", c =>
    eachIface(c, i => void (i.dot1q = { vlan: Number(c.v.vlan), native: false })),
);
def(["subif"], "encapsulation dot1Q <num:vlan:1-4094> native", c =>
    eachIface(c, i => void (i.dot1q = { vlan: Number(c.v.vlan), native: true })),
);
def(["subif"], "no encapsulation dot1Q", c => eachIface(c, i => void (i.dot1q = undefined)));
def(["subif"], "no encapsulation dot1Q <num:vlan:1-4094>", c => eachIface(c, i => void (i.dot1q = undefined)));

for (const side of ["inside", "outside"] as const) {
    def(IFACE_MODES, `ip nat ${side}`, c => eachIface(c, i => void (i.nat = side)), ["router"]);
    def(IFACE_MODES, `no ip nat ${side}`, c => eachIface(c, i => void (i.nat = undefined)), ["router"]);
}
for (const direction of ["in", "out"] as const) {
    def(
        IFACE_MODES,
        `ip access-group <word:acl> ${direction}`,
        c => eachIface(c, i => void (i.accessGroup[direction] = String(c.v.acl))),
        ROUTING,
    );
    def(
        IFACE_MODES,
        `no ip access-group <word:acl> ${direction}`,
        c => eachIface(c, i => void (i.accessGroup[direction] = undefined)),
        ROUTING,
    );
    def(
        IFACE_MODES,
        `no ip access-group ${direction}`,
        c => eachIface(c, i => void (i.accessGroup[direction] = undefined)),
        ROUTING,
    );
}
def(
    IFACE_MODES,
    "ip helper-address <ip:ip>",
    c =>
        eachIface(c, i => {
            if (!i.helpers.includes(Number(c.v.ip))) i.helpers.push(Number(c.v.ip));
        }),
    ROUTING,
);
def(
    IFACE_MODES,
    "no ip helper-address <ip:ip>",
    c => eachIface(c, i => void (i.helpers = i.helpers.filter(h => h !== Number(c.v.ip)))),
    ROUTING,
);
def(IFACE_MODES, "no ip helper-address", c => eachIface(c, i => void (i.helpers = [])), ROUTING);
def(
    IFACE_MODES,
    "ip ospf cost <num:cost:1-65535>",
    c => eachIface(c, i => void (i.ospfCost = Number(c.v.cost))),
    ROUTING,
);
def(IFACE_MODES, "no ip ospf cost", c => eachIface(c, i => void (i.ospfCost = undefined)), ROUTING);
def(
    IFACE_MODES,
    "ip ospf <num:pid:1-65535> area <num:area:0-4294967295>",
    c => {
        eachIface(c, i => void (i.ospfArea = { pid: Number(c.v.pid), area: Number(c.v.area) }));
        c.cfg.ospf ??= {
            pid: Number(c.v.pid),
            networks: [],
            passive: [],
            passiveDefault: false,
            activeExceptions: [],
            defaultOriginate: false,
            referenceBandwidth: 100,
        };
    },
    ROUTING,
);

def(
    IFACE_MODES,
    "no ip ospf <num:pid:1-65535> area <num:area:0-4294967295>",
    c => eachIface(c, i => void (i.ospfArea = undefined)),
    ROUTING,
);

/* Lines */

const lineConfig = (c: Ctx): LineConfig => (c.s.line === "con" ? c.cfg.console : c.cfg.vty);
def(["line"], "password <rest:pw>", c => {
    lineConfig(c).password = String(c.v.pw).replace(/^0\s+/, "");
    touch(c);
});
def(["line"], "no password", c => {
    lineConfig(c).password = undefined;
    touch(c);
});
def(["line"], "login", c => {
    const line = lineConfig(c);
    if (!line.password) c.out.push("% Login disabled on line, until 'password' is set");
    line.login = "line";
    touch(c);
});
def(["line"], "login local", c => {
    lineConfig(c).login = "local";
    touch(c);
});
def(["line"], "no login", c => {
    lineConfig(c).login = "none";
    touch(c);
});
def(["line"], "no login local", c => {
    lineConfig(c).login = "line";
    touch(c);
});
def(["line"], "no transport input", c => {
    if (c.s.line === "con") return invalid(c, c.tokens[1]?.start);
    c.cfg.vty.transport = "all";
    touch(c);
});
for (const transport of ["ssh", "telnet", "all", "none"] as const) {
    def(["line"], `transport input ${transport}`, c => {
        if (c.s.line === "con") return invalid(c, c.tokens[0]?.start);
        c.cfg.vty.transport = transport;
        touch(c);
    });
}
def(["line"], "transport input telnet ssh", c => {
    c.cfg.vty.transport = "all";
    touch(c);
});
def(["line"], "transport input ssh telnet", c => {
    c.cfg.vty.transport = "all";
    touch(c);
});
def(["line"], "exec-timeout <num:min:0-35791> <num:sec:0-2147483>", () => {});
def(["line"], "exec-timeout <num:min:0-35791>", () => {});
def(["line"], "logging synchronous", () => {});

registerServices({
    def,
    show,
    eachIface,
    invalid,
    parseVlanList,
    defaultInterface,
    copySwitchport,
    IFACE_MODES,
    ROUTING,
    SWITCHES,
});

export interface CliApi {
    def: typeof def;
    show: typeof show;
    eachIface: typeof eachIface;
    invalid: typeof invalid;
    parseVlanList: typeof parseVlanList;
    defaultInterface: typeof defaultInterface;
    copySwitchport: typeof copySwitchport;
    IFACE_MODES: readonly Mode[];
    ROUTING: readonly DeviceKind[];
    SWITCHES: readonly DeviceKind[];
}

/* ── Handlers ─────────────────────────────────────────────────────────────────────────────── */

function freshConfig(network: Network, id: string): DeviceConfig {
    const copy = new (network.constructor as new (t: typeof network.topology) => Network)(network.topology);
    return copy.config(id);
}

function endSession(c: Ctx) {
    if (c.s.vty) {
        c.s.mode = "user";
        c.out.push("__CLOSE__");
        return;
    }
    c.s.mode = "user";
    c.out.push("", `${c.cfg.hostname} con0 is now available`, "", "", "", "", "", "Press RETURN to get started.");
    c.s.pending = { kind: "return" };
}

function save(c: Ctx) {
    c.net.startup.set(c.id, structuredClone(c.cfg));
    c.out.push("Destination filename [startup-config]? ", "Building configuration...", "[OK]");
    touch(c);
}

function enterInterface(c: Ctx, name: string) {
    const { cfg, kind } = c;
    if (!cfg.interfaces[name]) {
        const parent = parentInterface(name);
        if (isSubinterface(name)) {
            if (!cfg.interfaces[parent] || kind !== "router") return invalid(c, c.at.if);
            cfg.interfaces[name] = { ...defaultInterface(name, kind), shutdown: false };
        } else if (name.startsWith("Tunnel") && kind === "router") {
            cfg.interfaces[name] = { ...defaultInterface(name, kind), shutdown: false };
        } else if (name.startsWith("Port-channel") && isSwitchKind(kind)) {
            const group = Number(name.slice("Port-channel".length));
            if (!(group >= 1 && group <= 48)) return invalid(c, c.at.if);
            cfg.interfaces[name] = defaultInterface(name, kind);
        } else if (name.startsWith("Loopback")) {
            cfg.interfaces[name] = defaultInterface(name, kind);
            c.out.push(
                `%LINK-3-UPDOWN: Interface ${name}, changed state to up`,
                `%LINEPROTO-5-UPDOWN: Line protocol on Interface ${name}, changed state to up`,
            );
        } else if (name.startsWith("Vlan") && isSwitchKind(kind)) {
            const vlan = Number(name.slice(4));
            if (!(vlan >= 1 && vlan <= 4094)) return invalid(c, c.at.if);
            cfg.interfaces[name] = { ...defaultInterface(name, kind), shutdown: false };
            c.out.push(`%LINK-3-UPDOWN: Interface ${name}, changed state to up`);
        } else return invalid(c, c.at.if);
        touch(c);
    }
    c.s.mode = isSubinterface(name) ? "subif" : "if";
    c.s.ifaces = [name];
}

function setAddress(c: Ctx) {
    const ip = Number(c.v.ip) as Ip;
    const mask = Number(c.v.mask) as Ip;
    const prefix = maskToPrefix(mask);
    if (prefix === null || prefix === 0) {
        c.out.push(`Bad mask 0x${mask.toString(16).toUpperCase()} for address ${formatIp(ip)}`);
        return;
    }
    if (c.s.ifaces.length !== 1) {
        c.out.push("% Cannot set one address on a range of interfaces.");
        return;
    }
    const name = c.s.ifaces[0]!;
    const iface = c.cfg.interfaces[name]!;
    if (iface.switchport) {
        if (c.kind === "l3switch") c.out.push("% IP addresses may not be configured on L2 links.");
        else invalid(c, c.tokens[1]?.start);
        return;
    }
    if (isSubinterface(name) && !iface.dot1q) {
        c.out.push(
            "% Configuring IP routing on a LAN subinterface is only allowed if that",
            "subinterface is already configured as part of an IEEE 802.10, IEEE 802.1Q,",
            "or ISL vLAN.",
        );
        return;
    }
    if (prefix < 31 && (ip === networkOf(ip, mask) || ip === broadcastOf(ip, mask))) {
        c.out.push(`Bad mask /${prefix} for address ${formatIp(ip)}`);
        return;
    }
    for (const other of Object.values(c.cfg.interfaces)) {
        if (other.name === name || !other.ip) continue;
        const shorter = Math.min(prefix, maskToPrefix(other.ip.mask)!);
        const m = prefixToMask(shorter);
        if (networkOf(other.ip.address, m) === networkOf(ip, m)) {
            c.out.push(`% ${formatIp(networkOf(ip, mask))} overlaps with ${other.name}`);
            return;
        }
    }
    iface.ip = { address: ip, mask };
    touch(c);
}

function staticRoute(c: Ctx, remove: boolean) {
    const network = Number(c.v.net);
    const mask = Number(c.v.mask);
    if (maskToPrefix(mask) === null) return void c.out.push("%Inconsistent address and mask");
    if ((network & ~mask) >>> 0 !== 0) return void c.out.push("%Inconsistent address and mask");
    const via = String(c.v.via);
    const words = via.split(/\s+/);
    /** Rejects the line with the marker under word `n` of the "via" part. */
    const bad = (n: number) => {
        let offset = 0;
        for (let k = 0; k < n && k < words.length; k += 1)
            offset = via.indexOf(words[k + 1] ?? "", offset + words[k]!.length);
        invalid(c, (c.at.via ?? 0) + Math.max(0, offset));
    };
    let nextHop: Ip | undefined;
    let exitInterface: string | undefined;
    let distance = 1;
    let index = 0;
    const first = words[index]!;
    const asIp = parseIp(first);
    if (asIp !== null) {
        nextHop = asIp;
        index += 1;
    } else {
        let name = canonicalInterface(first);
        if (!name && words[1] && /^[a-z]+$/i.test(first)) {
            name = canonicalInterface(`${first}${words[1]}`);
            if (name) index += 1;
        }
        if (!name || !c.cfg.interfaces[name]) return bad(0);
        exitInterface = name;
        index += 1;
        const hop = words[index] ? parseIp(words[index]!) : null;
        if (hop !== null) {
            nextHop = hop;
            index += 1;
        }
    }
    if (words[index]) {
        if (!/^\d+$/.test(words[index]!) || Number(words[index]) < 1 || Number(words[index]) > 255) return bad(index);
        distance = Number(words[index]);
        index += 1;
    }
    if (words[index]) return bad(index);
    const same = (r: (typeof c.cfg.staticRoutes)[number]) =>
        r.network === network && r.mask === mask && r.nextHop === nextHop && r.exitInterface === exitInterface;
    c.cfg.staticRoutes = c.cfg.staticRoutes.filter(r => !same(r));
    if (!remove) c.cfg.staticRoutes.push({ network, mask, nextHop, exitInterface, distance });
    touch(c);
}

function aclTypeOf(n: number): "standard" | "extended" | null {
    if ((n >= 1 && n <= 99) || (n >= 1300 && n <= 1999)) return "standard";
    if ((n >= 100 && n <= 199) || (n >= 2000 && n <= 2699)) return "extended";
    return null;
}

function ensureAcl(c: Ctx, name: string, named: boolean): Acl | null {
    const type = aclTypeOf(Number(name));
    if (!type) {
        c.out.push("% Invalid access list number.");
        return null;
    }
    c.cfg.acls[name] ??= { name, type, named, entries: [], remarks: [] };
    return c.cfg.acls[name]!;
}

function namedEntry(c: Ctx, text: string, seq: number | undefined) {
    const acl = c.cfg.acls[c.s.acl!]!;
    const parsed = parseAclEntry(text, acl.type);
    if (typeof parsed === "string") return aclError(c, text, parsed);
    if (seq !== undefined && acl.entries.some(e => e.seq === seq))
        return void c.out.push("% Duplicate sequence number");
    parsed.seq = seq ?? (acl.entries.at(-1)?.seq ?? 0) + 10;
    acl.entries.push(parsed);
    acl.entries.sort((a, b) => a.seq - b.seq);
    touch(c);
}

/** Where the last rejected ACL line went wrong (its word number), for the `^` marker. */
let aclErrorWord = 0;

function aclError(c: Ctx, text: string, message: string) {
    if (message !== INVALID) return void c.out.push(message);
    // The entry is the tail of the typed line: find the wrong word there.
    const words = [...text.trim().matchAll(/\S+/g)];
    const tail = c.tokens.slice(-words.length);
    const token = tail[Math.min(aclErrorWord, tail.length - 1)] ?? c.tokens[c.tokens.length - 1];
    if (aclErrorWord >= words.length && token) return invalid(c, token.start + token.text.length + 1);
    invalid(c, token?.start);
}

const PORTS: Record<string, number> = {
    www: 80,
    http: 80,
    https: 443,
    telnet: 23,
    ftp: 21,
    "ftp-data": 20,
    smtp: 25,
    domain: 53,
    pop3: 110,
    ssh: 22,
    bgp: 179,
    bootps: 67,
    bootpc: 68,
    tftp: 69,
    snmp: 161,
    ntp: 123,
};

/** Parses "permit tcp 10.0.0.0 0.0.0.255 host 1.1.1.1 eq www". Returns an IOS-style error on failure. */
export function parseAclEntry(text: string, type: "standard" | "extended"): AclEntry | string {
    const words = text
        .trim()
        .split(/\s+/)
        .map(w => w.toLowerCase());
    let i = 0;
    aclErrorWord = 0;
    /** Fails at word `n` (by default the word the parser stands on). */
    const fail = (n = i): string => {
        aclErrorWord = n;
        return INVALID;
    };
    const action = words[i++];
    if (action !== "permit" && action !== "deny") return fail(0);

    const address = (standard: boolean): AclAddress | null => {
        const word = words[i];
        if (word === "any") {
            i += 1;
            return { kind: "any" };
        }
        if (word === "host") {
            const ip = parseIp(words[i + 1] ?? "");
            if (ip === null) return null;
            i += 2;
            return { kind: "host", ip };
        }
        const ip = parseIp(word ?? "");
        if (ip === null) return null;
        i += 1;
        const wild = words[i] !== undefined ? parseIp(words[i]!) : null;
        if (wild === null) {
            if (!standard) return null;
            return { kind: "host", ip };
        }
        i += 1;
        if (wild === 0) return { kind: "host", ip };
        if (wild === 0xffffffff) return { kind: "any" };
        return { kind: "net", ip: (ip & ~wild) >>> 0, wildcard: wild };
    };
    const portValue = (word: string | undefined): number | null => {
        if (word === undefined) return null;
        if (/^\d+$/.test(word) && Number(word) <= 65535) return Number(word);
        return PORTS[word] ?? null;
    };
    const port = (): AclPort | null | undefined => {
        const op = words[i];
        if (op !== "eq" && op !== "gt" && op !== "lt" && op !== "neq" && op !== "range") return undefined;
        i += 1;
        const first = portValue(words[i]);
        if (first === null) return null;
        i += 1;
        if (op === "range") {
            const second = portValue(words[i]);
            if (second === null) return null;
            i += 1;
            return { op, port: first, to: second };
        }
        return { op, port: first };
    };

    if (type === "standard") {
        const source = address(true);
        if (!source) return fail();
        if (words[i] === "log") i += 1;
        if (i < words.length) return fail();
        return { seq: 0, action, protocol: "ip", source, destination: { kind: "any" }, matches: 0 };
    }
    const protocol = words[i++];
    if (protocol !== "ip" && protocol !== "icmp" && protocol !== "tcp" && protocol !== "udp") return fail(1);
    const source = address(false);
    if (!source) return fail();
    let sourcePort: AclPort | undefined;
    if (protocol === "tcp" || protocol === "udp") {
        const p = port();
        if (p === null) return fail();
        sourcePort = p;
    }
    const destination = address(false);
    if (!destination) return fail();
    let destinationPort: AclPort | undefined;
    if (protocol === "tcp" || protocol === "udp") {
        const p = port();
        if (p === null) return fail();
        destinationPort = p;
    }
    let established = false;
    if (protocol === "tcp" && words[i] === "established") {
        established = true;
        i += 1;
    }
    let icmp: AclEntry["icmp"];
    if (protocol === "icmp" && (words[i] === "echo" || words[i] === "echo-reply"))
        icmp = words[i++] as AclEntry["icmp"];
    if (words[i] === "log") i += 1;
    if (i < words.length) return fail();
    return {
        seq: 0,
        action,
        protocol,
        source,
        sourcePort,
        destination,
        destinationPort,
        established: established || undefined,
        icmp,
        matches: 0,
    };
}

function range(from: number, to: number): number[] {
    return Array.from({ length: to - from + 1 }, (_, k) => from + k);
}

export function parseVlanList(text: string): number[] | null {
    const out: number[] = [];
    for (const part of text.replace(/\s+/g, "").split(",")) {
        if (!part) return null;
        const m = part.match(/^(\d+)(?:-(\d+))?$/);
        if (!m) return null;
        const a = Number(m[1]);
        const b = m[2] !== undefined ? Number(m[2]) : a;
        if (b < a || a < 1 || b > 4094) return null;
        out.push(...range(a, b));
    }
    return [...new Set(out)].sort((x, y) => x - y);
}

/** "fa0/1 - 4, g0/1-2" → full interface names. */
export function parseRange(text: string): string[] | null {
    const out: string[] = [];
    for (const part of text.split(",")) {
        const m = part.trim().match(/^([a-z]+)\s*(\d+\/)?(\d+\/)?(\d+)\s*(?:-\s*(\d+))?$/i);
        if (!m) return null;
        const prefix = `${m[1]}${m[2] ?? ""}${m[3] ?? ""}`;
        const from = Number(m[4]);
        const to = m[5] !== undefined ? Number(m[5]) : from;
        if (to < from) return null;
        for (let n = from; n <= to; n += 1) {
            const name = canonicalInterface(`${prefix}${n}`);
            if (!name) return null;
            out.push(name);
        }
    }
    return out;
}

function normaliseMac(text: string): string | null {
    const hex = text.toLowerCase().replace(/[^0-9a-f]/g, "");
    if (hex.length !== 12) return null;
    return `${hex.slice(0, 4)}.${hex.slice(4, 8)}.${hex.slice(8)}`;
}

/* ── ping / traceroute from a router ──────────────────────────────────────────────────────── */

function resolveTarget(c: Ctx, target: string): Ip | null {
    const ip = parseIp(target);
    if (ip !== null) return ip;
    const device = c.net.findByName(target);
    if (device) {
        const entry = analyze(c.net).l3.find(e => e.device === device && e.up);
        if (entry) return entry.ip;
    }
    return null;
}

function ping(c: Ctx, target: string) {
    const dst = resolveTarget(c, target);
    if (dst === null) {
        if (c.cfg.noDomainLookup) c.out.push(`% Unrecognized host or address, or protocol not running.`);
        else
            c.out.push(
                `Translating "${target}"...domain server (255.255.255.255)`,
                "% Unrecognized host or address, or protocol not running.",
            );
        return;
    }
    c.out.push(
        "Type escape sequence to abort.",
        `Sending 5, 100-byte ICMP Echos to ${formatIp(dst)}, timeout is 2 seconds:`,
    );
    const trip = roundTrip(c.net, c.id, dst, "icmp", undefined, { dry: false });
    const needsArp = trip.there.learned.some(entry => entry.device === c.id && !c.net.arp.get(c.id)?.has(entry.ip));
    commit(c.net, trip);
    c.net.touch();
    let marks: string;
    let received = 0;
    if (trip.ok) {
        marks = needsArp ? ".!!!!" : "!!!!!";
        received = needsArp ? 4 : 5;
    } else if (trip.there.reason === "no-route" && trip.there.at !== c.id) marks = "U.U.U";
    else marks = ".....";
    c.out.push(marks);
    const rate = Math.round((received / 5) * 100);
    c.out.push(
        `Success rate is ${rate} percent (${received}/5)${received ? ", round-trip min/avg/max = 1/1/2 ms" : ""}`,
    );
}

function traceroute(c: Ctx, target: string) {
    const dst = resolveTarget(c, target);
    if (dst === null) {
        c.out.push("% Unrecognized host or address, or protocol not running.");
        return;
    }
    c.out.push(
        "Type escape sequence to abort.",
        `Tracing the route to ${formatIp(dst)}`,
        "VRF info: (vrf in name/id, vrf out name/id)",
    );
    for (const hop of traceHops(roundTrip(c.net, c.id, dst, "icmp", undefined, { dry: false }))) {
        if (hop.ip === undefined) c.out.push(`  ${hop.n}  *  *  *`);
        else if (hop.unreachable) c.out.push(`  ${hop.n} ${formatIp(hop.ip)} !H  *  !H`);
        else c.out.push(`  ${hop.n} ${formatIp(hop.ip)} 0 msec 0 msec 1 msec`);
    }
}

function ping6(c: Ctx, target: string) {
    const dst = normalize6(target);
    if (dst === null) return void c.out.push("% Unrecognized host or address, or protocol not running.");
    const trip = roundTrip6(c.net, c.id, dst);
    c.out.push(
        "Type escape sequence to abort.",
        `Sending 5, 100-byte ICMP Echos to ${show6(dst)}, timeout is 2 seconds:`,
    );
    c.out.push(trip.ok ? "!!!!!" : ".....");
    c.out.push(
        trip.ok
            ? "Success rate is 100 percent (5/5), round-trip min/avg/max = 1/1/2 ms"
            : "Success rate is 0 percent (0/5)",
    );
}

function traceroute6(c: Ctx, target: string) {
    const dst = normalize6(target);
    if (dst === null) return void c.out.push("% Unrecognized host or address, or protocol not running.");
    c.out.push("Type escape sequence to abort.", `Tracing the route to ${show6(dst)}`);
    const trip = roundTrip6(c.net, c.id, dst);
    const hops = trip.there.hops.slice(1);
    hops.forEach((hop, index) => {
        c.out.push(hop.ip ? `  ${index + 1} ${show6(hop.ip)} 0 msec 0 msec 1 msec` : `  ${index + 1}  *  *  *`);
    });
    if (!trip.ok) c.out.push(`  ${hops.length + 1}  *  *  *`);
}

/** One line of a trace: a station that answers, silence (no `ip`), or a router that reports "unreachable". */
export interface TraceHop {
    n: number;
    ip?: Ip;
    unreachable?: boolean;
}

/** What a trace sees hop by hop. Shared by the router's traceroute and the PC's tracert. */
export function traceHops(trip: RoundTrip): TraceHop[] {
    const there = trip.there;
    const stations = there.hops.slice(1);
    // The way there works but the answer gets lost: no device the reply passed before it died can reach the sender.
    // An answer that arrives from another address (NAT) counts for nothing, but the routers in between did answer.
    const silent = new Set<string>();
    if (there.ok && !trip.ok)
        for (const hop of trip.back?.ok ? trip.back.hops.slice(0, 1) : (trip.back?.hops ?? [])) silent.add(hop.device);
    const hops: TraceHop[] = [];
    stations.forEach((station, index) => {
        const n = index + 1;
        const dropped = !there.ok && index === stations.length - 1;
        if (dropped && there.reason === "no-route" && there.unreachableFrom !== undefined)
            hops.push({ n, ip: there.unreachableFrom, unreachable: true });
        else if ((dropped && (there.reason === "acl" || there.reason === "ttl")) || silent.has(station.device))
            hops.push({ n });
        else hops.push({ n, ip: station.ip });
    });
    if (!trip.ok && !hops.some(hop => hop.unreachable)) {
        let stars = 0;
        while (stars < hops.length && hops[hops.length - 1 - stars]!.ip === undefined) stars += 1;
        for (; stars < 3; stars += 1) hops.push({ n: hops.length + 1 });
    }
    return hops;
}

/* ── Trees per mode and device kind ───────────────────────────────────────────────────────── */

const trees = new Map<string, TNode>();

function treeFor(mode: Mode, kind: DeviceKind): TNode {
    const k = `${mode}|${kind}`;
    let root = trees.get(k);
    if (root) return root;
    root = { children: [] };
    for (const d of DEFS) {
        if (!d.modes.includes(mode)) continue;
        if (d.kinds && !d.kinds.includes(kind)) continue;
        insert(root, d);
    }
    trees.set(k, root);
    return root;
}

/* ── Running a line ───────────────────────────────────────────────────────────────────────── */

function statusSnapshot(network: Network, device: string): Map<string, string> {
    const analysis = analyze(network);
    const map = new Map<string, string>();
    const config = network.config(device);
    for (const name of Object.keys(config.interfaces)) {
        const { status, protocol } = interfaceStatus(network, analysis, device, name);
        map.set(name, `${status}|${protocol}`);
    }
    for (const neighbor of analysis.neighbors.get(device) ?? [])
        map.set(`ospf|${neighbor.iface}|${neighbor.routerId}`, "FULL");
    for (const gateway of analysis.gateways) {
        const member = gateway.members.find(item => item.device === device);
        if (member) map.set(`fhrp|${gateway.protocol}|${member.iface}|${gateway.group}`, member.state);
    }
    for (const [key, tunnel] of analysis.tunnels)
        if (key.startsWith(`${device}|`)) map.set(`tunnel|${key}`, String(tunnel.recursive));
    return map;
}

function statusMessages(network: Network, device: string, before: Map<string, string>): string[] {
    const after = statusSnapshot(network, device);
    const lines: string[] = [];
    const analysis = analyze(network);
    for (const [name, value] of after) {
        if (name.includes("|")) continue;
        const old = before.get(name);
        if (old === undefined || old === value) continue;
        const [status, protocol] = value.split("|") as [string, string];
        const [oldStatus, oldProtocol] = old.split("|") as [string, string];
        if (status !== oldStatus)
            lines.push(
                status === "administratively down"
                    ? `%LINK-5-CHANGED: Interface ${name}, changed state to administratively down`
                    : `%LINK-3-UPDOWN: Interface ${name}, changed state to ${status}`,
            );
        if (protocol.startsWith("up") !== oldProtocol.startsWith("up"))
            lines.push(
                `%LINEPROTO-5-UPDOWN: Line protocol on Interface ${name}, changed state to ${protocol.startsWith("up") ? "up" : "down"}`,
            );
    }
    for (const [k, state] of after) {
        const old = before.get(k);
        if (old === state) continue;
        const [what, protocol, iface, group] = k.split("|");
        if (what === "tunnel" && state === "true")
            lines.push(`%TUN-5-RECURDOWN: ${iface} temporarily disabled due to recursive routing`);
        if (what !== "fhrp") continue;
        // A group that was just configured starts from Init.
        const from = old ?? "Init";
        if (from === state) continue;
        lines.push(
            protocol === "standby"
                ? `%HSRP-5-STATECHANGE: ${iface} Grp ${group} state ${from} -> ${state}`
                : `%VRRP-6-STATECHANGE: ${iface} Grp ${group} state ${from} -> ${state}`,
        );
    }
    const pid = network.config(device).ospf?.pid ?? 1;
    for (const neighbor of analysis.neighbors.get(device) ?? []) {
        const k = `ospf|${neighbor.iface}|${neighbor.routerId}`;
        if (!before.has(k))
            lines.push(
                `%OSPF-5-ADJCHG: Process ${pid}, Nbr ${formatIp(neighbor.routerId)} on ${neighbor.iface} from LOADING to FULL, Loading Done`,
            );
    }
    for (const k of before.keys()) {
        if (!k.startsWith("ospf|") || after.has(k)) continue;
        const [, iface, rid] = k.split("|");
        lines.push(
            `%OSPF-5-ADJCHG: Process ${pid}, Nbr ${formatIp(Number(rid))} on ${iface} from FULL to DOWN, Neighbor Down: Interface down or detached`,
        );
    }
    return lines;
}

/** Sticky port security learns the MAC of whatever is plugged in, as soon as the port is up. */
function learnSticky(network: Network) {
    for (const [id, config] of network.devices) {
        if (!isSwitchKind(network.spec(id).kind)) continue;
        for (const iface of Object.values(config.interfaces)) {
            const security = iface.portSecurity;
            if (!iface.switchport || !security.enabled || !security.sticky || iface.shutdown) continue;
            if (security.macs.length >= security.maximum) continue;
            const peer = network.peer(id, iface.name);
            if (!peer || !isHostKind(network.spec(peer[0]).kind)) continue;
            const mac = network.mac(peer[0], peer[1]);
            if (!security.macs.includes(mac)) {
                security.macs.push(mac);
                network.touch();
            }
        }
    }
}

/** Whoever won a gateway election keeps the address until a preempting router takes it over. */
function recordGateways(network: Network) {
    for (const gateway of analyze(network).gateways) {
        const leader = gateway.members[0];
        if (leader && (leader.state === "Active" || leader.state === "Master"))
            network.gatewayHolders.set(holderKey(gateway), leader.device);
    }
}

/** A port channel mirrors the layer-2 settings its members agree on. */
function syncChannels(network: Network) {
    for (const [id, config] of network.devices) {
        if (!isSwitchKind(network.spec(id).kind)) continue;
        for (const logical of Object.values(config.interfaces)) {
            const group = logical.name.match(/^Port-channel(\d+)$/)?.[1];
            if (!group) continue;
            const members = Object.values(config.interfaces).filter(i => i.channel?.group === Number(group));
            const first = members[0];
            if (!first || members.some(member => switchportShape(member) !== switchportShape(first))) continue;
            if (switchportShape(first) === switchportShape(logical)) continue;
            copySwitchport(first, logical);
            network.touch();
        }
    }
}

function copySwitchport(from: InterfaceConfig, to: InterfaceConfig) {
    to.switchport = from.switchport;
    to.mode = from.mode;
    to.accessVlan = from.accessVlan;
    to.nativeVlan = from.nativeVlan;
    to.allowed = from.allowed ? [...from.allowed] : null;
    to.nonegotiate = from.nonegotiate;
    to.trunkEncapsulation = from.trunkEncapsulation;
}

/** What follows from a change by itself: learned addresses, port channel settings, elected gateways. */
export function settle(network: Network) {
    learnSticky(network);
    syncChannels(network);
    recordGateways(network);
}

function applyPipe(lines: string[], pipe: string): string[] | string {
    const m = pipe.trim().match(/^(\S+)\s+(.+)$/);
    if (!m) return "% Incomplete command.";
    const op = m[1]!.toLowerCase();
    const pattern = m[2]!;
    let re: RegExp;
    try {
        re = new RegExp(pattern, "i");
    } catch {
        re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    }
    if ("include".startsWith(op) && op.length >= 1) return lines.filter(line => re.test(line));
    if ("exclude".startsWith(op) && op.length >= 1) return lines.filter(line => !re.test(line));
    if ("begin".startsWith(op) && op.length >= 1) {
        const index = lines.findIndex(line => re.test(line));
        return index < 0 ? [] : lines.slice(index);
    }
    if ("section".startsWith(op) && op.length >= 1) {
        const out: string[] = [];
        let inside = false;
        for (const line of lines) {
            if (!line.startsWith(" ")) inside = re.test(line);
            if (inside && line !== "!") out.push(line);
        }
        return out;
    }
    return "% Invalid input detected at '^' marker.";
}

/** Runs one line on a router or switch session and returns what the console prints. */
export function execute(network: Network, session: Session, input: string, columnBase?: number): string[] {
    const id = session.device;
    const config = network.config(id);
    const kind = network.spec(id).kind;
    const pending = session.pending;
    if (pending) return answerPending(network, session, input);

    const trimmed = input.trim();
    if (trimmed === "") return [];
    if (trimmed.startsWith("!")) return [];
    network.record(id, trimmed);

    let line = trimmed;
    let pipe: string | null = null;
    const bar = trimmed.indexOf("|");
    if (bar >= 0 && /^\s*(sh|show|do)/i.test(trimmed)) {
        line = trimmed.slice(0, bar).trimEnd();
        pipe = trimmed.slice(bar + 1);
    }

    const tokens = tokenize(line);
    // The `^` marker counts from the left edge of the screen: prompt, then any blanks typed first.
    const promptLength = (columnBase ?? promptOf(network, session).length) + (input.length - input.trimStart().length);
    const before = CONFIG_MODES.includes(session.mode) || session.mode === "priv" ? statusSnapshot(network, id) : null;

    const attempt = (mode: Mode): MatchResult => match(treeFor(mode, kind), tokens, line);
    let result = attempt(session.mode);
    // In a sub-mode, a command of global configuration still works (and leaves the sub-mode), like on IOS.
    if (result.kind !== "ok" && session.mode !== "config" && CONFIG_MODES.includes(session.mode)) {
        const global = attempt("config");
        if (global.kind === "ok") {
            session.mode = "config";
            session.ifaces = [];
            result = global;
        }
    }

    const out: string[] = [];
    if (result.kind === "invalid") {
        if (EXEC.includes(session.mode) && result.at === 0) {
            if (config.noDomainLookup)
                return [
                    'Translating "' + tokens[0]!.text + '"',
                    "% Unknown command or computer name, or unable to find computer address",
                ];
            return [
                `Translating "${tokens[0]!.text}"...domain server (255.255.255.255)`,
                "% Unknown command or computer name, or unable to find computer address",
            ];
        }
        const column = promptLength + (tokens[result.at] ? tokens[result.at]!.start + result.offset : line.length);
        return [`${" ".repeat(column)}^`, INVALID];
    }
    if (result.kind === "ambiguous") return [`% Ambiguous command:  "${line}"`];
    if (result.kind === "incomplete") return ["% Incomplete command."];

    const ctx: Ctx = {
        net: network,
        s: session,
        id,
        cfg: config,
        kind,
        v: result.values,
        out,
        tokens,
        at: result.at,
        column: promptLength,
    };
    network.done(id, result.words.join(" "));
    result.def.run(ctx);
    settle(network);
    let lines = out;
    if (pipe !== null) {
        const filtered = applyPipe(out, pipe);
        lines = typeof filtered === "string" ? [filtered] : filtered;
    }
    if (before) lines.push(...statusMessages(network, id, before));
    return lines;
}

function answerPending(network: Network, session: Session, input: string): string[] {
    const config = network.config(session.device);
    const pending = session.pending!;
    if (pending.kind === "return") {
        session.pending = undefined;
        const lines: string[] = [];
        if (config.banner) lines.push(config.banner, "");
        if (config.console.login === "line" && config.console.password) {
            lines.push("User Access Verification", "");
            session.pending = { kind: "console", tries: 0 };
        } else if (config.console.login === "local" && config.users.length) {
            lines.push("User Access Verification", "");
            session.pending = { kind: "console", tries: 0 };
        }
        return lines;
    }
    if (pending.kind === "enable") {
        const ok = config.enableSecret !== undefined ? input === config.enableSecret : input === config.enablePassword;
        if (ok) {
            session.pending = undefined;
            session.mode = "priv";
            return [];
        }
        if (pending.tries >= 2) {
            session.pending = undefined;
            return ["% Bad secrets", ""];
        }
        pending.tries += 1;
        return [];
    }
    if (pending.kind === "console") {
        const ok =
            config.console.login === "local"
                ? config.users.some(u => u.secret === input)
                : input === config.console.password;
        if (ok) {
            session.pending = undefined;
            session.mode = "user";
            return [];
        }
        if (pending.tries >= 2) {
            pending.tries = 0;
            return ["% Bad passwords", "", "User Access Verification", ""];
        }
        pending.tries += 1;
        return [];
    }
    return [];
}

/* ── Help and completion ──────────────────────────────────────────────────────────────────── */

const PARAM_HELP: Record<ParamType, string> = {
    ip: "A.B.C.D",
    mask: "A.B.C.D",
    wild: "A.B.C.D",
    num: "<number>",
    word: "WORD",
    iface: "<interface>",
    rest: "LINE",
    list: "WORD",
};

function childLabel(child: TNode): string {
    if (child.kw) return child.kw;
    const p = child.param!;
    if (p.type === "num" && p.min !== undefined) return `<${p.min}-${p.max}>`;
    return PARAM_HELP[p.type];
}

/** The words that may come next after the text typed so far, or null when the text is no command here. */
function nextWords(network: Network, session: Session, input: string): { labels: string[]; complete: boolean } | null {
    const active = session.remote ?? session;
    const kind = network.spec(active.device).kind;
    let mode = active.mode;
    let text = input;
    // `do` runs an EXEC command from configuration mode: help and Tab follow it there.
    const viaDo = mode !== "user" && mode !== "priv" ? text.match(/^\s*do\s+/i) : null;
    if (viaDo) {
        mode = "priv";
        text = text.slice(viaDo[0].length);
    }
    const endsWithSpace = /\s$/.test(text) || text === "";
    const tokens = tokenize(text);
    const partial = endsWithSpace ? "" : (tokens.pop()?.text ?? "");
    let node = treeFor(mode, kind);
    let index = 0;
    while (index < tokens.length) {
        const word = tokens[index]!.text.toLowerCase();
        const keywords = node.children.filter(c => c.kw && c.kw.toLowerCase().startsWith(word));
        const exact = keywords.find(c => c.kw!.toLowerCase() === word);
        if (exact || keywords.length === 1) {
            node = exact ?? keywords[0]!;
            index += 1;
            continue;
        }
        const param = node.children.find(c => c.param && paramConsume(c.param, tokens, index, text));
        if (!param) return null;
        const used = paramConsume(param.param!, tokens, index, text)!.used;
        node = param;
        index += used;
        if (param.param!.type === "rest") break;
    }
    const lower = partial.toLowerCase();
    const options = node.children.filter(child => !partial || (child.kw && child.kw.toLowerCase().startsWith(lower)));
    const isValue = (label: string) => label.startsWith("<") || label === label.toUpperCase();
    const labels = [...new Set(options.map(childLabel))].sort(
        (a, b) => (isValue(a) ? 1 : 0) - (isValue(b) ? 1 : 0) || a.localeCompare(b),
    );
    return { labels, complete: !partial && Boolean(node.def) };
}

/** What `?` prints for the text typed so far. */
export function helpFor(network: Network, session: Session, input: string): string[] {
    if (isHostKind(network.spec(session.device).kind) && !session.remote)
        return hostCommand(network, session, "help").lines;
    const next = nextWords(network, session, input);
    if (!next) return ["% Unrecognized command"];
    const lines = next.labels.map(label => `  ${label}`);
    if (next.complete) lines.push("  <cr>");
    if (lines.length === 0) return ["% Unrecognized command"];
    return lines;
}

/** Tab: completes the last word when it is the start of exactly one keyword. */
export function completeLine(network: Network, session: Session, input: string): string {
    if (/\s$/.test(input) || input === "") return input;
    const active = session.remote ?? session;
    if (isHostKind(network.spec(active.device).kind)) return input;
    const options = (nextWords(network, session, input)?.labels ?? []).filter(
        label => !label.startsWith("<") && label !== label.toUpperCase(),
    );
    if (options.length !== 1) return input;
    const tokens = tokenize(input);
    const last = tokens[tokens.length - 1]!;
    return `${input.slice(0, last.start)}${options[0]} `;
}

/* ── Entry point for terminals ────────────────────────────────────────────────────────────── */

export interface TerminalOutput {
    lines: string[];
}

/** One line typed into a device's terminal (router, switch or PC, including a remote login from a PC). */
export function runTerminal(network: Network, session: Session, input: string): string[] {
    if (session.remote) {
        const lines = execute(network, session.remote, input);
        const close = lines.indexOf("__CLOSE__");
        if (close >= 0) {
            lines.splice(close, 1);
            lines.push("", `[Connection to ${network.name(session.remote.device)} closed by foreign host]`);
            session.remote = undefined;
        }
        return lines;
    }
    if (isHostKind(network.spec(session.device).kind)) {
        const result = hostCommand(network, session, input);
        return result.lines;
    }
    return execute(network, session, input);
}

/** Opens a vty session on a router for a PC (after ssh/telnet authenticated). */
export function openRemote(network: Network, session: Session, target: string): void {
    const remote = newSession(network, target);
    remote.vty = true;
    session.remote = remote;
}

/** A ready-made line for content: runs config commands as if typed in global configuration mode. */
export function configure(network: Network, device: string, commands: readonly string[]): string[] {
    const session = newSession(network, device);
    session.mode = "config";
    const errors: string[] = [];
    for (const command of commands) {
        const lines = execute(network, session, command);
        const bad = lines.find(
            line =>
                line.startsWith("%") &&
                !/^%(LINK|LINEPROTO|OSPF|SSH|HSRP|VRRP|TUN)-/.test(line) &&
                !line.startsWith("% Access VLAN does not exist") &&
                !line.startsWith("% OSPF: Re") &&
                !line.startsWith("% The key modulus") &&
                !line.startsWith("% Generating"),
        );
        if (bad) errors.push(`${device}: "${command}" → ${bad}`);
    }
    return errors;
}

void sshReady;
