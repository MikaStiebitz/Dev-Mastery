import { entryName, searchCheatSheet, validateCheatSheet } from "@mastery/app/cheatsheet";
import { loadCatalogs } from "@mastery/i18n/testing";
import { localize, textIn } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import { CHEAT_GROUPS } from "~/content/cheatsheet";
import { execute, newSession } from "~/lib/net/cli";
import { buildNetwork, l3switch, router, switch2 } from "~/lib/net/scenario";
import { catalogs } from "~/locales";

import { CODES } from "./speak";

beforeAll(() => loadCatalogs(catalogs));

/** Device examples, typed into the simulator: the sheet must not teach a command the labs reject. */
const CLI_GROUPS = new Set(["cli", "interfaces", "switching", "routing", "services"]);
const ON_DEVICE: Record<string, string> = { "router-on-a-stick": "R1", svi: "L3", vlan: "SW1", "access-port": "SW1", trunk: "SW1", "spanning-tree": "SW1", "port-security": "SW1", "mac-address-table": "SW1", "interface-range": "SW1", etherchannel: "SW1", "dhcp-snooping": "SW1" };
/** Lines that belong in an interface (shown alone in the sheet). */
const INTERFACE_LINES = /^(ip ospf cost|description|spanning-tree portfast|switchport |no shutdown|shutdown)/;
/** Lines typed in privileged mode; in config mode they need `do`. */
const EXEC_LINES = /^(show|clear|copy|write|ping|traceroute|configure|conf|test)\b/;

function errorsOf(device: string, code: string): string[] {
    const network = buildNetwork({
        topology: { devices: [router("R1", 0, 0), l3switch("L3", 20, 0), switch2("SW1", 40, 0)], links: [] },
    });
    const session = newSession(network, device);
    Object.assign(session, { mode: "priv" });
    const errors: string[] = [];
    for (const raw of code.split("\n")) {
        let line = raw.trim();
        if (!EXEC_LINES.test(line) && !/^exit\b/.test(line) && session.mode === "priv") execute(network, session, "configure terminal");
        if (EXEC_LINES.test(line) && session.mode !== "priv" && !/^conf/.test(line)) line = `do ${line}`;
        if (INTERFACE_LINES.test(line) && session.mode === "config") execute(network, session, device === "R1" ? "interface g0/0" : "interface fa0/1");
        const bad = execute(network, session, line).find(out => /^% (Invalid|Incomplete|Ambiguous|Unknown|Bad)/.test(out));
        if (bad) errors.push(`${device} "${line}" → ${bad}`);
    }
    return errors;
}

describe("the networking command sheet", () => {
    it("is sound: slugs, both languages, at least one example per entry", () => {
        expect(validateCheatSheet(CHEAT_GROUPS)).toEqual([]);
    });

    it("only shows device commands the simulator accepts", () => {
        const errors: string[] = [];
        for (const group of CHEAT_GROUPS.filter(group => CLI_GROUPS.has(group.id))) {
            for (const entry of group.entries) {
                for (const [code] of entry.examples) {
                    if (/[<(]|^ssh /.test(code)) continue;
                    errors.push(...errorsOf(ON_DEVICE[entry.id] ?? "R1", code).map(error => `${entry.id}: ${error}`));
                }
            }
        }
        expect(errors).toEqual([]);
    });

    it.each(CODES)("has words for every heading, name and summary in %s", language => {
        for (const group of CHEAT_GROUPS) {
            expect(localize(group.title, language).trim(), group.id).not.toBe("");
            for (const entry of group.entries) {
                expect(entryName(entry.name, language).trim(), entry.id).not.toBe("");
                expect(localize(entry.summary, language).trim(), entry.id).not.toBe("");
                for (const [example, note] of entry.examples) {
                    expect(example.trim(), entry.id).not.toBe("");
                    if (note) expect(textIn(note, language).trim(), entry.id).not.toBe("");
                }
            }
        }
    });

    it.each(CODES)("finds an entry by its name and by its explanation in %s, in capitals too", language => {
        const found = (query: string) => searchCheatSheet(CHEAT_GROUPS, query, language).flatMap(group => group.entries.map(entry => entry.id));
        for (const entry of CHEAT_GROUPS.flatMap(group => group.entries)) {
            const name = entryName(entry.name, language);
            const summary = localize(entry.summary, language);
            expect(found(name), name).toContain(entry.id);
            expect(found(name.toLocaleUpperCase(language)), name).toContain(entry.id);
            expect(found(summary), summary).toContain(entry.id);
        }
    });

    it.each(CODES)("finds a command by its English syntax in %s", language => {
        const found = searchCheatSheet(CHEAT_GROUPS, "SWITCHPORT", language).flatMap(group => group.entries);
        expect(found.map(entry => entry.id)).toContain("access-port");
    });
});
