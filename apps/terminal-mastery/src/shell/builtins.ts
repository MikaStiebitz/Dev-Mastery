/**
 * Commands that run inside the shell itself because they change its state or need its internals:
 * `cd`, `export`, `read`, `test`, `kill`, `jobs`, `source` and friends.
 */

import { L } from "@mastery/i18n/text";

import { evalArith } from "./arith";
import { formatPrintf, unescapeEcho } from "./format";
import { globToRegExp, unescape } from "./glob";
import type { Shell } from "./shell";
import { ExitSignal, LoopSignal, ReturnSignal } from "./signals";
import type { IO } from "./types";
import { FsError } from "./vfs";
import { say } from "./words";

export interface BuiltinCtx {
    shell: Shell;
    args: string[];
    io: IO;
    /** For `[[ ]]`: the same words, expanded as patterns (quoted characters protected). */
    patterns?: string[];
}
export type Builtin = (ctx: BuiltinCtx) => number;

const isName = (text: string) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(text);

function setAssignment(shell: Shell, arg: string, exportIt: boolean, local = false): boolean {
    const match = /^([A-Za-z_][A-Za-z0-9_]*)(\+?=)?([\s\S]*)$/.exec(arg);
    if (!match) return false;
    const name = match[1]!;
    if (local) shell.declareLocal(name);
    if (match[2]) {
        const value = match[3]!;
        shell.setVar(name, match[2] === "+=" ? (shell.vars.get(name) ?? "") + value : value);
    } else if (local && !shell.vars.has(name)) {
        shell.vars.set(name, "");
    }
    if (exportIt) shell.exported.add(name);
    return true;
}

// ── test ────────────────────────────────────────────────────────────────────

function evaluateTest(shell: Shell, args: string[], patterns: string[] | undefined, io: IO, name = "["): boolean | null {
    let pos = 0;
    const peek = () => args[pos];
    const take = () => args[pos++];
    const fail = (message: string): never => {
        io.err(`bash: ${name}: ${message}\n`);
        throw new TestError();
    };
    const mtime = (operand: string): number | null => {
        try {
            return shell.vfs.lookup(shell.resolve(operand))?.mtime ?? null;
        } catch {
            return null;
        }
    };

    const unary = (op: string, operand: string | undefined): boolean => {
        if (operand === undefined) return fail(`${op}: unary operator expected`);
        const path = shell.resolve(operand);
        const vfs = shell.vfs;
        switch (op) {
            case "-e":
                return vfs.exists(path);
            case "-f":
                return vfs.isFile(path);
            case "-d":
                return vfs.isDir(path);
            case "-L":
            case "-h":
                try {
                    return vfs.lookup(path, false)?.type === "link";
                } catch {
                    return false;
                }
            case "-r":
                return vfs.can(path, "r");
            case "-w":
                return vfs.can(path, "w");
            case "-x":
                return vfs.can(path, "x");
            case "-s": {
                try {
                    const node = vfs.lookup(path);
                    return node !== null && vfs.size(node) > 0;
                } catch {
                    return false;
                }
            }
            case "-z":
                return operand === "";
            case "-n":
                return operand !== "";
            case "-v":
                return shell.vars.has(operand);
            default:
                return fail(`${op}: unary operator expected`);
        }
    };

    const compare = (left: string, op: string, right: string, rightPattern: string | undefined): boolean => {
        const l = Number(left);
        const r = Number(right);
        const numeric = (check: (a: number, b: number) => boolean) => {
            if (Number.isNaN(l) || left.trim() === "") return fail(`${left}: integer expression expected`);
            if (Number.isNaN(r) || right.trim() === "") return fail(`${right}: integer expression expected`);
            return check(l, r);
        };
        switch (op) {
            case "=":
            case "==":
                return rightPattern !== undefined ? globToRegExp(rightPattern).test(left) : left === right;
            case "!=":
                return rightPattern !== undefined ? !globToRegExp(rightPattern).test(left) : left !== right;
            case "=~":
                try {
                    return new RegExp(right).test(left);
                } catch {
                    return fail(`invalid regular expression: ${right}`);
                }
            case "<":
                return left < right;
            case ">":
                return left > right;
            case "-eq":
                return numeric((a, b) => a === b);
            case "-ne":
                return numeric((a, b) => a !== b);
            case "-lt":
                return numeric((a, b) => a < b);
            case "-le":
                return numeric((a, b) => a <= b);
            case "-gt":
                return numeric((a, b) => a > b);
            case "-ge":
                return numeric((a, b) => a >= b);
            case "-nt": {
                const a = mtime(left);
                const b = mtime(right);
                return a !== null && (b === null || a > b);
            }
            case "-ot": {
                const a = mtime(left);
                const b = mtime(right);
                return b !== null && (a === null || a < b);
            }
            default:
                return fail(`${op}: binary operator expected`);
        }
    };

    const BINARY = new Set(["=", "==", "!=", "=~", "<", ">", "-eq", "-ne", "-lt", "-le", "-gt", "-ge", "-nt", "-ot"]);

    const primary = (): boolean => {
        const word = peek();
        if (word === undefined) return false;
        if (word === "!") {
            take();
            return !primary();
        }
        if (word === "(") {
            take();
            const value = or();
            if (peek() === ")") take();
            return value;
        }
        const next = args[pos + 1];
        if (next !== undefined && BINARY.has(next) && args[pos + 2] !== undefined) {
            const left = take()!;
            const op = take()!;
            const rightIndex = pos;
            const right = take()!;
            return compare(left, op, right, patterns?.[rightIndex]);
        }
        if (/^-[a-zA-Z]$/.test(word) && args[pos + 1] !== undefined) {
            take();
            return unary(word, take());
        }
        // `[ $empty = x ]`: the unquoted empty variable vanished and left `= x` behind.
        if (BINARY.has(word) && args[pos + 1] !== undefined && args.length === 2) return fail(`${word}: unary operator expected`);
        take();
        return word !== "";
    };
    const and = (): boolean => {
        let value = primary();
        while (peek() === "-a" || peek() === "&&") {
            take();
            const right = primary();
            value = value && right;
        }
        return value;
    };
    function or(): boolean {
        let value = and();
        while (peek() === "-o" || peek() === "||") {
            take();
            const right = and();
            value = value || right;
        }
        return value;
    }

    try {
        const result = or();
        if (pos < args.length) fail(args.length > 3 && pos > 0 ? "too many arguments" : `${args[pos]}: binary operator expected`);
        return result;
    } catch (error) {
        if (error instanceof TestError) return null;
        throw error;
    }
}

class TestError extends Error {}

// ── Signals and processes ───────────────────────────────────────────────────

const SIGNALS: Record<string, number> = {
    HUP: 1, INT: 2, QUIT: 3, KILL: 9, USR1: 10, SEGV: 11, USR2: 12, PIPE: 13, ALRM: 14, TERM: 15, CONT: 18, STOP: 19, TSTP: 20,
};

function signalNumber(text: string): number | null {
    const name = text.replace(/^SIG/, "").toUpperCase();
    if (/^[0-9]+$/.test(text)) return Number(text);
    return SIGNALS[name] ?? null;
}

function killBuiltin({ shell, args, io }: BuiltinCtx): number {
    const world = shell.world;
    if (args.length === 0) {
        io.err("kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]\n");
        return 2;
    }
    if (args[0] === "-l") {
        io.out(
            Object.entries(SIGNALS)
                .sort((a, b) => a[1] - b[1])
                .map(([name, number]) => `${String(number).padStart(2)}) SIG${name}`)
                .join("\n") + "\n",
        );
        return 0;
    }
    let signal = 15;
    let rest = args;
    if (args[0] === "-s" || args[0] === "-n") {
        const number = signalNumber(args[1] ?? "");
        if (number === null) {
            io.err(`bash: kill: ${args[1]}: invalid signal specification\n`);
            return 1;
        }
        signal = number;
        rest = args.slice(2);
    } else if (/^-[A-Za-z0-9]+$/.test(args[0]!)) {
        const number = signalNumber(args[0]!.slice(1));
        if (number === null) {
            io.err(`bash: kill: ${args[0]!.slice(1)}: invalid signal specification\n`);
            return 1;
        }
        signal = number;
        rest = args.slice(1);
    }
    if (rest.length === 0) {
        io.err("kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ...\n");
        return 2;
    }
    let status = 0;
    for (const target of rest) {
        let pid: number;
        if (target.startsWith("%")) {
            const job = pickJob(shell, target);
            if (!job) {
                io.err(`bash: kill: ${target}: no such job\n`);
                status = 1;
                continue;
            }
            pid = job.pid;
        } else if (/^[0-9]+$/.test(target)) {
            pid = Number(target);
        } else {
            io.err(`bash: kill: ${target}: arguments must be process or job IDs\n`);
            status = 1;
            continue;
        }
        const proc = world.procs.find(entry => entry.pid === pid);
        if (!proc) {
            io.err(`bash: kill: (${pid}) - No such process\n`);
            status = 1;
            continue;
        }
        if (proc.user !== "user" || proc.pid === 1001) {
            io.err(`bash: kill: (${pid}) - Operation not permitted\n`);
            status = 1;
            continue;
        }
        if (signal === 0) continue;
        if (signal === 19 || signal === 20) {
            proc.stat = "T";
            continue;
        }
        if (signal === 18) {
            proc.stat = "S";
            continue;
        }
        // SIGINT, SIGTERM, SIGKILL, SIGHUP and the rest all end a plain process here.
        world.procs = world.procs.filter(entry => entry.pid !== pid);
        const job = world.jobs.find(entry => entry.pid === pid);
        if (job) {
            world.jobs = world.jobs.filter(entry => entry !== job);
            if (shell.interactive) io.err(`[${job.id}]+  Terminated              ${job.cmd}\n`);
        }
    }
    return status;
}

// ── The table ───────────────────────────────────────────────────────────────

export const BUILTINS: Record<string, Builtin> = {
    ":": () => 0,
    true: () => 0,
    false: () => 1,

    cd({ shell, args, io }) {
        const operands = args.filter(arg => arg !== "--");
        let target = operands[0];
        if (operands.length > 1) {
            io.err("bash: cd: too many arguments\n");
            return 1;
        }
        let printIt = false;
        if (target === undefined || target === "~") target = shell.vars.get("HOME") ?? "/home/user";
        else if (target === "-") {
            target = shell.vars.get("OLDPWD") ?? shell.cwd;
            printIt = true;
        } else if (target.startsWith("~/")) target = `${shell.vars.get("HOME") ?? "/home/user"}${target.slice(1)}`;
        const path = shell.resolve(target);
        try {
            const node = shell.vfs.lookup(path);
            if (!node) {
                io.err(`bash: cd: ${args[0] ?? target}: No such file or directory\n`);
                return 1;
            }
            if (node.type !== "dir") {
                io.err(`bash: cd: ${args[0] ?? target}: Not a directory\n`);
                return 1;
            }
            if (!shell.vfs.can(path, "x")) {
                io.err(`bash: cd: ${args[0] ?? target}: Permission denied\n`);
                return 1;
            }
        } catch (error) {
            io.err(`bash: cd: ${args[0] ?? target}: ${error instanceof FsError ? error.message : "cannot change directory"}\n`);
            return 1;
        }
        shell.vars.set("OLDPWD", shell.cwd);
        shell.cwd = path;
        shell.vars.set("PWD", path);
        if (printIt) io.out(`${path}\n`);
        return 0;
    },

    pwd({ shell, io }) {
        io.out(`${shell.cwd}\n`);
        return 0;
    },

    echo({ args, io }) {
        let newline = true;
        let escapes = false;
        let index = 0;
        for (; index < args.length; index += 1) {
            const arg = args[index]!;
            if (!/^-[neE]+$/.test(arg)) break;
            for (const flag of arg.slice(1)) {
                if (flag === "n") newline = false;
                else if (flag === "e") escapes = true;
                else escapes = false;
            }
        }
        let text = args.slice(index).join(" ");
        if (escapes) {
            const result = unescapeEcho(text);
            text = result.text;
            if (result.stop) newline = false;
        }
        io.out(text + (newline ? "\n" : ""));
        return 0;
    },

    printf({ shell, args: given, io }) {
        // `printf -- '- %s\n'`: the two dashes end the options, so a format may start with a dash.
        const args = given[0] === "--" ? given.slice(1) : given;
        if (args.length === 0) {
            io.err("printf: usage: printf [-v var] format [arguments]\n");
            return 2;
        }
        if (args[0] === "-v" && args[1] !== undefined && isName(args[1]) && args[2] !== undefined) {
            shell.setVar(args[1], formatPrintf(args[2], args.slice(3), true));
            return 0;
        }
        try {
            io.out(formatPrintf(args[0]!, args.slice(1)));
            return 0;
        } catch (error) {
            // Like bash: say what was wrong, print the number as 0 and carry on.
            io.err(`bash: printf: ${(error as Error).message}\n`);
            io.out(formatPrintf(args[0]!, args.slice(1), true));
            return 1;
        }
    },

    export({ shell, args, io }) {
        const names = args.filter(arg => !arg.startsWith("-"));
        if (names.length === 0) {
            for (const [name, value] of Object.entries(shell.environment())) io.out(`declare -x ${name}="${value}"\n`);
            return 0;
        }
        let status = 0;
        for (const arg of names) {
            if (!setAssignment(shell, arg, true)) {
                io.err(`bash: export: \`${arg}': not a valid identifier\n`);
                status = 1;
            }
        }
        return status;
    },

    readonly({ shell, args, io }) {
        let status = 0;
        for (const arg of args.filter(arg => !arg.startsWith("-"))) {
            if (!setAssignment(shell, arg, false)) {
                io.err(`bash: readonly: \`${arg}': not a valid identifier\n`);
                status = 1;
            }
        }
        return status;
    },

    declare({ shell, args, io }) {
        const exportIt = args.some(arg => /^-[a-zA-Z]*x/.test(arg));
        let status = 0;
        for (const arg of args.filter(arg => !arg.startsWith("-"))) {
            if (!setAssignment(shell, arg, exportIt)) {
                io.err(`bash: declare: \`${arg}': not a valid identifier\n`);
                status = 1;
            }
        }
        return status;
    },

    local({ shell, args, io }) {
        let status = 0;
        for (const arg of args.filter(arg => !arg.startsWith("-"))) {
            if (!setAssignment(shell, arg, false, true)) {
                io.err(`bash: local: \`${arg}': not a valid identifier\n`);
                status = 1;
            }
        }
        return status;
    },

    unset({ shell, args }) {
        const functions = args[0] === "-f";
        for (const name of args.filter(arg => !arg.startsWith("-"))) {
            if (functions) shell.funcs.delete(name);
            else {
                shell.vars.delete(name);
                shell.exported.delete(name);
            }
        }
        return 0;
    },

    set({ shell, args, io }) {
        if (args.length === 0) {
            for (const [name, value] of [...shell.vars].sort(([a], [b]) => a.localeCompare(b, "en"))) io.out(`${name}=${value}\n`);
            return 0;
        }
        const names: Record<string, keyof Shell["options"]> = { e: "errexit", u: "nounset", x: "xtrace", errexit: "errexit", nounset: "nounset", xtrace: "xtrace", pipefail: "pipefail" };
        for (let i = 0; i < args.length; i += 1) {
            const arg = args[i]!;
            if (arg === "--") {
                shell.positional = args.slice(i + 1);
                break;
            }
            if (!/^[-+][A-Za-z]+$/.test(arg)) {
                // `set a b c` sets the positional parameters too.
                shell.positional = args.slice(i);
                break;
            }
            const on = arg.startsWith("-");
            for (const letter of arg.slice(1)) {
                if (letter === "o") {
                    const option = names[args[i + 1] ?? ""];
                    if (option === undefined) {
                        io.err(`bash: set: ${args[i + 1] ?? ""}: invalid option name\n`);
                        return 2;
                    }
                    shell.options[option] = on;
                    i += 1;
                } else if (names[letter]) shell.options[names[letter]] = on;
            }
        }
        return 0;
    },

    shift({ shell, args, io }) {
        const count = args[0] === undefined ? 1 : Number(args[0]);
        if (Number.isNaN(count) || count < 0 || count > shell.positional.length) {
            io.err("bash: shift: shift count out of range\n");
            return 1;
        }
        shell.positional = shell.positional.slice(count);
        return 0;
    },

    read({ shell, args, io }) {
        const names: string[] = [];
        let prompt = "";
        for (let i = 0; i < args.length; i += 1) {
            const arg = args[i]!;
            if (arg === "-p") prompt = args[++i] ?? "";
            else if (arg === "-r" || arg === "-s") continue;
            else if (arg.startsWith("-")) continue;
            else names.push(arg);
        }
        if (names.length === 0) names.push("REPLY");
        if (prompt) io.err(prompt);
        if (io.stdin === "") return 1;
        const newline = io.stdin.indexOf("\n");
        const line = newline < 0 ? io.stdin : io.stdin.slice(0, newline);
        io.stdin = newline < 0 ? "" : io.stdin.slice(newline + 1);
        const ifs = shell.vars.get("IFS");
        const separators = ifs === undefined || ifs === "" ? /\s+/ : new RegExp(`[${ifs.replace(/[\]\\^-]/g, "\\$&")}]+`);
        const words = line.split(separators).filter(word => word !== "");
        names.forEach((name, index) => {
            const last = index === names.length - 1;
            shell.setVar(name, last ? words.slice(index).join(" ") : (words[index] ?? ""));
        });
        return newline < 0 && line === "" ? 1 : 0;
    },

    return({ args }) {
        throw new ReturnSignal(args[0] === undefined ? 0 : Number(args[0]) & 255);
    },
    exit({ shell, args }) {
        throw new ExitSignal(args[0] === undefined ? shell.lastStatus : Number(args[0]) & 255);
    },
    break({ args }) {
        throw new LoopSignal("break", Math.max(1, Number(args[0] ?? 1)));
    },
    continue({ args }) {
        throw new LoopSignal("continue", Math.max(1, Number(args[0] ?? 1)));
    },

    source({ shell, args, io }) {
        const [file, ...rest] = args;
        if (!file) {
            io.err("bash: source: filename argument required\n");
            return 2;
        }
        let text: string;
        try {
            text = shell.vfs.readFile(shell.resolve(file));
        } catch (error) {
            io.err(`bash: ${file}: ${error instanceof FsError ? error.message : "cannot read"}\n`);
            return 1;
        }
        const saved = shell.positional;
        if (rest.length > 0) shell.positional = rest;
        try {
            return shell.run(text, io);
        } finally {
            shell.positional = saved;
        }
    },

    eval({ shell, args, io }) {
        return shell.run(args.join(" "), io);
    },

    alias({ shell, args, io }) {
        if (args.length === 0) {
            for (const [name, value] of [...shell.aliases].sort(([a], [b]) => a.localeCompare(b, "en"))) {
                io.out(`alias ${name}='${value}'\n`);
            }
            return 0;
        }
        let status = 0;
        for (const arg of args) {
            const eq = arg.indexOf("=");
            if (eq < 0) {
                const value = shell.aliases.get(arg);
                if (value === undefined) {
                    io.err(`bash: alias: ${arg}: not found\n`);
                    status = 1;
                } else io.out(`alias ${arg}='${value}'\n`);
            } else shell.aliases.set(arg.slice(0, eq), arg.slice(eq + 1));
        }
        return status;
    },

    unalias({ shell, args, io }) {
        let status = 0;
        for (const name of args) {
            if (name === "-a") shell.aliases.clear();
            else if (!shell.aliases.delete(name)) {
                io.err(`bash: unalias: ${name}: not found\n`);
                status = 1;
            }
        }
        return status;
    },

    type({ shell, args, io }) {
        let status = 0;
        const brief = args.includes("-t");
        const KEYWORDS = ["if", "then", "else", "elif", "fi", "for", "while", "until", "do", "done", "case", "esac", "function", "in", "time", "[[", "]]", "{", "}", "!"];
        for (const name of args.filter(arg => !arg.startsWith("-"))) {
            if (brief) {
                const kind = shell.aliases.has(name) ? "alias" : KEYWORDS.includes(name) ? "keyword" : shell.funcs.has(name) ? "function" : BUILTINS[name] ? "builtin" : findInPath(shell, name) ? "file" : null;
                if (kind) io.out(`${kind}\n`);
                else status = 1;
                continue;
            }
            if (KEYWORDS.includes(name)) {
                io.out(`${name} is a shell keyword\n`);
                continue;
            }
            const alias = shell.aliases.get(name);
            if (alias !== undefined) io.out(`${name} is aliased to \`${alias}'\n`);
            else if (shell.funcs.has(name)) io.out(`${name} is a function\n`);
            else if (BUILTINS[name]) io.out(`${name} is a shell builtin\n`);
            else {
                const path = findInPath(shell, name);
                if (path) io.out(`${name} is ${path}\n`);
                else {
                    io.err(`bash: type: ${name}: not found\n`);
                    status = 1;
                }
            }
        }
        return status;
    },

    command({ shell, args, io }) {
        if (args[0] === "-v" || args[0] === "-V") {
            let status = 0;
            for (const name of args.slice(1)) {
                if (shell.aliases.has(name)) io.out(`alias ${name}='${shell.aliases.get(name)}'\n`);
                else if (shell.funcs.has(name) || BUILTINS[name]) io.out(`${name}\n`);
                else {
                    const path = findInPath(shell, name);
                    if (path) io.out(`${path}\n`);
                    else status = 1;
                }
            }
            return status;
        }
        return args.length === 0 ? 0 : shell.dispatch(args, io);
    },

    test({ shell, args, io }) {
        const result = evaluateTest(shell, args, undefined, io, "test");
        return result === null ? 2 : result ? 0 : 1;
    },
    "["({ shell, args, io }) {
        if (args[args.length - 1] !== "]") {
            io.err("bash: [: missing `]'\n");
            return 2;
        }
        const result = evaluateTest(shell, args.slice(0, -1), undefined, io);
        return result === null ? 2 : result ? 0 : 1;
    },
    "[["({ shell, args, io, patterns }) {
        const result = evaluateTest(shell, args, patterns?.map(unescapeKeep), io, "[[");
        return result === null ? 2 : result ? 0 : 1;
    },

    let({ shell, args, io }) {
        let value = 0;
        try {
            for (const expression of args) {
                value = evalArith(expression, { get: name => shell.getVar(name), set: (name, text) => shell.setVar(name, text) });
            }
        } catch (error) {
            io.err(`bash: let: ${(error as Error).message}\n`);
            return 1;
        }
        return value !== 0 ? 0 : 1;
    },

    history({ shell, args, io }) {
        if (args[0] === "-c") {
            shell.world.history.length = 0;
            return 0;
        }
        const entries = shell.world.history.map((line, index) => `${String(index + 1).padStart(5)}  ${line}\n`);
        const count = args[0] && /^[0-9]+$/.test(args[0]) ? Number(args[0]) : entries.length;
        io.out(entries.slice(-count).join(""));
        return 0;
    },

    jobs({ shell, io }) {
        const jobs = shell.world.jobs;
        jobs.forEach((job, index) => {
            const mark = index === jobs.length - 1 ? "+" : index === jobs.length - 2 ? "-" : " ";
            const proc = shell.world.procs.find(entry => entry.pid === job.pid);
            const state = proc?.stat === "T" ? "Stopped" : "Running";
            io.out(`[${job.id}]${mark}  ${state.padEnd(22)}${job.cmd}${state === "Running" ? " &" : ""}\n`);
        });
        return 0;
    },
    fg({ shell, args, io }) {
        const job = pickJob(shell, args[0]);
        if (!job) {
            io.err("bash: fg: current: no such job\n");
            return 1;
        }
        io.out(`${job.cmd}\n`);
        // The job would now hold the terminal; here it ends at once, as if you pressed Ctrl+C.
        shell.world.procs = shell.world.procs.filter(proc => proc.pid !== job.pid);
        shell.world.jobs = shell.world.jobs.filter(entry => entry !== job);
        return 130;
    },
    bg({ shell, args, io }) {
        const job = pickJob(shell, args[0]);
        if (!job) {
            io.err("bash: bg: current: no such job\n");
            return 1;
        }
        const proc = shell.world.procs.find(entry => entry.pid === job.pid);
        if (proc) proc.stat = "S";
        io.out(`[${job.id}]+ ${job.cmd} &\n`);
        return 0;
    },
    wait: () => 0,
    kill: killBuiltin,

    clear({ shell }) {
        shell.world.clearRequested = true;
        return 0;
    },
    sudo({ shell, io }) {
        const note = L(
            "not available in this practice shell. You are the normal user, which is what the lessons are about.",
            "gibt es in dieser Übungs-Shell nicht. Du bist der normale Benutzer, und genau darum geht es in den Lektionen.",
        );
        io.err(`sudo: ${say(shell.world, note)}\n`);
        return 1;
    },
    umask({ shell, args, io }) {
        const value = args.find(arg => !arg.startsWith("-"));
        if (value === undefined) {
            io.out(`${shell.vfs.umask.toString(8).padStart(4, "0")}\n`);
            return 0;
        }
        if (!/^[0-7]{1,4}$/.test(value)) {
            io.err(`bash: umask: ${value}: octal number out of range\n`);
            return 1;
        }
        shell.vfs.umask = parseInt(value, 8) & 0o777;
        return 0;
    },
    /** `time command`: runs it and reports how long it took (nothing takes long in here). */
    time({ shell, args, io }) {
        const status = args.length === 0 ? 0 : shell.dispatch(args, io);
        io.err("\nreal\t0m0.003s\nuser\t0m0.001s\nsys\t0m0.001s\n");
        return status;
    },
    shopt({ shell, args, io }) {
        if (args.length === 0) return 0;
        const note = L(
            "the optional shell behaviours (globstar, nullglob, ...) are not simulated here",
            "die wählbaren Eigenheiten der Shell (globstar, nullglob, ...) sind hier nicht nachgebaut",
        );
        io.err(`shopt: ${say(shell.world, note)}\n`);
        return 1;
    },
    trap: () => 0,
    hash: () => 0,
    exec({ shell, args, io }) {
        return args.length === 0 ? 0 : shell.dispatch(args, io);
    },
    help({ shell, io }) {
        const builtins = L("Shell builtins:", "Eingebaute Befehle der Shell:");
        const programs = L(
            "Program help: run `man <command>` or `<command> --help`.",
            "Hilfe zu Programmen: `man <befehl>` oder `<befehl> --help`.",
        );
        io.out(
            `${say(shell.world, builtins)} alias bg cd command declare echo eval exit export fg help history jobs kill let local printf pwd read return set shift source test type unalias unset\n${say(shell.world, programs)}\n`,
        );
        return 0;
    },
};
BUILTINS["."] = BUILTINS.source!;
BUILTINS.typeset = BUILTINS.declare!;

/** `[[ ]]` keeps the protection markers for the right-hand pattern but not for plain operands. */
function unescapeKeep(text: string): string {
    return text;
}

/** A job spec as bash reads it: `%1`, `%%` or `%+` (the current job), `%-` (the one before), `%sleep`, `%?500`. */
function pickJob(shell: Shell, spec: string | undefined) {
    const jobs = shell.world.jobs;
    const text = (spec ?? "").replace(/^%/, "");
    if (text === "" || text === "%" || text === "+") return jobs[jobs.length - 1];
    if (text === "-") return jobs[jobs.length - 2] ?? jobs[jobs.length - 1];
    if (/^[0-9]+$/.test(text)) return jobs.find(job => job.id === Number(text));
    if (text.startsWith("?")) return jobs.find(job => job.cmd.includes(text.slice(1)));
    return jobs.find(job => job.cmd.startsWith(text));
}

export function findInPath(shell: Shell, name: string): string | null {
    for (const dir of (shell.vars.get("PATH") ?? "").split(":")) {
        if (dir === "") continue;
        const path = shell.resolve(`${dir}/${name}`);
        try {
            if (shell.vfs.isFile(path) && shell.vfs.can(path, "x")) return `${dir.replace(/\/$/, "")}/${name}`;
        } catch {
            continue;
        }
    }
    return null;
}

export { isName, unescape };
