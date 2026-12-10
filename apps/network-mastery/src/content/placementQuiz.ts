import type { QuizQuestion } from "@mastery/app/quiz";

/**
 * The one-minute placement quiz (`@mastery/app/quiz`): spot checks across the three courses,
 * vendor-neutral like the app. The right option comes first here; the quiz shuffles. Address answers
 * were recomputed with Python's ipaddress module.
 */

const L = (en: string, de: string) => ({ en, de });
const same = (text: string) => ({ en: text, de: text });

export const NETWORK_PLACEMENT_QUIZ: readonly QuizQuestion[] = [
    {
        id: "router-layer",
        tier: "beginner",
        topic: L("OSI layers", "OSI-Schichten"),
        prompt: L(
            "On which OSI layer does a router mainly work?",
            "Auf welcher OSI-Schicht arbeitet ein Router hauptsächlich?",
        ),
        options: [
            L("Layer 3, network", "Schicht 3, Vermittlung"),
            L("Layer 2, data link", "Schicht 2, Sicherung"),
            L("Layer 4, transport", "Schicht 4, Transport"),
            L("Layer 7, application", "Schicht 7, Anwendung"),
        ],
        answer: 0,
    },
    {
        id: "https-port",
        tier: "beginner",
        topic: L("Well-known ports", "Bekannte Ports"),
        prompt: L("Which port does HTTPS use by default?", "Welchen Port nutzt HTTPS standardmäßig?"),
        options: [same("443"), same("80"), same("22"), same("53")],
        answer: 0,
    },
    {
        id: "tcp",
        tier: "beginner",
        topic: L("TCP and UDP", "TCP und UDP"),
        prompt: L(
            "Which protocol makes sure data arrives complete and in order?",
            "Welches Protokoll sorgt dafür, dass Daten vollständig und in der richtigen Reihenfolge ankommen?",
        ),
        options: [same("TCP"), same("UDP"), same("ARP"), same("ICMP")],
        answer: 0,
    },
    {
        id: "arp",
        tier: "beginner",
        topic: L("ARP", "ARP"),
        prompt: L("What does ARP find out?", "Was findet ARP heraus?"),
        options: [
            L("The MAC address that belongs to an IP address", "Die MAC-Adresse zu einer IP-Adresse"),
            L("The IP address that belongs to a name", "Die IP-Adresse zu einem Namen"),
            L("The best route to a network", "Die beste Route zu einem Netz"),
            L("Which port a service uses", "Welchen Port ein Dienst nutzt"),
        ],
        answer: 0,
    },
    {
        id: "binary-192",
        tier: "beginner",
        topic: L("Binary", "Binär"),
        prompt: L("What is 192 in binary?", "Was ist 192 im Binärsystem?"),
        options: [same("11000000"), same("10100000"), same("11100000"), same("10000001")],
        answer: 0,
    },
    {
        id: "mask-24",
        tier: "beginner",
        topic: L("Subnet masks", "Subnetzmasken"),
        prompt: L("Which mask is /24?", "Welche Maske ist /24?"),
        options: [same("255.255.255.0"), same("255.255.0.0"), same("255.255.255.255"), same("255.0.0.0")],
        answer: 0,
    },
    {
        id: "network-address",
        tier: "advanced",
        topic: L("Subnetting", "Subnetting"),
        prompt: L(
            "A PC has 192.168.1.130/26. What is its network address?",
            "Ein PC hat 192.168.1.130/26. Wie lautet seine Netzadresse?",
        ),
        options: [same("192.168.1.128"), same("192.168.1.0"), same("192.168.1.64"), same("192.168.1.130")],
        answer: 0,
    },
    {
        id: "hosts-27",
        tier: "advanced",
        topic: L("Host counts", "Anzahl Hosts"),
        prompt: L("How many usable host addresses does a /27 have?", "Wie viele nutzbare Host-Adressen hat ein /27?"),
        options: [same("30"), same("32"), same("62"), same("14")],
        answer: 0,
    },
    {
        id: "vlan-ping",
        tier: "advanced",
        topic: L("VLANs", "VLANs"),
        prompt: L(
            "Two PCs are on the same switch but in different VLANs. Can they ping each other?",
            "Zwei PCs hängen am selben Switch, aber in verschiedenen VLANs. Können sie sich anpingen?",
        ),
        options: [
            L("Only through a router or layer-3 switch", "Nur über einen Router oder Layer-3-Switch"),
            L("Yes, it is the same switch", "Ja, es ist derselbe Switch"),
            L("Only when spanning tree is on", "Nur wenn Spanning Tree an ist"),
            L("Never, not even with a router", "Nie, auch nicht mit Router"),
        ],
        answer: 0,
    },
    {
        id: "dot1q",
        tier: "advanced",
        topic: L("Trunks", "Trunks"),
        prompt: L("What does 802.1Q add to frames on a trunk?", "Was fügt 802.1Q den Frames auf einem Trunk hinzu?"),
        options: [
            L("A VLAN tag", "Ein VLAN-Tag"),
            L("A second IP header", "Einen zweiten IP-Header"),
            L("A new MAC address", "Eine neue MAC-Adresse"),
            L("A password", "Ein Passwort"),
        ],
        answer: 0,
    },
    {
        id: "longest-prefix",
        tier: "advanced",
        topic: L("Route selection", "Routenwahl"),
        prompt: L(
            "Routes to 10.0.0.0/8 and 10.1.0.0/16 both match 10.1.2.3. Which one is used?",
            "Die Routen 10.0.0.0/8 und 10.1.0.0/16 passen beide zu 10.1.2.3. Welche wird genommen?",
        ),
        options: [
            L("The /16, the longest match", "Die /16, der längste Treffer"),
            L("The /8, it covers more", "Die /8, sie deckt mehr ab"),
            L("The one configured first", "Die zuerst eingetragene"),
            L("Both, taking turns", "Beide, abwechselnd"),
        ],
        answer: 0,
    },
    {
        id: "ipv6-short",
        tier: "advanced",
        topic: L("IPv6", "IPv6"),
        prompt: L("What is the shortest way to write this address?", "Wie schreibst du diese Adresse am kürzesten?"),
        code: "2001:0db8:0000:0000:0000:0000:0000:0001",
        options: [same("2001:db8::1"), same("2001:db8:1"), same("2001::db8::1"), same("21:db8::1")],
        answer: 0,
    },
    {
        id: "dora",
        tier: "pro",
        topic: L("DHCP", "DHCP"),
        prompt: L("The four DHCP messages, in order?", "Die vier DHCP-Nachrichten, in der richtigen Reihenfolge?"),
        options: [
            same("Discover, Offer, Request, Acknowledge"),
            same("Request, Offer, Discover, Acknowledge"),
            same("Offer, Discover, Acknowledge, Request"),
            same("Discover, Request, Offer, Acknowledge"),
        ],
        answer: 0,
    },
    {
        id: "wildcard",
        tier: "pro",
        topic: L("Wildcard masks", "Wildcard-Masken"),
        prompt: L(
            "Which wildcard mask matches a whole /24 network in an ACL?",
            "Welche Wildcard-Maske trifft in einer ACL ein ganzes /24-Netz?",
        ),
        options: [same("0.0.0.255"), same("255.255.255.0"), same("0.0.0.0"), same("255.0.0.0")],
        answer: 0,
    },
    {
        id: "implicit-deny",
        tier: "pro",
        topic: L("ACLs", "ACLs"),
        prompt: L(
            "What happens to a packet that matches no line of an ACL?",
            "Was passiert mit einem Paket, das auf keine Zeile einer ACL passt?",
        ),
        options: [
            L("It is dropped (implicit deny)", "Es wird verworfen (implizites deny)"),
            L("It is let through", "Es wird durchgelassen"),
            L("It is logged and let through", "Es wird protokolliert und durchgelassen"),
            L("It is sent back to the sender", "Es geht an den Absender zurück"),
        ],
        answer: 0,
    },
    {
        id: "pat",
        tier: "pro",
        topic: L("NAT and PAT", "NAT und PAT"),
        prompt: L(
            "How does PAT let many PCs share one public IP address?",
            "Wie teilen sich mit PAT viele PCs eine öffentliche IP-Adresse?",
        ),
        options: [
            L(
                "It tells their connections apart by port number",
                "Es unterscheidet ihre Verbindungen über die Portnummer",
            ),
            L("It gives each PC its own public address", "Es gibt jedem PC eine eigene öffentliche Adresse"),
            L("By MAC address", "Über die MAC-Adresse"),
            L("Only one PC can be online at a time", "Es darf immer nur ein PC online sein"),
        ],
        answer: 0,
    },
    {
        id: "ssh-not-telnet",
        tier: "pro",
        topic: L("Device hardening", "Geräte absichern"),
        prompt: L(
            "Why manage devices over SSH instead of Telnet?",
            "Warum verwaltest du Geräte über SSH statt Telnet?",
        ),
        options: [
            L(
                "SSH is encrypted, Telnet sends passwords in clear text",
                "SSH ist verschlüsselt, Telnet schickt Passwörter im Klartext",
            ),
            L("SSH is faster", "SSH ist schneller"),
            L("Telnet only works with IPv6", "Telnet geht nur mit IPv6"),
            L("SSH needs no password", "SSH braucht kein Passwort"),
        ],
        answer: 0,
    },
    {
        id: "dns-a",
        tier: "pro",
        topic: L("DNS", "DNS"),
        prompt: L(
            "Which DNS record maps a name to an IPv4 address?",
            "Welcher DNS-Eintrag ordnet einem Namen eine IPv4-Adresse zu?",
        ),
        options: [same("A"), same("AAAA"), same("MX"), same("CNAME")],
        answer: 0,
    },
];
