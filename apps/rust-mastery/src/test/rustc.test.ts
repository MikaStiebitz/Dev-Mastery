// @vitest-environment node
import { execFile, execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import { describe, expect, it } from "vitest";

import { programText } from "~/content/program";
import { isLocalized, type Task } from "~/content/types";
import { applyFix, fillBlanks } from "~/lib/check";

import { PLAYABLE_LEVELS } from "./proPack";

/**
 * Checks every program in the course against a real `rustc`: the programs that should compile do, the
 * ones that should not fail with the error code the lesson shows, and the output that a task names is
 * what the program prints. It needs a Rust toolchain, so it only runs on request:
 *
 *     npm run verify:snippets -w rust-mastery
 *
 * (with `rustc` on the PATH, or RUSTC=/path/to/rustc). Without a toolchain it is skipped, and the
 * regular tests do not run it: ~230 compiles take a while. CI runs it with a pinned stable toolchain
 * (`.github/workflows/ci.yml`). The curated compiler messages in the course are abridged by
 * hand, so the code and the headline (`error[E0382]: borrow of moved value: …`) are compared, not the rest.
 * It compiles with the edition the Playground links use.
 */

const exec = promisify(execFile);
const RUSTC = process.env.RUSTC || "rustc";
const EDITION = "2024";
/** Compiles run side by side on a busy machine: the first ones can take a while. */
const TIMEOUT = 120_000;

function hasRustc(): boolean {
    try {
        execFileSync(RUSTC, ["--version"], { stdio: "ignore" });
        return true;
    } catch {
        return false;
    }
}

const enabled = process.env.RUSTC_VERIFY === "1" && hasRustc();
if (process.env.RUSTC_VERIFY === "1" && !enabled)
    console.warn(`rustc not found (${RUSTC}): snippets are not verified.`);

interface Built {
    ok: boolean;
    stderr: string;
    binary: string | null;
    dir: string;
}

type Kind = "bin" | "lib" | "skip";

const ITEM =
    /^(fn|pub|struct|enum|impl|trait|use|mod|const|static|type|extern|unsafe|macro_rules!|#|\}|\/\/|\)|\]|where)/;

/** A full program, a file of items only, or a fragment that is not worth a compile. */
export function classify(program: string): Kind {
    if (/\bfn\s+main\s*\(/.test(program)) return "bin";
    const top = program.split("\n").filter(line => line.trim() !== "" && !/^\s/.test(line));
    return top.length > 0 && top.every(line => ITEM.test(line)) ? "lib" : "skip";
}

async function build(program: string, kind: Exclude<Kind, "skip">): Promise<Built> {
    const dir = await mkdtemp(join(tmpdir(), "rust-mastery-"));
    await writeFile(join(dir, "main.rs"), program);
    const args = ["--edition", EDITION, "-A", "warnings", "--out-dir", dir, join(dir, "main.rs")];
    if (kind === "lib") args.unshift("--crate-type", "lib");
    try {
        await exec(RUSTC, args, { timeout: 60_000 });
        return { ok: true, stderr: "", binary: kind === "bin" ? join(dir, "main") : null, dir };
    } catch (error) {
        return { ok: false, stderr: String((error as { stderr?: string }).stderr ?? error), binary: null, dir };
    }
}

async function run(binary: string): Promise<{ code: number; stdout: string; stderr: string }> {
    try {
        const { stdout, stderr } = await exec(binary, [], { timeout: 10_000 });
        return { code: 0, stdout, stderr };
    } catch (error) {
        const failure = error as { code?: number; stdout?: string; stderr?: string };
        return {
            code: typeof failure.code === "number" ? failure.code : -1,
            stdout: failure.stdout ?? "",
            stderr: failure.stderr ?? "",
        };
    }
}

const errorCode = (message: string) => /error\[(E\d{4})\]/.exec(message)?.[1];
/** The first line of a compiler message, `error[E0382]: borrow of moved value: \`name\``, as rustc prints it. */
const headline = (message: string) => message.split("\n").find(line => line.startsWith("error"));

async function compiles(program: string): Promise<Built> {
    const kind = classify(program);
    if (kind === "skip") throw new Error("not checkable");
    return build(program, kind);
}

async function withBuild<T>(program: string, check: (built: Built) => Promise<T> | T): Promise<T> {
    const built = await compiles(program);
    try {
        return await check(built);
    } finally {
        await rm(built.dir, { recursive: true, force: true });
    }
}

const same = (a: string, b: string) => a.replace(/\s+$/g, "") === b.replace(/\s+$/g, "");

describe.skipIf(!enabled)("every program of the course, against rustc", () => {
    describe.concurrent("lessons", { timeout: TIMEOUT }, () => {
        for (const { level } of PLAYABLE_LEVELS) {
            level.lesson.forEach((block, index) => {
                if (block.type !== "code") return;
                const program = programText(block.code, "en");
                if (classify(program) === "skip") return;
                it(`${level.id} lesson code ${index}`, async () => {
                    await withBuild(program, async built => {
                        expect(built.ok, built.stderr).toBe(true);
                        if (built.binary && block.output !== undefined) {
                            const result = await run(built.binary);
                            expect(result.code, result.stderr).toBe(0);
                            expect(same(result.stdout, block.output)).toBe(true);
                        }
                    });
                });
            });
        }
    });

    describe.concurrent("tasks", { timeout: TIMEOUT }, () => {
        for (const { level } of PLAYABLE_LEVELS) {
            for (const task of level.tasks) {
                const name = `${level.id}/${task.id} (${task.kind})`;
                for (const [label, program, expectation] of expectations(task)) {
                    if (classify(program) === "skip") continue;
                    it(`${name}: ${label}`, async () => {
                        await withBuild(program, async built => {
                            if (expectation.kind === "error") {
                                expect(built.ok, "should not compile").toBe(false);
                                if (expectation.code) expect(built.stderr).toContain(`error[${expectation.code}]`);
                                if (expectation.headline) expect(built.stderr).toContain(expectation.headline);
                                return;
                            }
                            expect(built.ok, built.stderr).toBe(true);
                            if (!built.binary) return;
                            if (expectation.kind === "panic") {
                                const result = await run(built.binary);
                                expect(result.code).toBe(101);
                            } else if (expectation.output !== undefined) {
                                const result = await run(built.binary);
                                expect(result.code, result.stderr).toBe(0);
                                expect(same(result.stdout, expectation.output)).toBe(true);
                            }
                        });
                    });
                }
            }
        }
    });
});

type Expectation =
    | { kind: "compiles"; output?: string }
    | { kind: "error"; code?: string; headline?: string }
    | { kind: "panic" };

const failsWith = (message: string): Expectation => ({
    kind: "error",
    code: errorCode(message),
    headline: headline(message),
});

/** The programs of a task, with what a real compiler has to say about each. */
function expectations(task: Task): [label: string, program: string, expectation: Expectation][] {
    switch (task.kind) {
        case "choice": {
            if (!task.code) return [];
            const answer = task.options.find(option => option.correct)?.label;
            const plain = typeof answer === "string" && !isLocalized(answer) ? answer : undefined;
            const result = task.result ?? (task.variant === "output" && plain !== undefined ? "compiles" : undefined);
            if (!result) return [];
            if (result === "error") return [["does not compile", task.code, { kind: "error" }]];
            if (result === "panic") return [["panics", task.code, { kind: "panic" }]];
            return [
                [
                    "compiles" + (task.variant === "output" ? " and prints the answer" : ""),
                    task.code,
                    { kind: "compiles", output: task.variant === "output" ? plain : undefined },
                ],
            ];
        }
        case "lines":
            return [["is rejected as the lesson says", task.code, failsWith(task.error)]];
        case "fix": {
            const out: ReturnType<typeof expectations> = [
                ["is broken as the lesson says", task.code, failsWith(task.error)],
            ];
            task.options.forEach((option, index) => {
                const patched = applyFix(task.code, task.target, option.code);
                if (option.ok) out.push([`option ${index} fixes it`, patched, { kind: "compiles" }]);
                else if (option.message)
                    out.push([`option ${index} fails as shown`, patched, failsWith(option.message)]);
            });
            return out;
        }
        case "arrange": {
            const program = task.lines.join("\n");
            return [["the right order compiles", program, { kind: "compiles", output: task.output }]];
        }
        case "blank": {
            // Every accepted word has to compile, not only the first one.
            const first = task.blanks.map(blank => blank.accept[0] ?? "");
            const out: ReturnType<typeof expectations> = [
                ["the filled program compiles", fillBlanks(task.code, first), { kind: "compiles" }],
            ];
            task.blanks.forEach((blank, gap) =>
                blank.accept.slice(1).forEach(word => {
                    const values = first.map((value, index) => (index === gap ? word : value));
                    out.push([
                        `gap ${gap + 1} also takes ${JSON.stringify(word)}`,
                        fillBlanks(task.code, values),
                        { kind: "compiles" },
                    ]);
                }),
            );
            return out;
        }
    }
}
