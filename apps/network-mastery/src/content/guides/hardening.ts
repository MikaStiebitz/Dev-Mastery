import type { Guide } from "@mastery/app/guide";

export const hardeningGuide: Guide = {
    slug: "network-device-hardening",
    title: "Network device hardening: SSH, port security and a checklist",
    description:
        "A practical checklist to harden routers and switches: replace Telnet with SSH, use local users and strong secrets, set up port security and shut unused ports.",
    levelId: "hardening",
    intro: [
        "**Hardening a network device means closing the doors you do not need and locking the ones you do.** On a router or switch the biggest wins are the same on almost every network: management over SSH instead of Telnet, no shared default passwords, switch ports that only accept the device that belongs there, and unused ports switched off.",
        "This guide gives the steps in the order you should do them, with IOS-style commands. Run them in a lab first, and keep a second session open when you change remote access, so a typing mistake does not lock you out.",
    ],
    sections: [
        {
            id: "ssh",
            heading: "1. Replace Telnet with SSH",
            blocks: [
                {
                    kind: "p",
                    text: "Telnet sends everything as plain text, passwords included, so anyone who can capture traffic on the path can read it. **SSH** encrypts the whole session. To switch it on you need a hostname, a domain name (both go into the name of the key), an RSA key, a local user, and the remote-access lines set to SSH only.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `hostname R1
ip domain-name lab.local
crypto key generate rsa modulus 2048
ip ssh version 2
username admin secret ChangeThis!Now
line vty 0 4
 login local
 transport input ssh`,
                },
                {
                    kind: "list",
                    items: [
                        "The order matters: the domain name has to exist before the key is generated, because the key is named after the host and domain.",
                        "`login local` makes the device check the local user database, `transport input ssh` refuses Telnet.",
                        "Use `secret`, not `password`, for users: a secret is stored as a hash.",
                        "Replace the sample password with your own long one, and never reuse it on another device.",
                    ],
                },
            ],
        },
        {
            id: "passwords",
            heading: "2. Protect the privileged mode",
            blocks: [
                {
                    kind: "p",
                    text: "Set the password that guards privileged mode with `enable secret`, which stores a hash. Avoid `enable password`: it is kept in plain text unless you add `service password-encryption`, and that command only applies a weak, reversible scrambling that stops shoulder surfing and nothing more.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `enable secret AnotherLongPassphrase
service password-encryption
line vty 0 4
 exec-timeout 5 0`,
                },
                {
                    kind: "p",
                    text: "`exec-timeout 5 0` logs out an idle session after 5 minutes, so a forgotten terminal is not an open door.",
                },
            ],
        },
        {
            id: "port-security",
            heading: "3. Port security on switches",
            blocks: [
                {
                    kind: "p",
                    text: "**Port security** limits which MAC addresses may use an access port. With `sticky`, the switch learns the first address it sees on the port and keeps it in the configuration. If another device appears, the switch applies the violation action.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `interface fa0/1
 switchport mode access
 switchport port-security
 switchport port-security maximum 1
 switchport port-security mac-address sticky
 switchport port-security violation shutdown`,
                },
                {
                    kind: "list",
                    items: [
                        "`shutdown` (the default) puts the port into the err-disabled state until an admin re-enables it.",
                        "`restrict` drops the offending frames, logs them and counts the violations, and the port stays up.",
                        "`protect` drops the frames silently, with no log and no counter.",
                    ],
                },
                {
                    kind: "p",
                    text: "Keep the maximum realistic. A port with an IP phone and a PC behind it needs more than one address, and a laptop that moves between desks will trigger violations.",
                },
            ],
        },
        {
            id: "unused",
            heading: "4. Switch off what nobody uses",
            blocks: [
                {
                    kind: "code",
                    lang: "text",
                    code: `interface range fa0/3 - 24
 shutdown
 switchport mode access
 switchport access vlan 999
no ip http server`,
                },
                {
                    kind: "list",
                    items: [
                        "**Unused ports** are shut down, so nobody can plug in where nothing is meant to be. Put them into an unused VLAN (999 here) as well, so a port that is switched on by mistake lands nowhere.",
                        "**Management VLAN:** move device management away from VLAN 1 into its own VLAN.",
                        "**Services:** turn off the ones you do not use, such as the built-in web server (`no ip http server`).",
                        "**Banner:** `banner motd` with a legal notice that unauthorised access is forbidden.",
                        "**Time and logs:** point the device to an NTP server and a syslog server, so log lines have the right time and survive a reboot.",
                    ],
                },
            ],
        },
        {
            id: "checklist",
            heading: "The checklist",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "Telnet is off, SSH version 2 is on, vty lines use local users.",
                        "`enable secret` is set, no shared or default passwords, idle timeout on.",
                        "Port security on every access port that connects a single device.",
                        "Unused ports are shut down and sit in an unused VLAN.",
                        "Management has its own VLAN and, where possible, an ACL that only lets admin PCs reach the vty lines.",
                        "Unneeded services are off, logs go to a server, and the configuration is backed up.",
                    ],
                },
            ],
        },
    ],
    faq: [
        {
            q: "Why is Telnet insecure?",
            a: "Telnet sends the whole session, including usernames and passwords, as plain text. Anyone who can capture traffic between you and the device can read it. SSH encrypts the session.",
        },
        {
            q: "What do I need to enable SSH on a router?",
            a: "A hostname, a domain name, an RSA key (`crypto key generate rsa modulus 2048`), a local user, and the vty lines set to `login local` and `transport input ssh`.",
        },
        {
            q: "What is the difference between enable password and enable secret?",
            a: "`enable secret` stores a hash of the password. `enable password` stores it in plain text, or with only a weak reversible encoding when `service password-encryption` is on. Always use `enable secret`.",
        },
        {
            q: "What does sticky MAC address mean in port security?",
            a: "The switch learns the MAC address of the first device on the port and writes it into the running configuration as if you had typed it. Save the configuration to keep it after a reboot.",
        },
        {
            q: "How do I bring back a port that port security shut down?",
            a: "Remove the cause (the unknown device), then run `shutdown` followed by `no shutdown` on the interface. The port leaves the err-disabled state when you do.",
        },
    ],
    related: ["extended-acl-explained", "wildcard-mask-explained"],
    updated: "2026-12-27",
};
