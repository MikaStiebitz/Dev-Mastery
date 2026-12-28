/** Programs that work on text: grep, sed, sort, uniq, cut, tr, wc, ... */

import { byteSize } from "../archive";
import { evalArith } from "../arith";
import type { NativeCommand } from "../types";
import { FsError, joinPath } from "../vfs";
import { globToRegExp } from "../glob";
import { collator, joinLines, lines, optionError, parseOpts, parseRanges, readInputs, RegexError, toRegExp } from "./util";

// ── grep ────────────────────────────────────────────────────────────────────

const grep: NativeCommand = ctx => {
    const parsed = parseOpts("grep", ctx.args, {
        flags: "ivnclLrRwxEFoqhHsaPyIz",
        // j, k and d stand for the long options --include, --exclude and --exclude-dir.
        values: "emABCfjkd",
        numeric: "C",
        long: {
            "ignore-case": "i",
            "invert-match": "v",
            "line-number": "n",
            count: "c",
            recursive: "r",
            "word-regexp": "w",
            "line-regexp": "x",
            "extended-regexp": "E",
            "fixed-strings": "F",
            "only-matching": "o",
            quiet: "q",
            silent: "q",
            "files-with-matches": "l",
            "files-without-match": "L",
            "no-filename": "h",
            "with-filename": "H",
            regexp: "e",
            "max-count": "m",
            "after-context": "A",
            "before-context": "B",
            context: "C",
            include: "j",
            exclude: "k",
            "exclude-dir": "d",
        },
        lenientLong: true,
    });
    if (parsed.error) return optionError(ctx, parsed);
    const patterns = parsed.all.e ? [...parsed.all.e] : [];
    const operands = [...parsed.operands];
    if (patterns.length === 0) {
        const first = operands.shift();
        if (first === undefined) {
            ctx.io.err("Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.\n");
            return 2;
        }
        patterns.push(...first.split("\n"));
    }
    let regexes: RegExp[];
    try {
        regexes = patterns.map(pattern => {
            // -P is Perl syntax, which is what JavaScript speaks: \d, \w, lookarounds and all.
            if (parsed.flags.has("P")) {
                let source = pattern;
                if (parsed.flags.has("w")) source = `\\b(?:${source})\\b`;
                if (parsed.flags.has("x")) source = `^(?:${source})$`;
                try {
                    return new RegExp(source, parsed.flags.has("i") ? "i" : "");
                } catch {
                    throw new RegexError(pattern);
                }
            }
            return toRegExp(pattern, {
                extended: parsed.flags.has("E"),
                ignoreCase: parsed.flags.has("i") || parsed.flags.has("y"),
                fixed: parsed.flags.has("F"),
                word: parsed.flags.has("w"),
                line: parsed.flags.has("x"),
            });
        });
    } catch (error) {
        if (error instanceof RegexError) {
            ctx.io.err(`grep: ${error.reason}\n`);
            return 2;
        }
        throw error;
    }
    const invert = parsed.flags.has("v");
    const recursive = parsed.flags.has("r") || parsed.flags.has("R");
    const after = Number(parsed.values.A ?? parsed.values.C ?? 0);
    const before = Number(parsed.values.B ?? parsed.values.C ?? 0);
    const max = parsed.values.m ? Number(parsed.values.m) : Infinity;
    const vfs = ctx.shell.vfs;
    const includeGlob = parsed.values.j ? globToRegExp(parsed.values.j) : null;
    const excludeGlob = parsed.values.k ? globToRegExp(parsed.values.k) : null;
    const excludeDir = parsed.values.d ? globToRegExp(parsed.values.d) : null;

    // The files to read: named files, or everything below a directory with -r.
    const targets: { shown: string; read: () => string | Error }[] = [];
    const addFile = (shown: string, path: string) => {
        targets.push({
            shown,
            read: () => {
                try {
                    return vfs.readFile(path);
                } catch (error) {
                    return error as Error;
                }
            },
        });
    };
    let bareRecursive = false;
    if (operands.length === 0) {
        if (recursive) {
            bareRecursive = true;
            operands.push(".");
        } else targets.push({ shown: "(standard input)", read: () => ctx.io.stdin });
    }
    let status = 1;
    let errored = false;
    for (const operand of operands) {
        if (operand === "-") {
            targets.push({ shown: "(standard input)", read: () => ctx.io.stdin });
            continue;
        }
        const path = ctx.shell.resolve(operand);
        let node;
        try {
            node = vfs.lookup(path);
        } catch (error) {
            if (!parsed.flags.has("s")) ctx.io.err(`grep: ${operand}: ${error instanceof FsError ? error.message : "error"}\n`);
            errored = true;
            continue;
        }
        if (!node) {
            if (!parsed.flags.has("s")) ctx.io.err(`grep: ${operand}: No such file or directory\n`);
            errored = true;
            continue;
        }
        if (node.type === "dir") {
            if (!recursive) {
                if (!parsed.flags.has("s")) ctx.io.err(`grep: ${operand}: Is a directory\n`);
                errored = true;
                continue;
            }
            vfs.walk(path, (entry, entryNode) => {
                if (entryNode.type !== "file") return;
                const name = entry.slice(entry.lastIndexOf("/") + 1);
                if (includeGlob && !includeGlob.test(name)) return;
                if (excludeGlob && excludeGlob.test(name)) return;
                const relative = entry.slice(path.length).replace(/^\//, "");
                if (excludeDir && relative.split("/").slice(0, -1).some(part => excludeDir.test(part))) return;
                const shown = bareRecursive ? relative : joinPath(operand.replace(/\/$/, "") || "/", relative).replace(/^\/\//, "/");
                addFile(shown, entry);
            });
        } else addFile(operand, path);
    }

    const showNames = parsed.flags.has("H") || (!parsed.flags.has("h") && (targets.length > 1 || recursive));
    const quiet = parsed.flags.has("q");

    for (const target of targets) {
        const content = target.read();
        if (content instanceof Error) {
            if (!parsed.flags.has("s")) ctx.io.err(`grep: ${target.shown}: ${content instanceof FsError ? content.message : content.message}\n`);
            errored = true;
            continue;
        }
        const rows = lines(content);
        const wanted = rows.map(row => regexes.some(regex => regex.test(row)) !== invert);
        const matchedRows = wanted.map((hit, index) => (hit ? index : -1)).filter(index => index >= 0).slice(0, max);
        const matchSet = new Set(matchedRows);
        if (matchedRows.length > 0) status = 0;
        if (quiet) {
            if (matchedRows.length > 0) return 0;
            continue;
        }
        if (parsed.flags.has("l")) {
            if (matchedRows.length > 0) ctx.io.out(`${target.shown}\n`);
            continue;
        }
        if (parsed.flags.has("L")) {
            if (matchedRows.length === 0) ctx.io.out(`${target.shown}\n`);
            continue;
        }
        if (parsed.flags.has("c")) {
            ctx.io.out(`${showNames ? `${target.shown}:` : ""}${matchedRows.length}\n`);
            continue;
        }
        if (parsed.flags.has("o") && !invert) {
            for (const index of matchedRows) {
                for (const regex of regexes) {
                    const global = new RegExp(regex.source, regex.flags.includes("g") ? regex.flags : `${regex.flags}g`);
                    for (const match of rows[index]!.matchAll(global)) {
                        if (match[0] === "") continue;
                        ctx.io.out(`${showNames ? `${target.shown}:` : ""}${parsed.flags.has("n") ? `${index + 1}:` : ""}${match[0]}\n`);
                    }
                }
            }
            continue;
        }
        // Lines to print: matches plus their context.
        const shown = new Set<number>();
        for (const index of matchedRows) {
            for (let k = Math.max(0, index - before); k <= Math.min(rows.length - 1, index + after); k += 1) shown.add(k);
        }
        let previous = -2;
        for (const index of [...shown].sort((a, b) => a - b)) {
            if ((before > 0 || after > 0) && previous >= 0 && index > previous + 1) ctx.io.out("--\n");
            const separator = matchSet.has(index) ? ":" : "-";
            ctx.io.out(`${showNames ? `${target.shown}${separator}` : ""}${parsed.flags.has("n") ? `${index + 1}${separator}` : ""}${rows[index]}\n`);
            previous = index;
        }
    }
    return errored ? 2 : status;
};

// ── wc, sort, uniq, cut, tr, ... ────────────────────────────────────────────

const wc: NativeCommand = ctx => {
    const parsed = parseOpts("wc", ctx.args, { flags: "lwcmL", long: { lines: "l", words: "w", bytes: "c", chars: "m", "max-line-length": "L" } });
    if (parsed.error) return optionError(ctx, parsed);
    const any = ["l", "w", "c", "m", "L"].some(flag => parsed.flags.has(flag));
    const want = { l: !any || parsed.flags.has("l"), w: !any || parsed.flags.has("w"), c: !any || parsed.flags.has("c"), m: parsed.flags.has("m"), L: parsed.flags.has("L") };
    const inputs = readInputs(ctx, parsed.operands);
    if (!inputs) return 1;
    const rows = inputs.map(input => ({
        name: input.name === "-" && parsed.operands.length === 0 ? "" : input.name,
        l: (input.text.match(/\n/g) ?? []).length,
        w: input.text.split(/\s+/).filter(word => word !== "").length,
        // An archive counts as the size it has on a disk, as `ls -l` shows it.
        c: byteSize(input.text),
        m: [...input.text].length,
        L: Math.max(0, ...input.text.split("\n").map(row => [...row].length)),
    }));
    const usesStdin = inputs.some(input => input.name === "-");
    if (rows.length > 1) {
        rows.push({ name: "total", l: 0, w: 0, c: 0, m: 0, L: 0 });
        for (const row of rows.slice(0, -1)) {
            const total = rows[rows.length - 1]!;
            total.l += row.l;
            total.w += row.w;
            total.c += row.c;
            total.m += row.m;
            total.L = Math.max(total.L, row.L);
        }
    }
    const columns = (["l", "w", "m", "c", "L"] as const).filter(key => want[key]);
    // Like GNU wc: one number alone is not padded; otherwise the columns are as wide as the byte
    // count of all files together (and 7 when a pipe is read, whose size is not known up front).
    const width =
        columns.length === 1 && rows.length === 1
            ? 0
            : usesStdin
              ? 7
              : String(rows[rows.length - 1]!.c).length;
    for (const row of rows) {
        const cells = columns.map(key => String(row[key]).padStart(width));
        ctx.io.out(`${cells.join(" ")}${row.name ? ` ${row.name}` : ""}\n`);
    }
    return 0;
};

function sortKey(text: string, key: { field: number; end?: number }, separator: string | undefined): string {
    const fields = separator === undefined ? text.split(/(?<=\S)(?=\s)/) : text.split(separator);
    const picked = fields.slice(key.field - 1, key.end ?? key.field);
    const joined = picked.join(separator ?? "");
    return separator === undefined ? joined.replace(/^\s+/, "") : joined;
}

function leadingNumber(text: string): number {
    const match = /^\s*(-?\d+(?:\.\d+)?)/.exec(text);
    return match ? Number(match[1]) : 0;
}

function humanNumber(text: string): number {
    const match = /^\s*(-?\d+(?:\.\d+)?)([KMGTkmgt]?)/.exec(text);
    if (!match) return 0;
    const unit = { "": 0, k: 1, m: 2, g: 3, t: 4 }[match[2]!.toLowerCase() as "" | "k" | "m" | "g" | "t"];
    return Number(match[1]) * 1024 ** unit;
}

const sort: NativeCommand = ctx => {
    const parsed = parseOpts("sort", ctx.args, {
        flags: "rnufhVbcCsM",
        values: "ktTo",
        long: {
            reverse: "r",
            numeric: "n",
            "numeric-sort": "n",
            unique: "u",
            "ignore-case": "f",
            "human-numeric-sort": "h",
            "version-sort": "V",
            "month-sort": "M",
            "ignore-leading-blanks": "b",
            stable: "s",
            key: "k",
            "field-separator": "t",
            output: "o",
            check: "c",
        },
        lenientLong: true,
    });
    if (parsed.error) return optionError(ctx, parsed);
    let unreadable = false;
    const inputs = readInputs(ctx, parsed.operands, "sort", (name, message) => {
        unreadable = true;
        return message === "Is a directory" ? `read failed: ${name}: ${message}` : `cannot read: ${name}: ${message}`;
    });
    if (!inputs || unreadable) return 2;
    const all = inputs.flatMap(input => lines(input.text));
    const separator = parsed.values.t;
    const keys = (parsed.all.k ?? []).map(spec => {
        const match = /^(\d+)(?:\.\d+)?(?:,(\d+))?/.exec(spec);
        return match ? { field: Number(match[1]), end: match[2] ? Number(match[2]) : undefined, numeric: /n/.test(spec), reverse: /r/.test(spec) } : { field: 1 };
    });
    const numeric = parsed.flags.has("n");
    const human = parsed.flags.has("h");
    const fold = parsed.flags.has("f");
    const compareText = (a: string, b: string, asNumber: boolean, asHuman: boolean): number => {
        if (asHuman) return humanNumber(a) - humanNumber(b);
        if (asNumber) return leadingNumber(a) - leadingNumber(b);
        if (parsed.flags.has("V")) return a.localeCompare(b, "en", { numeric: true });
        return fold ? collator.compare(a.toLowerCase(), b.toLowerCase()) : collator.compare(a, b);
    };
    const keyOf = (line: string) => (keys.length === 0 ? [line] : keys.map(key => sortKey(line, key, separator)));
    const compare = (a: string, b: string): number => {
        const left = keyOf(a);
        const right = keyOf(b);
        for (let index = 0; index < left.length; index += 1) {
            const key = keys[index] as { numeric?: boolean; reverse?: boolean } | undefined;
            let result = compareText(left[index]!, right[index]!, numeric || Boolean(key?.numeric), human);
            if (key?.reverse) result = -result;
            if (result !== 0) return result;
        }
        return 0;
    };
    const stable = all.map((line, index) => ({ line, index }));
    stable.sort((a, b) => {
        const result = compare(a.line, b.line);
        if (result !== 0) return parsed.flags.has("r") ? -result : result;
        // Last resort: the whole line, unless sorting is to be stable.
        if (parsed.flags.has("s") || parsed.flags.has("u")) return a.index - b.index;
        // Lines whose keys tie are ordered by the whole line, as GNU sort does (`sort -k2` included).
        const whole = collator.compare(a.line, b.line);
        return parsed.flags.has("r") ? -whole : whole;
    });
    let result = stable.map(entry => entry.line);
    if (parsed.flags.has("u")) result = result.filter((line, index) => index === 0 || compare(result[index - 1]!, line) !== 0);
    if (parsed.flags.has("c") || parsed.flags.has("C")) {
        // -c only checks: the first line that is out of order is reported.
        const reverse = parsed.flags.has("r") ? -1 : 1;
        const disorder = all.findIndex((line, index) => index > 0 && (compare(all[index - 1]!, line) || collator.compare(all[index - 1]!, line)) * reverse > 0);
        if (disorder < 0) return 0;
        if (parsed.flags.has("c")) ctx.io.err(`sort: ${parsed.operands[0] ?? "-"}:${disorder + 1}: disorder: ${all[disorder]}\n`);
        return 1;
    }
    if (parsed.values.o !== undefined) {
        try {
            ctx.shell.vfs.writeFile(ctx.shell.resolve(parsed.values.o), joinLines(result));
        } catch (error) {
            ctx.io.err(`sort: open failed: ${parsed.values.o}: ${error instanceof FsError ? error.message : "error"}\n`);
            return 2;
        }
        return 0;
    }
    ctx.io.out(joinLines(result));
    return 0;
};

const uniq: NativeCommand = ctx => {
    const parsed = parseOpts("uniq", ctx.args, { flags: "cduiD", long: { count: "c", repeated: "d", unique: "u", "ignore-case": "i" } });
    if (parsed.error) return optionError(ctx, parsed);
    const inputs = readInputs(ctx, parsed.operands.slice(0, 1));
    if (!inputs) return 1;
    const groups: { text: string; count: number }[] = [];
    for (const row of lines(inputs[0]!.text)) {
        const last = groups[groups.length - 1];
        const same = last && (parsed.flags.has("i") ? last.text.toLowerCase() === row.toLowerCase() : last.text === row);
        if (same) last.count += 1;
        else groups.push({ text: row, count: 1 });
    }
    for (const group of groups) {
        if (parsed.flags.has("d") && group.count < 2) continue;
        if (parsed.flags.has("u") && group.count > 1) continue;
        ctx.io.out(`${parsed.flags.has("c") ? `${String(group.count).padStart(7)} ` : ""}${group.text}\n`);
    }
    return 0;
};

const cut: NativeCommand = ctx => {
    const parsed = parseOpts("cut", ctx.args, { flags: "s~", values: "dfcbO", long: { delimiter: "d", fields: "f", characters: "c", bytes: "b", "only-delimited": "s", "output-delimiter": "O", complement: "~" } });
    if (parsed.error) return optionError(ctx, parsed);
    const spec = parsed.values.f ?? parsed.values.c ?? parsed.values.b;
    if (spec === undefined) {
        ctx.io.err("cut: you must specify a list of bytes, characters, or fields\nTry 'cut --help' for more information.\n");
        return 1;
    }
    if (/(^|,)0*(-|,|$)/.test(spec) && /(^|,)0+(-|,|$)/.test(spec)) {
        ctx.io.err(`cut: ${parsed.values.f !== undefined ? "fields" : "byte/character positions"} are numbered from 1\nTry 'cut --help' for more information.\n`);
        return 1;
    }
    const ranges = parseRanges(spec);
    // --complement (key "~", which no short option uses) keeps everything the list does not name.
    const test = ranges && parsed.flags.has("~") ? (position: number) => !ranges(position) : ranges;
    if (!test) {
        ctx.io.err(`cut: invalid field range\nTry 'cut --help' for more information.\n`);
        return 1;
    }
    if (parsed.values.d !== undefined && [...parsed.values.d].length !== 1) {
        ctx.io.err("cut: the delimiter must be a single character\nTry 'cut --help' for more information.\n");
        return 1;
    }
    const inputs = readInputs(ctx, parsed.operands);
    if (!inputs) return 1;
    const delimiter = parsed.values.d ?? "\t";
    for (const input of inputs) {
        for (const row of lines(input.text)) {
            if (parsed.values.f !== undefined) {
                if (!row.includes(delimiter)) {
                    if (!parsed.flags.has("s")) ctx.io.out(`${row}\n`);
                    continue;
                }
                ctx.io.out(`${row.split(delimiter).filter((_, index) => test(index + 1)).join(parsed.values.O ?? delimiter)}\n`);
            } else {
                ctx.io.out(`${[...row].filter((_, index) => test(index + 1)).join("")}\n`);
            }
        }
    }
    return 0;
};

function expandSet(set: string): string[] {
    const classes: Record<string, string> = {
        "[:upper:]": "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
        "[:lower:]": "abcdefghijklmnopqrstuvwxyz",
        "[:digit:]": "0123456789",
        "[:alpha:]": "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
        "[:alnum:]": "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
        "[:space:]": " \t\n\r\f\v",
        "[:blank:]": " \t",
        "[:punct:]": "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~",
    };
    const out: string[] = [];
    for (let i = 0; i < set.length; i += 1) {
        const rest = set.slice(i);
        const klass = Object.keys(classes).find(name => rest.startsWith(name));
        if (klass) {
            out.push(...classes[klass]!);
            i += klass.length - 1;
            continue;
        }
        let ch = set[i]!;
        if (ch === "\\") {
            const next = set[i + 1];
            i += 1;
            ch = next === "n" ? "\n" : next === "t" ? "\t" : next === "r" ? "\r" : (next ?? "\\");
        }
        if (set[i + 1] === "-" && i + 2 < set.length) {
            const end = set[i + 2]!;
            for (let code = ch.charCodeAt(0); code <= end.charCodeAt(0); code += 1) out.push(String.fromCharCode(code));
            i += 2;
        } else out.push(ch);
    }
    return out;
}

const tr: NativeCommand = ctx => {
    const parsed = parseOpts("tr", ctx.args, { flags: "dsc", long: { delete: "d", squeeze: "s", complement: "c" } });
    if (parsed.error) return optionError(ctx, parsed);
    const [first, second] = parsed.operands;
    const deleting = parsed.flags.has("d");
    const squeezing = parsed.flags.has("s");
    if (first === undefined) {
        ctx.io.err(`tr: missing operand\nTry 'tr --help' for more information.\n`);
        return 1;
    }
    if (!deleting && !squeezing && second === undefined) {
        ctx.io.err(`tr: missing operand after ‘${first}’\nTwo strings must be given when translating.\nTry 'tr --help' for more information.\n`);
        return 1;
    }
    // tr reads standard input only: a file name is one operand too many.
    const allowed = deleting && !squeezing ? 1 : 2;
    if (parsed.operands.length > allowed) {
        ctx.io.err(
            `tr: extra operand ‘${parsed.operands[allowed]}’\n${deleting && !squeezing ? "Only one string may be given when deleting without squeezing repeats.\n" : ""}Try 'tr --help' for more information.\n`,
        );
        return 1;
    }
    let from = expandSet(first);
    if (parsed.flags.has("c")) {
        const all = Array.from({ length: 128 }, (_, code) => String.fromCharCode(code));
        from = all.filter(ch => !from.includes(ch));
    }
    const to = second === undefined ? [] : expandSet(second);
    let result = "";
    let previous = "";
    for (const ch of ctx.io.stdin) {
        const index = from.indexOf(ch);
        let mapped = ch;
        if (index >= 0) {
            if (parsed.flags.has("d") && !(parsed.flags.has("s") && second !== undefined)) continue;
            if (to.length > 0) mapped = to[Math.min(index, to.length - 1)]!;
        }
        const squeezeSet = parsed.flags.has("s") ? (second !== undefined ? to : from) : [];
        if (squeezeSet.includes(mapped) && mapped === previous) continue;
        result += mapped;
        previous = mapped;
    }
    ctx.io.out(result);
    return 0;
};

const rev: NativeCommand = ctx => {
    const inputs = readInputs(ctx, ctx.args.filter(arg => !arg.startsWith("-")));
    if (!inputs) return 1;
    for (const input of inputs) for (const row of lines(input.text)) ctx.io.out(`${[...row].reverse().join("")}\n`);
    return 0;
};

const tac: NativeCommand = ctx => {
    const inputs = readInputs(ctx, ctx.args.filter(arg => !arg.startsWith("-")));
    if (!inputs) return 1;
    for (const input of inputs) ctx.io.out(joinLines(lines(input.text).reverse()));
    return 0;
};

const nl: NativeCommand = ctx => {
    const inputs = readInputs(ctx, ctx.args.filter(arg => !arg.startsWith("-")));
    if (!inputs) return 1;
    let n = 0;
    for (const input of inputs) {
        for (const row of lines(input.text)) ctx.io.out(row === "" ? "\n" : `${String(++n).padStart(6)}\t${row}\n`);
    }
    return 0;
};

const seq: NativeCommand = ctx => {
    const parsed = parseOpts("seq", ctx.args, { flags: "w", values: "s" });
    const numbers = parsed.operands.map(Number);
    if (numbers.length === 0 || numbers.some(Number.isNaN)) {
        ctx.io.err(`seq: ${numbers.length === 0 ? "missing operand" : `invalid floating point argument: '${parsed.operands.find(operand => Number.isNaN(Number(operand)))}'`}\nTry 'seq --help' for more information.\n`);
        return 1;
    }
    const [from, step, to] = numbers.length === 1 ? [1, 1, numbers[0]!] : numbers.length === 2 ? [numbers[0]!, 1, numbers[1]!] : [numbers[0]!, numbers[1]!, numbers[2]!];
    if (step === 0) return 1;
    const out: string[] = [];
    for (let value = from; step > 0 ? value <= to : value >= to; value += step) {
        out.push(String(Math.round(value * 1e9) / 1e9));
        if (out.length > 10_000) break;
    }
    if (out.length === 0) return 0;
    const width = parsed.flags.has("w") ? Math.max(...out.map(item => item.length)) : 0;
    ctx.io.out(`${out.map(item => item.padStart(width, "0")).join(parsed.values.s ?? "\n")}\n`);
    return 0;
};

const expr: NativeCommand = ctx => {
    const text = ctx.args.join(" ");
    if (ctx.args.length === 0) {
        ctx.io.err("expr: missing operand\nTry 'expr --help' for more information.\n");
        return 2;
    }
    if (ctx.args[0] === "length" && ctx.args[1] !== undefined) {
        ctx.io.out(`${[...ctx.args[1]].length}\n`);
        return 0;
    }
    // One argument is printed as it is: `expr 1+2` needs spaces to be a sum.
    if (ctx.args.length === 1) {
        ctx.io.out(`${ctx.args[0]}\n`);
        return ctx.args[0] === "" || ctx.args[0] === "0" ? 1 : 0;
    }
    if (ctx.args.length === 3 && ["=", "!="].includes(ctx.args[1]!) && !(/^-?\d+$/.test(ctx.args[0]!) && /^-?\d+$/.test(ctx.args[2]!))) {
        const same = ctx.args[0] === ctx.args[2];
        const result = ctx.args[1] === "=" ? same : !same;
        ctx.io.out(`${result ? 1 : 0}\n`);
        return result ? 0 : 1;
    }
    try {
        const value = evalArith(text.replace(/\\/g, ""), { get: () => undefined, set: () => {} });
        ctx.io.out(`${value}\n`);
        return value === 0 ? 1 : 0;
    } catch {
        // A string comparison or something expr's own grammar has: keep it simple.
        if (ctx.args.length === 3 && ["=", "!="].includes(ctx.args[1]!)) {
            const same = ctx.args[0] === ctx.args[2];
            const result = ctx.args[1] === "=" ? same : !same;
            ctx.io.out(`${result ? 1 : 0}\n`);
            return result ? 0 : 1;
        }
        ctx.io.err("expr: syntax error\n");
        return 2;
    }
};

const xargs: NativeCommand = ctx => {
    const parsed = parseOpts("xargs", ctx.args, { flags: "0rt", values: "nIdLP", long: { "no-run-if-empty": "r", "max-args": "n", null: "0", verbose: "t", "max-lines": "L" }, stopAtOperand: true });
    if (parsed.error) return optionError(ctx, parsed);
    const command = parsed.operands.length > 0 ? parsed.operands : ["echo"];
    const items: string[] = [];
    if (parsed.flags.has("0")) items.push(...ctx.io.stdin.split("\0").filter(item => item !== ""));
    else if (parsed.values.d !== undefined) items.push(...ctx.io.stdin.replace(/\n$/, "").split(parsed.values.d === "\\n" ? "\n" : parsed.values.d));
    else if (parsed.values.I || parsed.values.L) items.push(...lines(ctx.io.stdin).filter(line => line.trim() !== ""));
    else {
        const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
        for (const match of ctx.io.stdin.matchAll(re)) items.push(match[1] ?? match[2] ?? match[3]!);
    }
    if (items.length === 0 && parsed.flags.has("r")) return 0;
    const placeholder = parsed.values.I;
    let status = 0;
    const run = (argv: string[]) => {
        if (status === 127) return;
        if (parsed.flags.has("t")) ctx.io.err(`${argv.join(" ")}\n`);
        // A command xargs cannot start is its own error, not the shell's.
        const code = ctx.shell.runArgv(argv, { ...ctx.io, err: text => ctx.io.err(text.replace(/^bash: (.+): command not found\n$/, "xargs: $1: No such file or directory\n")) });
        if (code === 127) status = 127;
        else if (code !== 0) status = 123;
    };
    if (placeholder) {
        for (const item of items) run(command.map(part => part.split(placeholder).join(item)));
    } else if (parsed.values.L) {
        const size = Math.max(1, Number(parsed.values.L) || 1);
        for (let index = 0; index < items.length; index += size) run([...command, ...items.slice(index, index + size).flatMap(line => line.split(/\s+/).filter(word => word !== ""))]);
    } else if (parsed.values.n) {
        const size = Number(parsed.values.n);
        for (let index = 0; index < items.length; index += size) run([...command, ...items.slice(index, index + size)]);
    } else run([...command, ...items]);
    return status;
};

// ── sed ─────────────────────────────────────────────────────────────────────

/** A sed script error, with the position sed would name. */
class SedError extends Error {
    constructor(
        message: string,
        readonly char: number,
    ) {
        super(message);
    }
}

interface SedCommand {
    from?: number | "$" | RegExp;
    to?: number | "$" | RegExp;
    negate: boolean;
    op: "s" | "p" | "d" | "y" | "q" | "=" | "a" | "i" | "c";
    regex?: RegExp;
    replacement?: string;
    print?: boolean;
    /** `s/a/b/2`: only this match in the line is replaced. */
    nth?: number;
    map?: Map<string, string>;
    text?: string;
}

function parseSed(script: string, extended: boolean): SedCommand[] {
    const commands: SedCommand[] = [];
    let i = 0;
    const skipSpace = () => {
        while (i < script.length && /[\s;]/.test(script[i]!)) i += 1;
    };
    const readAddress = (): number | "$" | RegExp | undefined => {
        const c = script[i];
        if (c === undefined) return undefined;
        if (/\d/.test(c)) {
            let j = i;
            while (j < script.length && /\d/.test(script[j]!)) j += 1;
            const value = Number(script.slice(i, j));
            i = j;
            return value;
        }
        if (c === "$") {
            i += 1;
            return "$";
        }
        if (c === "/") {
            let j = i + 1;
            let pattern = "";
            while (j < script.length && script[j] !== "/") {
                if (script[j] === "\\" && script[j + 1] === "/") {
                    pattern += "/";
                    j += 2;
                } else pattern += script[j++];
            }
            i = j + 1;
            const flags = script[i] === "I" ? (i += 1, true) : false;
            return toRegExp(pattern, { extended, ignoreCase: flags });
        }
        return undefined;
    };
    for (skipSpace(); i < script.length; skipSpace()) {
        const command: SedCommand = { negate: false, op: "p" };
        command.from = readAddress();
        if (command.from !== undefined && script[i] === ",") {
            i += 1;
            command.to = readAddress();
        }
        while (script[i] === " ") i += 1;
        if (script[i] === "!") {
            command.negate = true;
            i += 1;
        }
        const op = script[i++];
        if (op === "s") {
            const delimiter = script[i++]!;
            const readPart = () => {
                let part = "";
                while (i < script.length && script[i] !== delimiter) {
                    if (script[i] === "\\" && script[i + 1] === delimiter) {
                        part += delimiter;
                        i += 2;
                    } else if (script[i] === "\\") {
                        part += script.slice(i, i + 2);
                        i += 2;
                    } else part += script[i++];
                }
                // Like sed itself: all three delimiters have to be there (s/old/new/).
                if (script[i] !== delimiter) throw new SedError("unterminated `s' command", script.length);
                i += 1;
                return part;
            };
            const pattern = readPart();
            const replacement = readPart();
            let flagsText = "";
            while (i < script.length && /[gpiI0-9]/.test(script[i]!)) flagsText += script[i++];
            if (i < script.length && !/[\s;}]/.test(script[i]!)) throw new SedError("unknown option to `s'", i + 1);
            const nth = Number(/[0-9]+/.exec(flagsText)?.[0] ?? 0);
            if (nth > 0) command.nth = nth;
            command.op = "s";
            command.regex = toRegExp(pattern, { extended, ignoreCase: /[iI]/.test(flagsText), global: flagsText.includes("g") });
            command.replacement = replacement;
            command.print = flagsText.includes("p");
        } else if (op === "y") {
            const delimiter = script[i++]!;
            let a = "";
            let b = "";
            while (i < script.length && script[i] !== delimiter) a += script[i++];
            i += 1;
            while (i < script.length && script[i] !== delimiter) b += script[i++];
            i += 1;
            command.op = "y";
            command.map = new Map([...a].map((ch, index) => [ch, [...b][index] ?? ch]));
        } else if (op === "p" || op === "d" || op === "q" || op === "=") {
            command.op = op;
        } else if (op === "a" || op === "i" || op === "c") {
            let text = "";
            if (script[i] === "\\") i += 1;
            while (script[i] === " ") i += 1;
            while (i < script.length && script[i] !== "\n") text += script[i++];
            command.op = op;
            command.text = text;
        } else if (op === undefined) {
            throw new SedError("missing command", script.length);
        } else {
            throw new SedError(`unknown command: \`${op}'`, i);
        }
        commands.push(command);
    }
    return commands;
}

function sedReplacement(template: string): (match: RegExpMatchArray) => string {
    return match => {
        let out = "";
        for (let i = 0; i < template.length; i += 1) {
            const c = template[i]!;
            if (c === "\\") {
                const next = template[i + 1];
                i += 1;
                if (next !== undefined && /[0-9]/.test(next)) out += match[Number(next)] ?? "";
                else if (next === "n") out += "\n";
                else if (next === "t") out += "\t";
                else out += next ?? "\\";
            } else if (c === "&") out += match[0];
            else out += c;
        }
        return out;
    };
}

const sed: NativeCommand = ctx => {
    // -i may carry a backup suffix: `sed -i.bak ...` keeps the old file as name.bak.
    let backupSuffix = "";
    const args = ctx.args.map(arg => {
        const match = /^(?:-i(.+)|--in-place=(.+))$/.exec(arg);
        if (!match || /^-i[nErsz]*$/.test(arg)) return arg;
        backupSuffix = match[1] ?? match[2] ?? "";
        return "-i";
    });
    const parsed = parseOpts("sed", args, { flags: "nErisz", values: "ef", long: { quiet: "n", silent: "n", "regexp-extended": "E", expression: "e", "in-place": "i" }, lenientLong: true });
    if (parsed.error) return optionError(ctx, parsed);
    const operands = [...parsed.operands];
    const scripts = parsed.all.e ? [...parsed.all.e] : [];
    if (scripts.length === 0) {
        const script = operands.shift();
        if (script === undefined) {
            ctx.io.err("Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n");
            return 1;
        }
        scripts.push(script);
    }
    let commands: SedCommand[];
    try {
        commands = parseSed(scripts.join("\n"), parsed.flags.has("E") || parsed.flags.has("r"));
    } catch (error) {
        const script = scripts.join("\n");
        const message = error instanceof RegexError ? error.reason : (error as Error).message;
        ctx.io.err(`sed: -e expression #1, char ${error instanceof SedError ? error.char : script.length}: ${message}\n`);
        return 1;
    }
    const inPlace = parsed.flags.has("i");
    const quiet = parsed.flags.has("n");

    const process = (text: string): string => {
        const rows = lines(text);
        const out: string[] = [];
        const active = new Map<SedCommand, boolean>();
        let quit = false;
        rows.forEach((original, index) => {
            if (quit) return;
            const lineNo = index + 1;
            const last = index === rows.length - 1;
            let row = original;
            let deleted = false;
            const matchAddress = (address: number | "$" | RegExp | undefined, current: string) =>
                address === undefined ? true : address === "$" ? last : typeof address === "number" ? lineNo === address : address.test(current);
            for (const command of commands) {
                let selected: boolean;
                if (command.from === undefined) selected = true;
                else if (command.to === undefined) selected = matchAddress(command.from, row);
                else {
                    const running = active.get(command) ?? false;
                    if (!running && matchAddress(command.from, row)) {
                        active.set(command, true);
                        selected = true;
                        if (typeof command.to === "number" && command.to <= lineNo) active.set(command, false);
                    } else if (running) {
                        selected = true;
                        if (matchAddress(command.to, row)) active.set(command, false);
                    } else selected = false;
                }
                if (command.negate) selected = !selected;
                if (!selected) continue;
                switch (command.op) {
                    case "s": {
                        const replace = sedReplacement(command.replacement ?? "");
                        const regex = command.regex!;
                        const before = row;
                        if (command.nth) {
                            // s/a/b/2 changes the second match only (with g: the second and all after it).
                            let seen = 0;
                            const all = new RegExp(regex.source, regex.flags.includes("g") ? regex.flags : `${regex.flags}g`);
                            row = row.replace(all, (...found) => {
                                seen += 1;
                                const hit = regex.global ? seen >= command.nth! : seen === command.nth;
                                return hit ? replace(found as unknown as RegExpMatchArray) : (found[0] as string);
                            });
                        } else if (regex.global) row = row.replace(regex, (...args) => replace(args as unknown as RegExpMatchArray));
                        else {
                            const match = regex.exec(row);
                            if (match) row = row.slice(0, match.index) + replace(match) + row.slice(match.index + match[0].length);
                        }
                        if (row !== before && command.print) out.push(row);
                        break;
                    }
                    case "y":
                        row = [...row].map(ch => command.map!.get(ch) ?? ch).join("");
                        break;
                    case "p":
                        out.push(row);
                        break;
                    case "=":
                        out.push(String(lineNo));
                        break;
                    case "d":
                        deleted = true;
                        break;
                    case "q":
                        quit = true;
                        break;
                    case "a":
                        if (!deleted) {
                            if (!quiet) out.push(row);
                            out.push(command.text!);
                            deleted = true;
                        }
                        break;
                    case "i":
                        out.push(command.text!);
                        break;
                    case "c":
                        out.push(command.text!);
                        deleted = true;
                        break;
                }
                if (deleted) break;
            }
            if (!deleted && !quiet) out.push(row);
        });
        return joinLines(out);
    };

    if (inPlace) {
        let status = 0;
        for (const name of operands) {
            try {
                const path = ctx.shell.resolve(name);
                const before = ctx.shell.vfs.readFile(path);
                if (backupSuffix) ctx.shell.vfs.writeFile(`${path}${backupSuffix}`, before);
                ctx.shell.vfs.writeFile(path, process(before));
            } catch (error) {
                status = 2;
                ctx.io.err(`sed: can't read ${name}: ${error instanceof FsError ? error.message : "error"}\n`);
            }
        }
        if (operands.length === 0) {
            ctx.io.err("sed: no input files\n");
            return 1;
        }
        return status;
    }
    let unreadable = false;
    const inputs = readInputs(ctx, operands, "sed", (name, message) => {
        unreadable = true;
        return message === "Is a directory" ? `couldn't edit ${name}: not a regular file` : `can't read ${name}: ${message}`;
    });
    if (inputs) ctx.io.out(process(inputs.map(input => input.text).join("")));
    return unreadable ? 2 : 0;
};

export const TEXT_COMMANDS: Record<string, NativeCommand> = { grep, egrep: ctx => grep({ ...ctx, args: ["-E", ...ctx.args] }), fgrep: ctx => grep({ ...ctx, args: ["-F", ...ctx.args] }), wc, sort, uniq, cut, tr, rev, tac, nl, seq, expr, xargs, sed };
