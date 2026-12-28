import { ACCESS_SECURITY_LEVELS, EDGE_LEVELS, QOS_LEVELS } from "./pro-security";
import {
    accessIn,
    configIs,
    connects,
    custom,
    dhcpAddress,
    noPing,
    ospfFull,
    pings,
    ran,
    refused,
    sshOnly,
    translated,
} from "./goals";
import { l, q, qm, same } from "./l";
import { ROLE } from "./roles";
import type { CourseContent } from "./types";
import { resolveName } from "~/lib/net/host";
import { parseIp } from "~/lib/net/ip";
import { analyze, evaluateAcl } from "~/lib/net/sim";
import { cloud, link, pc, router, server, switch2 } from "~/lib/net/scenario";

/**
 * Pro: services and security. DHCP and relays, ACLs, NAT and PAT, device hardening (SSH, port
 * security), DNS, wireless, automation, and a troubleshooting capstone with four faults at once.
 */

const THREE_LANS = {
    topology: {
        devices: [pc("PC1", 10, 12, ROLE.office), pc("PC2", 10, 44, ROLE.guests), router("R1", 46, 28), server("SRV1", 86, 28, ROLE.fileServer)],
        links: [link("PC1", "eth0", "R1", "g0/0"), link("PC2", "eth0", "R1", "g0/1"), link("R1", "g0/2", "SRV1", "eth0")],
    },
    config: {
        R1: [
            "interface g0/0",
            "ip address 192.168.1.1 255.255.255.0",
            "no shutdown",
            "interface g0/1",
            "ip address 192.168.2.1 255.255.255.0",
            "no shutdown",
            "interface g0/2",
            "ip address 10.0.0.1 255.255.255.0",
            "no shutdown",
        ],
    },
    hosts: {
        PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" },
        PC2: { ip: "192.168.2.10/24", gateway: "192.168.2.1" },
        SRV1: { ip: "10.0.0.80/24", gateway: "10.0.0.1" },
    },
};

/** An office behind EDGE, a provider router, and a host on the internet. */
const EDGE_NET = {
    topology: {
        devices: [
            pc("PC1", 8, 14),
            pc("PC2", 8, 46),
            switch2("SW1", 26, 30),
            router("EDGE", 48, 30),
            server("WEB", 48, 6, ROLE.dmzWeb),
            router("ISP", 72, 30, { label: ROLE.provider }),
            cloud("NET", 94, 30, "198.51.100.10"),
        ],
        links: [
            link("PC1", "eth0", "SW1", "fa0/1"),
            link("PC2", "eth0", "SW1", "fa0/2"),
            link("SW1", "g0/1", "EDGE", "g0/0"),
            link("EDGE", "g0/2", "WEB", "eth0"),
            link("EDGE", "g0/1", "ISP", "g0/0"),
            link("ISP", "g0/1", "NET", "eth0"),
        ],
    },
    config: {
        EDGE: [
            "interface g0/0",
            "ip address 192.168.1.1 255.255.255.0",
            "no shutdown",
            "interface g0/2",
            "ip address 192.168.2.1 255.255.255.0",
            "no shutdown",
            "interface g0/1",
            "ip address 203.0.113.2 255.255.255.252",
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
            "ip route 203.0.113.0 255.255.255.0 203.0.113.2",
        ],
    },
    hosts: {
        PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" },
        PC2: { ip: "192.168.1.11/24", gateway: "192.168.1.1" },
        WEB: { ip: "192.168.2.10/24", gateway: "192.168.2.1", services: ["http", "https"] },
        NET: { ip: "198.51.100.10/24", gateway: "198.51.100.1", services: ["http", "https"] },
    },
};

const NAT_SETUP = ["interface g0/0", "ip nat inside", "interface g0/1", "ip nat outside", "exit"];

export const PRO: CourseContent = {
    id: "pro",
    tier: "pro",
    title: l("Services and security", "Dienste und Sicherheit"),
    description: l(
        "DHCP and relays, access lists, NAT, securing switches and logins, DNS, monitoring, firewalls, VPNs, wireless, quality of service, automation, and a troubleshooting capstone.",
        "DHCP und Relays, Access-Listen, NAT, Switches und Anmeldungen absichern, DNS, Monitoring, Firewalls, VPNs, WLAN, Quality of Service, Automatisierung und ein Fehlersuche-Abschluss.",
    ),
    levels: [
        {
            kind: "lesson",
            id: "dhcp",
            title: same("DHCP"),
            summary: l("Addresses handed out automatically, and relayed across routers.", "Automatisch verteilte Adressen, auch über Router hinweg."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Typing addresses into hundreds of PCs does not scale. A **DHCP server** leases each client an address, mask, gateway and DNS server for a while. The exchange has four steps, remembered as **DORA**: Discover, Offer, Request, Acknowledge.",
                        "Adressen in Hunderte PCs zu tippen skaliert nicht. Ein **DHCP-Server** verleiht jedem Client für eine Weile Adresse, Maske, Gateway und DNS-Server. Der Austausch hat vier Schritte, gemerkt als **DORA**: Discover, Offer, Request, Acknowledge.",
                    ),
                },
                {
                    type: "code",
                    label: "R1(config)#",
                    code: "ip dhcp excluded-address 192.168.10.1 192.168.10.20\nip dhcp pool OFFICE\n network 192.168.10.0 255.255.255.0\n default-router 192.168.10.1\n dns-server 192.168.10.53",
                },
                {
                    type: "list",
                    items: [
                        l("**Excluded addresses** stay free for routers, printers and servers with fixed addresses.", "**Ausgeschlossene Adressen** bleiben frei für Router, Drucker und Server mit festen Adressen."),
                        l("The pool's `network` decides which clients it serves: those whose request comes from that subnet.", "Das `network` des Pools entscheidet, welche Clients er bedient: die, deren Anfrage aus diesem Subnetz kommt."),
                        l("`show ip dhcp binding` lists who got what.", "`show ip dhcp binding` zeigt, wer was bekommen hat."),
                    ],
                },
                {
                    type: "p",
                    text: l(
                        "The Discover is a broadcast, and routers do not forward broadcasts. If the server sits in another network, the router on the client's LAN must relay it: `ip helper-address <server>` on the LAN interface. The relay sends the request on as unicast and tells the server which subnet it came from.",
                        "Das Discover ist ein Broadcast, und Router leiten keine Broadcasts weiter. Steht der Server in einem anderen Netz, muss der Router im LAN des Clients es weitergeben: `ip helper-address <Server>` auf dem LAN-Interface. Das Relay schickt die Anfrage als Unicast weiter und sagt dem Server, aus welchem Subnetz sie kommt.",
                    ),
                },
                { type: "links", items: [{ label: "RFC 2131: Dynamic Host Configuration Protocol", href: "https://www.rfc-editor.org/rfc/rfc2131" }] },
            ],
            takeaways: [
                same("DORA: Discover, Offer, Request, Acknowledge."),
                l("Exclude fixed addresses, then define the pool with network, gateway and DNS.", "Feste Adressen ausschließen, dann den Pool mit Netz, Gateway und DNS anlegen."),
                l("Server in another subnet: `ip helper-address` on the client-side interface.", "Server in einem anderen Subnetz: `ip helper-address` auf dem Interface zur Client-Seite."),
            ],
        },
        {
            kind: "exercise",
            id: "dora",
            title: l("Four messages", "Vier Nachrichten"),
            summary: l("The DHCP exchange in the right order.", "Der DHCP-Austausch in der richtigen Reihenfolge."),
            exercise: {
                kind: "order",
                prompt: l("A PC boots without an address. Put the DHCP steps in order.", "Ein PC startet ohne Adresse. Bring die DHCP-Schritte in die richtige Reihenfolge."),
                items: [
                    { id: "discover", text: l("Discover: the PC broadcasts \"is there a DHCP server?\"", "Discover: Der PC fragt per Broadcast \"Gibt es einen DHCP-Server?\"") },
                    { id: "offer", text: l("Offer: the server proposes an address.", "Offer: Der Server schlägt eine Adresse vor.") },
                    { id: "request", text: l("Request: the PC asks for exactly that address.", "Request: Der PC bittet um genau diese Adresse.") },
                    { id: "ack", text: l("Acknowledge: the server confirms the lease.", "Acknowledge: Der Server bestätigt die Leihe.") },
                    { id: "renew", text: l("Halfway through the lease, the PC asks to renew it.", "Nach der halben Leihdauer bittet der PC um Verlängerung.") },
                ],
                explain: l(
                    "The Request is broadcast too, so other servers that made offers learn they were not chosen. Renewal goes straight to the server as unicast.",
                    "Auch der Request ist ein Broadcast, damit andere Server, die ein Angebot gemacht haben, erfahren, dass sie nicht gewählt wurden. Die Verlängerung geht direkt als Unicast an den Server.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "dhcp-server",
            title: l("Run a DHCP server", "Einen DHCP-Server betreiben"),
            summary: l("A pool on the router for the office LAN.", "Ein Pool auf dem Router für das Büro-LAN."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "Both PCs are set to DHCP and are stuck with 169.254 addresses. Make R1 the DHCP server for `192.168.10.0/24`: keep `.1` to `.20` free, hand out `192.168.10.1` as gateway and `192.168.10.53` as DNS server.",
                    "Beide PCs stehen auf DHCP und hängen mit 169.254-Adressen fest. Mach R1 zum DHCP-Server für `192.168.10.0/24`: Halte `.1` bis `.20` frei, verteile `192.168.10.1` als Gateway und `192.168.10.53` als DNS-Server.",
                ),
                network: {
                    topology: {
                        devices: [router("R1", 50, 6), switch2("SW1", 50, 26), pc("PC1", 26, 46), pc("PC2", 74, 46)],
                        links: [link("R1", "g0/0", "SW1", "g0/1"), link("SW1", "fa0/1", "PC1", "eth0"), link("SW1", "fa0/2", "PC2", "eth0")],
                    },
                    config: { R1: ["interface g0/0", "ip address 192.168.10.1 255.255.255.0", "no shutdown"] },
                    hosts: { PC1: { dhcp: true }, PC2: { dhcp: true } },
                },
                goals: [
                    dhcpAddress("pc1", l("PC1 got an address in `192.168.10.0/24` from DHCP.", "PC1 hat per DHCP eine Adresse in `192.168.10.0/24`."), "PC1", "192.168.10.0/24"),
                    dhcpAddress("pc2", l("PC2 got one too.", "PC2 hat auch eine."), "PC2", "192.168.10.0/24"),
                    custom("excluded", l("No lease uses `.1` to `.20`.", "Keine Leihe nutzt `.1` bis `.20`."), network =>
                        ["PC1", "PC2"].every(id => {
                            const address = analyze(network).hostAddresses.get(id);
                            return Boolean(address && address.source === "dhcp" && (address.ip & 255) > 20);
                        }),
                    ),
                    custom("options", l("The leases carry gateway `192.168.10.1` and DNS `192.168.10.53`.", "Die Leihen enthalten Gateway `192.168.10.1` und DNS `192.168.10.53`."), network => {
                        const address = analyze(network).hostAddresses.get("PC1");
                        return address?.gateway === parseIp("192.168.10.1") && address?.dns === parseIp("192.168.10.53");
                    }),
                    pings("gw", l("PC1 reaches its gateway.", "PC1 erreicht sein Gateway."), "PC1", "192.168.10.1"),
                ],
                hints: [
                    l("First `ip dhcp excluded-address 192.168.10.1 192.168.10.20`, then `ip dhcp pool OFFICE`.", "Zuerst `ip dhcp excluded-address 192.168.10.1 192.168.10.20`, dann `ip dhcp pool OFFICE`."),
                    l("In the pool: `network 192.168.10.0 255.255.255.0`, `default-router 192.168.10.1`, `dns-server 192.168.10.53`. Then `ipconfig /renew` on a PC.", "Im Pool: `network 192.168.10.0 255.255.255.0`, `default-router 192.168.10.1`, `dns-server 192.168.10.53`. Dann `ipconfig /renew` auf einem PC."),
                ],
                solution: {
                    commands: {
                        R1: [
                            "enable",
                            "configure terminal",
                            "ip dhcp excluded-address 192.168.10.1 192.168.10.20",
                            "ip dhcp pool OFFICE",
                            "network 192.168.10.0 255.255.255.0",
                            "default-router 192.168.10.1",
                            "dns-server 192.168.10.53",
                            "end",
                            "show ip dhcp binding",
                        ],
                        PC1: ["ipconfig /renew"],
                    },
                },
                focus: "R1",
                explain: l(
                    "The first lease is `.21`, right after the excluded range. `show ip dhcp binding` maps each address to the client's MAC. Forget the `default-router` line and the PCs get addresses but cannot leave the LAN: a classic.",
                    "Die erste Leihe ist `.21`, direkt nach dem ausgeschlossenen Bereich. `show ip dhcp binding` ordnet jeder Adresse die MAC des Clients zu. Vergisst man die Zeile `default-router`, bekommen die PCs Adressen, kommen aber nicht aus dem LAN: ein Klassiker.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "dhcp-relay",
            title: l("Relay across the WAN", "Über das WAN weitergeben"),
            summary: l("The server is at HQ, the clients are in the branch.", "Der Server steht in der Zentrale, die Clients in der Filiale."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "HQ's router already has a DHCP pool for the branch LAN `192.168.20.0/24`, and routing works. But the branch PCs never get an address. Make the branch router BR pass their requests to HQ (`10.0.12.1`).",
                    "Der Router der Zentrale hat bereits einen DHCP-Pool für das Filial-LAN `192.168.20.0/24`, und das Routing funktioniert. Trotzdem bekommen die Filial-PCs nie eine Adresse. Lass den Filialrouter BR ihre Anfragen an die Zentrale (`10.0.12.1`) weitergeben.",
                ),
                network: {
                    topology: {
                        devices: [server("SRV1", 92, 30, ROLE.hqServer), router("HQ", 66, 30), router("BR", 38, 30), switch2("SW1", 16, 30), pc("PC1", 4, 8), pc("PC2", 4, 52)],
                        links: [link("HQ", "g0/0", "SRV1", "eth0"), link("HQ", "g0/1", "BR", "g0/1"), link("BR", "g0/0", "SW1", "g0/1"), link("SW1", "fa0/1", "PC1", "eth0"), link("SW1", "fa0/2", "PC2", "eth0")],
                    },
                    config: {
                        HQ: [
                            "interface g0/0",
                            "ip address 10.0.0.1 255.255.255.0",
                            "no shutdown",
                            "interface g0/1",
                            "ip address 10.0.12.1 255.255.255.252",
                            "no shutdown",
                            "exit",
                            "ip route 192.168.20.0 255.255.255.0 10.0.12.2",
                            "ip dhcp excluded-address 192.168.20.1 192.168.20.9",
                            "ip dhcp pool BRANCH",
                            "network 192.168.20.0 255.255.255.0",
                            "default-router 192.168.20.1",
                        ],
                        BR: ["interface g0/0", "ip address 192.168.20.1 255.255.255.0", "no shutdown", "interface g0/1", "ip address 10.0.12.2 255.255.255.252", "no shutdown", "exit", "ip route 0.0.0.0 0.0.0.0 10.0.12.1"],
                    },
                    hosts: { PC1: { dhcp: true }, PC2: { dhcp: true }, SRV1: { ip: "10.0.0.80/24", gateway: "10.0.0.1" } },
                },
                goals: [
                    dhcpAddress("pc1", l("PC1 has a DHCP address in `192.168.20.0/24` from HQ.", "PC1 hat eine DHCP-Adresse in `192.168.20.0/24` von der Zentrale."), "PC1", "192.168.20.0/24", "HQ"),
                    dhcpAddress("pc2", l("PC2 has one too.", "PC2 hat auch eine."), "PC2", "192.168.20.0/24", "HQ"),
                    pings("server", l("PC1 reaches the HQ server.", "PC1 erreicht den Server der Zentrale."), "PC1", "SRV1"),
                ],
                hints: [
                    l("The relay goes on the interface where the clients' broadcasts arrive: BR's `g0/0`.", "Das Relay gehört auf das Interface, an dem die Broadcasts der Clients ankommen: `g0/0` von BR."),
                    l("`interface g0/0` and `ip helper-address 10.0.12.1` on BR.", "`interface g0/0` und `ip helper-address 10.0.12.1` auf BR."),
                ],
                solution: { commands: { BR: ["enable", "configure terminal", "interface g0/0", "ip helper-address 10.0.12.1", "end"], PC1: ["ipconfig /renew"] } },
                focus: "BR",
                explain: l(
                    "BR turns the broadcast into a unicast to HQ and stamps it with its own LAN address (`192.168.20.1`). That address is how HQ picks the BRANCH pool. One central DHCP server for every site is the normal design; each site router just needs the helper.",
                    "BR macht aus dem Broadcast einen Unicast an die Zentrale und stempelt ihn mit seiner eigenen LAN-Adresse (`192.168.20.1`). An dieser Adresse erkennt HQ, dass der Pool BRANCH gemeint ist. Ein zentraler DHCP-Server für alle Standorte ist der Normalfall; jeder Standortrouter braucht nur den Helper.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "acls",
            title: l("Access control lists", "Access-Listen (ACLs)"),
            summary: l("Permit and deny lines, wildcards, the implicit deny, and where to put them.", "Permit- und Deny-Zeilen, Wildcards, das implizite Deny und wo sie hingehören."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "An **ACL** is an ordered list of permit and deny lines. A router checks a packet against them top to bottom and stops at the first match. If nothing matches, the packet is dropped: every ACL ends with an invisible **deny any**.",
                        "Eine **ACL** ist eine geordnete Liste von Permit- und Deny-Zeilen. Ein Router prüft ein Paket von oben nach unten und hört beim ersten Treffer auf. Passt nichts, wird das Paket verworfen: Jede ACL endet mit einem unsichtbaren **deny any**.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Aspect", "Aspekt"), l("Standard (1–99)", "Standard (1–99)"), l("Extended (100–199)", "Extended (100–199)")],
                    rows: [
                        [l("Matches", "Prüft", "table row: what an ACL compares in a packet"), l("Source address only", "Nur die Quelladresse"), l("Protocol, source, destination, ports", "Protokoll, Quelle, Ziel, Ports")],
                        [l("Place it", "Platzieren", "table row: where in the network an ACL belongs"), l("Close to the destination", "Nahe am Ziel"), l("Close to the source", "Nahe an der Quelle")],
                        [l("With a name", "Mit Namen", "table row: an ACL with a name instead of a number"), same("`ip access-list standard NAME`"), same("`ip access-list extended NAME`")],
                    ],
                },
                {
                    type: "code",
                    label: "R1(config)#",
                    code: "access-list 10 deny 192.168.2.0 0.0.0.255\naccess-list 10 permit any\ninterface g0/2\n ip access-group 10 out\n\nip access-list extended WEB-ONLY\n permit tcp 192.168.1.0 0.0.0.255 host 10.0.0.80 eq 80\n permit tcp 192.168.1.0 0.0.0.255 host 10.0.0.80 eq 443\n deny   ip any host 10.0.0.80\n permit ip any any\ninterface g0/0\n ip access-group WEB-ONLY in",
                },
                {
                    type: "list",
                    items: [
                        l("Wildcards are inverted masks: 0 = must match, 1 = any. `0.0.0.255` matches a /24, `host 10.0.0.80` is `10.0.0.80 0.0.0.0`, `any` is `0.0.0.0 255.255.255.255`.", "Wildcards sind umgedrehte Masken: 0 = muss passen, 1 = egal. `0.0.0.255` trifft ein /24, `host 10.0.0.80` ist `10.0.0.80 0.0.0.0`, `any` ist `0.0.0.0 255.255.255.255`."),
                        l("One ACL per interface, per direction. `in` checks packets arriving, `out` packets leaving.", "Eine ACL pro Interface und Richtung. `in` prüft ankommende, `out` abgehende Pakete."),
                        l("Order matters: specific lines first, general ones last. A `permit any` at the top makes everything below useless.", "Die Reihenfolge zählt: spezifische Zeilen zuerst, allgemeine zuletzt. Ein `permit any` oben macht alles darunter nutzlos."),
                        l("`show access-lists` shows each line with its match counter.", "`show access-lists` zeigt jede Zeile mit ihrem Trefferzähler."),
                    ],
                },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "An ACL with only deny lines blocks everything, because of the implicit deny at the end. Almost every ACL needs a permit somewhere.",
                        "Eine ACL nur aus Deny-Zeilen blockiert alles, wegen des impliziten Deny am Ende. Fast jede ACL braucht irgendwo ein Permit.",
                    ),
                },
            ],
            takeaways: [
                l("Top to bottom, first match wins, implicit deny at the end.", "Von oben nach unten, der erste Treffer gewinnt, implizites Deny am Ende."),
                l("Standard: source only, near the destination. Extended: near the source.", "Standard: nur Quelle, nah am Ziel. Extended: nah an der Quelle."),
                l("Wildcard 0 = match, 1 = ignore.", "Wildcard 0 = muss passen, 1 = egal."),
            ],
        },
        {
            kind: "exercise",
            id: "wildcards",
            title: l("Wildcard masks", "Wildcard-Masken"),
            summary: l("Write and read the inverted masks ACLs and OSPF use.", "Die umgedrehten Masken schreiben und lesen, die ACLs und OSPF nutzen."),
            exercise: {
                kind: "fill",
                scenario: l("Work out each wildcard and what it matches.", "Bestimme jede Wildcard und was sie trifft."),
                parts: [
                    { id: "w26", prompt: l("Wildcard for a /26 network", "Wildcard für ein /26-Netz"), answer: "0.0.0.63", format: "ip", hint: l("255.255.255.255 minus 255.255.255.192.", "255.255.255.255 minus 255.255.255.192.") },
                    { id: "w20", prompt: l("Wildcard for 172.16.0.0/20", "Wildcard für 172.16.0.0/20"), answer: "0.0.15.255", format: "ip" },
                    { id: "last", prompt: l("Highest address matched by `192.168.8.0 0.0.3.255`", "Höchste Adresse, die `192.168.8.0 0.0.3.255` trifft"), answer: "192.168.11.255", format: "ip", hint: l("The wildcard has a 3 in the third octet, so 8, 9, 10 and 11 match there.", "Die Wildcard hat im dritten Oktett eine 3, also passen dort 8, 9, 10 und 11.") },
                    { id: "count", prompt: l("How many addresses does `10.0.0.0 0.0.0.7` match?", "Wie viele Adressen trifft `10.0.0.0 0.0.0.7`?"), answer: "8", format: "number" },
                    { id: "host", prompt: l("The keyword that stands for the wildcard `0.0.0.0`", "Das Schlüsselwort, das für die Wildcard `0.0.0.0` steht"), answer: "host", format: "text" },
                ],
                explain: l(
                    "A wildcard is the mask turned upside down: subtract each octet from 255. Ones mark the bits that may vary, so `0.0.3.255` lets the last 10 bits change: 1024 addresses from 192.168.8.0 to 192.168.11.255.",
                    "Eine Wildcard ist die Maske auf den Kopf gestellt: Zieh jedes Oktett von 255 ab. Einsen markieren die Bits, die variieren dürfen, also lässt `0.0.3.255` die letzten 10 Bits frei: 1024 Adressen von 192.168.8.0 bis 192.168.11.255.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "standard-acl",
            title: l("Keep the guests out", "Gäste draußen halten"),
            summary: l("A standard ACL near the destination.", "Eine Standard-ACL nah am Ziel."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "The guest LAN (`192.168.2.0/24`) must not reach the server LAN. The office LAN must, and guests must still reach the office LAN. Use a standard ACL on R1, placed close to the servers.",
                    "Das Gäste-LAN (`192.168.2.0/24`) darf das Servernetz nicht erreichen. Das Büro-LAN schon, und Gäste sollen weiterhin ins Büro-LAN kommen. Nutze eine Standard-ACL auf R1, platziert nah an den Servern.",
                ),
                network: THREE_LANS,
                goals: [
                    noPing("guests", l("PC2 (guests) cannot reach the server.", "PC2 (Gäste) erreicht den Server nicht."), "PC2", "SRV1"),
                    pings("office", l("PC1 (office) still reaches the server.", "PC1 (Büro) erreicht den Server weiterhin."), "PC1", "SRV1"),
                    pings("printer", l("PC2 still reaches PC1.", "PC2 erreicht weiterhin PC1."), "PC2", "PC1"),
                    configIs("placed", l("A standard ACL for the whole guest LAN filters outbound on `g0/2` (towards the servers).", "Eine Standard-ACL für das ganze Gäste-LAN filtert ausgehend auf `g0/2` (Richtung Server)."), "R1", config => {
                        const acl = config.acls[config.interfaces["GigabitEthernet0/2"]?.accessGroup.out ?? ""];
                        return (
                            acl?.type === "standard" &&
                            ["192.168.2.1", "192.168.2.10", "192.168.2.200", "192.168.2.254"].every(
                                source => !evaluateAcl(acl, { src: parseIp(source)!, dst: parseIp("10.0.0.80")!, protocol: "icmp" }).permit,
                            )
                        );
                    }),
                ],
                hints: [
                    l("Two lines: deny the guest network with its wildcard, then permit everything else.", "Zwei Zeilen: das Gästenetz mit seiner Wildcard verbieten, dann alles andere erlauben."),
                    l("`access-list 10 deny 192.168.2.0 0.0.0.255`, `access-list 10 permit any`, then `interface g0/2` and `ip access-group 10 out`.", "`access-list 10 deny 192.168.2.0 0.0.0.255`, `access-list 10 permit any`, dann `interface g0/2` und `ip access-group 10 out`."),
                ],
                solution: {
                    commands: {
                        R1: ["enable", "configure terminal", "access-list 10 deny 192.168.2.0 0.0.0.255", "access-list 10 permit any", "interface g0/2", "ip access-group 10 out", "end", "show access-lists"],
                    },
                },
                focus: "R1",
                explain: l(
                    "A standard ACL only sees the source. Put it inbound on the guest port and guests could reach nothing at all, not even the office. Outbound towards the servers it affects exactly the traffic it should. Ping again and watch the match counters in `show access-lists` climb.",
                    "Eine Standard-ACL sieht nur die Quelle. Eingehend am Gäste-Port würden Gäste gar nichts mehr erreichen, nicht einmal das Büro. Ausgehend Richtung Server trifft sie genau den Verkehr, den sie soll. Ping noch einmal und sieh die Trefferzähler in `show access-lists` steigen.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "extended-acl",
            title: l("Web only", "Nur Web"),
            summary: l("An extended ACL by protocol and port.", "Eine Extended-ACL nach Protokoll und Port."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "The office (`192.168.1.0/24`) may use the web server `10.0.0.80` only over HTTP and HTTPS: no ping and nothing else. The second server `10.0.0.81` stays fully reachable. Write a named extended ACL and apply it close to the source.",
                    "Das Büro (`192.168.1.0/24`) darf den Webserver `10.0.0.80` nur über HTTP und HTTPS nutzen: kein Ping, nichts anderes. Der zweite Server `10.0.0.81` bleibt voll erreichbar. Schreib eine benannte Extended-ACL und setz sie nah an der Quelle ein.",
                ),
                network: {
                    topology: {
                        devices: [pc("PC1", 8, 30, ROLE.office), router("R1", 40, 30), switch2("SW1", 66, 30), server("WEB", 92, 12, "10.0.0.80"), server("FILES", 92, 48, "10.0.0.81")],
                        links: [link("PC1", "eth0", "R1", "g0/0"), link("R1", "g0/1", "SW1", "g0/1"), link("SW1", "fa0/1", "WEB", "eth0"), link("SW1", "fa0/2", "FILES", "eth0")],
                    },
                    config: { R1: ["interface g0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown", "interface g0/1", "ip address 10.0.0.1 255.255.255.0", "no shutdown"] },
                    hosts: {
                        PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" },
                        WEB: { ip: "10.0.0.80/24", gateway: "10.0.0.1", services: ["http", "https", "ssh"] },
                        FILES: { ip: "10.0.0.81/24", gateway: "10.0.0.1", services: ["ftp", "ssh"] },
                    },
                },
                goals: [
                    connects("http", l("PC1 opens `http://10.0.0.80`.", "PC1 öffnet `http://10.0.0.80`."), "PC1", "10.0.0.80", 80),
                    connects("https", l("PC1 opens `https://10.0.0.80`.", "PC1 öffnet `https://10.0.0.80`."), "PC1", "10.0.0.80", 443),
                    noPing("noping", l("PC1 can no longer ping `10.0.0.80`.", "PC1 kann `10.0.0.80` nicht mehr anpingen."), "PC1", "10.0.0.80"),
                    refused("nossh", l("SSH from PC1 to `10.0.0.80` is blocked.", "SSH von PC1 zu `10.0.0.80` ist gesperrt."), "PC1", "10.0.0.80", 22),
                    pings("files", l("PC1 still reaches `10.0.0.81`.", "PC1 erreicht `10.0.0.81` weiterhin."), "PC1", "10.0.0.81"),
                    configIs("placed", l("A named extended ACL, inbound on `g0/0`, lets nothing but web traffic through to `10.0.0.80`.", "Eine benannte Extended-ACL, eingehend auf `g0/0`, lässt zu `10.0.0.80` nur Web-Verkehr durch."), "R1", config => {
                        const acl = config.acls[config.interfaces["GigabitEthernet0/0"]?.accessGroup.in ?? ""];
                        const web = { src: parseIp("192.168.1.10")!, dst: parseIp("10.0.0.80")! };
                        return (
                            acl?.type === "extended" &&
                            acl.named &&
                            !evaluateAcl(acl, { ...web, protocol: "icmp" }).permit &&
                            [21, 22, 23, 25, 8080].every(port => !evaluateAcl(acl, { ...web, protocol: "tcp", port }).permit) &&
                            !evaluateAcl(acl, { ...web, protocol: "udp", port: 53 }).permit
                        );
                    }),
                ],
                hints: [
                    l("`ip access-list extended WEB-ONLY`: two permit lines for tcp 80 and 443 to `host 10.0.0.80`, a deny for everything else to that host, and a final `permit ip any any`.", "`ip access-list extended WEB-ONLY`: zwei Permit-Zeilen für tcp 80 und 443 zu `host 10.0.0.80`, ein Deny für alles andere zu diesem Host und am Ende `permit ip any any`."),
                    l("Apply it inbound on the office side: `interface g0/0`, `ip access-group WEB-ONLY in`.", "Setz sie eingehend auf der Büroseite ein: `interface g0/0`, `ip access-group WEB-ONLY in`."),
                ],
                solution: {
                    commands: {
                        R1: [
                            "enable",
                            "configure terminal",
                            "ip access-list extended WEB-ONLY",
                            "permit tcp 192.168.1.0 0.0.0.255 host 10.0.0.80 eq 80",
                            "permit tcp 192.168.1.0 0.0.0.255 host 10.0.0.80 eq 443",
                            "deny ip any host 10.0.0.80",
                            "permit ip any any",
                            "exit",
                            "interface g0/0",
                            "ip access-group WEB-ONLY in",
                            "end",
                        ],
                    },
                },
                focus: "R1",
                explain: l(
                    "Extended ACLs can be precise, so they go near the source and drop unwanted traffic before it crosses the network. The replies from the web server pass freely because the ACL only checks packets entering `g0/0` from the office.",
                    "Extended-ACLs können genau sein, deshalb gehören sie nah an die Quelle und verwerfen unerwünschten Verkehr, bevor er das Netz durchquert. Die Antworten des Webservers kommen ungehindert durch, weil die ACL nur Pakete prüft, die aus dem Büro in `g0/0` hineinkommen.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "nat",
            title: l("NAT and PAT", "NAT und PAT"),
            summary: l("Private addresses out to the internet, and a server reachable from outside.", "Private Adressen raus ins Internet, und ein Server, der von außen erreichbar ist."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Private addresses are not routed on the internet. **NAT** rewrites them at the edge: the router replaces the private source with a public address on the way out and reverses it for the reply. It remembers each pair in its **translation table**.",
                        "Private Adressen werden im Internet nicht geroutet. **NAT** schreibt sie am Rand um: Der Router ersetzt auf dem Weg nach draußen die private Quelle durch eine öffentliche Adresse und kehrt das für die Antwort um. Jedes Paar merkt er sich in seiner **Übersetzungstabelle**.",
                    ),
                },
                {
                    type: "list",
                    items: [
                        l("**Static NAT**: one private address always maps to one public address. For servers that must be reachable from outside.", "**Statisches NAT**: Eine private Adresse ist immer genau einer öffentlichen zugeordnet. Für Server, die von außen erreichbar sein müssen."),
                        l("**PAT** (NAT overload): many hosts share one public address; the router tells them apart by port numbers. This is what every home router does.", "**PAT** (NAT Overload): Viele Hosts teilen sich eine öffentliche Adresse; der Router unterscheidet sie an den Portnummern. Das macht jeder Heimrouter."),
                    ],
                },
                {
                    type: "code",
                    label: "EDGE(config)#",
                    code: "interface g0/0\n ip nat inside\ninterface g0/1\n ip nat outside\naccess-list 1 permit 192.168.1.0 0.0.0.255\nip nat inside source list 1 interface g0/1 overload\nip nat inside source static 192.168.2.10 203.0.113.10",
                },
                {
                    type: "table",
                    head: [l("Term", "Begriff"), l("Means", "Bedeutet", "table heading: meaning of a NAT term"), l("Example", "Beispiel")],
                    rows: [
                        [same("Inside local"), l("The inside host's real (private) address", "Die echte (private) Adresse des inneren Hosts"), same("192.168.1.10")],
                        [same("Inside global"), l("The inside host's public address, as seen from outside", "Die öffentliche Adresse des inneren Hosts, von außen gesehen"), same("203.0.113.2")],
                        [same("Outside global"), l("The outside host's real address", "Die echte Adresse des äußeren Hosts"), same("198.51.100.10")],
                    ],
                },
                {
                    type: "code",
                    label: "EDGE# show ip nat translations",
                    code: "Pro  Inside global        Inside local         Outside local        Outside global\nicmp 203.0.113.2:1      192.168.1.10:1       198.51.100.10:1      198.51.100.10:1\ntcp  203.0.113.2:1025   192.168.1.11:1025    198.51.100.10:80     198.51.100.10:80\n---  203.0.113.10       192.168.2.10         ---                  ---",
                },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "The most common NAT fault: `ip nat inside` and `ip nat outside` swapped or missing on an interface. The second: the ACL does not match the inside network.",
                        "Der häufigste NAT-Fehler: `ip nat inside` und `ip nat outside` vertauscht oder an einem Interface vergessen. Der zweithäufigste: Die ACL passt nicht zum inneren Netz.",
                    ),
                },
            ],
            takeaways: [
                l("Mark interfaces inside and outside.", "Interfaces als inside und outside markieren."),
                same("PAT: `ip nat inside source list 1 interface g0/1 overload`."),
                l("Static NAT for servers: `ip nat inside source static <private> <public>`.", "Statisches NAT für Server: `ip nat inside source static <privat> <öffentlich>`."),
            ],
        },
        {
            kind: "exercise",
            id: "nat-terms",
            title: l("NAT vocabulary", "NAT-Vokabeln"),
            summary: l("Match the terms you see in translation tables.", "Ordne die Begriffe aus Übersetzungstabellen zu."),
            exercise: {
                kind: "match",
                prompt: l("PC 192.168.1.10 inside reaches 198.51.100.10 through PAT on 203.0.113.2. Match each term.", "PC 192.168.1.10 innen erreicht 198.51.100.10 über PAT auf 203.0.113.2. Ordne jeden Begriff zu."),
                pairs: [
                    { id: "il", left: same("Inside local"), right: same("192.168.1.10") },
                    { id: "ig", left: same("Inside global"), right: same("203.0.113.2") },
                    { id: "og", left: same("Outside global"), right: same("198.51.100.10") },
                    { id: "pat", left: same("PAT"), right: l("Many hosts, one public address, told apart by port", "Viele Hosts, eine öffentliche Adresse, per Port unterschieden") },
                    { id: "static", left: l("Static NAT", "Statisches NAT"), right: l("A fixed one-to-one mapping, e.g. for a web server", "Eine feste Eins-zu-eins-Zuordnung, z. B. für einen Webserver") },
                ],
                explain: l(
                    "\"Inside/outside\" says whose address it is, \"local/global\" from which side you look at it. Without destination NAT, outside local and outside global are the same address.",
                    "\"Inside/Outside\" sagt, wem die Adresse gehört, \"Local/Global\", von welcher Seite man draufschaut. Ohne Ziel-NAT sind Outside Local und Outside Global dieselbe Adresse.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "pat-overload",
            title: l("Share one public address", "Eine öffentliche Adresse teilen"),
            summary: l("PAT for the whole office.", "PAT für das ganze Büro."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "EDGE has one public address, `203.0.113.2` on `g0/1`. The provider routes nothing private back. Set up PAT so both office PCs (`192.168.1.0/24`) reach the internet host `198.51.100.10`.",
                    "EDGE hat eine öffentliche Adresse, `203.0.113.2` auf `g0/1`. Der Provider routet nichts Privates zurück. Richte PAT ein, damit beide Büro-PCs (`192.168.1.0/24`) den Internet-Host `198.51.100.10` erreichen.",
                ),
                network: EDGE_NET,
                goals: [
                    pings("pc1", l("PC1 pings `198.51.100.10`.", "PC1 pingt `198.51.100.10`."), "PC1", "198.51.100.10"),
                    connects("pc2", l("PC2 opens `http://198.51.100.10`.", "PC2 öffnet `http://198.51.100.10`."), "PC2", "198.51.100.10", 80),
                    translated("table", l("EDGE has translations in its table (send real traffic).", "EDGE hat Einträge in der Übersetzungstabelle (schick echten Verkehr)."), "EDGE"),
                    ran("show", l("Look at `show ip nat translations`.", "Schau dir `show ip nat translations` an."), "EDGE", /^show ip nat translations$/),
                ],
                hints: [
                    l("Three parts: mark `g0/0` inside and `g0/1` outside, an ACL for the office, and the NAT rule.", "Drei Teile: `g0/0` als inside und `g0/1` als outside markieren, eine ACL fürs Büro und die NAT-Regel."),
                    l("`access-list 1 permit 192.168.1.0 0.0.0.255` and `ip nat inside source list 1 interface g0/1 overload`. Then ping from PC1 and check the table.", "`access-list 1 permit 192.168.1.0 0.0.0.255` und `ip nat inside source list 1 interface g0/1 overload`. Dann von PC1 pingen und die Tabelle prüfen."),
                ],
                solution: {
                    commands: {
                        EDGE: ["enable", "configure terminal", ...NAT_SETUP, "access-list 1 permit 192.168.1.0 0.0.0.255", "ip nat inside source list 1 interface g0/1 overload", "end", "show ip nat translations"],
                        PC1: ["ping 198.51.100.10"],
                        PC2: ["curl http://198.51.100.10"],
                    },
                },
                focus: "EDGE",
                explain: l(
                    "Without NAT the ping left the office fine, but the reply to 192.168.1.10 had nowhere to go at the provider. With PAT every packet leaves as 203.0.113.2 with its own port, and EDGE maps the replies back by that port.",
                    "Ohne NAT kam der Ping zwar aus dem Büro hinaus, aber die Antwort an 192.168.1.10 wusste beim Provider nicht wohin. Mit PAT verlässt jedes Paket das Büro als 203.0.113.2 mit eigenem Port, und EDGE ordnet die Antworten über diesen Port zurück.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "static-nat",
            title: l("Publish the web server", "Den Webserver veröffentlichen"),
            summary: l("Static NAT so the internet can reach a server inside.", "Statisches NAT, damit das Internet einen Server drinnen erreicht."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "The DMZ web server `192.168.2.10` should be reachable from the internet as `203.0.113.10`. The provider already routes all of `203.0.113.0/24` to EDGE. Add the static translation and mark the interfaces.",
                    "Der DMZ-Webserver `192.168.2.10` soll aus dem Internet als `203.0.113.10` erreichbar sein. Der Provider routet bereits ganz `203.0.113.0/24` zu EDGE. Lege die statische Übersetzung an und markiere die Interfaces.",
                ),
                network: EDGE_NET,
                goals: [
                    connects("web", l("The internet host opens `http://203.0.113.10`.", "Der Internet-Host öffnet `http://203.0.113.10`."), "NET", "203.0.113.10", 80),
                    connects("tls", l("It opens `https://203.0.113.10` too.", "Er öffnet auch `https://203.0.113.10`."), "NET", "203.0.113.10", 443),
                    custom("mapping", l("EDGE maps `192.168.2.10` to `203.0.113.10`.", "EDGE ordnet `192.168.2.10` der `203.0.113.10` zu."), network =>
                        network.config("EDGE").nat.statics.some(entry => entry.local === parseIp("192.168.2.10") && entry.global === parseIp("203.0.113.10")),
                    ),
                ],
                hints: [
                    l("The server's interface `g0/2` is inside, `g0/1` outside.", "Das Interface zum Server, `g0/2`, ist inside, `g0/1` outside."),
                    l("`ip nat inside source static 192.168.2.10 203.0.113.10`.", "`ip nat inside source static 192.168.2.10 203.0.113.10`."),
                ],
                solution: {
                    commands: {
                        EDGE: ["enable", "configure terminal", "interface g0/2", "ip nat inside", "interface g0/1", "ip nat outside", "exit", "ip nat inside source static 192.168.2.10 203.0.113.10", "end", "show ip nat translations"],
                    },
                },
                focus: "EDGE",
                explain: l(
                    "A static entry sits in the table permanently, so connections can start from outside. In real life you would add an ACL that only lets ports 80 and 443 through to it: NAT hides addresses, it is not a firewall.",
                    "Ein statischer Eintrag steht dauerhaft in der Tabelle, daher können Verbindungen von außen beginnen. In echt käme noch eine ACL dazu, die nur Port 80 und 443 durchlässt: NAT versteckt Adressen, es ist keine Firewall.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "hardening",
            title: l("Harden the devices", "Geräte absichern"),
            summary: l("SSH instead of Telnet, local users, port security, unused ports off.", "SSH statt Telnet, lokale Benutzer, Port Security, ungenutzte Ports aus."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Telnet sends everything in plain text, passwords included. **SSH** encrypts the session. It needs a hostname, a domain name (both go into the key name), an RSA key, a local user, and the vty lines set to `login local` and `transport input ssh`.",
                        "Telnet schickt alles im Klartext, Passwörter eingeschlossen. **SSH** verschlüsselt die Sitzung. Es braucht einen Hostnamen, einen Domainnamen (beide stecken im Schlüsselnamen), einen RSA-Schlüssel, einen lokalen Benutzer und die vty-Lines auf `login local` und `transport input ssh`.",
                    ),
                },
                {
                    type: "code",
                    label: "R1(config)#",
                    code: "ip domain-name lab.local\ncrypto key generate rsa modulus 2048\nip ssh version 2\nusername admin secret S3cure!pass\nline vty 0 4\n login local\n transport input ssh",
                },
                {
                    type: "p",
                    text: l(
                        "On switches, **port security** limits which MAC addresses may use a port. With `sticky` the switch learns the first one and writes it into the config. A different device on that port then triggers the violation action: `shutdown` (err-disabled, the default), `restrict` (drop and count) or `protect` (drop silently).",
                        "Auf Switches begrenzt **Port Security**, welche MAC-Adressen einen Port nutzen dürfen. Mit `sticky` lernt der Switch die erste und schreibt sie in die Konfiguration. Ein anderes Gerät an diesem Port löst dann die Verletzungsaktion aus: `shutdown` (err-disabled, Standard), `restrict` (verwerfen und zählen) oder `protect` (still verwerfen).",
                    ),
                },
                {
                    type: "code",
                    label: "SW1(config)#",
                    code: "interface fa0/1\n switchport mode access\n switchport port-security\n switchport port-security maximum 1\n switchport port-security mac-address sticky\n switchport port-security violation shutdown\ninterface range fa0/3 - 24\n shutdown",
                },
                {
                    type: "list",
                    items: [
                        l("Shut unused ports: nobody can plug in where nothing is supposed to be.", "Ungenutzte Ports abschalten: Wo nichts stecken soll, kann auch niemand etwas anstecken."),
                        l("Move management off VLAN 1 and put unused ports into an unused VLAN.", "Die Verwaltung aus VLAN 1 holen und ungenutzte Ports in ein unbenutztes VLAN stecken."),
                        l("`no ip http server`, banners, `exec-timeout`, and a syslog/NTP server complete a basic hardening.", "`no ip http server`, Banner, `exec-timeout` und ein Syslog-/NTP-Server runden ein Basis-Hardening ab."),
                    ],
                },
            ],
            takeaways: [
                l("SSH: domain name, RSA key, local user, `login local`, `transport input ssh`.", "SSH: Domainname, RSA-Schlüssel, lokaler Benutzer, `login local`, `transport input ssh`."),
                l("Port security with sticky MACs; violation `shutdown` err-disables the port.", "Port Security mit Sticky-MACs; Verletzung `shutdown` setzt den Port auf err-disabled."),
                l("Unused ports shut down.", "Ungenutzte Ports abschalten."),
            ],
        },
        {
            kind: "exercise",
            id: "ssh-access",
            title: l("SSH only", "Nur SSH"),
            summary: l("Remote access that is encrypted, with a local user.", "Fernzugriff verschlüsselt, mit lokalem Benutzer."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "Admins should manage R1 from PC1 over SSH with the user `admin`, and Telnet must be refused. R1's enable secret is `Adm1n!`. Set up SSH, then log in from PC1.",
                    "Admins sollen R1 von PC1 aus per SSH mit dem Benutzer `admin` verwalten, und Telnet soll abgelehnt werden. Das Enable-Secret von R1 ist `Adm1n!`. Richte SSH ein und melde dich dann von PC1 an.",
                ),
                network: {
                    topology: { devices: [pc("PC1", 20, 20, ROLE.admin), router("R1", 70, 20)], links: [link("PC1", "eth0", "R1", "g0/0")] },
                    config: { R1: ["interface g0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown", "exit", "enable secret Adm1n!"] },
                    hosts: { PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" } },
                },
                goals: [
                    sshOnly("ssh", l("SSH is ready and the vty lines accept only SSH with local users.", "SSH ist bereit, und die vty-Lines nehmen nur SSH mit lokalen Benutzern an."), "R1"),
                    connects("port22", l("PC1 can connect to R1 on port 22.", "PC1 kann R1 auf Port 22 erreichen."), "PC1", "192.168.1.1", 22),
                    refused("telnet", l("Telnet (port 23) from PC1 is refused.", "Telnet (Port 23) von PC1 wird abgelehnt."), "PC1", "192.168.1.1", 23),
                    ran("login", l("Log in from PC1 with `ssh -l admin 192.168.1.1`.", "Melde dich von PC1 mit `ssh -l admin 192.168.1.1` an."), "PC1", /^ssh admin@R1$/),
                ],
                hints: [
                    l("Order matters: `ip domain-name lab.local` before `crypto key generate rsa modulus 2048`.", "Die Reihenfolge zählt: `ip domain-name lab.local` vor `crypto key generate rsa modulus 2048`."),
                    l("`username admin secret …`, then `line vty 0 4` with `login local` and `transport input ssh`.", "`username admin secret …`, dann `line vty 0 4` mit `login local` und `transport input ssh`."),
                ],
                solution: {
                    commands: {
                        R1: [
                            "enable",
                            "Adm1n!",
                            "configure terminal",
                            "ip domain-name lab.local",
                            "crypto key generate rsa modulus 2048",
                            "ip ssh version 2",
                            "username admin secret S3cure!pass",
                            "line vty 0 4",
                            "login local",
                            "transport input ssh",
                            "end",
                        ],
                        PC1: ["ssh -l admin 192.168.1.1", "S3cure!pass", "show ip ssh", "exit"],
                    },
                },
                focus: "R1",
                explain: l(
                    "Without a domain name the key cannot be generated; without `login local` the user is never asked for. `transport input ssh` is what turns Telnet away. On real gear you would also limit the vty lines with an ACL to the admin network (`access-class`).",
                    "Ohne Domainnamen lässt sich der Schlüssel nicht erzeugen; ohne `login local` wird nie nach dem Benutzer gefragt. `transport input ssh` ist das, was Telnet abweist. Auf echter Hardware würde man die vty-Lines zusätzlich per ACL aufs Admin-Netz beschränken (`access-class`).",
                ),
            },
        },
        {
            kind: "exercise",
            id: "port-security",
            title: l("Lock the access ports", "Access-Ports sperren"),
            summary: l("Port security on a user port, unused ports off.", "Port Security an einem Benutzerport, ungenutzte Ports aus."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "On SW1, `fa0/1` should accept only the PC that is plugged in now (one sticky MAC, shut down on violation). Ports `fa0/3` to `fa0/24` are unused: switch them off.",
                    "Auf SW1 soll `fa0/1` nur den PC annehmen, der jetzt dransteckt (eine Sticky-MAC, bei Verletzung abschalten). Die Ports `fa0/3` bis `fa0/24` werden nicht genutzt: Schalte sie ab.",
                ),
                network: {
                    topology: { devices: [switch2("SW1", 50, 8), pc("PC1", 26, 34), pc("PC2", 74, 34)], links: [link("SW1", "fa0/1", "PC1", "eth0"), link("SW1", "fa0/2", "PC2", "eth0")] },
                    hosts: { PC1: { ip: "10.0.0.11/24" }, PC2: { ip: "10.0.0.12/24" } },
                },
                goals: [
                    configIs("secure", l("`fa0/1` is an access port with port security, at most 1 MAC, sticky.", "`fa0/1` ist ein Access-Port mit Port Security, höchstens 1 MAC, sticky."), "SW1", config => {
                        const port = config.interfaces["FastEthernet0/1"];
                        return Boolean(port && port.mode === "access" && port.portSecurity.enabled && port.portSecurity.maximum === 1 && port.portSecurity.sticky && port.portSecurity.violation === "shutdown");
                    }),
                    configIs("unused", l("`fa0/3` to `fa0/24` are shut down.", "`fa0/3` bis `fa0/24` sind abgeschaltet."), "SW1", config =>
                        Array.from({ length: 22 }, (_, index) => `FastEthernet0/${index + 3}`).every(name => config.interfaces[name]?.shutdown),
                    ),
                    pings("works", l("PC1 still reaches PC2.", "PC1 erreicht PC2 weiterhin."), "PC1", "PC2"),
                    ran("check", l("Check with `show port-security interface fa0/1`.", "Prüfe mit `show port-security interface fa0/1`."), "SW1", /^show port-security/),
                ],
                hints: [
                    l("Port security only works on a port set to `switchport mode access`.", "Port Security funktioniert nur auf einem Port mit `switchport mode access`."),
                    l("`switchport port-security`, `… maximum 1`, `… mac-address sticky`, `… violation shutdown`. Then `interface range fa0/3 - 24` and `shutdown`.", "`switchport port-security`, `… maximum 1`, `… mac-address sticky`, `… violation shutdown`. Dann `interface range fa0/3 - 24` und `shutdown`."),
                ],
                solution: {
                    commands: {
                        SW1: [
                            "enable",
                            "configure terminal",
                            "interface fa0/1",
                            "switchport mode access",
                            "switchport port-security",
                            "switchport port-security maximum 1",
                            "switchport port-security mac-address sticky",
                            "switchport port-security violation shutdown",
                            "exit",
                            "interface range fa0/3 - 24",
                            "shutdown",
                            "end",
                            "show port-security interface fa0/1",
                        ],
                    },
                },
                focus: "SW1",
                explain: l(
                    "Once PC1 sends a frame, its MAC appears as `sticky` in the running config; save it and it survives a reboot. Swap the PC and `fa0/1` goes err-disabled; `shutdown` then `no shutdown` brings it back after the cause is gone.",
                    "Sobald PC1 einen Frame schickt, erscheint seine MAC als `sticky` in der laufenden Konfiguration; gespeichert überlebt sie einen Neustart. Tauscht jemand den PC, geht `fa0/1` in err-disabled; `shutdown` und dann `no shutdown` holen ihn zurück, wenn die Ursache weg ist.",
                ),
            },
        },
        ...ACCESS_SECURITY_LEVELS,
        {
            kind: "lesson",
            id: "dns-web",
            title: l("DNS and the web", "DNS und das Web"),
            summary: l("From a name to an address to a page.", "Vom Namen zur Adresse zur Seite."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "People type names, packets need addresses. **DNS** translates: the PC asks its configured DNS server (UDP 53), which answers from its records or asks other servers on the PC's behalf, from the root down to the domain's own servers.",
                        "Menschen tippen Namen, Pakete brauchen Adressen. **DNS** übersetzt: Der PC fragt seinen eingetragenen DNS-Server (UDP 53), der aus seinen Einträgen antwortet oder für den PC weitere Server fragt, von der Root bis zu den Servern der Domain selbst.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Record", "Eintrag", "table heading: type of a DNS record"), l("Holds", "Enthält", "table heading: what a DNS record contains")],
                    rows: [
                        [same("A / AAAA"), l("IPv4 / IPv6 address of a name", "IPv4- / IPv6-Adresse eines Namens")],
                        [same("CNAME"), l("An alias pointing to another name", "Ein Alias, der auf einen anderen Namen zeigt")],
                        [same("MX"), l("The mail servers of a domain", "Die Mailserver einer Domain")],
                        [same("NS"), l("The name servers responsible for a domain", "Die zuständigen Nameserver einer Domain")],
                        [same("PTR"), l("Address back to name (reverse lookup)", "Adresse zurück zum Namen (Reverse Lookup)")],
                    ],
                },
                {
                    type: "code",
                    label: "PC1",
                    code: "C:\\> nslookup intranet.example\nServer:  10.0.0.53\nAddress: 10.0.0.53\n\nName:    intranet.example\nAddress:  10.0.0.80\n\nC:\\> curl http://intranet.example\nHTTP/1.1 200 OK",
                },
                {
                    type: "p",
                    text: l(
                        "\"The internet is down\" is often just DNS: the ping to an address works, the name does not resolve. Test both: `ping 10.0.0.80`, then `nslookup` the name. HTTP then opens a TCP connection to port 80; HTTPS adds TLS on port 443.",
                        "\"Das Internet geht nicht\" ist oft nur DNS: Der Ping auf eine Adresse klappt, der Name löst nicht auf. Teste beides: `ping 10.0.0.80`, dann `nslookup` auf den Namen. HTTP öffnet danach eine TCP-Verbindung auf Port 80; HTTPS legt TLS auf Port 443 darüber.",
                    ),
                },
            ],
            takeaways: [
                l("DNS: names to addresses over UDP 53; A, AAAA, CNAME, MX, NS, PTR.", "DNS: Namen zu Adressen über UDP 53; A, AAAA, CNAME, MX, NS, PTR."),
                l("Address works, name fails: a DNS problem.", "Adresse geht, Name nicht: ein DNS-Problem."),
                l("`nslookup` tests DNS, `curl` the web service.", "`nslookup` testet DNS, `curl` den Webdienst."),
            ],
        },
        {
            kind: "exercise",
            id: "dns-troubleshoot",
            title: l("\"The intranet is down\"", "\"Das Intranet geht nicht\""),
            summary: l("A ticket from the helpdesk. Find out what really is wrong.", "Ein Ticket vom Helpdesk. Finde heraus, was wirklich kaputt ist."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "A user on PC1 says `http://intranet.example` does not load. The web server is `10.0.0.80`, the company DNS server `10.0.0.53`. Find the problem, fix it and open the page from PC1.",
                    "Ein Benutzer an PC1 sagt, `http://intranet.example` lädt nicht. Der Webserver ist `10.0.0.80`, der Firmen-DNS-Server `10.0.0.53`. Finde das Problem, behebe es und öffne die Seite von PC1.",
                ),
                network: {
                    topology: {
                        devices: [pc("PC1", 8, 30), router("R1", 38, 30), switch2("SW1", 64, 30), server("WEB", 92, 10, "intranet"), server("DNS", 92, 50, "DNS")],
                        links: [link("PC1", "eth0", "R1", "g0/0"), link("R1", "g0/1", "SW1", "g0/1"), link("SW1", "fa0/1", "WEB", "eth0"), link("SW1", "fa0/2", "DNS", "eth0")],
                    },
                    config: { R1: ["interface g0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown", "interface g0/1", "ip address 10.0.0.1 255.255.255.0", "no shutdown"] },
                    hosts: {
                        PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" },
                        WEB: { ip: "10.0.0.80/24", gateway: "10.0.0.1", services: ["http", "https"] },
                        DNS: { ip: "10.0.0.53/24", gateway: "10.0.0.1", services: ["dns"], records: { "intranet.example": "10.0.0.80", "www.intranet.example": "10.0.0.80" } },
                    },
                },
                goals: [
                    custom("resolves", l("PC1 resolves `intranet.example` to `10.0.0.80`.", "PC1 löst `intranet.example` zu `10.0.0.80` auf."), network => {
                        const result = resolveName(network, "PC1", "intranet.example");
                        return "ip" in result && result.ip === parseIp("10.0.0.80");
                    }),
                    ran("nslookup", l("Test the name with `nslookup`.", "Teste den Namen mit `nslookup`."), "PC1", /^nslookup intranet\.example\.?$/),
                    ran("curl", l("Open the page with `curl http://intranet.example`.", "Öffne die Seite mit `curl http://intranet.example`."), "PC1", /^curl intranet\.example$/),
                ],
                hints: [
                    l("Does `ping 10.0.0.80` work from PC1? And `nslookup intranet.example`? Compare.", "Klappt `ping 10.0.0.80` von PC1? Und `nslookup intranet.example`? Vergleiche."),
                    l("`ipconfig /all` shows no DNS server. Set `10.0.0.53` in PC1's network settings.", "`ipconfig /all` zeigt keinen DNS-Server. Trag `10.0.0.53` in die Netzwerkeinstellungen von PC1 ein."),
                ],
                solution: {
                    hosts: { PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1", dns: "10.0.0.53" } },
                    commands: { PC1: ["ping 10.0.0.80", "nslookup intranet.example", "curl http://intranet.example"] },
                },
                focus: "PC1",
                explain: l(
                    "The network was fine all along: the address answered, only the name did not. Without a DNS server PC1 cannot turn names into addresses. In a real office DHCP hands out the DNS server, so a missing `dns-server` line in the pool causes the same ticket for everyone.",
                    "Das Netz war die ganze Zeit in Ordnung: Die Adresse hat geantwortet, nur der Name nicht. Ohne DNS-Server kann PC1 keine Namen in Adressen verwandeln. In einem echten Büro verteilt DHCP den DNS-Server, also erzeugt eine fehlende `dns-server`-Zeile im Pool dasselbe Ticket für alle.",
                ),
            },
        },
        ...EDGE_LEVELS,
        {
            kind: "lesson",
            id: "wireless",
            title: l("Wireless LANs", "WLAN"),
            summary: l("Bands, channels, SSIDs, security, and controllers.", "Frequenzbänder, Kanäle, SSIDs, Sicherheit und Controller."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Wi-Fi (IEEE 802.11) is Ethernet over radio. An **access point** (AP) bridges wireless clients into a VLAN, usually over a trunk or an access port. Each wireless network has a name, the **SSID**, and each SSID usually maps to one VLAN.",
                        "WLAN (IEEE 802.11) ist Ethernet über Funk. Ein **Access Point** (AP) verbindet drahtlose Clients mit einem VLAN, meist über einen Trunk oder einen Access-Port. Jedes WLAN hat einen Namen, die **SSID**, und jede SSID gehört meist zu einem VLAN.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Band", "Band", "table heading: radio frequency band"), l("Range", "Reichweite", "table heading: how far a wireless signal gets"), l("Channels", "Kanäle")],
                    rows: [
                        [l("2.4 GHz", "2,4 GHz"), l("Longest, through walls", "Am weitesten, durch Wände", "range of a wireless signal"), l("Only 1, 6, 11 do not overlap", "Nur 1, 6, 11 überlappen nicht")],
                        [same("5 GHz"), l("Shorter", "Kürzer", "range of a wireless signal"), l("Many non-overlapping channels", "Viele überlappungsfreie Kanäle")],
                        [same("6 GHz (Wi-Fi 6E/7)"), l("Shortest", "Am kürzesten", "range of a wireless signal"), l("Lots of clean spectrum", "Viel freies Spektrum")],
                    ],
                },
                {
                    type: "list",
                    items: [
                        l("Neighbouring APs use different channels so they do not talk over each other.", "Benachbarte APs nutzen verschiedene Kanäle, damit sie sich nicht gegenseitig übertönen."),
                        l("Security today: **WPA3** (or at least WPA2 with AES). Personal mode uses a shared passphrase, Enterprise mode logs each user in through 802.1X and a RADIUS server.", "Sicherheit heute: **WPA3** (oder mindestens WPA2 mit AES). Der Personal-Modus nutzt eine gemeinsame Passphrase, der Enterprise-Modus meldet jeden Benutzer über 802.1X und einen RADIUS-Server an."),
                        l("Many APs are managed centrally by a **wireless LAN controller** (WLC) or a cloud dashboard: one config, consistent roaming between APs.", "Viele APs werden zentral von einem **Wireless LAN Controller** (WLC) oder einem Cloud-Dashboard verwaltet: eine Konfiguration, nahtloses Roaming zwischen APs."),
                    ],
                },
                {
                    type: "callout",
                    tone: "tip",
                    text: l(
                        "Guest Wi-Fi belongs in its own VLAN with an ACL that only allows the internet. That is stricter than your earlier ACL for the guest LAN, which still let guests into the office LAN.",
                        "Gäste-WLAN gehört in ein eigenes VLAN mit einer ACL, die nur das Internet erlaubt. Das ist strenger als deine ACL für das Gäste-LAN von vorhin: Sie ließ Gäste noch ins Büro-LAN.",
                    ),
                },
            ],
            takeaways: [
                l("SSID = network name, usually one VLAN per SSID.", "SSID = Netzname, meist ein VLAN pro SSID."),
                l("2.4 GHz: channels 1, 6, 11. 5 and 6 GHz: more channels, less range.", "2,4 GHz: Kanäle 1, 6, 11. 5 und 6 GHz: mehr Kanäle, weniger Reichweite."),
                l("WPA3 or WPA2-AES; Enterprise with 802.1X for companies.", "WPA3 oder WPA2-AES; Enterprise mit 802.1X für Firmen."),
            ],
        },
        {
            kind: "exercise",
            id: "wifi-terms",
            title: l("Wi-Fi terms", "WLAN-Begriffe"),
            summary: l("Match what you would meet in a wireless setup.", "Ordne zu, was dir in einem WLAN-Setup begegnet."),
            exercise: {
                kind: "match",
                prompt: l("Match each term with its meaning.", "Ordne jedem Begriff seine Bedeutung zu."),
                pairs: [
                    { id: "ssid", left: same("SSID"), right: l("The name of a wireless network", "Der Name eines WLANs") },
                    { id: "wpa3", left: same("WPA3"), right: l("Current Wi-Fi security standard", "Aktueller WLAN-Sicherheitsstandard") },
                    { id: "dot1x", left: same("802.1X"), right: l("Per-user login through a RADIUS server", "Anmeldung pro Benutzer über einen RADIUS-Server") },
                    { id: "wlc", left: same("WLC"), right: l("Manages many access points centrally", "Verwaltet viele Access Points zentral") },
                    { id: "ch", left: same("1, 6, 11"), right: l("Non-overlapping 2.4 GHz channels", "Überlappungsfreie 2,4-GHz-Kanäle") },
                ],
                explain: l(
                    "These five come up in every wireless design: name the network, secure it, authenticate users, manage the APs, plan the channels.",
                    "Diese fünf tauchen in jedem WLAN-Design auf: Netz benennen, absichern, Benutzer anmelden, APs verwalten, Kanäle planen.",
                ),
            },
        },
        ...QOS_LEVELS,
        {
            kind: "lesson",
            id: "automation",
            title: l("Network automation", "Netzwerkautomatisierung"),
            summary: l("APIs, JSON, YANG models, and tools that configure many devices at once.", "APIs, JSON, YANG-Modelle und Werkzeuge, die viele Geräte auf einmal konfigurieren."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Typing the same VLAN into 200 switches by hand is slow and error-prone. Modern networks are configured by programs: a script or tool reads the desired state and pushes it to every device, the same way, every time.",
                        "Dasselbe VLAN von Hand in 200 Switches zu tippen ist langsam und fehleranfällig. Moderne Netze werden von Programmen konfiguriert: Ein Skript oder Werkzeug liest den Sollzustand und überträgt ihn auf jedes Gerät, gleich, jedes Mal.",
                    ),
                },
                {
                    type: "list",
                    items: [
                        l("**REST APIs** use HTTP methods: GET reads, POST creates, PUT replaces, PATCH changes, DELETE removes. Data comes as **JSON**.", "**REST-APIs** nutzen HTTP-Methoden: GET liest, POST legt an, PUT ersetzt, PATCH ändert, DELETE löscht. Daten kommen als **JSON**."),
                        l("**YANG** models describe what a device's config looks like; **NETCONF** (XML over SSH) and **RESTCONF** (JSON over HTTPS) read and write it.", "**YANG**-Modelle beschreiben, wie die Konfiguration eines Geräts aussieht; **NETCONF** (XML über SSH) und **RESTCONF** (JSON über HTTPS) lesen und schreiben sie."),
                        l("Tools like **Ansible** describe the desired state in files; **controllers** (SDN) hold the whole network's state and program the devices.", "Werkzeuge wie **Ansible** beschreiben den Sollzustand in Dateien; **Controller** (SDN) halten den Zustand des ganzen Netzes und programmieren die Geräte."),
                    ],
                },
                {
                    type: "code",
                    label: "GET /restconf/data/interfaces",
                    code: '{\n  "interfaces": [\n    { "name": "GigabitEthernet0/0", "enabled": true,  "ipv4": "192.168.1.1/24" },\n    { "name": "GigabitEthernet0/1", "enabled": true,  "ipv4": "10.0.12.1/30" },\n    { "name": "GigabitEthernet0/2", "enabled": false, "ipv4": null }\n  ]\n}',
                },
                {
                    type: "p",
                    text: l(
                        "JSON is objects in `{ }` with \"key\": value pairs, lists in `[ ]`, strings in quotes, and `true`, `false`, `null`. Reading it fluently is the first automation skill.",
                        "JSON sind Objekte in `{ }` mit \"Schlüssel\": Wert-Paaren, Listen in `[ ]`, Texte in Anführungszeichen und `true`, `false`, `null`. Es flüssig zu lesen ist die erste Automatisierungsfähigkeit.",
                    ),
                },
                {
                    type: "links",
                    items: [
                        { label: "RFC 8040: RESTCONF", href: "https://www.rfc-editor.org/rfc/rfc8040" },
                        { label: "RFC 6241: NETCONF", href: "https://www.rfc-editor.org/rfc/rfc6241" },
                        { label: "RFC 7950: YANG 1.1", href: "https://www.rfc-editor.org/rfc/rfc7950" },
                    ],
                },
            ],
            takeaways: [
                l("Automation pushes a desired state to many devices the same way.", "Automatisierung bringt einen Sollzustand gleichförmig auf viele Geräte."),
                l("REST: GET, POST, PUT, PATCH, DELETE; data in JSON.", "REST: GET, POST, PUT, PATCH, DELETE; Daten in JSON."),
                l("YANG models + NETCONF/RESTCONF; Ansible and controllers on top.", "YANG-Modelle + NETCONF/RESTCONF; Ansible und Controller obendrauf."),
            ],
        },
        {
            kind: "exercise",
            id: "json-read",
            title: l("Read the API reply", "Die API-Antwort lesen"),
            summary: l("Pull facts out of a JSON response.", "Fakten aus einer JSON-Antwort ziehen."),
            exercise: {
                kind: "fill",
                scenario: l("A RESTCONF call to R7 returned this. Answer from the data.", "Ein RESTCONF-Aufruf an R7 hat das geliefert. Antworte anhand der Daten."),
                code: '{\n  "hostname": "R7",\n  "interfaces": [\n    { "name": "GigabitEthernet0/0", "enabled": true,  "ipv4": "172.16.0.1/24",  "mtu": 1500 },\n    { "name": "GigabitEthernet0/1", "enabled": false, "ipv4": "10.9.9.1/30",    "mtu": 1500 },\n    { "name": "GigabitEthernet0/2", "enabled": true,  "ipv4": "10.20.0.17/28", "mtu": 9000 },\n    { "name": "Loopback0",          "enabled": true,  "ipv4": "7.7.7.7/32",     "mtu": 1514 }\n  ]\n}',
                parts: [
                    { id: "down", prompt: l("Which interface is disabled? (full name)", "Welches Interface ist deaktiviert? (voller Name)"), answer: "GigabitEthernet0/1", format: "text" },
                    { id: "jumbo", prompt: l("The address of the interface with jumbo frames (MTU 9000), without prefix", "Die Adresse des Interfaces mit Jumbo-Frames (MTU 9000), ohne Präfix"), answer: "10.20.0.17", format: "ip" },
                    { id: "count", prompt: l("How many interfaces are enabled?", "Wie viele Interfaces sind aktiviert?"), answer: "3", format: "number" },
                    { id: "method", prompt: l("Which HTTP method would change only the MTU of one interface?", "Welche HTTP-Methode würde nur die MTU eines Interfaces ändern?"), answer: "PATCH", format: "text", hint: l("PUT replaces the whole object; the other one changes just the fields you send.", "PUT ersetzt das ganze Objekt; die andere ändert nur die Felder, die du schickst.") },
                ],
                explain: l(
                    "Structured data is why automation works: a script can filter `enabled == false` across 500 routers in a second instead of reading 500 `show` outputs. PATCH sends only the changed field.",
                    "Strukturierte Daten sind der Grund, warum Automatisierung funktioniert: Ein Skript filtert `enabled == false` über 500 Router in einer Sekunde, statt 500 `show`-Ausgaben zu lesen. PATCH schickt nur das geänderte Feld.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "capstone",
            title: l("Capstone: four faults", "Abschluss: vier Fehler"),
            summary: l("A small campus with several problems at once. Fix them all.", "Ein kleiner Campus mit mehreren Problemen auf einmal. Behebe sie alle."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "Sales (VLAN 10, `192.168.10.0/24`) cannot reach the server `10.0.0.80` behind R2. R1 routes the VLAN on a stick and talks OSPF to R2. Someone left four faults in this network. Find them layer by layer and fix them.",
                    "Der Vertrieb (VLAN 10, `192.168.10.0/24`) erreicht den Server `10.0.0.80` hinter R2 nicht. R1 routet das VLAN als Router on a Stick und spricht OSPF mit R2. Jemand hat vier Fehler in diesem Netz hinterlassen. Finde sie Schicht für Schicht und behebe sie.",
                ),
                network: {
                    topology: {
                        devices: [pc("PC1", 6, 10, ROLE.sales), pc("PC2", 6, 50, ROLE.sales), switch2("SW1", 26, 30), router("R1", 50, 30), router("R2", 74, 30), server("SRV1", 96, 30, "10.0.0.80")],
                        links: [
                            link("PC1", "eth0", "SW1", "fa0/1"),
                            link("PC2", "eth0", "SW1", "fa0/2"),
                            link("SW1", "g0/1", "R1", "g0/0"),
                            link("R1", "g0/1", "R2", "g0/1"),
                            link("R2", "g0/0", "SRV1", "eth0"),
                        ],
                    },
                    config: {
                        SW1: [
                            "vlan 10",
                            "name SALES",
                            "vlan 20",
                            "name TECH",
                            "exit",
                            "interface fa0/1",
                            "switchport mode access",
                            "switchport access vlan 10",
                            "interface fa0/2",
                            "switchport mode access",
                            "switchport access vlan 20",
                            "interface g0/1",
                            "switchport mode trunk",
                            "switchport trunk allowed vlan 20",
                        ],
                        R1: [
                            "interface g0/0",
                            "no shutdown",
                            "interface g0/0.10",
                            "encapsulation dot1Q 10",
                            "ip address 192.168.10.1 255.255.255.0",
                            "interface g0/0.20",
                            "encapsulation dot1Q 20",
                            "ip address 192.168.20.1 255.255.255.0",
                            "interface g0/1",
                            "ip address 10.0.12.1 255.255.255.252",
                            "no shutdown",
                            "exit",
                            "router ospf 1",
                            "router-id 1.1.1.1",
                            "network 192.168.0.0 0.0.255.255 area 0",
                            "network 10.0.12.0 0.0.0.3 area 0",
                        ],
                        R2: [
                            "interface g0/0",
                            "ip address 10.0.0.1 255.255.255.0",
                            "no shutdown",
                            "interface g0/1",
                            "ip address 10.0.12.2 255.255.255.252",
                            "no shutdown",
                            "exit",
                            "access-list 5 deny 192.168.10.0 0.0.0.255",
                            "access-list 5 permit any",
                            "interface g0/0",
                            "ip access-group 5 out",
                            "exit",
                            "router ospf 1",
                            "router-id 2.2.2.2",
                            "network 10.0.0.0 0.0.0.255 area 0",
                            "network 10.0.12.0 0.0.0.3 area 0",
                            "passive-interface g0/1",
                        ],
                    },
                    hosts: {
                        PC1: { ip: "192.168.10.11/24", gateway: "192.168.10.1" },
                        PC2: { ip: "192.168.10.12/24", gateway: "192.168.10.1" },
                        SRV1: { ip: "10.0.0.80/24", gateway: "10.0.0.1" },
                    },
                },
                goals: [
                    accessIn("vlan", l("PC2's port is in VLAN 10.", "Der Port von PC2 ist in VLAN 10."), "SW1", ["fa0/2"], 10),
                    pings("gw", l("PC1 reaches its gateway `192.168.10.1`.", "PC1 erreicht sein Gateway `192.168.10.1`."), "PC1", "192.168.10.1"),
                    ospfFull("ospf", l("R1 and R2 are OSPF neighbours.", "R1 und R2 sind OSPF-Nachbarn."), "R1", "R2"),
                    pings("pc1", l("PC1 reaches the server.", "PC1 erreicht den Server."), "PC1", "SRV1"),
                    pings("pc2", l("PC2 reaches the server.", "PC2 erreicht den Server."), "PC2", "SRV1"),
                ],
                hints: [
                    l("Layer 2 first: `show vlan brief` and `show interfaces trunk` on SW1. Two things are off there.", "Zuerst Schicht 2: `show vlan brief` und `show interfaces trunk` auf SW1. Dort stimmen zwei Dinge nicht."),
                    l("Then `show ip ospf neighbor` on R1: empty. Look at R2's OSPF settings with `show running-config`.", "Dann `show ip ospf neighbor` auf R1: leer. Schau dir die OSPF-Einstellungen von R2 mit `show running-config` an."),
                    l("Routes are back but pings to the server still fail? `show access-lists` on R2.", "Die Routen sind da, aber Pings zum Server scheitern noch? `show access-lists` auf R2."),
                ],
                solution: {
                    commands: {
                        SW1: ["enable", "configure terminal", "interface fa0/2", "switchport access vlan 10", "interface g0/1", "switchport trunk allowed vlan 10,20", "end"],
                        R2: ["enable", "configure terminal", "router ospf 1", "no passive-interface g0/1", "exit", "interface g0/0", "no ip access-group 5 out", "end"],
                    },
                },
                focus: "SW1",
                explain: l(
                    "Four faults on the way up: PC2 in the wrong VLAN and VLAN 10 missing from the trunk (layer 2), OSPF passive on the only link between the routers (layer 3), and a forgotten ACL. Bottom-up each one shows itself in a single `show` command. That is the whole method, and it scales to real networks.",
                    "Vier Fehler von unten nach oben: PC2 im falschen VLAN und VLAN 10 fehlt auf dem Trunk (Schicht 2), OSPF passiv auf der einzigen Leitung zwischen den Routern (Schicht 3) und eine vergessene ACL. Von unten nach oben zeigt sich jeder in einem einzigen `show`-Befehl. Das ist die ganze Methode, und sie trägt bis in echte Netze.",
                ),
            },
        },
        {
            kind: "quiz",
            id: "pro-quiz",
            title: l("Check: services and security", "Check: Dienste und Sicherheit"),
            summary: l("Eight questions across the course.", "Acht Fragen quer durch den Kurs."),
            questions: [
                q("helper", l("Clients in a branch get no DHCP address; the server is at HQ. What is missing most likely?", "Clients in einer Filiale bekommen keine DHCP-Adresse; der Server steht in der Zentrale. Was fehlt am wahrscheinlichsten?"), l("`ip helper-address` on the branch router's LAN interface", "`ip helper-address` auf dem LAN-Interface des Filialrouters"), [l("`ip dhcp excluded-address` at HQ", "`ip dhcp excluded-address` in der Zentrale"), l("A default route on the PCs", "Eine Default-Route auf den PCs"), l("`service dhcp` on the switch", "`service dhcp` auf dem Switch")], l("Routers stop broadcasts; the helper relays the Discover as unicast.", "Router stoppen Broadcasts; der Helper gibt das Discover als Unicast weiter.")),
                q("implicit", l("An ACL has only `deny 10.0.0.0 0.255.255.255`. What does it do to traffic from 192.168.1.5?", "Eine ACL hat nur `deny 10.0.0.0 0.255.255.255`. Was macht sie mit Verkehr von 192.168.1.5?"), l("Drops it: the implicit deny matches", "Verwirft ihn: das implizite Deny greift"), [l("Permits it: it does not match the deny", "Lässt ihn durch: Er passt nicht auf das Deny"), l("Logs it", "Protokolliert ihn"), l("Sends it back", "Schickt ihn zurück")], l("No line matched, so the invisible `deny any` at the end decides.", "Keine Zeile hat gepasst, also entscheidet das unsichtbare `deny any` am Ende.")),
                q("std-place", l("Where do you place a standard ACL?", "Wo platziert man eine Standard-ACL?"), l("Close to the destination", "Nah am Ziel"), [l("Close to the source", "Nah an der Quelle"), l("On every interface", "Auf jedem Interface"), l("Only on the internet link", "Nur auf der Internetleitung")], l("It only sees the source; near the source it would block that source from everything.", "Sie sieht nur die Quelle; nah an der Quelle würde sie diese Quelle von allem abschneiden.")),
                q("pat", l("What lets 50 PCs share one public address?", "Was lässt 50 PCs sich eine öffentliche Adresse teilen?"), l("PAT (NAT overload)", "PAT (NAT Overload)"), [l("Static NAT", "Statisches NAT"), same("DHCP"), l("A standard ACL", "Eine Standard-ACL")], l("PAT tells the sessions apart by port numbers.", "PAT unterscheidet die Sitzungen an den Portnummern.")),
                q("inside-global", l("In NAT terms, what is the public address an inside host appears as?", "Wie heißt bei NAT die öffentliche Adresse, als die ein innerer Host erscheint?"), same("Inside global"), [same("Inside local"), same("Outside global"), same("Outside local")], l("Inside = the host is ours; global = as seen from outside.", "Inside = der Host gehört zu uns; global = von außen gesehen.")),
                qm("ssh-needs", l("Which are required for SSH logins with a local user? Tick all.", "Was ist für SSH-Anmeldungen mit lokalem Benutzer nötig? Kreuze alle an."), [l("A domain name", "Ein Domainname"), l("An RSA key", "Ein RSA-Schlüssel"), l("`login local` on the vty lines", "`login local` auf den vty-Lines")], [l("`service password-encryption`", "`service password-encryption`"), l("A DHCP pool", "Ein DHCP-Pool")], l("Password encryption is good practice but not needed for SSH.", "Passwortverschlüsselung ist gute Praxis, aber für SSH nicht nötig.")),
                q("violation", l("Port security with default settings sees a second MAC. What happens to the port?", "Port Security mit Standardeinstellungen sieht eine zweite MAC. Was passiert mit dem Port?"), l("It goes err-disabled", "Er geht in err-disabled"), [l("It drops only the new MAC silently", "Er verwirft nur die neue MAC still"), l("It becomes a trunk", "Er wird zum Trunk", "a switch port"), l("Nothing", "Nichts")], l("The default violation mode is `shutdown`.", "Der Standard-Verletzungsmodus ist `shutdown`.")),
                q("dns-symptom", l("`ping 10.0.0.80` works, `ping intranet.example` says it cannot find the host. Where is the problem?", "`ping 10.0.0.80` klappt, `ping intranet.example` findet den Host nicht. Wo liegt das Problem?"), same("DNS"), [l("Routing", "Routing"), l("The gateway", "Das Gateway"), l("A VLAN", "Ein VLAN")], l("The path works; only name resolution fails.", "Der Weg funktioniert; nur die Namensauflösung scheitert.")),
            ],
        },
    ],
    exam: [
        q("e-dora", l("Which DHCP message does the server send first?", "Welche DHCP-Nachricht schickt der Server zuerst?"), same("Offer"), [same("Discover"), same("Request"), same("Acknowledge")], l("Discover (client), Offer (server), Request (client), Acknowledge (server).", "Discover (Client), Offer (Server), Request (Client), Acknowledge (Server).")),
        q("e-excluded", l("Why exclude addresses from a DHCP pool?", "Warum schließt man Adressen aus einem DHCP-Pool aus?"), l("They are used by devices with fixed addresses", "Sie werden von Geräten mit festen Adressen genutzt"), [l("They are broadcast addresses", "Es sind Broadcast-Adressen"), l("DHCP cannot use them", "DHCP kann sie nicht nutzen"), l("To make the lease shorter", "Um die Leihe zu verkürzen")], l("Gateways, servers and printers keep their static addresses without conflicts.", "Gateways, Server und Drucker behalten so ihre festen Adressen ohne Konflikte.")),
        q("e-binding", l("Which command lists the leases on a router acting as DHCP server?", "Welcher Befehl zeigt die Leihen auf einem Router, der DHCP-Server ist?"), same("show ip dhcp binding"), [same("show dhcp lease"), same("show ip dhcp pool"), same("show arp")], l("`binding` maps each address to the client's MAC.", "`binding` ordnet jeder Adresse die MAC des Clients zu.")),
        q("e-wild-host", l("Which ACL line matches only the host 10.1.1.5?", "Welche ACL-Zeile trifft nur den Host 10.1.1.5?"), same("permit host 10.1.1.5"), [same("permit 10.1.1.5 255.255.255.255"), same("permit 10.1.1.0 0.0.0.255"), same("permit any 10.1.1.5")], l("`host` equals the wildcard 0.0.0.0.", "`host` entspricht der Wildcard 0.0.0.0.")),
        q("e-order", l("An ACL starts with `permit ip any any`, then `deny tcp any any eq 23`. Is Telnet blocked?", "Eine ACL beginnt mit `permit ip any any`, dann `deny tcp any any eq 23`. Ist Telnet gesperrt?"), l("No, the first line already permits it", "Nein, die erste Zeile erlaubt es schon"), [l("Yes, deny lines are checked first", "Ja, Deny-Zeilen werden zuerst geprüft"), l("Yes, the more specific line wins", "Ja, die spezifischere Zeile gewinnt"), l("Only for inbound traffic", "Nur für eingehenden Verkehr")], l("First match wins, top to bottom. Specific lines go first.", "Der erste Treffer gewinnt, von oben nach unten. Spezifische Zeilen gehören nach oben.")),
        q("e-ext-place", l("Where do you place an extended ACL?", "Wo platziert man eine Extended-ACL?"), l("Close to the source", "Nah an der Quelle"), [l("Close to the destination", "Nah am Ziel"), l("On the switch", "Auf dem Switch"), l("Anywhere, it does not matter", "Irgendwo, es ist egal")], l("It can match precisely, so it drops unwanted traffic early.", "Sie kann genau filtern, also verwirft sie unerwünschten Verkehr früh.")),
        q("e-per-if", l("How many IPv4 ACLs can be applied to one interface?", "Wie viele IPv4-ACLs kann man auf ein Interface anwenden?"), l("One per direction (in and out)", "Eine pro Richtung (in und out)"), [l("As many as you like", "Beliebig viele"), l("Exactly one in total", "Insgesamt genau eine"), l("One per VLAN", "Eine pro VLAN")], l("A second `ip access-group … in` replaces the first.", "Ein zweites `ip access-group … in` ersetzt das erste.")),
        q("e-nat-inside", l("NAT does not translate. Which check comes first?", "NAT übersetzt nicht. Was prüfst du zuerst?"), l("`ip nat inside` and `ip nat outside` on the right interfaces", "`ip nat inside` und `ip nat outside` auf den richtigen Interfaces"), [l("The DHCP pool", "Den DHCP-Pool"), l("The STP root", "Die STP-Root"), l("The enable secret", "Das Enable-Secret")], l("Swapped or missing inside/outside marks are the most common NAT fault.", "Vertauschte oder fehlende Inside/Outside-Markierungen sind der häufigste NAT-Fehler.")),
        q("e-static-nat", l("Which NAT type makes an inside web server reachable from the internet?", "Welche NAT-Art macht einen inneren Webserver aus dem Internet erreichbar?"), l("Static NAT", "Statisches NAT"), [same("PAT"), l("Dynamic NAT with a pool", "Dynamisches NAT mit Pool"), l("None, NAT cannot do that", "Keine, NAT kann das nicht")], l("A permanent one-to-one mapping lets connections start from outside.", "Eine dauerhafte Eins-zu-eins-Zuordnung lässt Verbindungen von außen beginnen.")),
        q("e-rsa", l("`crypto key generate rsa` fails. What is usually missing?", "`crypto key generate rsa` schlägt fehl. Was fehlt meistens?"), l("A domain name (`ip domain-name`)", "Ein Domainname (`ip domain-name`)"), [l("A local user", "Ein lokaler Benutzer"), same("transport input ssh"), l("An IP address on the vty", "Eine IP-Adresse auf der vty")], l("The key is named after hostname and domain name.", "Der Schlüssel wird nach Hostname und Domainname benannt.")),
        q("e-telnet", l("Why replace Telnet with SSH?", "Warum ersetzt man Telnet durch SSH?"), l("Telnet sends everything, including passwords, in plain text", "Telnet schickt alles, auch Passwörter, im Klartext"), [l("Telnet is slower", "Telnet ist langsamer"), l("SSH needs no password", "SSH braucht kein Passwort"), l("Telnet only works over UDP", "Telnet funktioniert nur über UDP")], l("Anyone capturing the traffic can read a Telnet session.", "Wer den Verkehr mitschneidet, kann eine Telnet-Sitzung mitlesen.")),
        q("e-sticky", l("What does `switchport port-security mac-address sticky` do?", "Was macht `switchport port-security mac-address sticky`?"), l("Learns the connected MAC and writes it into the running config", "Lernt die angeschlossene MAC und schreibt sie in die laufende Konfiguration"), [l("Blocks all MAC addresses", "Sperrt alle MAC-Adressen"), l("Makes the port a trunk", "Macht den Port zum Trunk"), l("Deletes the MAC table", "Löscht die MAC-Tabelle")], l("Saved with the config, the learned address survives reboots.", "Mit der Konfiguration gespeichert, überlebt die gelernte Adresse Neustarts.")),
        q("e-errdisable", l("A port is err-disabled after a security violation. How do you bring it back (after removing the cause)?", "Ein Port ist nach einer Sicherheitsverletzung err-disabled. Wie holst du ihn zurück (nachdem die Ursache weg ist)?"), l("`shutdown`, then `no shutdown` on the interface", "`shutdown`, dann `no shutdown` auf dem Interface"), [same("reload"), same("clear mac address-table"), same("no switchport port-security")], l("Bouncing the interface resets the err-disabled state.", "Das Interface aus- und wieder einzuschalten setzt den err-disabled-Zustand zurück.")),
        q("e-mx", l("Which DNS record names a domain's mail servers?", "Welcher DNS-Eintrag nennt die Mailserver einer Domain?"), same("MX"), [same("A"), same("CNAME"), same("PTR")], l("MX = mail exchanger.", "MX = Mail Exchanger.")),
        q("e-dns-port", l("Which port do DNS queries normally use?", "Welchen Port nutzen DNS-Anfragen normalerweise?"), same("UDP 53"), [same("TCP 80"), same("UDP 67"), same("TCP 22")], l("UDP 53, with TCP 53 for large answers and zone transfers.", "UDP 53, mit TCP 53 für große Antworten und Zonentransfers.")),
        q("e-24ghz", l("Which 2.4 GHz channels do not overlap?", "Welche 2,4-GHz-Kanäle überlappen nicht?"), same("1, 6, 11"), [same("1, 2, 3"), same("1, 4, 8"), same("36, 40, 44")], l("Channels are 5 MHz apart but 20 MHz wide; 36+ are 5 GHz.", "Kanäle liegen 5 MHz auseinander, sind aber 20 MHz breit; 36+ sind 5 GHz.")),
        q("e-wpa", l("Which Wi-Fi security should a new network use?", "Welche WLAN-Sicherheit sollte ein neues Netz nutzen?"), same("WPA3"), [same("WEP"), l("WPA with TKIP", "WPA mit TKIP"), l("Open with a hidden SSID", "Offen mit versteckter SSID")], l("WEP and TKIP are broken; a hidden SSID is no protection.", "WEP und TKIP sind gebrochen; eine versteckte SSID ist kein Schutz.")),
        q("e-rest", l("Which HTTP method reads data from a REST API?", "Welche HTTP-Methode liest Daten aus einer REST-API?"), same("GET"), [same("POST"), same("PUT"), same("DELETE")], l("GET reads; POST creates; PUT replaces; DELETE removes.", "GET liest; POST legt an; PUT ersetzt; DELETE löscht.")),
        q("e-yang", l("What does a YANG model describe?", "Was beschreibt ein YANG-Modell?"), l("The structure of a device's configuration and state data", "Die Struktur der Konfigurations- und Zustandsdaten eines Geräts"), [l("A wireless channel plan", "Einen WLAN-Kanalplan"), l("The spanning tree topology", "Die Spanning-Tree-Topologie"), l("A DHCP lease", "Eine DHCP-Leihe")], l("NETCONF and RESTCONF read and write data shaped by YANG models.", "NETCONF und RESTCONF lesen und schreiben Daten in der Form von YANG-Modellen.")),
        q("e-snooping", l("On which ports does DHCP snooping accept server messages?", "Auf welchen Ports nimmt DHCP Snooping Servernachrichten an?"), l("Only on trusted ports", "Nur auf trusted Ports"), [l("On every access port", "Auf jedem Access-Port"), l("Only on ports with port security", "Nur auf Ports mit Port Security"), l("Only on shut down ports", "Nur auf abgeschalteten Ports")], l("Trust the ports towards the real DHCP server, nothing else.", "Vertraue den Ports zum echten DHCP-Server, sonst nichts.")),
        q("e-dai", l("What does ARP inspection compare an ARP message with?", "Womit vergleicht ARP Inspection eine ARP-Nachricht?"), l("The DHCP snooping binding table", "Mit der Binding-Tabelle des DHCP Snoopings"), [l("The routing table", "Mit der Routing-Tabelle"), l("The DNS records", "Mit den DNS-Einträgen"), l("The spanning tree", "Mit dem Spanning Tree")], l("The table says which MAC got which address on which port.", "Die Tabelle sagt, welche MAC welche Adresse an welchem Port bekam.")),
        q("e-aaa-fallback", l("The method list is `group tacacs+ local` and the server rejects the password. What happens?", "Die Methodenliste ist `group tacacs+ local`, und der Server lehnt das Passwort ab. Was passiert?"), l("The login fails", "Die Anmeldung schlägt fehl"), [l("The local account is tried next", "Als Nächstes wird das lokale Konto probiert"), l("The user gets in with fewer rights", "Der Benutzer kommt mit weniger Rechten rein"), l("The router asks RADIUS", "Der Router fragt RADIUS")], l("Only silence leads to the next method, not a rejection.", "Nur Schweigen führt zur nächsten Methode, keine Ablehnung.")),
        q("e-severity", l("`logging trap warnings` is set. Which message is sent to the server?", "`logging trap warnings` ist gesetzt. Welche Meldung geht an den Server?"), l("Severity 3 (errors)", "Schweregrad 3 (errors)"), [l("Severity 5 (notifications)", "Schweregrad 5 (notifications)"), l("Severity 6 (informational)", "Schweregrad 6 (informational)"), l("Severity 7 (debugging)", "Schweregrad 7 (debugging)")], l("Warnings is 4: the server gets 0 to 4.", "Warnings ist 4: Der Server bekommt 0 bis 4.")),
        q("e-snmpv3", l("What does SNMPv3 add over SNMPv2c?", "Was bringt SNMPv3 gegenüber SNMPv2c?"), l("Authentication and encryption", "Authentifizierung und Verschlüsselung"), [l("A faster transport", "Einen schnelleren Transport"), l("Write access", "Schreibzugriff"), l("Time synchronisation", "Zeitsynchronisation")], l("A v2c community is a password in clear text.", "Eine v2c-Community ist ein Passwort im Klartext.")),
        q("e-zone", l("Two interfaces are in different zones and no zone pair exists. What passes?", "Zwei Interfaces liegen in verschiedenen Zonen, und es gibt kein Zonenpaar. Was kommt durch?"), l("Nothing", "Nichts"), [l("Everything", "Alles"), l("Only ping", "Nur Ping"), l("Only replies", "Nur Antworten")], l("Between zones everything is denied until a policy allows it.", "Zwischen Zonen ist alles verboten, bis eine Regel es erlaubt.")),
        q("e-gre", l("Which statement about a plain GRE tunnel is true?", "Welche Aussage über einen reinen GRE-Tunnel stimmt?"), l("Its content is not encrypted", "Sein Inhalt ist nicht verschlüsselt"), [l("It encrypts with IKEv2", "Er verschlüsselt mit IKEv2"), l("It cannot carry private addresses", "Er kann keine privaten Adressen tragen"), l("It needs no route to the other end", "Er braucht keine Route zum anderen Ende")], l("Add IPsec when the data must stay secret.", "Nimm IPsec dazu, wenn die Daten geheim bleiben müssen.")),
        q("e-shaping", l("Which QoS tool delays excess traffic instead of dropping it?", "Welches QoS-Werkzeug verzögert überschüssigen Verkehr, statt ihn zu verwerfen?"), same("Shaping"), [same("Policing"), l("Marking", "Markieren"), l("Classification", "Klassifizieren")], l("Shaping buffers and sends later.", "Shaping puffert und sendet später.")),
    ],
};
