/**
 * Checking a learner's work. Output goals compare what a command prints with a reference command, on
 * the level's folder and on hidden ones (so `echo 42` cannot pass a counting task). State goals look
 * at the world after a command. Script goals run the learner's script on several cases.
 */

import { homeFs, type Goal, type HomeFs, type Level, type ScriptCase } from "~/content/types";
import { Session, type RunResult } from "~/shell/session";
import type { SessionSpec } from "~/shell/shell";
import { normalizePath } from "~/shell/vfs";

export function specOf(level: Pick<Level, "fs" | "cwd" | "procs">, files?: HomeFs): SessionSpec {
    return { files: homeFs(files ?? level.fs), cwd: level.cwd ?? "/home/user", procs: level.procs };
}

export function newSession(level: Pick<Level, "fs" | "cwd" | "procs">, files?: HomeFs): Session {
    return new Session(specOf(level, files));
}

function normalise(text: string, sortLines: boolean | undefined): string {
    const trimmed = text.replace(/\s+$/, "");
    return sortLines ? trimmed.split("\n").sort().join("\n") : trimmed;
}

/** What the reference command prints on a given folder. */
export function referenceOutput(level: Level, goal: Extract<Goal, { kind: "output" }>, files?: HomeFs): string {
    const session = newSession(level, files);
    return normalise(session.exec(goal.solution).stdout, goal.sortLines);
}

export type Verdict =
    | { ok: true }
    | { ok: false; reason: "wrong" | "must-use" | "hidden" | "script"; detail?: string; missing?: string };

/** Does `line` call the command `name` (as a command word, after a pipe, `&&`, `;` or `$(`)? */
export function usesCommand(line: string, name: string): boolean {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[|;&(\`]|\\$\\(|\\s)${escaped}(?=$|[\\s;|&)\`])`).test(line);
}

function missingCommand(level: Level, line: string): string | undefined {
    return level.mustUse?.find(name => !usesCommand(line, name));
}

/** Is the level solved after this command? */
export function check(level: Level, session: Session, result: RunResult): Verdict {
    const goal = level.goal;
    if (!goal) return { ok: false, reason: "wrong" };
    switch (goal.kind) {
        case "output": {
            if (result.stdout === "" && result.status !== 0) return { ok: false, reason: "wrong" };
            const expected = referenceOutput(level, goal);
            if (normalise(result.stdout, goal.sortLines) !== expected) return { ok: false, reason: "wrong" };
            const missing = missingCommand(level, result.line);
            if (missing) return { ok: false, reason: "must-use", missing };
            for (const variant of goal.variants ?? []) {
                const fresh = newSession(level, variant);
                const got = normalise(fresh.exec(result.line).stdout, goal.sortLines);
                if (got !== referenceOutput(level, goal, variant)) return { ok: false, reason: "hidden" };
            }
            return { ok: true };
        }
        case "state": {
            if (!goal.check(session)) return { ok: false, reason: "wrong" };
            const missing = missingCommand(level, session.world.history.join("\n"));
            if (missing) return { ok: false, reason: "must-use", missing };
            return { ok: true };
        }
        case "script":
            return checkScript(level, goal, session);
    }
}

function runCase(level: Level, goal: Extract<Goal, { kind: "script" }>, session: Session, testCase: ScriptCase): string | null {
    const path = normalizePath(goal.path, "/home/user");
    let source: string;
    let mode: number;
    try {
        source = session.vfs.readFile(path);
        mode = session.vfs.need(path).mode;
    } catch {
        return "missing";
    }
    const files = { ...homeFs(level.fs), ...homeFs(testCase.files), [path]: { content: source, mode } };
    const fresh = new Session({ files, cwd: level.cwd ?? "/home/user", procs: level.procs });
    const name = path.startsWith("/home/user/") ? `./${path.slice("/home/user/".length)}` : path;
    const args = (testCase.args ?? []).map(arg => `'${arg.replace(/'/g, "'\\''")}'`).join(" ");
    const result = fresh.exec(`${goal.executable ? name : `bash ${name}`} ${args}`.trim());
    if (result.stdout.replace(/\s+$/, "") !== testCase.stdout.replace(/\s+$/, "")) return "output";
    if (result.status !== (testCase.status ?? 0)) return "status";
    return null;
}

function checkScript(level: Level, goal: Extract<Goal, { kind: "script" }>, session: Session): Verdict {
    for (const testCase of goal.cases) {
        const problem = runCase(level, goal, session, testCase);
        if (problem) return { ok: false, reason: "script", detail: problem };
    }
    return { ok: true };
}

/** Applies a level's reference solution to a fresh session; returns the session after it. */
export function solve(level: Level): Session {
    const goal = level.goal;
    const session = newSession(level);
    if (!goal) return session;
    if (goal.kind === "script") {
        const path = normalizePath(goal.path, "/home/user");
        session.vfs.writeFile(path, goal.solution.content);
        session.vfs.chmod(path, goal.solution.mode ?? (goal.executable ? 0o755 : 0o644));
        return session;
    }
    for (const line of goal.kind === "output" ? [goal.solution] : goal.solution) session.exec(line);
    return session;
}
