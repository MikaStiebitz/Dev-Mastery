/**
 * The Network Mastery levels this Worker stores progress for.
 *
 * A copy of the ids in `apps/network-mastery/src/content`, not an import: the Worker is deployed on
 * its own and bundles nothing from the apps. A parity test in the app
 * (`apps/network-mastery/src/test/worker-catalog.test.ts`) fails the moment the two disagree, so a
 * new level is added here in the same change that adds it to the course.
 *
 * A level the app has and this list lacks is answered in `rejected` and not stored. The client keeps
 * it locally and sends it again, so deploying the Worker after the site loses nothing.
 */
export const NETWORK_COURSES: Readonly<Record<string, readonly string[]>> = {
    beginner: [
        "how-networks-work",
        "layers",
        "layer-match",
        "encapsulation",
        "binary",
        "binary-drill",
        "ipv4-addresses",
        "subnet-basics",
        "ethernet-arp",
        "ports-protocols",
        "well-known-ports",
        "cli-basics",
        "first-console",
        "interface-up",
        "host-config",
        "secure-basics",
        "secure-and-save",
        "ping-traceroute",
        "fix-the-gateway",
        "beginner-quiz",
    ],
    advanced: [
        "vlans",
        "create-vlans",
        "trunks",
        "trunk-link",
        "inter-vlan",
        "router-on-a-stick",
        "l3-switch-svi",
        "stp",
        "stp-read",
        "stp-tune",
        "subnetting",
        "subnet-drill",
        "vlsm",
        "vlsm-plan",
        "routing-basics",
        "lpm-table",
        "static-routes",
        "default-route",
        "ospf",
        "ospf-single-area",
        "ipv6",
        "ipv6-short",
        "advanced-quiz",
    ],
    pro: [
        "dhcp",
        "dora",
        "dhcp-server",
        "dhcp-relay",
        "acls",
        "wildcards",
        "standard-acl",
        "extended-acl",
        "nat",
        "nat-terms",
        "pat-overload",
        "static-nat",
        "hardening",
        "ssh-access",
        "port-security",
        "dns-web",
        "dns-troubleshoot",
        "wireless",
        "wifi-terms",
        "automation",
        "json-read",
        "capstone",
        "pro-quiz",
    ],
};

/** Every level id, in teaching order (beginner, advanced, pro): the order a class shows them in. */
export const NETWORK_LEVEL_IDS: readonly string[] = Object.values(NETWORK_COURSES).flat();
