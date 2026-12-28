/** `tar`, `gzip`, `gunzip` and `zcat`. */

import {
    byteSize,
    gunzipData,
    gzipData,
    gzipOverhead,
    packTar,
    rawSize,
    unpackTar,
    type ArchiveEntry,
} from "../archive";
import { globToRegExp } from "../glob";
import { modeString } from "../format";
import type { Ctx, NativeCommand } from "../types";
import { FsError, compareNames, dirname, joinPath, normalizePath } from "../vfs";
import { notSimulated, optionError, parseOpts } from "./util";

const reason = (error: unknown) => {
    if (error instanceof FsError) return error.message;
    throw error;
};

// ── tar ─────────────────────────────────────────────────────────────────────

type TarMode = "c" | "x" | "t";

interface TarCall {
    modes: Set<TarMode>;
    gzip: boolean;
    auto: boolean;
    verbose: number;
    toStdout: boolean;
    file?: string;
    exclude: string[];
    /** Names in the order given, each with the folder the `-C` before it chose. */
    members: { name: string; dir: string }[];
    /** The folder of the last `-C`, as typed. */
    dir: string;
}

const LONG: Record<string, string> = {
    create: "c",
    extract: "x",
    get: "x",
    list: "t",
    gzip: "z",
    gunzip: "z",
    ungzip: "z",
    file: "f",
    verbose: "v",
    directory: "C",
    "auto-compress": "a",
    "to-stdout": "O",
    exclude: "exclude",
    "preserve-permissions": "p",
};
const TAR_REAL_SHORT = "AdrujJZkmWMPShopsgGHKLNTXVbBFiw";

/** Reads `-czf a.tar.gz dir`, the old style `czf a.tar.gz dir` and the long options. */
function readTar(ctx: Ctx): TarCall | number {
    const call: TarCall = {
        modes: new Set(),
        gzip: false,
        auto: false,
        verbose: 0,
        toStdout: false,
        exclude: [],
        members: [],
        dir: ".",
    };
    const bad = (message: string) => {
        ctx.io.err(`tar: ${message}\nTry 'tar --help' or 'tar --usage' for more information.\n`);
        return 64;
    };
    const args = [...ctx.args];
    const set = (letter: string, value: string): number | null => {
        if (letter === "c" || letter === "x" || letter === "t") call.modes.add(letter);
        else if (letter === "z") call.gzip = true;
        else if (letter === "a") call.auto = true;
        else if (letter === "v") call.verbose += 1;
        else if (letter === "O") call.toStdout = true;
        else if (letter === "f") call.file = value;
        // Every `-C` starts from the one before it.
        else if (letter === "C") call.dir = value.startsWith("/") || call.dir === "." ? value : `${call.dir}/${value}`;
        else if (letter === "exclude") call.exclude.push(value);
        else if (letter !== "p")
            return TAR_REAL_SHORT.includes(letter)
                ? notSimulated(ctx, `-${letter}`)
                : bad(`invalid option -- '${letter}'`);
        return null;
    };
    const needsValue = (letter: string) => letter === "f" || letter === "C" || letter === "exclude";
    const missing = (letter: string) => bad(`option requires an argument -- '${letter}'`);

    // Old style: the first word is a bundle of letters, their values follow as words of their own.
    if (args[0] !== undefined && !args[0].startsWith("-")) {
        for (const letter of args.shift()!) {
            const value = needsValue(letter) ? args.shift() : "";
            if (value === undefined) return missing(letter);
            const status = set(letter, value);
            if (status !== null) return status;
        }
    }
    for (let index = 0; index < args.length; index += 1) {
        const arg = args[index]!;
        if (arg.startsWith("--") && arg.length > 2) {
            const [name, inline] = arg.slice(2).split(/=(.*)/s, 2) as [string, string | undefined];
            const letter = LONG[name];
            if (letter === undefined) {
                ctx.io.err(
                    `tar: unrecognized option '--${name}'\nTry 'tar --help' or 'tar --usage' for more information.\n`,
                );
                return 64;
            }
            const value = needsValue(letter) ? (inline ?? args[++index]) : "";
            if (value === undefined) return missing(name);
            const status = set(letter, value);
            if (status !== null) return status;
        } else if (arg.startsWith("-") && arg.length > 1) {
            for (let at = 1; at < arg.length; at += 1) {
                const letter = arg[at]!;
                let value = "";
                if (needsValue(letter)) {
                    const rest = arg.slice(at + 1);
                    const next = rest !== "" ? rest : args[++index];
                    if (next === undefined) return missing(letter);
                    value = next;
                    at = arg.length;
                }
                const status = set(letter, value);
                if (status !== null) return status;
            }
        } else call.members.push({ name: arg, dir: call.dir });
    }
    return call;
}

const tarFatal = (ctx: Ctx, message: string) => {
    ctx.io.err(`tar: ${message}\ntar: Error is not recoverable: exiting now\n`);
    return 2;
};
const tarFailed = (ctx: Ctx) => {
    ctx.io.err("tar: Exiting with failure status due to previous errors\n");
    return 2;
};

function createArchive(ctx: Ctx, call: TarCall): number {
    const vfs = ctx.shell.vfs;
    if (call.members.length === 0) {
        ctx.io.err(
            "tar: Cowardly refusing to create an empty archive\nTry 'tar --help' or 'tar --usage' for more information.\n",
        );
        return 2;
    }
    const toStdout = call.file === undefined || call.file === "-";
    if (toStdout && ctx.io.tty)
        return tarFatal(ctx, "Refusing to write archive contents to terminal (missing -f option?)");
    const archive = toStdout ? null : ctx.shell.resolve(call.file!);
    const excluded = call.exclude.map(pattern => globToRegExp(pattern));
    const entries: ArchiveEntry[] = [];
    let failed = false;
    let stripped = false;
    const list = (name: string) => {
        if (call.verbose > 0) (toStdout ? ctx.io.err : ctx.io.out)(`${name}\n`);
    };

    const add = (path: string, shown: string) => {
        if (excluded.some(pattern => pattern.test(shown) || pattern.test(shown.split("/").pop()!))) return;
        if (path === archive) {
            ctx.io.err(`tar: ${shown}: archive cannot contain itself; not dumped\n`);
            return;
        }
        const node = vfs.need(path, false);
        let stored = shown.replace(/^\/+/, "");
        if (stored !== shown && !stripped) {
            ctx.io.err("tar: Removing leading `/' from member names\n");
            stripped = true;
        }
        if (node.type === "dir") stored = `${stored}/`;
        const meta = { mode: node.mode, owner: node.owner, group: node.group, mtime: node.mtime };
        if (node.type === "dir") {
            entries.push({ path: stored, type: "dir", ...meta });
            list(stored);
            try {
                for (const child of vfs.readDir(path)) add(joinPath(path, child), `${shown}/${child}`);
            } catch (error) {
                failed = true;
                ctx.io.err(`tar: ${shown}: Cannot open: ${reason(error)}\n`);
            }
        } else if (node.type === "link") {
            entries.push({ path: stored, type: "link", target: node.target, ...meta });
            list(stored);
        } else {
            try {
                entries.push({ path: stored, type: "file", content: vfs.readFile(path), ...meta });
                list(stored);
            } catch (error) {
                failed = true;
                ctx.io.err(`tar: ${shown}: Cannot open: ${reason(error)}\n`);
            }
        }
    };

    for (const member of call.members) {
        const base = ctx.shell.resolve(member.dir);
        if (!vfs.isDir(base)) return tarFatal(ctx, `${member.dir}: Cannot open: No such file or directory`);
        const shown = member.name.replace(/(?<=.)\/+$/, "");
        const path = normalizePath(shown, base);
        try {
            if (!vfs.lookup(path, false)) {
                failed = true;
                ctx.io.err(`tar: ${member.name}: Cannot stat: No such file or directory\n`);
                continue;
            }
            add(path, shown);
        } catch (error) {
            failed = true;
            ctx.io.err(`tar: ${member.name}: Cannot stat: ${reason(error)}\n`);
        }
    }

    const compress = call.gzip || (call.auto && /\.(t?gz)$/.test(call.file ?? ""));
    const packed = packTar(entries);
    const content = compress ? gzipData(packed) : packed;
    if (archive === null) ctx.io.out(content);
    else {
        try {
            vfs.writeFile(archive, content);
        } catch (error) {
            return tarFatal(ctx, `${call.file}: Cannot open: ${reason(error)}`);
        }
    }
    return failed ? tarFailed(ctx) : 0;
}

/** `drwxr-xr-x user/user         0 2026-12-06 09:00 photos/` */
function tarLine(entry: ArchiveEntry): string {
    const type = entry.type === "dir" ? "d" : entry.type === "link" ? "l" : "-";
    const who = `${entry.owner}/${entry.group}`;
    const size = String(new TextEncoder().encode(entry.content ?? "").length);
    const date = new Date(entry.mtime).toISOString().slice(0, 16).replace("T", " ");
    const target = entry.type === "link" ? ` -> ${entry.target}` : "";
    return `${type}${modeString(entry.mode)} ${who}${size.padStart(Math.max(size.length + 1, 19 - who.length))} ${date} ${entry.path}${target}\n`;
}

function readArchive(ctx: Ctx, call: TarCall): number {
    const vfs = ctx.shell.vfs;
    let content: string;
    if (call.file === undefined || call.file === "-") {
        if (ctx.io.stdin === "")
            return tarFatal(ctx, "Refusing to read archive contents from terminal (missing -f option?)");
        content = ctx.io.stdin;
    } else {
        try {
            content = vfs.readFile(ctx.shell.resolve(call.file));
        } catch (error) {
            // With `-z` it is the gzip started by tar that finds no file.
            if (call.gzip)
                ctx.io.err(
                    `tar (child): ${call.file}: Cannot open: ${reason(error)}\ntar (child): Error is not recoverable: exiting now\ntar: Child returned status 2\ntar: Error is not recoverable: exiting now\n`,
                );
            return call.gzip ? 2 : tarFatal(ctx, `${call.file}: Cannot open: ${reason(error)}`);
        }
    }
    // Like GNU tar, a compressed archive is recognised without `-z`; with `-z` it has to be one.
    const packed = gunzipData(content);
    if (!packed && call.gzip) {
        ctx.io.err(
            "\ngzip: stdin: not in gzip format\ntar: Child returned status 1\ntar: Error is not recoverable: exiting now\n",
        );
        return 2;
    }
    const entries = unpackTar(packed ? packed.data : content);
    if (!entries) {
        ctx.io.err("tar: This does not look like a tar archive\n");
        return tarFailed(ctx);
    }

    const found = new Set<string>();
    const wanted = (entry: ArchiveEntry) => {
        const path = entry.path.replace(/\/$/, "");
        if (
            call.exclude.some(
                pattern => globToRegExp(pattern).test(path) || globToRegExp(pattern).test(path.split("/").pop()!),
            )
        )
            return false;
        if (call.members.length === 0) return true;
        const member = call.members.find(({ name }) => {
            const asked = name.replace(/\/+$/, "");
            return path === asked || path.startsWith(`${asked}/`);
        });
        if (member) found.add(member.name);
        return member !== undefined;
    };
    const chosen = entries.filter(wanted);
    let failed = false;

    if (call.modes.has("t")) {
        for (const entry of chosen) ctx.io.out(call.verbose > 0 ? tarLine(entry) : `${entry.path}\n`);
    } else {
        const base = ctx.shell.resolve(call.dir);
        if (!call.toStdout && !vfs.isDir(base)) {
            return tarFatal(
                ctx,
                `${call.dir}: Cannot open: ${vfs.exists(base) ? "Not a directory" : "No such file or directory"}`,
            );
        }
        const root = vfs.identity.name === "root";
        for (const entry of chosen) {
            if (call.toStdout) {
                if (entry.type === "file") ctx.io.out(entry.content ?? "");
                continue;
            }
            // Names never lead out of the folder unpacked into.
            const path = joinPath(base, normalizePath(entry.path).slice(1)).replace(/\/$/, "");
            if (path === base) continue;
            try {
                if (!vfs.isDir(dirname(path))) vfs.mkdir(dirname(path), true);
                if (entry.type === "dir") {
                    if (!vfs.isDir(path)) vfs.mkdir(path);
                } else {
                    if (vfs.lookup(path, false)) vfs.remove(path);
                    if (entry.type === "link") vfs.symlink(entry.target ?? "", path);
                    else vfs.writeFile(path, entry.content ?? "");
                }
                if (entry.type !== "link") {
                    const node = vfs.need(path, false);
                    node.mode = root ? entry.mode : entry.mode & ~vfs.umask;
                    node.mtime = entry.mtime;
                    if (root) {
                        node.owner = entry.owner;
                        node.group = entry.group;
                    }
                }
                if (call.verbose > 0) ctx.io.out(`${entry.path}\n`);
            } catch (error) {
                failed = true;
                ctx.io.err(`tar: ${entry.path}: Cannot open: ${reason(error)}\n`);
            }
        }
    }
    for (const member of call.members) {
        if (found.has(member.name)) continue;
        failed = true;
        ctx.io.err(`tar: ${member.name}: Not found in archive\n`);
    }
    return failed ? tarFailed(ctx) : 0;
}

const tar: NativeCommand = ctx => {
    const call = readTar(ctx);
    if (typeof call === "number") return call;
    if (call.modes.size === 0) {
        ctx.io.err(
            "tar: You must specify one of the '-Acdtrux', '--delete' or '--test-label' options\nTry 'tar --help' or 'tar --usage' for more information.\n",
        );
        return 2;
    }
    if (call.modes.size > 1) {
        ctx.io.err(
            "tar: You may not specify more than one '-Acdtrux', '--delete' or  '--test-label' option\nTry 'tar --help' or 'tar --usage' for more information.\n",
        );
        return 2;
    }
    return call.modes.has("c") ? createArchive(ctx, call) : readArchive(ctx, call);
};

// ── gzip ────────────────────────────────────────────────────────────────────

const percent = (packedSize: number, name: string, raw: number) =>
    `${(raw === 0 ? 0 : (1 - (packedSize - gzipOverhead(name)) / raw) * 100).toFixed(1).padStart(5)}%`;

const gzip: NativeCommand = ctx => {
    const parsed = parseOpts(ctx.name, ctx.args, {
        flags: "dckfvlrqnN123456789",
        long: {
            decompress: "d",
            uncompress: "d",
            stdout: "c",
            "to-stdout": "c",
            keep: "k",
            force: "f",
            verbose: "v",
            list: "l",
            recursive: "r",
            quiet: "q",
            best: "9",
            fast: "1",
        },
    });
    if (parsed.error) return optionError(ctx, parsed);
    const { flags } = parsed;
    const list = flags.has("l");
    const decompress = ctx.name !== "gzip" || flags.has("d");
    const stdout = ctx.name === "zcat" || flags.has("c");
    const keep = flags.has("k");
    const vfs = ctx.shell.vfs;
    let status = 0;
    const fail = (message: string, code = 1) => {
        ctx.io.err(`gzip: ${message}\n`);
        // A warning (status 2) does not overwrite an error (status 1).
        if (status !== 1) status = code;
    };
    const unpacked = (content: string, name: string) => {
        const packed = gunzipData(content);
        if (!packed) {
            // GNU gzip puts an empty line before this one.
            ctx.io.err("\n");
            fail(`${name}: not in gzip format`);
        }
        return packed;
    };
    const binaryToTerminal = () => {
        ctx.io.err(
            "gzip: compressed data not written to a terminal. Use -f to force compression.\nFor help, type: gzip -h\n",
        );
        return 1;
    };

    if (parsed.operands.length === 0 || (parsed.operands.length === 1 && parsed.operands[0] === "-")) {
        if (decompress || list) {
            if (ctx.io.stdin === "") {
                ctx.io.err(
                    "gzip: compressed data not read from a terminal. Use -f to force decompression.\nFor help, type: gzip -h\n",
                );
                return 1;
            }
            const packed = unpacked(ctx.io.stdin, "stdin");
            if (packed) ctx.io.out(packed.data);
            return status;
        }
        if (ctx.io.tty && !flags.has("f")) return binaryToTerminal();
        ctx.io.out(gzipData(ctx.io.stdin));
        return 0;
    }

    if (list) ctx.io.out("         compressed        uncompressed  ratio uncompressed_name\n");

    const one = (name: string) => {
        let path = ctx.shell.resolve(name);
        let shown = name;
        if (decompress && !vfs.exists(path) && !/\.(gz|tgz)$/.test(name)) {
            path = `${path}.gz`;
            shown = `${name}.gz`;
        }
        const node = vfs.lookup(path, false);
        if (!node) return fail(`${shown}: No such file or directory`);
        if (node.type === "dir") {
            if (!flags.has("r")) return fail(`${shown} is a directory -- ignored`, 2);
            for (const child of Object.keys(node.children).sort(compareNames)) {
                if (decompress !== /\.(gz|tgz)$/.test(child) && node.children[child]!.type !== "dir") continue;
                one(`${shown.replace(/\/$/, "")}/${child}`);
            }
            return;
        }
        if (node.type === "link") return fail(`${shown}: Too many levels of symbolic links`);
        const content = vfs.readFile(path);
        if (list) {
            const packed = unpacked(content, shown);
            if (!packed) return;
            const size = byteSize(content);
            const raw = rawSize(packed.data);
            ctx.io.out(
                `${String(size).padStart(19)}${String(raw).padStart(20)} ${percent(size, packed.name, raw)} ${shown.replace(/\.gz$/, "")}\n`,
            );
            return;
        }
        let target: string;
        let result: string;
        let ratio: string;
        let mtime = node.mtime;
        if (decompress) {
            const suffix = /\.(gz|tgz)$/.exec(path)?.[1];
            if (!suffix && !stdout) return fail(`${shown}: unknown suffix -- ignored`, 2);
            const packed = unpacked(content, shown);
            if (!packed) return;
            target = path.replace(/\.gz$/, "").replace(/\.tgz$/, ".tar");
            result = packed.data;
            mtime = packed.mtime || node.mtime;
            ratio = percent(byteSize(content), packed.name, rawSize(packed.data));
        } else {
            if (/\.(gz|tgz)$/.test(path) && !stdout) {
                ctx.io.err(`gzip: ${shown} already has .gz suffix -- unchanged\n`);
                return;
            }
            target = `${path}.gz`;
            const base = path.slice(path.lastIndexOf("/") + 1);
            result = gzipData(content, base, node.mtime);
            ratio = percent(byteSize(result), base, rawSize(content));
        }
        if (stdout) {
            ctx.io.out(result);
            return;
        }
        const targetShown = decompress ? shown.replace(/\.gz$/, "").replace(/\.tgz$/, ".tar") : `${shown}.gz`;
        if (vfs.lookup(target, false)) {
            if (!flags.has("f")) return fail(`${targetShown} already exists;\tnot overwritten`, 2);
            vfs.remove(target);
        }
        vfs.writeFile(target, result);
        const written = vfs.need(target);
        written.mode = node.mode;
        written.mtime = mtime;
        if (!keep) vfs.remove(path);
        if (flags.has("v")) ctx.io.err(`${shown}:\t${ratio} -- ${keep ? "created" : "replaced with"} ${targetShown}\n`);
    };

    if (stdout && !decompress && ctx.io.tty && !flags.has("f")) return binaryToTerminal();
    for (const name of parsed.operands) {
        try {
            one(name);
        } catch (error) {
            fail(`${name}: ${reason(error)}`);
        }
    }
    return status;
};

export const ARCHIVE_COMMANDS: Record<string, NativeCommand> = {
    tar,
    gzip,
    gunzip: gzip,
    zcat: gzip,
};
