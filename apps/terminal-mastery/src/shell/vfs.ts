/**
 * The simulated filesystem: plain objects, so a copy is one `structuredClone`. It knows files,
 * directories and symbolic links, Unix permission bits for one learner (`user`, group `user`) and a
 * clock that only moves when a command touches something, so every listing is the same on every run.
 */

import { byteSize } from "./archive";

export type FsErrorKind = "ENOENT" | "ENOTDIR" | "EISDIR" | "EACCES" | "EPERM" | "EEXIST" | "ENOTEMPTY" | "EINVAL" | "ELOOP";

const MESSAGES: Record<FsErrorKind, string> = {
    ENOENT: "No such file or directory",
    ENOTDIR: "Not a directory",
    EISDIR: "Is a directory",
    EACCES: "Permission denied",
    EPERM: "Operation not permitted",
    EEXIST: "File exists",
    ENOTEMPTY: "Directory not empty",
    EINVAL: "Invalid argument",
    ELOOP: "Too many levels of symbolic links",
};

export class FsError extends Error {
    constructor(
        readonly kind: FsErrorKind,
        readonly path: string,
    ) {
        super(MESSAGES[kind]);
    }
}

interface Meta {
    /** Permission bits, e.g. 0o644. */
    mode: number;
    owner: string;
    group: string;
    /** Milliseconds since the epoch. */
    mtime: number;
}

export interface FileNode extends Meta {
    type: "file";
    content: string;
}
export interface DirNode extends Meta {
    type: "dir";
    children: Record<string, Node>;
}
export interface LinkNode extends Meta {
    type: "link";
    target: string;
}
export type Node = FileNode | DirNode | LinkNode;

/** Who is acting. Root may do anything; `user` only what the mode bits allow. */
export interface Identity {
    name: string;
    group: string;
    /** Every group, the primary one first (`id`, `groups`). */
    groups: readonly string[];
}
export const LEARNER: Identity = { name: "user", group: "user", groups: ["user", "sudo"] };
export const ROOT: Identity = { name: "root", group: "root", groups: ["root"] };

/** The accounts and groups the machine knows. A level may put the learner into further groups (from 1001 on). */
export const USERS: Readonly<Record<string, number>> = { root: 0, "www-data": 33, user: 1000 };
export const GROUPS: Readonly<Record<string, number>> = { root: 0, adm: 4, sudo: 27, "www-data": 33, shadow: 42, user: 1000 };

export function groupId(name: string, identity: Identity): number {
    const extra = identity.groups.filter(group => !(group in GROUPS));
    return GROUPS[name] ?? 1001 + Math.max(0, extra.indexOf(name));
}

/** 2026-12-07 09:00 UTC: "now" at the start of every level. */
export const EPOCH = Date.UTC(2026, 11, 7, 9, 0, 0);

export function splitPath(path: string): string[] {
    return path.split("/").filter(part => part.length > 0);
}

/** Resolves `.` and `..` lexically against `cwd`; the result is absolute with no trailing slash. */
export function normalizePath(path: string, cwd = "/"): string {
    const parts: string[] = path.startsWith("/") ? [] : splitPath(cwd);
    for (const part of splitPath(path)) {
        if (part === ".") continue;
        if (part === "..") parts.pop();
        else parts.push(part);
    }
    return `/${parts.join("/")}`;
}

export function dirname(path: string): string {
    const parts = splitPath(path);
    parts.pop();
    return `/${parts.join("/")}`;
}

export function basename(path: string): string {
    const parts = splitPath(path);
    return parts[parts.length - 1] ?? "/";
}

export function joinPath(base: string, name: string): string {
    return base === "/" ? `/${name}` : `${base}/${name}`;
}

function bit(node: Node, who: Identity, mask: 4 | 2 | 1): boolean {
    // Root reads and writes anything, but runs a file only when somebody may run it.
    if (who.name === "root") return mask !== 1 || node.type !== "file" || (node.mode & 0o111) !== 0;
    const shift = node.owner === who.name ? 6 : who.groups.includes(node.group) ? 3 : 0;
    return ((node.mode >> shift) & mask) !== 0;
}

export class Vfs {
    root: DirNode;
    /** The simulated clock, in ms. Commands that change a file stamp it, then it moves on a minute. */
    now = EPOCH;
    identity: Identity = LEARNER;
    /** The permission bits new files and folders do not get (`umask`). */
    umask = 0o022;

    constructor(root?: DirNode) {
        this.root = root ?? { type: "dir", mode: 0o755, owner: "root", group: "root", mtime: EPOCH, children: {} };
    }

    clone(): Vfs {
        const copy = new Vfs(structuredClone(this.root));
        copy.now = this.now;
        copy.identity = this.identity;
        copy.umask = this.umask;
        return copy;
    }

    tick(): number {
        const stamp = this.now;
        this.now += 60_000;
        return stamp;
    }

    // ── Lookup ──────────────────────────────────────────────────────────────

    /**
     * The node at an absolute path. Symbolic links are followed everywhere except, with `follow`
     * false, at the last part. Reading through a directory needs its x bit.
     */
    lookup(path: string, follow = true, depth = 0): Node | null {
        if (depth > 16) throw new FsError("ELOOP", path);
        const parts = splitPath(path);
        let node: Node = this.root;
        let walked = "";
        for (let index = 0; index < parts.length; index += 1) {
            if (node.type === "link") node = this.followLink(node, walked, depth);
            if (node.type !== "dir") throw new FsError("ENOTDIR", path);
            if (!bit(node, this.identity, 1)) throw new FsError("EACCES", path);
            const name = parts[index]!;
            const next: Node | undefined = node.children[name];
            if (!next) return null;
            walked = `${walked}/${name}`;
            node = next;
        }
        if (follow && node.type === "link") node = this.followLink(node, walked, depth);
        return node;
    }

    private followLink(link: LinkNode, at: string, depth: number): Node {
        const target = normalizePath(link.target, dirname(at || "/"));
        const found = this.lookup(target, true, depth + 1);
        if (!found) throw new FsError("ENOENT", target);
        return found;
    }

    exists(path: string): boolean {
        try {
            return this.lookup(path, false) !== null;
        } catch {
            return false;
        }
    }

    isDir(path: string): boolean {
        try {
            return this.lookup(path)?.type === "dir";
        } catch {
            return false;
        }
    }

    isFile(path: string): boolean {
        try {
            return this.lookup(path)?.type === "file";
        } catch {
            return false;
        }
    }

    /** The node, or throws ENOENT. */
    need(path: string, follow = true): Node {
        const node = this.lookup(path, follow);
        if (!node) throw new FsError("ENOENT", path);
        return node;
    }

    can(path: string, mask: "r" | "w" | "x"): boolean {
        try {
            const node = this.lookup(path);
            if (!node) return false;
            return bit(node, this.identity, mask === "r" ? 4 : mask === "w" ? 2 : 1);
        } catch {
            return false;
        }
    }

    // ── Read ────────────────────────────────────────────────────────────────

    readFile(path: string): string {
        const node = this.need(path);
        if (node.type === "dir") throw new FsError("EISDIR", path);
        if (node.type !== "file") throw new FsError("EINVAL", path);
        if (!bit(node, this.identity, 4)) throw new FsError("EACCES", path);
        return node.content;
    }

    readDir(path: string): string[] {
        const node = this.need(path);
        if (node.type !== "dir") throw new FsError("ENOTDIR", path);
        if (!bit(node, this.identity, 4)) throw new FsError("EACCES", path);
        return Object.keys(node.children).sort(compareNames);
    }

    /** The target a symbolic link points at. */
    readLink(path: string): string {
        const node = this.need(path, false);
        if (node.type !== "link") throw new FsError("EINVAL", path);
        return node.target;
    }

    size(node: Node): number {
        if (node.type === "file") return byteSize(node.content);
        if (node.type === "link") return node.target.length;
        return 4096;
    }

    // ── Write ───────────────────────────────────────────────────────────────

    private parentForWrite(path: string): DirNode {
        const parent = this.lookup(dirname(path));
        if (!parent) throw new FsError("ENOENT", path);
        if (parent.type !== "dir") throw new FsError("ENOTDIR", path);
        if (!bit(parent, this.identity, 2) || !bit(parent, this.identity, 1)) throw new FsError("EACCES", path);
        return parent;
    }

    writeFile(path: string, content: string, append = false): void {
        const existing = this.lookup(path);
        if (existing) {
            if (existing.type === "dir") throw new FsError("EISDIR", path);
            if (existing.type !== "file") throw new FsError("EINVAL", path);
            if (!bit(existing, this.identity, 2)) throw new FsError("EACCES", path);
            existing.content = append ? existing.content + content : content;
            existing.mtime = this.tick();
            return;
        }
        // A dangling symlink would be created at its target; keep it simple and refuse.
        const parent = this.parentForWrite(path);
        const name = basename(path);
        parent.children[name] = {
            type: "file",
            mode: 0o666 & ~this.umask,
            owner: this.identity.name,
            group: this.identity.group,
            mtime: this.tick(),
            content,
        };
        parent.mtime = this.now;
    }

    /** Sets the modification time of an existing file, or creates it empty. */
    touch(path: string): void {
        const node = this.lookup(path);
        if (node) {
            if (!bit(node, this.identity, 2) && this.identity.name !== "root" && node.owner !== this.identity.name) {
                throw new FsError("EACCES", path);
            }
            node.mtime = this.tick();
            return;
        }
        this.writeFile(path, "");
    }

    mkdir(path: string, parents = false): void {
        const absolute = normalizePath(path);
        if (parents) {
            let built = "";
            for (const part of splitPath(absolute)) {
                built = `${built}/${part}`;
                const node = this.lookup(built);
                if (node) {
                    if (node.type !== "dir") throw new FsError("EEXIST", built);
                    continue;
                }
                this.mkdir(built);
            }
            return;
        }
        if (this.lookup(absolute, false)) throw new FsError("EEXIST", path);
        const parent = this.parentForWrite(absolute);
        parent.children[basename(absolute)] = {
            type: "dir",
            mode: 0o777 & ~this.umask,
            owner: this.identity.name,
            group: this.identity.group,
            mtime: this.tick(),
            children: {},
        };
        parent.mtime = this.now;
    }

    symlink(target: string, path: string): void {
        if (this.lookup(path, false)) throw new FsError("EEXIST", path);
        const parent = this.parentForWrite(path);
        parent.children[basename(path)] = {
            type: "link",
            mode: 0o777,
            owner: this.identity.name,
            group: this.identity.group,
            mtime: this.tick(),
            target,
        };
    }

    /** A hard link: a second name for the very same file. */
    link(node: Node, path: string): void {
        if (this.lookup(path, false)) throw new FsError("EEXIST", path);
        const parent = this.parentForWrite(path);
        parent.children[basename(path)] = node;
        parent.mtime = this.tick();
    }

    /** How many names a file has. */
    linkCount(node: Node): number {
        let count = 0;
        const go = (entry: Node) => {
            if (entry === node) count += 1;
            if (entry.type === "dir") Object.values(entry.children).forEach(go);
        };
        go(this.root);
        return count;
    }

    /** Removes a file or link; with `recursive` a directory and everything in it. */
    remove(path: string, recursive = false): void {
        const absolute = normalizePath(path);
        if (absolute === "/") throw new FsError("EACCES", path);
        const node = this.need(absolute, false);
        const parent = this.parentForWrite(absolute);
        if (node.type === "dir") {
            if (!recursive) throw new FsError("EISDIR", path);
            if (!bit(node, this.identity, 2) && this.identity.name !== "root" && Object.keys(node.children).length > 0) {
                throw new FsError("EACCES", path);
            }
        }
        delete parent.children[basename(absolute)];
        parent.mtime = this.tick();
    }

    removeEmptyDir(path: string): void {
        const absolute = normalizePath(path);
        const node = this.need(absolute, false);
        if (node.type !== "dir") throw new FsError("ENOTDIR", path);
        if (Object.keys(node.children).length > 0) throw new FsError("ENOTEMPTY", path);
        const parent = this.parentForWrite(absolute);
        delete parent.children[basename(absolute)];
        parent.mtime = this.tick();
    }

    /** Copies a node (and a directory's contents) to `to`, which must not exist. */
    copy(from: string, to: string): void {
        const node = this.need(from);
        if (node.type === "file" && !bit(node, this.identity, 4)) throw new FsError("EACCES", from);
        const parent = this.parentForWrite(normalizePath(to));
        const copy = structuredClone(node);
        const stamp = this.tick();
        const restamp = (entry: Node) => {
            entry.mtime = stamp;
            entry.owner = this.identity.name;
            entry.group = this.identity.group;
            if (entry.type === "dir") Object.values(entry.children).forEach(restamp);
        };
        restamp(copy);
        parent.children[basename(normalizePath(to))] = copy;
        parent.mtime = stamp;
    }

    /** Moves (or renames) `from` to `to`, which must not exist. */
    move(from: string, to: string): void {
        const source = normalizePath(from);
        const target = normalizePath(to);
        const node = this.need(source, false);
        if (target === source || target.startsWith(`${source}/`)) throw new FsError("EINVAL", to);
        const oldParent = this.parentForWrite(source);
        const newParent = this.parentForWrite(target);
        delete oldParent.children[basename(source)];
        newParent.children[basename(target)] = node;
        const stamp = this.tick();
        oldParent.mtime = stamp;
        newParent.mtime = stamp;
    }

    chmod(path: string, mode: number): void {
        const node = this.need(path);
        if (this.identity.name !== "root" && node.owner !== this.identity.name) throw new FsError("EPERM", path);
        node.mode = mode & 0o7777;
        node.mtime = this.tick();
    }

    // ── Walk ────────────────────────────────────────────────────────────────

    /** Every path below `start` (not following links), depth first in name order, `start` first. */
    walk(start: string, visit: (path: string, node: Node, depth: number) => void, maxDepth = 64): void {
        const go = (path: string, node: Node, depth: number) => {
            visit(path, node, depth);
            if (node.type !== "dir" || depth >= maxDepth) return;
            if (!bit(node, this.identity, 4) || !bit(node, this.identity, 1)) return;
            for (const name of Object.keys(node.children).sort(compareNames)) {
                go(joinPath(path, name), node.children[name]!, depth + 1);
            }
        };
        const node = this.lookup(start, false);
        if (node) go(start, node, 0);
    }

    /** The text of every regular file below `start`, keyed by path: what a level's check looks at. */
    snapshot(start = "/home/user"): Record<string, string> {
        const files: Record<string, string> = {};
        this.walk(start, (path, node) => {
            if (node.type === "file") files[path] = node.content;
        });
        return files;
    }
}

/** Names sort like `ls` in the C locale with dotfiles first, then case-insensitively. */
export function compareNames(a: string, b: string): number {
    const left = a.replace(/^\./, "").toLowerCase();
    const right = b.replace(/^\./, "").toLowerCase();
    if (left < right) return -1;
    if (left > right) return 1;
    return a < b ? -1 : a > b ? 1 : 0;
}

// ── Building a filesystem from a description ────────────────────────────────

export interface FileSpec {
    content?: string;
    mode?: number;
    owner?: string;
    group?: string;
    /** ISO time, or minutes before the start of the level (a positive number). */
    mtime?: string | number;
    /** A directory, optionally with its own mode. */
    dir?: boolean;
    /** A symbolic link to this target. */
    link?: string;
}

/** A file's text, or a full description. A trailing "/" on the path makes it a directory. */
export type FsSpec = Readonly<Record<string, string | FileSpec>>;

/** The directories every level starts with, owned by root except the learner's home and /tmp. */
const SYSTEM_DIRS: readonly [string, number, string][] = [
    ["/dev", 0o755, "root"],
    ["/etc", 0o755, "root"],
    ["/home", 0o755, "root"],
    ["/home/user", 0o755, "user"],
    ["/opt", 0o755, "root"],
    ["/root", 0o700, "root"],
    ["/tmp", 0o1777, "root"],
    ["/usr", 0o755, "root"],
    ["/usr/bin", 0o755, "root"],
    ["/usr/local", 0o755, "root"],
    ["/usr/local/bin", 0o755, "root"],
    ["/usr/share", 0o755, "root"],
    ["/var", 0o755, "root"],
    ["/var/log", 0o755, "root"],
    ["/var/www", 0o755, "root"],
];

const SYSTEM_FILES: Readonly<Record<string, string | FileSpec>> = {
    "/etc/hostname": "mastery\n",
    "/etc/os-release": 'NAME="Mastery Linux"\nVERSION="1.0"\nID=mastery\n',
    "/etc/passwd":
        "root:x:0:0:root:/root:/bin/bash\nuser:x:1000:1000:Learner:/home/user:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n",
    "/etc/shadow": { content: "root:*:19000:0:99999:7:::\n", mode: 0o640, owner: "root", group: "shadow" },
    "/dev/null": { content: "", mode: 0o666 },
    "/var/log/syslog": { content: "Dec  7 08:55:01 mastery CRON[412]: (root) CMD (run-parts /etc/cron.hourly)\n" },
    "/root/.bashrc": { content: "# root's shell settings\n", mode: 0o600, owner: "root", group: "root" },
};

function ensureDir(vfs: Vfs, path: string, mode: number, owner: string, mtime: number): DirNode {
    let node: DirNode = vfs.root;
    for (const part of splitPath(path)) {
        let next = node.children[part];
        if (!next) {
            next = { type: "dir", mode, owner, group: owner === "user" ? "user" : "root", mtime, children: {} };
            node.children[part] = next;
        }
        if (next.type !== "dir") throw new Error(`${path}: ${part} is not a directory`);
        node = next;
    }
    return node;
}

function specMtime(value: string | number | undefined, fallback: number): number {
    if (value === undefined) return fallback;
    if (typeof value === "number") return EPOCH - value * 60_000;
    return Date.parse(value);
}

/**
 * A fresh filesystem: the system directories plus the files a level asks for. Parent directories of
 * a file are created on the way (owned by the learner below /home/user and /tmp, by root elsewhere).
 */
export function buildVfs(spec: FsSpec = {}): Vfs {
    const vfs = new Vfs();
    const base = EPOCH - 86_400_000;
    for (const [path, mode, owner] of SYSTEM_DIRS) {
        const dir = ensureDir(vfs, path, mode, owner, base);
        dir.mode = mode;
        dir.owner = owner;
        dir.group = owner === "user" ? "user" : "root";
    }

    // Every command that lives in /usr/bin, so `which` and `ls /usr/bin` have something to show.
    const bin = ensureDir(vfs, "/usr/bin", 0o755, "root", base);
    for (const name of EXTERNAL_COMMANDS) {
        bin.children[name] = { type: "file", mode: 0o755, owner: "root", group: "root", mtime: base, content: "\u007fELF\n" };
    }

    vfs.root.children["bin"] = { type: "link", mode: 0o777, owner: "root", group: "root", mtime: base, target: "usr/bin" };

    const entries: [string, string | FileSpec][] = [...Object.entries(SYSTEM_FILES), ...Object.entries(spec)];
    for (const [rawPath, value] of entries) {
        const isDirPath = rawPath.endsWith("/");
        const path = normalizePath(rawPath);
        const entry: FileSpec = typeof value === "string" ? { content: value } : value;
        const owner = entry.owner ?? (path.startsWith("/home/user") || path.startsWith("/tmp/") ? "user" : "root");
        const group = entry.group ?? (owner === "user" ? "user" : "root");
        const mtime = specMtime(entry.mtime, base);
        const parentOwner = path.startsWith("/home/user") || path.startsWith("/tmp") ? "user" : "root";
        const parent = ensureDir(vfs, dirname(path), 0o755, parentOwner, base);
        const name = basename(path);
        if (isDirPath || entry.dir) {
            const existing = parent.children[name];
            if (existing?.type === "dir") {
                if (entry.mode !== undefined) existing.mode = entry.mode;
                if (entry.owner) existing.owner = entry.owner;
                if (entry.group) existing.group = entry.group;
            } else {
                parent.children[name] = {
                    type: "dir",
                    mode: entry.mode ?? 0o755,
                    owner,
                    group,
                    mtime,
                    children: {},
                };
            }
        } else if (entry.link !== undefined) {
            parent.children[name] = { type: "link", mode: 0o777, owner, group, mtime, target: entry.link };
        } else {
            parent.children[name] = {
                type: "file",
                mode: entry.mode ?? 0o644,
                owner,
                group,
                mtime,
                content: entry.content ?? "",
            };
        }
    }
    return vfs;
}

/** The commands that exist as programs in /usr/bin; the rest are shell builtins. */
export const EXTERNAL_COMMANDS: readonly string[] = [
    "awk", "basename", "bash", "cat", "chgrp", "chmod", "chown", "cp", "cut", "date", "df", "diff", "dirname",
    "du", "egrep", "env", "expr", "fgrep", "file", "find", "free", "gawk", "grep", "groups", "gunzip", "gzip", "head",
    "hostname", "id", "kill", "killall", "less", "ln", "ls", "man", "mawk", "mkdir", "mktemp", "more", "mv", "nano", "nl",
    "pgrep", "pkill", "printenv", "printf", "ps", "readlink", "realpath", "rev", "rm", "rmdir", "sed", "seq",
    "sh", "sleep", "sort", "stat", "sudo", "tac", "tail", "tar", "tee", "test", "top", "touch", "tr", "tree", "uname",
    "uniq", "uptime", "vi", "vim", "wc", "which", "whoami", "xargs", "yes", "zcat",
];
