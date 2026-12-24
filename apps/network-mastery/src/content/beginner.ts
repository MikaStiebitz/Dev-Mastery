import { addressed, hostSettings, hostnameIs, pings, portUp, ran, reachesGateway, saved, secured } from "./goals";
import { l, q, same } from "./l";
import { ROLE } from "./roles";
import type { CourseContent } from "./types";
import { link, pc, router, server, switch2 } from "~/lib/net/scenario";

/**
 * Beginner: what a network is made of. Layers, bits and addresses, Ethernet and ARP, ports, and the
 * first steps on a router's console: modes, interfaces, a PC's settings, passwords, saving, and
 * testing with ping and tracert.
 */

const OFFICE = {
    topology: {
        devices: [router("R1", 50, 6, { label: ROLE.gateway }), switch2("SW1", 50, 26), pc("PC1", 25, 46), pc("PC2", 75, 46)],
        links: [link("R1", "g0/0", "SW1", "g0/1"), link("SW1", "fa0/1", "PC1", "eth0"), link("SW1", "fa0/2", "PC2", "eth0")],
    },
    config: { R1: ["interface g0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown"] },
    hosts: { PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" }, PC2: { ip: "192.168.1.11/24", gateway: "192.168.1.1" } },
};

const TWO_LANS = {
    topology: {
        devices: [pc("PC1", 10, 30), switch2("SW1", 32, 30), router("R1", 56, 30), server("SRV1", 86, 30, ROLE.web)],
        links: [link("PC1", "eth0", "SW1", "fa0/1"), link("SW1", "g0/1", "R1", "g0/0"), link("R1", "g0/1", "SRV1", "eth0")],
    },
    config: {
        R1: ["interface g0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown", "interface g0/1", "ip address 10.0.0.1 255.255.255.0", "no shutdown"],
    },
    hosts: {
        PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" },
        SRV1: { ip: "10.0.0.80/24", gateway: "10.0.0.1" },
    },
};

export const BEGINNER: CourseContent = {
    id: "beginner",
    tier: "beginner",
    title: l("Network basics", "Netzwerk-Grundlagen"),
    description: l(
        "Layers, bits and IPv4 addresses, Ethernet and ARP, ports, and your first steps on a router's console: interfaces, PC settings, passwords, saving, ping and tracert.",
        "Schichten, Bits und IPv4-Adressen, Ethernet und ARP, Ports und deine ersten Schritte auf der Router-Konsole: Interfaces, PC-Einstellungen, Passwörter, Speichern, ping und tracert.",
    ),
    levels: [
        {
            kind: "lesson",
            id: "how-networks-work",
            title: l("What a network is", "Was ein Netzwerk ist"),
            summary: l("Hosts, switches, routers and the packets between them.", "Hosts, Switches, Router und die Pakete dazwischen."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A network is devices that can send data to each other. The ones at the edges, where people and programs sit, are **hosts**: PCs, phones, servers, printers. Everything in between exists to get their data from one to the other.",
                        "Ein Netzwerk sind Geräte, die einander Daten schicken können. Die am Rand, wo Menschen und Programme sitzen, heißen **Hosts**: PCs, Handys, Server, Drucker. Alles dazwischen ist nur dafür da, ihre Daten von einem zum anderen zu bringen.",
                    ),
                },
                {
                    type: "topology",
                    network: OFFICE,
                    caption: l(
                        "A typical small office: two PCs on a switch, the switch on a router, the router leads out to other networks.",
                        "Ein typisches kleines Büro: zwei PCs am Switch, der Switch am Router, der Router führt in andere Netze.",
                    ),
                },
                {
                    type: "list",
                    items: [
                        l(
                            "A **switch** connects hosts in the same local network (LAN). It learns which device sits behind which port and forwards each frame only there.",
                            "Ein **Switch** verbindet Hosts im selben lokalen Netz (LAN). Er lernt, welches Gerät hinter welchem Port steckt, und leitet jeden Frame nur dorthin.",
                        ),
                        l(
                            "A **router** connects different networks. It reads the destination address of a packet and decides where it goes next.",
                            "Ein **Router** verbindet verschiedene Netze. Er liest die Zieladresse eines Pakets und entscheidet, wohin es als Nächstes geht.",
                        ),
                        l(
                            "Data travels in small pieces called **packets**. A big download is thousands of them, each finding its own way.",
                            "Daten reisen in kleinen Stücken, den **Paketen**. Ein großer Download sind Tausende davon, jedes findet seinen eigenen Weg.",
                        ),
                    ],
                },
                {
                    type: "p",
                    text: l(
                        "A **LAN** covers a home, an office or a building. A **WAN** connects LANs over distance, for example two offices through a provider. The internet is the biggest WAN there is: a network of networks, joined by routers.",
                        "Ein **LAN** umfasst eine Wohnung, ein Büro oder ein Gebäude. Ein **WAN** verbindet LANs über Entfernung, etwa zwei Standorte über einen Provider. Das Internet ist das größte WAN überhaupt: ein Netz aus Netzen, verbunden durch Router.",
                    ),
                },
                {
                    type: "callout",
                    tone: "tip",
                    text: l(
                        "In this course every network is simulated in your browser. You will type commands into routers, switches and PCs just like on real hardware, and the simulator checks what you built.",
                        "In diesem Kurs ist jedes Netz in deinem Browser simuliert. Du tippst Befehle in Router, Switches und PCs wie auf echter Hardware, und der Simulator prüft, was du gebaut hast.",
                    ),
                },
            ],
            takeaways: [
                l("Hosts send and receive; switches and routers carry.", "Hosts senden und empfangen; Switches und Router transportieren."),
                l("Switches work inside one network, routers between networks.", "Switches arbeiten innerhalb eines Netzes, Router zwischen Netzen."),
                l("Data travels in packets.", "Daten reisen in Paketen."),
            ],
        },
        {
            kind: "lesson",
            id: "layers",
            title: l("Layers: OSI and TCP/IP", "Schichten: OSI und TCP/IP"),
            summary: l("Why networking is split into layers, and what each one does.", "Warum Netzwerktechnik in Schichten aufgeteilt ist und was jede macht."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Sending a web page over a cable involves many jobs: the browser's request, splitting it into pieces, addressing them across networks, putting bits on the wire. Each job is a **layer**, and each layer only talks to the one above and below. That way Wi-Fi can replace copper without the browser noticing.",
                        "Eine Webseite über ein Kabel zu schicken umfasst viele Aufgaben: die Anfrage des Browsers, das Zerlegen in Stücke, die Adressierung über Netze hinweg, Bits auf die Leitung bringen. Jede Aufgabe ist eine **Schicht**, und jede Schicht redet nur mit der darüber und darunter. So kann WLAN Kupfer ersetzen, ohne dass der Browser es merkt.",
                    ),
                },
                { type: "demo", demo: "osi", caption: l("Click a layer to see what it does.", "Klick auf eine Schicht, um zu sehen, was sie macht.") },
                {
                    type: "p",
                    text: l(
                        "The **OSI model** has seven layers and is the vocabulary everyone uses (\"a layer-2 problem\", \"a layer-3 switch\"). The **TCP/IP model** is what the internet actually runs: four layers, where OSI 5 to 7 are just \"application\".",
                        "Das **OSI-Modell** hat sieben Schichten und ist das Vokabular, das alle benutzen (\"ein Layer-2-Problem\", \"ein Layer-3-Switch\"). Das **TCP/IP-Modell** ist das, was das Internet tatsächlich fährt: vier Schichten, wobei OSI 5 bis 7 einfach \"Anwendung\" sind.",
                    ),
                },
                {
                    type: "table",
                    head: [l("OSI layer", "OSI-Schicht"), l("Data unit", "Dateneinheit"), l("Address", "Adresse"), l("Device", "Gerät")],
                    rows: [
                        [l("4 Transport", "4 Transport", "layer of the OSI model"), l("Segment", "Segment", "data unit of layer 4"), l("Port (80, 443)", "Port (80, 443)", "number of a TCP or UDP port"), l("Firewall", "Firewall")],
                        [l("3 Network", "3 Vermittlung", "layer of the OSI model"), l("Packet", "Paket", "data unit of layer 3"), l("IP address", "IP-Adresse"), l("Router", "Router")],
                        [l("2 Data link", "2 Sicherung", "layer of the OSI model"), l("Frame", "Frame", "data unit of layer 2"), l("MAC address", "MAC-Adresse"), l("Switch", "Switch")],
                        [l("1 Physical", "1 Bitübertragung", "layer of the OSI model"), l("Bits", "Bits"), l("none", "keine", "this layer has no address"), l("Cable, hub", "Kabel, Hub")],
                    ],
                },
                {
                    type: "p",
                    text: l(
                        "On the way down, every layer wraps the data from above with its own header: this is **encapsulation**. The receiver unwraps layer by layer on the way up.",
                        "Auf dem Weg nach unten packt jede Schicht die Daten von oben in ihren eigenen Header: das ist **Kapselung** (Encapsulation). Der Empfänger packt auf dem Weg nach oben Schicht für Schicht wieder aus.",
                    ),
                },
                {
                    type: "callout",
                    tone: "tip",
                    title: l("Troubleshoot bottom-up", "Von unten nach oben prüfen"),
                    text: l(
                        "When something does not work, start at layer 1: is the cable in, is the port up? Then layer 2 (right VLAN?), then layer 3 (right address, gateway, route?). Most problems are low.",
                        "Wenn etwas nicht geht, fang bei Schicht 1 an: Steckt das Kabel, ist der Port up? Dann Schicht 2 (richtiges VLAN?), dann Schicht 3 (richtige Adresse, Gateway, Route?). Die meisten Probleme liegen weit unten.",
                    ),
                },
            ],
            takeaways: [
                l("OSI has 7 layers, TCP/IP has 4; people talk in OSI numbers.", "OSI hat 7 Schichten, TCP/IP 4; geredet wird in OSI-Nummern."),
                l("Layer 2 = frames and MAC addresses, layer 3 = packets and IP addresses.", "Schicht 2 = Frames und MAC-Adressen, Schicht 3 = Pakete und IP-Adressen."),
                l("Each layer adds its header on the way down (encapsulation).", "Jede Schicht fügt auf dem Weg nach unten ihren Header hinzu (Kapselung)."),
            ],
        },
        {
            kind: "exercise",
            id: "layer-match",
            title: l("Which layer?", "Welche Schicht?"),
            summary: l("Match protocols and devices to their layer.", "Ordne Protokolle und Geräte ihrer Schicht zu."),
            exercise: {
                kind: "match",
                prompt: l("Match each item with the OSI layer it works on.", "Ordne jedes Element der OSI-Schicht zu, auf der es arbeitet."),
                pairs: [
                    { id: "http", left: same("HTTP"), right: l("7 Application", "7 Anwendung", "layer of the OSI model") },
                    { id: "tcp", left: l("TCP and UDP ports", "TCP- und UDP-Ports"), right: l("4 Transport", "4 Transport", "layer of the OSI model") },
                    { id: "router", left: l("Router, IP address", "Router, IP-Adresse"), right: l("3 Network", "3 Vermittlung", "layer of the OSI model") },
                    { id: "switch", left: l("Switch, MAC address", "Switch, MAC-Adresse"), right: l("2 Data link", "2 Sicherung", "layer of the OSI model") },
                    { id: "cable", left: l("Cable, light in a fibre", "Kabel, Licht in der Faser"), right: l("1 Physical", "1 Bitübertragung", "layer of the OSI model") },
                ],
                explain: l(
                    "Each layer has its own address type: ports on layer 4, IP addresses on layer 3, MAC addresses on layer 2. That is why switches are \"layer-2 devices\" and routers \"layer-3 devices\".",
                    "Jede Schicht hat ihre eigene Adressart: Ports auf Schicht 4, IP-Adressen auf Schicht 3, MAC-Adressen auf Schicht 2. Deshalb heißen Switches \"Layer-2-Geräte\" und Router \"Layer-3-Geräte\".",
                ),
            },
        },
        {
            kind: "exercise",
            id: "encapsulation",
            title: l("Wrap it up", "Einpacken", "title: data is packed layer by layer (encapsulation)"),
            summary: l("Put the steps of encapsulation in order.", "Bring die Schritte der Kapselung in die richtige Reihenfolge."),
            exercise: {
                kind: "order",
                prompt: l(
                    "A browser sends a request. Put what happens on the sending PC in order, from the application down to the cable.",
                    "Ein Browser schickt eine Anfrage. Bring in Reihenfolge, was auf dem sendenden PC passiert, von der Anwendung bis zum Kabel.",
                ),
                items: [
                    { id: "data", text: l("The browser writes the HTTP request (data).", "Der Browser schreibt die HTTP-Anfrage (Daten).") },
                    { id: "segment", text: l("TCP adds ports and sequence numbers: a segment.", "TCP fügt Ports und Sequenznummern hinzu: ein Segment.") },
                    { id: "packet", text: l("IP adds source and destination IP: a packet.", "IP fügt Quell- und Ziel-IP hinzu: ein Paket.") },
                    { id: "frame", text: l("Ethernet adds MAC addresses and a checksum: a frame.", "Ethernet fügt MAC-Adressen und eine Prüfsumme hinzu: ein Frame.") },
                    { id: "bits", text: l("The network card sends the frame as bits on the cable.", "Die Netzwerkkarte schickt den Frame als Bits aufs Kabel.") },
                ],
                explain: l(
                    "Data, segment, packet, frame, bits: layer 7 down to layer 1. The receiver does the same in reverse, removing one header per layer.",
                    "Daten, Segment, Paket, Frame, Bits: von Schicht 7 bis Schicht 1. Der Empfänger macht dasselbe rückwärts und entfernt pro Schicht einen Header.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "binary",
            title: l("Counting in binary", "Binär zählen"),
            summary: l("Bits, octets and the eight place values you need for every address.", "Bits, Oktette und die acht Stellenwerte, die du für jede Adresse brauchst."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Computers store everything as bits: 0 or 1. An IPv4 address is 32 bits, written as four groups of eight called **octets**. Each octet is a number from 0 to 255, because eight bits have 256 combinations.",
                        "Computer speichern alles als Bits: 0 oder 1. Eine IPv4-Adresse besteht aus 32 Bits, geschrieben als vier Achtergruppen, den **Oktetten**. Jedes Oktett ist eine Zahl von 0 bis 255, weil acht Bits 256 Kombinationen haben.",
                    ),
                },
                {
                    type: "p",
                    text: l(
                        "In binary each position is worth double the one to its right: 128, 64, 32, 16, 8, 4, 2, 1. A 1 means \"count this value\". Add up the values with a 1 and you have the decimal number.",
                        "Binär ist jede Stelle doppelt so viel wert wie die rechts daneben: 128, 64, 32, 16, 8, 4, 2, 1. Eine 1 heißt \"diesen Wert mitzählen\". Addiere die Werte mit einer 1, und du hast die Dezimalzahl.",
                    ),
                },
                { type: "demo", demo: "binary", caption: l("Flip the bits and watch the sum. Try 255, 192 and 10.", "Schalte die Bits und sieh die Summe. Probier 255, 192 und 10.") },
                {
                    type: "formula",
                    tex: "11000000 = 128 + 64 = 192\n10101000 = 128 + 32 + 8 = 168",
                    note: l("The first two octets of 192.168.x.x, the home network everyone knows.", "Die ersten zwei Oktette von 192.168.x.x, dem Heimnetz, das jeder kennt."),
                },
                {
                    type: "p",
                    text: l(
                        "Decimal to binary works the other way: go through 128, 64, 32 … and write a 1 whenever the value still fits into what is left. 200: 128 fits (72 left), 64 fits (8 left), 32 no, 16 no, 8 fits (0 left), the rest 0: `11001000`.",
                        "Von dezimal nach binär geht es andersherum: Geh 128, 64, 32 … durch und schreib eine 1, wenn der Wert noch in den Rest passt. 200: 128 passt (72 übrig), 64 passt (8 übrig), 32 nein, 16 nein, 8 passt (0 übrig), der Rest 0: `11001000`.",
                    ),
                },
                {
                    type: "callout",
                    tone: "tip",
                    title: l("Learn the mask values", "Lern die Maskenwerte"),
                    text: l(
                        "Subnet masks only use ones from the left: 128, 192, 224, 240, 248, 252, 254, 255. Knowing these eight by heart makes subnetting fast.",
                        "Subnetzmasken haben nur Einsen von links: 128, 192, 224, 240, 248, 252, 254, 255. Wer diese acht auswendig kann, subnettet schnell.",
                    ),
                },
            ],
            takeaways: [
                l("An octet has 8 bits worth 128, 64, 32, 16, 8, 4, 2, 1.", "Ein Oktett hat 8 Bits mit den Werten 128, 64, 32, 16, 8, 4, 2, 1."),
                l("An IPv4 address is 4 octets = 32 bits.", "Eine IPv4-Adresse sind 4 Oktette = 32 Bits."),
                l("Mask octets: 128, 192, 224, 240, 248, 252, 254, 255.", "Masken-Oktette: 128, 192, 224, 240, 248, 252, 254, 255."),
            ],
        },
        {
            kind: "exercise",
            id: "binary-drill",
            title: l("Binary drill", "Binär-Training"),
            summary: l("Convert octets both ways until it feels easy.", "Rechne Oktette in beide Richtungen um, bis es leicht fällt."),
            exercise: {
                kind: "binary",
                scenario: l(
                    "Six octets, half of them decimal to binary (flip the bits), half binary to decimal (type the number).",
                    "Sechs Oktette, die Hälfte dezimal nach binär (Bits schalten), die Hälfte binär nach dezimal (Zahl eintippen).",
                ),
                direction: "mixed",
                rounds: 6,
                explain: l(
                    "Every time it is the same eight place values. With practice you see 240 as \"four ones\" and 11111100 as 252 without adding.",
                    "Es sind jedes Mal dieselben acht Stellenwerte. Mit Übung siehst du 240 als \"vier Einsen\" und 11111100 als 252, ohne zu rechnen.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "ipv4-addresses",
            title: l("IPv4 addresses and masks", "IPv4-Adressen und Masken"),
            summary: l("Network part, host part, prefix, gateway, and the private ranges.", "Netzanteil, Hostanteil, Präfix, Gateway und die privaten Bereiche."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "An IPv4 address has two parts: the **network part** says which network, the **host part** which device in it. The **subnet mask** draws the line: where the mask has ones, the address is network.",
                        "Eine IPv4-Adresse hat zwei Teile: Der **Netzanteil** sagt, welches Netz, der **Hostanteil**, welches Gerät darin. Die **Subnetzmaske** zieht die Grenze: Wo die Maske Einsen hat, ist die Adresse Netz.",
                    ),
                },
                {
                    type: "table",
                    head: [
                        same("`192.168.1.10/24`"),
                        l("Network part (24 bits)", "Netzanteil (24 Bits)"),
                        l("Host part (8 bits)", "Hostanteil (8 Bits)"),
                        l("Decimal", "Dezimal"),
                    ],
                    rows: [
                        [l("Address", "Adresse"), same("`11000000.10101000.00000001`"), same("`00001010`"), same("`192.168.1.10`")],
                        [l("Mask", "Maske"), same("`11111111.11111111.11111111`"), same("`00000000`"), same("`255.255.255.0`")],
                    ],
                },
                {
                    type: "p",
                    text: l(
                        "The **prefix** `/24` is the short form: 24 ones in the mask. In every network two addresses are taken: the **network address** (all host bits 0) and the **broadcast address** (all host bits 1). The rest are usable for hosts: with 8 host bits that is 2⁸ − 2 = 254.",
                        "Das **Präfix** `/24` ist die Kurzform: 24 Einsen in der Maske. In jedem Netz sind zwei Adressen vergeben: die **Netzadresse** (alle Host-Bits 0) und die **Broadcast-Adresse** (alle Host-Bits 1). Der Rest ist für Hosts nutzbar: bei 8 Host-Bits sind das 2⁸ − 2 = 254.",
                    ),
                },
                {
                    type: "p",
                    text: l(
                        "A longer prefix moves the line into the last octet and cuts the network into smaller ones. `/25` leaves 7 host bits, so the networks start at .0 and .128. `/26` leaves 6, so they start every 64 addresses: .0, .64, .128, .192.",
                        "Ein längeres Präfix schiebt die Grenze ins letzte Oktett und schneidet das Netz in kleinere. `/25` lässt 7 Host-Bits, die Netze beginnen also bei .0 und .128. `/26` lässt 6, sie beginnen alle 64 Adressen: .0, .64, .128, .192.",
                    ),
                },
                { type: "demo", demo: "subnet-calc", caption: l("Type any address with a prefix. Try 10.20.30.40/16 and 192.168.1.77/26.", "Tippe eine beliebige Adresse mit Präfix. Probier 10.20.30.40/16 und 192.168.1.77/26.") },
                {
                    type: "p",
                    text: l(
                        "A host can talk directly to every address in its own network. For anything else it sends the packet to its **default gateway**: the router's address in the same network. No gateway, no internet.",
                        "Ein Host kann jede Adresse im eigenen Netz direkt erreichen. Für alles andere schickt er das Paket an sein **Standardgateway**: die Adresse des Routers im selben Netz. Kein Gateway, kein Internet.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Private range", "Privater Bereich"), l("Prefix", "Präfix"), l("Typical use", "Typischer Einsatz")],
                    rows: [
                        [same("10.0.0.0 – 10.255.255.255"), same("10.0.0.0/8"), l("Companies, data centres", "Firmen, Rechenzentren")],
                        [same("172.16.0.0 – 172.31.255.255"), same("172.16.0.0/12"), l("Companies, cloud networks", "Firmen, Cloud-Netze")],
                        [same("192.168.0.0 – 192.168.255.255"), same("192.168.0.0/16"), l("Homes, small offices", "Zuhause, kleine Büros")],
                    ],
                },
                {
                    type: "callout",
                    tone: "note",
                    text: l(
                        "Private addresses are not routed on the internet. Your router translates them to its public address (NAT, in the Pro course). `127.0.0.1` is always the device itself, and `169.254.x.x` means a PC gave itself an address because no DHCP server answered.",
                        "Private Adressen werden im Internet nicht geroutet. Dein Router übersetzt sie auf seine öffentliche Adresse (NAT, im Profi-Kurs). `127.0.0.1` ist immer das Gerät selbst, und `169.254.x.x` heißt, ein PC hat sich selbst eine Adresse gegeben, weil kein DHCP-Server geantwortet hat.",
                    ),
                },
            ],
            takeaways: [
                l("The mask splits the address into network and host part; /24 = 255.255.255.0.", "Die Maske teilt die Adresse in Netz- und Hostanteil; /24 = 255.255.255.0."),
                l("Network address: host bits 0. Broadcast: host bits 1. Usable: 2ⁿ − 2.", "Netzadresse: Host-Bits 0. Broadcast: Host-Bits 1. Nutzbar: 2ⁿ − 2."),
                l("Other networks are reached through the default gateway.", "Andere Netze erreicht man über das Standardgateway."),
                l("10/8, 172.16/12 and 192.168/16 are private.", "10/8, 172.16/12 und 192.168/16 sind privat."),
            ],
        },
        {
            kind: "exercise",
            id: "subnet-basics",
            title: l("Find the network", "Finde das Netz"),
            summary: l("Network, broadcast and the host range of real addresses.", "Netz, Broadcast und Hostbereich echter Adressen."),
            exercise: {
                kind: "subnet",
                scenario: l(
                    "For each address, work out its network, its broadcast and the first and last usable host. The prefixes stay between /24 and /26 here.",
                    "Bestimme zu jeder Adresse ihr Netz, ihren Broadcast sowie den ersten und letzten nutzbaren Host. Die Präfixe bleiben hier zwischen /24 und /26.",
                ),
                fields: ["network", "broadcast", "first", "last"],
                prefixes: [24, 26],
                rounds: 3,
                explain: l(
                    "Only the last octet changes. With /25 the networks start at 0 and 128, with /26 at 0, 64, 128 and 192. The broadcast is one below the next network; the hosts lie in between.",
                    "Nur das letzte Oktett ändert sich. Bei /25 beginnen die Netze bei 0 und 128, bei /26 bei 0, 64, 128 und 192. Der Broadcast liegt eins unter dem nächsten Netz; dazwischen liegen die Hosts.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "ethernet-arp",
            title: l("Ethernet, MAC and ARP", "Ethernet, MAC und ARP"),
            summary: l("How a switch learns, and how a PC finds the MAC behind an IP.", "Wie ein Switch lernt und wie ein PC die MAC zu einer IP findet."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Inside a LAN, data travels in Ethernet **frames**. Every network card has a **MAC address** burned in, 48 bits written in hex like `0050.7966.6800`. A frame carries a source MAC and a destination MAC.",
                        "Innerhalb eines LANs reisen Daten in Ethernet-**Frames**. Jede Netzwerkkarte hat eine fest eingebrannte **MAC-Adresse**, 48 Bits in Hex wie `0050.7966.6800`. Ein Frame trägt eine Quell- und eine Ziel-MAC.",
                    ),
                },
                {
                    type: "list",
                    ordered: true,
                    items: [
                        l("A frame arrives on a port. The switch writes down: this source MAC lives behind this port (its **MAC address table**).", "Ein Frame kommt an einem Port an. Der Switch notiert: Diese Quell-MAC wohnt hinter diesem Port (seine **MAC-Adresstabelle**)."),
                        l("It looks up the destination MAC. Known: forward out of that one port.", "Er schaut die Ziel-MAC nach. Bekannt: nur über diesen einen Port weiterleiten."),
                        l("Unknown, or the broadcast `ffff.ffff.ffff`: send it out of every other port (**flooding**).", "Unbekannt oder der Broadcast `ffff.ffff.ffff`: über alle anderen Ports schicken (**Flooding**)."),
                    ],
                },
                {
                    type: "p",
                    text: l(
                        "A PC knows the IP it wants to reach, but the frame needs a MAC. **ARP** asks the whole LAN: \"Who has 192.168.1.1? Tell 192.168.1.10.\" The owner answers with its MAC, and the PC keeps it in its **ARP cache**. For addresses outside the LAN the PC asks for the gateway's MAC instead.",
                        "Ein PC kennt die IP, die er erreichen will, aber der Frame braucht eine MAC. **ARP** fragt das ganze LAN: \"Wer hat 192.168.1.1? Sag es 192.168.1.10.\" Der Besitzer antwortet mit seiner MAC, und der PC merkt sie sich im **ARP-Cache**. Für Adressen außerhalb des LANs fragt der PC stattdessen nach der MAC des Gateways.",
                    ),
                },
                {
                    type: "code",
                    label: "PC1",
                    code: "C:\\> arp -a\n\nInterface: 192.168.1.10 --- 0x4\n  Internet Address      Physical Address      Type\n  192.168.1.1           00-1a-2b-3c-4d-01     dynamic",
                },
                {
                    type: "callout",
                    tone: "note",
                    text: l(
                        "That is why the first ping often loses its first reply on real gear: the ARP request runs first. Later pings use the cache.",
                        "Deshalb geht beim ersten Ping auf echter Hardware oft die erste Antwort verloren: Zuerst läuft die ARP-Anfrage. Spätere Pings nutzen den Cache.",
                    ),
                },
            ],
            takeaways: [
                l("Switches learn source MACs per port and forward by destination MAC.", "Switches lernen Quell-MACs pro Port und leiten nach Ziel-MAC weiter."),
                l("Unknown destinations and broadcasts are flooded.", "Unbekannte Ziele und Broadcasts werden geflutet."),
                l("ARP finds the MAC for an IP in the same LAN; for other networks, the gateway's.", "ARP findet die MAC zu einer IP im selben LAN; für andere Netze die des Gateways."),
            ],
        },
        {
            kind: "lesson",
            id: "ports-protocols",
            title: l("TCP, UDP and ports", "TCP, UDP und Ports"),
            summary: l("Which program gets the data, and how reliable the delivery is.", "Welches Programm die Daten bekommt und wie zuverlässig die Zustellung ist."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "The IP address finds the host. The **port** finds the program on it: a web server listens on 80 and 443, an SSH server on 22. The client picks a random high port for its side, so one PC can have many connections at once.",
                        "Die IP-Adresse findet den Host. Der **Port** findet das Programm darauf: Ein Webserver lauscht auf 80 und 443, ein SSH-Server auf 22. Der Client wählt für seine Seite einen zufälligen hohen Port, damit ein PC viele Verbindungen gleichzeitig haben kann.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Feature", "Merkmal", "table heading: what TCP and UDP are compared by"), same("TCP"), same("UDP")],
                    rows: [
                        [l("Connection", "Verbindung"), l("Three-way handshake first (SYN, SYN-ACK, ACK)", "Erst Drei-Wege-Handshake (SYN, SYN-ACK, ACK)"), l("None, just send", "Keine, einfach senden")],
                        [l("Reliability", "Zuverlässigkeit"), l("Acknowledges data, resends what is lost, keeps order", "Bestätigt Daten, wiederholt Verlorenes, hält die Reihenfolge"), l("Lost is lost", "Verloren ist verloren")],
                        [l("Used for", "Genutzt für"), l("Web, SSH, mail, file transfer", "Web, SSH, Mail, Dateiübertragung"), l("DNS, DHCP, voice, video, games", "DNS, DHCP, Sprache, Video, Spiele")],
                    ],
                },
                {
                    type: "table",
                    head: [l("Port", "Port", "number of a TCP or UDP port"), l("Protocol", "Protokoll"), l("What for", "Wofür", "table heading: what a port is used for")],
                    rows: [
                        [same("20/21"), same("FTP (TCP)"), l("File transfer", "Dateiübertragung")],
                        [same("22"), same("SSH (TCP)"), l("Encrypted remote login", "Verschlüsselter Fernzugriff")],
                        [same("23"), same("Telnet (TCP)"), l("Remote login in plain text: avoid", "Fernzugriff im Klartext: vermeiden")],
                        [same("53"), same("DNS (UDP/TCP)"), l("Names to addresses", "Namen zu Adressen")],
                        [same("67/68"), same("DHCP (UDP)"), l("Automatic addresses", "Automatische Adressen")],
                        [same("80 / 443"), same("HTTP / HTTPS (TCP)"), l("Web, without and with TLS", "Web, ohne und mit TLS")],
                    ],
                },
                {
                    type: "callout",
                    tone: "tip",
                    text: l(
                        "`ping` is not TCP or UDP: it uses **ICMP**, a helper protocol of layer 3. So a server can answer pings while its web service is down, or the other way round when a firewall drops ICMP.",
                        "`ping` ist weder TCP noch UDP: Es nutzt **ICMP**, ein Hilfsprotokoll von Schicht 3. Ein Server kann also auf Pings antworten, während sein Webdienst down ist, oder umgekehrt, wenn eine Firewall ICMP verwirft.",
                    ),
                },
            ],
            takeaways: [
                l("IP finds the host, the port finds the program.", "IP findet den Host, der Port das Programm."),
                l("TCP: handshake, acknowledgements, order. UDP: fast, no guarantees.", "TCP: Handshake, Bestätigungen, Reihenfolge. UDP: schnell, ohne Garantien."),
                l("Know 22, 23, 53, 67/68, 80 and 443 by heart.", "22, 23, 53, 67/68, 80 und 443 sollte man auswendig kennen."),
            ],
        },
        {
            kind: "exercise",
            id: "well-known-ports",
            title: l("Well-known ports", "Bekannte Ports"),
            summary: l("Match services and their ports.", "Ordne Dienste ihren Ports zu."),
            exercise: {
                kind: "match",
                prompt: l("Match each service with the port its server listens on.", "Ordne jeden Dienst dem Port zu, auf dem sein Server lauscht."),
                pairs: [
                    { id: "ssh", left: same("SSH"), right: same("22") },
                    { id: "dns", left: same("DNS"), right: same("53") },
                    { id: "http", left: same("HTTP"), right: same("80") },
                    { id: "https", left: same("HTTPS"), right: same("443") },
                    { id: "dhcp", left: l("DHCP server", "DHCP-Server"), right: same("67") },
                    { id: "telnet", left: same("Telnet"), right: same("23") },
                ],
                explain: l(
                    "These numbers show up in every firewall rule and ACL you will write. The DHCP client side uses 68.",
                    "Diese Nummern tauchen in jeder Firewall-Regel und ACL auf, die du schreiben wirst. Die DHCP-Client-Seite nutzt 68.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "cli-basics",
            title: l("The device console", "Die Gerätekonsole"),
            summary: l("Modes, abbreviations, ? for help, and the show commands.", "Modi, Abkürzungen, ? als Hilfe und die show-Befehle."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Most routers and switches are configured on a command line. The syntax here is the one most of the industry uses (and copies), so what you learn transfers to real equipment from many vendors.",
                        "Die meisten Router und Switches werden über eine Kommandozeile konfiguriert. Die Syntax hier ist die, die der Großteil der Branche nutzt (und nachahmt), also lässt sich das Gelernte auf echte Geräte vieler Hersteller übertragen.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Prompt", "Prompt", "what a console shows before the input"), l("Mode", "Modus"), l("Get there with", "Dorthin mit", "table heading: the command that opens a console mode"), l("For", "Wofür", "table heading: what a console mode is for")],
                    rows: [
                        [same("R1>"), l("User EXEC", "User EXEC"), l("logging in", "Anmelden", "table cell: logging in opens this console mode"), l("A few harmless checks", "Ein paar harmlose Abfragen")],
                        [same("R1#"), l("Privileged EXEC", "Privileged EXEC"), same("enable"), l("All show commands, saving, reloading", "Alle show-Befehle, Speichern, Neustart")],
                        [same("R1(config)#"), l("Global configuration", "Globale Konfiguration"), same("configure terminal"), l("Settings for the whole device", "Einstellungen für das ganze Gerät")],
                        [same("R1(config-if)#"), l("Interface configuration", "Interface-Konfiguration"), same("interface g0/0"), l("Settings for one port", "Einstellungen für einen Port")],
                    ],
                },
                {
                    type: "list",
                    items: [
                        l("`exit` goes up one level, `end` (or Ctrl+Z) straight back to `R1#`.", "`exit` geht eine Ebene hoch, `end` (oder Strg+Z) direkt zurück zu `R1#`."),
                        l("Commands can be shortened as long as they stay unique: `conf t`, `int g0/0`, `sh ip int br`.", "Befehle lassen sich abkürzen, solange sie eindeutig bleiben: `conf t`, `int g0/0`, `sh ip int br`."),
                        l("`?` lists what can come next, Tab completes a word.", "`?` listet, was als Nächstes kommen kann, Tab ergänzt ein Wort."),
                        l("`no` in front of a command undoes it: `no shutdown`.", "`no` vor einem Befehl macht ihn rückgängig: `no shutdown`."),
                        l("`hostname HQ` (global configuration) names the device. `ip address 192.168.1.1 255.255.255.0` (interface configuration) gives a port its address.", "`hostname HQ` (globale Konfiguration) benennt das Gerät. `ip address 192.168.1.1 255.255.255.0` (Interface-Konfiguration) gibt einem Port seine Adresse."),
                        l("In configuration mode, `do` runs an EXEC command: `do show ip interface brief`.", "Im Konfigurationsmodus führt `do` einen EXEC-Befehl aus: `do show ip interface brief`."),
                    ],
                },
                { type: "demo", demo: "cli", caption: l("A real console on a simulated router. Try `enable`, `show ?`, `show ip interface brief`, `configure terminal`.", "Eine echte Konsole an einem simulierten Router. Probier `enable`, `show ?`, `show ip interface brief`, `configure terminal`.") },
                {
                    type: "code",
                    label: "R1",
                    code: "R1# show ip interface brief\nInterface              IP-Address      OK? Method Status                Protocol\nGigabitEthernet0/0     unassigned      YES unset  administratively down down\nGigabitEthernet0/1     unassigned      YES unset  administratively down down",
                },
                {
                    type: "callout",
                    tone: "note",
                    text: l(
                        "Router ports start **administratively down**: they stay off until someone types `no shutdown`. Switch ports start up.",
                        "Router-Ports starten **administratively down**: Sie bleiben aus, bis jemand `no shutdown` tippt. Switch-Ports sind von Anfang an aktiv.",
                    ),
                },
            ],
            takeaways: [
                l("`>` user mode, `#` privileged, `(config)#` configuration.", "`>` User-Modus, `#` privilegiert, `(config)#` Konfiguration."),
                l("Abbreviate, use ? and Tab, and `do` from config mode.", "Abkürzen, ? und Tab nutzen, und `do` aus dem Config-Modus."),
                l("`show ip interface brief` is the first command to run on any router.", "`show ip interface brief` ist der erste Befehl auf jedem Router."),
            ],
        },
        {
            kind: "exercise",
            id: "first-console",
            title: l("Your first console", "Deine erste Konsole"),
            summary: l("Enable, name the router, look at its interfaces.", "Enable, Router benennen, Interfaces anschauen."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "A brand-new router. Get into privileged mode, give it the hostname `HQ`, and look at its interface overview.",
                    "Ein nagelneuer Router. Wechsle in den privilegierten Modus, gib ihm den Hostnamen `HQ` und schau dir seine Interface-Übersicht an.",
                ),
                network: {
                    topology: { devices: [router("R1", 30, 10), pc("PC1", 70, 10)], links: [link("R1", "g0/0", "PC1", "eth0")] },
                },
                goals: [
                    ran("enable", l("Enter privileged mode (`enable`).", "In den privilegierten Modus wechseln (`enable`)."), "R1", /^enable$/),
                    hostnameIs("hostname", l("The router is called `HQ`.", "Der Router heißt `HQ`."), "R1", "HQ"),
                    ran("brief", l("Run `show ip interface brief`.", "`show ip interface brief` ausführen."), "R1", /^show ip interface brief$/),
                ],
                hints: [
                    l("Type `enable`, then `configure terminal`.", "Tippe `enable`, dann `configure terminal`."),
                    l("In config mode: `hostname HQ`. Then `end` and `show ip interface brief` (or `do show ip interface brief`).", "Im Config-Modus: `hostname HQ`. Dann `end` und `show ip interface brief` (oder `do show ip interface brief`)."),
                ],
                solution: { commands: { R1: ["enable", "configure terminal", "hostname HQ", "end", "show ip interface brief"] } },
                focus: "R1",
                explain: l(
                    "The prompt changed with the hostname at once: `HQ(config)#`. Every setting you type takes effect immediately in the running configuration. Both ports are still administratively down, which is the next level.",
                    "Der Prompt hat sich mit dem Hostnamen sofort geändert: `HQ(config)#`. Jede Einstellung wirkt sofort in der laufenden Konfiguration. Beide Ports sind noch administratively down, das ist das nächste Level.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "interface-up",
            title: l("Bring a port up", "Einen Port aktivieren"),
            summary: l("Give an interface an address, switch it on, ping it.", "Gib einem Interface eine Adresse, schalte es ein, ping es an."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "PC1 is set up as `192.168.1.10/24` with gateway `192.168.1.1`, but the router's port to the LAN has no address and is off. Configure `g0/0` as `192.168.1.1/24`, bring it up, and ping it from PC1 (`ping 192.168.1.1`).",
                    "PC1 ist als `192.168.1.10/24` mit Gateway `192.168.1.1` eingerichtet, aber der Router-Port zum LAN hat keine Adresse und ist aus. Konfiguriere `g0/0` als `192.168.1.1/24`, aktiviere ihn und ping ihn von PC1 an (`ping 192.168.1.1`).",
                ),
                network: {
                    topology: {
                        devices: [router("R1", 50, 8), switch2("SW1", 50, 28), pc("PC1", 50, 48)],
                        links: [link("R1", "g0/0", "SW1", "g0/1"), link("SW1", "fa0/1", "PC1", "eth0")],
                    },
                    hosts: { PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" } },
                },
                goals: [
                    addressed("address", l("`g0/0` on R1 is up with `192.168.1.1/24`.", "`g0/0` an R1 ist aktiv mit `192.168.1.1/24`."), "R1", "g0/0", "192.168.1.1/24"),
                    pings("ping", l("PC1 can ping `192.168.1.1`.", "PC1 kann `192.168.1.1` anpingen."), "PC1", "192.168.1.1"),
                    ran("pinged", l("Run the ping on PC1.", "Führe den Ping auf PC1 aus."), "PC1", /^ping 192\.168\.1\.1$/),
                ],
                hints: [
                    l("`interface g0/0`, then `ip address` with address and mask in dotted form.", "`interface g0/0`, dann `ip address` mit Adresse und Maske in Punktschreibweise."),
                    l("`ip address 192.168.1.1 255.255.255.0` and `no shutdown`. Then open PC1 and type `ping 192.168.1.1`.", "`ip address 192.168.1.1 255.255.255.0` und `no shutdown`. Dann PC1 öffnen und `ping 192.168.1.1` tippen."),
                ],
                solution: {
                    commands: {
                        R1: ["enable", "configure terminal", "interface g0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown", "end"],
                        PC1: ["ping 192.168.1.1"],
                    },
                },
                focus: "R1",
                explain: l(
                    "Two steps make a port useful: an address and `no shutdown`. The `%LINK-3-UPDOWN` messages confirm the change. The mask is always written out on the device; the prefix is for humans.",
                    "Zwei Schritte machen einen Port nutzbar: eine Adresse und `no shutdown`. Die Meldungen `%LINK-3-UPDOWN` bestätigen die Änderung. Die Maske wird auf dem Gerät immer ausgeschrieben; das Präfix ist für Menschen.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "host-config",
            title: l("Set up a PC", "Einen PC einrichten"),
            summary: l("Address, mask and gateway on a host, then test.", "Adresse, Maske und Gateway auf einem Host, dann testen."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "PC2 is new and has no address. Give it `192.168.1.11/24` with the router `192.168.1.1` as gateway, check with `ipconfig`, and ping PC1.",
                    "PC2 ist neu und hat keine Adresse. Gib ihm `192.168.1.11/24` mit dem Router `192.168.1.1` als Gateway, prüfe mit `ipconfig` und ping PC1 an.",
                ),
                network: {
                    ...OFFICE,
                    hosts: { PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" } },
                },
                goals: [
                    hostSettings("address", l("PC2 has `192.168.1.11/24` and gateway `192.168.1.1`.", "PC2 hat `192.168.1.11/24` und das Gateway `192.168.1.1`."), "PC2", "192.168.1.11/24", "192.168.1.1"),
                    pings("gateway", l("PC2 reaches its gateway.", "PC2 erreicht sein Gateway."), "PC2", "192.168.1.1"),
                    pings("pc1", l("PC2 reaches PC1.", "PC2 erreicht PC1."), "PC2", "PC1"),
                    ran("ipconfig", l("Check the settings with `ipconfig`.", "Prüfe die Einstellungen mit `ipconfig`."), "PC2", /^ipconfig/),
                ],
                hints: [
                    l("Open PC2. Its network settings sit above the command prompt: choose \"Set by hand\".", "Öffne PC2. Seine Netzwerkeinstellungen stehen über der Eingabeaufforderung: wähle \"Von Hand\"."),
                    l("Address `192.168.1.11`, mask `255.255.255.0` (or `24`), gateway `192.168.1.1`, then Apply. Then type `ipconfig`.", "Adresse `192.168.1.11`, Maske `255.255.255.0` (oder `24`), Gateway `192.168.1.1`, dann Übernehmen. Danach `ipconfig` tippen."),
                ],
                solution: {
                    hosts: { PC2: { ip: "192.168.1.11/24", gateway: "192.168.1.1" } },
                    commands: { PC2: ["ipconfig", "ping 192.168.1.10"] },
                },
                focus: "PC2",
                explain: l(
                    "A host needs three things to talk beyond its LAN: address, mask and gateway (and a DNS server for names). A wrong mask or gateway is one of the most common faults in real networks.",
                    "Ein Host braucht drei Dinge, um über sein LAN hinaus zu reden: Adresse, Maske und Gateway (und für Namen einen DNS-Server). Eine falsche Maske oder ein falsches Gateway gehören zu den häufigsten Fehlern in echten Netzen.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "secure-basics",
            title: l("Passwords and saving", "Passwörter und Speichern"),
            summary: l("Lock the console and privileged mode, then save the config.", "Konsole und privilegierten Modus absichern, dann die Konfiguration speichern."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A fresh device lets anyone with a cable do anything. The first minutes of every setup are the same: a hostname, a password for privileged mode, a password for the console, and encrypted passwords in the config.",
                        "Ein frisches Gerät lässt jeden mit Kabel alles machen. Die ersten Minuten jeder Einrichtung sind gleich: ein Hostname, ein Passwort für den privilegierten Modus, ein Passwort für die Konsole und verschlüsselte Passwörter in der Konfiguration.",
                    ),
                },
                {
                    type: "code",
                    label: "SW1(config)#",
                    code: "hostname SW1\nenable secret Cl@ssr00m\nline console 0\n password Kons0le!\n login\n exit\nservice password-encryption\nbanner motd #Authorized access only#",
                },
                {
                    type: "list",
                    items: [
                        l("`enable secret` is stored as a hash. The older `enable password` is plain text: do not use it.", "`enable secret` wird als Hash gespeichert. Das ältere `enable password` ist Klartext: nicht benutzen."),
                        l("A line password only counts with `login` on that line.", "Ein Line-Passwort zählt nur mit `login` auf dieser Line."),
                        l("`service password-encryption` hides the other passwords in the config (weakly, type 7, but nobody reads them over your shoulder).", "`service password-encryption` verschleiert die übrigen Passwörter in der Konfiguration (schwach, Typ 7, aber niemand liest sie über die Schulter mit)."),
                    ],
                },
                {
                    type: "p",
                    text: l(
                        "Everything you type changes the **running-config** in memory. After a power cut the device boots from the **startup-config**. Saving copies one to the other: `copy running-config startup-config` or the short `write memory`.",
                        "Alles, was du tippst, ändert die **running-config** im Speicher. Nach einem Stromausfall startet das Gerät mit der **startup-config**. Speichern kopiert die eine in die andere: `copy running-config startup-config` oder kurz `write memory`.",
                    ),
                },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "Forgetting to save is a classic. So is saving a broken config before testing it. Test, then save.",
                        "Das Speichern zu vergessen ist ein Klassiker. Genauso eine kaputte Konfiguration zu speichern, bevor man sie getestet hat. Erst testen, dann speichern.",
                    ),
                },
            ],
            takeaways: [
                l("`enable secret`, console password with `login`, `service password-encryption`.", "`enable secret`, Konsolenpasswort mit `login`, `service password-encryption`."),
                l("running-config is live, startup-config survives a reboot.", "running-config ist live, startup-config überlebt einen Neustart."),
                l("Save with `copy running-config startup-config`.", "Speichern mit `copy running-config startup-config`."),
            ],
        },
        {
            kind: "exercise",
            id: "secure-and-save",
            title: l("Lock it and save it", "Absichern und speichern"),
            summary: l("Passwords on a new switch, then save.", "Passwörter auf einem neuen Switch, dann speichern."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "A new access switch. Name it `SW-FLOOR1`, protect privileged mode with an enable secret, the console with a password, hide the passwords in the config and save everything.",
                    "Ein neuer Access-Switch. Nenne ihn `SW-FLOOR1`, schütze den privilegierten Modus mit einem Enable-Secret, die Konsole mit einem Passwort, verstecke die Passwörter in der Konfiguration und speichere alles.",
                ),
                network: {
                    topology: { devices: [switch2("SW1", 50, 10), pc("PC1", 30, 34), pc("PC2", 70, 34)], links: [link("SW1", "fa0/1", "PC1", "eth0"), link("SW1", "fa0/2", "PC2", "eth0")] },
                    hosts: { PC1: { ip: "10.0.0.11/24" }, PC2: { ip: "10.0.0.12/24" } },
                },
                goals: [
                    hostnameIs("name", l("The switch is called `SW-FLOOR1`.", "Der Switch heißt `SW-FLOOR1`."), "SW1", "SW-FLOOR1"),
                    secured("secured", l("Enable secret, console password with `login`, and password encryption are set.", "Enable-Secret, Konsolenpasswort mit `login` und Passwortverschlüsselung sind gesetzt."), "SW1"),
                    saved("saved", l("The running config is saved to the startup config.", "Die laufende Konfiguration ist in der Startkonfiguration gespeichert."), "SW1"),
                ],
                hints: [
                    l("`enable secret …`, then `line console 0` with `password …` and `login`.", "`enable secret …`, dann `line console 0` mit `password …` und `login`."),
                    l("Back in global config: `service password-encryption`. Finally `end` and `copy running-config startup-config`.", "Zurück in der globalen Konfiguration: `service password-encryption`. Zum Schluss `end` und `copy running-config startup-config`."),
                ],
                solution: {
                    commands: {
                        SW1: [
                            "enable",
                            "configure terminal",
                            "hostname SW-FLOOR1",
                            "enable secret Cl@ss1",
                            "line console 0",
                            "password Kons0le",
                            "login",
                            "exit",
                            "service password-encryption",
                            "end",
                            "copy running-config startup-config",
                            "",
                        ],
                    },
                },
                focus: "SW1",
                explain: l(
                    "Look at `show running-config` now: the enable secret shows as `secret 5 $1$…` (a hash) and the console password as `password 7 …`. Order matters for saving: any change after `copy run start` is unsaved again.",
                    "Schau dir jetzt `show running-config` an: Das Enable-Secret steht als `secret 5 $1$…` (ein Hash) und das Konsolenpasswort als `password 7 …`. Die Reihenfolge zählt beim Speichern: Jede Änderung nach `copy run start` ist wieder ungespeichert.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "ping-traceroute",
            title: l("Testing: ping, tracert, ipconfig", "Testen: ping, tracert, ipconfig"),
            summary: l("Read what the tools tell you, and find faults layer by layer.", "Lies, was die Werkzeuge sagen, und finde Fehler Schicht für Schicht."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Three commands find most faults from a PC. `ipconfig` shows the PC's own settings. `ping` checks whether an address answers. `tracert` lists every router on the way, so you see where packets stop.",
                        "Drei Befehle finden die meisten Fehler von einem PC aus. `ipconfig` zeigt die eigenen Einstellungen. `ping` prüft, ob eine Adresse antwortet. `tracert` listet jeden Router auf dem Weg, damit du siehst, wo Pakete hängen bleiben.",
                    ),
                },
                {
                    type: "code",
                    label: "PC1",
                    code: "C:\\> tracert 10.0.0.80\n\nTracing route to 10.0.0.80 over a maximum of 30 hops\n\n  1    <1 ms    <1 ms    <1 ms  192.168.1.1\n  2    <1 ms    <1 ms    <1 ms  10.0.0.80\n\nTrace complete.",
                },
                {
                    type: "table",
                    head: [l("You see", "Du siehst"), l("It usually means", "Das heißt meistens")],
                    rows: [
                        [same("Request timed out."), l("The packet or the reply got lost: a route missing on the way back, a filter, a down link.", "Paket oder Antwort ging verloren: fehlende Route auf dem Rückweg, ein Filter, ein toter Link.")],
                        [same("Destination host unreachable."), l("A router has no route there. If the reply comes from your own address, nothing in your LAN answered the ARP request: the target or the gateway is off or does not exist.", "Ein Router kennt keinen Weg dorthin. Kommt die Antwort von deiner eigenen Adresse, hat im LAN niemand auf ARP geantwortet: Ziel oder Gateway ist aus oder gibt es nicht.")],
                        [same("169.254.x.x"), l("The PC wanted DHCP and got no answer.", "Der PC wollte DHCP und bekam keine Antwort.")],
                        [same("Media disconnected"), l("Layer 1: no link on the PC's port.", "Schicht 1: kein Link am Port des PCs.")],
                    ],
                },
                {
                    type: "list",
                    ordered: true,
                    items: [
                        l("`ipconfig`: does the PC have the right address, mask and gateway?", "`ipconfig`: Hat der PC die richtige Adresse, Maske und das richtige Gateway?"),
                        l("Ping the gateway. If that fails, the problem is in the LAN.", "Ping das Gateway. Klappt das nicht, liegt das Problem im LAN."),
                        l("Ping the target. If the gateway answers but the target does not, `tracert` shows the last router that still answers.", "Ping das Ziel. Antwortet das Gateway, aber das Ziel nicht, zeigt `tracert` den letzten Router, der noch antwortet."),
                        l("On that router, `show ip interface brief` and `show ip route`.", "Auf diesem Router `show ip interface brief` und `show ip route`."),
                    ],
                },
            ],
            takeaways: [
                l("ipconfig → ping gateway → ping target → tracert.", "ipconfig → Gateway pingen → Ziel pingen → tracert."),
                l("Timed out: lost on the way (often the way back). Unreachable: no route.", "Timed out: unterwegs verloren (oft auf dem Rückweg). Unreachable: keine Route."),
                l("A 169.254 address means DHCP failed.", "Eine 169.254-Adresse heißt: DHCP ist gescheitert."),
            ],
        },
        {
            kind: "exercise",
            id: "fix-the-gateway",
            title: l("Why can't PC1 reach the server?", "Warum erreicht PC1 den Server nicht?"),
            summary: l("Two faults between a PC and a web server. Find and fix both.", "Zwei Fehler zwischen einem PC und einem Webserver. Finde und behebe beide."),
            exercise: {
                kind: "lab",
                scenario: l(
                    "PC1 should reach the web server `10.0.0.80` in the next network, but nothing gets through. Use the tools to find out why, and fix it. There are two faults.",
                    "PC1 soll den Webserver `10.0.0.80` im Nachbarnetz erreichen, aber nichts kommt durch. Finde mit den Werkzeugen heraus, warum, und behebe es. Es sind zwei Fehler.",
                ),
                network: {
                    ...TWO_LANS,
                    config: {
                        R1: [
                            "interface g0/0",
                            "ip address 192.168.1.1 255.255.255.0",
                            "no shutdown",
                            "interface g0/1",
                            "ip address 10.0.0.1 255.255.255.0",
                            "shutdown",
                        ],
                    },
                    hosts: { ...TWO_LANS.hosts, PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.254" } },
                },
                goals: [
                    reachesGateway("gateway", l("PC1 reaches its gateway.", "PC1 erreicht sein Gateway."), "PC1"),
                    portUp("port", l("The router's port to the server network is up.", "Der Router-Port zum Servernetz ist aktiv."), "R1", "g0/1"),
                    pings("server", l("PC1 reaches the server `10.0.0.80`.", "PC1 erreicht den Server `10.0.0.80`."), "PC1", "10.0.0.80"),
                    ran("trace", l("Confirm the path with `tracert` on PC1.", "Bestätige den Weg mit `tracert` auf PC1."), "PC1", /^tracert 10\.0\.0\.80$/),
                ],
                hints: [
                    l("Start on PC1: `ipconfig`. Which gateway is set, and which address does the router really have?", "Fang auf PC1 an: `ipconfig`. Welches Gateway ist eingetragen, und welche Adresse hat der Router wirklich?"),
                    l("Fix PC1's gateway to `192.168.1.1`. Then on R1: `show ip interface brief`. One port is administratively down.", "Stell das Gateway von PC1 auf `192.168.1.1`. Dann auf R1: `show ip interface brief`. Ein Port ist administratively down."),
                ],
                solution: {
                    hosts: { PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" } },
                    commands: {
                        R1: ["enable", "configure terminal", "interface g0/1", "no shutdown", "end"],
                        PC1: ["tracert 10.0.0.80"],
                    },
                },
                focus: "PC1",
                explain: l(
                    "Bottom-up pays off: the PC's own settings first (wrong gateway: everything outside the LAN fails), then the router (a port someone shut down). With both fixed, `tracert` shows the router as hop 1 and the server as hop 2.",
                    "Von unten nach oben lohnt sich: zuerst die Einstellungen des PCs (falsches Gateway: alles außerhalb des LANs scheitert), dann der Router (ein Port, den jemand abgeschaltet hat). Mit beiden Korrekturen zeigt `tracert` den Router als Hop 1 und den Server als Hop 2.",
                ),
            },
        },
        {
            kind: "quiz",
            id: "beginner-quiz",
            title: l("Check: network basics", "Check: Netzwerk-Grundlagen"),
            summary: l("Eight questions across the course.", "Acht Fragen quer durch den Kurs."),
            questions: [
                q(
                    "switch-vs-router",
                    l("Which device connects two different IP networks?", "Welches Gerät verbindet zwei verschiedene IP-Netze?"),
                    l("A router", "Ein Router"),
                    [l("A switch", "Ein Switch"), l("A hub", "Ein Hub"), l("A network card", "Eine Netzwerkkarte")],
                    l("Switches forward frames inside one network; routers forward packets between networks.", "Switches leiten Frames innerhalb eines Netzes weiter; Router leiten Pakete zwischen Netzen weiter."),
                ),
                q(
                    "layer-mac",
                    l("On which OSI layer are MAC addresses used?", "Auf welcher OSI-Schicht werden MAC-Adressen benutzt?"),
                    l("Layer 2, data link", "Schicht 2, Sicherung"),
                    [l("Layer 1, physical", "Schicht 1, Bitübertragung"), l("Layer 3, network", "Schicht 3, Vermittlung"), l("Layer 4, transport", "Schicht 4, Transport")],
                    l("Frames carry MAC addresses on layer 2; IP addresses belong to layer 3.", "Frames tragen MAC-Adressen auf Schicht 2; IP-Adressen gehören zu Schicht 3."),
                ),
                q(
                    "binary-224",
                    l("What is `11100000` in decimal?", "Was ist `11100000` dezimal?"),
                    same("224"),
                    [same("192"), same("240"), same("112")],
                    l("128 + 64 + 32 = 224.", "128 + 64 + 32 = 224."),
                ),
                q(
                    "usable-24",
                    l("How many usable host addresses does a /24 network have?", "Wie viele nutzbare Hostadressen hat ein /24-Netz?"),
                    same("254"),
                    [same("256"), same("255"), same("252")],
                    l("8 host bits give 256 addresses; network and broadcast are not usable: 254.", "8 Host-Bits ergeben 256 Adressen; Netz und Broadcast sind nicht nutzbar: 254."),
                ),
                q(
                    "arp",
                    l("What does ARP find out?", "Was findet ARP heraus?"),
                    l("The MAC address that belongs to an IP address in the local network", "Die MAC-Adresse, die im lokalen Netz zu einer IP-Adresse gehört"),
                    [l("The IP address that belongs to a name", "Die IP-Adresse zu einem Namen"), l("The route to a remote network", "Die Route zu einem entfernten Netz"), l("A free IP address for a new PC", "Eine freie IP-Adresse für einen neuen PC")],
                    l("Names are DNS, routes are routing, free addresses are DHCP. ARP maps IP to MAC inside the LAN.", "Namen sind DNS, Routen sind Routing, freie Adressen sind DHCP. ARP ordnet im LAN IP zu MAC zu."),
                ),
                q(
                    "port-ssh",
                    l("Which port does SSH use?", "Welchen Port nutzt SSH?"),
                    same("22"),
                    [same("23"), same("443"), same("53")],
                    l("SSH 22, Telnet 23, HTTPS 443, DNS 53.", "SSH 22, Telnet 23, HTTPS 443, DNS 53."),
                ),
                q(
                    "prompt-mode",
                    l("The prompt reads `R1(config-if)#`. Where are you?", "Der Prompt lautet `R1(config-if)#`. Wo bist du?"),
                    l("In the configuration of one interface", "In der Konfiguration eines Interfaces"),
                    [l("In privileged EXEC mode", "Im privilegierten EXEC-Modus"), l("In user mode", "Im User-Modus"), l("In the console line settings", "In den Einstellungen der Konsolen-Line")],
                    l("`(config-if)` is interface configuration; the console line would be `(config-line)`.", "`(config-if)` ist die Interface-Konfiguration; die Konsolen-Line wäre `(config-line)`."),
                ),
                q(
                    "save",
                    l("Which command makes your changes survive a reboot?", "Welcher Befehl sorgt dafür, dass deine Änderungen einen Neustart überleben?"),
                    same("copy running-config startup-config"),
                    [same("copy startup-config running-config"), same("show running-config"), same("reload")],
                    l("The running config lives in memory; copying it to the startup config saves it.", "Die running-config lebt im Speicher; erst die Kopie in die startup-config speichert sie."),
                ),
            ],
        },
    ],
    exam: [
        q("e-host", l("Which of these is a host?", "Welches davon ist ein Host?"), l("A file server", "Ein Dateiserver"), [l("A switch", "Ein Switch"), l("A router", "Ein Router"), l("A patch cable", "Ein Patchkabel")], l("Hosts are the endpoints that send and receive data.", "Hosts sind die Endpunkte, die Daten senden und empfangen.")),
        q("e-wan", l("What connects two company sites in different cities?", "Was verbindet zwei Firmenstandorte in verschiedenen Städten?"), l("A WAN", "Ein WAN"), [l("A VLAN", "Ein VLAN"), l("A LAN", "Ein LAN"), l("A MAC table", "Eine MAC-Tabelle")], l("A WAN spans distance between LANs.", "Ein WAN überbrückt die Entfernung zwischen LANs.")),
        q("e-pdu3", l("What is the data unit on layer 3 called?", "Wie heißt die Dateneinheit auf Schicht 3?"), l("Packet", "Paket", "data unit of layer 3"), [l("Frame", "Frame", "data unit of layer 2"), l("Segment", "Segment", "data unit of layer 4"), l("Bit", "Bit")], l("Layer 4 segment, layer 3 packet, layer 2 frame, layer 1 bits.", "Schicht 4 Segment, Schicht 3 Paket, Schicht 2 Frame, Schicht 1 Bits.")),
        q("e-encap", l("What is encapsulation?", "Was ist Kapselung (Encapsulation)?"), l("Each layer adds its header around the data from above", "Jede Schicht legt ihren Header um die Daten von oben"), [l("Encrypting data before sending", "Daten vor dem Senden verschlüsseln"), l("Splitting a network into VLANs", "Ein Netz in VLANs aufteilen"), l("Compressing frames on a slow link", "Frames auf einer langsamen Leitung komprimieren")], l("On the way down every layer wraps; on the way up every layer unwraps.", "Auf dem Weg nach unten packt jede Schicht ein, auf dem Weg nach oben wieder aus.")),
        q("e-bin-dec", l("What is 172 in binary?", "Was ist 172 binär?"), same("10101100"), [same("10110100"), same("11001010"), same("10101010")], l("128 + 32 + 8 + 4 = 172.", "128 + 32 + 8 + 4 = 172.")),
        q("e-mask", l("Which mask belongs to /26?", "Welche Maske gehört zu /26?"), same("255.255.255.192"), [same("255.255.255.128"), same("255.255.255.224"), same("255.255.192.0")], l("26 ones: three full octets and 11000000 = 192.", "26 Einsen: drei volle Oktette und 11000000 = 192.")),
        q("e-network", l("What is the network address of 192.168.5.77/26?", "Wie lautet die Netzadresse von 192.168.5.77/26?"), same("192.168.5.64"), [same("192.168.5.0"), same("192.168.5.76"), same("192.168.5.128")], l("/26 networks start at 0, 64, 128, 192; 77 lies in the one starting at 64.", "/26-Netze beginnen bei 0, 64, 128, 192; 77 liegt in dem ab 64.")),
        q("e-broadcast", l("What is the broadcast address of 10.1.1.130/25?", "Wie lautet die Broadcast-Adresse von 10.1.1.130/25?"), same("10.1.1.255"), [same("10.1.1.127"), same("10.1.1.254"), same("10.1.255.255")], l("130 is in the upper half (128–255) of the /24; the broadcast is the last address.", "130 liegt in der oberen Hälfte (128–255) des /24; der Broadcast ist die letzte Adresse.")),
        q("e-private", l("Which address is private?", "Welche Adresse ist privat?"), same("172.20.1.5"), [same("172.32.1.5"), same("8.8.8.8"), same("193.168.1.1")], l("172.16.0.0/12 covers 172.16 to 172.31 only.", "172.16.0.0/12 umfasst nur 172.16 bis 172.31.")),
        q("e-apipa", l("A PC shows `169.254.33.7`. What happened?", "Ein PC zeigt `169.254.33.7`. Was ist passiert?"), l("It asked for DHCP and got no answer", "Er hat DHCP angefragt und keine Antwort bekommen"), [l("It received a public address", "Er hat eine öffentliche Adresse bekommen"), l("It is in VLAN 169", "Er ist in VLAN 169"), l("Its cable is unplugged", "Sein Kabel ist ausgesteckt")], l("169.254/16 is the self-assigned (APIPA) range.", "169.254/16 ist der selbst vergebene Bereich (APIPA).")),
        q("e-gateway", l("Why does a PC need a default gateway?", "Wozu braucht ein PC ein Standardgateway?"), l("To reach addresses outside its own network", "Um Adressen außerhalb seines eigenen Netzes zu erreichen"), [l("To get a MAC address", "Um eine MAC-Adresse zu bekommen"), l("To resolve names", "Um Namen aufzulösen"), l("To talk to PCs on the same switch", "Um mit PCs am selben Switch zu reden")], l("Local addresses are reached directly; everything else goes to the gateway.", "Lokale Adressen werden direkt erreicht; alles andere geht ans Gateway.")),
        q("e-flood", l("A switch receives a frame for a MAC it does not know. What does it do?", "Ein Switch bekommt einen Frame für eine MAC, die er nicht kennt. Was macht er?"), l("Sends it out of all other ports", "Er schickt ihn über alle anderen Ports"), [l("Drops it", "Er verwirft ihn"), l("Sends it back to the sender", "Er schickt ihn zurück an den Absender"), l("Asks the router", "Er fragt den Router")], l("Unknown unicast is flooded; the answer teaches the switch where the MAC lives.", "Unbekannter Unicast wird geflutet; die Antwort bringt dem Switch bei, wo die MAC wohnt.")),
        q("e-udp", l("Which protocol uses UDP?", "Welches Protokoll nutzt UDP?"), same("DHCP"), [same("SSH"), same("HTTPS"), same("Telnet")], l("DHCP (and usually DNS) run over UDP; SSH, HTTPS and Telnet need TCP's connections.", "DHCP (und meist DNS) laufen über UDP; SSH, HTTPS und Telnet brauchen die Verbindungen von TCP.")),
        q("e-icmp", l("Which protocol does ping use?", "Welches Protokoll nutzt ping?"), same("ICMP"), [same("TCP"), same("UDP"), same("ARP")], l("ICMP echo request and echo reply.", "ICMP Echo Request und Echo Reply.")),
        q("e-enable", l("Which command leads from `R1>` to `R1#`?", "Welcher Befehl führt von `R1>` zu `R1#`?"), same("enable"), [same("configure terminal"), same("login"), same("exit")], l("`enable` enters privileged EXEC mode.", "`enable` wechselt in den privilegierten EXEC-Modus.")),
        q("e-noshut", l("A router port shows `administratively down`. What fixes it?", "Ein Router-Port zeigt `administratively down`. Was hilft?"), l("`no shutdown` on the interface", "`no shutdown` auf dem Interface"), [l("A new cable", "Ein neues Kabel"), same("`write memory`"), l("`enable secret`", "`enable secret`")], l("Administratively down means it was switched off in the config.", "Administratively down heißt, er wurde in der Konfiguration abgeschaltet.")),
        q("e-secret", l("Why is `enable secret` better than `enable password`?", "Warum ist `enable secret` besser als `enable password`?"), l("It is stored as a hash, not as plain text", "Es wird als Hash gespeichert, nicht im Klartext"), [l("It is longer", "Es ist länger"), l("It also protects the console", "Es schützt auch die Konsole"), l("It also hides the other passwords in the config", "Es verschleiert auch die übrigen Passwörter in der Konfiguration")], l("A hash cannot simply be read back from the config.", "Ein Hash lässt sich nicht einfach aus der Konfiguration zurücklesen.")),
        q("e-tracert", l("Which tool shows each router on the way to a destination?", "Welches Werkzeug zeigt jeden Router auf dem Weg zu einem Ziel?"), same("tracert"), [same("ipconfig"), same("arp -a"), same("nslookup")], l("Traceroute sends packets with rising TTL; each router that drops one reports back.", "Traceroute schickt Pakete mit steigender TTL; jeder Router, der eins verwirft, meldet sich.")),
    ],
};
