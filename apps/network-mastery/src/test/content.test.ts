import { quizBankProblems } from "@mastery/app/quiz";
import { withoutMarks } from "@mastery/i18n/bidi";
import { localize, same, type Localized } from "@mastery/i18n/text";
import { loadCatalogs } from "@mastery/i18n/testing";
import { beforeAll, describe, expect, it } from "vitest";

import { networkApp } from "~/app.config";
import { ALL_LEVELS, COURSES, EXAM_QUESTIONS, type Exercise, type LabExercise, type Question } from "~/content";
import { CHEAT_GROUPS } from "~/content/cheatsheet";
import { NETWORK_PLACEMENT_QUIZ } from "~/content/placementQuiz";
import { SANDBOXES, CLI_DEMO } from "~/content/sandboxes";
import {
    binaryAnswer,
    binaryCorrect,
    binaryRounds,
    checkVlsm,
    correctIndexes,
    fillCorrect,
    lpmAnswer,
    matchCorrect,
    orderCorrect,
    stpAnswers,
    subnetAnswer,
    subnetFieldCorrect,
    subnetRounds,
    vlsmPlan,
} from "~/lib/exercises";
import { newSession, runTerminal } from "~/lib/net/cli";
import { inNetwork, parseCidr, parseIp, prefixToMask } from "~/lib/net/ip";
import type { Network } from "~/lib/net/network";
import { applyHost, buildNetwork, type HostSetup } from "~/lib/net/scenario";
import { catalogs } from "~/locales";
import { de } from "~/translations/de";
import { en, type TranslationKey } from "~/translations/en";

import { CODES, plain, ui } from "./speak";

beforeAll(() => loadCatalogs(catalogs));

const SLUG = /^[a-z][a-z0-9-]{0,63}$/;

/** Every text (`l`, `same`, `{ en, de }`) found anywhere in a value, with where it was found. */
function localizedTexts(
    value: unknown,
    path = "content",
    seen = new Set<unknown>(),
): { path: string; en: unknown; de: unknown; text: Localized }[] {
    if (typeof value !== "object" || value === null || seen.has(value)) return [];
    seen.add(value);
    const record = value as Record<string, unknown>;
    if ("en" in record || "de" in record) return [{ path, en: record.en, de: record.de, text: value as Localized }];
    return Object.entries(record).flatMap(([key, inner]) => localizedTexts(inner, `${path}.${key}`, seen));
}

function checkQuestion(question: Question, where: string) {
    expect(question.id, where).toMatch(SLUG);
    expect(question.choices.length, `${where}: 3 to 5 choices`).toBeGreaterThanOrEqual(3);
    expect(question.choices.length, `${where}: 3 to 5 choices`).toBeLessThanOrEqual(5);
    const right = correctIndexes(question).length;
    if (question.multiple) expect(right, `${where}: multiple needs 2+ correct`).toBeGreaterThanOrEqual(2);
    else expect(right, `${where}: exactly one correct`).toBe(1);
    expect(right, `${where}: not everything is correct`).toBeLessThan(question.choices.length);
}

/** Types a lab's reference solution into fresh consoles, like a learner would. Returns every error line. */
export function replaySolution(exercise: LabExercise, network: Network): string[] {
    const errors: string[] = [];
    for (const [device, setup] of Object.entries(exercise.solution.hosts ?? {})) applyHost(network, device, setup);
    for (const [device, commands] of Object.entries(exercise.solution.commands)) {
        const session = newSession(network, device);
        for (const command of commands) {
            const lines = runTerminal(network, session, command);
            const bad = lines.find(line => /^% (Invalid|Incomplete|Ambiguous|Unknown|Bad|.*overlaps|.*not|.*No )/.test(line) || /^\s+\^$/.test(line));
            if (bad) errors.push(`${device}: "${command}" → ${bad}`);
        }
    }
    return errors;
}

function checkLab(exercise: LabExercise, where: string) {
    const network = buildNetwork(exercise.network);
    expect(exercise.goals.length, `${where}: 1 to 7 goals`).toBeGreaterThanOrEqual(1);
    expect(exercise.goals.length, `${where}: 1 to 7 goals`).toBeLessThanOrEqual(7);
    expect(new Set(exercise.goals.map(goal => goal.id)).size, `${where}: goal ids differ`).toBe(exercise.goals.length);
    expect(exercise.hints.length, `${where}: hints`).toBeGreaterThanOrEqual(1);
    const before = exercise.goals.map(goal => goal.check(network));
    expect(before.every(Boolean), `${where}: the lab is not solved before you start`).toBe(false);
    if (exercise.focus) expect(network.has(exercise.focus), `${where}: focus device exists`).toBe(true);
    const errors = replaySolution(exercise, network);
    expect(errors, `${where}: the solution types without errors`).toEqual([]);
    const after = exercise.goals.map(goal => [goal.id, goal.check(network)] as const).filter(([, ok]) => !ok);
    expect(after.map(([id]) => id), `${where}: every goal passes after the solution`).toEqual([]);
}

function checkExercise(exercise: Exercise, where: string) {
    switch (exercise.kind) {
        case "lab":
            checkLab(exercise, where);
            break;
        case "subnet": {
            expect(exercise.rounds, where).toBeGreaterThanOrEqual(2);
            const [low, high] = exercise.prefixes;
            expect(low <= high && low >= 8 && high <= 30, `${where}: prefixes`).toBe(true);
            for (const seed of ["a", "b", "c", "d"]) {
                for (const round of subnetRounds(`${where}:${seed}`, exercise.prefixes, exercise.rounds)) {
                    expect(round.prefix).toBeGreaterThanOrEqual(low);
                    expect(round.prefix).toBeLessThanOrEqual(high);
                    for (const field of exercise.fields) expect(subnetFieldCorrect(field, round, subnetAnswer(field, round)), `${where}: ${field}`).toBe(true);
                    expect(subnetFieldCorrect("network", round, "1.2.3.4"), where).toBe(false);
                }
            }
            break;
        }
        case "binary": {
            for (const round of binaryRounds(where, exercise.direction, exercise.rounds)) {
                expect(binaryCorrect(round, binaryAnswer(round)), where).toBe(true);
                expect(round.value).toBeGreaterThanOrEqual(0);
                expect(round.value).toBeLessThanOrEqual(255);
            }
            break;
        }
        case "fill": {
            expect(new Set(exercise.parts.map(part => part.id)).size, where).toBe(exercise.parts.length);
            for (const part of exercise.parts) {
                expect(fillCorrect(part.format, part.answer, part.answer), `${where}.${part.id}: its own answer counts`).toBe(true);
                expect(fillCorrect(part.format, part.answer, "x"), `${where}.${part.id}`).toBe(false);
            }
            break;
        }
        case "vlsm": {
            const plan = vlsmPlan(exercise);
            expect(checkVlsm(exercise, plan).every(verdict => verdict.ok), `${where}: largest-first plan fits`).toBe(true);
            const block = parseCidr(exercise.block)!;
            for (const cidr of Object.values(plan)) {
                const sub = parseCidr(cidr)!;
                expect(inNetwork(sub.ip, block.ip, prefixToMask(block.prefix)), `${where}: ${cidr} inside`).toBe(true);
            }
            expect(checkVlsm(exercise, {}).some(verdict => !verdict.ok), where).toBe(true);
            break;
        }
        case "lpm": {
            for (const route of exercise.routes) expect(parseCidr(route.prefix), `${where}: ${route.prefix}`).not.toBeNull();
            expect(new Set(exercise.routes.map(route => route.prefix)).size, `${where}: prefixes differ`).toBe(exercise.routes.length);
            for (const destination of exercise.destinations) {
                expect(parseIp(destination), where).not.toBeNull();
                lpmAnswer(exercise, destination);
            }
            // At least one destination must match a shorter prefix too, or the exercise teaches nothing.
            const overlapping = exercise.destinations.filter(destination => {
                const ip = parseIp(destination)!;
                return exercise.routes.filter(route => {
                    const cidr = parseCidr(route.prefix)!;
                    return inNetwork(ip, cidr.ip, prefixToMask(cidr.prefix));
                }).length > 1;
            });
            expect(overlapping.length, `${where}: overlapping matches`).toBeGreaterThan(0);
            break;
        }
        case "stp": {
            const answers = stpAnswers(buildNetwork(exercise.network), exercise.vlan);
            expect(answers.root, where).not.toBe("");
            expect(answers.blocked.length, `${where}: something blocks`).toBeGreaterThanOrEqual(1);
            break;
        }
        case "order": {
            expect(exercise.items.length, `${where}: 3 to 8 items`).toBeGreaterThanOrEqual(3);
            expect(exercise.items.length, `${where}: 3 to 8 items`).toBeLessThanOrEqual(8);
            expect(new Set(exercise.items.map(item => item.id)).size, where).toBe(exercise.items.length);
            expect(orderCorrect(exercise, exercise.items.map(item => item.id)), where).toBe(true);
            break;
        }
        case "match": {
            expect(exercise.pairs.length, `${where}: 4 to 6 pairs`).toBeGreaterThanOrEqual(4);
            expect(exercise.pairs.length, `${where}: 4 to 6 pairs`).toBeLessThanOrEqual(6);
            expect(new Set(exercise.pairs.map(pair => pair.right.en)).size, `${where}: right sides differ`).toBe(exercise.pairs.length);
            expect(matchCorrect(exercise, Object.fromEntries(exercise.pairs.map(pair => [pair.id, pair.id]))), where).toBe(true);
            break;
        }
    }
}

describe.each(COURSES.map(course => [course.id, course] as const))("course %s", (_id, course) => {
    it("has an id equal to its tier and a sensible size", () => {
        expect(course.id).toBe(course.tier);
        expect(course.levels.length).toBeGreaterThanOrEqual(12);
        expect(course.levels.length).toBeLessThanOrEqual(40);
    });

    it("has de and en for every string, and no untranslated copies of prose", () => {
        const texts = localizedTexts(course);
        expect(texts.length).toBeGreaterThan(100);
        for (const text of texts) {
            expect(typeof text.en === "string" && text.en.trim().length > 0, `${text.path}.en`).toBe(true);
            expect(typeof text.de === "string" && text.de.trim().length > 0, `${text.path}.de`).toBe(true);
            if (typeof text.en === "string" && text.en.length > 60 && !text.text.same) {
                expect(text.de, `${text.path}: German is a copy of the English`).not.toBe(text.en);
            }
        }
    });

    it("has unique, well-formed level ids and a mix of level kinds", () => {
        const ids = course.levels.map(level => level.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(SLUG);
        const kinds = new Set(course.levels.map(level => (level.kind === "exercise" ? level.exercise.kind : level.kind)));
        expect(kinds.has("lesson")).toBe(true);
        expect(kinds.has("quiz")).toBe(true);
        expect(kinds.has("lab")).toBe(true);
        expect(kinds.size).toBeGreaterThanOrEqual(5);
    });

    it("never has more than two lessons in a row", () => {
        let run = 0;
        for (const level of course.levels) {
            run = level.kind === "lesson" ? run + 1 : 0;
            expect(run, `${level.id}: three lessons in a row`).toBeLessThanOrEqual(2);
        }
    });

    for (const level of course.levels) {
        it(`level ${level.id} is complete`, () => {
            const where = level.id;
            if (level.kind === "lesson") {
                expect(level.blocks.length, where).toBeGreaterThanOrEqual(4);
                expect(level.takeaways.length, where).toBeGreaterThanOrEqual(2);
                expect(level.takeaways.length, where).toBeLessThanOrEqual(5);
                for (const block of level.blocks) {
                    if (block.type === "links") for (const link of block.items) expect(link.href, where).toMatch(/^https:\/\//);
                    if (block.type === "topology") expect(() => buildNetwork(block.network), where).not.toThrow();
                }
            } else if (level.kind === "quiz") {
                expect(level.questions.length, where).toBeGreaterThanOrEqual(5);
                expect(level.questions.length, where).toBeLessThanOrEqual(8);
                expect(new Set(level.questions.map(question => question.id)).size, where).toBe(level.questions.length);
                level.questions.forEach(question => checkQuestion(question, `${where}.${question.id}`));
            } else {
                checkExercise(level.exercise, where);
            }
        });
    }

    it("has an exam pool of at least 15 valid questions", () => {
        expect(course.exam.length).toBeGreaterThanOrEqual(Math.max(15, EXAM_QUESTIONS));
        expect(new Set(course.exam.map(question => question.id)).size).toBe(course.exam.length);
        course.exam.forEach(question => checkQuestion(question, `exam.${question.id}`));
    });
});

describe("lab goals", () => {
    const lab = (id: string) => {
        const level = ALL_LEVELS.find(entry => entry.level.id === id)!.level;
        if (level.kind !== "exercise" || level.exercise.kind !== "lab") throw new Error(`${id} is not a lab`);
        return level.exercise;
    };
    const goal = (exercise: LabExercise, id: string) => exercise.goals.find(item => item.id === id)!;

    it("fix-the-gateway: the gateway goal is open while PC1 points at an address nobody has", () => {
        const exercise = lab("fix-the-gateway");
        const network = buildNetwork(exercise.network);
        expect(goal(exercise, "gateway").check(network)).toBe(false);
        // The other valid repair: give the router the address the PC already uses.
        const session = newSession(network, "R1");
        for (const line of ["enable", "configure terminal", "interface g0/0", "ip address 192.168.1.254 255.255.255.0"]) runTerminal(network, session, line);
        expect(goal(exercise, "gateway").check(network)).toBe(true);
    });

    /** Types `commands` into a fresh copy of the lab and says whether one goal is met. */
    const met = (level: string, id: string, commands: Record<string, string[]>, hosts: Record<string, HostSetup> = {}) => {
        const exercise = lab(level);
        const network = buildNetwork(exercise.network);
        for (const [device, setup] of Object.entries(hosts)) applyHost(network, device, setup);
        for (const [device, lines] of Object.entries(commands)) {
            const session = newSession(network, device);
            for (const line of lines) runTerminal(network, session, line);
        }
        return goal(exercise, id).check(network);
    };
    const config = ["enable", "configure terminal"];

    it("look-at goals take any abbreviation, and only commands the device accepted", () => {
        expect(met("first-console", "brief", { R1: ["enable", "sh ip in br"] })).toBe(true);
        expect(met("first-console", "brief", { R1: ["enable", "sh ip int br | include up"] })).toBe(true);
        expect(met("first-console", "brief", { R1: [...config, "do sh ip int br"] })).toBe(true);
        expect(met("first-console", "brief", { R1: [...config, "show ip interface brief"] })).toBe(false);
        expect(met("port-security", "check", { SW1: ["enable", "sh port-s int f0/1"] })).toBe(true);
    });

    it("PC goals need the ping, page or login to work", () => {
        expect(met("interface-up", "pinged", { PC1: ["ping 192.168.1.100"] })).toBe(false);
        expect(met("dns-troubleshoot", "curl", { PC1: ["curl http://intranet.example"] })).toBe(false);
        expect(met("dns-troubleshoot", "curl", { PC1: ["curl http://intranet.example"] }, { PC1: { dns: "10.0.0.53" } })).toBe(true);
        expect(met("ssh-access", "login", { PC1: ["ssh -l admin 192.168.1.1", "nope"] })).toBe(false);
    });

    it("host-config wants the mask and the gateway too", () => {
        expect(met("host-config", "address", {}, { PC2: { ip: "192.168.1.11/24" } })).toBe(false);
        expect(met("host-config", "address", {}, { PC2: { ip: "192.168.1.11/16", gateway: "192.168.1.1" } })).toBe(false);
        expect(met("host-config", "address", {}, { PC2: { ip: "192.168.1.11/24", gateway: "192.168.1.1" } })).toBe(true);
    });

    it("ospf-single-area wants the router IDs from the task", () => {
        const ospf = [...config, "router ospf 1", "network 10.0.0.0 0.255.255.255 area 0"];
        expect(met("ospf-single-area", "ids", { R1: ospf, R2: ospf, R3: ospf })).toBe(false);
    });

    it("ACL goals reject a list that only looks right from the one test PC", () => {
        const one = ["access-list 10 deny host 192.168.2.10", "access-list 10 permit any", "interface g0/2", "ip access-group 10 out"];
        expect(met("standard-acl", "placed", { R1: [...config, ...one] })).toBe(false);
        const loose = ["ip access-list extended X", "deny tcp any host 10.0.0.80 eq 22", "deny icmp any host 10.0.0.80", "permit ip any any", "interface g0/0", "ip access-group X in"];
        expect(met("extended-acl", "placed", { R1: [...config, ...loose] })).toBe(false);
        // Denying only the echo replies does not stop the office's pings.
        const replies = ["ip access-list extended X", "deny icmp any any echo-reply", "permit ip any any", "interface g0/0", "ip access-group X in"];
        expect(met("extended-acl", "noping", { R1: [...config, ...replies] })).toBe(false);
    });

    it("dhcp-relay wants the lease from HQ, not from a new pool in the branch", () => {
        const local = ["ip dhcp pool LOCAL", "network 192.168.20.0 255.255.255.0", "default-router 192.168.20.1"];
        expect(met("dhcp-relay", "pc1", { BR: [...config, ...local] })).toBe(false);
    });

    it("capstone: an ACL line can be taken out with `no deny`", () => {
        const fix = ["ip access-list standard 5", "no deny 192.168.10.0 0.0.0.255", "end"];
        const exercise = lab("capstone");
        const network = buildNetwork(exercise.network);
        const session = newSession(network, "R2");
        for (const line of [...config, ...fix]) runTerminal(network, session, line);
        expect(network.config("R2").acls["5"]!.entries.map(entry => entry.action)).toEqual(["permit"]);
    });
});

/** The texts of one choice must differ in every language: two equal options cannot be told apart. */
function choiceSets(): { where: string; texts: readonly Localized[] }[] {
    const questions = [
        ...ALL_LEVELS.flatMap(({ level }) =>
            level.kind === "quiz" ? level.questions.map(question => [level.id, question] as const) : [],
        ),
        ...COURSES.flatMap(course => course.exam.map(question => [`exam ${course.id}`, question] as const)),
    ];
    const exercises = ALL_LEVELS.flatMap(({ level }) =>
        level.kind === "exercise" ? [[level.id, level.exercise] as const] : [],
    );
    return [
        ...questions.map(([where, question]) => ({
            where: `${where}.${question.id}`,
            texts: question.choices.map(choice => choice.text),
        })),
        ...exercises.flatMap(([where, exercise]) => {
            if (exercise.kind === "match")
                return [
                    { where: `${where} left`, texts: exercise.pairs.map(pair => pair.left) },
                    { where: `${where} right`, texts: exercise.pairs.map(pair => pair.right) },
                ];
            if (exercise.kind === "order") return [{ where, texts: exercise.items.map(item => item.text) }];
            if (exercise.kind === "vlsm") return [{ where, texts: exercise.needs.map(need => need.name) }];
            if (exercise.kind === "fill") return [{ where, texts: exercise.parts.map(part => part.prompt) }];
            if (exercise.kind === "lab") return [{ where, texts: exercise.goals.map(goal => goal.text) }];
            return [];
        }),
        ...NETWORK_PLACEMENT_QUIZ.map(question => ({
            where: `placement ${question.id}`,
            texts: question.options.map(option => (typeof option === "string" ? same(option) : option)),
        })),
        ...(networkApp.placement?.questions ?? []).map(question => ({
            where: `first question ${question.id}`,
            texts: question.answers.map(answer => answer.label),
        })),
        { where: "courses", texts: COURSES.map(course => course.title) },
        { where: "achievements", texts: (networkApp.achievements ?? []).map(achievement => achievement.title) },
    ];
}

describe.each(CODES)("in %s", language => {
    it("has words for every text, with its markup closed", () => {
        const texts = localizedTexts([COURSES, SANDBOXES, CLI_DEMO, NETWORK_PLACEMENT_QUIZ, CHEAT_GROUPS, networkApp.achievements, networkApp.placement]);
        expect(texts.length).toBeGreaterThan(1000);
        for (const { path, text } of texts) {
            const words = localize(text, language);
            expect(words.trim().length, path).toBeGreaterThan(0);
            expect((words.match(/`/g) ?? []).length % 2, `${path}: ${words}`).toBe(0);
            expect((words.replace(/`[^`]*`/g, "").match(/\*\*/g) ?? []).length % 2, `${path}: ${words}`).toBe(0);
        }
    });

    it("tells every option of a question, a pair and a list apart", () => {
        for (const { where, texts } of choiceSets()) {
            const words = texts.map(text => plain(localize(text, language)).toLocaleLowerCase(language));
            expect(new Set(words).size, `${where}: ${words.join(" | ")}`).toBe(words.length);
        }
    });

    it("names buttons and keys in a hint the way the page does", () => {
        const level = ALL_LEVELS.find(entry => entry.level.id === "host-config")!.level;
        if (level.kind !== "exercise" || level.exercise.kind !== "lab") throw new Error("host-config is not a lab");
        const shown = (text: Localized) => withoutMarks(localize(text, language));
        const label = (key: TranslationKey) => withoutMarks(ui(key, language));
        const hints = level.exercise.hints.map(shown).join("\n");
        for (const key of ["host.static", "host.apply"] as const) expect(hints, key).toContain(label(key));
        const control = label("term.key.endKey");
        for (const key of ["term.helpRouter", "term.key.end"] as const) expect(label(key), key).toContain(control);
        const about = localizedTexts([COURSES, CHEAT_GROUPS]).filter(({ text }) => text.en.includes("Ctrl+Z"));
        expect(about.length).toBeGreaterThan(0);
        for (const { path, text } of about) expect(shown(text), path).toContain(control);
    });

    it("tells the states and choices of the page apart", () => {
        const sets: readonly (readonly TranslationKey[])[] = [
            ["topo.state.up", "topo.state.down", "topo.state.blocked"],
            ["host.dhcp", "host.static"],
            ["binary.toBinary", "binary.toDecimal"],
            ["subnet.network", "subnet.broadcast", "subnet.first", "subnet.last", "subnet.hosts", "subnet.mask", "subnet.prefix", "subnet.wildcard"],
            ["calc.private", "calc.public"],
            ["lab.goalDone", "lab.goalOpen"],
        ];
        for (const keys of sets) expect(new Set(keys.map(key => ui(key, language))).size, keys.join(", ")).toBe(keys.length);
    });
});

describe("goals of the labs on redundancy, IPv6, security and tunnels", () => {
    const lab = (id: string) => {
        const level = ALL_LEVELS.find(entry => entry.level.id === id)!.level;
        if (level.kind !== "exercise" || level.exercise.kind !== "lab") throw new Error(`${id} is not a lab`);
        return level.exercise;
    };
    const enter = (...lines: string[]) => ["enable", "configure terminal", ...lines, "end"];

    /** The ids of the goals still open after typing `commands` into a fresh copy of the lab. */
    function open(id: string, commands: Record<string, string[]>, skip: readonly string[] = []) {
        const exercise = lab(id);
        const network = buildNetwork(exercise.network);
        for (const [device, lines] of Object.entries(commands)) {
            const session = newSession(network, device);
            for (const line of lines) runTerminal(network, session, line);
        }
        return exercise.goals.filter(goal => !skip.includes(goal.id) && !goal.check(network)).map(goal => goal.id);
    }
    /** The model solution with one command swapped for another (or dropped). */
    function changed(id: string, device: string, from: string, to: string | null) {
        const commands = Object.fromEntries(Object.entries(lab(id).solution.commands).map(([name, lines]) => [name, [...lines]]));
        const lines = commands[device]!;
        expect(lines, `${id}: ${from}`).toContain(from);
        commands[device] = lines.flatMap(line => (line !== from ? [line] : to === null ? [] : [to]));
        return commands;
    }

    it.each([
        // Right alternatives.
        ["etherchannel-lacp", "SW2", "channel-group 1 mode active", "channel-group 1 mode passive", []],
        ["etherchannel-lacp", "SW2", "interface port-channel 1", "interface po1", []],
        ["arp-inspection", "SW1", "show ip arp inspection", "show ip arp inspection vlan 10", []],
        ["ipv6-static-routes", "R2", "ipv6 route ::/0 2001:db8:12::1", "ipv6 route 2001:db8:1::/64 2001:db8:12::1", []],
        ["ipv6-static-routes", "R2", "ipv6 route ::/0 2001:db8:12::1", "ipv6 route ::/0 g0/1 fe80::1", []],
        // Plausible wrong answers.
        ["etherchannel-lacp", "SW2", "channel-group 1 mode active", "channel-group 1 mode on", ["lacp", "trunk", "reach", "survive"]],
        ["etherchannel-lacp", "SW2", "channel-group 1 mode active", "channel-group 1 mode desirable", ["lacp", "trunk", "survive"]],
        ["etherchannel-lacp", "SW1", "switchport trunk allowed vlan 10,20", null, ["trunk"]],
        ["vrrp-gateway", "R2", "vrrp 10 ip 192.168.1.1", "vrrp 20 ip 192.168.1.1", ["master"]],
        ["vrrp-gateway", "R2", "vrrp 10 ip 192.168.1.1", "standby 10 ip 192.168.1.1", ["master"]],
        ["vrrp-gateway", "R1", "vrrp 10 priority 150", "vrrp 10 priority 50", ["master"]],
        ["hsrp-preempt", "R1", "standby 1 preempt", null, ["active", "back"]],
        ["hsrp-preempt", "R1", "standby 1 priority 150", null, ["active", "back"]],
        ["ipv6-addressing", "R1", "ipv6 unicast-routing", null, ["slaac", "reach"]],
        ["ipv6-static-routes", "R2", "ipv6 route ::/0 2001:db8:12::1", null, ["back", "reach"]],
        ["ipv6-static-routes", "R2", "ipv6 route ::/0 2001:db8:12::1", "ipv6 route ::/0 2001:db8:12::2", ["reach"]],
        ["dhcp-snooping", "SW1", "interface g0/1", "interface range g0/1, fa0/24", ["trust", "leases"]],
        ["dhcp-snooping", "SW1", "ip dhcp snooping trust", null, ["trust", "leases"]],
        ["dhcp-snooping", "SW1", "no ip dhcp snooping information option", null, ["leases"]],
        ["arp-inspection", "SW1", "ip arp inspection trust", null, ["trust", "path"]],
        ["arp-inspection", "SW1", "interface g0/1", "interface range g0/1, fa0/24", ["trust", "path"]],
        ["aaa-login", "R1", "aaa authentication login default group tacacs+ local", "aaa authentication login default group tacacs+", ["list", "fallback"]],
        ["aaa-login", "R1", "key TacKey-77", "key tackey-77", ["server", "login"]],
        ["monitoring-setup", "R1", "no snmp-server community public", null, ["public"]],
        ["monitoring-setup", "R1", "snmp-server community Mon-7x ro 10", "snmp-server community Mon-7x ro", ["readonly"]],
        ["monitoring-setup", "R1", "logging trap warnings", null, ["syslog"]],
        ["zone-firewall", "FW", "match protocol icmp", "match protocol tcp", ["office"]],
        ["vpn-tunnel", "R2", "ip route 10.1.0.0 255.255.255.0 10.99.0.1", null, ["route2", "reach"]],
        ["vpn-tunnel", "R2", "tunnel destination 203.0.113.2", "tunnel destination 203.0.113.5", ["tunnel", "reach"]],
    ] as const)("%s, %s: %s → %s leaves open %j", (id, device, from, to, expected) => {
        const left = open(id, changed(id, device, from, to));
        for (const goal of expected) expect(left, `${id}: ${goal}`).toContain(goal);
        if (expected.length === 0) expect(left, id).toEqual([]);
    });

    it("zone-firewall: passing instead of inspecting loses the answers, and too much from outside is noticed", () => {
        const exercise = lab("zone-firewall");
        const solution = [...exercise.solution.commands.FW!];
        const passed = open("zone-firewall", { FW: solution.map(line => (line === "inspect" ? "pass" : line)) });
        expect(passed).toEqual(expect.arrayContaining(["office", "dmz"]));
        const wide = open("zone-firewall", {
            FW: [...solution, ...enter("class-map type inspect match-any WEB-ONLY", "match protocol ssh")],
        });
        expect(wide).toContain("shut");
        const inwards = open("zone-firewall", {
            FW: [...solution, ...enter("zone-pair security OUT-IN source OUTSIDE destination INSIDE", "service-policy type inspect OFFICE-POLICY")],
        });
        expect(inwards).toContain("shut");
    });

    it("hsrp-preempt: lowering the other router's priority works as well", () => {
        const left = open("hsrp-preempt", {
            R1: enter("interface g0/0", "standby 1 ip 192.168.1.1", "standby 1 preempt"),
            R2: enter("interface g0/0", "standby 1 priority 50"),
        });
        expect(left).toEqual(["check"]);
    });

    it("aaa-login: a named method list counts once the lines use it", () => {
        const lines = lab("aaa-login").solution.commands.R1!.map(line =>
            line.replace("authentication login default", "authentication login ADMINS"),
        );
        expect(open("aaa-login", { R1: lines }, ["login"])).toContain("list");
        expect(open("aaa-login", { R1: [...lines, ...enter("line vty 0 4", "login authentication ADMINS")] }, ["login"])).toEqual([]);
    });

    it("dhcp-snooping: letting the router accept option 82 is the other right way", () => {
        const left = open("dhcp-snooping", {
            SW1: ["enable", "configure terminal", "ip dhcp snooping", "ip dhcp snooping vlan 10", "interface g0/1", "ip dhcp snooping trust", "end", "show ip dhcp snooping binding"],
            R1: enter("ip dhcp relay information trust-all"),
        });
        expect(left).toEqual([]);
    });
});

describe("vendor neutrality", () => {
    // Whole words, also beside letters with accents.
    const BRANDS =
        /(?<!\p{L})(cisco|catalyst|juniper|junos|packet tracer|ccna|ccnp|comptia|ios|windows|microsoft|arista|huawei|mikrotik|netgear|aruba|fortinet)(?!\p{L})/iu;

    it.each(CODES)("names no vendor, product or vendor exam in any course text (%s)", language => {
        for (const { text, path } of localizedTexts([COURSES, CHEAT_GROUPS, NETWORK_PLACEMENT_QUIZ]))
            expect(localize(text, language), path).not.toMatch(BRANDS);
        for (const key of Object.keys(en) as TranslationKey[]) expect(ui(key, language), key).not.toMatch(BRANDS);
    });

    it("names none in the exam", () => {
        for (const text of localizedTexts(EXAM_QUESTIONS)) expect(`${String(text.en)} ${String(text.de)}`, text.path).not.toMatch(BRANDS);
    });
    it("names none in the command sheet, the placement quiz or the interface texts", () => {
        expect(JSON.stringify(CHEAT_GROUPS)).not.toMatch(BRANDS);
        expect(JSON.stringify(NETWORK_PLACEMENT_QUIZ)).not.toMatch(BRANDS);
        for (const [key, text] of [...Object.entries(en), ...Object.entries(de)]) expect(text, key).not.toMatch(BRANDS);
    });
    it("names none in what the simulated devices print", () => {
        for (const sandbox of SANDBOXES) {
            const network = buildNetwork(sandbox.network);
            for (const device of network.topology.devices) {
                if (device.kind === "cloud") continue;
                const session = newSession(network, device.id);
                const host = device.kind === "pc" || device.kind === "server";
                const lines = host ? ["help", "ipconfig /all", "arp -a"] : ["enable", "show version", "show running-config", "show ip interface brief", "show interfaces"];
                for (const line of lines) expect(runTerminal(network, session, line).join("\n"), `${sandbox.id} ${device.id} ${line}`).not.toMatch(BRANDS);
            }
        }
    });
});

describe("across the app", () => {
    it("never repeats a level id between courses", () => {
        const ids = ALL_LEVELS.map(entry => entry.level.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("has a placement quiz without problems in any language", () => {
        expect(quizBankProblems(NETWORK_PLACEMENT_QUIZ, undefined, CODES)).toEqual([]);
    });

    it("has the three courses in teaching order", () => {
        expect(COURSES.map(course => course.id)).toEqual(["beginner", "advanced", "pro"]);
    });

    it("embeds every demo in some lesson", () => {
        const used = new Set(
            ALL_LEVELS.flatMap(entry => (entry.level.kind === "lesson" ? entry.level.blocks : [])).flatMap(block => (block.type === "demo" ? [block.demo] : [])),
        );
        for (const demo of ["subnet-calc", "binary", "osi", "cli"]) expect(used.has(demo as never), demo).toBe(true);
    });

    it("builds every sandbox network", () => {
        for (const sandbox of SANDBOXES) expect(() => buildNetwork(sandbox.network), sandbox.id).not.toThrow();
        expect(() => buildNetwork(CLI_DEMO)).not.toThrow();
    });
});
