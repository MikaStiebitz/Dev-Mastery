/**
 * One terminal session: a world (filesystem, processes) and the learner's shell. This is what the
 * page, the playground and the level checks talk to; everything below it is plain TypeScript.
 */

import { createWorld, Shell, type SessionSpec } from "./shell";
import { NATIVE_COMMANDS } from "./commands";
import { BUILTINS } from "./builtins";
import type { PagerRequest, World } from "./types";
import { FsError, basename, dirname, type Vfs } from "./vfs";

export interface Chunk {
    stream: "out" | "err";
    text: string;
}

export interface RunResult {
    /** The line as typed (after `!!` expansion). */
    line: string;
    /** Output and errors in the order they appeared. */
    chunks: Chunk[];
    stdout: string;
    stderr: string;
    status: number;
    /** A command that failed with an error message. A plain "no match" (grep, test) is not a mistake. */
    mistake: boolean;
    /** The file `nano` was asked to open, as an absolute path. */
    editor: string | null;
    /** `clear` was run. */
    clear: boolean;
    /** `less` or `man` opened a text in the pager. */
    pager: PagerRequest | null;
}

export class Session {
    readonly world: World;
    readonly shell: Shell;

    constructor(readonly spec: SessionSpec = {}) {
        this.world = createWorld(spec);
        this.shell = new Shell(this.world, { cwd: spec.cwd, env: spec.env });
        this.shell.interactive = true;
    }

    get vfs(): Vfs {
        return this.world.vfs;
    }

    get cwd(): string {
        return this.shell.cwd;
    }

    /** `user@mastery:~/projects$ ` */
    prompt(): { user: string; host: string; path: string; symbol: string } {
        const home = this.shell.vars.get("HOME") ?? "/home/user";
        const cwd = this.shell.cwd;
        const path = cwd === home ? "~" : cwd.startsWith(`${home}/`) ? `~${cwd.slice(home.length)}` : cwd;
        return { user: "user", host: "mastery", path, symbol: "$" };
    }

    /** Runs one line the way the prompt does: history expansion, then the shell. */
    exec(raw: string): RunResult {
        const line = this.expandHistory(raw);
        const chunks: Chunk[] = [];
        let stdout = "";
        let stderr = "";
        this.world.steps = 0;
        this.world.editorRequest = null;
        this.world.clearRequested = false;
        this.world.pagerRequest = null;
        this.world.notSimulated = false;
        if (line.trim() !== "") this.world.history.push(line);
        const status = this.shell.run(line, {
            stdin: "",
            tty: true,
            out: text => {
                stdout += text;
                chunks.push({ stream: "out", text });
            },
            err: text => {
                stderr += text;
                chunks.push({ stream: "err", text });
            },
        });
        this.shell.lastStatus = status;
        return {
            line,
            chunks,
            stdout,
            stderr,
            status,
            mistake: status !== 0 && stderr !== "" && !this.world.notSimulated,
            editor: this.world.editorRequest,
            clear: this.world.clearRequested,
            pager: this.world.pagerRequest,
        };
    }

    /** `!!`, `!N`, `!-N`, `!text` and `!$` at the prompt. */
    private expandHistory(line: string): string {
        if (!line.includes("!")) return line;
        const history = this.world.history;
        return line.replace(/(?<![\\'])!(!|\$|-?\d+|[A-Za-z][^\s;|&]*)/g, (match, what: string) => {
            if (what === "!") return history[history.length - 1] ?? match;
            if (what === "$") return (history[history.length - 1] ?? "").split(/\s+/).pop() ?? match;
            if (/^-?\d+$/.test(what)) {
                const n = Number(what);
                return (n < 0 ? history[history.length + n] : history[n - 1]) ?? match;
            }
            for (let i = history.length - 1; i >= 0; i -= 1) if (history[i]!.startsWith(what)) return history[i]!;
            return match;
        });
    }

    /** Text of a file for the editor, or "" for a new one. */
    readForEditor(path: string): string {
        try {
            return this.vfs.readFile(path);
        } catch {
            return "";
        }
    }

    /** Saves the editor's text. Returns an error message, or null. */
    saveFromEditor(path: string, content: string): string | null {
        try {
            this.vfs.writeFile(path, content);
            return null;
        } catch (error) {
            if (error instanceof FsError) return `${basename(path)}: ${error.message}`;
            throw error;
        }
    }

    /** Tab completion: the completed line when it is unique or has a common prefix, plus the choices. */
    complete(line: string): { line: string; choices: string[] } {
        // The word being completed may hold escaped blanks already (`my\ fi`).
        const match = /^(.*?)((?:\\.|[^\s\\])*)$/s.exec(line);
        const head = match?.[1] ?? "";
        const word = match?.[2] ?? "";
        const plain = word.replace(/\\(.)/gs, "$1");
        const isCommand = head.trim() === "" || /[|;&]\s*$/.test(head) || /^\s*(sudo|time|xargs)\s+$/.test(head);
        /** What goes on the line (special characters escaped, as bash does) and what the list shows. */
        let candidates: { insert: string; show: string }[] = [];
        if (isCommand && !plain.includes("/")) {
            const names = new Set<string>([...Object.keys(BUILTINS), ...Object.keys(NATIVE_COMMANDS), ...this.shell.funcs.keys(), ...this.shell.aliases.keys()]);
            candidates = [...names].filter(name => name.startsWith(plain) && !["[[", "[", ".", ":"].includes(name)).map(name => ({ insert: name, show: name }));
        } else {
            const slash = plain.lastIndexOf("/");
            const dirPart = slash >= 0 ? plain.slice(0, slash + 1) : "";
            const typedDir = slash >= 0 ? word.slice(0, word.lastIndexOf("/") + 1) : "";
            const partial = slash >= 0 ? plain.slice(slash + 1) : plain;
            const base = dirPart === "" ? this.shell.cwd : this.shell.resolve(dirPart.replace(/^~(?=\/|$)/, this.shell.vars.get("HOME") ?? "/home/user"));
            try {
                const entries = this.vfs.readDir(base);
                for (const entry of entries) {
                    if (!entry.startsWith(partial)) continue;
                    if (entry.startsWith(".") && !partial.startsWith(".")) continue;
                    let isDir = false;
                    try {
                        isDir = this.vfs.isDir(`${base === "/" ? "" : base}/${entry}`);
                    } catch {
                        isDir = false;
                    }
                    const end = isDir ? "/" : "";
                    candidates.push({ insert: `${typedDir}${entry.replace(/([\s'"\\$`!&;|()<>*?[\]{}])/g, "\\$1")}${end}`, show: `${entry}${end}` });
                }
            } catch {
                candidates = [];
            }
        }
        candidates.sort((a, b) => (a.insert < b.insert ? -1 : a.insert > b.insert ? 1 : 0));
        if (candidates.length === 0) return { line, choices: [] };
        let prefix = candidates[0]!.insert;
        for (const candidate of candidates) {
            while (!candidate.insert.startsWith(prefix)) prefix = prefix.slice(0, -1);
        }
        // Never cut an escape in half.
        if (/(^|[^\\])(\\\\)*\\$/.test(prefix)) prefix = prefix.slice(0, -1);
        const unique = candidates.length === 1;
        const suffix = unique && !candidates[0]!.insert.endsWith("/") ? " " : "";
        if (prefix.length < word.length) prefix = word;
        return { line: `${head}${prefix}${suffix}`, choices: unique ? [] : candidates.map(candidate => candidate.show) };
    }
}

export { dirname };
