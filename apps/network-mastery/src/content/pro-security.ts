/**
 * Levels of the Pro course on protecting and running a network: attacks on the local network,
 * central logins, monitoring, firewalls, VPNs and quality of service. Encryption and queueing are
 * taught in lessons and questions: simulating them would only be pretence.
 */
import { analyze, canConnect, canPing, roundTrip, addressOf } from "~/lib/net/sim";
import { aaaLogin, askServers, communityAllows, ntpSource } from "~/lib/net/services";
import type { Network } from "~/lib/net/network";
import { cloud, link, pc, router, server, switch2, type Scenario } from "~/lib/net/scenario";

import { configIs, custom, ran, without } from "./goals";
import { l, q, qm, same } from "./l";
import { ROLE } from "./roles";
import type { LevelContent } from "./types";

/* ── Attacks on the local network ─────────────────────────────────────────────────────────── */

const ACCESS_VLAN = [
    "vlan 10",
    "interface range fa0/1 - 2, fa0/24, g0/1",
    "switchport mode access",
    "switchport access vlan 10",
];

const DHCP_ROUTER = [
    "ip dhcp excluded-address 192.168.10.1",
    "ip dhcp pool OFFICE",
    "network 192.168.10.0 255.255.255.0",
    "default-router 192.168.10.1",
    "interface g0/0",
    "ip address 192.168.10.1 255.255.255.0",
    "no shutdown",
];

const SNOOPING_ON = [
    "ip dhcp snooping",
    "ip dhcp snooping vlan 10",
    "no ip dhcp snooping information option",
    "interface g0/1",
    "ip dhcp snooping trust",
];

function accessLan(attacker: "ROGUE" | "EVE", config: readonly string[] = []): Scenario {
    const who =
        attacker === "ROGUE"
            ? l("Rogue server", "Fremder Server", "an unauthorised DHCP server")
            : l("Attacker", "Angreifer", "the computer that attacks the network");
    return {
        topology: {
            devices: [
                router("R1", 50, 2),
                switch2("SW1", 50, 24),
                pc("PC1", 16, 46),
                pc("PC2", 50, 50),
                pc(attacker, 84, 46, who),
            ],
            links: [
                link("R1", "g0/0", "SW1", "g0/1"),
                link("SW1", "fa0/1", "PC1", "eth0"),
                link("SW1", "fa0/2", "PC2", "eth0"),
                link("SW1", "fa0/24", attacker, "eth0"),
            ],
        },
        config: { R1: DHCP_ROUTER, SW1: [...ACCESS_VLAN, ...config] },
        hosts: {
            PC1: { dhcp: true },
            PC2: { dhcp: true },
            [attacker]:
                attacker === "ROGUE"
                    ? {
                          ip: "192.168.10.66/24",
                          dhcpServer: { network: "192.168.10.0/24", first: "192.168.10.200", gateway: "192.168.10.66" },
                      }
                    : { ip: "192.168.10.66/24", gateway: "192.168.10.1", arpSpoof: "192.168.10.1" },
        },
    };
}

/** Both PCs hold a lease from R1 that names R1 as their gateway. */
function honestLeases(network: Network): boolean {
    const analysis = analyze(network);
    return ["PC1", "PC2"].every(
        host =>
            analysis.leases.some(lease => lease.host === host && lease.server === "R1") &&
            analysis.hostAddresses.get(host)?.gateway === addressOf(network, "R1"),
    );
}

/** `port` is the only port of SW1 with this kind of trust. */
const onlyTrusted = (network: Network, kind: "dhcpTrust" | "arpTrust") =>
    Object.values(network.config("SW1").interfaces)
        .filter(iface => iface[kind])
        .map(iface => iface.name)
        .join() === "GigabitEthernet0/1";

/** The PCs' traffic to their gateway arrives there, and nobody else gets it on the way. */
const direct = (network: Network) =>
    ["PC1", "PC2"].every(host => {
        const trip = roundTrip(network, host, addressOf(network, "R1")!);
        return trip.ok && trip.there.interceptedBy === undefined;
    });

/* ── Central logins ───────────────────────────────────────────────────────────────────────── */

const AAA_LAB: Scenario = {
    topology: {
        devices: [
            router("R1", 50, 4),
            switch2("SW1", 50, 24),
            pc("PC1", 22, 46, ROLE.admin),
            server("AUTH", 78, 46, l("Login server", "Anmeldeserver", "label under a server")),
        ],
        links: [
            link("R1", "g0/0", "SW1", "g0/1"),
            link("SW1", "fa0/1", "PC1", "eth0"),
            link("SW1", "fa0/2", "AUTH", "eth0"),
        ],
    },
    config: {
        R1: [
            "interface g0/0",
            "ip address 10.0.0.1 255.255.255.0",
            "no shutdown",
            "ip domain-name example.lan",
            "crypto key generate rsa modulus 2048",
            "ip ssh version 2",
            "line vty 0 4",
            "transport input ssh",
        ],
    },
    hosts: {
        PC1: { ip: "10.0.0.10/24", gateway: "10.0.0.1" },
        AUTH: {
            ip: "10.0.0.20/24",
            gateway: "10.0.0.1",
            aaa: { type: "tacacs+", key: "TacKey-77", users: { alice: "Wonder-42" } },
        },
    },
};

/** The method list the vty lines use. */
const loginMethods = (network: Network) => {
    const config = network.config("R1");
    return config.aaa.newModel ? (config.aaa.login[config.vtyAuthList ?? "default"] ?? []) : [];
};

/** With the server gone, some local account still gets in. */
function fallbackWorks(network: Network): boolean {
    if (!network.config("R1").aaa.newModel) return false;
    const cut = without(network, "SW1", "fa0/2");
    const list = cut.config("R1").vtyAuthList ?? "default";
    return cut.config("R1").users.some(user => aaaLogin(cut, "R1", list, user.name, user.secret));
}

/* ── Monitoring ───────────────────────────────────────────────────────────────────────────── */

const MONITORING_LAB: Scenario = {
    topology: {
        devices: [
            router("R1", 50, 4),
            switch2("SW1", 50, 24),
            pc("PC1", 16, 46, ROLE.admin),
            pc("PC2", 50, 50, ROLE.guests),
            server("NMS", 84, 46, l("Management server", "Management-Server", "label under a server")),
        ],
        links: [
            link("R1", "g0/0", "SW1", "g0/1"),
            link("SW1", "fa0/1", "PC1", "eth0"),
            link("SW1", "fa0/2", "PC2", "eth0"),
            link("SW1", "fa0/3", "NMS", "eth0"),
        ],
    },
    config: {
        R1: ["interface g0/0", "ip address 10.0.0.1 255.255.255.0", "no shutdown", "snmp-server community public rw"],
    },
    hosts: {
        PC1: { ip: "10.0.0.10/24", gateway: "10.0.0.1" },
        PC2: { ip: "10.0.0.50/24", gateway: "10.0.0.1" },
        NMS: { ip: "10.0.0.20/24", gateway: "10.0.0.1", services: ["ntp", "syslog"] },
    },
};

function monitorAccess(network: Network): boolean {
    const config = network.config("R1");
    const admin = addressOf(network, "PC1")!;
    const guest = addressOf(network, "PC2")!;
    const readOnly = config.monitoring.communities.find(entry => entry.name === "Mon-7x" && entry.access === "RO");
    return Boolean(readOnly) && communityAllows(config, "Mon-7x", admin) && !communityAllows(config, "Mon-7x", guest);
}

/* ── Zone firewall ────────────────────────────────────────────────────────────────────────── */

const FIREWALL_LAB: Scenario = {
    topology: {
        devices: [
            pc("PC1", 8, 24, ROLE.office),
            router("FW", 36, 24),
            server("WEB", 36, 50, ROLE.dmzWeb),
            router("ISP", 66, 24, { label: ROLE.provider }),
            cloud("NET", 94, 24, ROLE.internet),
        ],
        links: [
            link("FW", "g0/0", "PC1", "eth0"),
            link("FW", "g0/2", "WEB", "eth0"),
            link("FW", "g0/1", "ISP", "g0/0"),
            link("ISP", "g0/1", "NET", "eth0"),
        ],
    },
    config: {
        FW: [
            "interface g0/0",
            "ip address 10.1.1.1 255.255.255.0",
            "no shutdown",
            "interface g0/1",
            "ip address 203.0.113.2 255.255.255.252",
            "no shutdown",
            "interface g0/2",
            "ip address 10.1.2.1 255.255.255.0",
            "no shutdown",
            "exit",
            "ip route 0.0.0.0 0.0.0.0 203.0.113.1",
        ],
        ISP: [
            "interface g0/0",
            "ip address 203.0.113.1 255.255.255.252",
            "no shutdown",
            "interface g0/1",
            "ip address 198.51.100.1 255.255.255.0",
            "no shutdown",
            "exit",
            "ip route 10.1.0.0 255.255.0.0 203.0.113.2",
        ],
    },
    hosts: {
        PC1: { ip: "10.1.1.10/24", gateway: "10.1.1.1" },
        WEB: { ip: "10.1.2.10/24", gateway: "10.1.2.1", services: ["http", "https", "ssh"] },
        NET: { ip: "198.51.100.10/24", gateway: "198.51.100.1", services: ["http", "https"] },
    },
};

/** Every one of the three interfaces is in a zone of its own. */
function zoned(network: Network): boolean {
    const zones = ["GigabitEthernet0/0", "GigabitEthernet0/1", "GigabitEthernet0/2"].map(
        name => network.config("FW").interfaces[name]?.zone,
    );
    return zones.every(Boolean) && new Set(zones).size === 3;
}

/* ── Tunnel ───────────────────────────────────────────────────────────────────────────────── */

const SITE = (lan: string, wan: string, gateway: string) => [
    "interface g0/0",
    `ip address ${lan} 255.255.255.0`,
    "no shutdown",
    "interface g0/1",
    `ip address ${wan} 255.255.255.252`,
    "no shutdown",
    "exit",
    `ip route 0.0.0.0 0.0.0.0 ${gateway}`,
];

const TUNNEL_LAB: Scenario = {
    topology: {
        devices: [
            pc("PC1", 6, 44, ROLE.hqServer),
            router("R1", 22, 20),
            router("ISP", 50, 20, { label: ROLE.provider }),
            router("R2", 78, 20),
            pc("PC2", 94, 44, ROLE.branch),
        ],
        links: [
            link("PC1", "eth0", "R1", "g0/0"),
            link("R1", "g0/1", "ISP", "g0/0"),
            link("ISP", "g0/1", "R2", "g0/1"),
            link("R2", "g0/0", "PC2", "eth0"),
        ],
    },
    config: {
        R1: SITE("10.1.0.1", "203.0.113.2", "203.0.113.1"),
        ISP: [
            "interface g0/0",
            "ip address 203.0.113.1 255.255.255.252",
            "no shutdown",
            "interface g0/1",
            "ip address 203.0.113.5 255.255.255.252",
            "no shutdown",
        ],
        R2: SITE("10.2.0.1", "203.0.113.6", "203.0.113.5"),
    },
    hosts: { PC1: { ip: "10.1.0.10/24", gateway: "10.1.0.1" }, PC2: { ip: "10.2.0.10/24", gateway: "10.2.0.1" } },
};

/** The router sends traffic for `address` into a tunnel. */
function intoTunnel(network: Network, device: string, address: number): boolean {
    const table = analyze(network).routes.get(device) ?? [];
    const covering = table
        .filter(route => (address & route.mask) >>> 0 === route.network)
        .sort((a, b) => b.prefix - a.prefix)[0];
    return Boolean(covering?.hops[0]?.iface.startsWith("Tunnel"));
}

/* ── The levels ───────────────────────────────────────────────────────────────────────────── */

export const ACCESS_SECURITY_LEVELS: readonly LevelContent[] = [
    {
        kind: "lesson",
        id: "l2-attacks",
        title: l("Attacks from inside the LAN", "Angriffe aus dem LAN"),
        summary: l(
            "Rogue DHCP, ARP spoofing and what the switch can do.",
            "Fremde DHCP-Server, ARP-Spoofing und was der Switch dagegen tun kann.",
        ),
        blocks: [
            {
                type: "p",
                text: l(
                    "DHCP and ARP believe whoever answers. A forgotten home router or an attacker's laptop can answer DHCP first and hand out itself as the gateway. With **ARP spoofing** a station claims the gateway's address, and the others send their traffic to it. Either way it sits in the middle and reads along.",
                    "DHCP und ARP glauben jedem, der antwortet. Ein vergessener Heimrouter oder der Laptop eines Angreifers kann beim DHCP schneller sein und sich selbst als Gateway verteilen. Beim **ARP-Spoofing** gibt sich eine Station als Gateway-Adresse aus, und die anderen schicken ihren Verkehr an sie. So oder so sitzt sie dazwischen und liest mit.",
                ),
            },
            {
                type: "p",
                text: l(
                    "**DHCP snooping** splits the switch ports in two kinds. Server messages (Offer, Acknowledge) are accepted only on **trusted** ports, the ones that lead to the real server. All other ports are untrusted. From the leases it sees, the switch builds a **binding table**: which MAC has which address on which port.",
                    "**DHCP Snooping** teilt die Switch-Ports in zwei Sorten. Servernachrichten (Offer, Acknowledge) werden nur auf **vertrauenswürdigen** (trusted) Ports angenommen, also denen zum echten Server. Alle anderen Ports sind untrusted. Aus den Leihen, die er sieht, baut der Switch eine **Binding-Tabelle**: welche MAC welche Adresse an welchem Port hat.",
                ),
            },
            {
                type: "code",
                label: "SW1(config)#",
                code: "ip dhcp snooping\nip dhcp snooping vlan 10\nip arp inspection vlan 10\ninterface g0/1\n ip dhcp snooping trust\n ip arp inspection trust",
            },
            {
                type: "p",
                text: l(
                    "**Dynamic ARP inspection** checks every ARP message on untrusted ports against that table. A claim that does not match is dropped. Devices with fixed addresses are not in the table, so their ports must be trusted (or listed by hand).",
                    "**Dynamic ARP Inspection** prüft jede ARP-Nachricht auf untrusted Ports gegen diese Tabelle. Passt die Behauptung nicht, wird sie verworfen. Geräte mit festen Adressen stehen nicht in der Tabelle, ihre Ports müssen also trusted sein (oder sie werden von Hand eingetragen).",
                ),
            },
            {
                type: "callout",
                tone: "warn",
                text: l(
                    "The switch adds **option 82** (which port the request came from) to DHCP requests. A router acting as DHCP server ignores such requests unless it is told to accept them: turn it off with `no ip dhcp snooping information option`, or use `ip dhcp relay information trust-all` on the router.",
                    "Der Switch hängt an DHCP-Anfragen die **Option 82** an (von welchem Port die Anfrage kam). Ein Router als DHCP-Server ignoriert solche Anfragen, wenn man es ihm nicht erlaubt: Schalte sie mit `no ip dhcp snooping information option` ab oder nutz `ip dhcp relay information trust-all` auf dem Router.",
                ),
            },
        ],
        takeaways: [
            l(
                "Trust only the ports towards the real server and router.",
                "Vertraue nur den Ports zum echten Server und Router.",
            ),
            l(
                "ARP inspection needs the binding table of DHCP snooping.",
                "ARP Inspection braucht die Binding-Tabelle des DHCP Snoopings.",
            ),
            l("Both are switched on per VLAN.", "Beides wird pro VLAN eingeschaltet."),
        ],
    },
    {
        kind: "exercise",
        id: "dhcp-snooping",
        title: l("Stop the rogue DHCP server", "Den fremden DHCP-Server stoppen"),
        summary: l("Only the uplink may hand out addresses.", "Nur der Uplink darf Adressen verteilen."),
        exercise: {
            kind: "lab",
            scenario: l(
                "A device on `fa0/24` of SW1 runs its own DHCP server and hands out itself (`192.168.10.66`) as the gateway. The real server is R1 behind `g0/1`. All ports are in VLAN 10. Switch on DHCP snooping so that only R1's answers get through.",
                "Ein Gerät an `fa0/24` von SW1 betreibt einen eigenen DHCP-Server und verteilt sich selbst (`192.168.10.66`) als Gateway. Der echte Server ist R1 hinter `g0/1`. Alle Ports sind in VLAN 10. Schalte DHCP Snooping so ein, dass nur die Antworten von R1 durchkommen.",
            ),
            network: accessLan("ROGUE"),
            goals: [
                configIs(
                    "on",
                    l("DHCP snooping is on for VLAN 10.", "DHCP Snooping ist für VLAN 10 eingeschaltet."),
                    "SW1",
                    config => config.snooping.enabled && config.snooping.vlans.includes(10),
                ),
                custom("trust", l("Only `g0/1` is trusted.", "Nur `g0/1` ist trusted."), network =>
                    onlyTrusted(network, "dhcpTrust"),
                ),
                custom(
                    "leases",
                    l(
                        "PC1 and PC2 get their address and gateway from R1.",
                        "PC1 und PC2 bekommen Adresse und Gateway von R1.",
                    ),
                    honestLeases,
                ),
                ran(
                    "table",
                    l(
                        "Look at the binding table with `show ip dhcp snooping binding`.",
                        "Sieh dir die Binding-Tabelle mit `show ip dhcp snooping binding` an.",
                    ),
                    "SW1",
                    /^show ip dhcp snooping binding/,
                ),
            ],
            hints: [
                l(
                    "Three global commands: `ip dhcp snooping`, `ip dhcp snooping vlan 10` and, because R1 does not accept option 82, `no ip dhcp snooping information option`.",
                    "Drei globale Befehle: `ip dhcp snooping`, `ip dhcp snooping vlan 10` und, weil R1 die Option 82 nicht annimmt, `no ip dhcp snooping information option`.",
                ),
                l(
                    "Then on the port towards R1: `interface g0/1`, `ip dhcp snooping trust`.",
                    "Dann auf dem Port zu R1: `interface g0/1`, `ip dhcp snooping trust`.",
                ),
            ],
            solution: {
                commands: {
                    SW1: [
                        "enable",
                        "configure terminal",
                        "ip dhcp snooping",
                        "ip dhcp snooping vlan 10",
                        "no ip dhcp snooping information option",
                        "interface g0/1",
                        "ip dhcp snooping trust",
                        "end",
                        "show ip dhcp snooping binding",
                    ],
                },
            },
            focus: "SW1",
            explain: l(
                "The rogue server still sends its offers, but `fa0/24` is untrusted, so the switch drops them. `ipconfig` on PC1 shows the real gateway again.",
                "Der fremde Server schickt seine Offers weiter, aber `fa0/24` ist untrusted, also verwirft der Switch sie. `ipconfig` auf PC1 zeigt wieder das echte Gateway.",
            ),
        },
    },
    {
        kind: "exercise",
        id: "arp-inspection",
        title: l("Catch the ARP spoofer", "Den ARP-Spoofer stoppen"),
        summary: l("Forged ARP answers end at the switch port.", "Gefälschte ARP-Antworten enden am Switch-Port."),
        exercise: {
            kind: "lab",
            scenario: l(
                "DHCP snooping already runs on SW1. Now the computer on `fa0/24` answers ARP requests for the gateway `192.168.10.1` with its own MAC, so the PCs' traffic goes to it. Turn on ARP inspection for VLAN 10 without cutting off R1.",
                "DHCP Snooping läuft auf SW1 bereits. Jetzt beantwortet der Rechner an `fa0/24` ARP-Anfragen nach dem Gateway `192.168.10.1` mit seiner eigenen MAC, sodass der Verkehr der PCs zu ihm läuft. Schalte ARP Inspection für VLAN 10 ein, ohne R1 abzuschneiden.",
            ),
            network: accessLan("EVE", SNOOPING_ON),
            goals: [
                configIs(
                    "on",
                    l("ARP inspection is on for VLAN 10.", "ARP Inspection ist für VLAN 10 eingeschaltet."),
                    "SW1",
                    config => config.arpInspection.includes(10),
                ),
                custom("trust", l("Only `g0/1` is trusted for ARP.", "Nur `g0/1` ist für ARP trusted."), network =>
                    onlyTrusted(network, "arpTrust"),
                ),
                custom(
                    "path",
                    l(
                        "The PCs' traffic reaches R1, not the attacker.",
                        "Der Verkehr der PCs erreicht R1, nicht den Angreifer.",
                    ),
                    direct,
                ),
                ran(
                    "check",
                    l("Check with `show ip arp inspection`.", "Prüfe mit `show ip arp inspection`."),
                    "SW1",
                    /^show ip arp inspection/,
                ),
            ],
            hints: [
                l(
                    "`ip arp inspection vlan 10` in global configuration.",
                    "`ip arp inspection vlan 10` in der globalen Konfiguration.",
                ),
                l(
                    "R1 has a fixed address and is not in the binding table: `interface g0/1`, `ip arp inspection trust`.",
                    "R1 hat eine feste Adresse und steht nicht in der Binding-Tabelle: `interface g0/1`, `ip arp inspection trust`.",
                ),
            ],
            solution: {
                commands: {
                    SW1: [
                        "enable",
                        "configure terminal",
                        "ip arp inspection vlan 10",
                        "interface g0/1",
                        "ip arp inspection trust",
                        "end",
                        "show ip arp inspection",
                    ],
                },
            },
            focus: "SW1",
            explain: l(
                "The attacker's claim \"`192.168.10.1` is at my MAC\" does not match any binding, so it is dropped on `fa0/24`. Without the trust on `g0/1`, R1's own answers would be dropped too, and nobody would reach the gateway.",
                'Die Behauptung des Angreifers "`192.168.10.1` ist bei meiner MAC" passt zu keinem Binding, also wird sie an `fa0/24` verworfen. Ohne das Vertrauen auf `g0/1` würden auch die Antworten von R1 verworfen, und niemand käme zum Gateway.',
            ),
        },
    },
    {
        kind: "lesson",
        id: "aaa",
        title: l("AAA: who may do what", "AAA: Wer darf was"),
        summary: l(
            "Central logins with RADIUS or TACACS+, and a fallback.",
            "Zentrale Anmeldung mit RADIUS oder TACACS+, mit Rückfallebene.",
        ),
        blocks: [
            {
                type: "p",
                text: l(
                    "Local users on every device do not scale: someone leaves, and you have to delete the account on fifty devices. With **AAA** the devices ask a central server. **Authentication**: who are you? **Authorization**: what may you do? **Accounting**: what did you do, and when?",
                    "Lokale Benutzer auf jedem Gerät skalieren nicht: Geht jemand, musst du das Konto auf fünfzig Geräten löschen. Mit **AAA** fragen die Geräte einen zentralen Server. **Authentication**: Wer bist du? **Authorization**: Was darfst du? **Accounting**: Was hast du wann getan?",
                ),
            },
            {
                type: "table",
                head: [l("Property", "Eigenschaft"), same("RADIUS"), same("TACACS+")],
                rows: [
                    [l("Transport", "Transport"), same("UDP 1812, 1813"), same("TCP 49")],
                    [
                        l("Hides", "Verbirgt"),
                        l("Only the password", "Nur das Passwort"),
                        l("The whole message body", "Den ganzen Nachrichteninhalt"),
                    ],
                    [
                        l("Typical use", "Typischer Einsatz"),
                        l("Users joining the network (Wi-Fi, VPN)", "Benutzer, die ins Netz kommen (WLAN, VPN)"),
                        l("Administrators logging in to devices", "Admins, die sich an Geräten anmelden"),
                    ],
                ],
            },
            {
                type: "code",
                label: "R1(config)#",
                code: "username rescue secret Fallback-1\naaa new-model\ntacacs server AUTH\n address ipv4 10.0.0.20\n key TacKey-77\n exit\naaa authentication login default group tacacs+ local",
            },
            {
                type: "p",
                text: l(
                    "The last line is a **method list**, tried from left to right. The next method is used only when the one before gives **no answer**: if the server says the password is wrong, that is final. `local` at the end lets you in while the server is down.",
                    "Die letzte Zeile ist eine **Methodenliste**, die von links nach rechts durchlaufen wird. Die nächste Methode kommt nur dran, wenn die vorige **nicht antwortet**: Sagt der Server, das Passwort sei falsch, ist das endgültig. `local` am Ende lässt dich rein, während der Server ausfällt.",
                ),
            },
            {
                type: "callout",
                tone: "warn",
                text: l(
                    "Create the local fallback user **before** `aaa new-model`, and test with a second session before you close the first. Otherwise a typo in the server key can lock you out.",
                    "Leg den lokalen Notfallbenutzer **vor** `aaa new-model` an und teste mit einer zweiten Sitzung, bevor du die erste schließt. Sonst kann dich ein Tippfehler im Server-Schlüssel aussperren.",
                ),
            },
        ],
        takeaways: [
            l("Authentication, authorization, accounting.", "Authentication, Authorization, Accounting."),
            l(
                "TACACS+ for device admins, RADIUS for network access.",
                "TACACS+ für Geräte-Admins, RADIUS für den Netzzugang.",
            ),
            l(
                "Always keep a local fallback at the end of the list.",
                "Behalte immer einen lokalen Rückfall am Ende der Liste.",
            ),
        ],
    },
    {
        kind: "exercise",
        id: "aaa-login",
        title: l("Log in through the server", "Über den Server anmelden"),
        summary: l(
            "TACACS+ first, a local account as the fallback.",
            "Zuerst TACACS+, ein lokales Konto als Rückfall.",
        ),
        exercise: {
            kind: "lab",
            scenario: l(
                "A TACACS+ server runs at `10.0.0.20` with the key `TacKey-77`; it knows `alice` with the password `Wonder-42`. Let R1 ask it for SSH logins and fall back to local accounts when it is down: create the local user `rescue` (password of your choice), enable AAA, add the server, log the sessions to it, and then log in from PC1 as alice.",
                "Ein TACACS+-Server läuft unter `10.0.0.20` mit dem Schlüssel `TacKey-77`; er kennt `alice` mit dem Passwort `Wonder-42`. Lass R1 bei SSH-Anmeldungen dort fragen und auf lokale Konten zurückfallen, wenn er ausfällt: Leg den lokalen Benutzer `rescue` an (Passwort nach Wahl), schalte AAA ein, trag den Server ein, lass die Sitzungen dort protokollieren und melde dich dann von PC1 als alice an.",
            ),
            network: AAA_LAB,
            goals: [
                custom(
                    "server",
                    l(
                        "R1 reaches the server with the right key: it accepts alice.",
                        "R1 erreicht den Server mit dem richtigen Schlüssel: Er akzeptiert alice.",
                    ),
                    network => askServers(network, "R1", "tacacs+", "alice", "Wonder-42") === "accept",
                ),
                custom(
                    "list",
                    l(
                        "Logins ask TACACS+ first, then the local accounts.",
                        "Anmeldungen fragen zuerst TACACS+, dann die lokalen Konten.",
                    ),
                    network => loginMethods(network).join() === "group tacacs+,local",
                ),
                custom(
                    "fallback",
                    l(
                        "With the server down, the local account still gets in.",
                        "Fällt der Server aus, kommt das lokale Konto trotzdem rein.",
                    ),
                    fallbackWorks,
                ),
                configIs(
                    "accounting",
                    l(
                        "Exec sessions are recorded on the server.",
                        "Exec-Sitzungen werden auf dem Server protokolliert.",
                    ),
                    "R1",
                    config =>
                        /^(start-stop|stop-only) group tacacs\+$/.test(config.aaa.accounting["exec default"] ?? ""),
                ),
                ran(
                    "login",
                    l(
                        "Log in from PC1 with `ssh -l alice 10.0.0.1`.",
                        "Melde dich von PC1 mit `ssh -l alice 10.0.0.1` an.",
                    ),
                    "PC1",
                    /^ssh alice@R1/,
                ),
            ],
            hints: [
                l(
                    "`username rescue secret …`, `aaa new-model`, then `tacacs server AUTH` with `address ipv4 10.0.0.20` and `key TacKey-77`.",
                    "`username rescue secret …`, `aaa new-model`, dann `tacacs server AUTH` mit `address ipv4 10.0.0.20` und `key TacKey-77`.",
                ),
                l(
                    "`aaa authentication login default group tacacs+ local` and `aaa accounting exec default start-stop group tacacs+`.",
                    "`aaa authentication login default group tacacs+ local` und `aaa accounting exec default start-stop group tacacs+`.",
                ),
            ],
            solution: {
                commands: {
                    R1: [
                        "enable",
                        "configure terminal",
                        "username rescue secret Fallback-1",
                        "aaa new-model",
                        "tacacs server AUTH",
                        "address ipv4 10.0.0.20",
                        "key TacKey-77",
                        "exit",
                        "aaa authentication login default group tacacs+ local",
                        "aaa accounting exec default start-stop group tacacs+",
                        "end",
                    ],
                    PC1: ["ssh -l alice 10.0.0.1", "Wonder-42"],
                },
            },
            focus: "R1",
            explain: l(
                "alice exists only on the server, yet she can log in to R1, and to every other device set up this way. `test aaa group tacacs+ alice Wonder-42 legacy` checks the server without a login.",
                "alice gibt es nur auf dem Server, trotzdem kann sie sich an R1 anmelden, und an jedem anderen so eingerichteten Gerät. `test aaa group tacacs+ alice Wonder-42 legacy` prüft den Server ohne Anmeldung.",
            ),
        },
    },
];

export const EDGE_LEVELS: readonly LevelContent[] = [
    {
        kind: "lesson",
        id: "monitoring",
        title: l("Time, logs and monitoring", "Zeit, Logs und Monitoring"),
        summary: l("NTP, Syslog and SNMP keep you informed.", "NTP, Syslog und SNMP halten dich auf dem Laufenden."),
        blocks: [
            {
                type: "p",
                text: l(
                    "To find out what happened, you need the messages of every device in one place, with times that agree. **NTP** (UDP 123) sets the clocks from a time server. Its **stratum** says how far that server is from a reference clock: smaller is closer.",
                    "Um herauszufinden, was passiert ist, brauchst du die Meldungen aller Geräte an einem Ort, mit übereinstimmenden Zeiten. **NTP** (UDP 123) stellt die Uhren nach einem Zeitserver. Sein **Stratum** sagt, wie weit dieser von einer Referenzuhr entfernt ist: je kleiner, desto näher.",
                ),
            },
            {
                type: "p",
                text: l(
                    "**Syslog** (UDP 514) sends log messages to a server. Every message has a **severity** from 0 to 7. `logging trap warnings` sends severity 4 and everything more serious, that is 0 to 4.",
                    "**Syslog** (UDP 514) schickt Log-Meldungen an einen Server. Jede Meldung hat einen **Schweregrad** von 0 bis 7. `logging trap warnings` sendet Grad 4 und alles Schwerere, also 0 bis 4.",
                ),
            },
            {
                type: "table",
                head: [l("Level", "Stufe"), l("Name", "Name"), l("Level", "Stufe"), l("Name", "Name")],
                rows: [
                    [same("0"), same("emergencies"), same("4"), same("warnings")],
                    [same("1"), same("alerts"), same("5"), same("notifications")],
                    [same("2"), same("critical"), same("6"), same("informational")],
                    [same("3"), same("errors"), same("7"), same("debugging")],
                ],
            },
            {
                type: "code",
                label: "R1(config)#",
                code: "ntp server 10.0.0.20\nservice timestamps log datetime msec\nlogging host 10.0.0.20\nlogging trap warnings\naccess-list 10 permit host 10.0.0.10\nsnmp-server community Mon-7x ro 10",
            },
            {
                type: "p",
                text: l(
                    "**SNMP** (UDP 161) lets a management station read values such as traffic counters; devices report events on their own with traps (UDP 162). In version 2c the **community** string is a password sent in clear text: use read-only access, limit it with an ACL, and prefer **SNMPv3**, which authenticates and encrypts.",
                    "**SNMP** (UDP 161) lässt eine Managementstation Werte wie Verkehrszähler lesen; Ereignisse melden die Geräte von sich aus mit Traps (UDP 162). In Version 2c ist der **Community**-String ein Passwort im Klartext: Gib nur Lesezugriff, beschränk ihn mit einer ACL und nimm lieber **SNMPv3**, das authentifiziert und verschlüsselt.",
                ),
            },
        ],
        takeaways: [
            l("Synchronised clocks make logs comparable.", "Synchronisierte Uhren machen Logs vergleichbar."),
            l("Lower severity number, more serious message.", "Kleinere Schweregrad-Zahl, ernstere Meldung."),
            l("Never leave a community `public` or writable.", "Lass nie eine Community `public` oder beschreibbar."),
        ],
    },
    {
        kind: "exercise",
        id: "monitoring-setup",
        title: l("Make a router report", "Einen Router berichten lassen"),
        summary: l("Set the time, ship the logs, lock down SNMP.", "Zeit stellen, Logs verschicken, SNMP absichern."),
        exercise: {
            kind: "lab",
            scenario: l(
                "The server `10.0.0.20` offers NTP and takes syslog messages. On R1: take the time from it, stamp log messages with date and milliseconds, send warnings and worse to it, remove the community `public`, and allow only the admin PC (`10.0.0.10`) to read with the community `Mon-7x`. Check from PC1 with `snmpget`.",
                "Der Server `10.0.0.20` bietet NTP und nimmt Syslog-Meldungen an. Auf R1: Hol die Zeit von ihm, versieh Log-Meldungen mit Datum und Millisekunden, schick Warnungen und Schlimmeres an ihn, entferne die Community `public` und erlaube nur dem Admin-PC (`10.0.0.10`), mit der Community `Mon-7x` zu lesen. Prüfe von PC1 aus mit `snmpget`.",
            ),
            network: MONITORING_LAB,
            goals: [
                custom(
                    "time",
                    l(
                        "R1's clock is synchronised with `10.0.0.20`.",
                        "Die Uhr von R1 ist mit `10.0.0.20` synchronisiert.",
                    ),
                    network => ntpSource(network, "R1") === addressOf(network, "NMS"),
                ),
                configIs(
                    "stamps",
                    l("Log messages carry date and time.", "Log-Meldungen tragen Datum und Uhrzeit."),
                    "R1",
                    config => config.monitoring.logTimestamps,
                ),
                custom(
                    "syslog",
                    l("Warnings and worse go to `10.0.0.20`.", "Warnungen und Schlimmeres gehen an `10.0.0.20`."),
                    network => {
                        const monitoring = network.config("R1").monitoring;
                        return monitoring.logHosts.includes(addressOf(network, "NMS")!) && monitoring.logTrap === 4;
                    },
                ),
                configIs(
                    "public",
                    l(
                        "No community `public` and none with write access.",
                        "Keine Community `public` und keine mit Schreibzugriff.",
                    ),
                    "R1",
                    config =>
                        config.monitoring.communities.every(entry => entry.name !== "public" && entry.access === "RO"),
                ),
                custom(
                    "readonly",
                    l(
                        "`Mon-7x` reads only, and only from the admin PC.",
                        "`Mon-7x` liest nur, und nur vom Admin-PC aus.",
                    ),
                    monitorAccess,
                ),
                ran(
                    "ask",
                    l(
                        "Read the router's name from PC1 with `snmpget`.",
                        "Lies von PC1 aus den Namen des Routers mit `snmpget`.",
                    ),
                    "PC1",
                    /^snmpget Mon-7x/,
                ),
                ran(
                    "status",
                    l("Check the clock with `show ntp status`.", "Prüfe die Uhr mit `show ntp status`."),
                    "R1",
                    /^show ntp status/,
                ),
            ],
            hints: [
                l(
                    "`ntp server`, `service timestamps log datetime msec`, `logging host` and `logging trap warnings`.",
                    "`ntp server`, `service timestamps log datetime msec`, `logging host` und `logging trap warnings`.",
                ),
                l(
                    "`no snmp-server community public`, `access-list 10 permit host 10.0.0.10`, `snmp-server community Mon-7x ro 10`. From PC1: `snmpget -v2c -c Mon-7x 10.0.0.1 sysName.0`.",
                    "`no snmp-server community public`, `access-list 10 permit host 10.0.0.10`, `snmp-server community Mon-7x ro 10`. Von PC1: `snmpget -v2c -c Mon-7x 10.0.0.1 sysName.0`.",
                ),
            ],
            solution: {
                commands: {
                    R1: [
                        "enable",
                        "configure terminal",
                        "ntp server 10.0.0.20",
                        "service timestamps log datetime msec",
                        "logging host 10.0.0.20",
                        "logging trap warnings",
                        "no snmp-server community public",
                        "access-list 10 permit host 10.0.0.10",
                        "snmp-server community Mon-7x ro 10",
                        "end",
                        "show ntp status",
                    ],
                    PC1: ["snmpget -v2c -c Mon-7x 10.0.0.1 sysName.0"],
                },
            },
            focus: "R1",
            explain: l(
                "Ask with the same community from PC2 and you get only a timeout: the ACL drops the request without a reply, so a stranger learns nothing.",
                "Fragst du mit derselben Community von PC2, bekommst du nur einen Timeout: Die ACL verwirft die Anfrage ohne Antwort, ein Fremder erfährt also nichts.",
            ),
        },
    },
    {
        kind: "lesson",
        id: "firewalls",
        title: l("Firewalls and zones", "Firewalls und Zonen"),
        summary: l(
            "Stateful filtering between inside, outside and DMZ.",
            "Zustandsbehaftetes Filtern zwischen innen, außen und DMZ.",
        ),
        blocks: [
            {
                type: "p",
                text: l(
                    "An ACL judges every packet on its own. A **stateful firewall** remembers connections: when the inside starts one, the answers are let back in without a rule of their own, and nothing else is.",
                    "Eine ACL beurteilt jedes Paket für sich. Eine **zustandsbehaftete Firewall** merkt sich Verbindungen: Beginnt die Innenseite eine, dürfen die Antworten ohne eigene Regel zurück, und sonst nichts.",
                ),
            },
            {
                type: "p",
                text: l(
                    "A **zone firewall** groups interfaces into zones, for example INSIDE, OUTSIDE and **DMZ** (the zone for servers that the internet may reach). Within a zone traffic flows freely. Between zones everything is dropped until a **zone pair** (one direction) has a policy.",
                    "Eine **Zonen-Firewall** fasst Interfaces zu Zonen zusammen, zum Beispiel INSIDE, OUTSIDE und **DMZ** (die Zone für Server, die aus dem Internet erreichbar sein dürfen). Innerhalb einer Zone fließt der Verkehr frei. Zwischen Zonen wird alles verworfen, bis ein **Zonenpaar** (eine Richtung) eine Regel hat.",
                ),
            },
            {
                type: "code",
                label: "FW(config)#",
                code: "zone security INSIDE\nzone security OUTSIDE\nclass-map type inspect match-any OFFICE\n match protocol http\n match protocol https\npolicy-map type inspect OUT-POLICY\n class type inspect OFFICE\n  inspect\nzone-pair security IN-OUT source INSIDE destination OUTSIDE\n service-policy type inspect OUT-POLICY\ninterface g0/0\n zone-member security INSIDE",
            },
            {
                type: "table",
                head: [l("Action", "Aktion"), l("Effect", "Wirkung")],
                rows: [
                    [
                        same("`inspect`"),
                        l(
                            "Allow, and remember the connection for the answers",
                            "Erlauben und die Verbindung für die Antworten merken",
                        ),
                    ],
                    [
                        same("`pass`"),
                        l(
                            "Allow this direction only; answers need their own zone pair",
                            "Nur diese Richtung erlauben; Antworten brauchen ein eigenes Zonenpaar",
                        ),
                    ],
                    [
                        same("`drop`"),
                        l(
                            "Discard (the default for everything not matched)",
                            "Verwerfen (Standard für alles, was nicht passt)",
                        ),
                    ],
                ],
            },
        ],
        takeaways: [
            l(
                "Stateful: answers come back without their own rule.",
                "Zustandsbehaftet: Antworten kommen ohne eigene Regel zurück.",
            ),
            l(
                "Between zones, nothing passes without a zone pair and a policy.",
                "Zwischen Zonen geht nichts ohne Zonenpaar und Regel.",
            ),
            l(
                "Public servers belong in a DMZ, not in the office network.",
                "Öffentliche Server gehören in eine DMZ, nicht ins Büronetz.",
            ),
        ],
    },
    {
        kind: "exercise",
        id: "zone-firewall",
        title: l("Three zones", "Drei Zonen"),
        summary: l(
            "Office, DMZ and internet, each with exactly what it needs.",
            "Büro, DMZ und Internet, jedes mit genau dem, was es braucht.",
        ),
        exercise: {
            kind: "lab",
            scenario: l(
                "FW connects the office (`g0/0`), the internet (`g0/1`) and a web server in a DMZ (`g0/2`, `10.1.2.10`). Put them in three zones. The office may use web and ping towards the internet and the DMZ. The internet may reach only the web server, only with HTTP and HTTPS. Nothing else starts from the internet or the DMZ.",
                "FW verbindet das Büro (`g0/0`), das Internet (`g0/1`) und einen Webserver in einer DMZ (`g0/2`, `10.1.2.10`). Leg sie in drei Zonen. Das Büro darf Web und Ping ins Internet und in die DMZ nutzen. Das Internet darf nur den Webserver erreichen, und nur mit HTTP und HTTPS. Sonst beginnt nichts aus dem Internet oder der DMZ.",
            ),
            network: FIREWALL_LAB,
            goals: [
                custom(
                    "zones",
                    l(
                        "The three interfaces are in three different zones.",
                        "Die drei Interfaces liegen in drei verschiedenen Zonen.",
                    ),
                    zoned,
                ),
                custom(
                    "office",
                    l(
                        "PC1 reaches the internet server by ping, HTTP and HTTPS.",
                        "PC1 erreicht den Internet-Server per Ping, HTTP und HTTPS.",
                    ),
                    network =>
                        zoned(network) &&
                        canPing(network, "PC1", "NET") &&
                        canConnect(network, "PC1", "NET", 80) &&
                        canConnect(network, "PC1", "NET", 443),
                ),
                custom(
                    "dmz",
                    l(
                        "The office and the internet open the web server with HTTP and HTTPS.",
                        "Büro und Internet öffnen den Webserver per HTTP und HTTPS.",
                    ),
                    network =>
                        zoned(network) &&
                        ["PC1", "NET"].every(
                            from => canConnect(network, from, "WEB", 80) && canConnect(network, from, "WEB", 443),
                        ),
                ),
                custom(
                    "shut",
                    l(
                        "From the internet there is no SSH to the web server and nothing reaches PC1.",
                        "Aus dem Internet gibt es kein SSH zum Webserver, und nichts erreicht PC1.",
                    ),
                    network =>
                        zoned(network) && !canConnect(network, "NET", "WEB", 22) && !canPing(network, "NET", "PC1"),
                ),
                custom(
                    "dmzshut",
                    l(
                        "The web server cannot start anything towards the office.",
                        "Der Webserver kann nichts in Richtung Büro beginnen.",
                    ),
                    network => zoned(network) && !canPing(network, "WEB", "PC1"),
                ),
                custom(
                    "check",
                    l(
                        "Look at the zone pairs with `show zone-pair security`.",
                        "Sieh dir die Zonenpaare mit `show zone-pair security` an.",
                    ),
                    network =>
                        (network.executed.get("FW") ?? []).some(line => /^show (zone-pair|policy-map)/.test(line)),
                ),
            ],
            hints: [
                l(
                    "Three `zone security` zones, `zone-member security` on each interface. Then per direction: a class map, a policy map with `inspect`, a zone pair.",
                    "Drei Zonen mit `zone security`, `zone-member security` auf jedem Interface. Dann pro Richtung: eine Class-Map, eine Policy-Map mit `inspect`, ein Zonenpaar.",
                ),
                l(
                    "Three zone pairs: inside to outside, inside to DMZ, outside to DMZ. The last one may match only `http` and `https`.",
                    "Drei Zonenpaare: innen nach außen, innen zur DMZ, außen zur DMZ. Das letzte darf nur `http` und `https` treffen.",
                ),
            ],
            solution: {
                commands: {
                    FW: [
                        "enable",
                        "configure terminal",
                        "zone security INSIDE",
                        "zone security OUTSIDE",
                        "zone security DMZ",
                        "interface g0/0",
                        "zone-member security INSIDE",
                        "interface g0/1",
                        "zone-member security OUTSIDE",
                        "interface g0/2",
                        "zone-member security DMZ",
                        "exit",
                        "class-map type inspect match-any OFFICE",
                        "match protocol http",
                        "match protocol https",
                        "match protocol icmp",
                        "class-map type inspect match-any WEB-ONLY",
                        "match protocol http",
                        "match protocol https",
                        "policy-map type inspect OFFICE-POLICY",
                        "class type inspect OFFICE",
                        "inspect",
                        "policy-map type inspect PUBLIC-POLICY",
                        "class type inspect WEB-ONLY",
                        "inspect",
                        "exit",
                        "exit",
                        "zone-pair security IN-OUT source INSIDE destination OUTSIDE",
                        "service-policy type inspect OFFICE-POLICY",
                        "zone-pair security IN-DMZ source INSIDE destination DMZ",
                        "service-policy type inspect OFFICE-POLICY",
                        "zone-pair security OUT-DMZ source OUTSIDE destination DMZ",
                        "service-policy type inspect PUBLIC-POLICY",
                        "end",
                        "show zone-pair security",
                    ],
                },
            },
            focus: "FW",
            explain: l(
                "There is no zone pair from the internet to the office, so nothing can start there. The office's pages still arrive, because `inspect` remembers who asked.",
                "Es gibt kein Zonenpaar vom Internet ins Büro, also kann von dort nichts beginnen. Die Seiten fürs Büro kommen trotzdem an, weil `inspect` sich merkt, wer gefragt hat.",
            ),
        },
    },
    {
        kind: "lesson",
        id: "vpn",
        title: l("VPN: private over public", "VPN: privat über öffentlich"),
        summary: l("Tunnels, IPsec, and what each part protects.", "Tunnel, IPsec und was welcher Teil schützt."),
        blocks: [
            {
                type: "p",
                text: l(
                    "A **VPN** connects networks or people over the internet as if a private cable joined them. **Site-to-site** VPNs link two offices through their routers or firewalls. **Remote access** VPNs link one laptop or phone to the company.",
                    "Ein **VPN** verbindet Netze oder Personen über das Internet, als läge ein privates Kabel dazwischen. **Site-to-Site**-VPNs verbinden zwei Standorte über ihre Router oder Firewalls. **Remote-Access**-VPNs verbinden einen Laptop oder ein Telefon mit der Firma.",
                ),
            },
            {
                type: "p",
                text: l(
                    "A **tunnel** puts the whole private packet inside a new one with public addresses. **GRE** does exactly that and nothing more: routing protocols and private addresses cross the internet, but **nothing is encrypted**. The extra headers leave less room per packet, so tunnel interfaces use a smaller MTU.",
                    "Ein **Tunnel** steckt das ganze private Paket in ein neues mit öffentlichen Adressen. **GRE** tut genau das und nicht mehr: Routing-Protokolle und private Adressen queren das Internet, aber **nichts ist verschlüsselt**. Die zusätzlichen Header lassen weniger Platz pro Paket, deshalb nutzen Tunnel-Interfaces eine kleinere MTU.",
                ),
            },
            {
                type: "table",
                head: [l("Part of IPsec", "Teil von IPsec"), l("Job", "Aufgabe")],
                rows: [
                    [
                        same("IKEv2 (UDP 500, 4500)"),
                        l(
                            "The two ends prove who they are and agree on keys",
                            "Beide Enden weisen sich aus und einigen sich auf Schlüssel",
                        ),
                    ],
                    [
                        same("ESP"),
                        l(
                            "Encrypts the packets and detects changes",
                            "Verschlüsselt die Pakete und erkennt Veränderungen",
                        ),
                    ],
                    [
                        l("Tunnel mode", "Tunnel-Modus"),
                        l(
                            "Protects the whole original packet, addresses included",
                            "Schützt das ganze Originalpaket samt Adressen",
                        ),
                    ],
                    [
                        l("Transport mode", "Transport-Modus"),
                        l(
                            "Protects only the payload and keeps the IP header",
                            "Schützt nur die Nutzdaten und behält den IP-Header",
                        ),
                    ],
                ],
            },
            {
                type: "p",
                text: l(
                    "In practice GRE is often wrapped in IPsec: GRE carries the routing, IPsec keeps it secret. For remote users, VPNs based on **TLS** get through almost any network because they look like HTTPS; **WireGuard** is a newer, lean alternative.",
                    "In der Praxis wird GRE oft in IPsec verpackt: GRE trägt das Routing, IPsec hält es geheim. Für Benutzer unterwegs kommen VPNs auf Basis von **TLS** durch fast jedes Netz, weil sie wie HTTPS aussehen; **WireGuard** ist eine neuere, schlanke Alternative.",
                ),
            },
        ],
        takeaways: [
            l(
                "A tunnel wraps packets; only encryption makes it private.",
                "Ein Tunnel verpackt Pakete; erst Verschlüsselung macht ihn privat.",
            ),
            l(
                "IKEv2 agrees on keys, ESP protects the data.",
                "IKEv2 handelt die Schlüssel aus, ESP schützt die Daten.",
            ),
            l(
                "Site-to-site for offices, remote access for people.",
                "Site-to-Site für Standorte, Remote Access für Personen.",
            ),
        ],
    },
    {
        kind: "exercise",
        id: "vpn-tunnel",
        title: l("Build a tunnel between two sites", "Einen Tunnel zwischen zwei Standorten bauen"),
        summary: l(
            "GRE across a provider that knows nothing of your networks.",
            "GRE über einen Provider, der deine Netze nicht kennt.",
        ),
        exercise: {
            kind: "lab",
            scenario: l(
                "R1 (`203.0.113.2`) and R2 (`203.0.113.6`) reach each other through the provider, which has no routes to `10.1.0.0/24` or `10.2.0.0/24`. Build a GRE tunnel with `10.99.0.1/30` on R1 and `10.99.0.2/30` on R2, sourced from `g0/1`, and route the other site's LAN through it.",
                "R1 (`203.0.113.2`) und R2 (`203.0.113.6`) erreichen sich über den Provider, der keine Routen zu `10.1.0.0/24` oder `10.2.0.0/24` hat. Bau einen GRE-Tunnel mit `10.99.0.1/30` auf R1 und `10.99.0.2/30` auf R2, mit `g0/1` als Quelle, und route das LAN der Gegenseite hindurch.",
            ),
            network: TUNNEL_LAB,
            goals: [
                custom(
                    "tunnel",
                    l("The tunnel works: R1 reaches `10.99.0.2`.", "Der Tunnel steht: R1 erreicht `10.99.0.2`."),
                    network => canPing(network, "R1", "10.99.0.2"),
                ),
                custom(
                    "route1",
                    l("R1 sends `10.2.0.0/24` into the tunnel.", "R1 schickt `10.2.0.0/24` in den Tunnel."),
                    network => intoTunnel(network, "R1", addressOf(network, "PC2")!),
                ),
                custom(
                    "route2",
                    l("R2 sends `10.1.0.0/24` into the tunnel.", "R2 schickt `10.1.0.0/24` in den Tunnel."),
                    network => intoTunnel(network, "R2", addressOf(network, "PC1")!),
                ),
                custom("reach", l("PC1 reaches PC2.", "PC1 erreicht PC2."), network => canPing(network, "PC1", "PC2")),
                ran(
                    "trace",
                    l("Follow the path with `tracert` from PC1.", "Verfolge den Weg mit `tracert` von PC1 aus."),
                    "PC1",
                    /^tracert 10\.2\.0\.10/,
                ),
            ],
            hints: [
                l(
                    "`interface tunnel0`, then `ip address`, `tunnel source g0/1` and `tunnel destination` with the public address of the other router.",
                    "`interface tunnel0`, dann `ip address`, `tunnel source g0/1` und `tunnel destination` mit der öffentlichen Adresse des anderen Routers.",
                ),
                l(
                    "Then a static route on each side: `ip route <other LAN> 255.255.255.0 <other tunnel address>`.",
                    "Dann auf jeder Seite eine statische Route: `ip route <anderes LAN> 255.255.255.0 <andere Tunneladresse>`.",
                ),
            ],
            solution: {
                commands: {
                    R1: [
                        "enable",
                        "configure terminal",
                        "interface tunnel0",
                        "ip address 10.99.0.1 255.255.255.252",
                        "tunnel source g0/1",
                        "tunnel destination 203.0.113.6",
                        "exit",
                        "ip route 10.2.0.0 255.255.255.0 10.99.0.2",
                        "end",
                    ],
                    R2: [
                        "enable",
                        "configure terminal",
                        "interface tunnel0",
                        "ip address 10.99.0.2 255.255.255.252",
                        "tunnel source g0/1",
                        "tunnel destination 203.0.113.2",
                        "exit",
                        "ip route 10.1.0.0 255.255.255.0 10.99.0.1",
                        "end",
                    ],
                    PC1: ["tracert 10.2.0.10"],
                },
            },
            focus: "R1",
            explain: l(
                "The trace shows the tunnel address of R2 as one hop: the provider's routers are invisible inside the tunnel. They can still read every packet, so real sites add IPsec on top.",
                "Die Ablaufverfolgung zeigt die Tunneladresse von R2 als einen Hop: Die Router des Providers sind im Tunnel unsichtbar. Lesen können sie trotzdem jedes Paket, deshalb legen echte Standorte IPsec darüber.",
            ),
        },
    },
    {
        kind: "exercise",
        id: "vpn-terms",
        title: l("VPN terms", "VPN-Begriffe"),
        summary: l("Which part does what?", "Welcher Teil macht was?"),
        exercise: {
            kind: "match",
            prompt: l("Match each term with its job.", "Ordne jedem Begriff seine Aufgabe zu."),
            pairs: [
                {
                    id: "gre",
                    left: same("GRE"),
                    right: l(
                        "Carries packets in a tunnel without encrypting them",
                        "Trägt Pakete in einem Tunnel, ohne sie zu verschlüsseln",
                    ),
                },
                {
                    id: "ike",
                    left: same("IKEv2"),
                    right: l(
                        "Authenticates both ends and agrees on keys",
                        "Authentifiziert beide Enden und handelt Schlüssel aus",
                    ),
                },
                {
                    id: "esp",
                    left: same("ESP"),
                    right: l(
                        "Encrypts and checks the integrity of each packet",
                        "Verschlüsselt jedes Paket und prüft seine Unversehrtheit",
                    ),
                },
                {
                    id: "site",
                    left: same("Site-to-site"),
                    right: l(
                        "Joins two office networks through their gateways",
                        "Verbindet zwei Standortnetze über ihre Gateways",
                    ),
                },
                {
                    id: "remote",
                    left: same("Remote access"),
                    right: l(
                        "Connects a single user's device to the company",
                        "Verbindet das Gerät eines einzelnen Benutzers mit der Firma",
                    ),
                },
            ],
            explain: l(
                "GRE and IPsec are often combined. IKEv2 builds the trust, ESP does the work on every packet.",
                "GRE und IPsec werden oft kombiniert. IKEv2 schafft das Vertrauen, ESP macht die Arbeit an jedem Paket.",
            ),
        },
    },
];

export const QOS_LEVELS: readonly LevelContent[] = [
    {
        kind: "lesson",
        id: "qos",
        title: l("Quality of service", "Quality of Service"),
        summary: l("When a link is full, decide who waits.", "Wenn eine Leitung voll ist, entscheiden, wer wartet."),
        blocks: [
            {
                type: "p",
                text: l(
                    "When more arrives than a link can carry, packets queue up, and in one queue a large download makes a phone call stutter. **QoS** does not add bandwidth: it decides which traffic goes first. Voice needs little bandwidth but little **delay** (up to about 150 ms one way), **jitter** (variation of delay) and **loss**.",
                    "Kommt mehr an, als eine Leitung tragen kann, stauen sich die Pakete, und in einer einzigen Warteschlange lässt ein großer Download ein Telefonat stottern. **QoS** schafft keine Bandbreite: Es entscheidet, welcher Verkehr zuerst drankommt. Sprache braucht wenig Bandbreite, aber wenig **Verzögerung** (bis etwa 150 ms in eine Richtung), **Jitter** (Schwankung der Verzögerung) und **Verlust**.",
                ),
            },
            {
                type: "p",
                text: l(
                    "First traffic is **classified** and **marked**, so later devices can read the class from the header. In the IP header the field is **DSCP** (6 bits); on a trunk the 802.1Q tag has 3 bits, **CoS**. Mark close to the source, and do not trust marks a PC sets itself.",
                    "Zuerst wird der Verkehr **klassifiziert** und **markiert**, damit spätere Geräte die Klasse am Header ablesen. Im IP-Header heißt das Feld **DSCP** (6 Bits); auf einem Trunk hat das 802.1Q-Tag 3 Bits, **CoS**. Markiere nah an der Quelle und vertrau keinen Markierungen, die ein PC selbst setzt.",
                ),
            },
            {
                type: "table",
                head: [same("DSCP"), l("Value", "Wert"), l("Used for", "Verwendet für")],
                rows: [
                    [same("EF"), same("46"), l("Voice", "Sprache")],
                    [same("AF41"), same("34"), l("Video conferences", "Videokonferenzen")],
                    [same("CS3"), same("24"), l("Call signalling", "Gesprächssignalisierung")],
                    [same("BE (0)"), same("0"), l("Everything else, best effort", "Alles andere, Best Effort")],
                ],
            },
            {
                type: "list",
                items: [
                    l(
                        "**Queuing**: several queues; voice gets a priority queue with a limit, the others share the rest by weight.",
                        "**Queuing**: mehrere Warteschlangen; Sprache bekommt eine begrenzte Prioritätsschlange, die anderen teilen den Rest nach Gewicht.",
                    ),
                    l(
                        "**Policing**: traffic above the allowed rate is dropped or re-marked at once.",
                        "**Policing**: Verkehr über der erlaubten Rate wird sofort verworfen oder ummarkiert.",
                    ),
                    l(
                        "**Shaping**: traffic above the rate waits in a buffer and is sent later.",
                        "**Shaping**: Verkehr über der Rate wartet in einem Puffer und wird später gesendet.",
                    ),
                    l(
                        "**Early drop** (WRED): a few TCP packets are dropped before the queue is full, so senders slow down in time.",
                        "**Early Drop** (WRED): Einige TCP-Pakete werden verworfen, bevor die Schlange voll ist, damit die Sender rechtzeitig bremsen.",
                    ),
                ],
            },
        ],
        takeaways: [
            l("QoS orders traffic; it creates no bandwidth.", "QoS ordnet Verkehr; es schafft keine Bandbreite."),
            l(
                "Mark at the edge, queue where links are full.",
                "Am Rand markieren, dort einreihen, wo Leitungen voll sind.",
            ),
            l("Policing drops, shaping delays.", "Policing verwirft, Shaping verzögert."),
        ],
    },
    {
        kind: "quiz",
        id: "qos-quiz",
        title: l("Check: quality of service", "Check: Quality of Service"),
        summary: l("Marking, queues and rate limits.", "Markieren, Warteschlangen und Ratenbegrenzung."),
        questions: [
            q(
                "need",
                l("When does QoS make a difference?", "Wann macht QoS einen Unterschied?"),
                l("When a link is congested", "Wenn eine Leitung überlastet ist"),
                [
                    l("When a link is idle", "Wenn eine Leitung leer ist"),
                    l("Only on wireless networks", "Nur in WLANs"),
                    l("When a cable is unplugged", "Wenn ein Kabel gezogen ist"),
                ],
                l(
                    "With room to spare nothing waits, so the order does not matter.",
                    "Ist genug Platz, wartet nichts, also ist die Reihenfolge egal.",
                ),
            ),
            q(
                "voice",
                l("Which DSCP value is the usual mark for voice?", "Welcher DSCP-Wert markiert üblicherweise Sprache?"),
                same("EF (46)"),
                [same("AF41 (34)"), same("CS3 (24)"), same("BE (0)")],
                l(
                    "Expedited Forwarding is meant for low delay and loss.",
                    "Expedited Forwarding ist für wenig Verzögerung und Verlust gedacht.",
                ),
            ),
            q(
                "field",
                l(
                    "Which marking survives from one end of a routed network to the other?",
                    "Welche Markierung übersteht den Weg durch ein geroutetes Netz von einem Ende zum anderen?",
                ),
                l("DSCP in the IP header", "DSCP im IP-Header"),
                [
                    l("CoS in the 802.1Q tag", "CoS im 802.1Q-Tag"),
                    l("The source MAC address", "Die Quell-MAC-Adresse"),
                    l("The VLAN name", "Der VLAN-Name"),
                ],
                l(
                    "Routers remove the frame and its tag; the IP header stays.",
                    "Router entfernen den Frame samt Tag; der IP-Header bleibt.",
                ),
            ),
            q(
                "police",
                l(
                    "What does policing do with traffic above the limit?",
                    "Was macht Policing mit Verkehr über dem Limit?",
                ),
                l("Drops or re-marks it at once", "Verwirft oder ummarkiert ihn sofort"),
                [
                    l("Buffers it and sends it later", "Puffert ihn und sendet ihn später"),
                    l("Gives it priority", "Gibt ihm Vorrang"),
                    l("Encrypts it", "Verschlüsselt ihn"),
                ],
                l("Buffering is shaping.", "Puffern ist Shaping."),
            ),
            q(
                "trust",
                l("Where should the trust boundary be?", "Wo sollte die Vertrauensgrenze liegen?"),
                l("At the access switch, next to the devices", "Am Access-Switch, direkt bei den Geräten"),
                [
                    l("At the internet server", "Am Server im Internet"),
                    l("Nowhere: trust every mark", "Nirgends: jeder Markierung vertrauen"),
                    l("Only in the core", "Nur im Core"),
                ],
                l(
                    "Otherwise any program could mark its downloads as voice.",
                    "Sonst könnte jedes Programm seine Downloads als Sprache markieren.",
                ),
            ),
            q(
                "limit",
                l(
                    "Why is the priority queue for voice limited?",
                    "Warum ist die Prioritätsschlange für Sprache begrenzt?",
                ),
                l("So that it cannot starve the other queues", "Damit sie die anderen Schlangen nicht aushungern kann"),
                [
                    l("Because voice may be delayed", "Weil Sprache warten darf"),
                    l("To save addresses", "Um Adressen zu sparen"),
                    l("Because queues cost money", "Weil Warteschlangen Geld kosten"),
                ],
                l(
                    "A strict priority queue is always served first; without a cap it could take the whole link.",
                    "Eine strikte Prioritätsschlange wird immer zuerst bedient; ohne Deckel könnte sie die ganze Leitung nehmen.",
                ),
            ),
            qm(
                "metrics",
                l(
                    "Which of these hurt a live phone call? Tick all.",
                    "Was schadet einem laufenden Telefonat? Kreuze alles an.",
                ),
                [l("High delay", "Hohe Verzögerung"), l("Jitter", "Jitter"), l("Packet loss", "Paketverlust")],
                [l("A long subnet mask", "Eine lange Subnetzmaske"), l("A high VLAN number", "Eine hohe VLAN-Nummer")],
                l(
                    "Delay, jitter and loss are the three measures QoS manages.",
                    "Verzögerung, Jitter und Verlust sind die drei Größen, die QoS steuert.",
                ),
            ),
        ],
    },
];
