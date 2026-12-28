import { L, m, same } from "@mastery/i18n/text";

import type { Ctx } from "../types";
import { FsError } from "../vfs";
import { say } from "../words";

export interface OptSpec {
    /** Short flags without a value, e.g. "alh". */
    flags?: string;
    /** Short options that take a value, e.g. "nk". */
    values?: string;
    /** Long options: name -> short key (a flag, or a value option when it is in `values`). */
    long?: Readonly<Record<string, string>>;
    /** Accept `-5` as the option `n` with value "5" (head, tail). */
    numeric?: string;
    /** Accept unknown long options without complaint (e.g. --color). */
    lenientLong?: boolean;
    /** Stop reading options at the first operand (find, xargs, env). */
    stopAtOperand?: boolean;
}

export interface Parsed {
    flags: Set<string>;
    /** The last value given for each value option. */
    values: Record<string, string>;
    /** Every value given, for repeatable options (`grep -e a -e b`). */
    all: Record<string, string[]>;
    operands: string[];
    /** A message for a bad option, with the command's name already in front. */
    error?: string;
}

/** A small getopt: bundled short flags (`-la`), values (`-n5`, `-n 5`), long options, `--`. */
export function parseOpts(name: string, args: readonly string[], spec: OptSpec): Parsed {
    const result: Parsed = { flags: new Set(), values: {}, all: {}, operands: [] };
    const flags = spec.flags ?? "";
    const values = spec.values ?? "";
    const addValue = (key: string, value: string) => {
        result.values[key] = value;
        (result.all[key] ??= []).push(value);
    };
    for (let i = 0; i < args.length; i += 1) {
        const arg = args[i]!;
        if (arg === "--") {
            result.operands.push(...args.slice(i + 1));
            break;
        }
        if (arg === "-" || !arg.startsWith("-") || (/^-[0-9.]/.test(arg) && !spec.numeric && !flags.includes(arg[1]!) && !values.includes(arg[1]!))) {
            if (spec.stopAtOperand) {
                result.operands.push(...args.slice(i));
                break;
            }
            result.operands.push(arg);
            continue;
        }
        if (arg.startsWith("--")) {
            const [rawName, inlineValue] = arg.slice(2).split(/=(.*)/s, 2) as [string, string | undefined];
            const key = spec.long?.[rawName];
            if (key === undefined) {
                if (spec.lenientLong) continue;
                result.error = `${name}: unrecognized option '--${rawName}'`;
                return result;
            }
            if (values.includes(key)) {
                const value = inlineValue ?? args[++i];
                if (value === undefined) {
                    result.error = `${name}: option '--${rawName}' requires an argument`;
                    return result;
                }
                addValue(key, value);
            } else result.flags.add(key);
            continue;
        }
        if (spec.numeric && /^-[0-9]+$/.test(arg)) {
            addValue(spec.numeric, arg.slice(1));
            continue;
        }
        // Bundled short options.
        for (let j = 1; j < arg.length; j += 1) {
            const key = arg[j]!;
            if (values.includes(key)) {
                const rest = arg.slice(j + 1);
                const value = rest !== "" ? rest : args[++i];
                if (value === undefined) {
                    result.error = `${name}: option requires an argument -- '${key}'`;
                    return result;
                }
                addValue(key, value);
                break;
            }
            if (flags.includes(key)) result.flags.add(key);
            else {
                result.error = `${name}: invalid option -- '${key}'`;
                return result;
            }
        }
    }
    return result;
}

/** Reports a bad option the way GNU tools do; returns the exit status to use. */
/**
 * Options the real GNU tools have (short letters, and the long names most often typed). When one of
 * these is not simulated, the learner hears that, not a misleading "invalid option".
 */
const REAL_OPTIONS: Readonly<Record<string, { short: string; long?: readonly string[] }>> = {
    ls: { short: "aAbBcCdDfFgGhHiIklLmnNopqQrRsStTuUvwxXZ1", long: ["sort", "time-style", "group-directories-first", "full-time", "block-size", "ignore", "quoting-style", "indicator-style", "format", "time"] },
    cat: { short: "AbeEnstTuv" },
    head: { short: "cnqvz" },
    tail: { short: "cfFnqsvz", long: ["follow", "retry", "pid", "sleep-interval"] },
    cp: { short: "abdfHilLnPpRrsStTuvxZ", long: ["archive", "backup", "preserve", "parents", "update", "interactive", "no-clobber", "symbolic-link", "link"] },
    mv: { short: "bfinStTuvZ", long: ["backup", "update", "interactive", "target-directory", "no-target-directory"] },
    rm: { short: "dfiIrRv", long: ["interactive", "one-file-system", "preserve-root"] },
    mkdir: { short: "mpvZ", long: ["mode"] },
    rmdir: { short: "pv", long: ["ignore-fail-on-non-empty"] },
    touch: { short: "acdfhmrt", long: ["date", "reference", "no-create"] },
    tee: { short: "aip" },
    ln: { short: "bdfFinLPrsStTv", long: ["relative", "no-dereference", "target-directory"] },
    chmod: { short: "cfvR", long: ["reference", "changes", "silent", "quiet"] },
    du: { short: "0abBcdDhHkLlmPsStxX", long: ["max-depth", "apparent-size", "exclude", "threshold", "time", "all", "total", "bytes"] },
    df: { short: "aBhHiklPtTx", long: ["type", "output", "total", "print-type", "inodes"] },
    stat: { short: "cfLt", long: ["terse", "printf", "file-system"] },
    tree: { short: "adfgilnopqrstuxACDFJLPQRSX", long: ["dirsfirst", "noreport", "prune", "du"] },
    diff: { short: "abBcCdDeEfFHiIlLnNpPqrsStTuUvwWxXyZ", long: ["color", "side-by-side", "context", "recursive", "exclude", "ignore-all-space", "suppress-common-lines", "width"] },
    grep: { short: "ABCDEFGHIJLPRTUVZabcdefhilmnoqrsuvwxyz", long: ["color", "colour", "null", "byte-offset", "initial-tab", "label", "line-buffered", "binary-files", "devices", "directories", "null-data", "max-count", "only-matching"] },
    wc: { short: "clLmw", long: ["files0-from", "total"] },
    sort: { short: "bcCdfghiMmnoRrsStTuVz", long: ["random-sort", "parallel", "buffer-size", "temporary-directory", "zero-terminated", "dictionary-order", "general-numeric-sort", "merge", "debug"] },
    uniq: { short: "cdDfisuwz", long: ["skip-fields", "skip-chars", "check-chars", "all-repeated", "group", "zero-terminated"] },
    cut: { short: "bcdfnsz", long: ["complement", "zero-terminated"] },
    tr: { short: "cCdst", long: ["truncate-set1"] },
    seq: { short: "fsw", long: ["format", "separator", "equal-width"] },
    xargs: { short: "0aEdeIiLlnoPprstx", long: ["arg-file", "interactive", "max-procs", "open-tty", "show-limits", "exit"] },
    sed: { short: "bEefilnrsuz", long: ["debug", "follow-symlinks", "line-length", "posix", "sandbox", "separate", "unbuffered", "null-data", "zero-terminated"] },
    nl: { short: "bdfhilnpsvw" },
    tac: { short: "brs" },
    pgrep: { short: "acdfFghilLnoOPrsStuUvwx" },
    pkill: { short: "cefFghinoOPstuUvx" },
    free: { short: "bghklmstvw" },
    id: { short: "aGgnruzZ" },
    less: { short: "abBcCdDeEfFgGhiIjJkKLmMnNoOpPqQrRsStTuUVwWxXyzZ" },
    gzip: { short: "acdfhklLnNqrStvV123456789", long: ["test", "suffix", "synchronous", "rsyncable"] },
    gunzip: { short: "acfhklLnNqrStvV", long: ["test", "suffix"] },
    zcat: { short: "fhlLnqrStvV", long: ["test"] },
    chown: { short: "cfhHLPRv", long: ["reference", "from", "no-dereference", "dereference", "preserve-root"] },
    chgrp: { short: "cfhHLPRv", long: ["reference", "no-dereference", "dereference", "preserve-root"] },
};

/** A real option this practice shell does not have: say so plainly. It costs the learner nothing. */
export function notSimulated(ctx: Ctx, option: string): number {
    const { world } = ctx.shell;
    world.notSimulated = true;
    const flag = same(option);
    const note = L(
        m`the real ${ctx.name} has ${flag}, but this practice shell does not. '${ctx.name} --help' lists what works here.`,
        m`Das echte ${ctx.name} kennt ${flag}, diese Übungs-Shell aber nicht. '${ctx.name} --help' zeigt, was hier geht.`,
    );
    ctx.io.err(`${ctx.name}: ${say(world, note)}\n`);
    return 2;
}

export function optionError(ctx: Ctx, parsed: Parsed): number {
    const real = REAL_OPTIONS[ctx.name];
    const short = /invalid option -- '(.)'/.exec(parsed.error ?? "")?.[1];
    const long = /unrecognized option '--([^'=]+)/.exec(parsed.error ?? "")?.[1];
    if (real && short !== undefined && short !== " " && real.short.includes(short)) return notSimulated(ctx, `-${short}`);
    if (real && long !== undefined && real.long?.includes(long)) return notSimulated(ctx, `--${long}`);
    ctx.io.err(`${parsed.error}\nTry '${ctx.name} --help' for more information.\n`);
    return 2;
}

/** `name: path: message` for an error from the filesystem. */
export function fsFail(ctx: Ctx, error: unknown, path: string, verb?: string): number {
    if (error instanceof FsError) {
        ctx.io.err(`${ctx.name}: ${verb ? `${verb} '${path}'` : path}: ${error.message}\n`);
        return 1;
    }
    throw error;
}

/** Splits text into lines, dropping the empty piece after a final newline. */
export function lines(text: string): string[] {
    if (text === "") return [];
    const parts = text.split("\n");
    if (parts[parts.length - 1] === "") parts.pop();
    return parts;
}

export function joinLines(list: readonly string[]): string {
    return list.length === 0 ? "" : `${list.join("\n")}\n`;
}

/** The input of a text command: the named files in order (`-` is stdin), or stdin when none. */
export function readInputs(
    ctx: Ctx,
    names: readonly string[],
    command = ctx.name,
    /** How this program words a file it cannot read (GNU tools differ here); default `name: message`. */
    describe: (name: string, message: string) => string = (name, message) => `${name}: ${message}`,
): { name: string; text: string }[] | null {
    if (names.length === 0) return [{ name: "-", text: ctx.io.stdin }];
    const out: { name: string; text: string }[] = [];
    let failed = false;
    for (const name of names) {
        if (name === "-") {
            out.push({ name, text: ctx.io.stdin });
            continue;
        }
        try {
            out.push({ name, text: ctx.shell.vfs.readFile(ctx.shell.resolve(name)) });
        } catch (error) {
            if (error instanceof FsError) {
                ctx.io.err(`${command}: ${describe(name, error.message)}\n`);
                failed = true;
            } else throw error;
        }
    }
    return failed && out.length === 0 ? null : out;
}

const POSIX: Record<string, string> = {
    alpha: "a-zA-Z",
    digit: "0-9",
    alnum: "a-zA-Z0-9",
    upper: "A-Z",
    lower: "a-z",
    space: "\\s",
    blank: " \\t",
    punct: "!-\\/:-@\\[-`{-~",
    xdigit: "0-9a-fA-F",
    word: "\\w",
};

/**
 * A JavaScript RegExp for a grep/sed pattern. Basic syntax (the default) treats `( ) { } | + ?` as
 * plain characters and `\( \) \{ \} \| \+ \?` as operators; extended syntax (`-E`) is the other way round.
 */
export function toRegExp(
    pattern: string,
    options: { extended?: boolean; ignoreCase?: boolean; fixed?: boolean; word?: boolean; line?: boolean; global?: boolean } = {},
): RegExp {
    let source = "";
    if (options.fixed) {
        source = pattern.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
    } else {
        const special = options.extended ? "(){}|+?" : "";
        for (let i = 0; i < pattern.length; i += 1) {
            const c = pattern[i]!;
            if (c === "\\") {
                const next = pattern[i + 1];
                i += 1;
                if (next === undefined) source += "\\\\";
                else if ("(){}|+?".includes(next)) source += options.extended ? `\\${next}` : next;
                else if (next === "<" || next === ">") source += "\\b";
                else if (next === "n") source += "\\n";
                else if (next === "t") source += "\\t";
                else if ("wWsSbB".includes(next)) source += `\\${next}`;
                else if (/[0-9]/.test(next)) source += `\\${next}`;
                else source += /[A-Za-z]/.test(next) ? next : `\\${next}`;
            } else if (c === "[") {
                let j = i + 1;
                let body = "";
                if (pattern[j] === "^") {
                    body += "^";
                    j += 1;
                }
                if (pattern[j] === "]") {
                    body += "\\]";
                    j += 1;
                }
                while (j < pattern.length && pattern[j] !== "]") {
                    if (pattern[j] === "[" && pattern[j + 1] === ":") {
                        const end = pattern.indexOf(":]", j + 2);
                        const name = end < 0 ? "" : pattern.slice(j + 2, end);
                        if (POSIX[name]) {
                            body += POSIX[name];
                            j = end + 2;
                            continue;
                        }
                    }
                    body += pattern[j] === "\\" || pattern[j] === "[" ? `\\${pattern[j]}` : pattern[j];
                    j += 1;
                }
                if (pattern[j] === "]") {
                    source += `[${body}]`;
                    i = j;
                } else throw new RegexError(pattern, "Unmatched [, [^, [:, [., or [=");
            } else if (special.includes(c)) {
                source += c;
            } else if ("(){}|+?".includes(c)) {
                source += `\\${c}`;
            } else if (c === "/") {
                source += "\\/";
            } else {
                source += c;
            }
        }
    }
    if (options.word) source = `\\b(?:${source})\\b`;
    if (options.line) source = `^(?:${source})$`;
    const flags = `${options.ignoreCase ? "i" : ""}${options.global ? "g" : ""}s`;
    try {
        return new RegExp(source, flags);
    } catch (error) {
        const text = error instanceof Error ? error.message : "";
        throw new RegexError(pattern, /Unterminated group/.test(text) ? "Unmatched ( or \\(" : /Unmatched '\)'/.test(text) ? "Unmatched ) or \\)" : /Nothing to repeat/.test(text) ? "Invalid preceding regular expression" : /out of order/.test(text) ? "Invalid range end" : "Invalid regular expression");
    }
}

export class RegexError extends Error {
    constructor(
        readonly pattern: string,
        /** The complaint, worded like GNU grep's. */
        readonly reason = "Invalid regular expression",
    ) {
        super(`Invalid regular expression: ${pattern}`);
    }
}

/** Parses `1,3`, `2-4`, `5-` and `-3` into a membership test. */
export function parseRanges(spec: string): ((index: number) => boolean) | null {
    const tests: ((index: number) => boolean)[] = [];
    for (const piece of spec.split(",")) {
        const match = /^(\d*)-(\d*)$/.exec(piece);
        if (match && (match[1] || match[2])) {
            const from = match[1] ? Number(match[1]) : 1;
            const to = match[2] ? Number(match[2]) : Infinity;
            tests.push(index => index >= from && index <= to);
        } else if (/^\d+$/.test(piece)) {
            tests.push(index => index === Number(piece));
        } else return null;
    }
    return index => tests.some(test => test(index));
}

export const collator = new Intl.Collator("en");
