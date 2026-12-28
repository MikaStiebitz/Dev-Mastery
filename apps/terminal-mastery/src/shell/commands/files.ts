/** Programs that work on files and directories: ls, cp, mv, rm, mkdir, chmod, find, ... */

import { L, m } from "@mastery/i18n/text";

import { gunzipData, rawSize, unpackTar } from "../archive";
import { globToRegExp } from "../glob";
import { formatTime, humanSize, modeString, parseOctal, typeChar } from "../format";
import type { Ctx, NativeCommand } from "../types";
import { FsError, GROUPS, USERS, basename, compareNames, dirname, groupId, joinPath, normalizePath, type Node } from "../vfs";
import { say } from "../words";
import { fsFail, joinLines, lines, notSimulated, optionError, parseOpts, readInputs } from "./util";

// ── ls ──────────────────────────────────────────────────────────────────────

interface Entry {
    name: string;
    path: string;
    node: Node;
}

function classify(entry: Entry, flagF: boolean): string {
    if (!flagF) return entry.name;
    if (entry.node.type === "dir") return `${entry.name}/`;
    if (entry.node.type === "link") return `${entry.name}@`;
    if ((entry.node.mode & 0o111) !== 0) return `${entry.name}*`;
    return entry.name;
}

function columns(names: string[], width = 80): string {
    if (names.length === 0) return "";
    const longest = Math.max(...names.map(name => name.length)) + 2;
    const perRow = Math.max(1, Math.floor(width / longest));
    const rows = Math.ceil(names.length / perRow);
    const cols = Math.ceil(names.length / rows);
    const out: string[] = [];
    for (let row = 0; row < rows; row += 1) {
        const cells: string[] = [];
        for (let col = 0; col < cols; col += 1) {
            const name = names[col * rows + row];
            if (name === undefined) continue;
            const last = col * rows + rows + row >= names.length;
            cells.push(last ? name : name.padEnd(longest));
        }
        out.push(cells.join(""));
    }
    return `${out.join("\n")}\n`;
}

const ls: NativeCommand = ctx => {
    const parsed = parseOpts("ls", ctx.args, {
        flags: "aAlhRdrtS1FUicx",
        long: { all: "a", "almost-all": "A", "human-readable": "h", recursive: "R", directory: "d", reverse: "r", color: "c", classify: "F", sort: "s" },
        values: "s",
        lenientLong: true,
    });
    if (parsed.error) return optionError(ctx, parsed);
    const { flags } = parsed;
    // `--sort=size` and `--sort=time` are `-S` and `-t`.
    if (parsed.values.s === "size") flags.add("S");
    else if (parsed.values.s === "time") flags.add("t");
    else if (parsed.values.s !== undefined && parsed.values.s !== "name") return notSimulated(ctx, `--sort=${parsed.values.s}`);
    const vfs = ctx.shell.vfs;
    const long = flags.has("l");
    const operands = parsed.operands.length > 0 ? parsed.operands : ["."];
    let status = 0;

    const sizeText = (node: Node) => (flags.has("h") ? humanSize(vfs.size(node)) : String(vfs.size(node)));

    const sorted = (entries: Entry[]): Entry[] => {
        let list = [...entries];
        if (flags.has("S")) list.sort((a, b) => vfs.size(b.node) - vfs.size(a.node) || compareNames(a.name, b.name));
        else if (flags.has("t")) list.sort((a, b) => b.node.mtime - a.node.mtime || compareNames(a.name, b.name));
        else if (!flags.has("U")) list.sort((a, b) => compareNames(a.name, b.name));
        if (flags.has("r")) list = list.reverse();
        return list;
    };

    const render = (entries: Entry[], showTotal: boolean): string => {
        if (!long) {
            const names = entries.map(entry => classify(entry, flags.has("F")));
            if (ctx.io.tty && !flags.has("1")) return columns(names);
            return joinLines(names);
        }
        const rows = entries.map(entry => {
            const { node } = entry;
            const links =
                node.type === "dir" ? 2 + Object.values(node.children).filter(child => child.type === "dir").length : vfs.linkCount(node);
            let name = classify(entry, flags.has("F"));
            if (node.type === "link") name = `${entry.name} -> ${node.target}`;
            return [
                `${typeChar(node)}${modeString(node.mode)}`,
                String(links),
                node.owner,
                node.group,
                sizeText(node),
                formatTime(node.mtime),
                name,
            ];
        });
        const widths = [0, 1, 2, 3, 4].map(column => Math.max(0, ...rows.map(row => row[column]!.length)));
        let text = "";
        if (showTotal) {
            const blocks = entries.reduce((sum, entry) => sum + Math.max(4, Math.ceil(vfs.size(entry.node) / 4096) * 4), 0);
            text += `total ${blocks}\n`;
        }
        for (const row of rows) {
            text += `${row[0]} ${row[1]!.padStart(widths[1]!)} ${row[2]!.padEnd(widths[2]!)} ${row[3]!.padEnd(widths[3]!)} ${row[4]!.padStart(widths[4]!)} ${row[5]} ${row[6]}\n`;
        }
        return text;
    };

    const listDir = (path: string, shown: string, header: boolean, first: boolean): boolean => {
        let node: Node;
        try {
            node = vfs.need(path);
        } catch (error) {
            status = 2;
            ctx.io.err(`ls: cannot access '${shown}': ${error instanceof FsError ? error.message : "error"}\n`);
            return false;
        }
        if (node.type !== "dir" || flags.has("d")) {
            ctx.io.out(render([{ name: shown, path, node: vfs.need(path, false) }], false));
            return true;
        }
        let names: string[];
        try {
            names = vfs.readDir(path);
        } catch (error) {
            status = 2;
            ctx.io.err(`ls: cannot open directory '${shown}': ${error instanceof FsError ? error.message : "error"}\n`);
            return false;
        }
        const all = flags.has("a") || flags.has("A");
        const entries: Entry[] = [];
        if (flags.has("a")) {
            entries.push({ name: ".", path, node });
            entries.push({ name: "..", path: dirname(path), node: vfs.need(dirname(path)) });
        }
        for (const name of names) {
            if (name.startsWith(".") && !all) continue;
            entries.push({ name, path: joinPath(path, name), node: vfs.need(joinPath(path, name), false) });
        }
        const ordered = sorted(entries);
        if (header) ctx.io.out(`${first ? "" : "\n"}${shown}:\n`);
        ctx.io.out(render(ordered, true));
        if (flags.has("R")) {
            for (const entry of ordered) {
                if (entry.name === "." || entry.name === ".." || entry.node.type !== "dir") continue;
                listDir(entry.path, shown === "." ? `./${entry.name}` : `${shown.replace(/\/$/, "")}/${entry.name}`, true, false);
            }
        }
        return true;
    };

    // Files first, then directories, like the real thing.
    const files: Entry[] = [];
    const dirs: string[] = [];
    for (const operand of operands) {
        const path = ctx.shell.resolve(operand);
        try {
            const own = vfs.need(path, false);
            // With `-l`, `-d` or `-F` a link to a folder is shown as the link itself (`link/` shows the folder).
            if (own.type === "link" && !operand.endsWith("/") && (long || flags.has("d") || flags.has("F"))) {
                files.push({ name: operand, path, node: own });
                continue;
            }
            const node = vfs.need(path);
            if (node.type === "dir" && !flags.has("d")) dirs.push(operand);
            else files.push({ name: operand, path, node: own });
        } catch (error) {
            status = 2;
            ctx.io.err(`ls: cannot access '${operand}': ${error instanceof FsError ? error.message : "error"}\n`);
        }
    }
    if (files.length > 0) ctx.io.out(render(sorted(files), false));
    // Several folders are listed in name order, whatever order they were typed in.
    if (!flags.has("U")) dirs.sort(compareNames);
    if (flags.has("r")) dirs.reverse();
    const header = operands.length > 1 || flags.has("R");
    dirs.forEach((dir, index) => listDir(ctx.shell.resolve(dir), dir, header, index === 0 && files.length === 0));
    return status;
};

// ── reading ─────────────────────────────────────────────────────────────────

const cat: NativeCommand = ctx => {
    const parsed = parseOpts("cat", ctx.args, { flags: "nbsEATve", long: { number: "n", "show-all": "A", "show-ends": "E", "show-tabs": "T" } });
    if (parsed.error) return optionError(ctx, parsed);
    let status = 0;
    let counter = 0;
    const number = parsed.flags.has("n") || parsed.flags.has("b");
    const ends = parsed.flags.has("E") || parsed.flags.has("A") || parsed.flags.has("e");
    const tabs = parsed.flags.has("T") || parsed.flags.has("A");
    const targets = parsed.operands.length > 0 ? parsed.operands : ["-"];
    for (const name of targets) {
        let text: string;
        if (name === "-") text = ctx.io.stdin;
        else {
            try {
                text = ctx.shell.vfs.readFile(ctx.shell.resolve(name));
            } catch (error) {
                status = 1;
                ctx.io.err(`cat: ${name}: ${error instanceof FsError ? error.message : "error"}\n`);
                continue;
            }
        }
        if (tabs) text = text.replace(/\t/g, "^I");
        if (!number && !ends) {
            ctx.io.out(text);
            continue;
        }
        const rows = text.split("\n");
        const ended = rows[rows.length - 1] === "";
        if (ended) rows.pop();
        const rendered = rows.map(row => {
            const skip = parsed.flags.has("b") && row === "";
            const prefix = number && !skip ? `${String(++counter).padStart(6)}\t` : "";
            return `${prefix}${row}`;
        });
        ctx.io.out(rendered.join(ends ? "$\n" : "\n") + (ended ? (ends ? "$\n" : "\n") : ""));
    }
    return status;
};

function headTail(which: "head" | "tail"): NativeCommand {
    return ctx => {
        const parsed = parseOpts(which, ctx.args, {
            flags: which === "tail" ? "qvfF" : "qv",
            values: "nc",
            numeric: "n",
            long: which === "tail" ? { lines: "n", bytes: "c", quiet: "q", follow: "f" } : { lines: "n", bytes: "c", quiet: "q" },
        });
        if (parsed.error) return optionError(ctx, parsed);
        const bytes = parsed.values.c;
        const countText = parsed.values.n ?? "10";
        const fromStart = which === "tail" && countText.startsWith("+");
        const count = Number(countText.replace(/^[+-]/, ""));
        if (Number.isNaN(count)) {
            ctx.io.err(`${which}: invalid number of lines: ‘${countText}’\n`);
            return 1;
        }
        const failedBefore = { any: false };
        const inputs = readInputs(ctx, parsed.operands, which, (name, message) => {
            failedBefore.any = true;
            return message === "Is a directory" ? `error reading '${name}': ${message}` : `cannot open '${name}' for reading: ${message}`;
        });
        if (!inputs) return 1;
        const showNames = (inputs.length > 1 || (failedBefore.any && parsed.operands.length > 1)) && !parsed.flags.has("q");
        inputs.forEach((input, index) => {
            if (showNames) ctx.io.out(`${index > 0 ? "\n" : ""}==> ${input.name === "-" ? "standard input" : input.name} <==\n`);
            if (bytes !== undefined) {
                ctx.io.out(which === "head" ? input.text.slice(0, Number(bytes)) : input.text.slice(-Number(bytes)));
                return;
            }
            const all = lines(input.text);
            const picked =
                which === "head"
                    ? countText.startsWith("-")
                        ? all.slice(0, Math.max(0, all.length - count))
                        : all.slice(0, count)
                    : fromStart
                      ? all.slice(Math.max(0, count - 1))
                      : count === 0
                        ? []
                        : all.slice(-count);
            // A last line without a newline stays that way.
            const keepsEnd = picked.length > 0 && picked[picked.length - 1] === all[all.length - 1] && !input.text.endsWith("\n") && (which === "tail" || picked.length === all.length);
            ctx.io.out(keepsEnd ? picked.join("\n") : joinLines(picked));
        });
        // `tail -f` would now wait for new lines until Ctrl+C. Nothing writes to a file while it waits here.
        if (parsed.flags.has("f") || parsed.flags.has("F")) {
            const note = L(
                "(practice shell) here -f stops at once: no program adds lines to the file. On a real system it keeps watching until you press Ctrl+C.",
                "(Übungs-Shell) hier endet -f sofort: Kein Programm hängt Zeilen an die Datei an. Auf einem echten System wartet es auf neue Zeilen, bis du Strg+C drückst.",
            );
            ctx.io.err(`tail: ${say(ctx.shell.world, note)}\n`);
        }
        return failedBefore.any ? 1 : 0;
    };
}

const tee: NativeCommand = ctx => {
    const parsed = parseOpts("tee", ctx.args, { flags: "ai", long: { append: "a" } });
    if (parsed.error) return optionError(ctx, parsed);
    ctx.io.out(ctx.io.stdin);
    let status = 0;
    for (const name of parsed.operands) {
        try {
            ctx.shell.vfs.writeFile(ctx.shell.resolve(name), ctx.io.stdin, parsed.flags.has("a"));
        } catch (error) {
            status = fsFail(ctx, error, name);
        }
    }
    return status;
};

// ── creating, copying, moving, removing ─────────────────────────────────────

const touch: NativeCommand = ctx => {
    const parsed = parseOpts("touch", ctx.args, { flags: "cam", values: "tdr" });
    if (parsed.error) return optionError(ctx, parsed);
    if (parsed.operands.length === 0) {
        ctx.io.err("touch: missing file operand\nTry 'touch --help' for more information.\n");
        return 1;
    }
    let status = 0;
    for (const name of parsed.operands) {
        const path = ctx.shell.resolve(name);
        try {
            if (parsed.flags.has("c") && !ctx.shell.vfs.exists(path)) continue;
            ctx.shell.vfs.touch(path);
        } catch (error) {
            status = 1;
            const message = error instanceof FsError ? error.message : "error";
            ctx.io.err(`touch: cannot touch '${name}': ${message}\n`);
        }
    }
    return status;
};

const mkdir: NativeCommand = ctx => {
    const parsed = parseOpts("mkdir", ctx.args, { flags: "pv", values: "m", long: { parents: "p", verbose: "v" } });
    if (parsed.error) return optionError(ctx, parsed);
    if (parsed.operands.length === 0) {
        ctx.io.err("mkdir: missing operand\nTry 'mkdir --help' for more information.\n");
        return 1;
    }
    let status = 0;
    for (const name of parsed.operands) {
        try {
            const path = ctx.shell.resolve(name);
            if (parsed.flags.has("p") && ctx.shell.vfs.isDir(path)) continue;
            ctx.shell.vfs.mkdir(path, parsed.flags.has("p"));
            const mode = parsed.values.m ? parseOctal(parsed.values.m) : null;
            if (mode !== null) ctx.shell.vfs.chmod(path, mode);
            if (parsed.flags.has("v")) ctx.io.out(`mkdir: created directory '${name}'\n`);
        } catch (error) {
            status = 1;
            ctx.io.err(`mkdir: cannot create directory ‘${name}’: ${error instanceof FsError ? error.message : "error"}\n`);
        }
    }
    return status;
};

const rmdir: NativeCommand = ctx => {
    const parsed = parseOpts("rmdir", ctx.args, { flags: "pv" });
    if (parsed.error) return optionError(ctx, parsed);
    let status = 0;
    for (const name of parsed.operands) {
        try {
            ctx.shell.vfs.removeEmptyDir(ctx.shell.resolve(name));
        } catch (error) {
            status = 1;
            ctx.io.err(`rmdir: failed to remove '${name}': ${error instanceof FsError ? error.message : "error"}\n`);
        }
    }
    if (parsed.operands.length === 0) {
        ctx.io.err("rmdir: missing operand\n");
        return 1;
    }
    return status;
};

const rm: NativeCommand = ctx => {
    const parsed = parseOpts("rm", ctx.args, { flags: "rRfvdi", long: { recursive: "r", force: "f", verbose: "v", dir: "d" } });
    if (parsed.error) return optionError(ctx, parsed);
    const recursive = parsed.flags.has("r") || parsed.flags.has("R");
    const force = parsed.flags.has("f");
    if (parsed.operands.length === 0) {
        if (force) return 0;
        ctx.io.err("rm: missing operand\nTry 'rm --help' for more information.\n");
        return 1;
    }
    let status = 0;
    for (const name of parsed.operands) {
        const path = ctx.shell.resolve(name);
        if (path === "/" && recursive) {
            ctx.io.err("rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe\n");
            status = 1;
            continue;
        }
        if (name === "." || name === ".." || name.endsWith("/.") || name.endsWith("/..")) {
            ctx.io.err(`rm: refusing to remove '.' or '..' directory: skipping '${name}'\n`);
            status = 1;
            continue;
        }
        try {
            const node = ctx.shell.vfs.lookup(path, false);
            if (!node) {
                if (!force) {
                    status = 1;
                    ctx.io.err(`rm: cannot remove '${name}': No such file or directory\n`);
                }
                continue;
            }
            // `rm -r link/` means the folder behind the link, which `rm` will not take away through it.
            if (node.type === "link" && name.endsWith("/")) {
                status = 1;
                ctx.io.err(`rm: cannot remove '${name}': Not a directory\n`);
                continue;
            }
            if (node.type === "dir" && !recursive) {
                if (parsed.flags.has("d") && Object.keys(node.children).length === 0) ctx.shell.vfs.removeEmptyDir(path);
                else {
                    status = 1;
                    ctx.io.err(`rm: cannot remove '${name}': Is a directory\n`);
                    continue;
                }
            } else ctx.shell.vfs.remove(path, recursive);
            if (parsed.flags.has("v")) ctx.io.out(`removed '${name}'\n`);
        } catch (error) {
            if (force && error instanceof FsError && error.kind === "ENOENT") continue;
            status = 1;
            ctx.io.err(`rm: cannot remove '${name}': ${error instanceof FsError ? error.message : "error"}\n`);
        }
    }
    return status;
};

/** The destination of a copy or move: `into` an existing directory, or the exact path. */
function target(ctx: Ctx, source: string, destination: string): { path: string; shown: string } {
    const dest = ctx.shell.resolve(destination);
    if (ctx.shell.vfs.isDir(dest)) {
        return { path: joinPath(dest, basename(ctx.shell.resolve(source))), shown: `${destination.replace(/\/$/, "")}/${basename(source)}` };
    }
    return { path: dest, shown: destination };
}

const cp: NativeCommand = ctx => {
    const parsed = parseOpts("cp", ctx.args, {
        flags: "rRaivnpfu",
        long: { recursive: "r", archive: "a", verbose: "v", force: "f", "no-clobber": "n" },
    });
    if (parsed.error) return optionError(ctx, parsed);
    const recursive = parsed.flags.has("r") || parsed.flags.has("R") || parsed.flags.has("a");
    const [destination, ...reversed] = [...parsed.operands].reverse();
    const sources = reversed.reverse();
    if (!destination || sources.length === 0) {
        ctx.io.err(
            parsed.operands.length === 0
                ? "cp: missing file operand\nTry 'cp --help' for more information.\n"
                : `cp: missing destination file operand after '${parsed.operands[0]}'\nTry 'cp --help' for more information.\n`,
        );
        return 1;
    }
    const vfs = ctx.shell.vfs;
    if (sources.length > 1 && !vfs.isDir(ctx.shell.resolve(destination))) {
        ctx.io.err(`cp: target '${destination}': ${vfs.exists(ctx.shell.resolve(destination)) ? "Not a directory" : "No such file or directory"}\n`);
        return 1;
    }
    let status = 0;
    for (const source of sources) {
        try {
            const from = ctx.shell.resolve(source);
            const node = vfs.need(from);
            const { path: to, shown } = target(ctx, source, destination);
            // `cp file nope/`: the slash says "a folder", and there is none.
            if (destination.endsWith("/") && !vfs.isDir(ctx.shell.resolve(destination)) && node.type !== "dir") {
                ctx.io.err(`cp: cannot create regular file '${destination}': Not a directory\n`);
                status = 1;
                continue;
            }
            if (node.type === "dir" && !recursive) {
                ctx.io.err(`cp: -r not specified; omitting directory '${source}'\n`);
                status = 1;
                continue;
            }
            if (to === from) {
                ctx.io.err(`cp: '${source}' and '${shown}' are the same file\n`);
                status = 1;
                continue;
            }
            if (node.type === "dir" && to.startsWith(`${from}/`)) {
                ctx.io.err(`cp: cannot copy a directory, '${source}', into itself, '${shown}'\n`);
                status = 1;
                continue;
            }
            if (vfs.exists(to)) {
                if (parsed.flags.has("n")) continue;
                const existing = vfs.need(to);
                if (existing.type === "dir") {
                    ctx.io.err(`cp: cannot overwrite directory '${shown}' with non-directory\n`);
                    status = 1;
                    continue;
                }
                vfs.remove(to);
            }
            vfs.copy(from, to);
            if (parsed.flags.has("v")) ctx.io.out(`'${source}' -> '${shown}'\n`);
        } catch (error) {
            status = 1;
            if (error instanceof FsError && error.kind === "ENOENT" && !vfs.exists(ctx.shell.resolve(source))) {
                ctx.io.err(`cp: cannot stat '${source}': No such file or directory\n`);
            } else if (error instanceof FsError && error.kind === "ENOENT") {
                ctx.io.err(`cp: cannot create regular file '${destination}': No such file or directory\n`);
            } else ctx.io.err(`cp: cannot create regular file '${destination}': ${error instanceof FsError ? error.message : "error"}\n`);
        }
    }
    return status;
};

const mv: NativeCommand = ctx => {
    const parsed = parseOpts("mv", ctx.args, { flags: "ivnf", long: { verbose: "v", force: "f", "no-clobber": "n" } });
    if (parsed.error) return optionError(ctx, parsed);
    const [destination, ...reversed] = [...parsed.operands].reverse();
    const sources = reversed.reverse();
    if (!destination || sources.length === 0) {
        ctx.io.err(
            parsed.operands.length === 0
                ? "mv: missing file operand\nTry 'mv --help' for more information.\n"
                : `mv: missing destination file operand after '${parsed.operands[0]}'\nTry 'mv --help' for more information.\n`,
        );
        return 1;
    }
    const vfs = ctx.shell.vfs;
    if (sources.length > 1 && !vfs.isDir(ctx.shell.resolve(destination))) {
        ctx.io.err(`mv: target '${destination}': ${vfs.exists(ctx.shell.resolve(destination)) ? "Not a directory" : "No such file or directory"}\n`);
        return 1;
    }
    let status = 0;
    for (const source of sources) {
        const from = ctx.shell.resolve(source);
        try {
            if (!vfs.exists(from)) {
                ctx.io.err(`mv: cannot stat '${source}': No such file or directory\n`);
                status = 1;
                continue;
            }
            const { path: to, shown } = target(ctx, source, destination);
            // `mv file nope/`: the slash says "a folder", and there is none.
            if (destination.endsWith("/") && !vfs.isDir(ctx.shell.resolve(destination)) && !vfs.isDir(from)) {
                ctx.io.err(`mv: cannot move '${source}' to '${destination}': Not a directory\n`);
                status = 1;
                continue;
            }
            if (to === from) {
                ctx.io.err(`mv: '${source}' and '${shown}' are the same file\n`);
                status = 1;
                continue;
            }
            if (to.startsWith(`${from}/`)) {
                ctx.io.err(`mv: cannot move '${source}' to a subdirectory of itself, '${shown}'\n`);
                status = 1;
                continue;
            }
            if (vfs.exists(to)) {
                if (parsed.flags.has("n")) continue;
                const existing = vfs.need(to);
                if (existing.type === "dir" && Object.keys(existing.children).length > 0) {
                    ctx.io.err(`mv: cannot overwrite '${shown}': Directory not empty\n`);
                    status = 1;
                    continue;
                }
                vfs.remove(to, true);
            }
            vfs.move(from, to);
            if (parsed.flags.has("v")) ctx.io.out(`renamed '${source}' -> '${shown}'\n`);
        } catch (error) {
            status = 1;
            const message = error instanceof FsError ? error.message : "error";
            ctx.io.err(`mv: cannot move '${source}' to '${destination}': ${message}\n`);
        }
    }
    return status;
};

const ln: NativeCommand = ctx => {
    const parsed = parseOpts("ln", ctx.args, { flags: "sfvn", long: { symbolic: "s", force: "f", verbose: "v", "no-dereference": "n" } });
    if (parsed.error) return optionError(ctx, parsed);
    const { flags, operands } = parsed;
    if (operands.length === 0) {
        ctx.io.err("ln: missing file operand\nTry 'ln --help' for more information.\n");
        return 1;
    }
    const vfs = ctx.shell.vfs;
    const symbolic = flags.has("s");
    const kind = symbolic ? "symbolic" : "hard";
    // `ln -s TARGET` makes the link here, under the target's name.
    const destination = operands.length === 1 ? "." : operands[operands.length - 1]!;
    const sources = operands.length === 1 ? operands : operands.slice(0, -1);
    const own = () => {
        try {
            return vfs.lookup(ctx.shell.resolve(destination), false);
        } catch {
            return null;
        }
    };
    // `-n`: a link to a folder is replaced like any file, not entered.
    const into = vfs.isDir(ctx.shell.resolve(destination)) && !(flags.has("n") && own()?.type === "link");
    if (sources.length > 1 && !into) {
        ctx.io.err(`ln: target '${destination}': Not a directory\n`);
        return 1;
    }
    let status = 0;
    for (const source of sources) {
        const name = !into ? destination : operands.length === 1 ? basename(source) : `${destination.replace(/\/$/, "")}/${basename(source)}`;
        const link = ctx.shell.resolve(name);
        try {
            const node = symbolic ? null : vfs.lookup(ctx.shell.resolve(source), false);
            if (!symbolic && !node) {
                ctx.io.err(`ln: failed to access '${source}': No such file or directory\n`);
                status = 1;
                continue;
            }
            if (node?.type === "dir") {
                ctx.io.err(`ln: ${source}: hard link not allowed for directory\n`);
                status = 1;
                continue;
            }
            const existing = vfs.lookup(link, false);
            if (existing && flags.has("f")) {
                if (existing.type === "dir") {
                    ctx.io.err(`ln: ${name}: cannot overwrite directory\n`);
                    status = 1;
                    continue;
                }
                vfs.remove(link);
            }
            if (node) vfs.link(node, link);
            else vfs.symlink(source, link);
            if (flags.has("v")) ctx.io.out(`'${name}' ${symbolic ? "->" : "=>"} '${source}'\n`);
        } catch (error) {
            status = 1;
            const message = error instanceof FsError ? error.message : "error";
            ctx.io.err(`ln: failed to create ${kind} link '${name}': ${message}\n`);
        }
    }
    return status;
};

// ── permissions ─────────────────────────────────────────────────────────────

/** Applies `u+x,go-w`-style changes to a mode; null when the text is not a mode. */
export function applySymbolic(spec: string, current: number, isDir: boolean): number | null {
    let mode = current;
    for (const clause of spec.split(",")) {
        const match = /^([ugoa]*)((?:[-+=][rwxXst]*)+)$/.exec(clause);
        if (!match) return null;
        const who = match[1] === "" ? "a" : match[1]!;
        const targets = who.includes("a") ? ["u", "g", "o"] : [...who];
        for (const operation of match[2]!.matchAll(/([-+=])([rwxXst]*)/g)) {
            const op = operation[1]!;
            const perms = operation[2]!;
            let bits = 0;
            if (perms.includes("r")) bits |= 4;
            if (perms.includes("w")) bits |= 2;
            if (perms.includes("x") || (perms.includes("X") && (isDir || (current & 0o111) !== 0))) bits |= 1;
            for (const target of targets) {
                const shift = target === "u" ? 6 : target === "g" ? 3 : 0;
                const mask = 7 << shift;
                if (op === "+") mode |= bits << shift;
                else if (op === "-") mode &= ~(bits << shift);
                else mode = (mode & ~mask) | (bits << shift);
            }
            if (perms.includes("s")) {
                if (targets.includes("u")) mode = op === "-" ? mode & ~0o4000 : mode | 0o4000;
                if (targets.includes("g")) mode = op === "-" ? mode & ~0o2000 : mode | 0o2000;
            }
            if (perms.includes("t")) mode = op === "-" ? mode & ~0o1000 : mode | 0o1000;
        }
    }
    return mode;
}

const chmod: NativeCommand = ctx => {
    const parsed = parseOpts("chmod", ctx.args, { flags: "Rvc", long: { recursive: "R" } });
    // `chmod -x file` looks like an option: take the mode before the options do.
    const args = [...ctx.args];
    let spec: string | undefined;
    const operands: string[] = [];
    let recursive = false;
    for (const arg of args) {
        if (arg === "-R" || arg === "--recursive") recursive = true;
        else if (arg === "-v" || arg === "-c") continue;
        else if (spec === undefined && /^([ugoa]*[-+=][rwxXst]*(,|$))+/.test(arg.replace(/^-(?=[rwxXst])/, "-"))) spec = arg;
        else if (spec === undefined && /^[0-7]{1,4}$/.test(arg)) spec = arg;
        else operands.push(arg);
    }
    void parsed;
    if (spec === undefined) {
        ctx.io.err(
            operands.length === 0
                ? "chmod: missing operand\nTry 'chmod --help' for more information.\n"
                : `chmod: invalid mode: ‘${operands[0]}’\nTry 'chmod --help' for more information.\n`,
        );
        return 1;
    }
    if (operands.length === 0) {
        ctx.io.err(`chmod: missing operand after ‘${spec}’\nTry 'chmod --help' for more information.\n`);
        return 1;
    }
    const vfs = ctx.shell.vfs;
    let status = 0;
    const apply = (path: string, shown: string) => {
        const node = vfs.need(path);
        const octal = parseOctal(spec!);
        const mode = octal !== null ? octal : applySymbolic(spec!, node.mode, node.type === "dir");
        if (mode === null) throw new FsError("EINVAL", path);
        vfs.chmod(path, mode);
        void shown;
    };
    for (const name of operands) {
        const path = ctx.shell.resolve(name);
        try {
            if (!vfs.exists(path)) {
                ctx.io.err(`chmod: cannot access '${name}': No such file or directory\n`);
                status = 1;
                continue;
            }
            if (recursive) {
                const paths: string[] = [];
                vfs.walk(path, p => paths.push(p));
                for (const p of paths) apply(p, name);
            } else apply(path, name);
        } catch (error) {
            status = 1;
            if (error instanceof FsError && error.kind === "EINVAL") ctx.io.err(`chmod: invalid mode: ‘${spec}’\nTry 'chmod --help' for more information.\n`);
            else ctx.io.err(`chmod: changing permissions of '${name}': ${error instanceof FsError ? error.message : "error"}\n`);
        }
    }
    return status;
};

/**
 * `chown` and `chgrp`. Only root gives a file to another user; an owner may hand it to a group they are
 * in themselves.
 */
const chown: NativeCommand = ctx => {
    const byGroup = ctx.name === "chgrp";
    const parsed = parseOpts(ctx.name, ctx.args, { flags: "Rvcfh", long: { recursive: "R", verbose: "v", changes: "c", silent: "f", quiet: "f" } });
    if (parsed.error) return optionError(ctx, parsed);
    const { flags } = parsed;
    const [spec, ...files] = parsed.operands;
    if (spec === undefined || files.length === 0) {
        ctx.io.err(`${ctx.name}: missing operand${spec === undefined ? "" : ` after ‘${spec}’`}\nTry '${ctx.name} --help' for more information.\n`);
        return 1;
    }
    const vfs = ctx.shell.vfs;
    const who = vfs.identity;
    const [ownerSpec, groupSpec] = byGroup ? ["", spec] : (spec.split(/[:.](.*)/s) as [string, string | undefined]);
    const userName = (text: string) => Object.entries(USERS).find(([name, id]) => text === name || text === String(id))?.[0];
    const known = [...new Set([...Object.keys(GROUPS), ...who.groups])];
    const groupName = (text: string) => known.find(name => text === name || text === String(groupId(name, who)));
    const owner = ownerSpec === "" ? undefined : userName(ownerSpec);
    if (ownerSpec !== "" && owner === undefined) {
        ctx.io.err(`${ctx.name}: invalid user: ‘${spec}’\n`);
        return 1;
    }
    // `chown name: file` also takes that account's own group.
    let group = groupSpec === undefined ? undefined : groupSpec === "" ? owner : groupName(groupSpec);
    if (groupSpec !== undefined && groupSpec !== "" && group === undefined) {
        ctx.io.err(`${ctx.name}: invalid group: ‘${spec}’\n`);
        return 1;
    }
    let status = 0;
    const change = (path: string, shown: string, follow: boolean) => {
        const node = vfs.need(path, follow);
        const newOwner = owner ?? node.owner;
        const newGroup = group ?? node.group;
        const allowed =
            who.name === "root" || (node.owner === who.name && newOwner === node.owner && (newGroup === node.group || who.groups.includes(newGroup)));
        const before = byGroup ? node.group : owner !== undefined && group === undefined ? node.owner : `${node.owner}:${node.group}`;
        const after = byGroup ? newGroup : owner !== undefined && group === undefined ? newOwner : `${newOwner}:${newGroup}`;
        const what = owner === undefined ? "group" : "ownership";
        if (!allowed) {
            status = 1;
            if (!flags.has("f")) ctx.io.err(`${ctx.name}: changing ${what} of '${shown}': Operation not permitted\n`);
            return;
        }
        const changed = newOwner !== node.owner || newGroup !== node.group;
        node.owner = newOwner;
        node.group = newGroup;
        if (flags.has("v") || (flags.has("c") && changed)) {
            ctx.io.out(changed ? `changed ${what} of '${shown}' from ${before} to ${after}\n` : `${what} of '${shown}' retained as ${after}\n`);
        }
    };
    for (const file of files) {
        const path = ctx.shell.resolve(file);
        try {
            if (!vfs.lookup(path)) throw new FsError("ENOENT", path);
            if (flags.has("R") && vfs.lookup(path, false)?.type === "dir") {
                const found: string[] = [];
                vfs.walk(path, entry => found.push(entry));
                // Deepest first, so a folder stays open until its content is done.
                for (const entry of found.reverse()) change(entry, `${file.replace(/\/$/, "")}${entry.slice(path.length)}`, false);
            } else change(path, file, true);
        } catch (error) {
            status = 1;
            const message = error instanceof FsError ? error.message : "error";
            ctx.io.err(`${ctx.name}: cannot access '${file}': ${message}\n`);
        }
    }
    return status;
};

// ── looking at things ───────────────────────────────────────────────────────

const stat: NativeCommand = ctx => {
    const parsed = parseOpts("stat", ctx.args, { flags: "L", values: "c", long: { format: "c" } });
    if (parsed.error) return optionError(ctx, parsed);
    let status = 0;
    for (const name of parsed.operands) {
        try {
            const node = ctx.shell.vfs.need(ctx.shell.resolve(name), false);
            const kind = node.type === "dir" ? "directory" : node.type === "link" ? "symbolic link" : node.type === "file" && node.content === "" ? "regular empty file" : "regular file";
            const octal = (node.mode & 0o7777).toString(8).padStart(4, "0");
            const modified = new Date(node.mtime).toISOString().replace("T", " ").replace("Z", "").replace(/\.\d+$/, ".000000000 +0000");
            if (parsed.values.c) {
                ctx.io.out(
                    `${parsed.values.c
                        .replace(/%n/g, name)
                        .replace(/%s/g, String(ctx.shell.vfs.size(node)))
                        .replace(/%a/g, octal.replace(/^0/, ""))
                        .replace(/%A/g, `${typeChar(node)}${modeString(node.mode)}`)
                        .replace(/%U/g, node.owner)
                        .replace(/%G/g, node.group)
                        .replace(/%F/g, kind)}\n`,
                );
                continue;
            }
            ctx.io.out(
                `  File: ${name}${node.type === "link" ? ` -> ${node.target}` : ""}\n  Size: ${ctx.shell.vfs.size(node)}\t\tBlocks: 8          IO Block: 4096   ${kind}\n` +
                    `Access: (${octal}/${typeChar(node)}${modeString(node.mode)})  Uid: (${String(USERS[node.owner] ?? 1001).padStart(5)}/ ${node.owner})   Gid: (${String(groupId(node.group, ctx.shell.vfs.identity)).padStart(5)}/ ${node.group})\n` +
                    `Modify: ${modified}\n`,
            );
        } catch (error) {
            status = 1;
            ctx.io.err(`stat: cannot statx '${name}': ${error instanceof FsError ? error.message : "error"}\n`);
        }
    }
    return status;
};

const file: NativeCommand = ctx => {
    let status = 0;
    for (const name of ctx.args.filter(arg => !arg.startsWith("-"))) {
        try {
            const node = ctx.shell.vfs.need(ctx.shell.resolve(name), false);
            let kind: string;
            if (node.type === "dir") kind = "directory";
            else if (node.type === "link") {
                let broken = false;
                try {
                    broken = !ctx.shell.vfs.lookup(ctx.shell.resolve(name));
                } catch {
                    broken = true;
                }
                kind = `${broken ? "broken " : ""}symbolic link to ${node.target}`;
            } else if (node.content === "") kind = "empty";
            else if (gunzipData(node.content)) {
                const packed = gunzipData(node.content)!;
                const from = packed.name === "" ? "" : ` was "${packed.name}",`;
                kind = `gzip compressed data,${from} from Unix, original size modulo 2^32 ${rawSize(packed.data)}`;
            } else if (unpackTar(node.content)) kind = "POSIX tar archive (GNU)";
            else if (node.content.startsWith("\u007fELF")) kind = "ELF 64-bit LSB executable, x86-64";
            else if (node.content.startsWith("#!")) kind = `${node.content.split("\n")[0]!.includes("bash") ? "Bourne-Again shell" : "POSIX shell"} script, ASCII text executable`;
            else kind = "ASCII text";
            ctx.io.out(`${name}: ${kind}\n`);
        } catch (error) {
            status = 1;
            ctx.io.out(`${name}: cannot open \`${name}' (${error instanceof FsError ? error.message : "error"})\n`);
        }
    }
    return status;
};

const du: NativeCommand = ctx => {
    const parsed = parseOpts("du", ctx.args, { flags: "shacxk", values: "d", long: { summarize: "s", "human-readable": "h" } });
    if (parsed.error) return optionError(ctx, parsed);
    const vfs = ctx.shell.vfs;
    const usage = (node: Node): number => {
        const own = Math.max(4096, Math.ceil(vfs.size(node) / 4096) * 4096);
        if (node.type !== "dir") return node.type === "file" && node.content === "" ? 0 : own;
        return 4096 + Object.values(node.children).reduce((sum, child) => sum + usage(child), 0);
    };
    const show = (bytes: number) => (parsed.flags.has("h") ? humanSize(bytes) : String(Math.ceil(bytes / 1024)));
    let status = 0;
    for (const name of parsed.operands.length > 0 ? parsed.operands : ["."]) {
        try {
            const path = ctx.shell.resolve(name);
            const root = vfs.need(path);
            if (parsed.flags.has("s") || root.type !== "dir") {
                ctx.io.out(`${show(usage(root))}\t${name}\n`);
                continue;
            }
            const rows: [string, number][] = [];
            const walk = (node: Node, shown: string): number => {
                let total = node.type === "dir" ? 4096 : usage(node);
                if (node.type === "dir") {
                    for (const child of Object.keys(node.children).sort(compareNames)) {
                        const childNode = node.children[child]!;
                        const childShown = `${shown}/${child}`;
                        const size = walk(childNode, childShown);
                        total += size;
                        if (childNode.type !== "dir" && parsed.flags.has("a")) rows.push([childShown, size]);
                    }
                    rows.push([shown, total]);
                }
                return node.type === "dir" ? total : usage(node);
            };
            walk(root, name.replace(/\/$/, ""));
            for (const [shown, size] of rows) ctx.io.out(`${show(size)}\t${shown}\n`);
        } catch (error) {
            status = 1;
            ctx.io.err(`du: cannot access '${name}': ${error instanceof FsError ? error.message : "error"}\n`);
        }
    }
    return status;
};

const tree: NativeCommand = ctx => {
    const parsed = parseOpts("tree", ctx.args, { flags: "adCF", values: "L" });
    if (parsed.error) return optionError(ctx, parsed);
    const vfs = ctx.shell.vfs;
    const depth = parsed.values.L ? Number(parsed.values.L) : Infinity;
    let dirs = 0;
    let files = 0;
    const roots = parsed.operands.length > 0 ? parsed.operands : ["."];
    for (const root of roots) {
        const path = ctx.shell.resolve(root);
        if (!vfs.exists(path)) {
            ctx.io.out(`${root} [error opening dir]\n`);
            continue;
        }
        ctx.io.out(`${root}\n`);
        const walk = (dir: string, prefix: string, level: number) => {
            if (level > depth) return;
            let names: string[];
            try {
                names = vfs.readDir(dir).filter(name => parsed.flags.has("a") || !name.startsWith("."));
            } catch {
                return;
            }
            names.forEach((name, index) => {
                const last = index === names.length - 1;
                const full = joinPath(dir, name);
                const node = vfs.need(full, false);
                const isDir = node.type === "dir";
                if (parsed.flags.has("d") && !isDir) return;
                ctx.io.out(`${prefix}${last ? "└── " : "├── "}${name}${node.type === "link" ? ` -> ${node.target}` : ""}\n`);
                if (isDir) {
                    dirs += 1;
                    walk(full, `${prefix}${last ? "    " : "│   "}`, level + 1);
                } else files += 1;
            });
        };
        walk(path, "", 1);
    }
    ctx.io.out(`\n${dirs} director${dirs === 1 ? "y" : "ies"}${parsed.flags.has("d") ? "" : `, ${files} file${files === 1 ? "" : "s"}`}\n`);
    return 0;
};

const basenameCmd: NativeCommand = ctx => {
    const [path, suffix] = ctx.args.filter(arg => !arg.startsWith("-") || arg === "-");
    if (path === undefined) {
        ctx.io.err("basename: missing operand\nTry 'basename --help' for more information.\n");
        return 1;
    }
    let name = basename(normalizePath(path)) === "/" && path !== "/" ? path : basename(path.replace(/\/+$/, "") || "/");
    if (suffix && name.endsWith(suffix) && name !== suffix) name = name.slice(0, -suffix.length);
    ctx.io.out(`${name}\n`);
    return 0;
};

const dirnameCmd: NativeCommand = ctx => {
    if (ctx.args.length === 0) {
        ctx.io.err("dirname: missing operand\nTry 'dirname --help' for more information.\n");
        return 1;
    }
    for (const path of ctx.args) {
        const trimmed = path.replace(/\/+$/, "");
        const index = trimmed.lastIndexOf("/");
        ctx.io.out(`${index < 0 ? "." : index === 0 ? "/" : trimmed.slice(0, index)}\n`);
    }
    return 0;
};

const realpath: NativeCommand = ctx => {
    let status = 0;
    for (const name of ctx.args.filter(arg => !arg.startsWith("-"))) {
        try {
            const path = ctx.shell.resolve(name);
            const node = ctx.shell.vfs.lookup(path, false);
            if (!node && !ctx.args.includes("-m")) throw new FsError("ENOENT", name);
            // Follow links on the way: resolve the final target.
            let resolved = path;
            const seen = new Set<string>();
            for (let node2 = ctx.shell.vfs.lookup(resolved, false); node2?.type === "link" && !seen.has(resolved); node2 = ctx.shell.vfs.lookup(resolved, false)) {
                seen.add(resolved);
                resolved = normalizePath(node2.target, dirname(resolved));
            }
            ctx.io.out(`${resolved}\n`);
        } catch (error) {
            status = 1;
            ctx.io.err(`realpath: ${name}: ${error instanceof FsError ? error.message : "error"}\n`);
        }
    }
    return status;
};

const nano: NativeCommand = ctx => {
    const name = ctx.args.find(arg => !arg.startsWith("-"));
    if (!name) {
        const note = L(
            m`give the file to edit, for example: ${`${ctx.name} notes.txt`}`,
            m`nenne die Datei, die du bearbeiten willst, zum Beispiel: ${`${ctx.name} notes.txt`}`,
        );
        ctx.io.err(`${ctx.name}: ${say(ctx.shell.world, note)}\n`);
        return 1;
    }
    const path = ctx.shell.resolve(name);
    if (ctx.shell.vfs.isDir(path)) {
        ctx.io.err(`nano: ${name} is a directory\n`);
        return 1;
    }
    ctx.shell.world.editorRequest = path;
    return 0;
};

// ── find ────────────────────────────────────────────────────────────────────

type Test = (path: string, node: Node, depth: number, real: string) => boolean;

const find: NativeCommand = ctx => {
    const vfs = ctx.shell.vfs;
    const args = ctx.args;
    const starts: string[] = [];
    let i = 0;
    while (i < args.length && !args[i]!.startsWith("-") && args[i] !== "(" && args[i] !== "!") starts.push(args[i++]!);
    if (starts.length === 0) starts.push(".");
    let maxDepth = Infinity;
    let minDepth = 0;
    /**
     * Actions sit in the expression like any test and see a file only when everything to their left
     * matched: `-name '*.tmp' -delete` deletes the temp files, `-delete -name '*.tmp'` deletes it all.
     */
    type Action = { kind: "print" | "delete" | "exec" | "print0"; command?: string[]; plus?: boolean; hits: { shown: string; path: string }[] };
    const actions: Action[] = [];
    const act = (action: Omit<Action, "hits">): Test => {
        const entry: Action = { ...action, hits: [] };
        actions.push(entry);
        return (shown, _node, _depth, path) => {
            entry.hits.push({ shown, path });
            return true;
        };
    };
    let status = 0;

    const fail = (message: string): never => {
        ctx.io.err(`find: ${message}\n`);
        throw new FindError();
    };

    // Expression: or > and > not > primary.
    const parseOr = (): Test => {
        let left = parseAnd();
        while (args[i] === "-o" || args[i] === "-or") {
            i += 1;
            const right = parseAnd();
            const l = left;
            left = (p, n, d, r) => l(p, n, d, r) || right(p, n, d, r);
        }
        return left;
    };
    function parseAnd(): Test {
        let left = parseNot();
        while (i < args.length && args[i] !== "-o" && args[i] !== "-or" && args[i] !== ")") {
            if (args[i] === "-a" || args[i] === "-and") i += 1;
            const right = parseNot();
            const l = left;
            left = (p, n, d, r) => l(p, n, d, r) && right(p, n, d, r);
        }
        return left;
    }
    function parseNot(): Test {
        if (args[i] === "!" || args[i] === "-not") {
            i += 1;
            const inner = parseNot();
            return (p, n, d, r) => !inner(p, n, d, r);
        }
        return parsePrimary();
    }
    function parsePrimary(): Test {
        const word = args[i++];
        if (word === undefined) return fail("expected an expression");
        const value = () => {
            const next = args[i++];
            if (next === undefined) return fail(`missing argument to \`${word}'`);
            return next;
        };
        switch (word) {
            case "(": {
                const inner = parseOr();
                if (args[i++] !== ")") fail("unmatched `('");
                return inner;
            }
            case "-name":
            case "-iname": {
                const pattern = globToRegExp(value());
                const regex = word === "-iname" ? new RegExp(pattern.source, "is") : pattern;
                return path => regex.test(basename(path) === "/" ? "/" : basename(path));
            }
            case "-path":
            case "-wholename": {
                const regex = globToRegExp(value());
                return path => regex.test(path);
            }
            case "-regex": {
                const regex = new RegExp(`^${value()}$`);
                return path => regex.test(path);
            }
            case "-type": {
                const kind = value();
                if (!["f", "d", "l"].includes(kind)) return fail(`Unknown argument to -type: ${kind}`);
                return (_p, node) => (kind === "f" ? node.type === "file" : kind === "d" ? node.type === "dir" : node.type === "link");
            }
            case "-newer": {
                const reference = value();
                const other = vfs.lookup(ctx.shell.resolve(reference));
                if (!other) return fail(`‘${reference}’: No such file or directory`);
                return (_p, node) => node.mtime > other.mtime;
            }
            case "-depth":
                return () => true;
            case "-empty":
                return (_p, node) => (node.type === "dir" ? Object.keys(node.children).length === 0 : node.type === "file" && node.content === "");
            case "-size": {
                const spec = value();
                const match = /^([+-]?)(\d+)([ckMGb]?)$/.exec(spec);
                if (!match) return fail(`invalid argument \`${spec}' to \`-size'`);
                const unit = { "": 512, b: 512, c: 1, k: 1024, M: 1048576, G: 1073741824 }[match[3] as "" | "b" | "c" | "k" | "M" | "G"];
                const limit = Number(match[2]);
                return (_p, node) => {
                    const units = Math.ceil(vfs.size(node) / unit);
                    return match[1] === "+" ? units > limit : match[1] === "-" ? units < limit : units === limit;
                };
            }
            case "-mtime":
            case "-mmin":
            case "-atime": {
                const spec = value();
                const match = /^([+-]?)(\d+)$/.exec(spec);
                if (!match) return fail(`invalid argument \`${spec}' to \`${word}'`);
                const unit = word === "-mmin" ? 60_000 : 86_400_000;
                const limit = Number(match[2]);
                return (_p, node) => {
                    const age = Math.floor((vfs.now - node.mtime) / unit);
                    return match[1] === "+" ? age > limit : match[1] === "-" ? age < limit : age === limit;
                };
            }
            case "-perm": {
                const spec = value();
                const atLeast = spec.startsWith("-");
                const bits = parseOctal(spec.replace(/^[-/]/, ""));
                if (bits === null) return fail(`invalid mode \`${spec}'`);
                return (_p, node) => (atLeast ? (node.mode & bits) === bits : spec.startsWith("/") ? (node.mode & bits) !== 0 : (node.mode & 0o7777) === bits);
            }
            case "-user": {
                const user = value();
                return (_p, node) => node.owner === user;
            }
            case "-maxdepth":
                maxDepth = Number(value());
                return () => true;
            case "-mindepth":
                minDepth = Number(value());
                return () => true;
            case "-print":
                return act({ kind: "print" });
            case "-print0":
                return act({ kind: "print0" });
            case "-delete":
                return act({ kind: "delete" });
            case "-exec":
            case "-ok": {
                const command: string[] = [];
                let plus = false;
                for (;;) {
                    const part = args[i++];
                    if (part === undefined) return fail("missing argument to `-exec'");
                    if (part === ";") break;
                    if (part === "+") {
                        plus = true;
                        break;
                    }
                    command.push(part);
                }
                return act({ kind: "exec", command, plus });
            }
            default:
                return fail(`unknown predicate \`${word}'`);
        }
    }

    let test: Test;
    try {
        test = i < args.length ? parseOr() : () => true;
        if (i < args.length) fail(`paths must precede expression: \`${args[i]}'`);
    } catch (error) {
        if (error instanceof FindError) return 1;
        throw error;
    }

    const matches: { shown: string; path: string }[] = [];
    for (const start of starts) {
        const path = ctx.shell.resolve(start);
        if (!vfs.exists(path)) {
            ctx.io.err(`find: ‘${start}’: No such file or directory\n`);
            status = 1;
            continue;
        }
        const walkShown = (current: string, shown: string, depth: number) => {
            const node = vfs.lookup(current, false);
            if (!node || depth > maxDepth) return;
            if (depth >= minDepth && test(shown, node, depth, current)) matches.push({ shown, path: current });
            if (node.type !== "dir" || depth >= maxDepth) return;
            let names: string[];
            try {
                names = vfs.readDir(current);
            } catch {
                ctx.io.err(`find: ‘${shown}’: Permission denied\n`);
                status = 1;
                return;
            }
            for (const name of names) walkShown(joinPath(current, name), `${shown.endsWith("/") ? shown : `${shown}/`}${name}`, depth + 1);
        };
        walkShown(path, start, 0);
    }

    const todo: Action[] = actions.length === 0 ? [{ kind: "print", hits: matches }] : actions;
    for (const action of todo) {
        const matches = action.hits;
        if (action.kind === "print") for (const match of matches) ctx.io.out(`${match.shown}\n`);
        else if (action.kind === "print0") for (const match of matches) ctx.io.out(`${match.shown}\0`);
        else if (action.kind === "delete") {
            for (const match of [...matches].reverse()) {
                try {
                    ctx.shell.vfs.remove(match.path, false);
                } catch (error) {
                    if (error instanceof FsError && error.kind === "EISDIR") {
                        try {
                            ctx.shell.vfs.removeEmptyDir(match.path);
                        } catch {
                            ctx.io.err(`find: cannot delete '${match.shown}': Directory not empty\n`);
                            status = 1;
                        }
                    } else {
                        ctx.io.err(`find: cannot delete '${match.shown}': ${error instanceof FsError ? error.message : "error"}\n`);
                        status = 1;
                    }
                }
            }
        } else if (action.kind === "exec" && action.command) {
            if (action.plus) {
                const argv = action.command.flatMap(part => (part === "{}" ? matches.map(match => match.shown) : [part]));
                if (matches.length > 0 && ctx.shell.runArgv(argv, ctx.io) !== 0) status = 1;
            } else {
                for (const match of matches) {
                    const argv = action.command.map(part => part.replace(/\{\}/g, match.shown));
                    if (ctx.shell.runArgv(argv, ctx.io) !== 0) status = 1;
                }
            }
        }
    }
    return status;
};

class FindError extends Error {}

// ── diff ────────────────────────────────────────────────────────────────────

const diff: NativeCommand = ctx => {
    const parsed = parseOpts("diff", ctx.args, { flags: "uqribswBN", long: { unified: "u", brief: "q", "report-identical-files": "s", "ignore-case": "i" } });
    if (parsed.error) return optionError(ctx, parsed);
    if (parsed.operands.length !== 2) {
        const [first, , third] = parsed.operands;
        ctx.io.err(
            `diff: ${first === undefined ? "missing operand after 'diff'" : third === undefined ? `missing operand after '${first}'` : `extra operand '${third}'`}\ndiff: Try 'diff --help' for more information.\n`,
        );
        return 2;
    }
    const [aName, bName] = parsed.operands as [string, string];
    const a = readInputs(ctx, [aName]);
    const b = readInputs(ctx, [bName]);
    if (!a || !b) return 2;
    const left = lines(a[0]!.text);
    const right = lines(b[0]!.text);
    const fold = parsed.flags.has("i") ? (text: string) => text.toLowerCase() : (text: string) => text;
    const same = (x: number, y: number) => fold(left[x]!) === fold(right[y]!);
    // Longest common subsequence.
    const table = Array.from({ length: left.length + 1 }, () => new Array<number>(right.length + 1).fill(0));
    for (let x = left.length - 1; x >= 0; x -= 1) {
        for (let y = right.length - 1; y >= 0; y -= 1) {
            table[x]![y] = same(x, y) ? table[x + 1]![y + 1]! + 1 : Math.max(table[x + 1]![y]!, table[x]![y + 1]!);
        }
    }
    // Removed lines come before the added ones of the same change, as in the real output.
    const ops: { op: " " | "-" | "+"; text: string; last: boolean }[] = [];
    let x = 0;
    let y = 0;
    while (x < left.length || y < right.length) {
        if (x < left.length && y < right.length && same(x, y)) {
            ops.push({ op: " ", text: left[x]!, last: x === left.length - 1 });
            x += 1;
            y += 1;
        } else if (x < left.length && (y === right.length || table[x + 1]![y]! >= table[x]![y + 1]!)) {
            ops.push({ op: "-", text: left[x]!, last: x === left.length - 1 });
            x += 1;
        } else {
            ops.push({ op: "+", text: right[y]!, last: y === right.length - 1 });
            y += 1;
        }
    }
    // A file whose last line has no newline differs from one that has it.
    const openEndA = a[0]!.text !== "" && !a[0]!.text.endsWith("\n");
    const openEndB = b[0]!.text !== "" && !b[0]!.text.endsWith("\n");
    if (openEndA !== openEndB && ops.length > 0 && ops[ops.length - 1]!.op === " ") {
        const tail = ops.pop()!;
        ops.push({ op: "-", text: tail.text, last: true }, { op: "+", text: right[right.length - 1]!, last: true });
    }
    const NO_NEWLINE = "\\ No newline at end of file\n";
    if (!ops.some(op => op.op !== " ")) {
        if (parsed.flags.has("s")) ctx.io.out(`Files ${aName} and ${bName} are identical\n`);
        return 0;
    }
    if (parsed.flags.has("q")) {
        ctx.io.out(`Files ${aName} and ${bName} differ\n`);
        return 1;
    }
    if (parsed.flags.has("u")) {
        const span = (count: number) => (count === 0 ? "0,0" : count === 1 ? "1" : `1,${count}`);
        ctx.io.out(`--- ${aName}\n+++ ${bName}\n@@ -${span(left.length)} +${span(right.length)} @@\n`);
        for (const op of ops) {
            ctx.io.out(`${op.op}${op.text}\n`);
            if (op.last && ((op.op !== "+" && openEndA) || (op.op === "+" && openEndB))) ctx.io.out(NO_NEWLINE);
        }
        return 1;
    }
    // Normal format: group consecutive changes.
    let lineLeft = 1;
    let lineRight = 1;
    let index = 0;
    while (index < ops.length) {
        if (ops[index]!.op === " ") {
            lineLeft += 1;
            lineRight += 1;
            index += 1;
            continue;
        }
        const removed: string[] = [];
        const added: string[] = [];
        while (index < ops.length && ops[index]!.op !== " ") {
            (ops[index]!.op === "-" ? removed : added).push(ops[index]!.text);
            index += 1;
        }
        const range = (start: number, count: number) => (count <= 1 ? String(start) : `${start},${start + count - 1}`);
        const kind = removed.length === 0 ? "a" : added.length === 0 ? "d" : "c";
        const leftRange = kind === "a" ? String(lineLeft - 1) : range(lineLeft, removed.length);
        const rightRange = kind === "d" ? String(lineRight - 1) : range(lineRight, added.length);
        ctx.io.out(`${leftRange}${kind}${rightRange}\n`);
        for (const text of removed) ctx.io.out(`< ${text}\n`);
        if (openEndA && removed.length > 0 && lineLeft + removed.length - 1 === left.length) ctx.io.out(NO_NEWLINE);
        if (kind === "c") ctx.io.out("---\n");
        for (const text of added) ctx.io.out(`> ${text}\n`);
        if (openEndB && added.length > 0 && lineRight + added.length - 1 === right.length) ctx.io.out(NO_NEWLINE);
        lineLeft += removed.length;
        lineRight += added.length;
    }
    return 1;
};

export const FILE_COMMANDS: Record<string, NativeCommand> = {
    ls,
    cat,
    head: headTail("head"),
    tail: headTail("tail"),
    tee,
    touch,
    mkdir,
    rmdir,
    rm,
    cp,
    mv,
    ln,
    chmod,
    chown,
    chgrp: chown,
    stat,
    file,
    du,
    tree,
    basename: basenameCmd,
    dirname: dirnameCmd,
    realpath,
    readlink: ctx => {
        const name = ctx.args.find(arg => !arg.startsWith("-"));
        if (!name) return 1;
        try {
            ctx.io.out(`${ctx.shell.vfs.readLink(ctx.shell.resolve(name))}\n`);
            return 0;
        } catch {
            return 1;
        }
    },
    nano,
    vi: nano,
    vim: nano,
    find,
    diff,
};
