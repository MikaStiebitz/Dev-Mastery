/**
 * The engine for Node: tests and build-time checks (every level's solution runs here in CI). The
 * browser runs the same harness inside a Web Worker (worker.ts).
 */
import { loadPyodide, type PyodideInterface } from "pyodide";

import { PYTHON_HARNESS } from "./harness";
import type { PythonRunner, RunOutcome } from "./types";

let engine: Promise<{ api: PyodideInterface; run: (request: string) => string }> | undefined;

/** Loads Pyodide once per process. */
export function loadPython() {
    engine ??= (async () => {
        const api = await loadPyodide({ stdout: () => {}, stderr: () => {} });
        api.runPython(PYTHON_HARNESS);
        return { api, run: api.globals.get("_mastery_run") as (request: string) => string };
    })();
    return engine;
}

/** A runner on the process's Pyodide. Runs are stateless, so one instance serves every test. */
export function createNodeRunner(): PythonRunner {
    return async request => {
        const { run } = await loadPython();
        const started = performance.now();
        const outcome = JSON.parse(run(JSON.stringify(request))) as Omit<RunOutcome, "ms">;
        return { ...outcome, ms: performance.now() - started };
    };
}
