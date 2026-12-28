/** Programs about the system: processes, users, the date, the environment, running scripts. */

import { L, m, same } from "@mastery/i18n/text";

import { findInPath } from "../builtins";
import { COMMAND_DOCS, findDoc } from "../../content/commandDocs";
import type { NativeCommand, World } from "../types";
import { FsError, LEARNER, ROOT, USERS, groupId, type Identity } from "../vfs";
import { say } from "../words";
import { optionError, parseOpts } from "./util";

const ps: NativeCommand = ctx => {
    // `--sort=-%cpu` (also `--sort -%mem`, `k -pcpu`): the busiest process first.
    let sortKey: string | undefined;
    const plain: string[] = [];
    for (let index = 0; index < ctx.args.length; index += 1) {
        const arg = ctx.args[index]!;
        if (arg.startsWith("--sort=")) sortKey = arg.slice(7);
        else if (arg === "--sort" || arg === "k") sortKey = ctx.args[++index];
        else if (arg.startsWith("--")) {
            const option = same(`'${arg}'`);
            const note = L(
                m`unknown option ${option} in this practice shell. Try \`ps aux\` and sort with \`sort\`.`,
                m`Option ${option} kennt diese Übungs-Shell nicht. Probiere \`ps aux\` und sortiere mit \`sort\`.`,
            );
            ctx.io.err(`ps: ${say(ctx.shell.world, note)}\n`);
            return 1;
        } else plain.push(arg);
    }
    const raw = plain.map(arg => arg.replace(/^-/, ""));
    const joined = raw.join("");
    const wide = joined.includes("aux") || joined.includes("ef") || joined.includes("e") || joined.includes("A") || joined.includes("ax");
    const full = joined.includes("aux") || joined.includes("u");
    const forkFormat = joined.includes("ef") || joined.includes("f");
    const world = ctx.shell.world;
    const mine = { pid: world.nextPid + 500, ppid: 1001, user: "user", cpu: 0, mem: 0.1, stat: "R+", start: "09:00", time: "0:00", cmd: ctx.args.length > 0 ? `ps ${ctx.args.join(" ")}` : "ps" };
    const shellProc = world.procs.find(proc => proc.pid === 1001);
    const children = world.procs.filter(proc => proc.ppid === 1001);
    const pidIndex = ctx.args.indexOf("-p");
    let list = wide ? [...world.procs, mine] : [...(shellProc ? [{ ...shellProc, cmd: "bash" }] : []), ...children, mine];
    if (pidIndex >= 0) list = world.procs.filter(proc => String(proc.pid) === ctx.args[pidIndex + 1]);
    const userIndex = ctx.args.findIndex(arg => arg === "-u" || arg === "-U");
    if (userIndex >= 0) list = list.filter(proc => proc.user === ctx.args[userIndex + 1]);
    list.sort((a, b) => a.pid - b.pid);
    if (sortKey !== undefined) {
        const descending = sortKey.startsWith("-");
        const field = sortKey.replace(/^[-+]/, "").replace(/^%/, "p");
        const value = (proc: (typeof list)[number]) => (field === "pcpu" || field === "cpu" ? proc.cpu : field === "pmem" || field === "mem" || field === "rss" || field === "vsz" ? proc.mem : field === "pid" ? proc.pid : null);
        if (value(mine) === null) {
            const wanted = same(`'${sortKey}'`);
            const known = same("%cpu, %mem, pid");
            const note = L(
                m`unknown sort specifier ${wanted}. Known here: ${known} (a leading - sorts largest first).`,
                m`unbekannter Sortierschlüssel ${wanted}. Hier gibt es: ${known} (ein - davor sortiert das Größte nach oben).`,
            );
            ctx.io.err(`ps: ${say(ctx.shell.world, note)}\n`);
            return 1;
        }
        list.sort((a, b) => (descending ? value(b)! - value(a)! : value(a)! - value(b)!));
    }
    const fmtTime = (text: string) => text.padStart(7, "0").replace(/^0*(\d+):(\d\d)$/, "$1:$2");
    if (full && joined.includes("u") && (joined.includes("aux") || joined.includes("au"))) {
        ctx.io.out("USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n");
        for (const proc of list) {
            const vsz = Math.round(proc.mem * 20000);
            ctx.io.out(
                `${proc.user.padEnd(8)} ${String(proc.pid).padStart(6)} ${proc.cpu.toFixed(1).padStart(4)} ${proc.mem.toFixed(1).padStart(4)} ${String(vsz).padStart(6)} ${String(Math.round(vsz / 4)).padStart(5)} ${proc.pid === 1 || proc.user === "root" ? "?       " : "pts/0   "} ${proc.stat.padEnd(4)} ${proc.start.padStart(5)} ${fmtTime(proc.time).padStart(6)} ${proc.cmd}\n`,
            );
        }
        return 0;
    }
    if (forkFormat) {
        ctx.io.out("UID          PID    PPID  C STIME TTY          TIME CMD\n");
        for (const proc of list) {
            ctx.io.out(`${proc.user.padEnd(8)} ${String(proc.pid).padStart(6)} ${String(proc.ppid).padStart(7)}  0 ${proc.start} ${proc.user === "root" ? "?       " : "pts/0   "} 00:00:00 ${proc.cmd}\n`);
        }
        return 0;
    }
    ctx.io.out("    PID TTY          TIME CMD\n");
    for (const proc of list) {
        ctx.io.out(`${String(proc.pid).padStart(7)} pts/0    00:00:00 ${proc.cmd.split(" ")[0]!.split("/").pop()}\n`);
    }
    return 0;
};

function matchProcs(ctx: Parameters<NativeCommand>[0], pattern: string, full: boolean, exact: boolean) {
    const regex = (() => {
        try {
            return new RegExp(pattern);
        } catch {
            return null;
        }
    })();
    return ctx.shell.world.procs.filter(proc => {
        const name = proc.cmd.split(" ")[0]!.split("/").pop()!.replace(/^-/, "");
        const subject = full ? proc.cmd : name;
        if (exact) return name === pattern;
        return regex ? regex.test(subject) : subject.includes(pattern);
    });
}

const pgrep: NativeCommand = ctx => {
    const parsed = parseOpts("pgrep", ctx.args, { flags: "flxia", values: "u", long: { full: "f", "list-name": "l", "list-full": "a", exact: "x", "ignore-case": "i", euid: "u" } });
    if (parsed.error) return optionError(ctx, parsed);
    const [pattern] = parsed.operands;
    if (!pattern) {
        ctx.io.err("pgrep: no matching criteria specified\nTry `pgrep --help' for more information.\n");
        return 2;
    }
    const found = matchProcs(ctx, pattern, parsed.flags.has("f"), parsed.flags.has("x")).filter(
        proc => proc.pid !== 1001 && (!parsed.values.u || proc.user === parsed.values.u),
    );
    for (const proc of found) {
        ctx.io.out(`${proc.pid}${parsed.flags.has("a") ? ` ${proc.cmd}` : parsed.flags.has("l") ? ` ${proc.cmd.split(" ")[0]!.split("/").pop()}` : ""}\n`);
    }
    return found.length > 0 ? 0 : 1;
};

function killMatching(command: "pkill" | "killall"): NativeCommand {
    return ctx => {
        let signal: string | null = null;
        const rest: string[] = [];
        for (let i = 0; i < ctx.args.length; i += 1) {
            const arg = ctx.args[i]!;
            if (arg === "-s" || arg === "--signal") signal = `-${ctx.args[++i] ?? ""}`;
            else if (/^-(\d+|[A-Z][A-Z0-9]*)$/.test(arg)) signal = arg;
            else rest.push(arg);
        }
        const parsed = parseOpts(command, rest, { flags: "fxiqe", values: "u", long: { full: "f", exact: "x", "ignore-case": "i", euid: "u", echo: "e" } });
        if (parsed.error) return optionError(ctx, parsed);
        const pattern = parsed.operands[0];
        if (!pattern) {
            ctx.io.err(`${command}: no process specified\n`);
            return command === "killall" ? 1 : 2;
        }
        const found = matchProcs(ctx, pattern, parsed.flags.has("f"), command === "killall" || parsed.flags.has("x")).filter(
            proc => proc.pid !== 1001 && (!parsed.values.u || proc.user === parsed.values.u),
        );
        if (found.length === 0) {
            if (command === "killall") ctx.io.err(`${command}: ${pattern}: no process found\n`);
            return 1;
        }
        let status = 0;
        for (const proc of found) {
            const code = ctx.shell.dispatch(["kill", ...(signal ? [signal] : []), String(proc.pid)], {
                ...ctx.io,
                err: text => ctx.io.err(text.replace(/^bash: kill:/, `${command}:`)),
            });
            if (code !== 0) status = 1;
        }
        return status;
    };
}

const which: NativeCommand = ctx => {
    let status = 0;
    for (const name of ctx.args.filter(arg => !arg.startsWith("-"))) {
        const path = findInPath(ctx.shell, name);
        if (path) ctx.io.out(`${path}\n`);
        else status = 1;
    }
    return status;
};

const date: NativeCommand = ctx => {
    const now = new Date(ctx.shell.vfs.now);
    const format = ctx.args.find(arg => arg.startsWith("+"));
    const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const pad = (value: number, width = 2) => String(value).padStart(width, "0");
    if (!format) {
        ctx.io.out(`${DAYS[now.getUTCDay()]!.slice(0, 3)} ${MONTHS[now.getUTCMonth()]!.slice(0, 3)} ${String(now.getUTCDate()).padStart(2, " ")} ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} UTC ${now.getUTCFullYear()}\n`);
        return 0;
    }
    const table: Record<string, string> = {
        Y: String(now.getUTCFullYear()),
        y: pad(now.getUTCFullYear() % 100),
        m: pad(now.getUTCMonth() + 1),
        d: pad(now.getUTCDate()),
        e: String(now.getUTCDate()).padStart(2, " "),
        H: pad(now.getUTCHours()),
        M: pad(now.getUTCMinutes()),
        S: pad(now.getUTCSeconds()),
        A: DAYS[now.getUTCDay()]!,
        a: DAYS[now.getUTCDay()]!.slice(0, 3),
        B: MONTHS[now.getUTCMonth()]!,
        b: MONTHS[now.getUTCMonth()]!.slice(0, 3),
        F: `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`,
        T: `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`,
        s: String(Math.floor(now.getTime() / 1000)),
        Z: "UTC",
        j: pad(Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - Date.UTC(now.getUTCFullYear(), 0, 0)) / 86_400_000), 3),
        n: "\n",
        t: "\t",
        "%": "%",
    };
    ctx.io.out(`${format.slice(1).replace(/%(.)/g, (_, key: string) => table[key] ?? `%${key}`)}\n`);
    return 0;
};

const env: NativeCommand = ctx => {
    const assignments: [string, string][] = [];
    let index = 0;
    for (; index < ctx.args.length; index += 1) {
        const arg = ctx.args[index]!;
        const match = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/.exec(arg);
        if (match) assignments.push([match[1]!, match[2]!]);
        else if (arg === "-i") continue;
        else break;
    }
    const command = ctx.args.slice(index);
    if (command.length === 0) {
        const merged = { ...ctx.shell.environment(), ...Object.fromEntries(assignments) };
        for (const [name, value] of Object.entries(merged)) ctx.io.out(`${name}=${value}\n`);
        return 0;
    }
    const child = ctx.shell.fork();
    for (const [name, value] of assignments) {
        child.vars.set(name, value);
        child.exported.add(name);
    }
    return child.dispatch(command, ctx.io);
};

const printenv: NativeCommand = ctx => {
    const environment = ctx.shell.environment();
    if (ctx.args.length === 0) {
        for (const [name, value] of Object.entries(environment)) ctx.io.out(`${name}=${value}\n`);
        return 0;
    }
    let status = 0;
    for (const name of ctx.args) {
        if (environment[name] === undefined) status = 1;
        else ctx.io.out(`${environment[name]}\n`);
    }
    return status;
};

const bash: NativeCommand = ctx => {
    const args = [...ctx.args];
    let command: string | undefined;
    const options: { errexit?: boolean; nounset?: boolean; xtrace?: boolean } = {};
    while (args[0]?.startsWith("-") && args[0] !== "-") {
        const flag = args.shift()!;
        if (flag === "--") break;
        if (flag === "--version") {
            ctx.io.out("GNU bash, version 5.2.21(1)-release (x86_64-pc-linux-gnu)\n");
            return 0;
        }
        if (flag.startsWith("--")) continue;
        // Bundled like the real thing: `bash -ex script.sh`, `bash -xc '...'`.
        for (const letter of flag.slice(1)) {
            if (letter === "e") options.errexit = true;
            else if (letter === "u") options.nounset = true;
            else if (letter === "x") options.xtrace = true;
            else if (letter === "c") {
                command = args.shift();
                if (command === undefined) {
                    ctx.io.err("bash: -c: option requires an argument\n");
                    return 2;
                }
            }
        }
    }
    if (command !== undefined) {
        // A new program: it sees exported variables only, like a script does.
        const child = ctx.shell.spawn();
        child.options = { ...child.options, ...options };
        child.interactive = false;
        const [name, ...rest] = args;
        child.positional = rest;
        if (name) child.scriptName = name;
        return child.run(command, ctx.io);
    }
    const [file, ...rest] = args;
    if (!file) {
        const note = L(
            "starting another interactive shell is not supported here. Use `bash script.sh` or `bash -c '...'`.",
            "eine weitere interaktive Shell lässt sich hier nicht starten. Nimm `bash script.sh` oder `bash -c '...'`.",
        );
        ctx.io.err(`bash: ${say(ctx.shell.world, note)}\n`);
        return 1;
    }
    return ctx.shell.runFile(file, rest, ctx.io, options);
};

/** Shows a text the way `less` does: a pager on a screen, the text as it is into a pipe or a file. */
function page(ctx: Parameters<NativeCommand>[0], title: string, text: string, numbers = false) {
    if (ctx.io.tty) ctx.shell.world.pagerRequest = { title, text, numbers };
    else ctx.io.out(text);
}

const man: NativeCommand = ctx => {
    const name = ctx.args.find(arg => !arg.startsWith("-"));
    if (!name) {
        ctx.io.err("What manual page do you want?\nFor example, try 'man man'.\n");
        return 1;
    }
    const doc = findDoc(name);
    if (!doc) {
        ctx.io.err(`No manual entry for ${name}\n`);
        return 16;
    }
    const { world } = ctx.shell;
    const upper = doc.name.toUpperCase();
    let text = `${upper}(1)      User Commands      ${upper}(1)\n\nNAME\n       ${doc.name} - ${say(world, doc.summary)}\n\nSYNOPSIS\n       ${doc.synopsis}\n`;
    if (doc.options.length > 0) {
        text += "\nOPTIONS\n";
        for (const [flag, description] of doc.options) text += `       ${flag}\n              ${say(world, description)}\n`;
    }
    if (doc.examples.length > 0) {
        text += "\nEXAMPLES\n";
        for (const [command, description] of doc.examples) text += `       ${command}\n              ${say(world, description)}\n`;
    }
    page(ctx, `Manual page ${doc.name}(1)`, text);
    return 0;
};

/** `--help` for any program that has an entry in the command docs. */
export function helpFor(name: string, world: World): string | null {
    const doc = findDoc(name);
    if (!doc) return null;
    let text = `Usage: ${doc.synopsis}\n${say(world, doc.summary)}\n`;
    if (doc.options.length > 0) {
        text += "\n";
        for (const [flag, description] of doc.options) text += `  ${flag.padEnd(22)}${say(world, description)}\n`;
    }
    return text;
}

/** The files a pager was given, or stdin; null after an error that was already reported. */
function pagerInput(ctx: Parameters<NativeCommand>[0], names: readonly string[]): { title: string; text: string; status: number } | null {
    if (names.length === 0 && ctx.io.stdin === "") {
        ctx.io.err(ctx.name === "less" ? 'Missing filename ("less --help" for help)\n' : "more: bad usage\nTry 'more --help' for more information.\n");
        return null;
    }
    let text = "";
    let status = 0;
    const shown: string[] = [];
    for (const name of names.length === 0 ? ["-"] : names) {
        if (name !== "-" && ctx.shell.vfs.isDir(ctx.shell.resolve(name))) {
            ctx.io.err(`${name} is a directory\n`);
            status = 1;
            continue;
        }
        try {
            text += name === "-" ? ctx.io.stdin : ctx.shell.vfs.readFile(ctx.shell.resolve(name));
            shown.push(name === "-" ? "(standard input)" : name);
        } catch (error) {
            if (!(error instanceof FsError)) throw error;
            ctx.io.err(`${name}: ${error.message}\n`);
            status = 1;
        }
    }
    return shown.length === 0 ? null : { title: shown.join(", "), text, status };
}

const less: NativeCommand = ctx => {
    const parsed = parseOpts("less", ctx.args, {
        flags: "NnSRFXiIMmg",
        long: { "LINE-NUMBERS": "N", "chop-long-lines": "S", "RAW-CONTROL-CHARS": "R", "quit-if-one-screen": "F", "no-init": "X", "ignore-case": "i" },
    });
    if (parsed.error) return optionError(ctx, parsed);
    const input = pagerInput(ctx, parsed.operands);
    if (!input) return 1;
    page(ctx, input.title, input.text, parsed.flags.has("N"));
    return input.status;
};

/** `more` leaves the screen as it is at the end of a file; the terminal here scrolls, so it prints it all. */
const more: NativeCommand = ctx => {
    const input = pagerInput(ctx, ctx.args.filter(arg => arg === "-" || !arg.startsWith("-")));
    if (!input) return 1;
    ctx.io.out(input.text);
    return input.status;
};

/** Shell builtins that are no programs of their own, so `sudo` cannot start them. */
const NOT_PROGRAMS = new Set(["alias", "bg", "cd", "command", "declare", "eval", "exec", "exit", "export", "fg", "history", "jobs", "let", "local", "read", "set", "shift", "shopt", "source", "trap", "type", "ulimit", "umask", "unalias", "unset", "wait", "."]);

/**
 * `sudo command`: runs one command as another user, root unless `-u` names someone else. A real sudo
 * asks for your password first; here you have just typed it.
 */
const sudo: NativeCommand = ctx => {
    const { world } = ctx.shell;
    const args = [...ctx.args];
    let user = "root";
    let listing = false;
    const usage = () => {
        ctx.io.err("usage: sudo -h | -K | -k | -V\nusage: sudo -v [-u user]\nusage: sudo -l\nusage: sudo [-u user] [VAR=value] command [arg ...]\n");
        return 1;
    };
    const unsupported = (what: string) => {
        world.notSimulated = true;
        const shown = same(`'${what}'`);
        const note = L(
            m`${shown} would open a root shell, which this practice shell does not have. Put ${same("sudo")} in front of the one command that needs it.`,
            m`${shown} würde eine Root-Shell öffnen, die es in dieser Übungs-Shell nicht gibt. Setze ${same("sudo")} vor den einen Befehl, der es braucht.`,
        );
        ctx.io.err(`sudo: ${say(world, note)}\n`);
        return 1;
    };
    while (args[0]?.startsWith("-")) {
        const flag = args.shift()!;
        if (flag === "--") break;
        if (flag === "-u" || flag === "--user") user = args.shift() ?? "";
        else if (flag.startsWith("--user=")) user = flag.slice(7);
        else if (flag === "-l" || flag === "--list") listing = true;
        else if (flag === "-V" || flag === "--version") {
            ctx.io.out("Sudo version 1.9.15p5\n");
            return 0;
        } else if (flag === "-i" || flag === "-s" || flag === "--login" || flag === "--shell") return unsupported(`sudo ${flag}`);
        else if (flag === "-k" || flag === "-K" || flag === "-v") {
            if (args.length === 0) return 0;
        } else if (!["-n", "-E", "-H", "--preserve-env"].includes(flag)) return usage();
    }
    if (listing) {
        ctx.io.out("User user may run the following commands on mastery:\n    (ALL : ALL) ALL\n");
        return 0;
    }
    const assignments: [string, string][] = [];
    for (let match; (match = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/.exec(args[0] ?? "")); args.shift()) assignments.push([match[1]!, match[2]!]);
    const [command] = args;
    if (command === undefined) return usage();
    if (!(user in USERS)) {
        ctx.io.err(`sudo: unknown user ${user}\n`);
        return 1;
    }
    if (command === "su") return unsupported("sudo su");
    if (NOT_PROGRAMS.has(command)) {
        ctx.io.err(`sudo: ${command}: command not found\nsudo: "${command}" is a shell built-in command, it cannot be run directly.\nsudo: the -s option may be used to run a privileged shell.\n`);
        return 1;
    }
    // A new program: it sees exported variables only, and none of this shell's functions or aliases.
    const child = ctx.shell.spawn();
    child.interactive = ctx.shell.interactive;
    for (const [name, value] of [["USER", user], ["LOGNAME", user], ["SUDO_USER", "user"], ...assignments] as [string, string][]) {
        child.vars.set(name, value);
        child.exported.add(name);
    }
    const vfs = ctx.shell.vfs;
    const before = vfs.identity;
    vfs.identity = user === "user" ? before : user === "root" ? ROOT : { name: user, group: user, groups: [user] };
    try {
        return child.dispatch(args, {
            ...ctx.io,
            err: text => ctx.io.err(text.replace(/^bash: (?=.*: command not found)/, "sudo: ")),
        });
    } finally {
        vfs.identity = before;
    }
};

const top: NativeCommand = ctx => {
    const procs = [...ctx.shell.world.procs].sort((a, b) => b.cpu - a.cpu || a.pid - b.pid);
    ctx.io.out(
        `top - 09:00:00 up 3 days,  4:12,  1 user,  load average: 0.08, 0.03, 0.01\nTasks: ${procs.length + 1} total,   1 running, ${procs.length} sleeping,   0 stopped,   0 zombie\n%Cpu(s):  1.0 us,  0.5 sy,  0.0 ni, 98.5 id\nMiB Mem :   7937.0 total,   5120.3 free,   1204.6 used\n\n    PID USER      PR  NI    VIRT    RES  %CPU  %MEM     TIME+ COMMAND\n`,
    );
    for (const proc of procs) {
        ctx.io.out(`${String(proc.pid).padStart(7)} ${proc.user.padEnd(9)} 20   0  ${String(Math.round(proc.mem * 20000)).padStart(6)} ${String(Math.round(proc.mem * 5000)).padStart(6)} ${proc.cpu.toFixed(1).padStart(5)} ${proc.mem.toFixed(1).padStart(5)}   0:00.00 ${proc.cmd.split(" ")[0]!.split("/").pop()}\n`);
    }
    return 0;
};

/** The account `id` and `groups` are asked about: the one acting, or a named one. */
function account(ctx: Parameters<NativeCommand>[0], name: string | undefined): Identity | null {
    const acting = ctx.shell.vfs.identity;
    if (name === undefined || name === acting.name) return acting;
    if (name === "user") return { ...LEARNER, groups: [...LEARNER.groups] };
    if (name === "root") return ROOT;
    if (name in USERS) return { name, group: name, groups: [name] };
    ctx.io.err(`${ctx.name}: ‘${name}’: no such user\n`);
    return null;
}

export const SYSTEM_COMMANDS: Record<string, NativeCommand> = {
    ps,
    pgrep,
    pkill: killMatching("pkill"),
    killall: killMatching("killall"),
    which,
    date,
    env,
    printenv,
    bash,
    sh: bash,
    man,
    less,
    more,
    top,
    sudo,
    whoami: ctx => (ctx.io.out(`${ctx.shell.vfs.identity.name}\n`), 0),
    id: ctx => {
        const parsed = parseOpts("id", ctx.args, { flags: "ugGnr", long: { user: "u", group: "g", groups: "G", name: "n", real: "r" } });
        if (parsed.error) return optionError(ctx, parsed);
        const who = account(ctx, parsed.operands[0]);
        if (!who) return 1;
        const named = parsed.flags.has("n");
        const uid = USERS[who.name] ?? 1000;
        const gid = groupId(who.group, who);
        if (parsed.flags.has("u")) ctx.io.out(named ? `${who.name}\n` : `${uid}\n`);
        else if (parsed.flags.has("g")) ctx.io.out(named ? `${who.group}\n` : `${gid}\n`);
        else if (parsed.flags.has("G")) ctx.io.out(`${who.groups.map(group => (named ? group : groupId(group, who))).join(" ")}\n`);
        else if (named) {
            ctx.io.err("id: cannot print only names or real IDs in default format\n");
            return 1;
        } else {
            ctx.io.out(`uid=${uid}(${who.name}) gid=${gid}(${who.group}) groups=${who.groups.map(group => `${groupId(group, who)}(${group})`).join(",")}\n`);
        }
        return 0;
    },
    groups: ctx => {
        const name = ctx.args.find(arg => !arg.startsWith("-"));
        const who = account(ctx, name);
        if (!who) return 1;
        ctx.io.out(`${name ? `${name} : ` : ""}${who.groups.join(" ")}\n`);
        return 0;
    },
    hostname: ctx => (ctx.io.out("mastery\n"), 0),
    uname: ctx => {
        const all = ctx.args.includes("-a");
        ctx.io.out(all ? "Linux mastery 6.8.0-mastery #1 SMP x86_64 GNU/Linux\n" : ctx.args.includes("-r") ? "6.8.0-mastery\n" : "Linux\n");
        return 0;
    },
    uptime: ctx => (ctx.io.out(" 09:00:00 up 3 days,  4:12,  1 user,  load average: 0.08, 0.03, 0.01\n"), 0),
    df: ctx => {
        ctx.io.out(
            "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        40G   12G   26G  32% /\ntmpfs           3.9G     0  3.9G   0% /dev/shm\n",
        );
        return 0;
    },
    free: ctx => {
        const parsed = parseOpts("free", ctx.args, { flags: "hmgkbtw", long: { human: "h", mebi: "m", gibi: "g", kibi: "k", bytes: "b" } });
        if (parsed.error) return optionError(ctx, parsed);
        const kib = [
            ["Mem:", 8127488, 1233408, 5243136, 1024, 1650944, 6576128],
            ["Swap:", 2097148, 0, 2097148],
        ] as const;
        const human = (value: number) => {
            if (value === 0) return "0B";
            const units = ["Ki", "Mi", "Gi"];
            let amount = value;
            let unit = 0;
            while (amount >= 1024 && unit < units.length - 1) {
                amount /= 1024;
                unit += 1;
            }
            return `${amount >= 100 || Number.isInteger(amount) ? Math.round(amount) : amount.toFixed(1)}${units[unit]}`;
        };
        const show = (value: number) =>
            parsed.flags.has("h")
                ? human(value)
                : parsed.flags.has("g")
                  ? String(Math.floor(value / 1048576))
                  : parsed.flags.has("m")
                    ? String(Math.floor(value / 1024))
                    : parsed.flags.has("b")
                      ? String(value * 1024)
                      : String(value);
        ctx.io.out("               total        used        free      shared  buff/cache   available\n");
        for (const [label, ...values] of kib) ctx.io.out(`${label.padEnd(7)}${values.map(value => show(value).padStart(12)).join("")}\n`);
        return 0;
    },
    sleep: ctx => {
        if (ctx.args.length === 0) {
            ctx.io.err("sleep: missing operand\nTry 'sleep --help' for more information.\n");
            return 1;
        }
        if (ctx.args.some(arg => Number.isNaN(Number(arg.replace(/[smhd]$/, ""))))) {
            ctx.io.err(`sleep: invalid time interval ‘${ctx.args.find(arg => Number.isNaN(Number(arg.replace(/[smhd]$/, ""))))}’\nTry 'sleep --help' for more information.\n`);
            return 1;
        }
        // Waiting is skipped: the simulated clock moves instead.
        return 0;
    },
    yes: ctx => {
        const text = ctx.args.length > 0 ? ctx.args.join(" ") : "y";
        ctx.io.out(`${`${text}\n`.repeat(200)}`);
        return 0;
    },
    mktemp: ctx => {
        const path = `/tmp/tmp.${(ctx.shell.world.nextPid++).toString(36).padStart(10, "X")}`;
        ctx.shell.vfs.writeFile(path, "");
        ctx.io.out(`${path}\n`);
        return 0;
    },
};

export { COMMAND_DOCS };
