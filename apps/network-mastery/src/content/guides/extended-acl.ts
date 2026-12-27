import type { Guide } from "@mastery/app/guide";

export const extendedAclGuide: Guide = {
    slug: "extended-acl-explained",
    title: "Extended ACL explained: syntax, examples and where to place it",
    description:
        "How extended access lists work: standard vs extended, the permit and deny syntax with protocol and ports, named ACLs, order, the implicit deny and placement.",
    levelId: "extended-acl",
    intro: [
        '**An extended ACL is an access list that can look at more than the source address.** It matches the protocol (IP, TCP, UDP, ICMP), the source, the destination and the port numbers, so you can say "the office may open the web server on port 80 and 443, and nothing else".',
        "A standard ACL only sees the source address. That is why extended ACLs are what you use for real filtering. The commands below are IOS-style, which most network devices and certification courses use; the ideas carry over to other systems.",
    ],
    sections: [
        {
            id: "standard-vs-extended",
            heading: "Standard vs extended ACLs",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "**Standard** ACLs (numbers 1–99) match the **source address** only. Place them close to the **destination**, because they cannot tell different destinations apart.",
                        "**Extended** ACLs (numbers 100–199) match **protocol, source, destination and ports**. Place them close to the **source**, so unwanted traffic is dropped before it crosses the network.",
                        "Both can have a **name** instead of a number: `ip access-list standard NAME` or `ip access-list extended NAME`. Names are easier to read and let you edit single lines.",
                    ],
                },
                {
                    kind: "p",
                    text: "Higher number ranges exist as well (1300–1999 for standard and 2000–2699 for extended); they behave the same way.",
                },
            ],
        },
        {
            id: "syntax",
            heading: "The syntax of an extended ACL line",
            blocks: [
                {
                    kind: "code",
                    lang: "text",
                    code: `permit|deny  protocol  source  source-wildcard  [port]  destination  destination-wildcard  [port]

permit tcp 192.168.1.0 0.0.0.255 host 10.0.0.80 eq 80`,
                },
                {
                    kind: "p",
                    text: "Read the example left to right: permit TCP traffic from the network `192.168.1.0` (wildcard `0.0.0.255`, so the whole /24) to the single host `10.0.0.80`, where the destination port is equal to 80. The source port is left out, because a client picks a random one.",
                },
                {
                    kind: "list",
                    items: [
                        "**Protocol:** `ip` (any IP traffic), `tcp`, `udp` or `icmp`. Ports are only possible with `tcp` and `udp`.",
                        "**Addresses:** an address with a wildcard mask, `host a.b.c.d` for one device or `any` for everything.",
                        "**Ports:** `eq 80` (equal), `gt 1023` (greater than), `lt` (less than), `range 20 21`, or `neq`. Well-known names such as `www` and `ssh` work too.",
                    ],
                },
                {
                    kind: "p",
                    text: "If wildcard masks are new to you, read the wildcard mask guide first: they are the inverse of a subnet mask, so a /24 is `0.0.0.255`.",
                },
            ],
        },
        {
            id: "example",
            heading: "Example: the office may only use the web server",
            blocks: [
                {
                    kind: "p",
                    text: "The office network `192.168.1.0/24` may reach the web server `10.0.0.80` over HTTP and HTTPS only. Everything else to that server is blocked, and the rest of the network stays reachable.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `ip access-list extended WEB-ONLY
 permit tcp 192.168.1.0 0.0.0.255 host 10.0.0.80 eq 80
 permit tcp 192.168.1.0 0.0.0.255 host 10.0.0.80 eq 443
 deny   ip any host 10.0.0.80
 permit ip any any
!
interface g0/0
 ip access-group WEB-ONLY in`,
                },
                {
                    kind: "list",
                    items: [
                        "Lines 1 and 2 let web traffic through.",
                        "The `deny` line blocks everything else, ping and SSH included, **to that one server**.",
                        "The final `permit ip any any` lets all other traffic pass. Without it the invisible `deny any` at the end would drop everything else, including traffic to other servers.",
                        "`ip access-group WEB-ONLY in` attaches the list to the interface that faces the office, in the direction **in**: packets arriving from the office are checked.",
                    ],
                },
            ],
        },
        {
            id: "rules",
            heading: "The rules every ACL follows",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "**Top to bottom, first match wins.** The device stops at the first line that fits the packet. Put specific lines first and general ones last: a `permit ip any any` at the top makes every line under it useless.",
                        "**Implicit deny.** Every ACL ends with a hidden `deny any`. A list that only has deny lines blocks all traffic.",
                        "**One ACL per interface, per direction.** `in` checks packets as they arrive, `out` as they leave. You can have one inbound and one outbound list on the same interface.",
                        "**Traffic the device creates itself** is not filtered by an outbound ACL on that device, so a list does not block the router's own pings or routing updates.",
                    ],
                },
                {
                    kind: "tip",
                    text: "With the old numbered style (`access-list 101 ...` in one line each) you usually can only remove the whole list. Named lists let you edit single lines, so prefer names. Add `remark` lines to say why a rule exists.",
                },
            ],
        },
        {
            id: "check",
            heading: "Check that it works",
            blocks: [
                {
                    kind: "p",
                    text: "`show access-lists` prints every line with a counter of how often it matched. Send some traffic, run the command again, and the counter of the line that handled it should have gone up. A line that never counts either has a mistake or is hidden behind an earlier line.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `R1# show access-lists
Extended IP access list WEB-ONLY
    10 permit tcp 192.168.1.0 0.0.0.255 host 10.0.0.80 eq www (12 matches)
    20 permit tcp 192.168.1.0 0.0.0.255 host 10.0.0.80 eq 443
    30 deny ip any host 10.0.0.80 (4 matches)
    40 permit ip any any`,
                    caption: "Illustrative output; the layout differs between devices",
                },
                {
                    kind: "p",
                    text: "Also test with a traffic type that must be blocked, not only the one that must work. A rule that lets too much through is quiet: nothing breaks, so you only notice it by testing.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is the difference between a standard and an extended ACL?",
            a: "A standard ACL matches only the source address. An extended ACL matches protocol, source, destination and port numbers, so it can allow web traffic to a server and block everything else.",
        },
        {
            q: "Where should I place an extended ACL?",
            a: "Close to the source of the traffic you want to block, so it is dropped early and does not use bandwidth across the network. Standard ACLs go close to the destination.",
        },
        {
            q: "What is the implicit deny?",
            a: "Every ACL ends with an invisible `deny any`. A packet that matches none of your lines is dropped, so an ACL needs at least one `permit` line to let any traffic through.",
        },
        {
            q: "What is the difference between in and out on an ACL?",
            a: "`in` checks packets that arrive on the interface, before the device routes them. `out` checks packets that are about to leave through it, after routing.",
        },
        {
            q: "Can I change one line in a numbered ACL?",
            a: "Not on every device: for numbered lists you often have to delete the whole list and re-enter it. A named ACL can be edited line by line, so use names for anything you will maintain.",
        },
    ],
    related: ["wildcard-mask-explained", "network-device-hardening"],
    updated: "2026-12-27",
};
