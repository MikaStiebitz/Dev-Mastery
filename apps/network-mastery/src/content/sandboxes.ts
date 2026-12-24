import { link, l3switch, pc, router, server, switch2, cloud, type Scenario } from "~/lib/net/scenario";

import { ROLE } from "./roles";
import type { Localized } from "./types";

/** Free-play networks for the lab page and the console demo: nothing graded, everything allowed. */
export interface Sandbox {
    id: string;
    title: Localized;
    text: Localized;
    network: Scenario;
}

/** The smallest useful network: one router and one PC on a cable. The CLI demo in lessons. */
export const CLI_DEMO: Scenario = {
    topology: {
        devices: [router("R1", 20, 10), pc("PC1", 60, 10)],
        links: [link("R1", "g0/0", "PC1", "eth0")],
    },
    hosts: { PC1: { ip: "192.168.1.10/24", gateway: "192.168.1.1" } },
};

export const SANDBOXES: readonly Sandbox[] = [
    {
        id: "office",
        title: { en: "Small office", de: "Kleines Büro" },
        text: {
            en: "One router, one switch, two PCs and a server. The router is blank: give it an address, then ping across.",
            de: "Ein Router, ein Switch, zwei PCs und ein Server. Der Router ist leer: gib ihm eine Adresse, dann ping quer durchs Netz.",
        },
        network: {
            topology: {
                devices: [
                    router("R1", 50, 6),
                    switch2("SW1", 50, 26),
                    pc("PC1", 22, 46),
                    pc("PC2", 50, 46),
                    server("SRV1", 78, 46, ROLE.web),
                ],
                links: [
                    link("R1", "g0/0", "SW1", "g0/1"),
                    link("SW1", "fa0/1", "PC1", "eth0"),
                    link("SW1", "fa0/2", "PC2", "eth0"),
                    link("SW1", "fa0/3", "SRV1", "eth0"),
                ],
            },
            hosts: {
                PC1: { ip: "192.168.10.11/24", gateway: "192.168.10.1" },
                PC2: { ip: "192.168.10.12/24", gateway: "192.168.10.1" },
                SRV1: { ip: "192.168.10.80/24", gateway: "192.168.10.1", services: ["http", "https"] },
            },
        },
    },
    {
        id: "campus",
        title: { en: "Campus switches", de: "Campus-Switches" },
        text: {
            en: "Three switches in a triangle, a layer-3 switch on top and PCs in two departments. Try VLANs, trunks and spanning tree.",
            de: "Drei Switches im Dreieck, ein Layer-3-Switch obendrauf und PCs aus zwei Abteilungen. Probier VLANs, Trunks und Spanning Tree.",
        },
        network: {
            topology: {
                devices: [
                    l3switch("CORE", 50, 4),
                    switch2("SW1", 25, 24),
                    switch2("SW2", 75, 24),
                    pc("PC1", 12, 46, ROLE.sales),
                    pc("PC2", 38, 46, ROLE.tech),
                    pc("PC3", 62, 46, ROLE.sales),
                    pc("PC4", 88, 46, ROLE.tech),
                ],
                links: [
                    link("CORE", "g0/1", "SW1", "g0/1"),
                    link("CORE", "g0/2", "SW2", "g0/1"),
                    link("SW1", "g0/2", "SW2", "g0/2"),
                    link("SW1", "fa0/1", "PC1", "eth0"),
                    link("SW1", "fa0/2", "PC2", "eth0"),
                    link("SW2", "fa0/1", "PC3", "eth0"),
                    link("SW2", "fa0/2", "PC4", "eth0"),
                ],
            },
            hosts: {
                PC1: { ip: "10.10.10.11/24", gateway: "10.10.10.1" },
                PC2: { ip: "10.10.20.12/24", gateway: "10.10.20.1" },
                PC3: { ip: "10.10.10.13/24", gateway: "10.10.10.1" },
                PC4: { ip: "10.10.20.14/24", gateway: "10.10.20.1" },
            },
        },
    },
    {
        id: "wan",
        title: { en: "Three sites", de: "Drei Standorte" },
        text: {
            en: "Three routers in a ring, each with its own LAN. Route between them with static routes or OSPF.",
            de: "Drei Router im Ring, jeder mit eigenem LAN. Verbinde sie mit statischen Routen oder OSPF.",
        },
        network: {
            topology: {
                devices: [
                    router("R1", 50, 6),
                    router("R2", 22, 32),
                    router("R3", 78, 32),
                    pc("PC1", 50, -14),
                    pc("PC2", 8, 52),
                    pc("PC3", 92, 52),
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
            hosts: {
                PC1: { ip: "10.1.0.10/24", gateway: "10.1.0.1" },
                PC2: { ip: "10.2.0.10/24", gateway: "10.2.0.1" },
                PC3: { ip: "10.3.0.10/24", gateway: "10.3.0.1" },
            },
        },
    },
    {
        id: "edge",
        title: { en: "Internet edge", de: "Internet-Anschluss" },
        text: {
            en: "An office behind one public address. Set up DHCP, NAT and an ACL; the provider's DNS and web server wait outside.",
            de: "Ein Büro hinter einer öffentlichen Adresse. Richte DHCP, NAT und eine ACL ein; DNS und Webserver des Providers warten draußen.",
        },
        network: {
            topology: {
                devices: [
                    cloud("NET", 50, -14, ROLE.internet),
                    router("EDGE", 50, 8),
                    switch2("SW1", 50, 28),
                    pc("PC1", 28, 48),
                    pc("PC2", 72, 48),
                ],
                links: [
                    link("EDGE", "g0/1", "NET", "eth0"),
                    link("EDGE", "g0/0", "SW1", "g0/1"),
                    link("SW1", "fa0/1", "PC1", "eth0"),
                    link("SW1", "fa0/2", "PC2", "eth0"),
                ],
            },
            config: {
                EDGE: ["interface g0/1", "ip address 203.0.113.2 255.255.255.252", "no shutdown", "exit", "ip route 0.0.0.0 0.0.0.0 203.0.113.1"],
            },
            hosts: {
                NET: {
                    ip: "203.0.113.1/30",
                    services: ["http", "https", "dns"],
                    records: { "example.net": "203.0.113.1", "www.example.net": "203.0.113.1" },
                    hostname: "provider",
                },
                PC1: { dhcp: true },
                PC2: { dhcp: true },
            },
        },
    },
];
