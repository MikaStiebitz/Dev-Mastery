import { BUNDLE_LEVELS, GATEWAY_LEVELS, IPV6_LEVELS } from "./advanced-links";
import { accessIn, addressed, configIs, custom, hasRoute, noPing, ospfFull, ospfPassive, pings, portUp, ran, stpRoot, trunking, vlanExists } from "./goals";
import { l, q, qm, same } from "./l";
import { ROLE } from "./roles";
import type { CourseContent } from "./types";
import { parseIp } from "~/lib/net/ip";
import { analyze } from "~/lib/net/sim";
import { l3switch, link, pc, router, server, switch2 } from "~/lib/net/scenario";

/**
 * Advanced: switching and routing. VLANs and trunks, routing between VLANs, spanning tree,
 * subnetting and VLSM, routing tables, static and default routes, OSPF, and IPv6 addressing.
 */

const VLAN_ACCESS = (vlan: number, ports: string) => [
    `interface range ${ports}`,
    "switchport mode access",
    `switchport access vlan ${vlan}`,
    "exit",
];

const ROAS = {
    topology: {
        devices: [router("R1", 50, 4), switch2("SW1", 50, 24), pc("PC1", 26, 46, "VLAN 10"), pc("PC2", 74, 46, "VLAN 20")],
        links: [link("R1", "g0/0", "SW1", "g0/1"), link("SW1", "fa0/1", "PC1", "eth0"), link("SW1", "fa0/2", "PC2", "eth0")],
    },
    config: {
        SW1: ["vlan 10", "name SALES", "vlan 20", "name TECH", "exit", ...VLAN_ACCESS(10, "fa0/1"), ...VLAN_ACCESS(20, "fa0/2"), "interface g0/1", "switchport mode trunk"],
    },
    hosts: {
        PC1: { ip: "192.168.10.10/24", gateway: "192.168.10.1" },
        PC2: { ip: "192.168.20.10/24", gateway: "192.168.20.1" },
    },
};

const TRIANGLE_ROUTERS = {
    topology: {
        devices: [
            router("R1", 50, 6),
            router("R2", 22, 34),
            router("R3", 78, 34),
            pc("PC1", 50, -16, "10.1.0.10"),
            pc("PC2", 6, 54, "10.2.0.10"),
            pc("PC3", 94, 54, "10.3.0.10"),
        ],
        links: [
            link("R1", "g0/1", "R2", "g0/1"),
            link("R1", "g0/2", "R3", "g0/1"),
            link("R2", "g0/2", "R3", "g0/2"),
            link("R1", "g0/0", "PC1", "eth0"),
            link("R2", "g0/0", "PC2", "eth0"),
            link("R3", "g0/0", "PC3", "eth0"),
        ],
    },
    config: {
        R1: ["interface g0/0", "ip address 10.1.0.1 255.255.255.0", "no shutdown", "interface g0/1", "ip address 10.0.12.1 255.255.255.252", "no shutdown", "interface g0/2", "ip address 10.0.13.1 255.255.255.252", "no shutdown"],
        R2: ["interface g0/0", "ip address 10.2.0.1 255.255.255.0", "no shutdown", "interface g0/1", "ip address 10.0.12.2 255.255.255.252", "no shutdown", "interface g0/2", "ip address 10.0.23.1 255.255.255.252", "no shutdown"],
        R3: ["interface g0/0", "ip address 10.3.0.1 255.255.255.0", "no shutdown", "interface g0/1", "ip address 10.0.13.2 255.255.255.252", "no shutdown", "interface g0/2", "ip address 10.0.23.2 255.255.255.252", "no shutdown"],
    },
    hosts: {
        PC1: { ip: "10.1.0.10/24", gateway: "10.1.0.1" },
        PC2: { ip: "10.2.0.10/24", gateway: "10.2.0.1" },
        PC3: { ip: "10.3.0.10/24", gateway: "10.3.0.1" },
    },
};

const OSPF = (id: string) => ["router ospf 1", `router-id ${id}`, "network 10.0.0.0 0.255.255.255 area 0", "passive-interface g0/0", "end"];

export const ADVANCED: CourseContent = {
    id: "advanced",
    tier: "advanced",
    title: l("Switching and routing", "Switching und Routing"),
    description: l(
        "VLANs and trunks, routing between VLANs, spanning tree and link aggregation, subnetting and VLSM, static routes, OSPF, gateway redundancy, and IPv6 up to addresses and routes on devices.",
        "VLANs und Trunks, Routing zwischen VLANs, Spanning Tree und Link-Aggregation, Subnetting und VLSM, statische Routen, OSPF, Gateway-Redundanz und IPv6 bis zu Adressen und Routen auf Geräten.",
    ),
    levels: [
        {
            kind: "lesson",
            id: "vlans",
            title: l("VLANs", "VLANs"),
            summary: l("Several separate networks on one switch.", "Mehrere getrennte Netze auf einem Switch."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A switch puts everything into one broadcast domain: every ARP request reaches every PC. In a building with sales, engineering, phones and guests that is noisy and unsafe. A **VLAN** (virtual LAN) splits one switch into several logical switches. Frames never cross from one VLAN to another on their own.",
                        "Ein Switch steckt alles in eine Broadcast-Domäne: Jede ARP-Anfrage erreicht jeden PC. In einem Gebäude mit Vertrieb, Technik, Telefonen und Gästen ist das laut und unsicher. Ein **VLAN** (virtuelles LAN) teilt einen Switch in mehrere logische Switches. Frames wechseln nie von selbst von einem VLAN ins andere.",
                    ),
                },
                {
                    type: "code",
                    label: "SW1(config)#",
                    code: "vlan 10\n name SALES\nvlan 20\n name TECH\ninterface range fa0/1 - 2\n switchport mode access\n switchport access vlan 10",
                },
                {
                    type: "p",
                    text: l(
                        "A port in **access mode** belongs to exactly one VLAN; the PC behind it knows nothing about VLANs. Every port starts in VLAN 1. Each VLAN is normally its own IP subnet, so VLAN 10 might be 192.168.10.0/24 and VLAN 20 192.168.20.0/24.",
                        "Ein Port im **Access-Modus** gehört genau einem VLAN; der PC dahinter weiß nichts von VLANs. Jeder Port startet in VLAN 1. Jedes VLAN ist normalerweise sein eigenes IP-Subnetz, also etwa VLAN 10 192.168.10.0/24 und VLAN 20 192.168.20.0/24.",
                    ),
                },
                {
                    type: "code",
                    label: "SW1#",
                    code: "SW1# show vlan brief\n\nVLAN Name                             Status    Ports\n---- -------------------------------- --------- -------------------------------\n1    default                          active    Fa0/3, Fa0/4, Fa0/5, ...\n10   SALES                            active    Fa0/1, Fa0/2\n20   TECH                             active",
                },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "Putting a port into a VLAN that does not exist yet makes the switch create it, but with a generic name. Create and name VLANs first, then assign ports.",
                        "Einen Port einem VLAN zuzuweisen, das es noch nicht gibt, lässt den Switch es anlegen, aber mit einem nichtssagenden Namen. Erst VLANs anlegen und benennen, dann Ports zuweisen.",
                    ),
                },
            ],
            takeaways: [
                l("A VLAN is a separate broadcast domain on the same switch.", "Ein VLAN ist eine eigene Broadcast-Domäne auf demselben Switch."),
                l("Access ports belong to one VLAN: `switchport access vlan 10`.", "Access-Ports gehören zu einem VLAN: `switchport access vlan 10`."),
                l("One VLAN, one subnet. Check with `show vlan brief`.", "Ein VLAN, ein Subnetz. Prüfen mit `show vlan brief`."),
            ],
        },
        {
            kind: "exercise",
            id: "create-vlans",
            title: l("Split the switch", "Teile den Switch"),
            summary: l("Two VLANs, four ports, and proof that they are separate.", "Zwei VLANs, vier Ports und der Beweis, dass sie getrennt sind."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "Four PCs share one switch and one subnet, so everyone reaches everyone. Create VLAN 10 `SALES` for PC1 and PC2 (`fa0/1–2`) and VLAN 20 `TECH` for PC3 and PC4 (`fa0/3–4`).",
                    "Vier PCs teilen sich einen Switch und ein Subnetz, also erreicht jeder jeden. Lege VLAN 10 `SALES` für PC1 und PC2 (`fa0/1–2`) und VLAN 20 `TECH` für PC3 und PC4 (`fa0/3–4`) an.",
                ),
                network: {
                    topology: {
                        devices: [switch2("SW1", 50, 6), pc("PC1", 14, 34, ROLE.sales), pc("PC2", 38, 34, ROLE.sales), pc("PC3", 62, 34, ROLE.tech), pc("PC4", 86, 34, ROLE.tech)],
                        links: [link("SW1", "fa0/1", "PC1", "eth0"), link("SW1", "fa0/2", "PC2", "eth0"), link("SW1", "fa0/3", "PC3", "eth0"), link("SW1", "fa0/4", "PC4", "eth0")],
                    },
                    hosts: {
                        PC1: { ip: "192.168.1.11/24" },
                        PC2: { ip: "192.168.1.12/24" },
                        PC3: { ip: "192.168.1.13/24" },
                        PC4: { ip: "192.168.1.14/24" },
                    },
                },
                goals: [
                    vlanExists("v10", l("VLAN 10 exists and is named `SALES`.", "VLAN 10 existiert und heißt `SALES`."), "SW1", 10, "SALES"),
                    vlanExists("v20", l("VLAN 20 exists and is named `TECH`.", "VLAN 20 existiert und heißt `TECH`."), "SW1", 20, "TECH"),
                    accessIn("p10", l("`fa0/1` and `fa0/2` are access ports in VLAN 10.", "`fa0/1` und `fa0/2` sind Access-Ports in VLAN 10."), "SW1", ["fa0/1", "fa0/2"], 10),
                    accessIn("p20", l("`fa0/3` and `fa0/4` are access ports in VLAN 20.", "`fa0/3` und `fa0/4` sind Access-Ports in VLAN 20."), "SW1", ["fa0/3", "fa0/4"], 20),
                    pings("same", l("PC1 still reaches PC2.", "PC1 erreicht weiterhin PC2."), "PC1", "PC2"),
                    noPing("apart", l("PC1 no longer reaches PC3.", "PC1 erreicht PC3 nicht mehr."), "PC1", "PC3"),
                ],
                hints: [
                    l("`vlan 10`, then `name SALES`. Same for 20.", "`vlan 10`, dann `name SALES`. Genauso für 20."),
                    l("`interface range fa0/1 - 2`, `switchport mode access`, `switchport access vlan 10`. Then the same for `fa0/3 - 4` and VLAN 20.", "`interface range fa0/1 - 2`, `switchport mode access`, `switchport access vlan 10`. Dann dasselbe für `fa0/3 - 4` und VLAN 20."),
                ],
                solution: {
                    commands: {
                        SW1: ["enable", "configure terminal", "vlan 10", "name SALES", "vlan 20", "name TECH", "exit", ...VLAN_ACCESS(10, "fa0/1 - 2"), ...VLAN_ACCESS(20, "fa0/3 - 4"), "end", "show vlan brief"],
                    },
                },
                focus: "SW1",
                explain: l(
                    "PC1 and PC3 still have addresses in the same subnet, but the switch no longer carries frames between their VLANs: the ARP request of PC1 never reaches PC3. Separation happens on layer 2, below IP.",
                    "PC1 und PC3 haben noch Adressen im selben Subnetz, aber der Switch trägt keine Frames mehr zwischen ihren VLANs: Die ARP-Anfrage von PC1 erreicht PC3 nie. Die Trennung passiert auf Schicht 2, unterhalb von IP.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "trunks",
            title: l("Trunks and 802.1Q", "Trunks und 802.1Q"),
            summary: l("Carrying many VLANs over one cable between switches.", "Viele VLANs über ein Kabel zwischen Switches tragen."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "When VLAN 10 lives on two switches, the link between them must carry VLAN 10, and VLAN 20, and more. A **trunk** does this: it adds a 4-byte **802.1Q tag** with the VLAN number to each frame, and the other switch reads it and removes it.",
                        "Wenn VLAN 10 auf zwei Switches lebt, muss die Leitung dazwischen VLAN 10 tragen, und VLAN 20, und mehr. Ein **Trunk** macht das: Er fügt jedem Frame ein 4 Byte langes **802.1Q-Tag** mit der VLAN-Nummer hinzu, und der andere Switch liest es und entfernt es.",
                    ),
                },
                {
                    type: "code",
                    label: "SW1(config)#",
                    code: "interface g0/1\n switchport mode trunk\n switchport trunk allowed vlan 10,20\n\nSW1# show interfaces trunk\nPort        Mode         Encapsulation  Status        Native vlan\nGi0/1       on           802.1q         trunking      1",
                },
                {
                    type: "list",
                    items: [
                        l("The **native VLAN** (1 by default) travels untagged. Both ends must agree, or traffic leaks between VLANs.", "Das **Native VLAN** (standardmäßig 1) läuft ungetaggt. Beide Enden müssen übereinstimmen, sonst sickert Verkehr zwischen VLANs durch."),
                        l("The **allowed list** limits which VLANs cross. A VLAN missing there is the classic \"works on one switch, not across\" fault.", "Die **Allowed-Liste** begrenzt, welche VLANs hinüber dürfen. Ein VLAN, das dort fehlt, ist der klassische Fehler \"geht auf einem Switch, aber nicht hinüber\"."),
                        l("**DTP** negotiates trunks: two ports left on `dynamic auto` stay access ports. Set `switchport mode trunk` on at least one side; best on both, with `switchport nonegotiate`.", "**DTP** handelt Trunks aus: Zwei Ports auf `dynamic auto` bleiben Access-Ports. Setz `switchport mode trunk` auf mindestens einer Seite; am besten auf beiden, mit `switchport nonegotiate`."),
                    ],
                },
                {
                    type: "callout",
                    tone: "note",
                    text: l(
                        "The VLAN must also exist on every switch it passes. A trunk carries only VLANs that the switch knows.",
                        "Das VLAN muss außerdem auf jedem Switch existieren, den es durchquert. Ein Trunk trägt nur VLANs, die der Switch kennt.",
                    ),
                },
            ],
            takeaways: [
                l("Trunks tag frames with 802.1Q; access ports do not.", "Trunks taggen Frames mit 802.1Q; Access-Ports nicht."),
                l("Native VLAN untagged and equal on both ends; allowed list complete.", "Native VLAN ungetaggt und auf beiden Seiten gleich; Allowed-Liste vollständig."),
                l("Two `dynamic auto` ports never form a trunk.", "Zwei `dynamic auto`-Ports bilden nie einen Trunk."),
            ],
        },
        {
            kind: "exercise",
            id: "trunk-link",
            title: l("Connect two switches", "Zwei Switches verbinden"),
            summary: l("Make the uplink a trunk so both VLANs reach the other side.", "Mach die Verbindung zum Trunk, damit beide VLANs auf die andere Seite kommen."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "VLANs 10 and 20 exist on both switches and the PCs sit in the right VLANs, but the link between SW1 and SW2 negotiated itself into an access port. Make it a trunk that carries only VLANs 10 and 20.",
                    "VLAN 10 und 20 gibt es auf beiden Switches, und die PCs stecken in den richtigen VLANs, aber die Verbindung zwischen SW1 und SW2 hat sich zum Access-Port ausgehandelt. Mach daraus einen Trunk, der nur VLAN 10 und 20 trägt.",
                ),
                network: {
                    topology: {
                        devices: [switch2("SW1", 28, 8), switch2("SW2", 72, 8), pc("PC1", 14, 34, "VLAN 10"), pc("PC2", 38, 34, "VLAN 20"), pc("PC3", 62, 34, "VLAN 10"), pc("PC4", 86, 34, "VLAN 20")],
                        links: [
                            link("SW1", "g0/1", "SW2", "g0/1"),
                            link("SW1", "fa0/1", "PC1", "eth0"),
                            link("SW1", "fa0/2", "PC2", "eth0"),
                            link("SW2", "fa0/1", "PC3", "eth0"),
                            link("SW2", "fa0/2", "PC4", "eth0"),
                        ],
                    },
                    config: {
                        SW1: ["vlan 10", "name SALES", "vlan 20", "name TECH", "exit", ...VLAN_ACCESS(10, "fa0/1"), ...VLAN_ACCESS(20, "fa0/2")],
                        SW2: ["vlan 10", "name SALES", "vlan 20", "name TECH", "exit", ...VLAN_ACCESS(10, "fa0/1"), ...VLAN_ACCESS(20, "fa0/2")],
                    },
                    hosts: {
                        PC1: { ip: "192.168.10.11/24" },
                        PC2: { ip: "192.168.20.12/24" },
                        PC3: { ip: "192.168.10.13/24" },
                        PC4: { ip: "192.168.20.14/24" },
                    },
                },
                goals: [
                    trunking("trunk", l("`g0/1` on SW1 is trunking.", "`g0/1` an SW1 ist ein Trunk."), "SW1", "g0/1"),
                    configIs("allowed", l("SW1's trunk allows exactly VLANs 10 and 20.", "Der Trunk an SW1 erlaubt genau VLAN 10 und 20."), "SW1", config => JSON.stringify(config.interfaces["GigabitEthernet0/1"]?.allowed) === "[10,20]"),
                    pings("v10", l("PC1 reaches PC3 (VLAN 10).", "PC1 erreicht PC3 (VLAN 10)."), "PC1", "PC3"),
                    pings("v20", l("PC2 reaches PC4 (VLAN 20).", "PC2 erreicht PC4 (VLAN 20)."), "PC2", "PC4"),
                ],
                hints: [
                    l("On SW1: `show interfaces trunk` shows nothing yet. Configure `interface g0/1`.", "Auf SW1: `show interfaces trunk` zeigt noch nichts. Konfiguriere `interface g0/1`."),
                    l("`switchport mode trunk` and `switchport trunk allowed vlan 10,20`. SW2 follows through DTP, but setting it there too is cleaner.", "`switchport mode trunk` und `switchport trunk allowed vlan 10,20`. SW2 zieht per DTP nach, aber es dort auch zu setzen ist sauberer."),
                ],
                solution: {
                    commands: {
                        SW1: ["enable", "configure terminal", "interface g0/1", "switchport mode trunk", "switchport trunk allowed vlan 10,20", "end", "show interfaces trunk"],
                        SW2: ["enable", "configure terminal", "interface g0/1", "switchport mode trunk", "switchport trunk allowed vlan 10,20", "end"],
                    },
                },
                focus: "SW1",
                explain: l(
                    "SW2's port was `dynamic auto`: it waits to be asked. Once SW1 says \"trunk\", DTP turns SW2's side into a trunk too. The allowed list keeps VLAN 1 and any future VLAN off this link until someone adds them on purpose.",
                    "Der Port von SW2 stand auf `dynamic auto`: Er wartet, bis er gefragt wird. Sobald SW1 \"Trunk\" sagt, macht DTP auch die Seite von SW2 zum Trunk. Die Allowed-Liste hält VLAN 1 und jedes künftige VLAN von dieser Leitung fern, bis jemand sie bewusst hinzufügt.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "inter-vlan",
            title: l("Routing between VLANs", "Routing zwischen VLANs"),
            summary: l("Router on a stick, and layer-3 switches with SVIs.", "Router on a Stick und Layer-3-Switches mit SVIs."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "VLANs separate on layer 2. To let VLAN 10 talk to VLAN 20 on purpose, a router must forward between their subnets, just like between any two networks. Each VLAN needs a gateway address on that router.",
                        "VLANs trennen auf Schicht 2. Damit VLAN 10 gezielt mit VLAN 20 reden kann, muss ein Router zwischen ihren Subnetzen weiterleiten, wie zwischen zwei beliebigen Netzen. Jedes VLAN braucht dafür eine Gateway-Adresse auf diesem Router.",
                    ),
                },
                { type: "topology", network: ROAS, caption: l("Router on a stick: one cable, a trunk, one subinterface per VLAN.", "Router on a Stick: ein Kabel, ein Trunk, ein Subinterface pro VLAN.") },
                { type: "h", text: l("Router on a stick", "Router on a Stick") },
                {
                    type: "code",
                    label: "R1(config)#",
                    code: "interface g0/0\n no shutdown\ninterface g0/0.10\n encapsulation dot1Q 10\n ip address 192.168.10.1 255.255.255.0\ninterface g0/0.20\n encapsulation dot1Q 20\n ip address 192.168.20.1 255.255.255.0",
                },
                {
                    type: "p",
                    text: l(
                        "The physical port only needs `no shutdown`. Each **subinterface** gets a VLAN tag and the gateway address of that VLAN. The switch port towards the router must be a trunk.",
                        "Der physische Port braucht nur `no shutdown`. Jedes **Subinterface** bekommt ein VLAN-Tag und die Gateway-Adresse dieses VLANs. Der Switch-Port zum Router muss ein Trunk sein.",
                    ),
                },
                { type: "h", text: l("Layer-3 switch", "Layer-3-Switch") },
                {
                    type: "code",
                    label: "CORE(config)#",
                    code: "ip routing\ninterface vlan 10\n ip address 192.168.10.1 255.255.255.0\n no shutdown\ninterface vlan 20\n ip address 192.168.20.1 255.255.255.0\n no shutdown",
                },
                {
                    type: "p",
                    text: l(
                        "A layer-3 switch routes in hardware. Each VLAN gets a virtual interface, the **SVI** (`interface vlan 10`). `ip routing` turns routing on; without it the switch has addresses but forwards nothing between them. An SVI is only up while its VLAN has at least one active port.",
                        "Ein Layer-3-Switch routet in Hardware. Jedes VLAN bekommt ein virtuelles Interface, das **SVI** (`interface vlan 10`). `ip routing` schaltet das Routing ein; ohne das hat der Switch Adressen, leitet aber nichts zwischen ihnen weiter. Ein SVI ist nur aktiv, solange sein VLAN mindestens einen aktiven Port hat.",
                    ),
                },
            ],
            takeaways: [
                l("Each VLAN needs a gateway; a router or layer-3 switch forwards between them.", "Jedes VLAN braucht ein Gateway; ein Router oder Layer-3-Switch leitet zwischen ihnen weiter."),
                l("Router on a stick: trunk + `encapsulation dot1Q` subinterfaces.", "Router on a Stick: Trunk + Subinterfaces mit `encapsulation dot1Q`."),
                l("Layer-3 switch: SVIs + `ip routing`.", "Layer-3-Switch: SVIs + `ip routing`."),
            ],
        },
        {
            kind: "exercise",
            id: "router-on-a-stick",
            title: l("Router on a stick", "Router on a Stick"),
            summary: l("Two subinterfaces, one cable, two VLANs talking.", "Zwei Subinterfaces, ein Kabel, zwei VLANs im Gespräch."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "The switch is ready: VLAN 10 and 20, access ports, a trunk to the router. Now set up R1 so that each VLAN has its gateway (`.1`) and PC1 in VLAN 10 reaches PC2 in VLAN 20.",
                    "Der Switch ist fertig: VLAN 10 und 20, Access-Ports, ein Trunk zum Router. Richte jetzt R1 so ein, dass jedes VLAN sein Gateway (`.1`) hat und PC1 in VLAN 10 PC2 in VLAN 20 erreicht.",
                ),
                network: ROAS,
                goals: [
                    portUp("parent", l("`g0/0` on R1 is up (the parent port needs no address).", "`g0/0` an R1 ist aktiv (der Hauptport braucht keine Adresse)."), "R1", "g0/0"),
                    addressed("sub10", l("`g0/0.10` has `192.168.10.1/24`.", "`g0/0.10` hat `192.168.10.1/24`."), "R1", "g0/0.10", "192.168.10.1/24"),
                    addressed("sub20", l("`g0/0.20` has `192.168.20.1/24`.", "`g0/0.20` hat `192.168.20.1/24`."), "R1", "g0/0.20", "192.168.20.1/24"),
                    pings("across", l("PC1 reaches PC2.", "PC1 erreicht PC2."), "PC1", "PC2"),
                ],
                hints: [
                    l("`interface g0/0` needs `no shutdown`, but no address.", "`interface g0/0` braucht `no shutdown`, aber keine Adresse."),
                    l("`interface g0/0.10`, `encapsulation dot1Q 10`, `ip address 192.168.10.1 255.255.255.0`. Then `.20` the same way.", "`interface g0/0.10`, `encapsulation dot1Q 10`, `ip address 192.168.10.1 255.255.255.0`. Dann `.20` genauso."),
                ],
                solution: {
                    commands: {
                        R1: [
                            "enable",
                            "configure terminal",
                            "interface g0/0",
                            "no shutdown",
                            "interface g0/0.10",
                            "encapsulation dot1Q 10",
                            "ip address 192.168.10.1 255.255.255.0",
                            "interface g0/0.20",
                            "encapsulation dot1Q 20",
                            "ip address 192.168.20.1 255.255.255.0",
                            "end",
                            "show ip route",
                        ],
                    },
                },
                focus: "R1",
                explain: l(
                    "`show ip route` lists both VLAN subnets as connected (C). A packet from PC1 goes up the trunk tagged 10, the router routes it to `.20` and sends it back down tagged 20. One cable carries both directions of both VLANs, which is also its limit: it is the bottleneck.",
                    "`show ip route` zeigt beide VLAN-Subnetze als direkt verbunden (C). Ein Paket von PC1 geht mit Tag 10 den Trunk hoch, der Router routet es zu `.20` und schickt es mit Tag 20 wieder hinunter. Ein Kabel trägt beide Richtungen beider VLANs, und genau das ist seine Grenze: Es ist der Flaschenhals.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "l3-switch-svi",
            title: l("Route on the switch", "Auf dem Switch routen"),
            summary: l("SVIs and `ip routing` on a layer-3 switch.", "SVIs und `ip routing` auf einem Layer-3-Switch."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "The core switch already has VLAN 10 and 20 with a PC in each. Give each VLAN a gateway on the switch itself (`192.168.10.1` and `192.168.20.1`) and turn routing on.",
                    "Der Core-Switch hat bereits VLAN 10 und 20 mit je einem PC. Gib jedem VLAN ein Gateway auf dem Switch selbst (`192.168.10.1` und `192.168.20.1`) und schalte das Routing ein.",
                ),
                network: {
                    topology: {
                        devices: [l3switch("CORE", 50, 6), pc("PC1", 26, 32, "VLAN 10"), pc("PC2", 74, 32, "VLAN 20")],
                        links: [link("CORE", "g0/1", "PC1", "eth0"), link("CORE", "g0/2", "PC2", "eth0")],
                    },
                    config: { CORE: ["vlan 10", "name SALES", "vlan 20", "name TECH", "exit", ...VLAN_ACCESS(10, "g0/1"), ...VLAN_ACCESS(20, "g0/2")] },
                    hosts: { PC1: { ip: "192.168.10.10/24", gateway: "192.168.10.1" }, PC2: { ip: "192.168.20.10/24", gateway: "192.168.20.1" } },
                },
                goals: [
                    addressed("svi10", l("`interface vlan 10` is up with `192.168.10.1/24`.", "`interface vlan 10` ist aktiv mit `192.168.10.1/24`."), "CORE", "vlan10", "192.168.10.1/24"),
                    addressed("svi20", l("`interface vlan 20` is up with `192.168.20.1/24`.", "`interface vlan 20` ist aktiv mit `192.168.20.1/24`."), "CORE", "vlan20", "192.168.20.1/24"),
                    configIs("routing", l("IP routing is on.", "IP-Routing ist eingeschaltet."), "CORE", config => config.ipRouting),
                    pings("across", l("PC1 reaches PC2.", "PC1 erreicht PC2."), "PC1", "PC2"),
                ],
                hints: [
                    l("`interface vlan 10`, `ip address …`, `no shutdown`. Same for 20.", "`interface vlan 10`, `ip address …`, `no shutdown`. Genauso für 20."),
                    l("Both gateways answer pings now, but PC1 still cannot reach PC2: `ip routing` in global configuration.", "Beide Gateways antworten jetzt auf Pings, aber PC1 erreicht PC2 noch nicht: `ip routing` in der globalen Konfiguration."),
                ],
                solution: {
                    commands: {
                        CORE: [
                            "enable",
                            "configure terminal",
                            "interface vlan 10",
                            "ip address 192.168.10.1 255.255.255.0",
                            "no shutdown",
                            "interface vlan 20",
                            "ip address 192.168.20.1 255.255.255.0",
                            "no shutdown",
                            "exit",
                            "ip routing",
                            "end",
                        ],
                    },
                },
                focus: "CORE",
                explain: l(
                    "Without `ip routing` each SVI is just a management address. With it, the switch builds a routing table like a router. In campus networks this is the usual design: access switches with VLANs, a layer-3 core that routes between them.",
                    "Ohne `ip routing` ist jedes SVI nur eine Verwaltungsadresse. Mit wird der Switch zum Router mit eigener Routing-Tabelle. In Campus-Netzen ist das der übliche Aufbau: Access-Switches mit VLANs, ein Layer-3-Core, der zwischen ihnen routet.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "stp",
            title: l("Spanning tree", "Spanning Tree"),
            summary: l("Redundant links without loops: root bridge, root ports, blocked ports.", "Redundante Leitungen ohne Schleifen: Root Bridge, Root Ports, blockierte Ports."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Two links between switches are good for redundancy and deadly for Ethernet: a broadcast circles forever, multiplying until the network melts (a **broadcast storm**). The **Spanning Tree Protocol** (STP) finds loops and blocks just enough ports to leave a tree.",
                        "Zwei Leitungen zwischen Switches sind gut für Redundanz und tödlich für Ethernet: Ein Broadcast kreist ewig und vervielfacht sich, bis das Netz zusammenbricht (ein **Broadcast-Sturm**). Das **Spanning Tree Protocol** (STP) findet Schleifen und blockiert genau so viele Ports, dass ein Baum übrig bleibt.",
                    ),
                },
                {
                    type: "list",
                    ordered: true,
                    items: [
                        l("**Root bridge**: the switch with the lowest bridge ID wins. The ID is priority (default 32768 + VLAN number) then MAC address.", "**Root Bridge**: Der Switch mit der niedrigsten Bridge-ID gewinnt. Die ID ist Priorität (Standard 32768 + VLAN-Nummer), dann MAC-Adresse."),
                        l("**Root port**: every other switch picks its port with the lowest total cost to the root. Costs: 19 for FastEthernet, 4 for GigabitEthernet.", "**Root Port**: Jeder andere Switch wählt seinen Port mit den niedrigsten Gesamtkosten zur Root. Kosten: 19 für FastEthernet, 4 für GigabitEthernet."),
                        l("**Designated port**: on every link, the side closer to the root forwards. All ports of the root are designated.", "**Designated Port**: Auf jeder Leitung leitet die Seite näher an der Root weiter. Alle Ports der Root sind designated."),
                        l("Everything else **blocks**. Ties are broken by the lower bridge ID, then the lower port ID.", "Alles andere **blockiert**. Gleichstand entscheidet die niedrigere Bridge-ID, dann die niedrigere Port-ID."),
                    ],
                },
                {
                    type: "code",
                    label: "SW2#",
                    code: "SW2# show spanning-tree vlan 1\nVLAN0001\n  Root ID    Priority    32769\n             Address     0001.0000.0001\n             This bridge is the root\n\nInterface        Role Sts Cost      Prio.Nbr Type\n---------------- ---- --- --------- -------- ------\nGi0/1            Desg FWD 4         128.25   P2p\nGi0/2            Desg FWD 4         128.26   P2p",
                },
                {
                    type: "p",
                    text: l(
                        "Leaving the election to chance is bad design: often the oldest switch wins, because old MAC addresses tend to be lower. Make your core switch the root on purpose: `spanning-tree vlan 1 root primary` or `spanning-tree vlan 1 priority 4096`.",
                        "Die Wahl dem Zufall zu überlassen ist schlechtes Design: Oft gewinnt der älteste Switch, weil alte MAC-Adressen meist niedriger sind. Mach deinen Core-Switch bewusst zur Root: `spanning-tree vlan 1 root primary` oder `spanning-tree vlan 1 priority 4096`.",
                    ),
                },
                {
                    type: "callout",
                    tone: "tip",
                    title: l("PortFast and BPDU guard", "PortFast und BPDU Guard"),
                    text: l(
                        "Ports to PCs need no loop check: `spanning-tree portfast` brings them up at once. `spanning-tree bpduguard enable` shuts such a port down (err-disabled) when someone plugs a switch into it.",
                        "Ports zu PCs brauchen keine Schleifenprüfung: `spanning-tree portfast` bringt sie sofort hoch. `spanning-tree bpduguard enable` schaltet so einen Port ab (err-disabled), wenn jemand einen Switch daran ansteckt.",
                    ),
                },
            ],
            takeaways: [
                l("Lowest bridge ID (priority, then MAC) is root.", "Die niedrigste Bridge-ID (Priorität, dann MAC) ist Root."),
                l("Root port = cheapest way to the root; costs Fa 19, Gi 4.", "Root Port = günstigster Weg zur Root; Kosten Fa 19, Gi 4."),
                l("Set the root yourself; use PortFast and BPDU guard on PC ports.", "Bestimme die Root selbst; nutze PortFast und BPDU Guard auf PC-Ports."),
            ],
        },
        {
            kind: "exercise",
            id: "stp-read",
            title: l("Read the tree", "Lies den Baum", "title: the spanning tree of a switched network"),
            summary: l("Find the root, the root ports and the blocked port.", "Finde Root, Root Ports und den blockierten Port."),
            exercise: {
                kind: "stp",
                scenario: l(
                    "Three switches in a triangle, all with default priority. One link is FastEthernet, the others are GigabitEthernet. Work out what spanning tree decides for VLAN 1.",
                    "Drei Switches im Dreieck, alle mit Standardpriorität. Eine Leitung ist FastEthernet, die anderen sind GigabitEthernet. Bestimme, was Spanning Tree für VLAN 1 entscheidet.",
                ),
                network: {
                    topology: {
                        devices: [switch2("SW1", 20, 36, { mac: "0001.0000.0003" }), switch2("SW2", 50, 4, { mac: "0001.0000.0001" }), switch2("SW3", 80, 36, { mac: "0001.0000.0002" })],
                        links: [link("SW1", "fa0/24", "SW2", "fa0/24"), link("SW2", "g0/1", "SW3", "g0/1"), link("SW1", "g0/2", "SW3", "g0/2")],
                    },
                },
                vlan: 1,
                explain: l(
                    "All priorities are 32769, so the lowest MAC wins: SW2 is root. SW3 reaches it directly over Gigabit (cost 4). SW1's direct link is FastEthernet (19), but the way over SW3 costs only 4 + 4 = 8, so SW1's root port is `Gi0/2`. On the FastEthernet link SW2's side is designated (it is the root), so SW1's `Fa0/24` blocks.",
                    "Alle Prioritäten sind 32769, also gewinnt die niedrigste MAC: SW2 ist Root. SW3 erreicht sie direkt über Gigabit (Kosten 4). Die direkte Leitung von SW1 ist FastEthernet (19), aber der Weg über SW3 kostet nur 4 + 4 = 8, also ist der Root Port von SW1 `Gi0/2`. Auf der FastEthernet-Leitung ist die Seite von SW2 designated (sie ist die Root), also blockiert `Fa0/24` an SW1.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "stp-tune",
            title: l("Choose the root", "Wähle die Root"),
            summary: l("Make the core switch root and speed up the PC port.", "Mach den Core-Switch zur Root und beschleunige den PC-Port."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "SW1 is the core switch, but the oldest access switch won the root election. Make SW1 the root bridge for VLAN 1 and set its PC port `fa0/1` to PortFast.",
                    "SW1 ist der Core-Switch, aber der älteste Access-Switch hat die Root-Wahl gewonnen. Mach SW1 zur Root Bridge für VLAN 1 und setz seinen PC-Port `fa0/1` auf PortFast.",
                ),
                network: {
                    topology: {
                        devices: [
                            switch2("SW1", 50, 4, { mac: "0001.0000.0009", label: ROLE.core }),
                            switch2("SW2", 22, 30, { mac: "0001.0000.0001" }),
                            switch2("SW3", 78, 30, { mac: "0001.0000.0005" }),
                            pc("PC1", 50, -18),
                            pc("PC2", 22, 52),
                        ],
                        links: [link("SW1", "g0/1", "SW2", "g0/1"), link("SW1", "g0/2", "SW3", "g0/1"), link("SW2", "g0/2", "SW3", "g0/2"), link("SW1", "fa0/1", "PC1", "eth0"), link("SW2", "fa0/1", "PC2", "eth0")],
                    },
                    hosts: { PC1: { ip: "10.0.0.11/24" }, PC2: { ip: "10.0.0.12/24" } },
                },
                goals: [
                    stpRoot("root", l("SW1 is the root bridge for VLAN 1.", "SW1 ist Root Bridge für VLAN 1."), "SW1", 1),
                    configIs("portfast", l("`fa0/1` on SW1 uses PortFast.", "`fa0/1` an SW1 nutzt PortFast."), "SW1", config => config.interfaces["FastEthernet0/1"]?.portfast === true),
                    pings("still", l("PC1 still reaches PC2.", "PC1 erreicht weiterhin PC2."), "PC1", "PC2"),
                    ran("check", l("Check the result with `show spanning-tree`.", "Prüfe das Ergebnis mit `show spanning-tree`."), "SW1", /^show spanning-tree/),
                ],
                hints: [
                    l("`show spanning-tree` on SW1 shows who is root now and with which priority.", "`show spanning-tree` auf SW1 zeigt, wer gerade Root ist und mit welcher Priorität."),
                    l("`spanning-tree vlan 1 root primary` in global config, then `interface fa0/1` and `spanning-tree portfast`.", "`spanning-tree vlan 1 root primary` in der globalen Konfiguration, dann `interface fa0/1` und `spanning-tree portfast`."),
                ],
                solution: {
                    commands: {
                        SW1: ["enable", "configure terminal", "spanning-tree vlan 1 root primary", "interface fa0/1", "spanning-tree portfast", "end", "show spanning-tree"],
                    },
                },
                focus: "SW1",
                explain: l(
                    "`root primary` lowers SW1's priority below the current root (here to 24577). The tree is rebuilt from SW1: its ports all forward, and the blocked port moves to the link between SW2 and SW3, far from the core, which is where you want it.",
                    "`root primary` senkt die Priorität von SW1 unter die der bisherigen Root (hier auf 24577). Der Baum wird von SW1 aus neu gebaut: Alle seine Ports leiten weiter, und der blockierte Port wandert auf die Leitung zwischen SW2 und SW3, weit weg vom Core, genau wo man ihn haben will.",
                ),
            },
        },
        ...BUNDLE_LEVELS,
        {
            kind: "lesson",
            id: "subnetting",
            title: l("Subnetting", "Subnetting"),
            summary: l("Borrow host bits, find block sizes, split any network.", "Host-Bits leihen, Blockgrößen finden, jedes Netz aufteilen."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Subnetting means making the mask longer to cut one network into smaller ones. Every bit you borrow from the host part doubles the number of subnets and halves their size.",
                        "Subnetting heißt, die Maske zu verlängern, um ein Netz in kleinere zu schneiden. Jedes Bit, das du vom Hostanteil leihst, verdoppelt die Zahl der Subnetze und halbiert ihre Größe.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Prefix", "Präfix"), l("Mask (last octet)", "Maske (letztes Oktett)"), l("Block size", "Blockgröße"), l("Usable hosts", "Nutzbare Hosts")],
                    rows: [
                        [same("/25"), same("128"), same("128"), same("126")],
                        [same("/26"), same("192"), same("64"), same("62")],
                        [same("/27"), same("224"), same("32"), same("30")],
                        [same("/28"), same("240"), same("16"), same("14")],
                        [same("/29"), same("248"), same("8"), same("6")],
                        [same("/30"), same("252"), same("4"), same("2")],
                    ],
                },
                {
                    type: "p",
                    text: l(
                        "The quick way: find the **interesting octet**, the first one in the mask that is not 255. The **block size** is 256 minus the mask value there. Networks start at multiples of the block size. For 172.16.45.200/27: block 32, multiples 192 and 224, so the network is 172.16.45.192, the broadcast 172.16.45.223.",
                        "Der schnelle Weg: Such das **interessante Oktett**, das erste in der Maske, das nicht 255 ist. Die **Blockgröße** ist 256 minus dem Maskenwert dort. Netze beginnen bei Vielfachen der Blockgröße. Für 172.16.45.200/27: Block 32, Vielfache 192 und 224, also ist das Netz 172.16.45.192, der Broadcast 172.16.45.223.",
                    ),
                },
                {
                    type: "p",
                    text: l(
                        "With prefixes from /17 to /23 the interesting octet is the third: 10.4.77.9/20 has mask 255.255.240.0, block 16 in the third octet, so the network is 10.4.64.0 and the broadcast 10.4.79.255.",
                        "Bei Präfixen von /17 bis /23 ist das dritte Oktett das interessante: 10.4.77.9/20 hat die Maske 255.255.240.0, Block 16 im dritten Oktett, also ist das Netz 10.4.64.0 und der Broadcast 10.4.79.255.",
                    ),
                },
                { type: "demo", demo: "subnet-calc", caption: l("Check your own examples here.", "Prüfe hier deine eigenen Beispiele.") },
            ],
            takeaways: [
                l("Block size = 256 − mask value in the interesting octet.", "Blockgröße = 256 − Maskenwert im interessanten Oktett."),
                l("Networks start at multiples of the block; broadcast is one before the next.", "Netze beginnen bei Vielfachen des Blocks; der Broadcast liegt eins vor dem nächsten."),
                l("Usable hosts = 2^(host bits) − 2.", "Nutzbare Hosts = 2^(Host-Bits) − 2."),
            ],
        },
        {
            kind: "exercise",
            id: "subnet-drill",
            title: l("Subnetting drill", "Subnetting-Training"),
            summary: l("Any prefix from /17 to /30, every field.", "Jedes Präfix von /17 bis /30, alle Felder."),
            exercise: {
                kind: "subnet",
                scenario: l(
                    "Four random addresses with prefixes from /17 to /30. Work out the network, broadcast, host range and the number of usable hosts. The binary view helps when you are stuck.",
                    "Vier zufällige Adressen mit Präfixen von /17 bis /30. Bestimme Netz, Broadcast, Hostbereich und die Zahl der nutzbaren Hosts. Die Binäransicht hilft, wenn du festhängst.",
                ),
                fields: ["network", "broadcast", "first", "last", "hosts"],
                prefixes: [17, 30],
                rounds: 4,
                explain: l(
                    "Always the same steps: find the interesting octet, the block size, the multiple below your address. With practice the whole thing takes under a minute, which is what exams expect.",
                    "Immer dieselben Schritte: das interessante Oktett finden, die Blockgröße, das Vielfache unter deiner Adresse. Mit Übung dauert das Ganze unter einer Minute, und genau das erwarten Prüfungen.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "vlsm",
            title: l("VLSM: subnets of different sizes", "VLSM: Subnetze verschiedener Größe"),
            summary: l("Plan an address block for real departments, largest first.", "Einen Adressblock für echte Abteilungen planen, die größte zuerst."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Real networks are not equal: 100 PCs in one department, 20 in another, two routers on a link. **VLSM** (variable length subnet masks) gives each the smallest subnet that fits, so addresses are not wasted.",
                        "Echte Netze sind nicht gleich: 100 PCs in einer Abteilung, 20 in einer anderen, zwei Router auf einer Leitung. **VLSM** (variable Subnetzmasken) gibt jedem das kleinste Subnetz, das passt, damit keine Adressen verschwendet werden.",
                    ),
                },
                {
                    type: "list",
                    ordered: true,
                    items: [
                        l("Sort the needs from largest to smallest.", "Sortiere den Bedarf von groß nach klein."),
                        l("For each: the smallest subnet with enough usable hosts (100 hosts → /25 with 126).", "Für jeden: das kleinste Subnetz mit genug nutzbaren Hosts (100 Hosts → /25 mit 126)."),
                        l("Place it at the next free address that is a multiple of its block size.", "Setz es an die nächste freie Adresse, die ein Vielfaches seiner Blockgröße ist."),
                    ],
                },
                {
                    type: "table",
                    head: [
                        same("`192.168.50.0/24`"),
                        l("Hosts", "Hosts", "table heading: number of hosts"),
                        l("Prefix", "Präfix"),
                        l("First address", "Erste Adresse"),
                        l("Last address", "Letzte Adresse"),
                    ],
                    rows: [
                        [ROLE.sales, same("100"), same("/25"), same("192.168.50.0"), same("192.168.50.127")],
                        [ROLE.tech, same("50"), same("/26"), same("192.168.50.128"), same("192.168.50.191")],
                        [ROLE.office, same("20"), same("/27"), same("192.168.50.192"), same("192.168.50.223")],
                        [l("Link R1-R2", "Leitung R1-R2", "the cable between two routers"), same("2"), same("/30"), same("192.168.50.224"), same("192.168.50.227")],
                        [l("free", "frei", "addresses nobody uses yet"), same("–"), same("–"), same("192.168.50.228"), same("192.168.50.255")],
                    ],
                },
                {
                    type: "callout",
                    tone: "tip",
                    text: l(
                        "Largest first is not a style choice: it keeps every subnet on a boundary that fits its size without gaps. Small first scatters the space and the big subnet may no longer fit.",
                        "Die Größte zuerst ist keine Stilfrage: So liegt jedes Subnetz ohne Lücken auf einer Grenze, die zu seiner Größe passt. Klein zuerst zerstückelt den Raum, und das große Subnetz passt womöglich nicht mehr hinein.",
                    ),
                },
            ],
            takeaways: [
                l("The smallest subnet that fits each need.", "Für jeden Bedarf das kleinste Subnetz, das reicht."),
                l("Largest first, each on a multiple of its block size.", "Die Größte zuerst, jedes auf einem Vielfachen seiner Blockgröße."),
                l("Point-to-point links get a /30 (or /31).", "Punkt-zu-Punkt-Leitungen bekommen ein /30 (oder /31)."),
            ],
        },
        {
            kind: "exercise",
            id: "vlsm-plan",
            title: l("Plan the addresses", "Plane die Adressen"),
            summary: l("Five needs, one /24, no overlaps.", "Fünf Bedarfe, ein /24, keine Überschneidungen."),
            exercise: {
                kind: "vlsm",
                scenario: l(
                    "A branch gets `172.16.8.0/24`. Give each department a subnet as network/prefix. They must fit, sit on proper boundaries and not overlap.",
                    "Eine Filiale bekommt `172.16.8.0/24`. Gib jeder Abteilung ein Subnetz als Netz/Präfix. Sie müssen reinpassen, auf korrekten Grenzen liegen und dürfen sich nicht überschneiden.",
                ),
                block: "172.16.8.0/24",
                needs: [
                    { id: "staff", name: l("Staff", "Belegschaft", "the employees, who get their own subnet"), hosts: 90 },
                    { id: "voice", name: l("IP phones", "IP-Telefone"), hosts: 40 },
                    { id: "guests", name: l("Guest Wi-Fi", "Gäste-WLAN"), hosts: 25 },
                    { id: "mgmt", name: l("Management", "Management"), hosts: 10 },
                    { id: "wan", name: l("Link to HQ", "Leitung zur Zentrale"), hosts: 2 },
                ],
                explain: l(
                    "One plan that works: staff 172.16.8.0/25, phones 172.16.8.128/26, guests 172.16.8.192/27, management 172.16.8.224/28, link 172.16.8.240/30. Other placements are fine too as long as each subnet fits, is aligned and overlaps nothing.",
                    "Ein Plan, der passt: Belegschaft 172.16.8.0/25, Telefone 172.16.8.128/26, Gäste 172.16.8.192/27, Management 172.16.8.224/28, Leitung 172.16.8.240/30. Andere Aufteilungen sind auch richtig, solange jedes Subnetz reicht, ausgerichtet ist und sich mit nichts überschneidet.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "routing-basics",
            title: l("How a router decides", "Wie ein Router entscheidet"),
            summary: l("The routing table, longest prefix match, administrative distance.", "Die Routing-Tabelle, Longest Prefix Match, administrative Distanz."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "For every packet a router looks up the destination in its **routing table**. Entries come from three sources: networks on its own interfaces (**C**onnected, with a **L**ocal /32 for its own address), routes typed by an admin (**S**tatic), and routes learned from other routers (for example **O** for OSPF).",
                        "Für jedes Paket schlägt ein Router das Ziel in seiner **Routing-Tabelle** nach. Einträge kommen aus drei Quellen: Netze an den eigenen Interfaces (**C**onnected, mit einem **L**ocal-/32 für die eigene Adresse), von Admins getippte Routen (**S**tatic) und von anderen Routern gelernte Routen (zum Beispiel **O** für OSPF).",
                    ),
                },
                {
                    type: "p",
                    text: l(
                        "A static route is one line in global configuration: `ip route <network> <mask> <next hop>`, where the next hop is the neighbour router's address. With network and mask `0.0.0.0 0.0.0.0` it is a default route.",
                        "Eine statische Route ist eine Zeile in der globalen Konfiguration: `ip route <Netz> <Maske> <Next Hop>`, wobei der Next Hop die Adresse des Nachbarrouters ist. Mit Netz und Maske `0.0.0.0 0.0.0.0` ist es eine Default-Route.",
                    ),
                },
                {
                    type: "code",
                    label: "R1# show ip route",
                    code: "Gateway of last resort is 203.0.113.1 to network 0.0.0.0\n\nS*    0.0.0.0/0 [1/0] via 203.0.113.1\n      10.0.0.0/8 is variably subnetted, 3 subnets, 3 masks\nO        10.2.0.0/24 [110/2] via 10.0.12.2, 00:00:12, GigabitEthernet0/1\nC        10.0.12.0/30 is directly connected, GigabitEthernet0/1\nL        10.0.12.1/32 is directly connected, GigabitEthernet0/1",
                },
                {
                    type: "list",
                    items: [
                        l("**Longest prefix match**: when several routes match, the most specific (longest prefix) wins. 10.2.0.0/24 beats 10.0.0.0/8 beats 0.0.0.0/0.", "**Longest Prefix Match**: Passen mehrere Routen, gewinnt die spezifischste (längstes Präfix). 10.2.0.0/24 schlägt 10.0.0.0/8 schlägt 0.0.0.0/0."),
                        l("**Administrative distance** (the first number in `[110/2]`) decides between sources for the same prefix: connected 0, static 1, OSPF 110. Lower is trusted more.", "**Administrative Distanz** (die erste Zahl in `[110/2]`) entscheidet zwischen Quellen für dasselbe Präfix: connected 0, static 1, OSPF 110. Niedriger wird mehr vertraut."),
                        l("The **metric** (the second number) compares routes from the same source.", "Die **Metrik** (die zweite Zahl) vergleicht Routen derselben Quelle."),
                        l("The **default route** 0.0.0.0/0 matches everything and is used when nothing else does.", "Die **Default-Route** 0.0.0.0/0 passt auf alles und wird genommen, wenn nichts anderes passt."),
                    ],
                },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "Routing is one-way. A route there is not a route back: the destination's routers need a route to your network too, or the reply is lost (\"Request timed out\").",
                        "Routing ist eine Einbahnstraße. Eine Route hin ist keine Route zurück: Die Router auf der Zielseite brauchen auch eine Route zu deinem Netz, sonst geht die Antwort verloren (\"Request timed out\").",
                    ),
                },
            ],
            takeaways: [
                l("C, L, S, O: connected, local, static, OSPF.", "C, L, S, O: connected, local, static, OSPF."),
                l("Longest prefix wins; distance decides between sources.", "Das längste Präfix gewinnt; die Distanz entscheidet zwischen Quellen."),
                l("Every path needs a route there and a route back.", "Jeder Weg braucht eine Route hin und eine zurück."),
            ],
        },
        {
            kind: "exercise",
            id: "lpm-table",
            title: l("Which route wins?", "Welche Route gewinnt?"),
            summary: l("Longest prefix match on a real-looking table.", "Longest Prefix Match an einer echt wirkenden Tabelle."),
            exercise: {
                kind: "lpm",
                scenario: l(
                    "For each destination, pick the route this router uses.",
                    "Wähle für jedes Ziel die Route, die dieser Router benutzt.",
                ),
                routes: [
                    { prefix: "0.0.0.0/0", via: "203.0.113.1" },
                    { prefix: "10.0.0.0/8", via: "10.255.0.1" },
                    { prefix: "10.1.0.0/16", via: "10.0.12.2" },
                    { prefix: "10.1.5.0/24", via: "10.0.13.3" },
                    { prefix: "10.1.5.128/25", via: "10.0.14.4" },
                    { prefix: "172.16.0.0/12", via: "10.0.15.5" },
                ],
                destinations: ["10.1.5.200", "10.1.5.20", "10.1.77.1", "10.200.1.1", "172.31.9.9", "8.8.8.8"],
                explain: l(
                    "10.1.5.200 matches five routes, the default included; /25 is the longest. 10.1.5.20 is in the lower half, so /24. 10.1.77.1 only reaches /16, 10.200.1.1 only /8. 172.31.9.9 is inside 172.16.0.0/12 (172.16 to 172.31). Everything else takes the default route.",
                    "10.1.5.200 passt auf fünf Routen, die Default-Route mitgezählt; /25 ist die längste. 10.1.5.20 liegt in der unteren Hälfte, also /24. 10.1.77.1 erreicht nur /16, 10.200.1.1 nur /8. 172.31.9.9 liegt in 172.16.0.0/12 (172.16 bis 172.31). Alles andere nimmt die Default-Route.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "static-routes",
            title: l("Static routes", "Statische Routen"),
            summary: l("Two routers, two LANs, routes in both directions.", "Zwei Router, zwei LANs, Routen in beide Richtungen."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "R1 and R2 are connected over `10.0.12.0/30`. Each knows only its own LAN. Add static routes so PC1 (`192.168.1.0/24`) and PC2 (`192.168.2.0/24`) reach each other.",
                    "R1 und R2 sind über `10.0.12.0/30` verbunden. Jeder kennt nur sein eigenes LAN. Füge statische Routen hinzu, damit PC1 (`192.168.1.0/24`) und PC2 (`192.168.2.0/24`) einander erreichen.",
                ),
                network: {
                    topology: {
                        devices: [pc("PC1", 6, 20), router("R1", 34, 20), router("R2", 66, 20), pc("PC2", 94, 20)],
                        links: [link("PC1", "eth0", "R1", "g0/0"), link("R1", "g0/1", "R2", "g0/1"), link("R2", "g0/0", "PC2", "eth0")],
                    },
                    config: {
                        R1: ["interface g0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown", "interface g0/1", "ip address 10.0.12.1 255.255.255.252", "no shutdown"],
                        R2: ["interface g0/0", "ip address 192.168.2.1 255.255.255.0", "no shutdown", "interface g0/1", "ip address 10.0.12.2 255.255.255.252", "no shutdown"],
                    },
                    hosts: { PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" }, PC2: { ip: "192.168.2.10/24", gateway: "192.168.2.1" } },
                },
                goals: [
                    hasRoute("r1", l("R1 has a static route to `192.168.2.0/24`.", "R1 hat eine statische Route zu `192.168.2.0/24`."), "R1", "192.168.2.0/24", "S"),
                    hasRoute("r2", l("R2 has a static route to `192.168.1.0/24`.", "R2 hat eine statische Route zu `192.168.1.0/24`."), "R2", "192.168.1.0/24", "S"),
                    pings("across", l("PC1 reaches PC2.", "PC1 erreicht PC2."), "PC1", "PC2"),
                ],
                hints: [
                    l("`ip route <network> <mask> <next hop>`. The next hop is the other router's address on the link.", "`ip route <Netz> <Maske> <Next Hop>`. Der Next Hop ist die Adresse des anderen Routers auf der Leitung."),
                    l("On R1: `ip route 192.168.2.0 255.255.255.0 10.0.12.2`. On R2: `ip route 192.168.1.0 255.255.255.0 10.0.12.1`.", "Auf R1: `ip route 192.168.2.0 255.255.255.0 10.0.12.2`. Auf R2: `ip route 192.168.1.0 255.255.255.0 10.0.12.1`."),
                ],
                solution: {
                    commands: {
                        R1: ["enable", "configure terminal", "ip route 192.168.2.0 255.255.255.0 10.0.12.2", "end", "show ip route"],
                        R2: ["enable", "configure terminal", "ip route 192.168.1.0 255.255.255.0 10.0.12.1", "end"],
                    },
                },
                focus: "R1",
                explain: l(
                    "Try it with only R1's route: PC1's ping reaches PC2, but the reply dies at R2, which has no idea where 192.168.1.0 is. Static routes are simple and predictable, but every new network means touching every router: that is what routing protocols are for.",
                    "Probier es nur mit der Route auf R1: Der Ping von PC1 erreicht PC2, aber die Antwort stirbt an R2, der keine Ahnung hat, wo 192.168.1.0 liegt. Statische Routen sind einfach und vorhersehbar, aber jedes neue Netz heißt, jeden Router anzufassen: Dafür gibt es Routing-Protokolle.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "default-route",
            title: l("A default route for the branch", "Eine Default-Route für die Filiale"),
            summary: l("One route that covers everything beyond the branch.", "Eine Route, die alles jenseits der Filiale abdeckt."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "The branch router BR has one way out: the link to HQ. HQ already knows the way back and to the internet. Give BR a default route so the branch PC reaches the HQ server and the internet server.",
                    "Der Filialrouter BR hat nur einen Weg nach draußen: die Leitung zur Zentrale. HQ kennt den Rückweg und den Weg ins Internet schon. Gib BR eine Default-Route, damit der Filial-PC den Server in der Zentrale und den Internet-Server erreicht.",
                ),
                network: {
                    topology: {
                        devices: [pc("PC1", 6, 30, ROLE.branch), router("BR", 30, 30), router("HQ", 62, 30), server("SRV1", 62, 6, ROLE.hqServer), server("WEB", 94, 30, ROLE.internet)],
                        links: [link("PC1", "eth0", "BR", "g0/0"), link("BR", "g0/1", "HQ", "g0/1"), link("HQ", "g0/0", "SRV1", "eth0"), link("HQ", "g0/2", "WEB", "eth0")],
                    },
                    config: {
                        BR: ["interface g0/0", "ip address 192.168.2.1 255.255.255.0", "no shutdown", "interface g0/1", "ip address 10.0.12.2 255.255.255.252", "no shutdown"],
                        HQ: [
                            "interface g0/0",
                            "ip address 192.168.1.1 255.255.255.0",
                            "no shutdown",
                            "interface g0/1",
                            "ip address 10.0.12.1 255.255.255.252",
                            "no shutdown",
                            "interface g0/2",
                            "ip address 203.0.113.1 255.255.255.0",
                            "no shutdown",
                            "ip route 192.168.2.0 255.255.255.0 10.0.12.2",
                        ],
                    },
                    hosts: {
                        PC1: { ip: "192.168.2.10/24", gateway: "192.168.2.1" },
                        SRV1: { ip: "192.168.1.80/24", gateway: "192.168.1.1" },
                        WEB: { ip: "203.0.113.80/24", gateway: "203.0.113.1" },
                    },
                },
                goals: [
                    hasRoute("default", l("BR has a static default route.", "BR hat eine statische Default-Route."), "BR", "0.0.0.0/0", "S*"),
                    pings("hq", l("PC1 reaches the HQ server.", "PC1 erreicht den Server der Zentrale."), "PC1", "SRV1"),
                    pings("web", l("PC1 reaches the internet server.", "PC1 erreicht den Internet-Server."), "PC1", "WEB"),
                ],
                hints: [
                    l("A default route is a static route to 0.0.0.0 with mask 0.0.0.0.", "Eine Default-Route ist eine statische Route zu 0.0.0.0 mit Maske 0.0.0.0."),
                    l("`ip route 0.0.0.0 0.0.0.0 10.0.12.1` on BR.", "`ip route 0.0.0.0 0.0.0.0 10.0.12.1` auf BR."),
                ],
                solution: { commands: { BR: ["enable", "configure terminal", "ip route 0.0.0.0 0.0.0.0 10.0.12.1", "end", "show ip route"] } },
                focus: "BR",
                explain: l(
                    "`show ip route` now starts with \"Gateway of last resort is 10.0.12.1\". Stub networks like a branch with a single exit never need more than this. A second, backup default route with a higher distance (`… 10.0.99.1 5`) would be a **floating static route**: it only appears when the first one fails.",
                    "`show ip route` beginnt jetzt mit \"Gateway of last resort is 10.0.12.1\". Stub-Netze wie eine Filiale mit einem einzigen Ausgang brauchen nie mehr als das. Eine zweite Default-Route als Backup mit höherer Distanz (`… 10.0.99.1 5`) wäre eine **Floating Static Route**: Sie taucht erst auf, wenn die erste ausfällt.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "ospf",
            title: same("OSPF"),
            summary: l("Routers that learn the network on their own.", "Router, die das Netz selbst lernen."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "**OSPF** (Open Shortest Path First) is the most used routing protocol inside companies. Each router tells its neighbours about its links; every router in an **area** ends up with the same map and computes the shortest paths itself (Dijkstra). When a link fails, they recompute in seconds.",
                        "**OSPF** (Open Shortest Path First) ist das meistgenutzte Routing-Protokoll innerhalb von Firmen. Jeder Router erzählt seinen Nachbarn von seinen Leitungen; jeder Router in einer **Area** hat am Ende dieselbe Karte und berechnet die kürzesten Wege selbst (Dijkstra). Fällt eine Leitung aus, rechnen sie in Sekunden neu.",
                    ),
                },
                {
                    type: "code",
                    label: "R1(config)#",
                    code: "router ospf 1\n router-id 1.1.1.1\n network 10.0.0.0 0.255.255.255 area 0\n passive-interface g0/0",
                },
                {
                    type: "list",
                    items: [
                        l("`network` uses a **wildcard mask** (inverse of the subnet mask): every interface whose address matches joins OSPF in that area.", "`network` nutzt eine **Wildcard-Maske** (die Umkehrung der Subnetzmaske): Jedes Interface, dessen Adresse passt, nimmt in dieser Area an OSPF teil."),
                        l("The **router ID** names the router in OSPF. Set it by hand; otherwise the highest loopback address is used, and without a loopback the highest active interface address.", "Die **Router-ID** benennt den Router in OSPF. Setz sie von Hand; sonst wird die höchste Loopback-Adresse genommen und ohne Loopback die höchste aktive Interface-Adresse."),
                        l("**Passive** interfaces are announced but send no hellos. Make LAN ports passive where no router should ever appear.", "**Passive** Interfaces werden bekannt gemacht, senden aber keine Hellos. Mach LAN-Ports passiv, an denen nie ein Router auftauchen soll."),
                        l("**Cost** = reference bandwidth (100 Mbit/s) / interface bandwidth. Gigabit and FastEthernet both count 1 by default.", "**Kosten** = Referenzbandbreite (100 Mbit/s) / Interface-Bandbreite. Gigabit und FastEthernet zählen standardmäßig beide 1."),
                    ],
                },
                {
                    type: "code",
                    label: "R1# show ip ospf neighbor",
                    code: "Neighbor ID     Pri   State           Dead Time   Address         Interface\n2.2.2.2           1   FULL/DR         00:00:35    10.0.12.2       GigabitEthernet0/1\n3.3.3.3           1   FULL/DR         00:00:33    10.0.13.2       GigabitEthernet0/2",
                },
                {
                    type: "callout",
                    tone: "warn",
                    title: l("No neighbours?", "Keine Nachbarn?"),
                    text: l(
                        "Two routers become neighbours only if they share the subnet, the area, the timers, and neither side is passive on that link. Duplicate router IDs break it too.",
                        "Zwei Router werden nur Nachbarn, wenn sie dasselbe Subnetz, dieselbe Area und dieselben Timer haben und keine Seite auf dieser Leitung passiv ist. Doppelte Router-IDs machen es ebenfalls kaputt.",
                    ),
                },
            ],
            takeaways: [
                l("`router ospf`, `network … wildcard … area 0`, `router-id`.", "`router ospf`, `network … Wildcard … area 0`, `router-id`."),
                l("Neighbours must share subnet, area and timers; FULL means synced.", "Nachbarn brauchen gleiches Subnetz, Area und Timer; FULL heißt synchron."),
                l("Make LAN ports passive.", "Mach LAN-Ports passiv."),
            ],
        },
        {
            kind: "exercise",
            id: "ospf-single-area",
            title: l("Three routers, one area", "Drei Router, eine Area"),
            summary: l("Turn on OSPF and watch the routes appear.", "Schalte OSPF ein und sieh die Routen erscheinen."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "Three routers in a ring, all addresses are set. Run OSPF process 1 in area 0 on every router, with router IDs `1.1.1.1`, `2.2.2.2` and `3.3.3.3`, and the LAN ports (`g0/0`) passive.",
                    "Drei Router im Ring, alle Adressen sind gesetzt. Starte OSPF-Prozess 1 in Area 0 auf jedem Router, mit den Router-IDs `1.1.1.1`, `2.2.2.2` und `3.3.3.3`, und die LAN-Ports (`g0/0`) passiv.",
                ),
                network: TRIANGLE_ROUTERS,
                goals: [
                    ospfFull("n12", l("R1 and R2 are OSPF neighbours (FULL).", "R1 und R2 sind OSPF-Nachbarn (FULL)."), "R1", "R2"),
                    ospfFull("n13", l("R1 and R3 are OSPF neighbours (FULL).", "R1 und R3 sind OSPF-Nachbarn (FULL)."), "R1", "R3"),
                    hasRoute("route", l("R1 learned `10.3.0.0/24` through OSPF.", "R1 hat `10.3.0.0/24` über OSPF gelernt."), "R1", "10.3.0.0/24", "O"),
                    ospfPassive("passive", l("`g0/0` is passive on all three routers.", "`g0/0` ist auf allen drei Routern passiv."), ["R1", "R2", "R3"], "g0/0"),
                    pings("ping", l("PC1 reaches PC3.", "PC1 erreicht PC3."), "PC1", "PC3"),
                    custom("ids", l("The router IDs are `1.1.1.1`, `2.2.2.2` and `3.3.3.3`.", "Die Router-IDs sind `1.1.1.1`, `2.2.2.2` und `3.3.3.3`."), network =>
                        ["R1", "R2", "R3"].every((id, index) => analyze(network).routerIds.get(id) === parseIp(`${index + 1}.${index + 1}.${index + 1}.${index + 1}`)),
                    ),
                ],
                hints: [
                    l("`router ospf 1`, `router-id 1.1.1.1`, then one `network` line that covers all 10.x addresses.", "`router ospf 1`, `router-id 1.1.1.1`, dann eine `network`-Zeile, die alle 10.x-Adressen abdeckt."),
                    l("`network 10.0.0.0 0.255.255.255 area 0` and `passive-interface g0/0` on each router, with its own router ID.", "`network 10.0.0.0 0.255.255.255 area 0` und `passive-interface g0/0` auf jedem Router, mit seiner eigenen Router-ID."),
                ],
                solution: {
                    commands: {
                        R1: ["enable", "configure terminal", ...OSPF("1.1.1.1"), "show ip ospf neighbor"],
                        R2: ["enable", "configure terminal", ...OSPF("2.2.2.2")],
                        R3: ["enable", "configure terminal", ...OSPF("3.3.3.3"), "show ip route ospf"],
                    },
                },
                focus: "R1",
                explain: l(
                    "One `network` line covered every interface because the wildcard 0.255.255.255 matches anything in 10.0.0.0/8. The LAN networks are still announced (they show as O routes elsewhere), but no hellos leak to the PCs. Shut a ring link and OSPF reroutes over the third router.",
                    "Eine `network`-Zeile hat jedes Interface abgedeckt, weil die Wildcard 0.255.255.255 alles in 10.0.0.0/8 trifft. Die LANs werden weiter bekannt gemacht (sie erscheinen woanders als O-Routen), aber keine Hellos gelangen zu den PCs. Schalte eine Ringleitung ab, und OSPF leitet über den dritten Router um.",
                ),
            },
        },
        ...GATEWAY_LEVELS,
        {
            kind: "lesson",
            id: "ipv6",
            title: l("IPv6 addresses", "IPv6-Adressen"),
            summary: l("128 bits, hex groups, shortening rules, link-local and SLAAC.", "128 Bits, Hex-Gruppen, Kürzungsregeln, Link-Local und SLAAC."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "IPv4 has about 4 billion addresses and ran out years ago. **IPv6** has 128 bits: enough to give every network a /64 and never count again. It is written as eight groups of four hex digits.",
                        "IPv4 hat etwa 4 Milliarden Adressen, und die sind seit Jahren aus. **IPv6** hat 128 Bits: genug, um jedem Netz ein /64 zu geben und nie wieder zu zählen. Geschrieben wird es als acht Gruppen aus vier Hex-Ziffern.",
                    ),
                },
                {
                    type: "formula",
                    tex: "2001:0db8:0000:0000:0000:ff00:0042:8329\n→ 2001:db8::ff00:42:8329",
                    note: l(
                        "Two rules: drop leading zeros in each group, and replace one run of zero groups with `::` (only once, the longest run).",
                        "Zwei Regeln: führende Nullen jeder Gruppe weglassen und eine Folge von Null-Gruppen durch `::` ersetzen (nur einmal, die längste Folge).",
                    ),
                },
                {
                    type: "table",
                    head: [l("Kind", "Art", "table heading: kind of IPv6 address"), l("Prefix", "Präfix"), l("Like in IPv4", "Wie bei IPv4")],
                    rows: [
                        [l("Global unicast", "Global Unicast"), same("2000::/3"), l("Public addresses", "Öffentliche Adressen")],
                        [l("Link-local", "Link-local"), same("fe80::/10"), l("169.254, but always present and used by routers", "169.254, aber immer vorhanden und von Routern genutzt")],
                        [l("Unique local", "Unique Local"), same("fc00::/7"), l("10/8, 172.16/12, 192.168/16", "10/8, 172.16/12, 192.168/16")],
                        [l("Multicast", "Multicast"), same("ff00::/8"), l("Replaces broadcast", "Ersetzt Broadcast")],
                        [l("Loopback", "Loopback"), same("::1/128"), same("127.0.0.1")],
                    ],
                },
                {
                    type: "p",
                    text: l(
                        "A LAN is a /64: 64 bits network, 64 bits interface ID. With **SLAAC** a host builds its own address from the router's announced prefix plus an interface ID, for example from its MAC (**EUI-64**: insert `fffe` in the middle and flip the 7th bit).",
                        "Ein LAN ist ein /64: 64 Bits Netz, 64 Bits Interface-ID. Mit **SLAAC** baut sich ein Host seine Adresse selbst aus dem vom Router angekündigten Präfix plus einer Interface-ID, etwa aus seiner MAC (**EUI-64**: `fffe` in die Mitte einfügen und das 7. Bit umdrehen).",
                    ),
                },
                {
                    type: "table",
                    head: [l("Step", "Schritt"), same("EUI-64")],
                    rows: [
                        [l("The MAC address", "Die MAC-Adresse"), same("`00:50:79:66:68:00`")],
                        [l("Split it in the middle", "In der Mitte teilen"), same("`0050:79 | 66:6800`")],
                        [l("Insert `ff:fe`", "`ff:fe` einfügen"), same("`0050:79ff:fe66:6800`")],
                        [l("Flip the 7th bit", "Das 7. Bit umdrehen"), same("`0250:79ff:fe66:6800`")],
                        [l("Put `fe80::` in front", "`fe80::` davorsetzen"), same("`fe80::250:79ff:fe66:6800`")],
                    ],
                },
            ],
            takeaways: [
                l("128 bits in eight hex groups; drop leading zeros, one `::`.", "128 Bits in acht Hex-Gruppen; führende Nullen weg, ein `::`."),
                l("LANs are /64; fe80:: is link-local, 2000::/3 global.", "LANs sind /64; fe80:: ist Link-Local, 2000::/3 global."),
                l("SLAAC: prefix from the router, interface ID from the host (EUI-64 or random).", "SLAAC: Präfix vom Router, Interface-ID vom Host (EUI-64 oder zufällig)."),
            ],
        },
        {
            kind: "exercise",
            id: "ipv6-short",
            title: l("Write IPv6 short", "IPv6 kurz schreiben"),
            summary: l("Shorten addresses the standard way, build an EUI-64 address.", "Adressen standardgerecht kürzen, eine EUI-64-Adresse bauen."),
            exercise: {
                kind: "fill",
                scenario: l(
                    "Write each address in its shortest standard form (lowercase, leading zeros dropped, `::` for the longest run of zero groups).",
                    "Schreib jede Adresse in ihrer kürzesten Standardform (Kleinbuchstaben, führende Nullen weg, `::` für die längste Folge von Null-Gruppen).",
                ),
                parts: [
                    { id: "a", prompt: same("2001:0db8:0000:0000:0000:0000:0000:0001"), answer: "2001:db8::1", format: "ipv6" },
                    { id: "b", prompt: same("2001:0db8:0000:0001:0000:0000:0000:0001"), answer: "2001:db8:0:1::1", format: "ipv6", hint: l("Only the longer run of zeros becomes `::`; the single zero group stays `0`.", "Nur die längere Nullfolge wird zu `::`; die einzelne Null-Gruppe bleibt `0`.") },
                    { id: "c", prompt: same("fe80:0000:0000:0000:0a00:27ff:fe4e:66a1"), answer: "fe80::a00:27ff:fe4e:66a1", format: "ipv6" },
                    {
                        id: "eui",
                        prompt: l("The link-local address a PC with MAC `00:50:79:66:68:00` builds with EUI-64", "Die Link-Local-Adresse, die ein PC mit der MAC `00:50:79:66:68:00` per EUI-64 bildet"),
                        answer: "fe80::250:79ff:fe66:6800",
                        format: "ipv6",
                        hint: l("Insert `ff:fe` in the middle of the MAC, flip the 7th bit of the first byte (00 → 02), and put it behind `fe80::`.", "Füge `ff:fe` in die Mitte der MAC ein, dreh das 7. Bit des ersten Bytes um (00 → 02) und setz es hinter `fe80::`."),
                    },
                    { id: "nets", prompt: l("How many /64 networks fit into a /48?", "Wie viele /64-Netze passen in ein /48?"), answer: "65536", format: "number", hint: l("16 bits between /48 and /64: 2¹⁶.", "16 Bits zwischen /48 und /64: 2¹⁶.") },
                ],
                explain: l(
                    "The standard (RFC 5952) wants exactly one spelling: lowercase, no leading zeros, `::` for the longest run of two or more zero groups. A company typically gets a /48, which is 65 536 LANs of /64 each.",
                    "Der Standard (RFC 5952) will genau eine Schreibweise: Kleinbuchstaben, keine führenden Nullen, `::` für die längste Folge von zwei oder mehr Null-Gruppen. Eine Firma bekommt typischerweise ein /48, also 65 536 LANs mit je /64.",
                ),
            },
        },
        ...IPV6_LEVELS,
        {
            kind: "quiz",
            id: "advanced-quiz",
            title: l("Check: switching and routing", "Check: Switching und Routing"),
            summary: l("Eight questions across the course.", "Acht Fragen quer durch den Kurs."),
            questions: [
                q("vlan-broadcast", l("What does a VLAN separate?", "Was trennt ein VLAN?"), l("Broadcast domains", "Broadcast-Domänen"), [l("Collision domains on a hub", "Kollisionsdomänen an einem Hub"), l("Routing tables", "Routing-Tabellen"), l("OSPF areas", "OSPF-Areas")], l("Each VLAN is its own broadcast domain, usually its own subnet.", "Jedes VLAN ist eine eigene Broadcast-Domäne, meist ein eigenes Subnetz.")),
                q("dtp", l("Both ends of a switch link are `dynamic auto`. What happens?", "Beide Enden einer Switch-Verbindung stehen auf `dynamic auto`. Was passiert?"), l("The link stays an access port", "Die Leitung bleibt ein Access-Port"), [l("It becomes a trunk", "Sie wird ein Trunk", "the link between two switches"), l("The ports go err-disabled", "Die Ports gehen in err-disabled"), l("Spanning tree blocks both", "Spanning Tree blockiert beide")], l("Auto only answers; somebody has to ask (`trunk` or `desirable`).", "Auto antwortet nur; jemand muss fragen (`trunk` oder `desirable`).")),
                q("svi-routing", l("SVIs on a layer-3 switch have addresses, but VLANs cannot reach each other. What is missing most likely?", "SVIs auf einem Layer-3-Switch haben Adressen, aber VLANs erreichen einander nicht. Was fehlt am wahrscheinlichsten?"), same("ip routing"), [same("switchport mode trunk"), same("spanning-tree portfast"), same("no switchport")], l("Without `ip routing` the switch does not forward between its SVIs.", "Ohne `ip routing` leitet der Switch nicht zwischen seinen SVIs weiter.")),
                q("stp-root", l("All switches have priority 32769. Which becomes root?", "Alle Switches haben Priorität 32769. Welcher wird Root?"), l("The one with the lowest MAC address", "Der mit der niedrigsten MAC-Adresse"), [l("The one with the most ports", "Der mit den meisten Ports"), l("The one with the highest MAC address", "Der mit der höchsten MAC-Adresse"), l("The one switched on first", "Der zuerst eingeschaltete")], l("Equal priority: the MAC address breaks the tie, lower wins.", "Gleiche Priorität: Die MAC-Adresse entscheidet, die niedrigere gewinnt.")),
                q("block-size", l("What is the broadcast address of 10.20.30.40/28?", "Wie lautet die Broadcast-Adresse von 10.20.30.40/28?"), same("10.20.30.47"), [same("10.20.30.63"), same("10.20.30.255"), same("10.20.30.48")], l("Block 16: networks at 32 and 48; 40 is in 32–47.", "Block 16: Netze bei 32 und 48; 40 liegt in 32–47.")),
                q("lpm", l("A router has routes to 10.0.0.0/8, 10.1.0.0/16 and 0.0.0.0/0. Which one carries a packet to 10.1.2.3?", "Ein Router hat Routen zu 10.0.0.0/8, 10.1.0.0/16 und 0.0.0.0/0. Welche nimmt ein Paket zu 10.1.2.3?"), same("10.1.0.0/16"), [same("10.0.0.0/8"), same("0.0.0.0/0"), l("All three, load-balanced", "Alle drei, lastverteilt")], l("Longest prefix match: /16 is the most specific match.", "Longest Prefix Match: /16 ist der spezifischste Treffer.")),
                q("ospf-ad", l("What is OSPF's administrative distance?", "Wie hoch ist die administrative Distanz von OSPF?"), same("110"), [same("1"), same("90"), same("120")], l("Connected 0, static 1, EIGRP 90, OSPF 110, RIP 120.", "Connected 0, static 1, EIGRP 90, OSPF 110, RIP 120.")),
                qm("ospf-neighbors", l("Which mismatches stop two routers from becoming OSPF neighbours? Tick all.", "Welche Unterschiede verhindern, dass zwei Router OSPF-Nachbarn werden? Kreuze alle an."), [l("Different areas on the link", "Unterschiedliche Areas auf der Leitung"), l("Different subnets on the link", "Unterschiedliche Subnetze auf der Leitung"), l("One side is passive", "Eine Seite ist passiv")], [l("Different hostnames", "Unterschiedliche Hostnamen"), l("Different process IDs", "Unterschiedliche Prozess-IDs")], l("The process ID is local to each router and may differ; the hostname plays no role.", "Die Prozess-ID ist lokal pro Router und darf sich unterscheiden; der Hostname spielt keine Rolle.")),
            ],
        },
    ],
    exam: [
        q("e-access", l("Which command puts a switch port into VLAN 30?", "Welcher Befehl steckt einen Switch-Port in VLAN 30?"), same("switchport access vlan 30"), [same("vlan 30"), same("switchport trunk native vlan 30"), same("encapsulation dot1Q 30")], l("`vlan 30` only creates the VLAN; the port needs `switchport access vlan 30`.", "`vlan 30` legt das VLAN nur an; der Port braucht `switchport access vlan 30`.")),
        q("e-tag", l("What does an 802.1Q tag carry?", "Was trägt ein 802.1Q-Tag?"), l("The VLAN number of the frame", "Die VLAN-Nummer des Frames"), [l("The destination IP address", "Die Ziel-IP-Adresse"), l("The STP priority", "Die STP-Priorität"), l("The TCP port", "Den TCP-Port")], l("The tag adds 12 bits of VLAN ID (and priority bits) to the Ethernet frame.", "Das Tag fügt dem Ethernet-Frame 12 Bits VLAN-ID (und Prioritätsbits) hinzu.")),
        q("e-native", l("Which VLAN crosses a trunk untagged?", "Welches VLAN läuft ungetaggt über einen Trunk?"), l("The native VLAN", "Das Native VLAN"), [same("VLAN 1002"), l("The voice VLAN", "Das Voice-VLAN"), l("The highest VLAN", "Das höchste VLAN")], l("Native VLAN, 1 by default. It must match on both ends.", "Das Native VLAN, standardmäßig 1. Es muss auf beiden Seiten gleich sein.")),
        q("e-allowed", l("VLAN 30 works on each switch but not across the trunk. The usual suspect?", "VLAN 30 funktioniert auf jedem Switch, aber nicht über den Trunk. Der übliche Verdächtige?"), l("VLAN 30 is missing from the trunk's allowed list", "VLAN 30 fehlt in der Allowed-Liste des Trunks"), [l("The PCs have no gateway", "Die PCs haben kein Gateway"), l("PortFast is off", "PortFast ist aus"), l("The router has no default route", "Der Router hat keine Default-Route")], l("`show interfaces trunk` lists what is allowed and active.", "`show interfaces trunk` zeigt, was erlaubt und aktiv ist.")),
        q("e-roas", l("Router on a stick: what does each subinterface need?", "Router on a Stick: Was braucht jedes Subinterface?"), l("`encapsulation dot1Q <vlan>` and the VLAN's gateway address", "`encapsulation dot1Q <vlan>` und die Gateway-Adresse des VLANs"), [l("`switchport mode trunk`", "`switchport mode trunk`"), l("Its own physical cable", "Ein eigenes physisches Kabel"), l("`ip routing`", "`ip routing`")], l("Tags in, routes, tags out; the switch side is the trunk.", "Tag rein, routen, Tag raus; die Switch-Seite ist der Trunk.")),
        q("e-svi-up", l("An SVI's line protocol stays down. Why could that be?", "Das Line-Protokoll eines SVI bleibt down. Woran kann das liegen?"), l("No active port in its VLAN", "Kein aktiver Port in seinem VLAN"), [l("`ip routing` is off", "`ip routing` ist aus"), l("The mask is /24", "Die Maske ist /24"), l("The VLAN has a name", "Das VLAN hat einen Namen")], l("An SVI needs its VLAN to exist and at least one up port in it (and `no shutdown`).", "Ein SVI braucht ein existierendes VLAN mit mindestens einem aktiven Port darin (und `no shutdown`).")),
        q("e-stp-cost", l("What is the STP cost of a GigabitEthernet link?", "Welche STP-Kosten hat eine GigabitEthernet-Leitung?"), same("4"), [same("19"), same("1"), same("100")], l("The classic STP costs (short method): 10 Mbit/s 100, FastEthernet 19, Gigabit 4, 10 Gigabit 2.", "Die klassischen STP-Kosten (Short-Methode): 10 Mbit/s 100, FastEthernet 19, Gigabit 4, 10 Gigabit 2.")),
        q("e-bpdu", l("What does BPDU guard do when a BPDU arrives on its port?", "Was macht BPDU Guard, wenn auf seinem Port eine BPDU ankommt?"), l("Puts the port into err-disabled", "Setzt den Port auf err-disabled"), [l("Makes the port root", "Macht den Port zur Root"), l("Ignores the BPDU", "Ignoriert die BPDU"), l("Turns the port into a trunk", "Macht den Port zum Trunk")], l("A BPDU on a PC port means someone plugged in a switch: shut it.", "Eine BPDU an einem PC-Port heißt, jemand hat einen Switch angesteckt: abschalten.")),
        q("e-hosts-27", l("How many usable hosts does a /27 have?", "Wie viele nutzbare Hosts hat ein /27?"), same("30"), [same("32"), same("62"), same("14")], l("5 host bits: 32 − 2 = 30.", "5 Host-Bits: 32 − 2 = 30.")),
        q("e-mask-20", l("What is the mask of a /20?", "Wie lautet die Maske eines /20?"), same("255.255.240.0"), [same("255.255.255.240"), same("255.240.0.0"), same("255.255.224.0")], l("16 + 4 ones: the third octet is 11110000 = 240.", "16 + 4 Einsen: Das dritte Oktett ist 11110000 = 240.")),
        q("e-vlsm-order", l("Why plan VLSM subnets largest first?", "Warum plant man VLSM-Subnetze von groß nach klein?"), l("So every subnet lands on a boundary that fits its size", "Damit jedes Subnetz auf einer Grenze landet, die zu seiner Größe passt"), [l("Because routers need it sorted", "Weil Router es sortiert brauchen"), l("To save router memory", "Um Router-Speicher zu sparen"), l("It does not matter", "Es ist egal")], l("Small subnets first can leave gaps that a big subnet no longer fits into.", "Kleine Subnetze zuerst können Lücken lassen, in die ein großes nicht mehr passt.")),
        q("e-link-30", l("Which prefix is typical for a link between two routers?", "Welches Präfix ist typisch für eine Leitung zwischen zwei Routern?"), same("/30"), [same("/24"), same("/16"), same("/32")], l("Two usable addresses are exactly enough (/31 works on many routers too).", "Zwei nutzbare Adressen reichen genau (/31 geht auf vielen Routern auch).")),
        q("e-default", l("Which command adds a default route via 10.0.0.1?", "Welcher Befehl legt eine Default-Route über 10.0.0.1 an?"), same("ip route 0.0.0.0 0.0.0.0 10.0.0.1"), [same("ip default-gateway 10.0.0.1"), same("ip route 10.0.0.1 0.0.0.0"), same("default-information originate")], l("A router uses a static route to 0.0.0.0/0; `ip default-gateway` is for switches without routing.", "Ein Router nutzt eine statische Route zu 0.0.0.0/0; `ip default-gateway` ist für Switches ohne Routing.")),
        q("e-floating", l("What makes a static route \"floating\"?", "Was macht eine statische Route zur \"Floating\"-Route?"), l("A higher administrative distance than the main route", "Eine höhere administrative Distanz als die Hauptroute"), [l("A longer prefix", "Ein längeres Präfix"), l("An exit interface instead of a next hop", "Ein Ausgangsinterface statt eines Next Hops"), l("It is learned by OSPF", "Sie wird über OSPF gelernt")], l("It only enters the table when the better route disappears.", "Sie kommt erst in die Tabelle, wenn die bessere Route verschwindet.")),
        q("e-wildcard", l("Which wildcard matches the network 192.168.4.0/22?", "Welche Wildcard passt zum Netz 192.168.4.0/22?"), same("0.0.3.255"), [same("0.0.0.255"), same("255.255.252.0"), same("0.0.4.255")], l("Wildcard = 255.255.255.255 − mask = 0.0.3.255.", "Wildcard = 255.255.255.255 − Maske = 0.0.3.255.")),
        q("e-rid", l("No router ID is set and there are no loopbacks. Which address becomes the OSPF router ID?", "Es ist keine Router-ID gesetzt und es gibt keine Loopbacks. Welche Adresse wird OSPF-Router-ID?"), l("The highest active interface address", "Die höchste aktive Interface-Adresse"), [l("The lowest interface address", "Die niedrigste Interface-Adresse"), l("0.0.0.0", "0.0.0.0"), l("The MAC address", "Die MAC-Adresse")], l("Manual ID first, then the highest loopback, then the highest active interface.", "Zuerst die manuelle ID, dann der höchste Loopback, dann das höchste aktive Interface.")),
        q("e-ipv6-short", l("Which is the correct short form of 2001:0db8:0000:0000:0001:0000:0000:0000?", "Welche ist die korrekte Kurzform von 2001:0db8:0000:0000:0001:0000:0000:0000?"), same("2001:db8:0:0:1::"), [same("2001:db8::1::"), same("2001:db8::1:0:0:0"), same("2001:db8:0:0:1:0:0:0")], l("`::` only once, for the longest run (the three groups at the end); the shorter run stays as 0:0.", "`::` nur einmal, für die längste Folge (die drei Gruppen am Ende); die kürzere bleibt 0:0.")),
        q("e-linklocal", l("Which prefix do IPv6 link-local addresses use?", "Welches Präfix nutzen IPv6-Link-Local-Adressen?"), same("fe80::/10"), [same("2000::/3"), same("ff00::/8"), same("fc00::/7")], l("Every IPv6 interface has a fe80:: address; routers use them as next hops.", "Jedes IPv6-Interface hat eine fe80::-Adresse; Router nutzen sie als Next Hops.")),
        q("e-lacp", l("Which channel-group modes form an LACP bundle?", "Welche Channel-Group-Modi bilden ein LACP-Bündel?"), l("`active` with `passive`", "`active` mit `passive`"), [l("`passive` with `passive`", "`passive` mit `passive`"), l("`on` with `active`", "`on` mit `active`"), l("`auto` with `active`", "`auto` mit `active`")], l("LACP needs at least one side that starts the negotiation: `active`.", "LACP braucht mindestens eine Seite, die die Aushandlung beginnt: `active`.")),
        q("e-po-stp", l("Two links form one port channel. What does spanning tree do with them?", "Zwei Leitungen bilden einen Port-Channel. Was macht Spanning Tree mit ihnen?"), l("Treats them as one link and blocks neither", "Behandelt sie als eine Leitung und blockiert keine"), [l("Blocks the second cable", "Blockiert das zweite Kabel"), l("Stops running on the switch", "Läuft auf dem Switch nicht mehr"), l("Elects a second root bridge", "Wählt eine zweite Root Bridge")], l("The port channel is one logical port.", "Der Port-Channel ist ein logischer Port.")),
        q("e-vip", l("Which address do the PCs use as gateway when two routers run VRRP or HSRP?", "Welche Adresse nutzen die PCs als Gateway, wenn zwei Router VRRP oder HSRP nutzen?"), l("The virtual address of the group", "Die virtuelle Adresse der Gruppe"), [l("The address of the router with the higher priority", "Die Adresse des Routers mit der höheren Priorität"), l("Both router addresses", "Beide Router-Adressen"), l("The broadcast address", "Die Broadcast-Adresse")], l("The virtual address moves between the routers; the PCs keep their setting.", "Die virtuelle Adresse wandert zwischen den Routern; die PCs behalten ihre Einstellung.")),
        q("e-preempt", l("An HSRP router with priority 150 comes back, but the one with 100 stays active. Why?", "Ein HSRP-Router mit Priorität 150 kommt zurück, aber der mit 100 bleibt aktiv. Warum?"), l("Preemption is not configured", "Preemption ist nicht konfiguriert"), [l("Lower priority wins", "Die niedrigere Priorität gewinnt"), l("The group numbers are equal", "Die Gruppennummern sind gleich"), l("HSRP never changes the active router", "HSRP wechselt den aktiven Router nie")], l("Without `standby 1 preempt` a better router waits until the active one fails.", "Ohne `standby 1 preempt` wartet ein besserer Router, bis der aktive ausfällt.")),
        q("e-ra", l("PCs get no IPv6 address although the router interface has one. What is missing most likely?", "PCs bekommen keine IPv6-Adresse, obwohl das Router-Interface eine hat. Was fehlt am wahrscheinlichsten?"), same("ipv6 unicast-routing"), [same("ip routing"), same("ipv6 route ::/0"), same("ip helper-address")], l("Without it the router sends no router advertisements.", "Ohne das sendet der Router keine Router Advertisements.")),
        q("e-ll-hop", l("Which IPv6 static route is complete?", "Welche statische IPv6-Route ist vollständig?"), same("ipv6 route ::/0 g0/1 fe80::2"), [same("ipv6 route ::/0 fe80::2"), same("ipv6 route 0.0.0.0/0 fe80::2"), same("ip route ::/0 g0/1")], l("A link-local next hop is ambiguous without the outgoing interface.", "Ein Link-Local-Next-Hop ist ohne Ausgangs-Interface nicht eindeutig.")),
    ],
};

