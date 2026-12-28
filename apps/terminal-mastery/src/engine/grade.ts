/**
 * Checking a learner's work. Output goals compare what a command prints with a reference command, on
 * the level's folder and on hidden ones (so `echo 42` cannot pass a counting task). State goals look
 * at the world after a command. Script goals run the learner's script on several cases.
 */

import { homeFs, type Goal, type HomeFs, type Level, type Localized, type Note, type ScriptCase } from "~/content/types";
import { Session, type RunResult } from "~/shell/session";
import type { SessionSpec } from "~/shell/shell";
import { normalizePath } from "~/shell/vfs";

/** What a session is built from. */
type World = Pick<Level, "fs" | "cwd" | "procs" | "groups">;

export function specOf(level: World, files?: HomeFs): SessionSpec {
    return { files: homeFs(files ?? level.fs), cwd: level.cwd ?? "/home/user", procs: level.procs, groups: level.groups };
}

export function newSession(level: World, files?: HomeFs): Session {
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

/** Every output that counts as right on a given folder: the reference one and the listed alternatives. */
function acceptedOutputs(level: Level, goal: Extract<Goal, { kind: "output" }>, files?: HomeFs): string[] {
    return [goal.solution, ...(goal.alternatives ?? [])].map(line => normalise(newSession(level, files).exec(line).stdout, goal.sortLines));
}

/** A level's remark for a near miss, if one applies to the world after this command. */
export function noteFor(level: Level, session: Session, result: RunResult): Note | undefined {
    return level.notes?.find(note => {
        try {
            return note.when(session, result.line, result.stdout);
        } catch {
            return false;
        }
    });
}

/** Does this error-ending line cost a star? Not when the level itself invites the learner to try it. */
export function countsAsMistake(level: Level, result: RunResult): boolean {
    return result.mistake && !(level.expectedErrors ?? []).some(pattern => pattern.test(result.line.trim()));
}

export type Verdict =
    | { ok: true }
    | {
          ok: false;
          reason: "wrong" | "must-use" | "hidden" | "script";
          /** For a script: what is wrong (`missing`, `mode`, `output`, `status`, `requires`). */
          detail?: string;
          missing?: string;
          /** For a script: the call that went wrong, as the learner could type it, and the exit status it should have. */
          call?: string;
          status?: number;
          /** For `requires`: what the script still has to do. */
          say?: Localized;
      };

/** Does `line` call the command `name` (as a command word, after a pipe, `&&`, `;` or `$(`)? */
export function usesCommand(line: string, name: string): boolean {
    // `egrep` and `fgrep` are `grep -E` and `grep -F` under an old name.
    const escaped = name === "grep" ? "[ef]?grep" : name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
            if (!acceptedOutputs(level, goal).includes(normalise(result.stdout, goal.sortLines))) return { ok: false, reason: "wrong" };
            const missing = missingCommand(level, result.line);
            if (missing) return { ok: false, reason: "must-use", missing };
            for (const variant of goal.variants ?? []) {
                const fresh = newSession(level, variant);
                const got = normalise(fresh.exec(result.line).stdout, goal.sortLines);
                if (!acceptedOutputs(level, goal, variant).includes(got)) return { ok: false, reason: "hidden" };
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

function runCase(level: Level, goal: Extract<Goal, { kind: "script" }>, session: Session, testCase: ScriptCase): { detail: string; call?: string; status?: number; say?: Localized } | null {
    const path = normalizePath(goal.path, "/home/user");
    let source: string;
    let mode: number;
    try {
        source = session.vfs.readFile(path);
        mode = session.vfs.need(path).mode;
    } catch {
        return { detail: "missing" };
    }
    if (goal.executable && (mode & 0o100) === 0) return { detail: "mode" };
    const files = { ...homeFs(level.fs), ...homeFs(testCase.files), [path]: { content: source, mode } };
    const fresh = new Session({ files, cwd: level.cwd ?? "/home/user", procs: level.procs, groups: level.groups });
    const name = path.startsWith("/home/user/") ? `./${path.slice("/home/user/".length)}` : path;
    const args = (testCase.args ?? []).map(arg => `'${arg.replace(/'/g, "'\\''")}'`).join(" ");
    const call = `${goal.executable ? name : `bash ${name}`} ${args}`.trim();
    const result = fresh.exec(call);
    if (result.stdout.replace(/\s+$/, "") !== testCase.stdout.replace(/\s+$/, "")) return { detail: "output", call };
    if (result.status !== (testCase.status ?? 0)) return { detail: "status", call, status: testCase.status ?? 0 };
    const unmet = goal.requires?.find(requirement => !requirement.test(source, fresh));
    if (unmet) return { detail: "requires", call, say: unmet.say };
    return null;
}

function checkScript(level: Level, goal: Extract<Goal, { kind: "script" }>, session: Session): Verdict {
    for (const testCase of goal.cases) {
        const problem = runCase(level, goal, session, testCase);
        if (problem) return { ok: false, reason: "script", ...problem };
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
