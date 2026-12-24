import { L, same } from "@mastery/i18n/text";
import type { CheatGroup } from "@mastery/app/cheatsheet";

/**
 * The networking command sheet: router and switch CLI (the common IOS-style syntax the labs use),
 * PC tools, and the numbers worth knowing by heart. Every entry has a worked example.
 */
export const CHEAT_GROUPS: readonly CheatGroup<string>[] = [
    {
        id: "cli",
        title: L("CLI basics", "CLI-Grundlagen"),
        entries: [
            {
                id: "modes",
                name: L("Modes", "Modi", "the modes of a router's console"),
                summary: L("The prompt tells you where you are. Each mode allows other commands.", "Der Prompt zeigt, wo du bist. Jeder Modus erlaubt andere Befehle."),
                syntax: "R1>  →  enable  →  R1#  →  configure terminal  →  R1(config)#",
                parts: [
                    [">", L("User mode: look, but barely touch", "User-Modus: schauen, kaum anfassen")],
                    ["#", L("Privileged mode: all show commands, save, reload", "Privilegierter Modus: alle show-Befehle, speichern, neu starten")],
                    ["(config)#", L("Global config; `interface …` or `router ospf …` go one level deeper", "Globale Konfiguration; `interface …` oder `router ospf …` gehen eine Ebene tiefer")],
                ],
                examples: [
                    ["exit", L("One level up", "Eine Ebene zurück")],
                    ["end", L("Straight back to privileged mode, like Ctrl+Z", "Direkt zurück in den privilegierten Modus, wie Strg+Z")],
                    ["do show ip interface brief", L("Run a show command from config mode", "Einen show-Befehl aus dem Konfigurationsmodus ausführen")],
                ],
            },
            {
                id: "help-and-abbreviations",
                name: L("Help and short forms", "Hilfe und Abkürzungen"),
                summary: L("`?` lists what fits, Tab completes, and any unique prefix works.", "`?` zeigt, was passt, Tab vervollständigt, und jede eindeutige Abkürzung geht."),
                syntax: "?      show ?      sh ip int br",
                examples: [
                    ["conf t", same("configure terminal")],
                    ["int g0/1", same("interface GigabitEthernet0/1")],
                    ["no shutdown", L("`no` in front undoes or negates a command", "`no` davor macht einen Befehl rückgängig")],
                ],
            },
            {
                id: "save",
                name: L("Save the config", "Konfiguration speichern"),
                summary: L("Changes live in the running config until you copy them to the startup config.", "Änderungen stehen in der laufenden Konfiguration, bis du sie in die Startkonfiguration kopierst."),
                syntax: "copy running-config startup-config",
                examples: [
                    ["write memory", L("Older short form, same effect", "Ältere Kurzform, gleiche Wirkung")],
                    ["show running-config", L("What is active right now", "Was gerade aktiv ist")],
                    ["show startup-config", L("What loads after a reboot", "Was nach einem Neustart geladen wird")],
                ],
            },
            {
                id: "basic-setup",
                name: L("Basic device setup", "Grundeinrichtung"),
                summary: L("Name, passwords and banner: the first lines on every new device.", "Name, Passwörter und Banner: die ersten Zeilen auf jedem neuen Gerät."),
                syntax: "hostname R1\nenable secret <password>\nservice password-encryption\nbanner motd #Authorised access only#",
                examples: [
                    ["line console 0\n password <pw>\n login", L("Password on the console port", "Passwort auf dem Konsolenport")],
                    ["no ip domain-lookup", L("Stops typos from being looked up as host names", "Verhindert, dass Tippfehler als Hostnamen aufgelöst werden")],
                ],
            },
        ],
    },
    {
        id: "interfaces",
        title: L("Interfaces", "Interfaces"),
        entries: [
            {
                id: "ip-address",
                name: "ip address",
                summary: L("Give a router interface an IPv4 address, and switch it on.", "Einem Router-Interface eine IPv4-Adresse geben und es einschalten."),
                syntax: "interface <name>\n ip address <ip> <mask>\n no shutdown",
                examples: [
                    ["interface g0/0\n ip address 192.168.1.1 255.255.255.0\n no shutdown", L("The LAN gateway", "Das LAN-Gateway")],
                    ["description Uplink to ISP", L("A note that shows up in show commands", "Eine Notiz, die in show-Befehlen erscheint")],
                ],
            },
            {
                id: "show-ip-interface-brief",
                name: "show ip interface brief",
                summary: L("One line per interface: address, admin status, protocol. The first command when something is off.", "Eine Zeile pro Interface: Adresse, Admin-Status, Protokoll. Der erste Befehl, wenn etwas nicht stimmt."),
                syntax: "show ip interface brief",
                parts: [
                    ["up / up", L("Working", "Läuft", "state of an interface: everything is fine")],
                    ["administratively down", L("`shutdown` is set: type `no shutdown`", "`shutdown` ist gesetzt: `no shutdown` eingeben")],
                    ["down / down", L("No cable or the other side is off", "Kein Kabel oder die Gegenseite ist aus")],
                ],
                examples: [["show interfaces g0/1", L("Details: MAC, speed, duplex, errors", "Details: MAC, Geschwindigkeit, Duplex, Fehler")]],
            },
            {
                id: "interface-range",
                name: "interface range",
                summary: L("Configure many ports at once.", "Viele Ports auf einmal konfigurieren."),
                syntax: "interface range fa0/3 - 24",
                examples: [["interface range fa0/3 - 24\n shutdown", L("Switch off all unused ports", "Alle ungenutzten Ports abschalten")]],
            },
        ],
    },
    {
        id: "switching",
        title: L("Switching", "Switching"),
        entries: [
            {
                id: "vlan",
                name: "vlan",
                summary: L("Create a VLAN and give it a name.", "Ein VLAN anlegen und benennen."),
                syntax: "vlan <id>\n name <name>",
                examples: [
                    ["vlan 10\n name SALES", L("VLAN 10 called SALES", "VLAN 10 namens SALES")],
                    ["show vlan brief", L("VLANs and their access ports", "VLANs und ihre Access-Ports")],
                ],
            },
            {
                id: "access-port",
                name: "switchport access",
                summary: L("A port for one device in one VLAN.", "Ein Port für ein Gerät in einem VLAN."),
                syntax: "switchport mode access\nswitchport access vlan <id>",
                examples: [["interface fa0/1\n switchport mode access\n switchport access vlan 10", L("PC port in VLAN 10", "PC-Port in VLAN 10")]],
            },
            {
                id: "trunk",
                name: "switchport trunk",
                summary: L("A link that carries many VLANs, tagged with 802.1Q.", "Eine Leitung, die viele VLANs trägt, getaggt mit 802.1Q."),
                syntax: "switchport mode trunk\nswitchport trunk allowed vlan <list>\nswitchport trunk native vlan <id>",
                examples: [
                    ["switchport trunk allowed vlan 10,20", L("Only VLANs 10 and 20 cross this trunk", "Nur VLAN 10 und 20 laufen über diesen Trunk")],
                    ["switchport trunk allowed vlan add 30", L("Add one without replacing the list", "Eins hinzufügen, ohne die Liste zu ersetzen")],
                    ["show interfaces trunk", L("Trunks and the VLANs they carry", "Trunks und die VLANs, die sie tragen")],
                ],
            },
            {
                id: "router-on-a-stick",
                name: L("Router on a stick", "Router on a Stick"),
                summary: L("One router port, one subinterface per VLAN, each the gateway of its VLAN.", "Ein Router-Port, ein Subinterface pro VLAN, jedes das Gateway seines VLANs."),
                syntax: "interface g0/0.<vlan>\n encapsulation dot1Q <vlan>\n ip address <gateway> <mask>",
                examples: [["interface g0/0.10\n encapsulation dot1Q 10\n ip address 192.168.10.1 255.255.255.0", L("Gateway for VLAN 10", "Gateway für VLAN 10")]],
            },
            {
                id: "svi",
                name: L("Layer 3 switch (SVI)", "Layer-3-Switch (SVI)"),
                summary: L("A VLAN interface on a multilayer switch routes between VLANs without a router.", "Ein VLAN-Interface auf einem Multilayer-Switch routet ohne Router zwischen VLANs."),
                syntax: "ip routing\ninterface vlan <id>\n ip address <gateway> <mask>",
                examples: [["ip routing\ninterface vlan 20\n ip address 192.168.20.1 255.255.255.0\n no shutdown", L("Gateway for VLAN 20 on the switch", "Gateway für VLAN 20 auf dem Switch")]],
            },
            {
                id: "spanning-tree",
                name: "spanning-tree",
                summary: L("Choose the root bridge and look at port roles.", "Die Root Bridge bestimmen und Portrollen ansehen."),
                syntax: "spanning-tree vlan <id> priority <0-61440>",
                parts: [["priority", L("A multiple of 4096; the lowest value becomes root", "Ein Vielfaches von 4096; der niedrigste Wert wird Root")]],
                examples: [
                    ["spanning-tree vlan 1 root primary", L("Make this switch the root", "Diesen Switch zur Root machen")],
                    ["spanning-tree portfast", L("Access port goes straight to forwarding (end devices only)", "Access-Port geht sofort in Forwarding (nur für Endgeräte)")],
                    ["show spanning-tree", L("Root, port roles and states", "Root, Portrollen und Zustände")],
                ],
            },
            {
                id: "port-security",
                name: "switchport port-security",
                summary: L("Limit which MAC addresses may use an access port.", "Begrenzen, welche MAC-Adressen einen Access-Port nutzen dürfen."),
                syntax: "switchport port-security\nswitchport port-security maximum <n>\nswitchport port-security mac-address sticky\nswitchport port-security violation shutdown|restrict|protect",
                examples: [["show port-security interface fa0/1", L("Status, learned MACs, violations", "Status, gelernte MACs, Verletzungen")]],
            },
            {
                id: "mac-address-table",
                name: "show mac address-table",
                summary: L("Which MAC the switch has learned on which port.", "Welche MAC der Switch an welchem Port gelernt hat."),
                syntax: "show mac address-table",
                examples: [["clear mac address-table dynamic", L("Forget learned entries, e.g. after moving a device", "Gelernte Einträge vergessen, z. B. nach dem Umstecken eines Geräts")]],
            },
        ],
    },
    {
        id: "routing",
        title: L("Routing", "Routing"),
        entries: [
            {
                id: "static-route",
                name: "ip route",
                summary: L("A route you type in: network, mask, and the next hop or exit interface.", "Eine eingetippte Route: Netz, Maske und Next Hop oder Ausgangsinterface."),
                syntax: "ip route <network> <mask> <next-hop | interface> [distance]",
                examples: [
                    ["ip route 192.168.2.0 255.255.255.0 10.0.12.2", L("Route to a LAN behind R2", "Route zu einem LAN hinter R2")],
                    ["ip route 0.0.0.0 0.0.0.0 203.0.113.1", L("Default route to the provider", "Default-Route zum Provider")],
                    ["ip route 192.168.2.0 255.255.255.0 10.0.13.3 5", L("Floating backup route (distance 5)", "Schwebende Backup-Route (Distanz 5)")],
                ],
            },
            {
                id: "ospf",
                name: "router ospf",
                summary: L("Dynamic routing: networks with a wildcard into an area, neighbours form by themselves.", "Dynamisches Routing: Netze mit Wildcard in eine Area, Nachbarn finden sich selbst."),
                syntax: "router ospf <process>\n router-id <a.b.c.d>\n network <ip> <wildcard> area <n>\n passive-interface <name>",
                examples: [
                    ["router ospf 1\n router-id 1.1.1.1\n network 10.0.12.0 0.0.0.3 area 0", L("OSPF on the transit link", "OSPF auf der Transitleitung")],
                    ["ip ospf cost 50", L("On an interface: make this path less attractive", "Auf einem Interface: diesen Weg unattraktiver machen")],
                    ["show ip ospf neighbor", L("Neighbours should be FULL", "Nachbarn sollten FULL sein")],
                ],
            },
            {
                id: "show-ip-route",
                name: "show ip route",
                summary: L("The routing table. Codes say where a route came from.", "Die Routingtabelle. Kürzel sagen, woher eine Route kommt."),
                syntax: "show ip route",
                parts: [
                    ["C / L", L("Connected network / the interface's own address", "Direkt verbunden / die eigene Adresse des Interfaces")],
                    ["S / S*", L("Static / static default", "Statisch / statische Default-Route")],
                    ["O", L("Learned through OSPF", "Über OSPF gelernt")],
                    ["[110/2]", L("[administrative distance / metric]", "[administrative Distanz / Metrik]")],
                ],
                examples: [["show ip route ospf", L("Only the routes learned through OSPF", "Nur die über OSPF gelernten Routen")]],
            },
        ],
    },
    {
        id: "services",
        title: L("Services", "Dienste"),
        entries: [
            {
                id: "dhcp-pool",
                name: "ip dhcp pool",
                summary: L("The router as DHCP server.", "Der Router als DHCP-Server."),
                syntax: "ip dhcp excluded-address <first> <last>\nip dhcp pool <name>\n network <ip> <mask>\n default-router <ip>\n dns-server <ip>",
                examples: [
                    ["ip dhcp excluded-address 192.168.10.1 192.168.10.20", L("Keep .1 to .20 for fixed addresses", ".1 bis .20 für feste Adressen freihalten")],
                    ["show ip dhcp binding", L("Who got which address", "Wer welche Adresse bekommen hat")],
                ],
            },
            {
                id: "helper-address",
                name: "ip helper-address",
                summary: L("Relay DHCP broadcasts to a server in another network.", "DHCP-Broadcasts an einen Server in einem anderen Netz weiterleiten."),
                syntax: "interface <client-side>\n ip helper-address <dhcp-server>",
                examples: [["interface g0/0\n ip helper-address 10.0.12.1", L("Branch LAN asks HQ's server", "Filial-LAN fragt den Server der Zentrale")]],
            },
            {
                id: "standard-acl",
                name: L("Standard ACL", "Standard-ACL"),
                summary: L("Filters by source only. Place it close to the destination.", "Filtert nur nach Quelle. Nah am Ziel platzieren."),
                syntax: "access-list <1-99> permit|deny <source> <wildcard>\ninterface <name>\n ip access-group <n> in|out",
                examples: [
                    ["access-list 10 deny 192.168.2.0 0.0.0.255\naccess-list 10 permit any", L("Everyone but the guest LAN", "Alle außer dem Gäste-LAN")],
                    ["show access-lists", L("Lines with match counters", "Zeilen mit Trefferzählern")],
                ],
            },
            {
                id: "extended-acl",
                name: L("Extended ACL", "Extended-ACL"),
                summary: L("Filters by protocol, source, destination and port. Place it close to the source.", "Filtert nach Protokoll, Quelle, Ziel und Port. Nah an der Quelle platzieren."),
                syntax: "ip access-list extended <name>\n permit|deny <proto> <src> <wildcard> <dst> <wildcard> [eq <port>]",
                examples: [
                    ["ip access-list extended WEB-ONLY\n permit tcp 192.168.1.0 0.0.0.255 host 10.0.0.80 eq 443", L("Office to the web server, HTTPS only", "Büro zum Webserver, nur HTTPS")],
                    ["ip access-list extended WEB-ONLY\n deny ip any host 10.0.0.80\n permit ip any any", L("Block the rest to that host, allow everything else", "Den Rest zu diesem Host sperren, alles andere erlauben")],
                ],
            },
            {
                id: "nat-pat",
                name: L("NAT and PAT", "NAT und PAT"),
                summary: L("Rewrite private addresses at the edge.", "Private Adressen am Rand umschreiben."),
                syntax: "interface <lan>\n ip nat inside\ninterface <wan>\n ip nat outside\nip nat inside source list <acl> interface <wan> overload",
                examples: [
                    ["access-list 1 permit 192.168.1.0 0.0.0.255\nip nat inside source list 1 interface g0/1 overload", L("PAT for the office", "PAT fürs Büro")],
                    ["ip nat inside source static 192.168.2.10 203.0.113.10", L("Static NAT for a server", "Statisches NAT für einen Server")],
                    ["show ip nat translations", L("The translation table", "Die Übersetzungstabelle")],
                ],
            },
            {
                id: "ssh",
                name: "SSH",
                summary: L("Encrypted remote access with a local user; Telnet off.", "Verschlüsselter Fernzugriff mit lokalem Benutzer; Telnet aus."),
                syntax: "ip domain-name <domain>\ncrypto key generate rsa modulus 2048\nusername <name> secret <pw>\nline vty 0 4\n login local\n transport input ssh",
                examples: [
                    ["ip ssh version 2", L("Only the current protocol version", "Nur die aktuelle Protokollversion")],
                    ["ssh -l admin 192.168.1.1", L("Log in from a PC", "Von einem PC aus anmelden")],
                ],
            },
        ],
    },
    {
        id: "pc-tools",
        title: L("PC tools", "PC-Werkzeuge"),
        entries: [
            {
                id: "ipconfig",
                name: "ipconfig",
                summary: L("The PC's address, mask, gateway and DNS server.", "Adresse, Maske, Gateway und DNS-Server des PCs."),
                syntax: "ipconfig [/all | /renew | /release]",
                parts: [["169.254.x.x", L("No DHCP answer: the PC made up an address", "Keine DHCP-Antwort: Der PC hat sich eine Adresse ausgedacht")]],
                examples: [
                    ["ipconfig /all", L("Everything including DNS and MAC", "Alles inklusive DNS und MAC")],
                    ["ipconfig /renew", L("Ask DHCP again", "DHCP neu fragen")],
                ],
            },
            {
                id: "ping",
                name: "ping",
                summary: L("Is the other side reachable? ICMP echo and reply.", "Ist die Gegenseite erreichbar? ICMP Echo und Antwort."),
                syntax: "ping <ip | name>",
                parts: [
                    ["!", L("Router: reply received", "Router: Antwort erhalten")],
                    [".", L("Router: timed out", "Router: Zeitüberschreitung")],
                    ["Destination host unreachable", L("No route or no ARP answer on the way", "Keine Route oder keine ARP-Antwort unterwegs")],
                ],
                examples: [
                    ["ping 192.168.1.1", L("First test: the own gateway", "Erster Test: das eigene Gateway")],
                    ["ping intranet.example", L("Tests DNS and the path at once", "Testet DNS und Weg auf einmal")],
                ],
            },
            {
                id: "tracert",
                name: "tracert / traceroute",
                summary: L("Every router on the way; where it stops is where to look.", "Jeder Router auf dem Weg; wo es aufhört, ist der Fehler."),
                syntax: "tracert <ip>",
                parts: [["traceroute <ip>", L("The same on a router", "Dasselbe auf einem Router")]],
                examples: [["tracert 198.51.100.10", L("Hops to an internet host", "Hops zu einem Internet-Host")]],
            },
            {
                id: "arp",
                name: "arp -a",
                summary: L("The PC's IP-to-MAC table for its own network.", "Die IP-zu-MAC-Tabelle des PCs für das eigene Netz."),
                syntax: "arp -a",
                examples: [["arp -a", L("After a ping to the gateway its MAC shows up", "Nach einem Ping ans Gateway erscheint seine MAC")]],
            },
            {
                id: "nslookup",
                name: "nslookup",
                summary: L("Ask the DNS server for a name.", "Den DNS-Server nach einem Namen fragen."),
                syntax: "nslookup <name>",
                examples: [["nslookup intranet.example", L("Name to address, and which server answered", "Name zur Adresse, und welcher Server geantwortet hat")]],
            },
            {
                id: "curl",
                name: "curl",
                summary: L("Fetch a web page: tests the service, not just the path.", "Eine Webseite abrufen: testet den Dienst, nicht nur den Weg."),
                syntax: "curl http(s)://<host>",
                examples: [["curl https://198.51.100.10", L("HTTPS to an internet server", "HTTPS zu einem Internetserver")]],
            },
        ],
    },
    {
        id: "numbers",
        title: L("Numbers to know", "Zahlen zum Merken"),
        entries: [
            {
                id: "subnet-table",
                name: L("Subnet table", "Subnetz-Tabelle"),
                summary: L("Prefix, mask, block size and usable hosts for the common sizes. The formula counts the usable hosts of a /n.", "Präfix, Maske, Blockgröße und nutzbare Hosts für die üblichen Größen. Die Formel zählt die nutzbaren Hosts eines /n."),
                syntax: "2^(32 − n) − 2",
                parts: [
                    ["/24", L("255.255.255.0, block 256, 254 hosts", "255.255.255.0, Block 256, 254 Hosts")],
                    ["/25", L("255.255.255.128, block 128, 126 hosts", "255.255.255.128, Block 128, 126 Hosts")],
                    ["/26", L("255.255.255.192, block 64, 62 hosts", "255.255.255.192, Block 64, 62 Hosts")],
                    ["/27", L("255.255.255.224, block 32, 30 hosts", "255.255.255.224, Block 32, 30 Hosts")],
                    ["/28", L("255.255.255.240, block 16, 14 hosts", "255.255.255.240, Block 16, 14 Hosts")],
                    ["/29", L("255.255.255.248, block 8, 6 hosts", "255.255.255.248, Block 8, 6 Hosts")],
                    ["/30", L("255.255.255.252, block 4, 2 hosts (point-to-point)", "255.255.255.252, Block 4, 2 Hosts (Punkt-zu-Punkt)")],
                ],
                examples: [["192.168.1.77/27", L("Network .64, broadcast .95. Networks start at multiples of the block size.", "Netz .64, Broadcast .95. Netze beginnen bei Vielfachen der Blockgröße.")]],
            },
            {
                id: "private-ranges",
                name: L("Private ranges", "Private Bereiche"),
                summary: L("Addresses that are not routed on the internet (RFC 1918), plus the special ones.", "Adressen, die im Internet nicht geroutet werden (RFC 1918), plus Sonderfälle."),
                syntax: "10.0.0.0/8   172.16.0.0/12   192.168.0.0/16",
                parts: [
                    ["127.0.0.0/8", L("Loopback, the device itself", "Loopback, das Gerät selbst")],
                    ["169.254.0.0/16", L("Link-local: DHCP failed", "Link-Local: DHCP gescheitert")],
                    ["fe80::/10", L("IPv6 link-local", "IPv6 Link-Local")],
                ],
                examples: [["172.31.255.255", L("Still private: 172.16 to 172.31", "Noch privat: 172.16 bis 172.31")]],
            },
            {
                id: "ipv6-short",
                name: L("IPv6 short forms", "IPv6-Kurzformen"),
                summary: L("Drop leading zeros in each block, and replace one run of zero blocks with `::`.", "Führende Nullen pro Block weglassen und eine Folge von Null-Blöcken durch `::` ersetzen."),
                syntax: "2001:0db8:0000:0000:0000:0000:0000:0001  →  2001:db8::1",
                parts: [
                    ["/64", L("The usual LAN prefix: 64 bits network, 64 bits interface ID", "Das übliche LAN-Präfix: 64 Bit Netz, 64 Bit Interface-ID")],
                    ["2000::/3", L("Global unicast, routed on the internet", "Global Unicast, im Internet geroutet")],
                    ["ff00::/8", L("Multicast (IPv6 has no broadcast)", "Multicast (IPv6 hat keinen Broadcast)")],
                ],
                examples: [
                    ["fe80:0000:0000:0000:0250:79ff:fe66:6800 → fe80::250:79ff:fe66:6800", L("EUI-64 link-local address of MAC 0050.7966.6800", "EUI-64-Link-Local-Adresse der MAC 0050.7966.6800")],
                    ["2001:db8:0:1::/64", L("`::` only once per address", "`::` nur einmal pro Adresse")],
                ],
            },
            {
                id: "ports",
                name: L("Well-known ports", "Bekannte Ports"),
                summary: L("The ports that come up in ACLs and troubleshooting.", "Die Ports, die in ACLs und bei der Fehlersuche auftauchen."),
                syntax: "TCP 20/21 FTP · 22 SSH · 23 Telnet · 25 SMTP · 80 HTTP · 443 HTTPS",
                parts: [
                    ["UDP 53", L("DNS (TCP 53 for big answers)", "DNS (TCP 53 für große Antworten)")],
                    ["UDP 67/68", L("DHCP server / client", "DHCP Server / Client")],
                    ["UDP 69", same("TFTP")],
                    ["UDP 123", L("NTP, time sync", "NTP, Zeitabgleich")],
                    ["UDP 161/162", L("SNMP / SNMP traps", "SNMP / SNMP-Traps")],
                    ["UDP 514", same("Syslog")],
                ],
                examples: [["permit tcp any host 10.0.0.80 eq 443", L("A port in an ACL line", "Ein Port in einer ACL-Zeile")]],
            },
            {
                id: "administrative-distance",
                name: L("Administrative distance", "Administrative Distanz"),
                summary: L("When two sources know the same network, the lower distance wins.", "Wenn zwei Quellen dasselbe Netz kennen, gewinnt die kleinere Distanz."),
                syntax: "connected 0 · static 1 · eBGP 20 · EIGRP 90 · OSPF 110 · RIP 120",
                examples: [["ip route 10.0.0.0 255.0.0.0 10.0.13.3 130", L("Static backup that only takes over when OSPF loses the route", "Statisches Backup, das nur übernimmt, wenn OSPF die Route verliert")]],
            },
        ],
    },
];
