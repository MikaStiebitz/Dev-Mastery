# Network Mastery

Networking hands-on: addresses and subnets, switching, routing and security, on simulated routers, switches and PCs. Vendor-neutral content; the device console uses the common IOS-style syntax because that is what most labs and jobs use. Built on `@mastery/app` (see `docs/new-app.md`). Served at `devmastery.org/network`.

```bash
npm run dev -w network-mastery        # http://localhost:3012
npm run test:run -w network-mastery   # simulator, content and UI tests
```

## Simulator (`src/lib/net`)

- `ip.ts` IPv4/IPv6 maths, `model.ts` devices and their config, `network.ts` the live state.
- `sim.ts` derives what the config does: port states, DTP, VLAN domains, per-VLAN spanning tree, static routes, OSPF (single and multi area, DR/BDR, default origination), DHCP with relay and APIPA, ACLs, NAT/PAT, GRE tunnels, and walks packets there and back (`roundTrip`, `canPing`, `canConnect`).
- `etherchannel.ts` link bundles, `fhrp.ts` HSRP/VRRP, `layer2.ts` DHCP snooping and ARP inspection, `firewall.ts` zone verdicts, `services.ts` NTP, syslog, SNMP and AAA, `ipv6.ts`/`ipv6net.ts` IPv6 addresses, SLAAC and static routes (no ACLs or firewall on IPv6). Their commands are in `cli-services.ts`, their outputs in `show-services.ts`. Encryption and QoS queueing are deliberately not simulated; they are lessons and questions.
- `cli.ts` the router/switch CLI (modes, abbreviations, `?`, Tab, `do`, pipes, IOS-style errors), `show.ts` the outputs, `host.ts` the PC prompt (ipconfig, ping, tracert, arp, nslookup, curl, ssh, telnet, snmpget).
- `scenario.ts` builders for levels: devices, cables, the starting config as commands.

## Content

- Three courses in `src/content/{beginner,advanced,pro}.ts` (the levels on redundancy and IPv6 devices in `advanced-links.ts`, on security and operations in `pro-security.ts`), every string `{ en, de }`. Free networks for the lab page in `src/content/sandboxes.ts`.
- Exercise kinds: lab (console + live goals), subnet drill, binary drill, fill in, VLSM plan, longest-prefix match, spanning tree, order, match.
- `src/test/content.test.ts` replays every lab solution (goals must start unmet and end met) and checks the generators. Level and course ids are permanent; a new level needs its id in `worker/src/catalogs/network.ts` too.

## Look

Palette "Glasfaser" (plum rack, aqua fibre, violet patch cable) in `src/styles/theme.css`. The share-card palette in `src/lib/share/palette.ts` and the hub's `.palette-network` are copies, so change them together.
