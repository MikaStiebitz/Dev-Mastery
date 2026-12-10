import { describe, expect, it } from "vitest";

import { execute, helpFor, completeLine, newSession, runTerminal, promptOf } from "~/lib/net/cli";
import { compressIpv6, formatIp, parseIp, parseIpv6, subnetFacts, wildcardMatch } from "~/lib/net/ip";
import { type5Display, type7Decode, type7Encode } from "~/lib/net/passwords";
import { buildNetwork, link, pc, router, server, switch2, l3switch, cloud } from "~/lib/net/scenario";
import { analyze, canConnect, canPing } from "~/lib/net/sim";
import { runningConfig, showIpRoute, showSpanningTree, showVlanBrief } from "~/lib/net/show";
import type { Network } from "~/lib/net/network";

const ip = (text: string) => parseIp(text)!;

function type(network: Network, device: string, lines: string[]) {
    const session = newSession(network, device);
    const out: string[] = [];
    for (const line of lines) out.push(...runTerminal(network, session, line));
    return { session, out };
}

describe("addresses", () => {
    it("computes subnet facts", () => {
        const facts = subnetFacts(ip("172.16.45.200"), 27);
        expect(formatIp(facts.network)).toBe("172.16.45.192");
        expect(formatIp(facts.broadcast)).toBe("172.16.45.223");
        expect(formatIp(facts.first)).toBe("172.16.45.193");
        expect(facts.hosts).toBe(30);
        expect(formatIp(facts.wildcard)).toBe("0.0.0.31");
        expect(wildcardMatch(ip("10.1.2.3"), ip("10.1.0.0"), ip("0.0.255.255"))).toBe(true);
    });
    it("shortens IPv6 the RFC 5952 way", () => {
        expect(compressIpv6(parseIpv6("2001:0db8:0000:0000:0000:ff00:0042:8329")!)).toBe("2001:db8::ff00:42:8329");
        expect(compressIpv6(parseIpv6("2001:db8:0:1:0:0:0:1")!)).toBe("2001:db8:0:1::1");
        expect(compressIpv6(parseIpv6("fe80::1")!)).toBe("fe80::1");
    });
    it("encodes type 7 reversibly", () => {
        expect(type7Decode(type7Encode("cisco123"))).toBe("cisco123");
        expect(type5Display("x")).toMatch(/^\$1\$/);
    });
});

function lan() {
    return buildNetwork({
        topology: {
            devices: [router("R1", 50, 10), switch2("S1", 50, 30), pc("PC1", 30, 50), pc("PC2", 70, 50)],
            links: [link("R1", "g0/0", "S1", "g0/1"), link("S1", "fa0/1", "PC1", "eth0"), link("S1", "fa0/2", "PC2", "eth0")],
        },
        hosts: {
            PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" },
            PC2: { ip: "192.168.1.11/24", gateway: "192.168.1.1" },
        },
    });
}

describe("the command line", () => {
    it("walks the modes with abbreviations", () => {
        const network = lan();
        const { session, out } = type(network, "R1", ["en", "conf t", "hostname HQ", "int g0/0", "ip add 192.168.1.1 255.255.255.0", "no shut"]);
        expect(promptOf(network, session)).toBe("HQ(config-if)#");
        expect(out.join("\n")).toContain("changed state to up");
        expect(canPing(network, "PC1", "192.168.1.1")).toBe(true);
        expect(canPing(network, "PC1", "PC2")).toBe(true);
    });
    it("reports invalid, ambiguous and incomplete input like IOS", () => {
        const network = lan();
        const session = newSession(network, "R1");
        execute(network, session, "enable");
        expect(execute(network, session, "c")).toEqual(['% Ambiguous command:  "c"']);
        expect(execute(network, session, "show ip")).toEqual(["% Incomplete command."]);
        const bad = execute(network, session, "show ip intrface brief");
        expect(bad[1]).toBe("% Invalid input detected at '^' marker.");
        expect(bad[0]).toBe(`${" ".repeat("R1#show ip ".length)}^`);
        expect(execute(network, session, "foo")[1]).toContain("Unknown command");
    });
    it("helps with ? and completes with Tab", () => {
        const network = lan();
        const session = newSession(network, "R1");
        execute(network, session, "enable");
        expect(helpFor(network, session, "sh")).toEqual(["  show"]);
        expect(helpFor(network, session, "show ip ").join(" ")).toContain("route");
        expect(completeLine(network, session, "conf")).toBe("configure ");
    });
    it("asks for the enable secret", () => {
        const network = lan();
        type(network, "R1", ["en", "conf t", "enable secret class"]);
        const session = newSession(network, "R1");
        runTerminal(network, session, "enable");
        expect(promptOf(network, session)).toBe("Password: ");
        runTerminal(network, session, "wrong");
        runTerminal(network, session, "class");
        expect(promptOf(network, session)).toBe("R1#");
    });
    it("shows type 7 passwords after service password-encryption", () => {
        const network = lan();
        type(network, "R1", ["en", "conf t", "line con 0", "password cisco", "login", "exit", "service password-encryption"]);
        expect(runningConfig(network, "R1").join("\n")).toContain(`password 7 ${type7Encode("cisco")}`);
    });
    it("refuses overlapping and bad addresses", () => {
        const network = lan();
        const { out } = type(network, "R1", ["en", "conf t", "int g0/0", "ip address 192.168.1.0 255.255.255.0", "ip address 10.0.0.1 255.255.255.0", "int g0/1", "ip address 10.0.0.2 255.255.0.0"]);
        expect(out.join("\n")).toContain("Bad mask /24");
        expect(out.join("\n")).toContain("overlaps with GigabitEthernet0/0");
    });
});

describe("switching", () => {
    function vlanLab() {
        return buildNetwork({
            topology: {
                devices: [router("R1", 50, 5), switch2("S1", 30, 25), switch2("S2", 70, 25), pc("A1", 20, 50), pc("B1", 40, 50), pc("A2", 60, 50), pc("B2", 80, 50)],
                links: [
                    link("R1", "g0/0", "S1", "g0/2"),
                    link("S1", "g0/1", "S2", "g0/1"),
                    link("S1", "fa0/1", "A1", "eth0"),
                    link("S1", "fa0/2", "B1", "eth0"),
                    link("S2", "fa0/1", "A2", "eth0"),
                    link("S2", "fa0/2", "B2", "eth0"),
                ],
            },
            hosts: {
                A1: { ip: "10.10.0.11/24", gateway: "10.10.0.1" },
                A2: { ip: "10.10.0.12/24", gateway: "10.10.0.1" },
                B1: { ip: "10.20.0.11/24", gateway: "10.20.0.1" },
                B2: { ip: "10.20.0.12/24", gateway: "10.20.0.1" },
            },
        });
    }
    it("separates VLANs and carries them over a trunk", () => {
        const network = vlanLab();
        for (const sw of ["S1", "S2"]) type(network, sw, ["en", "conf t", "vlan 10", "name SALES", "vlan 20", "name IT", "int fa0/1", "sw mo acc", "sw acc vl 10", "int fa0/2", "switchport mode access", "switchport access vlan 20"]);
        expect(canPing(network, "A1", "A2")).toBe(false); // the link between the switches is an access link in VLAN 1
        type(network, "S1", ["en", "conf t", "int g0/1", "switchport mode trunk"]);
        // S2's port is dynamic auto, so DTP makes it a trunk.
        expect(canPing(network, "A1", "A2")).toBe(true);
        expect(canPing(network, "B1", "B2")).toBe(true);
        expect(canPing(network, "A1", "B1")).toBe(false);
        expect(showVlanBrief(network, "S1").join("\n")).toMatch(/10\s+SALES\s+active\s+Fa0\/1/);
        // Router on a stick.
        type(network, "S1", ["en", "conf t", "int g0/2", "switchport mode trunk"]);
        type(network, "R1", ["en", "conf t", "int g0/0", "no shut", "int g0/0.10", "ip address 10.10.0.1 255.255.255.0", "int g0/0.10", "encapsulation dot1Q 10", "ip address 10.10.0.1 255.255.255.0", "int g0/0.20", "encapsulation dot1q 20", "ip add 10.20.0.1 255.255.255.0"]);
        expect(canPing(network, "A1", "B2")).toBe(true);
    });
    it("elects the root bridge and blocks one port of a triangle", () => {
        const network = buildNetwork({
            topology: {
                devices: [switch2("S1", 50, 5, { mac: "0001.0001.0001" }), switch2("S2", 20, 40, { mac: "0002.0002.0002" }), switch2("S3", 80, 40, { mac: "0003.0003.0003" })],
                links: [link("S1", "g0/1", "S2", "g0/1"), link("S1", "g0/2", "S3", "g0/1"), link("S2", "g0/2", "S3", "g0/2")],
            },
        });
        let stp = analyze(network).stp;
        expect(stp.get("S1")!.get(1)!.isRoot).toBe(true);
        const s3 = stp.get("S3")!.get(1)!;
        expect(s3.ports.find(p => p.port === "GigabitEthernet0/2")!.role).toBe("Altn");
        type(network, "S3", ["en", "conf t", "spanning-tree vlan 1 root primary"]);
        stp = analyze(network).stp;
        expect(stp.get("S3")!.get(1)!.isRoot).toBe(true);
        expect(showSpanningTree(network, "S3").join("\n")).toContain("This bridge is the root");
        expect(stp.get("S2")!.get(1)!.ports.find(p => p.port === "GigabitEthernet0/1")!.state).toBe("BLK");
    });
    it("err-disables a BPDU-guarded port facing a switch", () => {
        const network = buildNetwork({
            topology: { devices: [switch2("S1", 0, 0), switch2("S2", 0, 0)], links: [link("S1", "fa0/1", "S2", "fa0/1")] },
            config: { S1: ["int fa0/1", "spanning-tree bpduguard enable"] },
        });
        expect(analyze(network).ports.get("S1|FastEthernet0/1")!.state).toBe("err-disabled");
    });
    it("needs trunk encapsulation on a layer-3 switch and routes between SVIs", () => {
        const network = buildNetwork({
            topology: {
                devices: [l3switch("D1", 50, 10), pc("A", 30, 40), pc("B", 70, 40)],
                links: [link("D1", "g0/1", "A", "eth0"), link("D1", "g0/2", "B", "eth0")],
            },
            hosts: { A: { ip: "10.1.0.10/24", gateway: "10.1.0.1" }, B: { ip: "10.2.0.10/24", gateway: "10.2.0.1" } },
        });
        const { out } = type(network, "D1", ["en", "conf t", "int g0/3", "switchport mode trunk"]);
        expect(out.join("\n")).toContain("encapsulation is \"Auto\"");
        type(network, "D1", ["en", "conf t", "vlan 10", "vlan 20", "int g0/1", "sw mode access", "sw access vlan 10", "int g0/2", "sw mode access", "sw access vlan 20", "int vlan 10", "ip add 10.1.0.1 255.255.255.0", "int vlan 20", "ip add 10.2.0.1 255.255.255.0"]);
        expect(canPing(network, "A", "B")).toBe(false);
        type(network, "D1", ["en", "conf t", "ip routing"]);
        expect(canPing(network, "A", "B")).toBe(true);
    });
});

function wan() {
    return buildNetwork({
        topology: {
            devices: [router("R1", 20, 20), router("R2", 50, 20), router("R3", 80, 20), pc("PC1", 20, 50), pc("PC3", 80, 50)],
            links: [link("R1", "g0/1", "R2", "g0/1"), link("R2", "g0/2", "R3", "g0/1"), link("R1", "g0/0", "PC1", "eth0"), link("R3", "g0/0", "PC3", "eth0")],
        },
        config: {
            R1: ["int g0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown", "int g0/1", "ip address 10.0.12.1 255.255.255.252", "no shutdown"],
            R2: ["int g0/1", "ip address 10.0.12.2 255.255.255.252", "no shutdown", "int g0/2", "ip address 10.0.23.1 255.255.255.252", "no shutdown"],
            R3: ["int g0/0", "ip address 192.168.3.1 255.255.255.0", "no shutdown", "int g0/1", "ip address 10.0.23.2 255.255.255.252", "no shutdown"],
        },
        hosts: { PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" }, PC3: { ip: "192.168.3.10/24", gateway: "192.168.3.1" } },
    });
}

describe("routing", () => {
    it("needs routes in both directions", () => {
        const network = wan();
        expect(canPing(network, "PC1", "PC3")).toBe(false);
        type(network, "R1", ["en", "conf t", "ip route 0.0.0.0 0.0.0.0 10.0.12.2"]);
        type(network, "R2", ["en", "conf t", "ip route 192.168.1.0 255.255.255.0 10.0.12.1", "ip route 192.168.3.0 255.255.255.0 10.0.23.2"]);
        expect(canPing(network, "PC1", "PC3")).toBe(false);
        type(network, "R3", ["en", "conf t", "ip route 192.168.1.0 255.255.255.0 g0/1"]);
        expect(canPing(network, "PC1", "PC3")).toBe(true);
        const table = showIpRoute(network, "R1").join("\n");
        expect(table).toContain("Gateway of last resort is 10.0.12.2 to network 0.0.0.0");
        expect(table).toContain("S*    0.0.0.0/0 [1/0] via 10.0.12.2");
        expect(table).toContain("C        192.168.1.0/24 is directly connected, GigabitEthernet0/0");
    });
    it("learns routes with OSPF", () => {
        const network = wan();
        for (const r of ["R1", "R2", "R3"]) type(network, r, ["en", "conf t", "router ospf 1", "network 10.0.0.0 0.255.255.255 area 0", "network 192.168.0.0 0.0.255.255 area 0"]);
        expect(canPing(network, "PC1", "PC3")).toBe(true);
        const routes = analyze(network).routes.get("R1")!;
        const learned = routes.find(r => formatIp(r.network) === "192.168.3.0")!;
        expect(learned.code).toBe("O");
        expect(learned.metric).toBe(3);
        expect(analyze(network).neighbors.get("R2")!.length).toBe(2);
        // Passive interface on a transit link breaks the adjacency.
        type(network, "R2", ["en", "conf t", "router ospf 1", "passive-interface g0/2"]);
        expect(canPing(network, "PC1", "PC3")).toBe(false);
    });
    it("traceroutes hop by hop from a PC", () => {
        const network = wan();
        for (const r of ["R1", "R2", "R3"]) type(network, r, ["en", "conf t", "router ospf 1", "network 0.0.0.0 255.255.255.255 area 0"]);
        const { out } = type(network, "PC1", ["tracert 192.168.3.10"]);
        const text = out.join("\n");
        expect(text).toContain("192.168.1.1");
        expect(text).toContain("10.0.12.2");
        expect(text).toContain("10.0.23.2");
        expect(text).toContain("192.168.3.10");
    });
});

describe("services", () => {
    it("hands out DHCP leases locally and through a relay", () => {
        const network = wan();
        for (const r of ["R1", "R2", "R3"]) type(network, r, ["en", "conf t", "router ospf 1", "network 0.0.0.0 255.255.255.255 area 0"]);
        network.host("PC1").dhcp = true;
        network.host("PC3").dhcp = true;
        network.touch();
        type(network, "R1", ["en", "conf t", "ip dhcp excluded-address 192.168.1.1 192.168.1.9", "ip dhcp pool LAN1", "network 192.168.1.0 255.255.255.0", "default-router 192.168.1.1", "ip dhcp pool LAN3", "network 192.168.3.0 /24", "default-router 192.168.3.1"]);
        let analysis = analyze(network);
        expect(formatIp(analysis.hostAddresses.get("PC1")!.ip)).toBe("192.168.1.10");
        expect(analysis.hostAddresses.get("PC3")!.source).toBe("apipa");
        type(network, "R3", ["en", "conf t", "int g0/0", "ip helper-address 10.0.12.1"]);
        analysis = analyze(network);
        expect(formatIp(analysis.hostAddresses.get("PC3")!.ip)).toBe("192.168.3.2");
        expect(canPing(network, "PC3", "PC1")).toBe(true);
    });
    it("filters with standard and extended ACLs", () => {
        const network = wan();
        for (const r of ["R1", "R2", "R3"]) type(network, r, ["en", "conf t", "router ospf 1", "network 0.0.0.0 255.255.255.255 area 0"]);
        network.host("PC3").services = ["http"];
        type(network, "R3", ["en", "conf t", "access-list 10 deny 192.168.1.0 0.0.0.255", "access-list 10 permit any", "int g0/0", "ip access-group 10 out"]);
        expect(canPing(network, "PC1", "PC3")).toBe(false);
        expect(canPing(network, "R2", "PC3")).toBe(true);
        type(network, "R3", ["en", "conf t", "int g0/0", "no ip access-group 10 out", "ip access-list extended WEB", "permit tcp any host 192.168.3.10 eq www", "deny ip any any", "int g0/1", "ip access-group WEB in"]);
        expect(canConnect(network, "PC1", "PC3", 80)).toBe(true);
        expect(canPing(network, "PC1", "PC3")).toBe(false);
    });
    it("translates with PAT and static NAT", () => {
        const network = buildNetwork({
            topology: {
                devices: [router("R1", 30, 20), router("ISP", 70, 20), pc("PC1", 10, 50), pc("PC2", 30, 50), server("WEB", 50, 50), cloud("NET", 90, 50)],
                links: [
                    link("R1", "g0/0", "PC1", "eth0"),
                    link("R1", "g0/2", "WEB", "eth0"),
                    link("R1", "g0/1", "ISP", "g0/0"),
                    link("ISP", "g0/1", "NET", "eth0"),
                ],
            },
            config: {
                R1: ["int g0/0", "ip add 192.168.1.1 255.255.255.0", "no sh", "int g0/2", "ip add 192.168.2.1 255.255.255.0", "no sh", "int g0/1", "ip add 203.0.113.2 255.255.255.252", "no sh", "ip route 0.0.0.0 0.0.0.0 203.0.113.1"],
                ISP: ["int g0/0", "ip add 203.0.113.1 255.255.255.252", "no sh", "int g0/1", "ip add 198.51.100.1 255.255.255.0", "no sh", "ip route 203.0.113.0 255.255.255.0 203.0.113.2"],
            },
            hosts: {
                PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" },
                WEB: { ip: "192.168.2.10/24", gateway: "192.168.2.1", services: ["http"] },
                NET: { ip: "198.51.100.10/24", gateway: "198.51.100.1", services: ["http"] },
            },
        });
        expect(canPing(network, "PC1", "198.51.100.10")).toBe(false);
        type(network, "R1", ["en", "conf t", "access-list 1 permit 192.168.1.0 0.0.0.255", "ip nat inside source list 1 interface g0/1 overload", "int g0/0", "ip nat inside", "int g0/1", "ip nat outside"]);
        expect(canPing(network, "PC1", "198.51.100.10")).toBe(true);
        expect(canConnect(network, "PC1", "198.51.100.10", 80)).toBe(true);
        expect(canConnect(network, "NET", "203.0.113.10", 80)).toBe(false);
        type(network, "R1", ["en", "conf t", "ip nat inside source static 192.168.2.10 203.0.113.10", "int g0/2", "ip nat inside"]);
        expect(canConnect(network, "NET", "203.0.113.10", 80)).toBe(true);
        const { out } = type(network, "PC1", ["ping 198.51.100.10"]);
        expect(out.join("\n")).toContain("Received = 4");
        const r1 = type(network, "R1", ["en", "show ip nat translations"]).out.join("\n");
        expect(r1).toContain("icmp 203.0.113.2");
        expect(r1).toContain("203.0.113.10");
    });
    it("opens SSH only when everything is in place", () => {
        const network = lan();
        type(network, "R1", ["en", "conf t", "int g0/0", "ip add 192.168.1.1 255.255.255.0", "no shut"]);
        expect(canConnect(network, "PC1", "192.168.1.1", 22)).toBe(false);
        const { out } = type(network, "R1", ["en", "conf t", "crypto key generate rsa modulus 2048", "ip domain-name lab.local", "crypto key generate rsa modulus 2048", "username admin secret S3cret!", "line vty 0 4", "login local", "transport input ssh"]);
        expect(out.join("\n")).toContain("Please define a domain-name first");
        expect(canConnect(network, "PC1", "192.168.1.1", 22)).toBe(true);
        expect(canConnect(network, "PC1", "192.168.1.1", 23)).toBe(false);
        const session = newSession(network, "PC1");
        runTerminal(network, session, "ssh -l admin 192.168.1.1");
        expect(promptOf(network, session)).toBe("Password: ");
        runTerminal(network, session, "S3cret!");
        expect(promptOf(network, session)).toBe("R1>");
        expect(runTerminal(network, session, "enable")).toEqual(["% No password set"]);
        runTerminal(network, session, "exit");
        expect(promptOf(network, session)).toBe("C:\\>");
    });
    it("resolves names through DNS", () => {
        const network = lan();
        type(network, "R1", ["en", "conf t", "int g0/0", "ip add 192.168.1.1 255.255.255.0", "no shut"]);
        network.host("PC2").services = ["dns", "http"];
        network.host("PC2").dnsRecords = { "intranet.lab": ip("192.168.1.11") };
        network.host("PC1").dns = ip("192.168.1.11");
        network.touch();
        const { out } = type(network, "PC1", ["nslookup intranet.lab", "curl http://intranet.lab/"]);
        expect(out.join("\n")).toContain("Address:  192.168.1.11");
        expect(out.join("\n")).toContain("200 OK");
    });
});
