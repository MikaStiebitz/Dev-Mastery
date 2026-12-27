"use client";

import { File, Folder, FolderOpen, Link2 } from "lucide-react";
import { useMemo } from "react";

import type { Session } from "~/shell/session";
import { modeString } from "~/shell/format";

interface Row {
    path: string;
    name: string;
    depth: number;
    type: "dir" | "file" | "link";
    mode: number;
    size: number;
}

/** The learner's home as a tree. `version` changes after every command so the tree refreshes. */
export function FileTree({ session, version, root = "/home/user", label, className = "" }: { session: Session; version: number; root?: string; label: string; className?: string }) {
    const rows = useMemo(() => {
        void version;
        const out: Row[] = [];
        const walk = (dir: string, depth: number) => {
            let names: string[] = [];
            try {
                names = session.vfs.readDir(dir);
            } catch {
                return;
            }
            for (const name of names.filter(n => n !== "." && n !== "..")) {
                const path = `${dir === "/" ? "" : dir}/${name}`;
                const node = session.vfs.lookup(path, false);
                if (!node) continue;
                out.push({
                    path,
                    name,
                    depth,
                    type: node.type,
                    mode: node.mode,
                    size: node.type === "file" ? node.content.length : 0,
                });
                if (node.type === "dir" && depth < 6) walk(path, depth + 1);
            }
        };
        walk(root, 0);
        return out;
    }, [session, version, root]);

    const cwd = session.cwd;
    return (
        <nav dir="ltr" aria-label={label} className={`gm-inset gm-scroll overflow-auto p-3 [font-family:var(--font-code)] text-xs ${className}`}>
            <p className="text-gm-ink-dim mb-2 flex items-center gap-1.5 font-semibold">
                <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                {root === "/home/user" ? "~" : root}
            </p>
            {rows.length === 0 ? <p className="text-gm-ink-dim">…</p> : null}
            <ul>
                {rows.map(row => (
                    <li key={row.path} style={{ paddingInlineStart: `${row.depth * 0.9}rem` }} className="flex items-center gap-1.5 py-0.5">
                        {row.type === "dir" ? (
                            <Folder className={`h-3.5 w-3.5 shrink-0 ${row.path === cwd ? "text-gm-lime" : "text-gm-cyan"}`} aria-hidden="true" />
                        ) : row.type === "link" ? (
                            <Link2 className="text-gm-grape-hi h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                            <File className="text-gm-ink-dim h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span className={`min-w-0 truncate ${row.path === cwd ? "text-gm-lime font-semibold" : "text-gm-ink-soft"}`}>{row.name}</span>
                        <span className="text-gm-ink-dim ms-auto shrink-0 ps-2 opacity-70">{(row.type === "dir" ? "d" : row.type === "link" ? "l" : "-") + modeString(row.mode)}</span>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
