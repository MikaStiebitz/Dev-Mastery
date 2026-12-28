/** Small predicates for `state` goals. Paths without a leading "/" are inside the home directory. */

import type { Session } from "~/shell/session";
import { normalizePath } from "~/shell/vfs";

const abs = (path: string) => normalizePath(path, "/home/user");

export function exists(session: Session, path: string): boolean {
    return session.vfs.exists(abs(path));
}

export function isDir(session: Session, path: string): boolean {
    return session.vfs.isDir(abs(path));
}

export function isFile(session: Session, path: string): boolean {
    return session.vfs.isFile(abs(path));
}

/** The file's text, or null when it is not a readable file. */
export function text(session: Session, path: string): string | null {
    try {
        return session.vfs.readFile(abs(path));
    } catch {
        return null;
    }
}

export function isLink(session: Session, path: string): boolean {
    return session.vfs.lookup(abs(path), false)?.type === "link";
}

export function linkTarget(session: Session, path: string): string | null {
    const node = session.vfs.lookup(abs(path), false);
    return node?.type === "link" ? node.target : null;
}

/** The permission bits (without the file type), or null when the path is missing. */
export function mode(session: Session, path: string): number | null {
    const node = session.vfs.lookup(abs(path));
    return node ? node.mode & 0o7777 : null;
}

/** Who owns the file, or null when the path is missing. */
export function owner(session: Session, path: string): string | null {
    return session.vfs.lookup(abs(path))?.owner ?? null;
}

export function group(session: Session, path: string): string | null {
    return session.vfs.lookup(abs(path))?.group ?? null;
}

export function names(session: Session, path: string): string[] {
    try {
        return session.vfs.readDir(abs(path));
    } catch {
        return [];
    }
}

export function running(session: Session, pid: number): boolean {
    return session.world.procs.some(proc => proc.pid === pid);
}

export function inCwd(session: Session, path: string): boolean {
    return session.cwd === abs(path);
}

/** True when the text of the file, trimmed, equals `expected` (trimmed). */
export function textIs(session: Session, path: string, expected: string): boolean {
    const content = text(session, path);
    return content !== null && content.trim() === expected.trim();
}
