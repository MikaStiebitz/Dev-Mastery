import { addressClass, formatIp, maskToPrefix, networkOf, prefixToMask, wildcardOf, type Ip } from "./ip";
import { show6 } from "./ipv6";
import {
    isHostKind,
    isSubinterface,
    isSwitchKind,
    parentInterface,
    shortInterface,
    type Acl,
    type AclAddress,
    type AclEntry,
    type AclPort,
    type DeviceConfig,
    type InterfaceConfig,
    type LineConfig,
} from "./model";
import type { Network } from "./network";
import { type5Display, type7Encode } from "./passwords";
import { LOG_LEVELS } from "./services";
import { analyze, portCost, sshReady, trunkAllows, vlanExists, type Analysis, type Route } from "./sim";

/** Every `show` output and the running-config, in the layout IOS prints them. */

const pad = (text: string | number, width: number) => String(text).padEnd(width);
const padStart = (text: string | number, width: number) => String(text).padStart(width);

/* ── Port names and numbers ─────────────────────────────────────────────────────────────── */

const PORT_NAMES: Record<number, string> = {
    21: "ftp",
    23: "telnet",
    25: "smtp",
    53: "domain",
    80: "www",
    110: "pop3",
    179: "bgp",
};

export function portName(port: number): string {
    return PORT_NAMES[port] ?? String(port);
}

/* ── Interface ordering ─────────────────────────────────────────────────────────────────── */

function interfaceOrder(name: string): number[] {
    const typeRank = name.startsWith("FastEthernet")
        ? 1
        : name.startsWith("GigabitEthernet")
          ? 2
          : name.startsWith("Ethernet")
            ? 3
            : name.startsWith("Loopback")
              ? 4
              : name.startsWith("Port-channel")
                ? 6
                : name.startsWith("Tunnel")
                  ? 7
                  : 5;
    const numbers = (name.match(/\d+/g) ?? []).map(Number);
    return [typeRank, ...numbers];
}

export function sortInterfaces(names: string[]): string[] {
    return [...names].sort((a, b) => {
        const x = interfaceOrder(a);
        const y = interfaceOrder(b);
        for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
            const diff = (x[i] ?? -1) - (y[i] ?? -1);
            if (diff) return diff;
        }
        return 0;
    });
}

/* ── Status words ───────────────────────────────────────────────────────────────────────── */

export function interfaceStatus(
    network: Network,
    analysis: Analysis,
    device: string,
    name: string,
): { status: string; protocol: string } {
    const config = network.config(device);
    const iface = config.interfaces[name]!;
    if (iface.shutdown) return { status: "administratively down", protocol: "down" };
    if (name.startsWith("Loopback")) return { status: "up", protocol: "up" };
    if (name.startsWith("Tunnel"))
        return { status: "up", protocol: analysis.tunnels.get(`${device}|${name}`)?.up ? "up" : "down" };
    if (name.startsWith("Port-channel")) {
        const up = analysis.bundles.get(`${device}|${name}`)?.up;
        return up ? { status: "up", protocol: "up" } : { status: "down", protocol: "down" };
    }
    if (name.startsWith("Vlan") || isSubinterface(name)) {
        const entry = analysis.l3.find(e => e.device === device && e.name === name);
        if (isSubinterface(name)) {
            const parent = analysis.ports.get(`${device}|${parentInterface(name)}`);
            if (parent?.state === "admin-down") return { status: "administratively down", protocol: "down" };
            return parent?.state === "up" ? { status: "up", protocol: "up" } : { status: "down", protocol: "down" };
        }
        if (entry?.up) return { status: "up", protocol: "up" };
        // An SVI without a member port in its VLAN: the interface is up, the line protocol down.
        return { status: "up", protocol: "down" };
    }
    const port = analysis.ports.get(`${device}|${name}`);
    if (!port) return { status: "down", protocol: "down" };
    if (port.state === "err-disabled") return { status: "down", protocol: "down (err-disabled)" };
    return port.state === "up" ? { status: "up", protocol: "up" } : { status: "down", protocol: "down" };
}

/* ── show ip interface brief ────────────────────────────────────────────────────────────── */

export function showIpInterfaceBrief(network: Network, device: string): string[] {
    const analysis = analyze(network);
    const config = network.config(device);
    const lines = [`${pad("Interface", 23)}${pad("IP-Address", 16)}OK? Method Status                Protocol`];
    for (const name of sortInterfaces(Object.keys(config.interfaces))) {
        const iface = config.interfaces[name]!;
        const { status, protocol } = interfaceStatus(network, analysis, device, name);
        const ip = iface.ip ? formatIp(iface.ip.address) : "unassigned";
        const method = iface.ip ? "manual" : "unset ";
        lines.push(`${pad(name, 23)}${pad(ip, 16)}YES ${pad(method, 7)}${pad(status, 22)}${protocol}`);
    }
    return lines;
}

/* ── show interfaces ────────────────────────────────────────────────────────────────────── */

export function showInterface(network: Network, device: string, name: string): string[] {
    const analysis = analyze(network);
    const config = network.config(device);
    const iface = config.interfaces[name];
    if (!iface) return ["% Invalid input detected."];
    const { status, protocol } = interfaceStatus(network, analysis, device, name);
    const mac = network.mac(device, name.startsWith("Vlan") ? "Vlan" : parentInterface(name));
    const bundle = analysis.bundles.get(`${device}|${name}`);
    const bundled = bundle?.members.filter(member => member.flag === "P") ?? [];
    const hardware = name.startsWith("Vlan")
        ? "EtherSVI"
        : name.startsWith("Tunnel")
          ? "Tunnel"
          : name.startsWith("Port-channel")
            ? "EtherChannel"
            : name.startsWith("Loopback")
              ? "Loopback"
              : name.startsWith("GigabitEthernet")
                ? "Gigabit Ethernet"
                : "Fast Ethernet";
    const lines = [`${name} is ${status}, line protocol is ${protocol}`];
    lines.push(
        name.startsWith("Loopback") || name.startsWith("Tunnel")
            ? `  Hardware is ${hardware}`
            : `  Hardware is ${hardware}, address is ${mac} (bia ${mac})`,
    );
    if (iface.description) lines.push(`  Description: ${iface.description}`);
    if (iface.ip) lines.push(`  Internet address is ${formatIp(iface.ip.address)}/${maskToPrefix(iface.ip.mask)}`);
    const speed = (port: string) => (port.startsWith("GigabitEthernet") ? 1000000 : 100000);
    const bw = name.startsWith("Loopback")
        ? 8000000
        : name.startsWith("Tunnel")
          ? 100
          : name.startsWith("Port-channel")
            ? Math.max(1, bundled.length) * speed(bundle?.members[0]?.port ?? "")
            : speed(name);
    // GRE adds 24 bytes of headers, so less fits into a tunnel.
    lines.push(`  MTU ${name.startsWith("Tunnel") ? 1476 : 1500} bytes, BW ${bw} Kbit/sec, DLY 10 usec,`);
    lines.push(`     reliability 255/255, txload 1/255, rxload 1/255`);
    if (name.startsWith("Tunnel")) {
        const source = iface.tunnel?.source;
        const address = source ? config.interfaces[source]?.ip?.address : undefined;
        const destination = iface.tunnel?.destination;
        lines.push(
            `  Encapsulation TUNNEL, loopback not set`,
            `  Tunnel source ${address === undefined ? "UNKNOWN" : formatIp(address)}${source ? ` (${source})` : ""}, destination ${destination === undefined ? "UNKNOWN" : formatIp(destination)}`,
            "  Tunnel protocol/transport GRE/IP",
        );
    } else if (iface.dot1q) lines.push(`  Encapsulation 802.1Q Virtual LAN, Vlan ID  ${iface.dot1q.vlan}.`);
    else lines.push(`  Encapsulation ARPA, loopback not set`);
    if (name.startsWith("Port-channel"))
        lines.push(`  Members in this channel: ${bundled.map(member => shortInterface(member.port)).join(" ")}`);
    else if (
        !name.startsWith("Loopback") &&
        !name.startsWith("Vlan") &&
        !name.startsWith("Tunnel") &&
        !isSubinterface(name)
    ) {
        lines.push(
            name.startsWith("GigabitEthernet")
                ? "  Full Duplex, 1000Mbps, media type is RJ45"
                : "  Full-duplex, 100Mb/s, media type is 10/100BaseTX",
        );
    }
    return lines;
}

/** The switch ports as the layer-2 protocols see them: a port channel instead of its bundled members. */
function logicalPorts(network: Network, analysis: Analysis, device: string): string[] {
    return [...new Set(network.spec(device).ports.map(port => analysis.bundleOf.get(`${device}|${port}`) ?? port))];
}

function isUp(analysis: Analysis, device: string, port: string): boolean {
    if (port.startsWith("Port-channel")) return Boolean(analysis.bundles.get(`${device}|${port}`)?.up);
    return analysis.ports.get(`${device}|${port}`)?.state === "up";
}

export function showInterfacesStatus(network: Network, device: string): string[] {
    const analysis = analyze(network);
    const config = network.config(device);
    const lines = ["Port      Name               Status       Vlan       Duplex  Speed Type"];
    const channels = [...analysis.bundles.values()]
        .filter(bundle => bundle.device === device)
        .map(bundle => bundle.name);
    for (const port of [...network.spec(device).ports, ...channels]) {
        const iface = config.interfaces[port]!;
        if (!iface) continue;
        const state = port.startsWith("Port-channel")
            ? isUp(analysis, device, port)
                ? "up"
                : "down"
            : analysis.ports.get(`${device}|${port}`)?.state;
        const status =
            state === "up"
                ? "connected"
                : state === "admin-down"
                  ? "disabled"
                  : state === "err-disabled"
                    ? "err-disabled"
                    : "notconnect";
        const mode = analysis.opMode.get(`${device}|${port}`);
        const vlan = !iface.switchport ? "routed" : mode === "trunk" ? "trunk" : String(iface.accessVlan);
        const gig = port.startsWith("GigabitEthernet");
        const duplex = state === "up" ? "a-full" : "  auto";
        const speed = state === "up" ? (gig ? "a-1000" : " a-100") : "  auto";
        lines.push(
            `${pad(shortInterface(port), 10)}${pad((iface.description ?? "").slice(0, 18), 19)}${pad(status, 13)}${pad(vlan, 11)}${pad(duplex, 7)} ${speed} ${gig ? "10/100/1000BaseTX" : "10/100BaseTX"}`,
        );
    }
    return lines;
}

/** `show interfaces <name> switchport`: what the port is set to, and what it became after negotiation. */
export function showInterfaceSwitchport(network: Network, device: string, name: string): string[] {
    const analysis = analyze(network);
    const config = network.config(device);
    const iface = config.interfaces[name];
    if (!iface || name.startsWith("Vlan") || name.startsWith("Loopback")) return ["% Invalid input detected."];
    const lines = [`Name: ${shortInterface(name)}`];
    if (!iface.switchport) return [...lines, "Switchport: Disabled"];
    const admin =
        iface.mode === "access"
            ? "static access"
            : iface.mode === "trunk"
              ? "trunk"
              : iface.mode === "dynamic-desirable"
                ? "dynamic desirable"
                : "dynamic auto";
    const up = analysis.ports.get(`${device}|${name}`)?.state === "up";
    const operational = !up ? "down" : analysis.opMode.get(`${device}|${name}`) === "trunk" ? "trunk" : "static access";
    const vlanText = (vlan: number) => `${vlan} (${config.vlans[vlan]?.name ?? "Inactive"})`;
    lines.push(
        "Switchport: Enabled",
        `Administrative Mode: ${admin}`,
        `Operational Mode: ${operational}`,
        "Administrative Trunking Encapsulation: dot1q",
        `Operational Trunking Encapsulation: ${operational === "trunk" ? "dot1q" : "native"}`,
        `Negotiation of Trunking: ${iface.mode === "access" || iface.nonegotiate ? "Off" : "On"}`,
        `Access Mode VLAN: ${vlanText(iface.accessVlan)}`,
        `Trunking Native Mode VLAN: ${vlanText(iface.nativeVlan)}`,
        `Trunking VLANs Enabled: ${iface.allowed === null ? "ALL" : iface.allowed.length ? compactVlans(iface.allowed) : "NONE"}`,
    );
    return lines;
}

/* ── VLANs and trunks ───────────────────────────────────────────────────────────────────── */

function compactVlans(vlans: number[]): string {
    const sorted = [...new Set(vlans)].sort((a, b) => a - b);
    const parts: string[] = [];
    for (let i = 0; i < sorted.length; ) {
        let j = i;
        while (j + 1 < sorted.length && sorted[j + 1] === sorted[j]! + 1) j += 1;
        parts.push(j > i ? `${sorted[i]}-${sorted[j]}` : String(sorted[i]));
        i = j + 1;
    }
    return parts.join(",");
}

export function showVlanBrief(network: Network, device: string, only?: number): string[] {
    const analysis = analyze(network);
    const config = network.config(device);
    const lines = [
        "",
        "VLAN Name                             Status    Ports",
        "---- -------------------------------- --------- -------------------------------",
    ];
    if (only !== undefined && !config.vlans[only]) return [`VLAN id ${only} not found in current VLAN database`];
    for (const vlan of Object.keys(config.vlans)
        .map(Number)
        .sort((a, b) => a - b)) {
        if (only !== undefined && vlan !== only) continue;
        const members = logicalPorts(network, analysis, device)
            .filter(port => {
                const iface = config.interfaces[port]!;
                return (
                    iface.switchport &&
                    analysis.opMode.get(`${device}|${port}`) !== "trunk" &&
                    iface.accessVlan === vlan
                );
            })
            .map(shortInterface);
        const rows: string[] = [];
        for (let i = 0; i < members.length; i += 4)
            rows.push(members.slice(i, i + 4).join(", ") + (i + 4 < members.length ? "," : ""));
        lines.push(`${pad(vlan, 5)}${pad(config.vlans[vlan]!.name, 33)}${pad("active", 10)}${rows[0] ?? ""}`);
        for (const row of rows.slice(1)) lines.push(`${" ".repeat(48)}${row}`);
    }
    if (only !== undefined) return lines;
    lines.push(
        "1002 fddi-default                     act/unsup ",
        "1003 token-ring-default               act/unsup ",
        "1004 fddinet-default                  act/unsup ",
        "1005 trnet-default                    act/unsup ",
    );
    return lines;
}

export function showInterfacesTrunk(network: Network, device: string): string[] {
    const analysis = analyze(network);
    const config = network.config(device);
    const trunks = logicalPorts(network, analysis, device).filter(
        port => analysis.opMode.get(`${device}|${port}`) === "trunk" && isUp(analysis, device, port),
    );
    if (trunks.length === 0) return [];
    const modeWord = (iface: InterfaceConfig) =>
        iface.mode === "trunk" ? "on" : iface.mode === "dynamic-desirable" ? "desirable" : "auto";
    const lines = ["", "Port        Mode             Encapsulation  Status        Native vlan"];
    for (const port of trunks) {
        const iface = config.interfaces[port]!;
        lines.push(
            `${pad(shortInterface(port), 12)}${pad(modeWord(iface), 17)}${pad("802.1q", 15)}${pad("trunking", 14)}${iface.nativeVlan}`,
        );
    }
    lines.push("", "Port        Vlans allowed on trunk");
    for (const port of trunks) {
        const iface = config.interfaces[port]!;
        lines.push(
            `${pad(shortInterface(port), 12)}${iface.allowed === null ? "1-4094" : iface.allowed.length ? compactVlans(iface.allowed) : "none"}`,
        );
    }
    lines.push("", "Port        Vlans allowed and active in management domain");
    const active = (iface: InterfaceConfig) =>
        Object.keys(config.vlans)
            .map(Number)
            .filter(vlan => trunkAllows(iface, vlan));
    for (const port of trunks)
        lines.push(`${pad(shortInterface(port), 12)}${compactVlans(active(config.interfaces[port]!)) || "none"}`);
    lines.push("", "Port        Vlans in spanning tree forwarding state and not pruned");
    for (const port of trunks) {
        const iface = config.interfaces[port]!;
        const forwarding = active(iface).filter(vlan => {
            const bridge = analysis.stp.get(device)?.get(vlan);
            const entry = bridge?.ports.find(p => p.port === port);
            return !entry || entry.state === "FWD";
        });
        lines.push(`${pad(shortInterface(port), 12)}${compactVlans(forwarding) || "none"}`);
    }
    return lines;
}

/* ── Spanning tree ──────────────────────────────────────────────────────────────────────── */

export function showSpanningTree(network: Network, device: string, onlyVlan?: number): string[] {
    const analysis = analyze(network);
    const config = network.config(device);
    const bridges = analysis.stp.get(device);
    if (!bridges || bridges.size === 0) return ["No spanning tree instances exist."];
    const lines: string[] = [];
    for (const [vlan, bridge] of [...bridges].sort((a, b) => a[0] - b[0])) {
        if (onlyVlan !== undefined && vlan !== onlyVlan) continue;
        if (bridge.ports.length === 0 && !bridge.isRoot) continue;
        lines.push(`VLAN${String(vlan).padStart(4, "0")}`);
        lines.push(`  Spanning tree enabled protocol ${config.stpMode === "rapid-pvst" ? "rstp" : "ieee"}`);
        lines.push(`  Root ID    Priority    ${bridge.rootPriority}`);
        lines.push(`             Address     ${bridge.rootMac}`);
        if (bridge.isRoot) lines.push("             This bridge is the root");
        else {
            lines.push(`             Cost        ${bridge.rootCost}`);
            const rootPort = bridge.rootPort!;
            const group = rootPort.match(/^Port-channel(\d+)$/)?.[1];
            const number = group ? 64 + Number(group) : network.spec(device).ports.indexOf(rootPort) + 1;
            lines.push(`             Port        ${number} (${rootPort})`);
        }
        lines.push("             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec", "");
        lines.push(
            `  Bridge ID  Priority    ${bridge.priority}  (priority ${bridge.priority - vlan} sys-id-ext ${vlan})`,
        );
        lines.push(`             Address     ${bridge.mac}`);
        lines.push("             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec");
        lines.push("             Aging Time  300 sec", "");
        lines.push("Interface           Role Sts Cost      Prio.Nbr Type");
        lines.push("------------------- ---- --- --------- -------- --------------------------------");
        for (const port of bridge.ports) {
            lines.push(
                `${pad(shortInterface(port.port), 20)}${port.role} ${port.state} ${pad(port.cost, 10)}${pad(port.portId, 9)}P2p${port.edge ? " Edge" : ""}`,
            );
        }
        lines.push("");
    }
    if (lines.length === 0) return [`Spanning tree instance(s) for vlan ${onlyVlan} does not exist.`];
    return lines;
}

/* ── MAC table, ARP, CDP ────────────────────────────────────────────────────────────────── */

export function macTable(network: Network, device: string): { vlan: number; mac: string; port: string }[] {
    const analysis = analyze(network);
    const config = network.config(device);
    const entries: { vlan: number; mac: string; port: string }[] = [];
    const seen = new Set<string>();
    for (const vlan of Object.keys(config.vlans).map(Number)) {
        // Walk the forwarding tree from this switch; remember which local port leads where.
        const visited = new Map<string, string>(); // switch → local port it is reached through
        const queue: { node: string; via: string | null }[] = [{ node: device, via: null }];
        const done = new Set<string>([device]);
        while (queue.length) {
            const { node, via } = queue.shift()!;
            if (via) visited.set(node, via);
            const nodeConfig = network.config(node);
            for (const port of network.spec(node).ports) {
                const iface = nodeConfig.interfaces[port]!;
                if (!iface.switchport || analysis.ports.get(`${node}|${port}`)?.state !== "up") continue;
                const mode = analysis.opMode.get(`${node}|${port}`);
                const carries =
                    mode === "trunk"
                        ? trunkAllows(iface, vlan) && vlanExists(nodeConfig, vlan)
                        : iface.accessVlan === vlan;
                if (!carries) continue;
                const logical = analysis.bundleOf.get(`${node}|${port}`) ?? port;
                const stpPort = analysis.stp
                    .get(node)
                    ?.get(vlan)
                    ?.ports.find(p => p.port === logical);
                if (stpPort?.state === "BLK") continue;
                const peer = network.peer(node, port);
                if (!peer) continue;
                const [other, otherPort] = peer;
                const localPort = via ?? logical;
                if (isSwitchKind(network.spec(other).kind)) {
                    const otherIface = network.config(other).interfaces[otherPort];
                    if (otherIface?.switchport) {
                        if (!done.has(other)) {
                            done.add(other);
                            queue.push({ node: other, via: localPort });
                        }
                        // The other switch's own SVI MAC appears too, once it talked.
                        continue;
                    }
                }
                if (!network.talked.has(other)) continue;
                const station = analysis.l3.find(
                    e => e.device === other && (e.name === otherPort || parentInterface(e.name) === otherPort),
                );
                const mac = station?.mac ?? network.mac(other, otherPort);
                const k = `${vlan}|${mac}`;
                if (seen.has(k)) continue;
                seen.add(k);
                entries.push({ vlan, mac, port: localPort });
            }
        }
    }
    return entries.sort((a, b) => a.vlan - b.vlan || a.mac.localeCompare(b.mac));
}

export function showMacTable(network: Network, device: string): string[] {
    const entries = macTable(network, device);
    const lines = [
        "          Mac Address Table",
        "-------------------------------------------",
        "",
        "Vlan    Mac Address       Type        Ports",
        "----    -----------       --------    -----",
    ];
    for (const entry of entries)
        lines.push(
            `${padStart(entry.vlan, 4)}    ${pad(entry.mac, 18)}${pad("DYNAMIC", 12)}${shortInterface(entry.port)}`,
        );
    lines.push(`Total Mac Addresses for this criterion: ${entries.length}`);
    return lines;
}

export function showArp(network: Network, device: string): string[] {
    const analysis = analyze(network);
    const lines = ["Protocol  Address          Age (min)  Hardware Addr   Type   Interface"];
    const rows: { ip: Ip; line: string }[] = [];
    for (const entry of analysis.l3) {
        if (entry.device !== device || !entry.up || entry.name.startsWith("Loopback")) continue;
        rows.push({
            ip: entry.ip,
            line: `Internet  ${pad(formatIp(entry.ip), 17)}${padStart("-", 9)}   ${pad(entry.mac, 16)}ARPA   ${entry.name}`,
        });
    }
    for (const [ip, mac] of network.arp.get(device) ?? []) {
        const via = analysis.l3.find(
            e => e.device === device && e.up && networkOf(e.ip, e.mask) === networkOf(ip, e.mask),
        );
        if (!via) continue;
        rows.push({
            ip,
            line: `Internet  ${pad(formatIp(ip), 17)}${padStart("0", 9)}   ${pad(mac, 16)}ARPA   ${via.name}`,
        });
    }
    rows.sort((a, b) => a.ip - b.ip);
    return [...lines, ...rows.map(row => row.line)];
}

const CDP_PORT = (name: string) => name.replace("GigabitEthernet", "Gig ").replace("FastEthernet", "Fas ");

export function showCdpNeighbors(network: Network, device: string): string[] {
    const analysis = analyze(network);
    const lines = [
        "Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge",
        "                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone",
        "",
        "Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID",
    ];
    for (const port of network.spec(device).ports) {
        if (analysis.ports.get(`${device}|${port}`)?.state !== "up") continue;
        const peer = network.peer(device, port);
        if (!peer || isHostKind(network.spec(peer[0]).kind)) continue;
        const kind = network.spec(peer[0]).kind;
        const capability = kind === "router" ? "R B S I" : kind === "l3switch" ? "R S I" : "S I";
        const platform = kind === "router" ? "Router" : kind === "l3switch" ? "L3-Switch" : "Switch";
        lines.push(
            `${pad(network.name(peer[0]), 17)}${pad(CDP_PORT(port), 18)}${pad(160, 11)}${pad(capability, 12)}${pad(platform, 10)}${CDP_PORT(peer[1])}`,
        );
    }
    return lines;
}

/** LLDP is the vendor-neutral standard (IEEE 802.1AB) for the same question: who is on the other end? */
export function showLldpNeighbors(network: Network, device: string): string[] {
    const analysis = analyze(network);
    const lines = [
        "Capability codes:",
        "    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device",
        "    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other",
        "",
        "Device ID           Local Intf     Hold-time  Capability      Port ID",
    ];
    let count = 0;
    for (const port of network.spec(device).ports) {
        if (analysis.ports.get(`${device}|${port}`)?.state !== "up") continue;
        const peer = network.peer(device, port);
        if (!peer || isHostKind(network.spec(peer[0]).kind)) continue;
        const kind = network.spec(peer[0]).kind;
        const capability = kind === "router" ? "R" : kind === "l3switch" ? "B,R" : "B";
        lines.push(
            `${pad(network.name(peer[0]), 20)}${pad(shortInterface(port), 15)}${pad(120, 11)}${pad(capability, 16)}${shortInterface(peer[1])}`,
        );
        count += 1;
    }
    lines.push("", `Total entries displayed: ${count}`);
    return lines;
}

/* ── Routing ────────────────────────────────────────────────────────────────────────────── */

const ROUTE_CODES = [
    "Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP",
    "       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area",
    "       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2",
    "       E1 - OSPF external type 1, E2 - OSPF external type 2",
    "       i - IS-IS, su - IS-IS summary, L1 - IS-IS level-1, L2 - IS-IS level-2",
    "       ia - IS-IS inter area, * - candidate default, U - per-user static route",
    "       o - ODR, P - periodic downloaded static route, H - NHRP, l - LISP",
    "       + - replicated route, % - next hop override",
];

function classfulPrefix(ip: Ip): number {
    const cls = addressClass(ip);
    return cls === "A" ? 8 : cls === "B" ? 16 : 24;
}

function routeLines(route: Route, nested: boolean): string[] {
    const code = route.code;
    const lead = nested ? pad(code, 9) : pad(code, 6);
    const target = `${formatIp(route.network)}/${route.prefix}`;
    const out: string[] = [];
    route.hops.forEach((hop, index) => {
        const head = index === 0 ? `${lead}${target} ` : `${" ".repeat(lead.length + target.length + 1)}`;
        if (route.code === "C" || route.code === "L") out.push(`${head}is directly connected, ${hop.iface}`);
        else if (hop.ip === undefined) out.push(`${head}is directly connected, ${hop.iface}`);
        else if (route.code.startsWith("O"))
            out.push(
                `${head}[${route.distance}/${route.metric}] via ${formatIp(hop.ip)}, 00:0${(index + 1) % 10}:1${index}, ${hop.iface}`,
            );
        else
            out.push(
                `${head}[${route.distance}/${route.metric}] via ${formatIp(hop.ip)}${hop.iface && hop.iface !== "" && route.hops.length > 1 ? "" : ""}`,
            );
    });
    return out;
}

export function showIpRoute(network: Network, device: string, filter?: "connected" | "static" | "ospf"): string[] {
    const analysis = analyze(network);
    const config = network.config(device);
    if (!config.ipRouting) {
        const gateway = config.defaultGateway;
        return [
            `Default gateway is ${gateway === undefined ? "not set" : formatIp(gateway)}`,
            "",
            "Host               Gateway           Last Use    Total Uses  Interface",
            "ICMP redirect cache is empty",
        ];
    }
    const table = analysis.routes.get(device) ?? [];
    const lines = [...ROUTE_CODES, ""];
    const defaultRoute = table.find(route => route.prefix === 0);
    if (defaultRoute) {
        const hop = defaultRoute.hops[0]!;
        lines.push(
            `Gateway of last resort is ${hop.ip === undefined ? "0.0.0.0" : formatIp(hop.ip)} to network 0.0.0.0`,
            "",
        );
    } else lines.push("Gateway of last resort is not set", "");

    const keep = (route: Route) =>
        !filter ||
        (filter === "connected" && (route.code === "C" || route.code === "L")) ||
        (filter === "static" && route.code.startsWith("S")) ||
        (filter === "ospf" && route.code.startsWith("O"));

    // Group by classful network, as IOS does.
    const groups = new Map<string, Route[]>();
    for (const route of table) {
        if (!keep(route)) continue;
        const prefix = route.prefix === 0 ? 0 : classfulPrefix(route.network);
        const major = networkOf(route.network, prefixToMask(prefix));
        const k = `${major}/${prefix}`;
        const list = groups.get(k) ?? [];
        list.push(route);
        groups.set(k, list);
    }
    const ordered = [...groups.entries()].sort((a, b) => Number(a[0].split("/")[0]) - Number(b[0].split("/")[0]));
    for (const [k, list] of ordered) {
        const [majorText, prefixText] = k.split("/");
        const major = Number(majorText);
        const prefix = Number(prefixText);
        const single = list.length === 1 && list[0]!.prefix === prefix;
        if (single || prefix === 0) {
            for (const route of list) lines.push(...routeLines(route, false));
            continue;
        }
        const masks = new Set(list.map(route => route.prefix));
        if (masks.size > 1)
            lines.push(
                `      ${formatIp(major)}/${prefix} is variably subnetted, ${list.length} subnets, ${masks.size} masks`,
            );
        else lines.push(`      ${formatIp(major)}/${[...masks][0]} is subnetted, ${list.length} subnets`);
        for (const route of list) lines.push(...routeLines(route, true));
    }
    return lines;
}

export function showOspfNeighbors(network: Network, device: string): string[] {
    const analysis = analyze(network);
    const lines = ["", "Neighbor ID     Pri   State           Dead Time   Address         Interface"];
    for (const neighbor of analysis.neighbors.get(device) ?? []) {
        lines.push(
            `${pad(formatIp(neighbor.routerId), 16)}${padStart(1, 3)}   ${pad(`${neighbor.state}/${neighbor.role}`, 16)}00:00:3${neighbor.routerId % 10}    ${pad(formatIp(neighbor.address), 16)}${neighbor.iface}`,
        );
    }
    return lines;
}

/** `show ip ospf interface [name]`: the settings two routers must agree on, and who is DR. */
export function showOspfInterface(network: Network, device: string, only?: string): string[] {
    const analysis = analyze(network);
    const config = network.config(device);
    const rid = analysis.routerIds.get(device);
    const lines: string[] = [];
    for (const entry of analysis.ospfInterfaces.get(device) ?? []) {
        if (only !== undefined && entry.name !== only) continue;
        const neighbors = (analysis.neighbors.get(device) ?? []).filter(n => n.iface === entry.name);
        const prefix = maskToPrefix(entry.mask);
        lines.push(`${entry.name} is up, line protocol is up`);
        lines.push(`  Internet Address ${formatIp(entry.ip)}/${prefix}, Area ${entry.area}`);
        if (entry.role === "LOOP") {
            lines.push(
                `  Process ID ${config.ospf?.pid ?? 1}, Router ID ${formatIp(rid ?? 0)}, Network Type LOOPBACK, Cost: ${entry.cost}`,
            );
            lines.push("  Loopback interface is treated as a stub Host");
            continue;
        }
        lines.push(
            `  Process ID ${config.ospf?.pid ?? 1}, Router ID ${formatIp(rid ?? 0)}, Network Type BROADCAST, Cost: ${entry.cost}`,
        );
        lines.push(`  Transmit Delay is 1 sec, State ${entry.role}, Priority 1`);
        if (entry.dr)
            lines.push(
                `  Designated Router (ID) ${formatIp(entry.dr.routerId)}, Interface address ${formatIp(entry.dr.address)}`,
            );
        if (entry.bdr)
            lines.push(
                `  Backup Designated router (ID) ${formatIp(entry.bdr.routerId)}, Interface address ${formatIp(entry.bdr.address)}`,
            );
        else lines.push("  No backup designated router on this network");
        lines.push("  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5");
        if (entry.passive) lines.push("    No Hellos (Passive interface)");
        else lines.push("    Hello due in 00:00:07");
        const full = neighbors.filter(n => n.state === "FULL");
        lines.push(`  Neighbor Count is ${neighbors.length}, Adjacent neighbor count is ${full.length}`);
        for (const neighbor of full) {
            const tag =
                neighbor.role === "DR"
                    ? "  (Designated Router)"
                    : neighbor.role === "BDR"
                      ? "  (Backup Designated Router)"
                      : "";
            lines.push(`    Adjacent with neighbor ${formatIp(neighbor.routerId)}${tag}`);
        }
    }
    if (only !== undefined && lines.length === 0) return [`%OSPF: OSPF not enabled on ${only}`];
    return lines;
}

export function showOspfInterfaceBrief(network: Network, device: string): string[] {
    const analysis = analyze(network);
    const lines = ["Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C"];
    const config = network.config(device);
    for (const entry of analysis.ospfInterfaces.get(device) ?? []) {
        const neighbors = (analysis.neighbors.get(device) ?? []).filter(n => n.iface === entry.name);
        const full = neighbors.filter(n => n.state === "FULL").length;
        const state = entry.role === "DROTHER" ? "DROTH" : entry.role;
        lines.push(
            `${pad(shortInterface(entry.name), 13)}${pad(config.ospf?.pid ?? 1, 6)}${pad(entry.area, 16)}${pad(`${formatIp(entry.ip)}/${maskToPrefix(entry.mask)}`, 19)}${pad(entry.cost, 6)}${pad(state, 6)}${full}/${neighbors.length}`,
        );
    }
    return lines;
}

export function showIpProtocols(network: Network, device: string): string[] {
    const analysis = analyze(network);
    const config = network.config(device);
    const ospf = config.ospf;
    if (!ospf) return ["*** IP Routing is NSF aware ***", ""];
    const rid = analysis.routerIds.get(device);
    const areas = new Set((analysis.ospfInterfaces.get(device) ?? []).map(entry => entry.area)).size;
    const lines = [
        "*** IP Routing is NSF aware ***",
        "",
        `Routing Protocol is "ospf ${ospf.pid}"`,
        "  Outgoing update filter list for all interfaces is not set",
        "  Incoming update filter list for all interfaces is not set",
        `  Router ID ${rid === undefined ? "0.0.0.0" : formatIp(rid)}`,
        `  Number of areas in this router is ${areas}. ${areas} normal 0 stub 0 nssa`,
        "  Maximum path: 4",
        "  Routing for Networks:",
        ...ospf.networks.map(n => `    ${formatIp(n.address)} ${formatIp(n.wildcard)} area ${n.area}`),
    ];
    const passive = Object.keys(config.interfaces).filter(name =>
        ospf.passiveDefault ? !ospf.activeExceptions.includes(name) : ospf.passive.includes(name),
    );
    if (passive.length) lines.push("  Passive Interface(s):", ...sortInterfaces(passive).map(name => `    ${name}`));
    lines.push("  Routing Information Sources:", "    Gateway         Distance      Last Update");
    for (const neighbor of analysis.neighbors.get(device) ?? [])
        lines.push(`    ${pad(formatIp(neighbor.routerId), 16)}${pad(110, 14)}00:01:12`);
    lines.push("  Distance: (default is 110)", "");
    return lines;
}

/* ── ACLs ───────────────────────────────────────────────────────────────────────────────── */

function addressText(address: AclAddress, standard: boolean): string {
    if (address.kind === "any") return "any";
    if (address.kind === "host") return standard ? formatIp(address.ip) : `host ${formatIp(address.ip)}`;
    return standard
        ? `${formatIp(address.ip)}, wildcard bits ${formatIp(address.wildcard)}`
        : `${formatIp(address.ip)} ${formatIp(address.wildcard)}`;
}

function portText(port: AclPort | undefined): string {
    if (!port) return "";
    if (port.op === "range") return ` range ${portName(port.port)} ${portName(port.to)}`;
    return ` ${port.op} ${portName(port.port)}`;
}

export function aclEntryText(acl: Acl, entry: AclEntry, forConfig: boolean): string {
    const action = forConfig ? entry.action : pad(entry.action, 6);
    if (acl.type === "standard") {
        const src = forConfig
            ? entry.source.kind === "net"
                ? `${formatIp(entry.source.ip)} ${formatIp(entry.source.wildcard)}`
                : entry.source.kind === "host"
                  ? forConfig && !acl.named
                      ? formatIp(entry.source.ip)
                      : `host ${formatIp(entry.source.ip)}`
                  : "any"
            : addressText(entry.source, true);
        return `${action} ${src}`;
    }
    return `${action} ${entry.protocol} ${addressText(entry.source, false)}${portText(entry.sourcePort)} ${addressText(entry.destination, false)}${portText(entry.destinationPort)}${entry.established ? " established" : ""}${entry.icmp ? ` ${entry.icmp}` : ""}`;
}

export function showAccessLists(network: Network, device: string, only?: string): string[] {
    const config = network.config(device);
    const lines: string[] = [];
    for (const acl of sortedAcls(config)) {
        if (only !== undefined && acl.name !== only) continue;
        lines.push(`${acl.type === "standard" ? "Standard" : "Extended"} IP access list ${acl.name}`);
        for (const entry of acl.entries) {
            const matches = entry.matches ? ` (${entry.matches} match${entry.matches === 1 ? "" : "es"})` : "";
            lines.push(`    ${entry.seq} ${aclEntryText(acl, entry, false)}${matches}`);
        }
    }
    return lines;
}

function sortedAcls(config: DeviceConfig): Acl[] {
    return Object.values(config.acls).sort((a, b) => {
        const x = Number(a.name);
        const y = Number(b.name);
        if (!Number.isNaN(x) && !Number.isNaN(y)) return x - y;
        if (!Number.isNaN(x)) return -1;
        if (!Number.isNaN(y)) return 1;
        return a.name.localeCompare(b.name);
    });
}

/* ── NAT, DHCP, SSH, port security ──────────────────────────────────────────────────────── */

export function showNatTranslations(network: Network, device: string): string[] {
    const config = network.config(device);
    const lines = ["Pro  Inside global         Inside local          Outside local         Outside global"];
    for (const translation of network.translations.get(device) ?? []) {
        const withPort = (ip: Ip, port: number) => `${formatIp(ip)}:${port}`;
        lines.push(
            `${pad(translation.protocol, 5)}${pad(withPort(translation.insideGlobal, translation.globalPort), 22)}${pad(withPort(translation.insideLocal, translation.localPort), 22)}${pad(withPort(translation.outsideLocal, translation.outsidePort), 22)}${withPort(translation.outsideGlobal, translation.outsidePort)}`,
        );
    }
    for (const entry of config.nat.statics) {
        lines.push(
            `${pad("---", 5)}${pad(formatIp(entry.global), 22)}${pad(formatIp(entry.local), 22)}${pad("---", 22)}---`,
        );
    }
    return lines;
}

export function showNatStatistics(network: Network, device: string): string[] {
    const config = network.config(device);
    const dynamic = (network.translations.get(device) ?? []).length;
    const statics = config.nat.statics.length;
    const side = (which: "inside" | "outside") => {
        const names = Object.values(config.interfaces)
            .filter(iface => iface.nat === which)
            .map(iface => iface.name);
        return names.length > 0 ? names.join(", ") : "(none)";
    };
    const lines = [
        `Total active translations: ${dynamic + statics} (${statics} static, ${dynamic} dynamic; ${dynamic} extended)`,
        "Outside interfaces:",
        `  ${side("outside")}`,
        "Inside interfaces:",
        `  ${side("inside")}`,
    ];
    for (const rule of config.nat.dynamic) {
        const target = rule.interface ? `interface ${rule.interface}` : `pool ${rule.pool}`;
        lines.push(
            `[Id: ${config.nat.dynamic.indexOf(rule) + 1}] access-list ${rule.acl} ${target}${rule.overload ? " overload" : ""}`,
        );
    }
    return lines;
}

export function showDhcpBinding(network: Network, device: string): string[] {
    const analysis = analyze(network);
    const lines = [
        "Bindings from all pools not associated with VRF:",
        "IP address          Client-ID/              Lease expiration        Type       State      Interface",
        "                    Hardware address/",
        "                    User name",
    ];
    for (const lease of analysis.leases.filter(l => l.server === device)) {
        const client = `01${lease.mac.replace(/\./g, "")}`.replace(/(.{4})/g, "$1.").replace(/\.$/, "");
        lines.push(
            `${pad(formatIp(lease.ip), 20)}${pad(client, 24)}${pad("Infinite", 24)}${pad("Automatic", 11)}${pad("Active", 11)}`,
        );
    }
    return lines;
}

export function showIpSsh(network: Network, device: string): string[] {
    const config = network.config(device);
    if (config.rsaBits < 768) {
        return [
            "SSH Disabled - version 1.99",
            "%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).",
        ];
    }
    const version = config.sshVersion === 2 ? "2.0" : config.sshVersion === 1 ? "1.5" : "1.99";
    return [
        `SSH Enabled - version ${version}`,
        "Authentication methods:publickey,keyboard-interactive,password",
        "Authentication timeout: 120 secs; Authentication retries: 3",
    ];
}

export function showPortSecurity(network: Network, device: string, port?: string): string[] {
    const analysis = analyze(network);
    const config = network.config(device);
    if (port) {
        const iface = config.interfaces[port];
        if (!iface) return ["% Invalid input detected."];
        const security = iface.portSecurity;
        const state = analysis.ports.get(`${device}|${port}`);
        const status = !security.enabled
            ? "Secure-down"
            : state?.state === "err-disabled"
              ? "Secure-shutdown"
              : state?.state === "up"
                ? "Secure-up"
                : "Secure-down";
        return [
            `Port Security              : ${security.enabled ? "Enabled" : "Disabled"}`,
            `Port Status                : ${status}`,
            `Violation Mode             : ${security.violation[0]!.toUpperCase()}${security.violation.slice(1)}`,
            "Aging Time                 : 0 mins",
            "Aging Type                 : Absolute",
            "SecureStatic Address Aging : Disabled",
            `Maximum MAC Addresses      : ${security.maximum}`,
            `Total MAC Addresses        : ${security.macs.length}`,
            `Configured MAC Addresses   : ${security.sticky ? 0 : security.macs.length}`,
            `Sticky MAC Addresses       : ${security.sticky ? security.macs.length : 0}`,
            `Last Source Address:Vlan   : ${security.macs[0] ?? "0000.0000.0000"}:${iface.accessVlan}`,
            `Security Violation Count   : ${status === "Secure-shutdown" ? 1 : 0}`,
        ];
    }
    const lines = [
        "Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action",
        "                (Count)       (Count)          (Count)",
        "---------------------------------------------------------------------------",
    ];
    for (const name of network.spec(device).ports) {
        const security = config.interfaces[name]!.portSecurity;
        if (!security.enabled) continue;
        const violated = analysis.ports.get(`${device}|${name}`)?.state === "err-disabled" ? 1 : 0;
        lines.push(
            `${padStart(shortInterface(name), 11)}${padStart(security.maximum, 15)}${padStart(security.macs.length, 13)}${padStart(violated, 19)}         ${security.violation[0]!.toUpperCase()}${security.violation.slice(1)}`,
        );
    }
    lines.push("---------------------------------------------------------------------------");
    return lines;
}

export function showVersion(network: Network, device: string): string[] {
    const kind = network.spec(device).kind;
    const platform =
        kind === "router" ? "virtual router" : kind === "l3switch" ? "virtual layer-3 switch" : "virtual switch";
    return [
        "Network Mastery simulator, learning edition",
        "This is a simulation for practice. Commands and outputs follow the CLI style most of the industry uses.",
        "",
        `${network.name(device)} uptime is 1 hour, 4 minutes`,
        `System image file is "flash:netmastery.bin"`,
        "",
        `This ${platform} has ${network.spec(device).ports.length} network interfaces.`,
        "Configuration register is 0x2102",
    ];
}

/* ── Running configuration ──────────────────────────────────────────────────────────────── */

function lineBlock(name: string, line: LineConfig, encrypt: boolean): string[] {
    const out = [name];
    if (line.password) out.push(encrypt ? ` password 7 ${type7Encode(line.password)}` : ` password ${line.password}`);
    if (line.login === "line") out.push(" login");
    if (line.login === "local") out.push(" login local");
    if (name.startsWith("line vty") && line.transport !== "all") out.push(` transport input ${line.transport}`);
    return out;
}

export function runningConfig(
    network: Network,
    device: string,
    config: DeviceConfig = network.config(device),
): string[] {
    const kind = network.spec(device).kind;
    const out: string[] = ["Building configuration...", "", "Current configuration : 1024 bytes", "!", "version 15.2"];
    if (config.monitoring.logTimestamps) out.push("service timestamps log datetime msec");
    out.push(config.passwordEncryption ? "service password-encryption" : "no service password-encryption");
    out.push("!", `hostname ${config.hostname}`, "!");
    if (config.enableSecret) out.push(`enable secret 5 ${type5Display(config.enableSecret)}`);
    if (config.enablePassword)
        out.push(
            config.passwordEncryption
                ? `enable password 7 ${type7Encode(config.enablePassword)}`
                : `enable password ${config.enablePassword}`,
        );
    if (config.enableSecret || config.enablePassword) out.push("!");
    out.push(...aaaBlock(config));
    for (const [low, high] of config.dhcpExcluded)
        out.push(`ip dhcp excluded-address ${formatIp(low)}${high !== low ? ` ${formatIp(high)}` : ""}`);
    if (config.dhcpExcluded.length) out.push("!");
    for (const pool of Object.values(config.dhcpPools)) {
        out.push(`ip dhcp pool ${pool.name}`);
        if (pool.network) out.push(` network ${formatIp(pool.network.address)} ${formatIp(pool.network.mask)}`);
        if (pool.defaultRouter !== undefined) out.push(` default-router ${formatIp(pool.defaultRouter)}`);
        if (pool.dns !== undefined) out.push(` dns-server ${formatIp(pool.dns)}`);
        if (pool.domain) out.push(` domain-name ${pool.domain}`);
        out.push("!");
    }
    if (kind === "l3switch" && config.ipRouting) out.push("ip routing", "!");
    out.push(...securityBlock(config));
    if (config.noDomainLookup) out.push("no ip domain-lookup");
    if (config.domainName) out.push(`ip domain-name ${config.domainName}`);
    if (config.sshVersion) out.push(`ip ssh version ${config.sshVersion}`);
    if (config.noDomainLookup || config.domainName || config.sshVersion) out.push("!");
    for (const user of config.users)
        out.push(
            `username ${user.name}${user.privilege !== 1 ? ` privilege ${user.privilege}` : ""} secret 5 ${type5Display(user.secret)}`,
        );
    if (config.users.length) out.push("!");
    if (isSwitchKind(kind)) {
        out.push(`spanning-tree mode ${config.stpMode}`);
        for (const [vlan, priority] of Object.entries(config.stpPriority))
            out.push(`spanning-tree vlan ${vlan} priority ${priority}`);
        out.push("!");
    }
    out.push(...firewallBlock(config));
    for (const name of sortInterfaces(Object.keys(config.interfaces))) {
        out.push(...interfaceBlock(kind, config.interfaces[name]!), "!");
    }
    if (config.ospf) {
        const ospf = config.ospf;
        out.push(`router ospf ${ospf.pid}`);
        if (ospf.routerId !== undefined) out.push(` router-id ${formatIp(ospf.routerId)}`);
        if (ospf.referenceBandwidth !== 100) out.push(` auto-cost reference-bandwidth ${ospf.referenceBandwidth}`);
        if (ospf.passiveDefault) {
            out.push(" passive-interface default");
            for (const name of ospf.activeExceptions) out.push(` no passive-interface ${name}`);
        } else for (const name of ospf.passive) out.push(` passive-interface ${name}`);
        for (const n of ospf.networks)
            out.push(` network ${formatIp(n.address)} ${formatIp(n.wildcard)} area ${n.area}`);
        if (ospf.defaultOriginate) out.push(" default-information originate");
        out.push("!");
    }
    if (config.ipRouting || config.nat.statics.length || config.nat.dynamic.length) out.push("ip classless");
    for (const pool of config.nat.pools)
        out.push(
            `ip nat pool ${pool.name} ${formatIp(pool.start)} ${formatIp(pool.end)} netmask ${formatIp(pool.mask)}`,
        );
    for (const rule of config.nat.dynamic) {
        const target = rule.interface ? `interface ${rule.interface}` : `pool ${rule.pool}`;
        out.push(`ip nat inside source list ${rule.acl} ${target}${rule.overload ? " overload" : ""}`);
    }
    for (const entry of config.nat.statics)
        out.push(`ip nat inside source static ${formatIp(entry.local)} ${formatIp(entry.global)}`);
    for (const route of config.staticRoutes) {
        const via = route.exitInterface
            ? `${route.exitInterface}${route.nextHop !== undefined ? ` ${formatIp(route.nextHop)}` : ""}`
            : formatIp(route.nextHop!);
        out.push(
            `ip route ${formatIp(route.network)} ${formatIp(route.mask)} ${via}${route.distance !== 1 ? ` ${route.distance}` : ""}`,
        );
    }
    if (config.defaultGateway !== undefined) out.push(`ip default-gateway ${formatIp(config.defaultGateway)}`);
    for (const route of config.ipv6Routes) {
        const via = [route.exitInterface, route.nextHop && show6(route.nextHop)].filter(Boolean).join(" ");
        out.push(
            `ipv6 route ${show6(route.network)}/${route.prefix} ${via}${route.distance !== 1 ? ` ${route.distance}` : ""}`,
        );
    }
    out.push("!");
    for (const acl of sortedAcls(config)) {
        if (acl.named) {
            out.push(`ip access-list ${acl.type} ${acl.name}`);
            for (const remark of acl.remarks) out.push(` remark ${remark}`);
            for (const entry of acl.entries) out.push(` ${aclEntryText(acl, entry, true)}`);
        } else {
            for (const remark of acl.remarks) out.push(`access-list ${acl.name} remark ${remark}`);
            for (const entry of acl.entries) out.push(`access-list ${acl.name} ${aclEntryText(acl, entry, true)}`);
        }
    }
    if (Object.keys(config.acls).length) out.push("!");
    out.push(...monitoringBlock(config));
    if (config.banner) out.push(`banner motd ^C${config.banner}^C`, "!");
    out.push(...lineBlock("line con 0", config.console, config.passwordEncryption), "!");
    out.push(...lineBlock("line vty 0 4", config.vty, config.passwordEncryption));
    if (config.vtyAuthList) out.push(` login authentication ${config.vtyAuthList}`);
    out.push("!", "end");
    return out;
}

function aaaBlock(config: DeviceConfig): string[] {
    const { aaa } = config;
    const out: string[] = [];
    if (aaa.newModel) out.push("aaa new-model", "!");
    for (const server of aaa.servers) {
        out.push(`${server.type === "radius" ? "radius" : "tacacs"} server ${server.name}`);
        if (server.address !== undefined) out.push(` address ipv4 ${formatIp(server.address)}`);
        if (server.key)
            out.push(config.passwordEncryption ? ` key 7 ${type7Encode(server.key)}` : ` key ${server.key}`);
        out.push("!");
    }
    const lists = [
        ...Object.entries(aaa.login).map(([list, methods]) => `aaa authentication login ${list} ${methods.join(" ")}`),
        ...Object.entries(aaa.authorization).map(([list, methods]) => `aaa authorization ${list} ${methods}`),
        ...Object.entries(aaa.accounting).map(([list, methods]) => `aaa accounting ${list} ${methods}`),
    ];
    if (lists.length) out.push(...lists, "!");
    return out;
}

/** DHCP snooping, ARP inspection and IPv6 routing switches. */
function securityBlock(config: DeviceConfig): string[] {
    const out: string[] = [];
    const { snooping } = config;
    if (config.relayTrustAll) out.push("ip dhcp relay information trust-all");
    if (snooping.vlans.length) out.push(`ip dhcp snooping vlan ${compactVlans(snooping.vlans)}`);
    if (!snooping.option82) out.push("no ip dhcp snooping information option");
    if (snooping.enabled) out.push("ip dhcp snooping");
    if (config.arpInspection.length) out.push(`ip arp inspection vlan ${compactVlans(config.arpInspection)}`);
    if (config.ipv6Routing) out.push("ipv6 unicast-routing");
    if (out.length) out.push("!");
    return out;
}

function firewallBlock(config: DeviceConfig): string[] {
    const { zones, classMaps, policyMaps, zonePairs } = config.firewall;
    const out: string[] = [];
    for (const [name, map] of Object.entries(classMaps)) {
        out.push(`class-map type inspect ${map.any ? "match-any" : "match-all"} ${name}`);
        for (const protocol of map.protocols) out.push(` match protocol ${protocol}`);
        out.push("!");
    }
    for (const [name, map] of Object.entries(policyMaps)) {
        out.push(`policy-map type inspect ${name}`);
        for (const item of map.classes) {
            out.push(item.name === "class-default" ? " class class-default" : ` class type inspect ${item.name}`);
            if (item.action) out.push(`  ${item.action}`);
        }
        out.push("!");
    }
    for (const zone of zones) out.push(`zone security ${zone}`, "!");
    for (const [name, pair] of Object.entries(zonePairs)) {
        out.push(`zone-pair security ${name} source ${pair.source} destination ${pair.destination}`);
        if (pair.policy) out.push(` service-policy type inspect ${pair.policy}`);
        out.push("!");
    }
    return out;
}

function monitoringBlock(config: DeviceConfig): string[] {
    const { monitoring } = config;
    const out: string[] = [];
    if (monitoring.logTrap !== 6) out.push(`logging trap ${LOG_LEVELS[monitoring.logTrap]}`);
    for (const host of monitoring.logHosts) out.push(`logging host ${formatIp(host)}`);
    for (const entry of monitoring.communities)
        out.push(`snmp-server community ${entry.name} ${entry.access}${entry.acl ? ` ${entry.acl}` : ""}`);
    if (monitoring.location) out.push(`snmp-server location ${monitoring.location}`);
    if (monitoring.contact) out.push(`snmp-server contact ${monitoring.contact}`);
    for (const server of monitoring.ntpServers) out.push(`ntp server ${formatIp(server)}`);
    if (out.length) out.push("!");
    return out;
}

function interfaceBlock(kind: string, iface: InterfaceConfig): string[] {
    const out = [`interface ${iface.name}`];
    if (iface.description) out.push(` description ${iface.description}`);
    if (iface.dot1q) out.push(` encapsulation dot1Q ${iface.dot1q.vlan}${iface.dot1q.native ? " native" : ""}`);
    if (
        kind === "l3switch" &&
        !iface.switchport &&
        !iface.name.startsWith("Vlan") &&
        !iface.name.startsWith("Loopback")
    )
        out.push(" no switchport");
    if (iface.switchport) {
        if (iface.accessVlan !== 1) out.push(` switchport access vlan ${iface.accessVlan}`);
        if (iface.trunkEncapsulation) out.push(" switchport trunk encapsulation dot1q");
        if (iface.nativeVlan !== 1) out.push(` switchport trunk native vlan ${iface.nativeVlan}`);
        if (iface.allowed !== null)
            out.push(` switchport trunk allowed vlan ${iface.allowed.length ? compactVlans(iface.allowed) : "none"}`);
        if (iface.mode === "access") out.push(" switchport mode access");
        if (iface.mode === "trunk") out.push(" switchport mode trunk");
        if (iface.mode === "dynamic-desirable") out.push(" switchport mode dynamic desirable");
        if (iface.nonegotiate) out.push(" switchport nonegotiate");
        const security = iface.portSecurity;
        if (security.enabled) {
            out.push(" switchport port-security");
            if (security.maximum !== 1) out.push(` switchport port-security maximum ${security.maximum}`);
            if (security.violation !== "shutdown")
                out.push(` switchport port-security violation ${security.violation}`);
            if (security.sticky) out.push(" switchport port-security mac-address sticky");
            for (const mac of security.macs)
                out.push(` switchport port-security mac-address ${security.sticky ? "sticky " : ""}${mac}`);
        }
        if (iface.portfast) out.push(" spanning-tree portfast");
        if (iface.bpduguard) out.push(" spanning-tree bpduguard enable");
        if (iface.stpCost) out.push(` spanning-tree cost ${iface.stpCost}`);
    }
    if (iface.dhcpTrust) out.push(" ip dhcp snooping trust");
    if (iface.arpTrust) out.push(" ip arp inspection trust");
    if (iface.channel) out.push(` channel-group ${iface.channel.group} mode ${iface.channel.mode}`);
    if (iface.ip) out.push(` ip address ${formatIp(iface.ip.address)} ${formatIp(iface.ip.mask)}`);
    else if (!iface.switchport && !iface.dot1q) out.push(" no ip address");
    for (const helper of iface.helpers) out.push(` ip helper-address ${formatIp(helper)}`);
    if (iface.accessGroup.in) out.push(` ip access-group ${iface.accessGroup.in} in`);
    if (iface.accessGroup.out) out.push(` ip access-group ${iface.accessGroup.out} out`);
    if (iface.nat) out.push(` ip nat ${iface.nat}`);
    if (iface.ospfArea) out.push(` ip ospf ${iface.ospfArea.pid} area ${iface.ospfArea.area}`);
    if (iface.ospfCost) out.push(` ip ospf cost ${iface.ospfCost}`);
    if (iface.zone) out.push(` zone-member security ${iface.zone}`);
    if (iface.standbyVersion === 2) out.push(" standby version 2");
    for (const [group, settings] of Object.entries(iface.standby ?? {})) {
        if (settings.ip !== undefined) out.push(` standby ${group} ip ${formatIp(settings.ip)}`);
        if (settings.priority !== 100) out.push(` standby ${group} priority ${settings.priority}`);
        if (settings.preempt) out.push(` standby ${group} preempt`);
    }
    for (const [group, settings] of Object.entries(iface.vrrp ?? {})) {
        if (settings.ip !== undefined) out.push(` vrrp ${group} ip ${formatIp(settings.ip)}`);
        if (settings.priority !== 100) out.push(` vrrp ${group} priority ${settings.priority}`);
        if (!settings.preempt) out.push(` no vrrp ${group} preempt`);
    }
    for (const address of iface.ipv6?.addresses ?? [])
        out.push(` ipv6 address ${show6(address.address)}/${address.prefix}${address.eui64 ? " eui-64" : ""}`);
    if (iface.ipv6?.linkLocal) out.push(` ipv6 address ${show6(iface.ipv6.linkLocal)} link-local`);
    if (iface.ipv6?.enabled) out.push(" ipv6 enable");
    if (iface.tunnel?.source) out.push(` tunnel source ${iface.tunnel.source}`);
    if (iface.tunnel?.destination !== undefined) out.push(` tunnel destination ${formatIp(iface.tunnel.destination)}`);
    if (iface.shutdown) out.push(" shutdown");
    return out;
}

export function wildcardFor(mask: Ip): string {
    return formatIp(wildcardOf(mask));
}

void portCost;
