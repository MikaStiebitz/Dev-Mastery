import type { FillFormat, LpmExercise, MatchExercise, OrderExercise, Question, SubnetField, VlsmExercise } from "~/content/types";

import {
    compressIpv6,
    formatIp,
    inNetwork,
    maskToPrefix,
    networkOf,
    parseCidr,
    parseIp,
    parseIpv6,
    prefixToMask,
    subnetFacts,
    toBinaryOctet,
    usableHosts,
    type SubnetFacts,
} from "./net/ip";
import type { Network } from "./net/network";
import { analyze } from "./net/sim";
import { typedAddress, typedText } from "./net/typed";

/** Pure helpers for the exercises: grading, seeded rounds and the stable shuffle. */

/** A small seeded generator, so a level shows the same scrambled order on every render and in tests. */
export function seededRandom(seed: string): () => number {
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i += 1) {
        h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
    }
    let a = h >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** A shuffle that is never the identity (for two or more items), so "already solved" never shows. */
export function shuffled<T>(items: readonly T[], seed: string): T[] {
    if (items.length < 2) return [...items];
    const random = seededRandom(seed);
    for (let attempt = 0; attempt < 20; attempt += 1) {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(random() * (i + 1));
            [copy[i], copy[j]] = [copy[j]!, copy[i]!];
        }
        if (copy.some((item, index) => item !== items[index])) return copy;
    }
    return [...items.slice(1), items[0]!];
}

/* ── Quiz, order, match ── */

export function correctIndexes(question: Question): number[] {
    return question.choices.flatMap((choice, index) => (choice.correct ? [index] : []));
}

export function isAnswerCorrect(question: Question, picked: readonly number[]): boolean {
    const right = correctIndexes(question);
    return picked.length === right.length && right.every(index => picked.includes(index));
}

export function orderCorrect(exercise: OrderExercise, ids: readonly string[]): boolean {
    return ids.length === exercise.items.length && exercise.items.every((item, index) => ids[index] === item.id);
}

export function orderPlaced(exercise: OrderExercise, ids: readonly string[]): number {
    return exercise.items.filter((item, index) => ids[index] === item.id).length;
}

/** `assignment` maps a pair's left id to the right id the learner chose for it. */
export function matchCorrect(exercise: MatchExercise, assignment: Readonly<Record<string, string>>): boolean {
    return exercise.pairs.every(pair => assignment[pair.id] === pair.id);
}

export interface Check {
    id: string;
    ok: boolean;
}

export const allOk = (checks: readonly Check[]) => checks.every(check => check.ok);

/* ── Subnetting rounds ── */

export interface SubnetRound {
    ip: number;
    prefix: number;
    facts: SubnetFacts;
}

/** A random host address with a prefix in range; private ranges mostly, never a network or broadcast address. */
export function subnetRound(random: () => number, [low, high]: readonly [number, number]): SubnetRound {
    const prefix = low + Math.floor(random() * (high - low + 1));
    const bases = [
        [10, Math.floor(random() * 256)],
        [172, 16 + Math.floor(random() * 16)],
        [192, 168],
    ] as const;
    const base = bases[Math.floor(random() * bases.length)]!;
    for (;;) {
        const ip =
            ((base[0] << 24) | (base[1] << 16) | (Math.floor(random() * 256) << 8) | Math.floor(random() * 256)) >>> 0;
        const facts = subnetFacts(ip, prefix);
        if (prefix <= 30 && (ip === facts.network || ip === facts.broadcast)) continue;
        return { ip, prefix, facts };
    }
}

export function subnetRounds(seed: string, prefixes: readonly [number, number], count: number): SubnetRound[] {
    const random = seededRandom(seed);
    return Array.from({ length: count }, () => subnetRound(random, prefixes));
}

/** The expected answer of one field, as text. */
export function subnetAnswer(field: SubnetField, round: SubnetRound): string {
    const f = round.facts;
    switch (field) {
        case "network":
            return formatIp(f.network);
        case "broadcast":
            return formatIp(f.broadcast);
        case "first":
            return formatIp(f.first);
        case "last":
            return formatIp(f.last);
        case "hosts":
            return String(f.hosts);
        case "mask":
            return formatIp(f.mask);
        case "prefix":
            return `/${f.prefix}`;
        case "wildcard":
            return formatIp(f.wildcard);
    }
}

export function subnetFieldCorrect(field: SubnetField, round: SubnetRound, typed: string): boolean {
    if (field === "hosts") return fillCorrect("number", String(round.facts.hosts), typed);
    const text = typedAddress(typed);
    if (field === "prefix") return text.replace(/^\//, "") === String(round.facts.prefix);
    const ip = parseIp(text);
    return ip !== null && formatIp(ip) === subnetAnswer(field, round);
}

/* ── Binary ── */

export interface BinaryRound {
    value: number;
    ask: "to-binary" | "to-decimal";
}

export function binaryRounds(seed: string, direction: "to-binary" | "to-decimal" | "mixed", count: number): BinaryRound[] {
    const random = seededRandom(seed);
    // Mask octets show up most in practice; mix them in.
    const common = [128, 192, 224, 240, 248, 252, 254, 255];
    const asked = new Set<number>();
    return Array.from({ length: count }, (_, index) => {
        // No octet twice in one drill: in a mixed one the first round would show the answer of the second
        let value: number;
        do {
            value = random() < 0.35 ? common[Math.floor(random() * common.length)]! : Math.floor(random() * 256);
        } while (asked.has(value));
        asked.add(value);
        const ask = direction === "mixed" ? (index % 2 === 0 ? "to-binary" : "to-decimal") : direction;
        return { value, ask };
    });
}

export function binaryCorrect(round: BinaryRound, typed: string): boolean {
    const text = typedText(typed).replace(/[\s.]/g, "");
    if (round.ask === "to-binary") return /^[01]{1,8}$/.test(text) && parseInt(text, 2) === round.value;
    return /^\d{1,3}$/.test(text) && Number(text) === round.value;
}

export function binaryAnswer(round: BinaryRound): string {
    return round.ask === "to-binary" ? toBinaryOctet(round.value) : String(round.value);
}

/* ── Fill-in answers ── */

/** Case, and the dotted and dotless i of a Turkish keyboard, make no difference in a typed word. */
const wordKey = (text: string) => text.replace(/[İı]/g, "i").toLowerCase().replace(/\s+/g, " ");

/** Compares a typed answer with the solution in the part's format (addresses normalised, case ignored). */
export function fillCorrect(format: FillFormat, answer: string, typed: string): boolean {
    const text = format === "ip" || format === "cidr" ? typedAddress(typed) : typedText(typed).trim();
    if (!text) return false;
    switch (format) {
        case "ip": {
            const a = parseIp(answer);
            const b = parseIp(text);
            return a !== null && b !== null && a === b;
        }
        case "number": {
            // "65.536", "65,536" and "65 536" are the same whole number written with thousands separators.
            const grouped = /^\d{1,3}(?:[.,'\s\u00a0\u202f]\d{3})+$/.test(text);
            const plain = grouped ? text.replace(/\D/g, "") : text.replace(",", ".");
            return /^\d+(?:\.\d+)?$/.test(plain) && Number(plain) === Number(answer);
        }
        case "cidr": {
            const a = parseCidr(answer);
            const b = parseCidr(text);
            return Boolean(a && b && a.ip === b.ip && a.prefix === b.prefix);
        }
        case "ipv6": {
            // The answer is the exact short form: only the canonical spelling counts, case aside.
            const groups = parseIpv6(text);
            return groups !== null && text.toLowerCase() === answer.toLowerCase() && compressIpv6(groups) === answer.toLowerCase();
        }
        case "mac":
            return text.toLowerCase().replace(/[^0-9a-f]/g, "") === answer.toLowerCase().replace(/[^0-9a-f]/g, "");
        case "text":
            return wordKey(text) === wordKey(answer);
    }
}

/* ── VLSM ── */

export type VlsmProblem = "format" | "outside" | "unaligned" | "too-small" | "overlap";

export interface VlsmVerdict {
    id: string;
    ok: boolean;
    problem?: VlsmProblem;
}

/** The smallest prefix whose usable hosts fit `hosts`. */
export function prefixFor(hosts: number): number {
    for (let prefix = 30; prefix >= 1; prefix -= 1) if (usableHosts(prefix) >= hosts) return prefix;
    return 0;
}

/** Checks every department's subnet: inside the block, on a boundary, big enough, not overlapping. */
export function checkVlsm(exercise: VlsmExercise, typed: Readonly<Record<string, string>>): VlsmVerdict[] {
    const block = parseCidr(exercise.block)!;
    const blockMask = prefixToMask(block.prefix);
    const parsed = new Map<string, { ip: number; prefix: number }>();
    const verdicts: VlsmVerdict[] = [];
    for (const need of exercise.needs) {
        const cidr = parseCidr(typedAddress(typed[need.id] ?? ""));
        if (!cidr) {
            verdicts.push({ id: need.id, ok: false, problem: "format" });
            continue;
        }
        const mask = prefixToMask(cidr.prefix);
        if (cidr.prefix < block.prefix || !inNetwork(cidr.ip, block.ip, blockMask)) verdicts.push({ id: need.id, ok: false, problem: "outside" });
        else if (networkOf(cidr.ip, mask) !== cidr.ip) verdicts.push({ id: need.id, ok: false, problem: "unaligned" });
        else if (usableHosts(cidr.prefix) < need.hosts) verdicts.push({ id: need.id, ok: false, problem: "too-small" });
        else {
            parsed.set(need.id, cidr);
            verdicts.push({ id: need.id, ok: true });
        }
    }
    // Overlaps between otherwise valid subnets.
    for (const verdict of verdicts) {
        if (!verdict.ok) continue;
        const mine = parsed.get(verdict.id)!;
        for (const [other, theirs] of parsed) {
            if (other === verdict.id) continue;
            const shorter = prefixToMask(Math.min(mine.prefix, theirs.prefix));
            if (networkOf(mine.ip, shorter) === networkOf(theirs.ip, shorter)) {
                verdict.ok = false;
                verdict.problem = "overlap";
            }
        }
    }
    return verdicts;
}

/** One valid plan (largest first, packed), used by the tests and the explanation. */
export function vlsmPlan(exercise: VlsmExercise): Record<string, string> {
    const block = parseCidr(exercise.block)!;
    let next = block.ip;
    const plan: Record<string, string> = {};
    for (const need of [...exercise.needs].sort((a, b) => b.hosts - a.hosts)) {
        const prefix = prefixFor(need.hosts);
        const size = 2 ** (32 - prefix);
        next = Math.ceil(next / size) * size;
        plan[need.id] = `${formatIp(next >>> 0)}/${prefix}`;
        next += size;
    }
    return plan;
}

/* ── Longest prefix match ── */

/** The index of the route a router uses for `destination`, or -1 when none matches. */
export function lpmAnswer(exercise: LpmExercise, destination: string): number {
    const ip = parseIp(destination)!;
    let best = -1;
    let bestPrefix = -1;
    exercise.routes.forEach((route, index) => {
        const cidr = parseCidr(route.prefix)!;
        if (inNetwork(ip, cidr.ip, prefixToMask(cidr.prefix)) && cidr.prefix > bestPrefix) {
            best = index;
            bestPrefix = cidr.prefix;
        }
    });
    return best;
}

/* ── Spanning tree ── */

export interface StpAnswers {
    root: string;
    /** Non-root switch → its root port. */
    rootPorts: Record<string, string>;
    /** "device|port" of every blocked port. */
    blocked: string[];
}

export function stpAnswers(network: Network, vlan: number): StpAnswers {
    const analysis = analyze(network);
    let root = "";
    const rootPorts: Record<string, string> = {};
    const blocked: string[] = [];
    for (const [device, bridges] of analysis.stp) {
        const bridge = bridges.get(vlan);
        if (!bridge) continue;
        if (bridge.isRoot) root = device;
        else if (bridge.rootPort) rootPorts[device] = bridge.rootPort;
        for (const port of bridge.ports) if (port.state === "BLK") blocked.push(`${device}|${port.port}`);
    }
    return { root, rootPorts, blocked };
}

export { maskToPrefix };
