import type { Guide } from "@mastery/app/guide";

export const wildcardMaskGuide: Guide = {
    slug: "wildcard-mask-explained",
    title: "Wildcard mask explained: how to calculate it for ACLs and OSPF",
    description:
        "What a wildcard mask is, how to turn a subnet mask into one, how to read 0.0.0.255 or 0.0.3.255, and how ACL and OSPF commands use host, any and ranges.",
    levelId: "wildcards",
    intro: [
        "**A wildcard mask is a subnet mask turned upside down.** Where a subnet mask has a 1 (this bit belongs to the network), a wildcard mask has a 0 (this bit must match). Where the subnet mask has a 0 (a host bit), the wildcard has a 1 (this bit may be anything).",
        "You meet wildcard masks in access lists (ACLs) and in routing protocol commands such as OSPF's `network` statement on IOS-style devices. The examples below use that command line, and the calculation is the same everywhere.",
    ],
    sections: [
        {
            id: "calculate",
            heading: "How to calculate a wildcard mask",
            blocks: [
                {
                    kind: "p",
                    text: "Subtract the subnet mask from `255.255.255.255`, octet by octet. For a /26 network the mask is `255.255.255.192`, so the wildcard is `0.0.0.63`: 255−255 = 0, 255−255 = 0, 255−255 = 0, 255−192 = 63.",
                },
                {
                    kind: "code",
                    lang: "text",
                    caption: "Subnet mask to wildcard mask",
                    code: `  255.255.255.255
- 255.255.255.192   (/26)
= 000.000.000.063   → 0.0.0.63`,
                },
                {
                    kind: "p",
                    text: "You do not need to calculate every time. In the interesting octet the wildcard is always the **block size minus 1**: a /26 has blocks of 64 addresses, so the wildcard is 63; a /28 has 16, so it is 15.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `Prefix   Subnet mask         Wildcard mask   Addresses
/8       255.0.0.0           0.255.255.255   16,777,216
/16      255.255.0.0         0.0.255.255     65,536
/20      255.255.240.0       0.0.15.255      4,096
/22      255.255.252.0       0.0.3.255       1,024
/24      255.255.255.0       0.0.0.255       256
/25      255.255.255.128     0.0.0.127       128
/26      255.255.255.192     0.0.0.63        64
/27      255.255.255.224     0.0.0.31        32
/28      255.255.255.240     0.0.0.15        16
/29      255.255.255.248     0.0.0.7         8
/30      255.255.255.252     0.0.0.3         4
/32      255.255.255.255     0.0.0.0         1`,
                },
            ],
        },
        {
            id: "read",
            heading: "How to read a wildcard mask",
            blocks: [
                {
                    kind: "p",
                    text: "An entry has two parts: an address and a wildcard. Every bit where the wildcard is 0 has to be identical to the address; every bit where it is 1 is ignored. So `192.168.1.0 0.0.0.255` matches every address that starts with 192.168.1: all 256 addresses from `192.168.1.0` to `192.168.1.255`.",
                },
                {
                    kind: "p",
                    text: "The wildcard does not have to end on a full octet. `192.168.8.0 0.0.3.255` lets the last two bits of the third octet and the whole fourth octet vary. The third octet can therefore be 8, 9, 10 or 11, and the range runs from `192.168.8.0` to `192.168.11.255`: 1,024 addresses, the same as `192.168.8.0/22`.",
                },
                {
                    kind: "list",
                    items: [
                        "`0.0.0.0` means all four octets must match exactly: one single address.",
                        "`0.0.0.255` is a whole /24, `0.0.255.255` a whole /16.",
                        "`0.0.15.255` is a /20: the third octet may vary by 15, so `172.16.0.0 0.0.15.255` runs from `172.16.0.0` to `172.16.15.255`.",
                        "`255.255.255.255` means nothing has to match: every address.",
                    ],
                },
                {
                    kind: "tip",
                    text: "To count the addresses a wildcard matches, add 1 to each octet and multiply: `0.0.3.255` gives 1 × 1 × 4 × 256 = 1,024.",
                },
            ],
        },
        {
            id: "host-any",
            heading: "host and any",
            blocks: [
                {
                    kind: "p",
                    text: "Two keywords save you from typing the extreme cases. `host 10.0.0.80` is short for `10.0.0.80 0.0.0.0`, and `any` is short for `0.0.0.0 255.255.255.255`.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `access-list 10 deny   192.168.2.0 0.0.0.255   ! the whole guest network
access-list 10 permit host 192.168.1.10       ! exactly one PC
access-list 10 permit any                     ! everything else`,
                },
                {
                    kind: "p",
                    text: "Lines are checked from top to bottom and the first match wins. Every list ends with an invisible `deny any`, so a list with only deny lines blocks everything.",
                },
            ],
        },
        {
            id: "ospf",
            heading: "Wildcard masks in OSPF",
            blocks: [
                {
                    kind: "p",
                    text: "OSPF's `network` command uses the same wildcard notation to select the interfaces that take part in the protocol: every interface whose address falls into the range is enabled.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `router ospf 1
 network 10.0.12.0 0.0.0.3 area 0      ! only the /30 link
 network 192.168.1.0 0.0.0.255 area 0  ! the whole office LAN`,
                },
                {
                    kind: "p",
                    text: "Here the wildcard picks interfaces. The address is not a route that gets advertised by itself: the network behind the selected interface is what OSPF announces.",
                },
            ],
        },
        {
            id: "tricks",
            heading: "A trick that subnet masks cannot do",
            blocks: [
                {
                    kind: "p",
                    text: "A subnet mask must be a block of ones followed by a block of zeros. A wildcard mask has no such rule, so it can pick out a pattern. `10.0.0.0 0.0.254.255` ignores everything except the lowest bit of the third octet, so it matches only addresses whose third octet is **even**: `10.0.0.x`, `10.0.2.x`, `10.0.4.x` and so on.",
                },
                {
                    kind: "p",
                    text: "This is rarely needed, and it is hard to read, so most networks stick to contiguous wildcards that mirror a subnet. Know that it exists so you are not surprised when you meet one.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is the wildcard mask for /24?",
            a: "`0.0.0.255`. A /24 has the subnet mask `255.255.255.0`, and 255 minus each octet gives 0.0.0.255.",
        },
        {
            q: "What is the difference between a subnet mask and a wildcard mask?",
            a: "They are inverses. A subnet mask marks the network bits with 1, a wildcard mask marks the bits that have to match with 0 and the bits that may vary with 1.",
        },
        {
            q: "What does 0.0.0.0 mean as a wildcard?",
            a: "That every bit must match, so the entry stands for one single address. It is the same as writing `host` in front of the address.",
        },
        {
            q: "How do I find the wildcard for a range such as 192.168.8.0 to 192.168.11.255?",
            a: "The range has 4 networks of 256 addresses in the third octet, so the block size in that octet is 4 and the wildcard is 4−1 = 3 there. The answer is `192.168.8.0 0.0.3.255`. The start must be a multiple of the block size: 8 is a multiple of 4.",
        },
        {
            q: "Do I use a wildcard mask or a subnet mask in an ACL?",
            a: "A wildcard mask in IOS-style access lists and OSPF `network` statements. Some other systems use a subnet mask or slash notation instead, so check what your device expects.",
        },
    ],
    related: ["extended-acl-explained", "vlsm-subnetting-tutorial"],
    updated: "2026-12-27",
};
