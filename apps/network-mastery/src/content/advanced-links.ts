/**
 * Levels of the Advanced course on what keeps a network up and on IPv6: link bundles, a shared
 * gateway on two routers, and IPv6 addresses and routes on devices.
 */
import { analyze, canPing, trunkAllows } from "~/lib/net/sim";
import { analyze6, lookup6, roundTrip6 } from "~/lib/net/ipv6net";
import type { Network } from "~/lib/net/network";
import { link, pc, router, server, switch2, type Scenario } from "~/lib/net/scenario";

import { custom, ran, restored, without } from "./goals";
import { l, same } from "./l";
import { ROLE } from "./roles";
import type { LevelContent } from "./types";

/* ── Link bundles ─────────────────────────────────────────────────────────────────────────── */

const ACCESS_PORTS = [
    "vlan 10",
    "vlan 20",
    "interface fa0/1",
    "switchport mode access",
    "switchport access vlan 10",
    "interface fa0/2",
    "switchport mode access",
    "switchport access vlan 20",
];

const BUNDLE_LAB: Scenario = {
    topology: {
        devices: [
            switch2("SW1", 30, 20),
            switch2("SW2", 70, 20),
            pc("PC1", 10, 44, same("VLAN 10")),
            pc("PC2", 34, 50, same("VLAN 20")),
            pc("PC3", 66, 50, same("VLAN 10")),
            pc("PC4", 90, 44, same("VLAN 20")),
        ],
        links: [
            link("SW1", "g0/1", "SW2", "g0/1"),
            link("SW1", "g0/2", "SW2", "g0/2"),
            link("SW1", "fa0/1", "PC1", "eth0"),
            link("SW1", "fa0/2", "PC2", "eth0"),
            link("SW2", "fa0/1", "PC3", "eth0"),
            link("SW2", "fa0/2", "PC4", "eth0"),
        ],
    },
    config: { SW1: ACCESS_PORTS, SW2: ACCESS_PORTS },
    hosts: {
        PC1: { ip: "10.0.10.1/24" },
        PC2: { ip: "10.0.20.2/24" },
        PC3: { ip: "10.0.10.3/24" },
        PC4: { ip: "10.0.20.4/24" },
    },
};

/** The port channel of this switch that holds both uplinks and was negotiated with LACP. */
function lacpBundle(network: Network, device: string) {
    return [...analyze(network).bundles.values()].find(
        bundle =>
            bundle.device === device &&
            bundle.protocol === "LACP" &&
            bundle.members.filter(member => member.flag === "P" && member.port.startsWith("GigabitEthernet")).length ===
                2,
    );
}

function bundleTrunk(network: Network, device: string): boolean {
    const bundle = lacpBundle(network, device);
    if (!bundle) return false;
    const config = network.config(device).interfaces[bundle.name];
    if (!config || analyze(network).opMode.get(`${device}|${bundle.name}`) !== "trunk") return false;
    return config.allowed?.length === 2 && trunkAllows(config, 10) && trunkAllows(config, 20);
}

const departments = (network: Network) => canPing(network, "PC1", "PC3") && canPing(network, "PC2", "PC4");

export const BUNDLE_LEVELS: readonly LevelContent[] = [
    {
        kind: "lesson",
        id: "etherchannel",
        title: l("Link aggregation", "Link-Aggregation"),
        summary: l(
            "Several cables, one logical link: LACP and port channels.",
            "Mehrere Kabel, eine logische Leitung: LACP und Port-Channels.",
        ),
        blocks: [
            {
                type: "p",
                text: l(
                    "Two cables between two switches should double the bandwidth, but spanning tree blocks one of them to prevent a loop. **Link aggregation** (EtherChannel) bundles the ports into one logical port, a **port channel**. Spanning tree sees a single link, so every cable forwards, and when one fails the rest carry on without building a new tree.",
                    "Zwei Kabel zwischen zwei Switches sollten die Bandbreite verdoppeln, aber Spanning Tree blockiert eines davon, um eine Schleife zu verhindern. **Link-Aggregation** (EtherChannel) bündelt die Ports zu einem logischen Port, einem **Port-Channel**. Spanning Tree sieht nur eine Leitung, also leitet jedes Kabel weiter, und fällt eines aus, machen die übrigen ohne neuen Baum weiter.",
                ),
            },
            {
                type: "table",
                head: [
                    l("Mode", "Modus"),
                    l("Protocol", "Protokoll"),
                    l("Forms a bundle with", "Bildet ein Bündel mit"),
                ],
                rows: [
                    [
                        same("`active`"),
                        l("LACP (standard, IEEE 802.1AX)", "LACP (Standard, IEEE 802.1AX)"),
                        same("`active`, `passive`"),
                    ],
                    [same("`passive`"), same("LACP"), same("`active`")],
                    [
                        same("`desirable`"),
                        l("PAgP (vendor-specific)", "PAgP (herstellerspezifisch)"),
                        same("`desirable`, `auto`"),
                    ],
                    [same("`auto`"), same("PAgP"), same("`desirable`")],
                    [same("`on`"), l("None, nothing is negotiated", "Keines, nichts wird ausgehandelt"), same("`on`")],
                ],
            },
            {
                type: "code",
                label: "SW1(config)#",
                code: "interface range g0/1 - 2\n channel-group 1 mode active\nexit\ninterface port-channel 1\n switchport mode trunk",
            },
            {
                type: "p",
                text: l(
                    "Configure the port channel, not the single ports: what you set on `interface port-channel 1` is copied to every member. Members must match in speed, mode (access or trunk) and VLANs. A port that differs is **suspended** and carries nothing.",
                    "Konfigurier den Port-Channel, nicht die einzelnen Ports: Was du auf `interface port-channel 1` einstellst, wird auf jedes Mitglied übertragen. Die Mitglieder müssen in Geschwindigkeit, Modus (Access oder Trunk) und VLANs übereinstimmen. Ein abweichender Port wird **suspendiert** und transportiert nichts.",
                ),
            },
            {
                type: "code",
                label: "SW1# show etherchannel summary",
                code: "Group  Port-channel  Protocol    Ports\n------+-------------+-----------+------------------------\n1      Po1(SU)          LACP     Gi0/1(P)    Gi0/2(P)",
            },
            {
                type: "p",
                text: l(
                    "`SU` means layer 2 and in use. Behind each port: `P` bundled, `s` suspended, `I` stand-alone because the other side is not bundling, `D` down. Frames are spread by a hash of their addresses, so one conversation always takes the same cable: a single download does not get faster, many users do.",
                    "`SU` heißt Layer 2 und in Benutzung. Hinter jedem Port: `P` gebündelt, `s` suspendiert, `I` allein, weil die Gegenseite nicht bündelt, `D` down. Frames werden nach einem Hash ihrer Adressen verteilt, ein Gespräch nimmt also immer dasselbe Kabel: Ein einzelner Download wird nicht schneller, viele Benutzer schon.",
                ),
            },
            {
                type: "callout",
                tone: "warn",
                text: l(
                    "`on` forces the bundle without asking the other side. If the neighbour is not set to `on` too, a loop can form, so the switch may disable the ports. Prefer `active` on both sides.",
                    "`on` erzwingt das Bündel, ohne die Gegenseite zu fragen. Steht der Nachbar nicht auch auf `on`, kann eine Schleife entstehen, deshalb schaltet der Switch die Ports womöglich ab. Nimm lieber `active` auf beiden Seiten.",
                ),
            },
        ],
        takeaways: [
            l(
                "A port channel is one link to spanning tree: all cables forward.",
                "Ein Port-Channel ist für Spanning Tree eine Leitung: Alle Kabel leiten weiter.",
            ),
            l("LACP needs `active` on at least one side.", "LACP braucht `active` auf mindestens einer Seite."),
            l(
                "Configure the port channel; members must be identical.",
                "Konfigurier den Port-Channel; die Mitglieder müssen gleich sein.",
            ),
        ],
    },
    {
        kind: "exercise",
        id: "etherchannel-lacp",
        title: l("Bundle two uplinks", "Zwei Uplinks bündeln"),
        summary: l("An LACP port channel that trunks two VLANs.", "Ein LACP-Port-Channel als Trunk für zwei VLANs."),
        exercise: {
            kind: "lab",
            scenario: l(
                "SW1 and SW2 are connected with two cables, `g0/1` and `g0/2`. The VLANs 10 and 20 and the PC ports are ready. Bundle both cables into one LACP port channel, make it a trunk and allow only the VLANs 10 and 20 on it.",
                "SW1 und SW2 sind mit zwei Kabeln verbunden, `g0/1` und `g0/2`. Die VLANs 10 und 20 und die PC-Ports sind fertig. Bündle beide Kabel zu einem LACP-Port-Channel, mach ihn zum Trunk und lass nur die VLANs 10 und 20 darauf zu.",
            ),
            network: BUNDLE_LAB,
            goals: [
                custom(
                    "lacp",
                    l(
                        "Both switches bundle `g0/1` and `g0/2` with LACP.",
                        "Beide Switches bündeln `g0/1` und `g0/2` mit LACP.",
                    ),
                    network => Boolean(lacpBundle(network, "SW1") && lacpBundle(network, "SW2")),
                ),
                custom(
                    "trunk",
                    l(
                        "The port channel is a trunk for exactly the VLANs 10 and 20 on both sides.",
                        "Der Port-Channel ist auf beiden Seiten ein Trunk für genau die VLANs 10 und 20.",
                    ),
                    network => bundleTrunk(network, "SW1") && bundleTrunk(network, "SW2"),
                ),
                custom(
                    "reach",
                    l("PC1 reaches PC3, and PC2 reaches PC4.", "PC1 erreicht PC3, und PC2 erreicht PC4."),
                    departments,
                ),
                custom(
                    "survive",
                    l("Both still work when `g0/1` fails.", "Beides klappt auch, wenn `g0/1` ausfällt."),
                    network => Boolean(lacpBundle(network, "SW1")) && departments(without(network, "SW1", "g0/1")),
                ),
                ran(
                    "check",
                    l(
                        "Look at the bundle with `show etherchannel summary`.",
                        "Sieh dir das Bündel mit `show etherchannel summary` an.",
                    ),
                    "SW1",
                    /^show etherchannel summary/,
                ),
            ],
            hints: [
                l(
                    "Both cables go into one group: `interface range g0/1 - 2`, then `channel-group 1 mode active`, on both switches.",
                    "Beide Kabel kommen in eine Gruppe: `interface range g0/1 - 2`, dann `channel-group 1 mode active`, auf beiden Switches.",
                ),
                l(
                    "Then on both switches: `interface port-channel 1`, `switchport mode trunk`, `switchport trunk allowed vlan 10,20`.",
                    "Danach auf beiden Switches: `interface port-channel 1`, `switchport mode trunk`, `switchport trunk allowed vlan 10,20`.",
                ),
            ],
            solution: {
                commands: {
                    SW1: [
                        "enable",
                        "configure terminal",
                        "interface range g0/1 - 2",
                        "channel-group 1 mode active",
                        "exit",
                        "interface port-channel 1",
                        "switchport mode trunk",
                        "switchport trunk allowed vlan 10,20",
                        "end",
                        "show etherchannel summary",
                    ],
                    SW2: [
                        "enable",
                        "configure terminal",
                        "interface range g0/1 - 2",
                        "channel-group 1 mode active",
                        "exit",
                        "interface port-channel 1",
                        "switchport mode trunk",
                        "switchport trunk allowed vlan 10,20",
                        "end",
                    ],
                },
            },
            focus: "SW1",
            explain: l(
                "`show spanning-tree` now lists `Po1` instead of two ports, and nothing is blocked. Shut one cable: the channel loses a member and stays up, with no waiting for spanning tree.",
                "`show spanning-tree` zeigt jetzt `Po1` statt zweier Ports, und nichts ist blockiert. Schalte ein Kabel ab: Der Channel verliert ein Mitglied und bleibt oben, ohne auf Spanning Tree zu warten.",
            ),
        },
    },
];

/* ── A gateway on two routers ─────────────────────────────────────────────────────────────── */

const OSPF_ALL = (lan?: string) => [
    "router ospf 1",
    "network 0.0.0.0 255.255.255.255 area 0",
    ...(lan ? [`passive-interface ${lan}`] : []),
];

const LAN_ROUTER = (lan: string, uplink: string) => [
    "interface g0/0",
    `ip address ${lan} 255.255.255.0`,
    "no shutdown",
    "interface g0/1",
    `ip address ${uplink} 255.255.255.252`,
    "no shutdown",
    ...OSPF_ALL("g0/0"),
];

function twoRouters(standby: readonly string[] = []): Scenario {
    return {
        topology: {
            devices: [
                router("CORE", 50, 2),
                server("SRV", 88, 2, ROLE.fileServer),
                router("R1", 24, 20),
                router("R2", 76, 20),
                switch2("SW1", 50, 34),
                pc("PC1", 28, 52),
                pc("PC2", 72, 52),
            ],
            links: [
                link("R1", "g0/1", "CORE", "g0/0"),
                link("R2", "g0/1", "CORE", "g0/1"),
                link("CORE", "g0/2", "SRV", "eth0"),
                link("R1", "g0/0", "SW1", "g0/1"),
                link("R2", "g0/0", "SW1", "g0/2"),
                link("SW1", "fa0/1", "PC1", "eth0"),
                link("SW1", "fa0/2", "PC2", "eth0"),
            ],
        },
        config: {
            R1: LAN_ROUTER("192.168.1.2", "10.0.1.1"),
            R2: [...LAN_ROUTER("192.168.1.3", "10.0.2.1"), ...standby],
            CORE: [
                "interface g0/0",
                "ip address 10.0.1.2 255.255.255.252",
                "no shutdown",
                "interface g0/1",
                "ip address 10.0.2.2 255.255.255.252",
                "no shutdown",
                "interface g0/2",
                "ip address 172.16.0.1 255.255.255.0",
                "no shutdown",
                ...OSPF_ALL("g0/2"),
            ],
        },
        hosts: {
            PC1: { ip: "192.168.1.11/24", gateway: "192.168.1.1" },
            PC2: { ip: "192.168.1.12/24", gateway: "192.168.1.1" },
            SRV: { ip: "172.16.0.10/24", gateway: "172.16.0.1" },
        },
    };
}

/** R1 holds the virtual address 192.168.1.1 and R2 is next in line. */
function leads(network: Network, protocol: "standby" | "vrrp"): boolean {
    return analyze(network).gateways.some(
        gateway =>
            gateway.protocol === protocol &&
            gateway.members[0]?.device === "R1" &&
            (gateway.members[0].state === "Active" || gateway.members[0].state === "Master") &&
            gateway.members.some(
                member => member.device === "R2" && (member.state === "Standby" || member.state === "Backup"),
            ),
    );
}

const users = (network: Network) => canPing(network, "PC1", "SRV") && canPing(network, "PC2", "SRV");

export const GATEWAY_LEVELS: readonly LevelContent[] = [
    {
        kind: "lesson",
        id: "gateway-redundancy",
        title: l("A gateway that does not fail", "Ein Gateway, das nicht ausfällt"),
        summary: l(
            "Two routers share one address: VRRP and HSRP.",
            "Zwei Router teilen sich eine Adresse: VRRP und HSRP.",
        ),
        blocks: [
            {
                type: "p",
                text: l(
                    "A PC knows exactly one default gateway. If that router fails, the LAN is cut off, even with a second router right next to it. **First-hop redundancy** lets two routers share a **virtual IP address** and a virtual MAC address. The PCs use the virtual address as their gateway; one router answers for it, the other waits.",
                    "Ein PC kennt genau ein Standard-Gateway. Fällt dieser Router aus, ist das LAN abgeschnitten, auch wenn ein zweiter Router direkt daneben steht. **First-Hop-Redundanz** lässt zwei Router eine **virtuelle IP-Adresse** und eine virtuelle MAC-Adresse teilen. Die PCs nehmen die virtuelle Adresse als Gateway; ein Router antwortet dafür, der andere wartet.",
                ),
            },
            {
                type: "table",
                head: [l("Property", "Eigenschaft"), same("VRRP"), same("HSRP")],
                rows: [
                    [
                        l("Origin", "Herkunft"),
                        l("Open standard (RFC 9568)", "Offener Standard (RFC 9568)"),
                        l("Vendor-specific", "Herstellerspezifisch"),
                    ],
                    [l("Roles", "Rollen"), same("Master, Backup"), same("Active, Standby")],
                    [l("Default priority", "Standardpriorität"), same("100"), same("100")],
                    [
                        l("Preemption", "Preemption"),
                        l("On", "An", "a setting is enabled"),
                        l("Off", "Aus", "a setting is disabled"),
                    ],
                    [l("Command", "Befehl"), same("`vrrp 10 ip …`"), same("`standby 1 ip …`")],
                ],
            },
            {
                type: "code",
                label: "R1(config-if)#",
                code: "ip address 192.168.1.2 255.255.255.0\nvrrp 10 ip 192.168.1.1\nvrrp 10 priority 150",
            },
            {
                type: "p",
                text: l(
                    "The router with the highest **priority** takes the role; on a tie, the higher interface address wins. With **preemption**, a better router takes the role back when it returns. Without it, whoever has the role keeps it. Both routers need the same group number and the same virtual address.",
                    "Der Router mit der höchsten **Priorität** bekommt die Rolle; bei Gleichstand gewinnt die höhere Interface-Adresse. Mit **Preemption** holt sich ein besserer Router die Rolle zurück, wenn er wiederkommt. Ohne sie behält sie, wer sie hat. Beide Router brauchen dieselbe Gruppennummer und dieselbe virtuelle Adresse.",
                ),
            },
            {
                type: "code",
                label: "R1# show vrrp brief",
                code: "Interface          Grp Pri Time  Own Pre State   Master addr     Group addr\nGi0/0              10  150 3414      Y   Master  192.168.1.2     192.168.1.1",
            },
            {
                type: "callout",
                tone: "note",
                text: l(
                    "This protects the first hop only. Real setups also lower the priority when the active router loses its uplink (tracking); the simulator leaves that out.",
                    "Das schützt nur den ersten Hop. Echte Netze senken außerdem die Priorität, wenn der aktive Router seinen Uplink verliert (Tracking); der Simulator lässt das weg.",
                ),
            },
        ],
        takeaways: [
            l(
                "PCs point at a virtual address that two routers share.",
                "PCs zeigen auf eine virtuelle Adresse, die sich zwei Router teilen.",
            ),
            l(
                "Highest priority wins; preemption lets it come back.",
                "Die höchste Priorität gewinnt; mit Preemption kommt sie zurück.",
            ),
            l(
                "VRRP is the open standard, HSRP does the same job.",
                "VRRP ist der offene Standard, HSRP erledigt dieselbe Aufgabe.",
            ),
        ],
    },
    {
        kind: "exercise",
        id: "vrrp-gateway",
        title: l("Share the gateway with VRRP", "Das Gateway mit VRRP teilen"),
        summary: l(
            "One virtual address, two routers, no single point of failure.",
            "Eine virtuelle Adresse, zwei Router, kein einzelner Ausfallpunkt.",
        ),
        exercise: {
            kind: "lab",
            scenario: l(
                "The PCs use `192.168.1.1` as their gateway, but no router has that address. R1 (`192.168.1.2`) and R2 (`192.168.1.3`) are otherwise configured. Set up VRRP group 10 with the virtual address `192.168.1.1` on both, with R1 as master (priority 150).",
                "Die PCs nutzen `192.168.1.1` als Gateway, aber kein Router hat diese Adresse. R1 (`192.168.1.2`) und R2 (`192.168.1.3`) sind ansonsten konfiguriert. Richte auf beiden die VRRP-Gruppe 10 mit der virtuellen Adresse `192.168.1.1` ein, mit R1 als Master (Priorität 150).",
            ),
            network: twoRouters(),
            goals: [
                custom(
                    "master",
                    l(
                        "R1 is master for `192.168.1.1` and R2 is backup.",
                        "R1 ist Master für `192.168.1.1` und R2 ist Backup.",
                    ),
                    network => leads(network, "vrrp"),
                ),
                custom("reach", l("Both PCs reach the server.", "Beide PCs erreichen den Server."), users),
                custom(
                    "failover",
                    l(
                        "They still reach it when `g0/0` of R1 fails.",
                        "Sie erreichen ihn auch, wenn `g0/0` von R1 ausfällt.",
                    ),
                    network => users(without(network, "R1", "g0/0")),
                ),
                custom(
                    "check",
                    l("Look at the result with `show vrrp brief`.", "Sieh dir das Ergebnis mit `show vrrp brief` an."),
                    network =>
                        ["R1", "R2"].some(id => (network.executed.get(id) ?? []).some(line => /^show vrrp/.test(line))),
                ),
            ],
            hints: [
                l(
                    "VRRP is configured on the LAN interface: `interface g0/0`, then `vrrp 10 ip 192.168.1.1` on both routers.",
                    "VRRP wird auf dem LAN-Interface eingerichtet: `interface g0/0`, dann `vrrp 10 ip 192.168.1.1` auf beiden Routern.",
                ),
                l("Only R1 also needs `vrrp 10 priority 150`.", "Nur R1 braucht zusätzlich `vrrp 10 priority 150`."),
            ],
            solution: {
                commands: {
                    R1: [
                        "enable",
                        "configure terminal",
                        "interface g0/0",
                        "vrrp 10 ip 192.168.1.1",
                        "vrrp 10 priority 150",
                        "end",
                    ],
                    R2: [
                        "enable",
                        "configure terminal",
                        "interface g0/0",
                        "vrrp 10 ip 192.168.1.1",
                        "end",
                        "show vrrp brief",
                    ],
                },
            },
            focus: "R1",
            explain: l(
                "The PCs never notice a change of router: address and MAC of the gateway stay the same. The backup takes over after about three missed advertisements, which are sent every second.",
                "Die PCs merken vom Routerwechsel nichts: Adresse und MAC des Gateways bleiben gleich. Der Backup übernimmt nach etwa drei ausgebliebenen Advertisements, die jede Sekunde gesendet werden.",
            ),
        },
    },
    {
        kind: "exercise",
        id: "hsrp-preempt",
        title: l("HSRP with preemption", "HSRP mit Preemption"),
        summary: l(
            "Take over the active role, and keep taking it back.",
            "Die aktive Rolle übernehmen und sie immer wieder zurückholen.",
        ),
        exercise: {
            kind: "lab",
            scenario: l(
                "Here R2 is already the active HSRP router of group 1 (`192.168.1.1`), with the default priority. R1 has the faster uplink and should be active: give it priority 150 in the same group and make sure it takes the role now and again after every failure.",
                "Hier ist R2 schon der aktive HSRP-Router der Gruppe 1 (`192.168.1.1`), mit der Standardpriorität. R1 hat den schnelleren Uplink und soll aktiv sein: Gib ihm in derselben Gruppe die Priorität 150 und sorg dafür, dass er die Rolle jetzt und nach jedem Ausfall wieder übernimmt.",
            ),
            network: twoRouters(["interface g0/0", "standby 1 ip 192.168.1.1"]),
            goals: [
                custom("active", l("R1 is active and R2 is standby.", "R1 ist aktiv und R2 ist Standby."), network =>
                    leads(network, "standby"),
                ),
                custom(
                    "back",
                    l(
                        "After `g0/0` of R1 fails and returns, R1 is active again.",
                        "Fällt `g0/0` von R1 aus und kommt zurück, ist R1 wieder aktiv.",
                    ),
                    network => leads(restored(network, "R1", "g0/0"), "standby"),
                ),
                custom(
                    "keep",
                    l(
                        "The PCs reach the server, also while `g0/0` of R1 is down.",
                        "Die PCs erreichen den Server, auch während `g0/0` von R1 down ist.",
                    ),
                    network => users(network) && users(without(network, "R1", "g0/0")),
                ),
                ran(
                    "check",
                    l(
                        "Check the roles with `show standby brief` on R1.",
                        "Prüfe die Rollen mit `show standby brief` auf R1.",
                    ),
                    "R1",
                    /^show standby/,
                ),
            ],
            hints: [
                l(
                    "`show standby brief` on R2 shows the group. On R1: `interface g0/0`, `standby 1 ip 192.168.1.1`, `standby 1 priority 150`.",
                    "`show standby brief` auf R2 zeigt die Gruppe. Auf R1: `interface g0/0`, `standby 1 ip 192.168.1.1`, `standby 1 priority 150`.",
                ),
                l(
                    "A higher priority alone does not take the role from a running router: add `standby 1 preempt`.",
                    "Eine höhere Priorität allein nimmt einem laufenden Router die Rolle nicht ab: Ergänze `standby 1 preempt`.",
                ),
            ],
            solution: {
                commands: {
                    R1: [
                        "enable",
                        "configure terminal",
                        "interface g0/0",
                        "standby 1 ip 192.168.1.1",
                        "standby 1 priority 150",
                        "standby 1 preempt",
                        "end",
                        "show standby brief",
                    ],
                },
            },
            focus: "R1",
            explain: l(
                "HSRP does not preempt unless told to, so that a router that keeps restarting does not pull the role back and forth. With `preempt`, R1 takes over as soon as it is up and has the higher priority.",
                "HSRP übernimmt nur auf Anweisung, damit ein ständig neu startender Router die Rolle nicht hin und her zieht. Mit `preempt` übernimmt R1, sobald er läuft und die höhere Priorität hat.",
            ),
        },
    },
];

/* ── IPv6 on devices ──────────────────────────────────────────────────────────────────────── */

/** The interface is up with this global address (/64) and the link-local address. */
function has6(network: Network, device: string, name: string, address: string, linkLocal: string): boolean {
    return analyze6(network).interfaces.some(
        item =>
            item.device === device &&
            item.name === name &&
            item.up &&
            item.linkLocal === linkLocal &&
            item.addresses.some(entry => entry.address === address && entry.prefix === 64),
    );
}

const pings6 = (network: Network) => roundTrip6(network, "PC1", "2001:db8:2::80").ok;

/** The router has a static route that carries traffic for `address`. */
const staticTo = (network: Network, device: string, address: string) =>
    lookup6(analyze6(network).routes.get(device) ?? [], address)?.code === "S";

const V6_ADDRESSING: Scenario = {
    topology: {
        devices: [pc("PC1", 10, 30), router("R1", 50, 30), server("SRV", 90, 30, ROLE.fileServer)],
        links: [link("PC1", "eth0", "R1", "g0/0"), link("R1", "g0/1", "SRV", "eth0")],
    },
    hosts: { SRV: { ipv6: "2001:db8:2::80/64", gateway6: "fe80::1" } },
};

const V6_ROUTES: Scenario = {
    topology: {
        devices: [pc("PC1", 6, 30), router("R1", 34, 30), router("R2", 66, 30), server("SRV", 94, 30, ROLE.fileServer)],
        links: [link("PC1", "eth0", "R1", "g0/0"), link("R1", "g0/1", "R2", "g0/1"), link("R2", "g0/0", "SRV", "eth0")],
    },
    config: {
        R1: [
            "ipv6 unicast-routing",
            "interface g0/0",
            "ipv6 address 2001:db8:1::1/64",
            "ipv6 address fe80::1 link-local",
            "no shutdown",
            "interface g0/1",
            "ipv6 address 2001:db8:12::1/64",
            "ipv6 address fe80::1 link-local",
            "no shutdown",
        ],
        R2: [
            "ipv6 unicast-routing",
            "interface g0/0",
            "ipv6 address 2001:db8:2::1/64",
            "ipv6 address fe80::1 link-local",
            "no shutdown",
            "interface g0/1",
            "ipv6 address 2001:db8:12::2/64",
            "ipv6 address fe80::2 link-local",
            "no shutdown",
        ],
    },
    hosts: { SRV: { ipv6: "2001:db8:2::80/64", gateway6: "fe80::1" } },
};

export const IPV6_LEVELS: readonly LevelContent[] = [
    {
        kind: "lesson",
        id: "ipv6-config",
        title: l("IPv6 on routers", "IPv6 auf Routern"),
        summary: l(
            "Addresses, router advertisements and static routes.",
            "Adressen, Router Advertisements und statische Routen.",
        ),
        blocks: [
            {
                type: "p",
                text: l(
                    "On a router, `ipv6 unicast-routing` switches IPv6 routing on, and `ipv6 address` gives an interface its addresses. An interface has several at once: always a link-local one, usually also a global one.",
                    "Auf einem Router schaltet `ipv6 unicast-routing` das IPv6-Routing ein, und `ipv6 address` gibt einem Interface seine Adressen. Ein Interface hat mehrere zugleich: immer eine Link-Local-Adresse, meist auch eine globale.",
                ),
            },
            {
                type: "code",
                label: "R1(config)#",
                code: "ipv6 unicast-routing\ninterface g0/0\n ipv6 address 2001:db8:1::1/64\n ipv6 address fe80::1 link-local\n no shutdown",
            },
            {
                type: "p",
                text: l(
                    "Without a line for it, the router builds its link-local address from the MAC; `fe80::1` is easier to read. With routing on, the router sends **router advertisements**: hosts on the link take the /64 prefix, build their own address (SLAAC) and use the router's link-local address as their default gateway.",
                    "Ohne eigene Zeile bildet der Router seine Link-Local-Adresse aus der MAC; `fe80::1` liest sich leichter. Ist das Routing an, sendet der Router **Router Advertisements**: Hosts am Link übernehmen das /64-Präfix, bauen sich selbst eine Adresse (SLAAC) und nutzen die Link-Local-Adresse des Routers als Standard-Gateway.",
                ),
            },
            {
                type: "code",
                label: "R1# show ipv6 interface brief",
                code: "GigabitEthernet0/0     [up/up]\n    FE80::1\n    2001:DB8:1::1",
            },
            {
                type: "p",
                text: l(
                    "Static routes look like in IPv4: `ipv6 route <prefix>/<length> <next hop>`, and `::/0` is the default route. A link-local next hop also needs the outgoing interface, because `fe80::` addresses exist on every link: `ipv6 route ::/0 g0/1 fe80::2`.",
                    "Statische Routen sehen aus wie bei IPv4: `ipv6 route <Präfix>/<Länge> <Next Hop>`, und `::/0` ist die Default-Route. Ein Link-Local-Next-Hop braucht zusätzlich das Ausgangs-Interface, weil es `fe80::`-Adressen auf jedem Link gibt: `ipv6 route ::/0 g0/1 fe80::2`.",
                ),
            },
            {
                type: "table",
                head: [same("IPv4"), same("IPv6")],
                rows: [
                    [same("`ip address 10.0.0.1 255.255.255.0`"), same("`ipv6 address 2001:db8:1::1/64`")],
                    [same("`ip route`"), same("`ipv6 route`")],
                    [same("`show ip route`"), same("`show ipv6 route`")],
                    [same("ARP"), same("Neighbor Discovery (ICMPv6)")],
                ],
            },
        ],
        takeaways: [
            l(
                "`ipv6 unicast-routing` first: without it no routing and no advertisements.",
                "Zuerst `ipv6 unicast-routing`: ohne das kein Routing und keine Advertisements.",
            ),
            l(
                "Hosts get prefix and gateway from the router (SLAAC).",
                "Hosts bekommen Präfix und Gateway vom Router (SLAAC).",
            ),
            l("A link-local next hop needs the interface too.", "Ein Link-Local-Next-Hop braucht auch das Interface."),
        ],
    },
    {
        kind: "exercise",
        id: "ipv6-addressing",
        title: l("Address a router for IPv6", "Einen Router für IPv6 einrichten"),
        summary: l(
            "Two interfaces, one advertisement, a host that configures itself.",
            "Zwei Interfaces, ein Advertisement, ein Host, der sich selbst einrichtet.",
        ),
        exercise: {
            kind: "lab",
            scenario: l(
                "R1 is still empty. Give `g0/0` (to PC1) the address `2001:db8:1::1/64` and `g0/1` (to the server) `2001:db8:2::1/64`, both with the link-local address `fe80::1`. Switch IPv6 routing on so PC1 configures itself and reaches the server `2001:db8:2::80`.",
                "R1 ist noch leer. Gib `g0/0` (zu PC1) die Adresse `2001:db8:1::1/64` und `g0/1` (zum Server) `2001:db8:2::1/64`, beide mit der Link-Local-Adresse `fe80::1`. Schalte das IPv6-Routing ein, damit PC1 sich selbst einrichtet und den Server `2001:db8:2::80` erreicht.",
            ),
            network: V6_ADDRESSING,
            goals: [
                custom(
                    "lan",
                    l(
                        "`g0/0` is up with `2001:db8:1::1/64` and `fe80::1`.",
                        "`g0/0` ist up mit `2001:db8:1::1/64` und `fe80::1`.",
                    ),
                    network => has6(network, "R1", "GigabitEthernet0/0", "2001:db8:1::1", "fe80::1"),
                ),
                custom(
                    "servers",
                    l(
                        "`g0/1` is up with `2001:db8:2::1/64` and `fe80::1`.",
                        "`g0/1` ist up mit `2001:db8:2::1/64` und `fe80::1`.",
                    ),
                    network => has6(network, "R1", "GigabitEthernet0/1", "2001:db8:2::1", "fe80::1"),
                ),
                custom(
                    "slaac",
                    l(
                        "PC1 has built an address in `2001:db8:1::/64`.",
                        "PC1 hat sich eine Adresse in `2001:db8:1::/64` gebildet.",
                    ),
                    network => Boolean(analyze6(network).interfaces.find(item => item.device === "PC1")?.slaac),
                ),
                custom(
                    "reach",
                    l("PC1 reaches the server `2001:db8:2::80`.", "PC1 erreicht den Server `2001:db8:2::80`."),
                    pings6,
                ),
                ran(
                    "check",
                    l("Check with `show ipv6 interface brief`.", "Prüfe mit `show ipv6 interface brief`."),
                    "R1",
                    /^show ipv6 interface brief/,
                ),
            ],
            hints: [
                l(
                    "On each interface: `ipv6 address <address>/64`, `ipv6 address fe80::1 link-local` and `no shutdown`.",
                    "Auf jedem Interface: `ipv6 address <Adresse>/64`, `ipv6 address fe80::1 link-local` und `no shutdown`.",
                ),
                l(
                    "PC1 only gets an address after `ipv6 unicast-routing` in global configuration.",
                    "PC1 bekommt erst eine Adresse nach `ipv6 unicast-routing` in der globalen Konfiguration.",
                ),
            ],
            solution: {
                commands: {
                    R1: [
                        "enable",
                        "configure terminal",
                        "ipv6 unicast-routing",
                        "interface g0/0",
                        "ipv6 address 2001:db8:1::1/64",
                        "ipv6 address fe80::1 link-local",
                        "no shutdown",
                        "interface g0/1",
                        "ipv6 address 2001:db8:2::1/64",
                        "ipv6 address fe80::1 link-local",
                        "no shutdown",
                        "end",
                        "show ipv6 interface brief",
                    ],
                },
            },
            focus: "R1",
            explain: l(
                "`ipconfig` on PC1 shows an address that starts with the announced prefix, and `fe80::1` as gateway. Nobody typed anything on the PC, and there is no DHCP server: that is SLAAC.",
                "`ipconfig` auf PC1 zeigt eine Adresse, die mit dem angekündigten Präfix beginnt, und `fe80::1` als Gateway. Am PC hat niemand etwas getippt, und es gibt keinen DHCP-Server: Das ist SLAAC.",
            ),
        },
    },
    {
        kind: "exercise",
        id: "ipv6-static-routes",
        title: l("IPv6 static routes", "Statische IPv6-Routen"),
        summary: l("Two routers, a route there and a route back.", "Zwei Router, eine Route hin und eine zurück."),
        exercise: {
            kind: "lab",
            scenario: l(
                "R1 and R2 have their IPv6 addresses (link over `2001:db8:12::/64`, R1 is `::1`, R2 is `::2`), but each knows only its own networks. Add static routes so PC1 in `2001:db8:1::/64` reaches the server `2001:db8:2::80`.",
                "R1 und R2 haben ihre IPv6-Adressen (Leitung über `2001:db8:12::/64`, R1 ist `::1`, R2 ist `::2`), aber jeder kennt nur seine eigenen Netze. Füge statische Routen hinzu, damit PC1 in `2001:db8:1::/64` den Server `2001:db8:2::80` erreicht.",
            ),
            network: V6_ROUTES,
            goals: [
                custom(
                    "there",
                    l(
                        "R1 has a static route towards `2001:db8:2::/64`.",
                        "R1 hat eine statische Route zu `2001:db8:2::/64`.",
                    ),
                    network => staticTo(network, "R1", "2001:db8:2::80"),
                ),
                custom(
                    "back",
                    l(
                        "R2 has a static route towards `2001:db8:1::/64`.",
                        "R2 hat eine statische Route zu `2001:db8:1::/64`.",
                    ),
                    network => staticTo(network, "R2", "2001:db8:1::10"),
                ),
                custom(
                    "reach",
                    l("PC1 reaches the server `2001:db8:2::80`.", "PC1 erreicht den Server `2001:db8:2::80`."),
                    pings6,
                ),
                ran(
                    "check",
                    l("Look at a table with `show ipv6 route`.", "Sieh dir eine Tabelle mit `show ipv6 route` an."),
                    "R1",
                    /^show ipv6 route/,
                ),
            ],
            hints: [
                l(
                    "`ipv6 route <prefix>/64 <address of the other router on the link>`.",
                    "`ipv6 route <Präfix>/64 <Adresse des anderen Routers auf der Leitung>`.",
                ),
                l(
                    "On R1: `ipv6 route 2001:db8:2::/64 2001:db8:12::2`. On R2: `ipv6 route 2001:db8:1::/64 2001:db8:12::1`.",
                    "Auf R1: `ipv6 route 2001:db8:2::/64 2001:db8:12::2`. Auf R2: `ipv6 route 2001:db8:1::/64 2001:db8:12::1`.",
                ),
            ],
            solution: {
                commands: {
                    R1: [
                        "enable",
                        "configure terminal",
                        "ipv6 route 2001:db8:2::/64 2001:db8:12::2",
                        "end",
                        "show ipv6 route",
                    ],
                    R2: ["enable", "configure terminal", "ipv6 route ::/0 2001:db8:12::1", "end"],
                },
            },
            focus: "R1",
            explain: l(
                "R2 has only one way out, so a default route `::/0` is enough there. A precise route to `2001:db8:1::/64` is just as correct.",
                "R2 hat nur einen Weg nach draußen, deshalb reicht dort die Default-Route `::/0`. Eine genaue Route zu `2001:db8:1::/64` ist genauso richtig.",
            ),
        },
    },
];
