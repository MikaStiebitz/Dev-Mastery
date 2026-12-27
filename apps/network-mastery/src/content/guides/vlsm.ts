import type { Guide } from "@mastery/app/guide";

export const vlsmGuide: Guide = {
    slug: "vlsm-subnetting-tutorial",
    title: "VLSM tutorial: subnetting with different sized subnets, step by step",
    description:
        "Learn VLSM step by step: sort the needs, pick the smallest subnet that fits, place each on its boundary. Includes a worked example for one /24 block.",
    levelId: "vlsm-plan",
    intro: [
        "**VLSM (variable length subnet masks) means giving every subnet the size it needs instead of splitting a network into equal parts.** A department with 60 computers gets a /26, a link between two routers gets a /30, and nothing is wasted.",
        "The method has three steps and works the same for any block: sort the needs from largest to smallest, find the smallest subnet that fits each one, and place them one after another. This guide shows each step with a full example you can follow with a calculator.",
    ],
    sections: [
        {
            id: "sizes",
            heading: "Step 0: how big is a subnet?",
            blocks: [
                {
                    kind: "p",
                    text: "A subnet with prefix length `/p` has `2^(32−p)` addresses. The first one is the **network address** and the last one is the **broadcast address**, so a host cannot use them: usable hosts = `2^(32−p) − 2`.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `Prefix   Addresses   Usable hosts   Subnet mask
/24      256         254            255.255.255.0
/25      128         126            255.255.255.128
/26      64          62             255.255.255.192
/27      32          30             255.255.255.224
/28      16          14             255.255.255.240
/29      8           6              255.255.255.248
/30      4           2              255.255.255.252`,
                },
                {
                    kind: "p",
                    text: "A link between two routers needs exactly two addresses, so a `/30` (2 usable hosts) is the classic choice. Modern devices also support `/31` for such links (RFC 3021), which has no network and broadcast address and uses both addresses.",
                },
            ],
        },
        {
            id: "method",
            heading: "The three steps",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "**Sort** the needs from the largest to the smallest.",
                        "**Choose** for each the smallest subnet with enough usable hosts. For 60 hosts: /26 has 62, so /26; /27 would only have 30.",
                        "**Place** each one at the next free address. Because you started with the largest, that address is always a multiple of the subnet's size, which is what a valid subnet boundary needs.",
                    ],
                },
                {
                    kind: "tip",
                    text: "Count hosts with room to grow, and remember the router interface and any gateway also use an address. 60 PCs plus a gateway is 61 addresses, still a /26.",
                },
            ],
        },
        {
            id: "example",
            heading: "Worked example: one /24, five subnets",
            blocks: [
                {
                    kind: "p",
                    text: "You get `10.10.0.0/24` and need: servers (60 hosts), office (28 hosts), printers and phones (12 hosts), and two router links (2 hosts each).",
                },
                {
                    kind: "p",
                    text: "Sorted, with the smallest subnet that fits: 60 hosts → /26 (62 usable). 28 hosts → /27 (30). 12 hosts → /28 (14). Two links → /30 each (2).",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `Need       Subnet           Usable range                 Broadcast
Servers    10.10.0.0/26     10.10.0.1  - 10.10.0.62      10.10.0.63
Office     10.10.0.64/27    10.10.0.65 - 10.10.0.94      10.10.0.95
Printers   10.10.0.96/28    10.10.0.97 - 10.10.0.110     10.10.0.111
Link A     10.10.0.112/30   10.10.0.113 - 10.10.0.114    10.10.0.115
Link B     10.10.0.116/30   10.10.0.117 - 10.10.0.118    10.10.0.119
free       10.10.0.120 - 10.10.0.255`,
                },
                {
                    kind: "p",
                    text: "Each subnet starts right after the broadcast address of the previous one: 63 + 1 = 64, 95 + 1 = 96, and so on. Together the five use 120 of 256 addresses. The rest stays free for later subnets, which is the point of VLSM. With equal subnets of a /26 you could only have had four networks, all of them the same size.",
                },
            ],
        },
        {
            id: "largest-first",
            heading: "Why largest first?",
            blocks: [
                {
                    kind: "p",
                    text: "A subnet must start at an address that is a multiple of its own size: a /26 (64 addresses) can start at .0, .64, .128 or .192, but not at .96. If you place subnets in arbitrary order, you have to skip addresses to reach the next valid start, and those gaps are wasted. When you work from the largest to the smallest, each subnet ends exactly where the next valid start is, so there are no gaps between them.",
                },
                {
                    kind: "p",
                    text: "That is also why you check the position of every subnet after you place it: a subnet whose network address is not a multiple of its size is not a valid subnet, and a wrong start is the most common mistake in VLSM exercises.",
                },
            ],
        },
        {
            id: "check",
            heading: "Check your plan",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "Every subnet has at least as many usable hosts as needed.",
                        "No two subnets overlap: each starts after the previous broadcast address.",
                        "Every network address is a multiple of the subnet size in the octet that changes.",
                        "Everything stays inside the block you were given: the last broadcast address is at most the end of the /24.",
                    ],
                },
            ],
        },
    ],
    faq: [
        {
            q: "What does VLSM stand for?",
            a: "Variable length subnet masks. It means the subnets of one network use different prefix lengths, such as /26, /27 and /30 together, so each fits the number of hosts it needs.",
        },
        {
            q: "How many hosts fit in a /26, /27 or /28?",
            a: "A /26 has 62 usable hosts, a /27 has 30 and a /28 has 14. The formula is 2 to the power of (32 minus the prefix), minus 2 for the network and broadcast address.",
        },
        {
            q: "Why do I subtract 2 from the number of addresses?",
            a: "The first address of a subnet names the network and the last one is the broadcast address. Neither can be given to a device, so usable hosts are two fewer than the total.",
        },
        {
            q: "Which subnet do I use for a link between two routers?",
            a: "A /30, which has exactly two usable addresses. A /31 also works on devices that support it, because it needs no network and broadcast address.",
        },
        {
            q: "Do I have to start with the largest subnet?",
            a: "It is the easiest way to avoid gaps and invalid boundaries, so you should in exercises and exams. In real networks you also reserve space for growth, but the placement rule stays the same.",
        },
    ],
    related: ["wildcard-mask-explained", "extended-acl-explained"],
    updated: "2026-12-27",
};
