/**
 * The interpreter: expansion (variables, substitutions, globs), redirections, pipelines, control flow
 * and functions, on top of the simulated filesystem. Commands that run inside the shell (`cd`,
 * `export`, `read`, ...) are in builtins.ts, the programs (`ls`, `grep`, ...) in commands/.
 */

import { L } from "@mastery/i18n/text";

import { ArithError, evalArith } from "./arith";
import { BUILTINS } from "./builtins";
import { NATIVE_COMMANDS } from "./commands";
import { helpFor } from "./commands/system";
import { ESC, globToRegExp, hasGlob, protect, unescape } from "./glob";
import {
    ParseError,
    parseScript,
    parseHereDoc,
    parseWord,
    type AndOr,
    type Cmd,
    type List,
    type ParamOp,
    type Pipeline,
    type Redir,
    type Word,
    type WordPart,
} from "./parse";
import type { IO, Job, Proc, World } from "./types";
import { FsError, GROUPS, LEARNER, basename, buildVfs, compareNames, groupId, normalizePath, type FsSpec, type Vfs } from "./vfs";

import { ExitSignal, LoopSignal, ReturnSignal, ShellFault } from "./signals";
import { say } from "./words";

/** Commands one line may run before it is stopped (a `while true` would never end). */
const MAX_STEPS = 20_000;
const MAX_DEPTH = 60;

const TOO_MANY_STEPS = L(
    "stopped: this command has run too many steps (an endless loop?)",
    "gestoppt: Dieser Befehl hat zu viele Schritte ausgeführt (eine Endlosschleife?)",
);
const ENDLESS_LOOP = L(
    "stopped: this loop ran too many times (an endless loop?)",
    "gestoppt: Diese Schleife lief zu oft (eine Endlosschleife?)",
);

/** Commands that keep running when put in the background: they become entries in the process table. */
const LONG_RUNNING = new Set(["sleep", "ping", "watch", "nc", "python3", "node", "tail", "top", "yes", "nano"]);

export interface ProcSpec {
    pid: number;
    user?: string;
    cmd: string;
    ppid?: number;
    cpu?: number;
    mem?: number;
    stat?: string;
}

export const SHELL_PID = 1001;

function defaultProcs(extra: readonly ProcSpec[] = []): Proc[] {
    const base: Proc[] = [
        { pid: 1, ppid: 0, user: "root", cpu: 0, mem: 0.1, stat: "Ss", start: "08:00", time: "0:01", cmd: "/sbin/init" },
        { pid: 412, ppid: 1, user: "root", cpu: 0, mem: 0.1, stat: "Ss", start: "08:00", time: "0:00", cmd: "/usr/sbin/cron -f" },
        { pid: 640, ppid: 1, user: "root", cpu: 0, mem: 0.2, stat: "Ss", start: "08:00", time: "0:00", cmd: "/usr/sbin/sshd -D" },
        { pid: SHELL_PID, ppid: 640, user: "user", cpu: 0, mem: 0.2, stat: "Ss", start: "08:55", time: "0:00", cmd: "-bash" },
    ];
    for (const spec of extra) {
        base.push({
            pid: spec.pid,
            ppid: spec.ppid ?? 1,
            user: spec.user ?? "user",
            cpu: spec.cpu ?? 0,
            mem: spec.mem ?? 0.5,
            stat: spec.stat ?? "S",
            start: "08:58",
            time: "0:00",
            cmd: spec.cmd,
        });
    }
    return base.sort((a, b) => a.pid - b.pid);
}

export interface SessionSpec {
    files?: FsSpec;
    /** Groups the learner is in, besides `user` and `sudo`. */
    groups?: readonly string[];
    cwd?: string;
    env?: Readonly<Record<string, string>>;
    procs?: readonly ProcSpec[];
}

export function createWorld(spec: SessionSpec = {}): World {
    const identity = { ...LEARNER, groups: [...LEARNER.groups, ...(spec.groups ?? [])] };
    const groupFile = [...new Set([...Object.keys(GROUPS), ...identity.groups])]
        .map(name => [name, groupId(name, identity)] as const)
        .sort((a, b) => a[1] - b[1])
        // The primary group of an account lists no members.
        .map(([name, id]) => `${name}:x:${id}:${name !== identity.group && identity.groups.includes(name) ? identity.name : ""}\n`)
        .join("");
    const vfs = buildVfs({ "/etc/group": groupFile, ...spec.files });
    vfs.identity = identity;
    return {
        vfs,
        procs: defaultProcs(spec.procs),
        jobs: [],
        history: [],
        nextPid: 4100,
        nextJob: 1,
        steps: 0,
        lastBackground: 0,
        editorRequest: null,
        pagerRequest: null,
        clearRequested: false,
        notSimulated: false,
        language: "en",
    };
}

const DEFAULT_ENV: Readonly<Record<string, string>> = {
    HOME: "/home/user",
    USER: "user",
    LOGNAME: "user",
    SHELL: "/bin/bash",
    HOSTNAME: "mastery",
    LANG: "en_US.UTF-8",
    TERM: "xterm-256color",
    PATH: "/usr/local/bin:/usr/bin:/bin",
};

function fsMessage(error: unknown): string | null {
    return error instanceof FsError ? error.message : null;
}

// ── The shell ───────────────────────────────────────────────────────────────

/** Builtins whose `NAME=value` arguments are assignments. */
const DECLARATIONS = new Set(["export", "declare", "local", "readonly", "typeset"]);

export class Shell {
    cwd: string;
    vars: Map<string, string>;
    exported: Set<string>;
    funcs: Map<string, Cmd>;
    aliases: Map<string, string>;
    positional: string[] = [];
    scriptName = "bash";
    lastStatus = 0;
    interactive = false;
    /** `set -e`, `set -u`, `set -o pipefail`, `set -x`. */
    options = { errexit: false, nounset: false, pipefail: false, xtrace: false };
    private locals: Map<string, string | undefined>[] = [];
    private depth = 0;
    /** Above zero while a condition runs (`if`, `while`, the left side of `&&`): `set -e` is off there. */
    private condDepth = 0;
    /** The status of the last `$(...)` of the command being expanded, for `x=$(false)`. */
    private substStatus: number | null = null;

    constructor(
        readonly world: World,
        init?: { cwd?: string; env?: Readonly<Record<string, string>> },
    ) {
        this.cwd = init?.cwd ?? "/home/user";
        this.vars = new Map(Object.entries({ ...DEFAULT_ENV, ...init?.env }));
        this.vars.set("PWD", this.cwd);
        this.vars.set("OLDPWD", this.cwd);
        this.exported = new Set(Object.keys(DEFAULT_ENV).concat(Object.keys(init?.env ?? {}), ["PWD", "OLDPWD"]));
        this.funcs = new Map();
        this.aliases = new Map([
            ["ll", "ls -alF"],
            ["la", "ls -A"],
        ]);
    }

    get vfs(): Vfs {
        return this.world.vfs;
    }

    /** A subshell: a copy of everything (variables, functions, options), the same filesystem and processes. */
    fork(): Shell {
        const child = new Shell(this.world, { cwd: this.cwd });
        child.vars = new Map(this.vars);
        child.exported = new Set(this.exported);
        child.funcs = new Map(this.funcs);
        child.aliases = new Map(this.aliases);
        child.positional = [...this.positional];
        child.scriptName = this.scriptName;
        child.lastStatus = this.lastStatus;
        child.depth = this.depth;
        child.options = { ...this.options };
        child.condDepth = this.condDepth;
        return child;
    }

    /**
     * A new program (`bash script.sh`, `./script.sh`, `bash -c`): it starts with the exported variables
     * only. Plain variables, functions, aliases and `set` options stay behind, which is what `export` is for.
     */
    spawn(): Shell {
        const child = new Shell(this.world, { cwd: this.cwd });
        child.vars = new Map([...this.vars].filter(([name]) => this.exported.has(name)));
        child.exported = new Set(this.exported);
        child.aliases = new Map();
        child.depth = this.depth;
        return child;
    }

    resolve(path: string): string {
        return normalizePath(path, this.cwd);
    }

    // ── Variables ───────────────────────────────────────────────────────────

    getVar(name: string): string | undefined {
        switch (name) {
            case "?":
                return String(this.lastStatus);
            case "#":
                return String(this.positional.length);
            case "@":
            case "*":
                return this.positional.join(" ");
            case "$":
                return String(SHELL_PID);
            case "!":
                return this.world.lastBackground ? String(this.world.lastBackground) : "";
            case "0":
                return this.scriptName;
            default:
        }
        if (/^[1-9][0-9]*$/.test(name)) return this.positional[Number(name) - 1];
        const value = this.vars.get(name);
        if (value !== undefined) return value;
        switch (name) {
            case "RANDOM":
                return String(Math.floor(Math.random() * 32768));
            case "UID":
            case "EUID":
                return "1000";
            case "PPID":
                return "640";
            case "SECONDS":
                return "0";
            case "BASH_VERSION":
                return "5.2.21(1)-release";
            default:
                return undefined;
        }
    }

    setVar(name: string, value: string) {
        this.vars.set(name, value);
        if (name === "PWD") this.cwd = value;
    }

    declareLocal(name: string) {
        const frame = this.locals[this.locals.length - 1];
        if (frame && !frame.has(name)) frame.set(name, this.vars.get(name));
    }

    /** The environment a program would see. */
    environment(): Record<string, string> {
        const env: Record<string, string> = {};
        for (const name of [...this.exported].sort()) {
            const value = this.vars.get(name);
            if (value !== undefined) env[name] = value;
        }
        return env;
    }

    // ── Running ─────────────────────────────────────────────────────────────

    /** Parses and runs source text; returns the exit status. Never throws. */
    run(source: string, io: IO): number {
        let list: List;
        try {
            list = parseScript(source);
        } catch (error) {
            if (error instanceof ParseError) {
                io.err(`bash: ${error.at}${say(this.world, error.text)}\n`);
                this.lastStatus = 2;
                return 2;
            }
            throw error;
        }
        try {
            return this.execList(list, io);
        } catch (error) {
            if (error instanceof ExitSignal || error instanceof ReturnSignal) return error.status;
            if (error instanceof LoopSignal) return 0;
            if (error instanceof ShellFault) {
                io.err(`bash: ${say(this.world, error.message)}\n`);
                this.lastStatus = error.status;
                return error.status;
            }
            if (error instanceof ArithError) {
                io.err(`bash: ${error.message}\n`);
                this.lastStatus = 1;
                return 1;
            }
            throw error;
        }
    }

    /** Runs a script file with arguments, in a child shell (like `bash file` or `./file`). */
    runFile(path: string, args: string[], io: IO, options: Partial<Shell["options"]> = {}): number {
        const absolute = this.resolve(path);
        let source: string;
        try {
            source = this.vfs.readFile(absolute);
        } catch (error) {
            io.err(`bash: ${path}: ${fsMessage(error) ?? "cannot read"}\n`);
            return error instanceof FsError && error.kind === "ENOENT" ? 127 : 126;
        }
        const child = this.spawn();
        child.options = { ...child.options, ...options };
        child.positional = args;
        child.scriptName = path;
        child.interactive = false;
        const status = child.run(source, io);
        return status;
    }

    /** Runs one command with ready-made arguments (no parsing, no expansion): `xargs`, `find -exec`. */
    runArgv(argv: string[], io: IO): number {
        return this.dispatch(argv, io);
    }

    // ── Expansion ───────────────────────────────────────────────────────────

    private substitute(source: string): string {
        const chunks: string[] = [];
        const child = this.fork();
        const status = child.run(source, {
            stdin: "",
            out: text => chunks.push(text),
            err: text => this.currentErr(text),
        });
        this.lastStatus = status;
        this.substStatus = status;
        return chunks.join("").replace(/\n+$/, "");
    }

    /** Where stderr of a substitution goes: the stream of the command being expanded. */
    private currentErr: (text: string) => void = () => {};

    private arith(source: string): string {
        const expanded = this.expandOne(parseWordInQuotes(source));
        return String(
            evalArith(expanded, {
                get: name => this.getVar(name),
                set: (name, value) => this.setVar(name, value),
            }),
        );
    }

    private paramValue(part: Extract<WordPart, { t: "var" }>): string {
        const value = this.getVar(part.name);
        const op = part.op;
        if (value === undefined && this.options.nounset && !/^[@*]$/.test(part.name) && (!op || !/^:[-=+?]$/.test(op.kind))) {
            throw new ShellFault(`${part.name}: unbound variable`);
        }
        if (!op) return value ?? "";
        const text = value ?? "";
        const argument = () => this.expandOne(parseWord(op.arg));
        const pattern = () => this.expandPattern(parseWord(op.arg));
        switch (op.kind) {
            case ":-":
                return text === "" ? argument() : text;
            case ":=": {
                if (text !== "") return text;
                const fallback = argument();
                this.setVar(part.name, fallback);
                return fallback;
            }
            case ":+":
                return text === "" ? "" : argument();
            case ":?":
                if (text === "") throw new ShellFault(`${part.name}: ${op.arg || "parameter null or not set"}`);
                return text;
            case "len":
                return String([...text].length);
            case "#":
            case "##": {
                const regex = globToRegExp(pattern());
                const indexes = [...Array(text.length + 1).keys()];
                const order = op.kind === "##" ? indexes.reverse() : indexes;
                for (const end of order) if (regex.test(text.slice(0, end))) return text.slice(end);
                return text;
            }
            case "%":
            case "%%": {
                const regex = globToRegExp(pattern());
                const indexes = [...Array(text.length + 1).keys()];
                const order = op.kind === "%%" ? indexes : indexes.reverse();
                for (const start of order) if (regex.test(text.slice(start))) return text.slice(0, start);
                return text;
            }
            case "/":
            case "//": {
                const source = globToRegExp(pattern()).source.slice(1, -1);
                const regex = new RegExp(source, op.kind === "//" ? "gs" : "s");
                return text.replace(regex, () => this.expandOne(parseWord(op.arg2 ?? "")));
            }
            case "^^":
                return text.toUpperCase();
            case "^":
                return text.slice(0, 1).toUpperCase() + text.slice(1);
            case ",,":
                return text.toLowerCase();
            case ",":
                return text.slice(0, 1).toLowerCase() + text.slice(1);
            case "slice": {
                const offset = Number(op.arg);
                const start = offset < 0 ? Math.max(0, text.length + offset) : offset;
                return op.arg2 === undefined ? text.slice(start) : text.slice(start, start + Number(op.arg2));
            }
        }
    }

    private partText(part: WordPart): string {
        switch (part.t) {
            case "lit":
                return part.s;
            case "tilde":
                // `~name` only means something for a user that exists; otherwise it stays as typed.
                return part.user === "" ? (this.vars.get("HOME") ?? "/home/user") : part.user === "root" ? "/root" : part.user === "user" ? "/home/user" : `~${part.user}`;
            case "var":
                return this.paramValue(part);
            case "cmd":
                return this.substitute(part.src);
            case "arith":
                return this.arith(part.src);
        }
    }

    /** One string: no word splitting, no globbing. For assignments, redirect targets and `case`. */
    expandOne(word: Word): string {
        return word.map(part => this.partText(part)).join("");
    }

    /** One pattern string, with quoted characters protected from being wildcards. */
    expandPattern(word: Word): string {
        return word
            .map(part => {
                const text = this.partText(part);
                return part.t === "lit" ? (part.q ? protect(text) : text) : "q" in part && part.q ? protect(text) : text;
            })
            .join("");
    }

    /** The fields a word becomes: split on whitespace where unquoted, then matched against files. */
    expandWord(word: Word): string[] {
        const fields: string[] = [];
        let current: string | null = null;
        const flush = () => {
            if (current !== null) fields.push(current);
            current = null;
        };
        for (const part of word) {
            if (part.t === "var" && (part.name === "@" || part.name === "*") && part.q && !part.op) {
                if (part.name === "*") {
                    current = (current ?? "") + protect(this.positional.join(" "));
                    continue;
                }
                this.positional.forEach((value, index) => {
                    if (index > 0) flush();
                    current = (current ?? "") + protect(value);
                });
                continue;
            }
            const text = this.partText(part);
            if (part.t === "lit") {
                current = (current ?? "") + (part.q ? protect(text) : text);
            } else if (part.t === "tilde" || ("q" in part && part.q)) {
                current = (current ?? "") + (part.t === "tilde" ? text : protect(text));
            } else {
                // Unquoted expansion: split on whitespace.
                const pieces = text.split(/\s+/).filter(piece => piece !== "");
                if (pieces.length === 0) {
                    if (text !== "") flush();
                    continue;
                }
                if (/^\s/.test(text)) flush();
                pieces.forEach((piece, index) => {
                    if (index > 0) flush();
                    current = (current ?? "") + piece;
                });
                if (/\s$/.test(text)) flush();
            }
        }
        flush();
        return fields.flatMap(field => this.glob(field));
    }

    private glob(field: string): string[] {
        if (!hasGlob(field)) return [unescape(field)];
        const absolute = field.startsWith("/");
        // `*/`: a trailing slash keeps the directories and stays on the names.
        const dirsOnly = field.endsWith("/");
        const segments = field.split("/").filter(segment => segment !== "");
        let candidates: string[] = [absolute ? "/" : ""];
        const join = (base: string, name: string) => (base === "" ? name : base === "/" ? `/${name}` : `${base}/${name}`);
        for (const [index, segment] of segments.entries()) {
            const last = index === segments.length - 1;
            const next: string[] = [];
            if (hasGlob(segment)) {
                const regex = globToRegExp(segment, true);
                const wantsDot = segment.startsWith(".") || segment.startsWith(`${ESC}.`);
                for (const base of candidates) {
                    let names: string[];
                    try {
                        names = this.vfs.readDir(this.resolve(base || "."));
                    } catch {
                        continue;
                    }
                    for (const name of names) {
                        if (name.startsWith(".") && !wantsDot) continue;
                        if (!regex.test(name)) continue;
                        const path = join(base, name);
                        if (!last && !this.vfs.isDir(this.resolve(path))) continue;
                        next.push(path);
                    }
                }
            } else {
                const literal = unescape(segment);
                for (const base of candidates) {
                    const path = join(base, literal);
                    if (this.vfs.exists(this.resolve(path))) next.push(path);
                }
            }
            candidates = next;
            if (candidates.length === 0) break;
        }
        if (dirsOnly) candidates = candidates.filter(path => this.vfs.isDir(this.resolve(path))).map(path => `${path}/`);
        if (candidates.length === 0) return [unescape(field)];
        return candidates.sort((a, b) => compareNames(a, b));
    }

    // ── Redirections ────────────────────────────────────────────────────────

    /** Opens the redirections; returns the streams for the command, or null after an error. */
    private openRedirs(redirs: Redir[], io: IO): IO | null {
        let { stdin, out, err } = io;
        for (const redir of redirs) {
            const target = this.expandOne(redir.target);
            if (redir.op === ">&") {
                if (target === "1" || target === "2") {
                    const to = target === "1" ? out : err;
                    if (redir.fd === 2) err = to;
                    else if (redir.fd === 1) out = to;
                } else if (target === "-") {
                    if (redir.fd === 1) out = () => {};
                    if (redir.fd === 2) err = () => {};
                } else {
                    // `>&file` is `&>file`.
                    const sink = this.fileSink(target, false, io);
                    if (!sink) return null;
                    out = sink;
                    err = sink;
                }
            } else if (redir.op === "<<<") {
                stdin = `${target}\n`;
            } else if (redir.op === "<<") {
                stdin = target;
            } else if (redir.op === "<") {
                try {
                    stdin = this.vfs.readFile(this.resolve(target));
                } catch (error) {
                    io.err(`bash: ${target}: ${fsMessage(error) ?? "cannot read"}\n`);
                    return null;
                }
            } else {
                const sink = this.fileSink(target, redir.op === ">>", io);
                if (!sink) return null;
                if (redir.fd === 2) err = sink;
                else if (redir.fd === 1) out = sink;
            }
        }
        return { stdin, out, err, tty: out === io.out ? io.tty : false };
    }

    private fileSink(path: string, append: boolean, io: IO): ((text: string) => void) | null {
        const absolute = this.resolve(path);
        if (absolute === "/dev/null") return () => {};
        try {
            if (!append || !this.vfs.exists(absolute)) this.vfs.writeFile(absolute, "", false);
            else this.vfs.writeFile(absolute, "", true);
        } catch (error) {
            io.err(`bash: ${path}: ${fsMessage(error) ?? "cannot write"}\n`);
            return null;
        }
        return text => {
            try {
                this.vfs.writeFile(absolute, text, true);
            } catch {
                // The file vanished while the command ran: the output is lost, like in a real shell.
            }
        };
    }

    // ── Execution ───────────────────────────────────────────────────────────

    execList(list: List, io: IO): number {
        let status = this.lastStatus;
        for (const entry of list) status = this.execAndOr(entry, io);
        return status;
    }

    private execAndOr(entry: AndOr, io: IO): number {
        if (entry.background) return this.runBackground(entry, io);
        // `set -e` looks only at the last command of an `&&`/`||` chain: the ones before it are tests.
        let last = entry.first;
        let status = this.guarded(entry.rest.length > 0, () => this.execPipeline(entry.first, io));
        entry.rest.forEach(({ op, pipeline }, index) => {
            if (op === "&&" ? status !== 0 : status === 0) return;
            last = pipeline;
            status = this.guarded(index < entry.rest.length - 1, () => this.execPipeline(pipeline, io));
        });
        if (status !== 0 && this.options.errexit && this.condDepth === 0 && !last.negate && !this.interactive) {
            throw new ExitSignal(status);
        }
        return status;
    }

    /** Runs `body` as a condition when `isTest` is set, so a failure inside it does not trigger `set -e`. */
    private guarded<T>(isTest: boolean, body: () => T): T {
        if (!isTest) return body();
        this.condDepth += 1;
        try {
            return body();
        } finally {
            this.condDepth -= 1;
        }
    }

    private runBackground(entry: AndOr, io: IO): number {
        const first = entry.first.cmds[0];
        const nameWord = first?.k === "simple" ? first.words[0] : undefined;
        const name = nameWord ? this.expandWord(nameWord)[0] : undefined;
        if (first?.k === "simple" && name && LONG_RUNNING.has(name) && entry.first.cmds.length === 1) {
            const words = first.words.flatMap(word => this.expandWord(word));
            const pid = this.world.nextPid++;
            const cmd = words.join(" ");
            this.world.procs.push({ pid, ppid: SHELL_PID, user: "user", cpu: 0, mem: 0.1, stat: "S", start: "09:00", time: "0:00", cmd });
            const job: Job = { id: this.world.nextJob++, pid, cmd };
            this.world.jobs.push(job);
            this.world.lastBackground = pid;
            if (this.interactive) io.out(`[${job.id}] ${pid}\n`);
            return 0;
        }
        // Anything else is over before the next prompt appears here: run it now.
        const child = this.fork();
        this.world.lastBackground = this.world.nextPid++;
        child.execAndOr({ ...entry, background: false }, io);
        return 0;
    }

    private execPipeline(pipeline: Pipeline, io: IO): number {
        let status: number;
        if (pipeline.cmds.length === 1) {
            status = this.execCmd(pipeline.cmds[0]!, io);
        } else {
            let input = io.stdin;
            let failed = 0;
            status = 0;
            pipeline.cmds.forEach((cmd, index) => {
                const last = index === pipeline.cmds.length - 1;
                const chunks: string[] = [];
                const stage: IO = {
                    stdin: input,
                    out: last ? io.out : text => chunks.push(text),
                    err: io.err,
                    tty: last ? io.tty : false,
                };
                // Each stage is a subshell: `cd`, `read` or `exit` in a pipe leaves the parent alone.
                let stageStatus: number;
                try {
                    stageStatus = this.fork().execCmd(cmd, stage);
                } catch (signal) {
                    if (!(signal instanceof ExitSignal)) throw signal;
                    stageStatus = signal.status;
                }
                if (stageStatus !== 0) failed = stageStatus;
                status = stageStatus;
                input = chunks.join("");
            });
            if (this.options.pipefail && status === 0) status = failed;
        }
        if (pipeline.negate) status = status === 0 ? 1 : 0;
        this.lastStatus = status;
        return status;
    }

    execCmd(cmd: Cmd, io: IO): number {
        this.world.steps += 1;
        if (this.world.steps > MAX_STEPS) throw new ShellFault(TOO_MANY_STEPS, 130);
        this.currentErr = io.err;
        const streams = cmd.redirs.length > 0 ? this.openRedirs(cmd.redirs, io) : io;
        if (!streams) {
            this.lastStatus = 1;
            return 1;
        }
        const status = this.execBody(cmd, streams);
        this.lastStatus = status;
        return status;
    }

    private execBody(cmd: Cmd, io: IO): number {
        switch (cmd.k) {
            case "simple":
                return this.execSimple(cmd, io);
            case "if": {
                for (const branch of cmd.branches) {
                    if (this.guarded(true, () => this.execList(branch.cond, io)) === 0) return this.execList(branch.body, io);
                }
                return cmd.otherwise ? this.execList(cmd.otherwise, io) : 0;
            }
            case "for": {
                const items = cmd.items ? cmd.items.flatMap(word => this.expandWord(word)) : [...this.positional];
                let status = 0;
                for (const item of items) {
                    this.setVar(cmd.name, item);
                    try {
                        status = this.execList(cmd.body, io);
                    } catch (signal) {
                        if (!(signal instanceof LoopSignal)) throw signal;
                        if (signal.levels > 1) {
                            signal.levels -= 1;
                            throw signal;
                        }
                        if (signal.kind === "break") break;
                    }
                }
                return status;
            }
            case "while": {
                let status = 0;
                for (;;) {
                    const test = this.guarded(true, () => this.execList(cmd.cond, io));
                    if (cmd.until ? test === 0 : test !== 0) break;
                    try {
                        status = this.execList(cmd.body, io);
                    } catch (signal) {
                        if (!(signal instanceof LoopSignal)) throw signal;
                        if (signal.levels > 1) {
                            signal.levels -= 1;
                            throw signal;
                        }
                        if (signal.kind === "break") break;
                    }
                    this.world.steps += 1;
                    if (this.world.steps > MAX_STEPS) throw new ShellFault(ENDLESS_LOOP, 130);
                }
                return status;
            }
            case "cfor": {
                if (cmd.init.trim() !== "") this.arith(cmd.init);
                let status = 0;
                for (;;) {
                    if (cmd.cond.trim() !== "" && Number(this.arith(cmd.cond)) === 0) break;
                    try {
                        status = this.execList(cmd.body, io);
                    } catch (signal) {
                        if (!(signal instanceof LoopSignal)) throw signal;
                        if (signal.levels > 1) {
                            signal.levels -= 1;
                            throw signal;
                        }
                        if (signal.kind === "break") break;
                    }
                    if (cmd.step.trim() !== "") this.arith(cmd.step);
                    this.world.steps += 1;
                    if (this.world.steps > MAX_STEPS) throw new ShellFault(ENDLESS_LOOP, 130);
                }
                return status;
            }
            case "case": {
                const subject = unescape(this.expandPattern(cmd.word));
                for (const clause of cmd.clauses) {
                    for (const pattern of clause.patterns) {
                        if (globToRegExp(this.expandPattern(pattern)).test(subject)) return this.execList(clause.body, io);
                    }
                }
                return 0;
            }
            case "func":
                this.funcs.set(cmd.name, cmd.body);
                return 0;
            case "group":
                return this.execList(cmd.body, io);
            case "subshell": {
                const child = this.fork();
                try {
                    return child.execList(cmd.body, io);
                } catch (signal) {
                    if (signal instanceof ExitSignal) return signal.status;
                    throw signal;
                }
            }
            case "arith":
                return Number(this.arith(cmd.expr)) !== 0 ? 0 : 1;
            case "dtest":
                return BUILTINS["[["]!({ shell: this, args: cmd.words.map(word => this.expandOne(word)), io, patterns: cmd.words.map(word => this.expandPattern(word)) });
        }
    }

    /**
     * In an assignment `~` also counts after each `:` (`PATH=$PATH:~/bin`), and `export NAME=~/x`
     * is an assignment too. Quoted text stays as typed.
     */
    private assignmentTildes(word: Word, afterEquals: boolean): Word {
        const out: Word = [];
        word.forEach((part, index) => {
            if (part.t !== "lit" || part.q) {
                out.push(part);
                return;
            }
            const marker = afterEquals && index === 0 ? /[:=]~(?=\/|:|$)/g : /:~(?=\/|:|$)/g;
            let last = 0;
            for (let match = marker.exec(part.s); match; match = marker.exec(part.s)) {
                const end = match.index + match[0].length;
                if (end === part.s.length && index < word.length - 1) continue;
                out.push({ ...part, s: part.s.slice(last, match.index + 1) }, { t: "tilde", user: "" });
                last = end;
            }
            out.push({ ...part, s: part.s.slice(last) });
        });
        return out;
    }

    private execSimple(cmd: Extract<Cmd, { k: "simple" }>, io: IO): number {
        const first = cmd.words[0]?.[0];
        const declares = cmd.words[0]?.length === 1 && first?.t === "lit" && !first.q && DECLARATIONS.has(first.s);
        const words = declares
            ? cmd.words.map(word => (word[0]?.t === "lit" && !word[0].q && /^[A-Za-z_][A-Za-z0-9_]*=/.test(word[0].s) ? this.assignmentTildes(word, true) : word))
            : cmd.words;
        const argv = this.expandAliases(words.flatMap(word => this.expandWord(word)));
        if (argv.length === 0) {
            // Only assignments (or only redirections): they apply to this shell. `x=$(cmd)` has cmd's status.
            this.substStatus = null;
            for (const assign of cmd.assigns) this.applyAssign(assign);
            return this.substStatus ?? 0;
        }
        if (this.options.xtrace) io.err(`+ ${argv.join(" ")}\n`);
        // `NAME=value command`: set for the command only.
        const saved: [string, string | undefined, boolean][] = [];
        for (const assign of cmd.assigns) {
            saved.push([assign.name, this.vars.get(assign.name), this.exported.has(assign.name)]);
            this.applyAssign(assign);
            this.exported.add(assign.name);
        }
        try {
            return this.dispatch(argv, io);
        } finally {
            for (const [name, value, wasExported] of saved.reverse()) {
                if (value === undefined) this.vars.delete(name);
                else this.vars.set(name, value);
                if (!wasExported) this.exported.delete(name);
            }
        }
    }

    /** Aliases work at the prompt (not inside scripts), and only on the first word. */
    private expandAliases(argv: string[]): string[] {
        if (this.scriptName !== "bash") return argv;
        const seen = new Set<string>();
        let out = argv;
        while (out[0] !== undefined && this.aliases.has(out[0]) && !seen.has(out[0])) {
            seen.add(out[0]);
            const words = (this.aliases.get(out[0])!.match(/'[^']*'|"[^"]*"|\S+/g) ?? []).map(word =>
                /^(['"]).*\1$/.test(word) ? word.slice(1, -1) : word,
            );
            out = [...words, ...out.slice(1)];
        }
        return out;
    }

    private applyAssign(assign: { name: string; value: Word; append: boolean }) {
        const value = this.expandOne(this.assignmentTildes(assign.value, false));
        this.setVar(assign.name, assign.append ? (this.vars.get(assign.name) ?? "") + value : value);
    }

    /** Looks the command up (function, builtin, program on the PATH, script) and runs it. */
    dispatch(argv: string[], io: IO): number {
        const [name = "", ...args] = argv;
        const fn = this.funcs.get(name);
        if (fn) return this.callFunction(fn, args, io);

        const builtin = BUILTINS[name];
        if (builtin) return builtin({ shell: this, args, io });

        if (name.includes("/")) return this.runPath(name, args, io);

        for (const entry of (this.vars.get("PATH") ?? "").split(":")) {
            if (entry === "") continue;
            // Like bash: a literal `~` in PATH (from a quoted "$PATH:~/bin") still means the home folder.
            const dir = entry === "~" || entry.startsWith("~/") ? (this.vars.get("HOME") ?? "/home/user") + entry.slice(1) : entry;
            const path = this.resolve(`${dir}/${name}`);
            let node;
            try {
                node = this.vfs.lookup(path);
            } catch {
                continue;
            }
            if (node?.type !== "file") continue;
            const native = NATIVE_COMMANDS[name];
            if (native && node.content.startsWith("\u007fELF")) {
                if (args[0] === "--help") {
                    const help = helpFor(name, this.world);
                    if (help) {
                        io.out(help);
                        return 0;
                    }
                }
                try {
                    return native({ name, args, io, shell: this });
                } catch (error) {
                    if (error instanceof FsError) {
                        io.err(`${name}: ${error.path}: ${error.message}\n`);
                        return 1;
                    }
                    throw error;
                }
            }
            if (this.vfs.can(path, "x")) return this.runFile(path, args, io);
            io.err(`bash: ${path}: Permission denied\n`);
            return 126;
        }
        io.err(`${this.scriptName === "bash" ? "bash" : this.scriptName}: ${name}: command not found\n`);
        return 127;
    }

    /** `./script.sh`, `/usr/bin/ls`, `../bin/tool`: a command given by path. */
    private runPath(name: string, args: string[], io: IO): number {
        const path = this.resolve(name);
        let node;
        try {
            node = this.vfs.lookup(path);
        } catch (error) {
            io.err(`bash: ${name}: ${fsMessage(error) ?? "cannot execute"}\n`);
            return 126;
        }
        if (!node) {
            io.err(`bash: ${name}: No such file or directory\n`);
            return 127;
        }
        if (node.type === "dir") {
            io.err(`bash: ${name}: Is a directory\n`);
            return 126;
        }
        if (node.type !== "file" || !this.vfs.can(path, "x")) {
            io.err(`bash: ${name}: Permission denied\n`);
            return 126;
        }
        const native = NATIVE_COMMANDS[basename(path)];
        if (native && node.content.startsWith("\u007fELF")) return native({ name: basename(path), args, io, shell: this });
        return this.runFile(name, args, io);
    }

    callFunction(body: Cmd, args: string[], io: IO): number {
        if (this.depth >= MAX_DEPTH) {
            io.err("bash: maximum function nesting level exceeded\n");
            return 1;
        }
        const savedPositional = this.positional;
        this.positional = args;
        this.depth += 1;
        const frame = new Map<string, string | undefined>();
        this.locals.push(frame);
        try {
            return this.execCmd(body, io);
        } catch (signal) {
            if (signal instanceof ReturnSignal) return signal.status;
            throw signal;
        } finally {
            this.locals.pop();
            for (const [name, value] of frame) {
                if (value === undefined) this.vars.delete(name);
                else this.vars.set(name, value);
            }
            this.depth -= 1;
            this.positional = savedPositional;
        }
    }
}

/**
 * The source of `$(( ))`, parsed as if it were inside double quotes (so `$x` expands, `*` stays).
 * Quotes of its own are dropped, as bash does, but not those inside a `$( )` in there.
 */
function parseWordInQuotes(source: string): Word {
    return parseHereDoc(source).map(part => (part.t === "lit" ? { ...part, s: part.s.replace(/"/g, "") } : part));
}

export type { ParamOp };
