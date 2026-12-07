import type { Ctx } from "../types";
import { FsError } from "../vfs";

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
export function optionError(ctx: Ctx, parsed: Parsed): number {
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
                ctx.io.err(`${command}: ${name}: ${error.message}\n`);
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
                } else source += "\\[";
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
    } catch {
        throw new RegexError(pattern);
    }
}

export class RegexError extends Error {
    constructor(readonly pattern: string) {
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
