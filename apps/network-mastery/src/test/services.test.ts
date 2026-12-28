/** IPv6, link bundles, gateway redundancy, snooping, AAA, monitoring, zone firewall and tunnels. */
import { describe, expect, it } from "vitest";

import { newSession, promptOf, runTerminal } from "~/lib/net/cli";
import { parseIp } from "~/lib/net/ip";
import { analyze6, roundTrip6 } from "~/lib/net/ipv6net";
import { buildNetwork, cloud, link, pc, router, server, switch2 } from "~/lib/net/scenario";
import { analyze, canConnect, canPing } from "~/lib/net/sim";
import type { Network } from "~/lib/net/network";

/** A console that stays open: returns what the last lines printed. */
function console_(network: Network, device: string) {
    const session = newSession(network, device);
    const run = (...lines: string[]) => lines.flatMap(line => runTerminal(network, session, line)).join("\n");
    return { run, session };
}
const config = (network: Network, device: string, ...lines: string[]) =>
    console_(network, device).run("enable", "configure terminal", ...lines, "end");
const show = (network: Network, device: string, command: string) => console_(network, device).run("enable", command);
const address = (network: Network, host: string) => analyze(network).hostAddresses.get(host);

/* ── IPv6 ─────────────────────────────────────────────────────────────────────────────────── */

function six() {
    return buildNetwork({
        topology: {
            devices: [router("R1", 30, 20), router("R2", 70, 20), pc("PC1", 10, 50), server("SRV", 90, 50)],
            links: [
                link("R1", "g0/0", "PC1", "eth0"),
                link("R1", "g0/1", "R2", "g0/1"),
                link("R2", "g0/0", "SRV", "eth0"),
            ],
        },
        config: {
            R1: ["interface g0/0", "no shutdown", "interface g0/1", "no shutdown"],
            R2: ["interface g0/0", "no shutdown", "interface g0/1", "no shutdown"],
        },
        hosts: { SRV: { ipv6: "2001:db8:2::80/64", gateway6: "fe80::2", services: ["http"] } },
    });
}

function addressSix(network: Network) {
    config(
        network,
        "R1",
        "ipv6 unicast-routing",
        "int g0/0",
        "ipv6 address 2001:db8:1::1/64",
        "ipv6 address fe80::1 link-local",
        "int g0/1",
        "ipv6 address 2001:db8:12::1/64",
        "ipv6 address fe80::1 link-local",
    );
    config(
        network,
        "R2",
        "ipv6 unicast-routing",
        "int g0/0",
        "ipv6 address 2001:db8:2::2/64",
        "ipv6 address fe80::2 link-local",
        "int g0/1",
        "ipv6 address 2001:db8:12::2/64",
        "ipv6 address fe80::2 link-local",
    );
}

describe("IPv6", () => {
    it("addresses interfaces, shows them and configures hosts from router advertisements", () => {
        const network = six();
        addressSix(network);
        expect(show(network, "R1", "show ipv6 interface brief")).toContain(
            "GigabitEthernet0/0     [up/up]\n    FE80::1\n    2001:DB8:1::1",
        );
        const card = analyze6(network).interfaces.find(item => item.device === "PC1")!;
        expect(card.slaac).toBe(true);
        expect(card.gateway).toBe("fe80::1");
        expect(card.addresses[0]!.address).toMatch(/^2001:db8:1:0?:/);
        expect(console_(network, "PC1").run("ipconfig")).toContain("Default Gateway . . . . . . . . . : fe80::1%11");
    });

    it("needs unicast routing before a host can configure itself", () => {
        const network = six();
        config(network, "R1", "int g0/0", "ipv6 address 2001:db8:1::1/64");
        expect(analyze6(network).interfaces.find(item => item.device === "PC1")!.addresses).toEqual([]);
        config(network, "R1", "ipv6 unicast-routing");
        expect(analyze6(network).interfaces.find(item => item.device === "PC1")!.addresses).toHaveLength(1);
    });

    it("routes there and back with static routes", () => {
        const network = six();
        addressSix(network);
        config(network, "R1", "ipv6 route 2001:db8:2::/64 2001:db8:12::2");
        // Only the way there: the answer has no route back.
        expect(roundTrip6(network, "PC1", "2001:db8:2::80").ok).toBe(false);
        config(network, "R2", "ipv6 route 2001:db8:1::/64 g0/1 fe80::1");
        expect(roundTrip6(network, "PC1", "2001:db8:2::80").ok).toBe(true);
        expect(console_(network, "PC1").run("ping 2001:db8:2::80")).toContain("Received = 4");
        expect(console_(network, "PC1").run("tracert 2001:db8:2::80")).toContain("2001:db8:2::80");
        expect(console_(network, "PC1").run("curl http://[2001:db8:2::80]")).toContain("200 OK");
        expect(show(network, "R1", "show ipv6 route")).toContain("S   2001:DB8:2::/64 [1/0]\n     via 2001:DB8:12::2");
        expect(show(network, "R1", "ping 2001:db8:2::80")).toContain("Success rate is 100 percent");
    });

    it("rejects what a router rejects", () => {
        const network = six();
        addressSix(network);
        expect(config(network, "R1", "ipv6 route 2001:db8:2::/64 fe80::2")).toContain(
            "% Interface has to be specified",
        );
        expect(config(network, "R1", "int g0/2", "ipv6 address 2001:db8:1::5/64")).toContain(
            "overlaps with GigabitEthernet0/0",
        );
        expect(config(network, "R1", "int g0/0", "ipv6 address 2001:db8::1")).toContain("% Invalid input");
        expect(config(network, "R1", "int g0/0", "ipv6 address 2001:db8:5::1/48 eui-64")).toContain("must be 64");
        const running = show(network, "R1", "show running-config");
        expect(running).toContain("ipv6 unicast-routing");
        expect(running).toContain(" ipv6 address 2001:DB8:1::1/64\n ipv6 address FE80::1 link-local");
    });

    it("builds an EUI-64 address from the MAC", () => {
        const network = six();
        config(network, "R1", "int g0/0", "ipv6 address 2001:db8:1::/64 eui-64");
        const own = analyze6(network).interfaces.find(item => item.device === "R1")!;
        expect(own.addresses[0]!.address.startsWith("2001:db8:1:")).toBe(true);
        expect(own.addresses[0]!.address.split(":").slice(-4).join(":")).toBe(own.linkLocal.split("::")[1]);
    });
});

/* ── Link bundles ─────────────────────────────────────────────────────────────────────────── */

function twoSwitches() {
    return buildNetwork({
        topology: {
            devices: [switch2("SW1", 30, 20), switch2("SW2", 70, 20), pc("PC1", 30, 50), pc("PC2", 70, 50)],
            links: [
                link("SW1", "g0/1", "SW2", "g0/1"),
                link("SW1", "g0/2", "SW2", "g0/2"),
                link("SW1", "fa0/1", "PC1", "eth0"),
                link("SW2", "fa0/1", "PC2", "eth0"),
            ],
        },
        config: {
            SW1: ["interface fa0/1", "switchport mode access", "switchport access vlan 10"],
            SW2: ["interface fa0/1", "switchport mode access", "switchport access vlan 10"],
        },
        hosts: { PC1: { ip: "10.0.0.1/24" }, PC2: { ip: "10.0.0.2/24" } },
    });
}
const bundle = (network: Network, sw: string) => analyze(network).bundles.get(`${sw}|Port-channel1`);
const flags = (network: Network, sw: string) =>
    bundle(network, sw)
        ?.members.map(member => member.flag)
        .join("");

describe("link bundles", () => {
    const join = (network: Network, sw: string, mode: string) =>
        config(network, sw, "interface range g0/1 - 2", `channel-group 1 mode ${mode}`);

    it.each([
        ["active", "active", true],
        ["active", "passive", true],
        ["passive", "passive", false],
        ["desirable", "auto", true],
        ["auto", "auto", false],
        ["on", "on", true],
        ["on", "active", false],
        ["active", "desirable", false],
    ])("%s against %s forms a bundle: %s", (a, b, forms) => {
        const network = twoSwitches();
        join(network, "SW1", a);
        join(network, "SW2", b);
        expect(Boolean(bundle(network, "SW1")?.up && bundle(network, "SW2")?.up)).toBe(forms);
    });

    it("carries traffic over the port channel and survives a lost link", () => {
        const network = twoSwitches();
        join(network, "SW1", "active");
        join(network, "SW2", "active");
        expect(config(network, "SW1", "interface port-channel 1", "switchport mode trunk")).not.toContain("% Invalid");
        config(network, "SW2", "int po1", "switchport mode trunk");
        expect(flags(network, "SW1")).toBe("PP");
        expect(canPing(network, "PC1", "PC2")).toBe(true);
        const summary = show(network, "SW1", "show etherchannel summary");
        expect(summary).toContain("Po1(SU)");
        expect(summary).toContain("Gi0/1(P)    Gi0/2(P)");
        expect(show(network, "SW1", "show interfaces trunk")).toContain("Po1");
        expect(show(network, "SW1", "show interfaces trunk")).not.toContain("Gi0/1");
        // One logical link: spanning tree blocks neither cable.
        expect(show(network, "SW2", "show spanning-tree vlan 10")).not.toContain("BLK");
        config(network, "SW1", "interface g0/1", "shutdown");
        expect(flags(network, "SW1")).toBe("DP");
        expect(canPing(network, "PC1", "PC2")).toBe(true);
    });

    it("suspends a member whose settings differ from the port channel", () => {
        const network = twoSwitches();
        join(network, "SW1", "active");
        join(network, "SW2", "active");
        config(network, "SW1", "interface g0/2", "switchport mode access", "switchport access vlan 10");
        expect(flags(network, "SW1")).toBe("Ps");
    });

    it("err-disables a static bundle against a port that is not one", () => {
        const network = twoSwitches();
        join(network, "SW1", "on");
        expect(analyze(network).ports.get("SW1|GigabitEthernet0/1")?.state).toBe("err-disabled");
    });

    it("keeps the two protocols out of one group", () => {
        const network = twoSwitches();
        const out = config(
            network,
            "SW1",
            "int g0/1",
            "channel-group 1 mode active",
            "int g0/2",
            "channel-group 1 mode desirable",
        );
        expect(out).toContain("different protocol");
        expect(show(network, "SW1", "show running-config")).toContain("interface Port-channel1");
    });
});

/* ── Gateway redundancy ───────────────────────────────────────────────────────────────────── */

function redundant() {
    return buildNetwork({
        topology: {
            devices: [
                router("R1", 30, 20),
                router("R2", 70, 20),
                switch2("SW1", 50, 35),
                pc("PC1", 40, 50),
                router("CORE", 50, 5),
                server("SRV", 80, 5),
            ],
            links: [
                link("R1", "g0/0", "SW1", "g0/1"),
                link("R2", "g0/0", "SW1", "g0/2"),
                link("SW1", "fa0/1", "PC1", "eth0"),
                link("R1", "g0/1", "CORE", "g0/0"),
                link("R2", "g0/1", "CORE", "g0/1"),
                link("CORE", "g0/2", "SRV", "eth0"),
            ],
        },
        config: {
            R1: [
                "int g0/0",
                "ip address 192.168.1.2 255.255.255.0",
                "no shut",
                "int g0/1",
                "ip address 10.0.1.1 255.255.255.252",
                "no shut",
                "router ospf 1",
                "network 0.0.0.0 255.255.255.255 area 0",
            ],
            R2: [
                "int g0/0",
                "ip address 192.168.1.3 255.255.255.0",
                "no shut",
                "int g0/1",
                "ip address 10.0.2.1 255.255.255.252",
                "no shut",
                "router ospf 1",
                "network 0.0.0.0 255.255.255.255 area 0",
            ],
            CORE: [
                "int g0/0",
                "ip address 10.0.1.2 255.255.255.252",
                "no shut",
                "int g0/1",
                "ip address 10.0.2.2 255.255.255.252",
                "no shut",
                "int g0/2",
                "ip address 172.16.0.1 255.255.255.0",
                "no shut",
                "router ospf 1",
                "network 0.0.0.0 255.255.255.255 area 0",
            ],
        },
        hosts: {
            PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" },
            SRV: { ip: "172.16.0.10/24", gateway: "172.16.0.1" },
        },
    });
}
const state = (network: Network, device: string) =>
    analyze(network).gateways[0]?.members.find(member => member.device === device)?.state;

describe("gateway redundancy", () => {
    it("answers for the virtual address and fails over (HSRP)", () => {
        const network = redundant();
        expect(canPing(network, "PC1", "SRV")).toBe(false);
        const out = config(
            network,
            "R1",
            "int g0/0",
            "standby 1 ip 192.168.1.1",
            "standby 1 priority 150",
            "standby 1 preempt",
        );
        expect(out).toContain("%HSRP-5-STATECHANGE: GigabitEthernet0/0 Grp 1 state Init -> Active");
        config(network, "R2", "int g0/0", "standby 1 ip 192.168.1.1");
        expect([state(network, "R1"), state(network, "R2")]).toEqual(["Active", "Standby"]);
        expect(canPing(network, "PC1", "SRV")).toBe(true);
        expect(show(network, "R1", "show standby brief")).toContain(
            "Gi0/0       1    150 P Active  local           192.168.1.3     192.168.1.1",
        );
        config(network, "R1", "int g0/0", "shutdown");
        expect(state(network, "R2")).toBe("Active");
        expect(canPing(network, "PC1", "SRV")).toBe(true);
        config(network, "R1", "int g0/0", "no shutdown");
        expect(state(network, "R1")).toBe("Active");
    });

    it("keeps the holder without preemption", () => {
        const network = redundant();
        config(network, "R2", "int g0/0", "standby 1 ip 192.168.1.1");
        config(network, "R1", "int g0/0", "standby 1 ip 192.168.1.1", "standby 1 priority 150");
        expect([state(network, "R1"), state(network, "R2")]).toEqual(["Standby", "Active"]);
        config(network, "R1", "int g0/0", "standby 1 preempt");
        expect([state(network, "R1"), state(network, "R2")]).toEqual(["Active", "Standby"]);
    });

    it("preempts by default with VRRP", () => {
        const network = redundant();
        config(network, "R2", "int g0/0", "vrrp 10 ip 192.168.1.1");
        config(network, "R1", "int g0/0", "vrrp 10 ip 192.168.1.1", "vrrp 10 priority 150");
        expect([state(network, "R1"), state(network, "R2")]).toEqual(["Master", "Backup"]);
        expect(analyze(network).gateways[0]!.mac).toBe("0000.5e00.010a");
        expect(show(network, "R1", "show vrrp brief")).toContain("Master");
        expect(canPing(network, "PC1", "SRV")).toBe(true);
        expect(console_(network, "PC1").run("ping 192.168.1.1")).toContain("Received = 4");
    });

    it("warns about an address outside the subnet and refuses the interface's own (HSRP)", () => {
        const network = redundant();
        expect(config(network, "R1", "int g0/0", "standby 1 ip 192.168.9.1")).toContain("not within a subnet");
        expect(analyze(network).gateways).toEqual([]);
        expect(config(network, "R1", "int g0/0", "standby 1 ip 192.168.1.2")).toContain("cannot equal");
        expect(config(network, "R1", "int g0/0", "vrrp 1 priority 255")).toContain("% Invalid input");
    });
});

/* ── DHCP snooping and ARP inspection ─────────────────────────────────────────────────────── */

function access() {
    return buildNetwork({
        topology: {
            devices: [
                router("R1", 50, 10),
                switch2("SW1", 50, 30),
                pc("PC1", 20, 50),
                pc("PC2", 50, 50),
                pc("EVE", 80, 50),
            ],
            links: [
                link("R1", "g0/0", "SW1", "g0/1"),
                link("SW1", "fa0/1", "PC1", "eth0"),
                link("SW1", "fa0/2", "PC2", "eth0"),
                link("SW1", "fa0/24", "EVE", "eth0"),
            ],
        },
        config: {
            R1: [
                "ip dhcp excluded-address 192.168.10.1",
                "ip dhcp pool LAN",
                "network 192.168.10.0 255.255.255.0",
                "default-router 192.168.10.1",
                "int g0/0",
                "ip address 192.168.10.1 255.255.255.0",
                "no shut",
            ],
            SW1: [
                "vlan 10",
                "interface range fa0/1 - 2, fa0/24, g0/1",
                "switchport mode access",
                "switchport access vlan 10",
            ],
        },
        hosts: {
            PC1: { dhcp: true },
            PC2: { dhcp: true },
            EVE: {
                ip: "192.168.10.66/24",
                dhcpServer: { network: "192.168.10.0/24", first: "192.168.10.200", gateway: "192.168.10.66" },
            },
        },
    });
}

describe("DHCP snooping", () => {
    const rogue = parseIp("192.168.10.66");

    it("lets the rogue server win until it is switched on", () => {
        const network = access();
        expect(address(network, "PC1")?.gateway).toBe(rogue);
    });

    it("drops offers from untrusted ports and records bindings", () => {
        const network = access();
        config(
            network,
            "SW1",
            "ip dhcp snooping",
            "ip dhcp snooping vlan 10",
            "no ip dhcp snooping information option",
            "int g0/1",
            "ip dhcp snooping trust",
        );
        expect(address(network, "PC1")?.gateway).toBe(parseIp("192.168.10.1"));
        const table = show(network, "SW1", "show ip dhcp snooping binding");
        expect(table).toContain("Total number of bindings: 2");
        expect(table).toContain("FastEthernet0/1");
        expect(show(network, "SW1", "show ip dhcp snooping")).toContain("GigabitEthernet0/1         yes");
    });

    it.each([
        [
            "no trusted port: nobody gets an address",
            ["ip dhcp snooping", "ip dhcp snooping vlan 10", "no ip dhcp snooping information option"],
            undefined,
        ],
        ["only the global switch, no VLAN: nothing is filtered", ["ip dhcp snooping"], "rogue"],
        [
            "trusting the attacker's port too",
            [
                "ip dhcp snooping",
                "ip dhcp snooping vlan 10",
                "no ip dhcp snooping information option",
                "int range g0/1, fa0/24",
                "ip dhcp snooping trust",
            ],
            "rogue",
        ],
        [
            "option 82 left on: the router ignores the request",
            ["ip dhcp snooping", "ip dhcp snooping vlan 10", "int g0/1", "ip dhcp snooping trust"],
            undefined,
        ],
    ])("%s", (_, commands, expected) => {
        const network = access();
        config(network, "SW1", ...commands);
        const lease = address(network, "PC1");
        if (expected === "rogue") expect(lease?.gateway).toBe(rogue);
        else expect(lease?.source).not.toBe("dhcp");
    });

    it("lets a router accept option 82 when told to", () => {
        const network = access();
        config(network, "SW1", "ip dhcp snooping", "ip dhcp snooping vlan 10", "int g0/1", "ip dhcp snooping trust");
        config(network, "R1", "ip dhcp relay information trust-all");
        expect(address(network, "PC1")?.gateway).toBe(parseIp("192.168.10.1"));
    });
});

describe("ARP inspection", () => {
    function spoofed() {
        const network = access();
        network.host("EVE").arpSpoof = parseIp("192.168.10.1")!;
        network.host("EVE").dhcpServer = undefined;
        network.touch();
        config(
            network,
            "SW1",
            "ip dhcp snooping",
            "ip dhcp snooping vlan 10",
            "no ip dhcp snooping information option",
            "int g0/1",
            "ip dhcp snooping trust",
        );
        return network;
    }
    const gatewayMac = (network: Network) => {
        console_(network, "PC1").run("ping 192.168.10.1");
        return network.arp.get("PC1")!.get(parseIp("192.168.10.1")!);
    };

    it("stops forged ARP answers once inspection is on and the uplink trusted", () => {
        const network = spoofed();
        expect(gatewayMac(network)).toBe(network.mac("EVE", "Ethernet0"));
        config(network, "SW1", "ip arp inspection vlan 10", "int g0/1", "ip arp inspection trust");
        network.arp.get("PC1")!.clear();
        expect(gatewayMac(network)).toBe(network.mac("R1", "GigabitEthernet0/0"));
        expect(canPing(network, "PC1", "192.168.10.1")).toBe(true);
        expect(show(network, "SW1", "show ip arp inspection")).toContain("10     Enabled          Active");
        expect(show(network, "SW1", "show ip arp inspection interfaces")).toContain("Gi0/1            Trusted");
    });

    it("cuts off the gateway when the uplink is not trusted", () => {
        const network = spoofed();
        config(network, "SW1", "ip arp inspection vlan 10");
        expect(canPing(network, "PC1", "192.168.10.1")).toBe(false);
    });
});

/* ── Central logins ───────────────────────────────────────────────────────────────────────── */

function login() {
    return buildNetwork({
        topology: {
            devices: [router("R1", 50, 20), switch2("SW1", 50, 35), pc("PC1", 30, 50), server("AUTH", 70, 50)],
            links: [
                link("R1", "g0/0", "SW1", "g0/1"),
                link("SW1", "fa0/1", "PC1", "eth0"),
                link("SW1", "fa0/2", "AUTH", "eth0"),
            ],
        },
        config: {
            R1: [
                "int g0/0",
                "ip address 10.0.0.1 255.255.255.0",
                "no shut",
                "ip domain-name lab.test",
                "crypto key generate rsa modulus 2048",
                "line vty 0 4",
                "transport input ssh",
            ],
        },
        hosts: {
            PC1: { ip: "10.0.0.10/24", gateway: "10.0.0.1" },
            AUTH: {
                ip: "10.0.0.20/24",
                gateway: "10.0.0.1",
                aaa: { type: "tacacs+", key: "s3cret", users: { alice: "wonder" } },
            },
        },
    });
}
function ssh(network: Network, user: string, password: string) {
    const terminal = console_(network, "PC1");
    terminal.run(`ssh -l ${user} 10.0.0.1`, password);
    return Boolean(terminal.session.remote);
}
const aaa = [
    "username rescue secret fallback1",
    "aaa new-model",
    "tacacs server AUTH",
    "address ipv4 10.0.0.20",
    "key s3cret",
    "exit",
    "aaa authentication login default group tacacs+ local",
];

describe("central logins", () => {
    it("checks the server first and the local list only when it is silent", () => {
        const network = login();
        config(network, "R1", ...aaa);
        expect(ssh(network, "alice", "wonder")).toBe(true);
        expect(ssh(network, "alice", "wrong")).toBe(false);
        // The server answered "no such user": the local account is not tried.
        expect(ssh(network, "rescue", "fallback1")).toBe(false);
        expect(show(network, "R1", "test aaa group tacacs+ alice wonder legacy")).toContain(
            "successfully authenticated",
        );
        config(network, "SW1", "int fa0/2", "shutdown");
        expect(ssh(network, "rescue", "fallback1")).toBe(true);
        expect(ssh(network, "alice", "wonder")).toBe(false);
    });

    it("treats a wrong key like no server", () => {
        const network = login();
        config(network, "R1", ...aaa.map(line => (line === "key s3cret" ? "key nope" : line)));
        expect(show(network, "R1", "test aaa group tacacs+ alice wonder legacy")).toContain(
            "No authoritative response",
        );
        expect(ssh(network, "rescue", "fallback1")).toBe(true);
    });

    it("knows the server commands only with new-model", () => {
        const network = login();
        expect(config(network, "R1", "aaa authentication login default local")).toContain("% Invalid input");
        const terminal = console_(network, "R1");
        terminal.run("enable", "conf t", "aaa new-model", "radius server R");
        expect(promptOf(network, terminal.session)).toBe("R1(config-radius-server)#");
        terminal.run("tacacs server T");
        expect(promptOf(network, terminal.session)).toBe("R1(config-server-tacacs)#");
        const running = show(network, "R1", "show running-config");
        expect(running).toContain("aaa new-model");
        expect(running).toContain("radius server R");
    });
});

/* ── Time, logging, monitoring ────────────────────────────────────────────────────────────── */

function managed() {
    return buildNetwork({
        topology: {
            devices: [
                router("R1", 50, 20),
                switch2("SW1", 50, 35),
                pc("ADMIN", 30, 50),
                pc("PC2", 50, 50),
                server("NMS", 70, 50),
            ],
            links: [
                link("R1", "g0/0", "SW1", "g0/1"),
                link("SW1", "fa0/1", "ADMIN", "eth0"),
                link("SW1", "fa0/2", "NMS", "eth0"),
                link("SW1", "fa0/3", "PC2", "eth0"),
            ],
        },
        config: { R1: ["int g0/0", "ip address 10.0.0.1 255.255.255.0", "no shut"] },
        hosts: {
            ADMIN: { ip: "10.0.0.10/24", gateway: "10.0.0.1" },
            PC2: { ip: "10.0.0.11/24", gateway: "10.0.0.1" },
            NMS: { ip: "10.0.0.20/24", gateway: "10.0.0.1", services: ["ntp", "syslog"] },
        },
    });
}

describe("monitoring", () => {
    it("synchronises the clock with a reachable time server only", () => {
        const network = managed();
        config(network, "R1", "ntp server 10.0.0.99");
        expect(show(network, "R1", "show ntp status")).toContain("unsynchronized");
        expect(show(network, "R1", "show clock")).toContain("*10:42");
        config(network, "R1", "ntp server 10.0.0.20");
        expect(show(network, "R1", "show ntp status")).toContain(
            "Clock is synchronized, stratum 3, reference is 10.0.0.20",
        );
        expect(show(network, "R1", "show ntp associations")).toContain("*~10.0.0.20");
        expect(show(network, "R1", "show clock")).not.toContain("*");
    });

    it("sends logs up to the chosen severity", () => {
        const network = managed();
        config(
            network,
            "R1",
            "service timestamps log datetime msec",
            "logging host 10.0.0.20",
            "logging trap warnings",
        );
        const out = show(network, "R1", "show logging");
        expect(out).toContain("Trap logging: level warnings");
        expect(out).toContain("Logging to 10.0.0.20  (udp port 514, audit disabled, link up)");
        expect(show(network, "R1", "show running-config")).toContain("logging trap warnings\nlogging host 10.0.0.20");
        config(network, "R1", "logging trap 3");
        expect(show(network, "R1", "show logging")).toContain("level errors");
        expect(config(network, "R1", "logging trap loud")).toContain("% Invalid input");
    });

    it("answers SNMP only for the right community from an allowed address", () => {
        const network = managed();
        const ask = (host: string, community: string) =>
            console_(network, host).run(`snmpget -v2c -c ${community} 10.0.0.1 sysName.0`);
        expect(ask("ADMIN", "public")).toContain("Timeout");
        config(network, "R1", "access-list 10 permit host 10.0.0.10", "snmp-server community s3en ro 10");
        expect(ask("ADMIN", "s3en")).toBe("SNMPv2-MIB::sysName.0 = STRING: R1");
        expect(ask("ADMIN", "public")).toContain("Timeout");
        expect(ask("PC2", "s3en")).toContain("Timeout");
        expect(show(network, "R1", "show snmp community")).toContain("access-list: 10");
    });
});

/* ── Zone firewall ────────────────────────────────────────────────────────────────────────── */

function edge() {
    return buildNetwork({
        topology: {
            devices: [
                router("FW", 50, 25),
                pc("PC1", 15, 25),
                server("WEB", 50, 50),
                router("ISP", 75, 25),
                cloud("NET", 95, 25),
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
                "int g0/0",
                "ip address 10.1.1.1 255.255.255.0",
                "no shut",
                "int g0/1",
                "ip address 203.0.113.2 255.255.255.252",
                "no shut",
                "int g0/2",
                "ip address 10.1.2.1 255.255.255.0",
                "no shut",
                "ip route 0.0.0.0 0.0.0.0 203.0.113.1",
            ],
            ISP: [
                "int g0/0",
                "ip address 203.0.113.1 255.255.255.252",
                "no shut",
                "int g0/1",
                "ip address 198.51.100.1 255.255.255.0",
                "no shut",
                "ip route 10.1.0.0 255.255.0.0 203.0.113.2",
            ],
        },
        hosts: {
            PC1: { ip: "10.1.1.10/24", gateway: "10.1.1.1" },
            WEB: { ip: "10.1.2.10/24", gateway: "10.1.2.1", services: ["http", "https", "ssh"] },
            NET: { ip: "198.51.100.10/24", gateway: "198.51.100.1", services: ["http"] },
        },
    });
}
const zones = [
    "zone security INSIDE",
    "zone security OUTSIDE",
    "int g0/0",
    "zone-member security INSIDE",
    "int g0/1",
    "zone-member security OUTSIDE",
    "class-map type inspect match-any OFFICE",
    "match protocol http",
    "match protocol icmp",
    "policy-map type inspect OUT",
    "class type inspect OFFICE",
    "inspect",
    "zone-pair security IN-OUT source INSIDE destination OUTSIDE",
    "service-policy type inspect OUT",
];

describe("zone firewall", () => {
    it("lets the inside out and only the answers back", () => {
        const network = edge();
        expect(canPing(network, "NET", "PC1")).toBe(true);
        config(network, "FW", ...zones);
        expect(canPing(network, "PC1", "NET")).toBe(true);
        expect(canConnect(network, "PC1", "NET", 80)).toBe(true);
        expect(canPing(network, "NET", "PC1")).toBe(false);
        // Unzoned to zoned is dropped as well.
        expect(canPing(network, "PC1", "WEB")).toBe(false);
        expect(show(network, "FW", "show zone-pair security")).toContain(
            "Source-Zone INSIDE  Destination-Zone OUTSIDE",
        );
        expect(show(network, "FW", "show policy-map type inspect zone-pair")).toContain(
            "Class-map: OFFICE (match-any)",
        );
        expect(show(network, "FW", "show zone security")).toContain(
            "zone INSIDE\n  Member Interfaces:\n    GigabitEthernet0/0",
        );
    });

    it("forwards with pass but drops the answers", () => {
        const network = edge();
        config(network, "FW", ...zones.map(line => (line === "inspect" ? "pass" : line)));
        expect(canPing(network, "PC1", "NET")).toBe(false);
    });

    it("needs a policy on the pair, and match-all needs every protocol", () => {
        const network = edge();
        config(network, "FW", ...zones.filter(line => !line.startsWith("service-policy")));
        expect(canPing(network, "PC1", "NET")).toBe(false);
        const strict = edge();
        config(strict, "FW", ...zones.map(line => line.replace("match-any", "match-all")));
        expect(canConnect(strict, "PC1", "NET", 80)).toBe(false);
    });

    it("says what is missing", () => {
        const network = edge();
        expect(config(network, "FW", "int g0/0", "zone-member security NOWHERE")).toContain("does not exist");
        expect(config(network, "FW", "zone-pair security X source A destination B")).toContain("has not been defined");
        expect(config(network, "FW", "policy-map type inspect P", "class type inspect NONE")).toContain(
            "is not defined",
        );
    });
});

/* ── Tunnels ──────────────────────────────────────────────────────────────────────────────── */

function sites() {
    return buildNetwork({
        topology: {
            devices: [
                pc("PC1", 5, 40),
                router("R1", 20, 20),
                router("ISP", 50, 20),
                router("R2", 80, 20),
                pc("PC2", 95, 40),
            ],
            links: [
                link("R1", "g0/0", "PC1", "eth0"),
                link("R1", "g0/1", "ISP", "g0/0"),
                link("ISP", "g0/1", "R2", "g0/1"),
                link("R2", "g0/0", "PC2", "eth0"),
            ],
        },
        config: {
            R1: [
                "int g0/0",
                "ip address 10.1.0.1 255.255.255.0",
                "no shut",
                "int g0/1",
                "ip address 203.0.113.2 255.255.255.252",
                "no shut",
                "ip route 0.0.0.0 0.0.0.0 203.0.113.1",
            ],
            ISP: [
                "int g0/0",
                "ip address 203.0.113.1 255.255.255.252",
                "no shut",
                "int g0/1",
                "ip address 203.0.113.5 255.255.255.252",
                "no shut",
            ],
            R2: [
                "int g0/0",
                "ip address 10.2.0.1 255.255.255.0",
                "no shut",
                "int g0/1",
                "ip address 203.0.113.6 255.255.255.252",
                "no shut",
                "ip route 0.0.0.0 0.0.0.0 203.0.113.5",
            ],
        },
        hosts: { PC1: { ip: "10.1.0.10/24", gateway: "10.1.0.1" }, PC2: { ip: "10.2.0.10/24", gateway: "10.2.0.1" } },
    });
}
const tunnel = (own: string, to: string) => [
    "int tunnel0",
    `ip address ${own} 255.255.255.252`,
    "tunnel source g0/1",
    `tunnel destination ${to}`,
];

describe("tunnels", () => {
    it("joins two sites over a network that does not know their addresses", () => {
        const network = sites();
        config(network, "R1", ...tunnel("10.99.0.1", "203.0.113.6"), "ip route 10.2.0.0 255.255.255.0 10.99.0.2");
        expect(canPing(network, "PC1", "PC2")).toBe(false);
        config(network, "R2", ...tunnel("10.99.0.2", "203.0.113.2"), "ip route 10.1.0.0 255.255.255.0 10.99.0.1");
        expect(canPing(network, "PC1", "PC2")).toBe(true);
        expect(show(network, "R1", "show ip interface brief")).toMatch(/Tunnel0\s+10\.99\.0\.1\s+YES manual up\s+up/);
        expect(show(network, "R1", "show interfaces tunnel0")).toContain(
            "Tunnel source 203.0.113.2 (GigabitEthernet0/1), destination 203.0.113.6",
        );
        expect(show(network, "R1", "show running-config")).toContain(
            " tunnel source GigabitEthernet0/1\n tunnel destination 203.0.113.6",
        );
        const trace = console_(network, "PC1").run("tracert 10.2.0.10");
        expect(trace).not.toContain("203.0.113");
        expect(trace).toContain("10.99.0.2");
    });

    it("carries nothing with a wrong destination, although the interface looks up", () => {
        const network = sites();
        config(network, "R1", ...tunnel("10.99.0.1", "203.0.113.200"));
        config(network, "R2", ...tunnel("10.99.0.2", "203.0.113.2"));
        // Without keepalives a GRE tunnel only checks that there is a route to the far end.
        expect(analyze(network).tunnels.get("R1|Tunnel0")?.up).toBe(true);
        expect(canPing(network, "R1", "10.99.0.2")).toBe(false);
        expect(canPing(network, "R2", "10.99.0.1")).toBe(false);
    });

    it("goes down when the way to the far end leads into the tunnel itself", () => {
        const network = sites();
        config(network, "R1", ...tunnel("10.99.0.1", "203.0.113.6"));
        config(network, "R2", ...tunnel("10.99.0.2", "203.0.113.2"));
        const out = config(network, "R1", "ip route 203.0.113.4 255.255.255.252 10.99.0.2");
        expect(out).toContain("%TUN-5-RECURDOWN: Tunnel0");
    });
});
