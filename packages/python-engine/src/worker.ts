/// <reference lib="webworker" />
/**
 * The Web Worker that runs Python for the page. It loads Pyodide from the files the site serves
 * itself (`indexURL`, sent by the page), then answers one run at a time. A program that never ends
 * blocks only this worker; PythonWorkerEngine terminates it as a last resort and starts a new one.
 */
import { PYTHON_HARNESS } from "./harness";
import type { FromWorker, ToWorker } from "./protocol";
import type { RunOutcome } from "./types";

const scope = self as unknown as DedicatedWorkerGlobalScope;

interface PyodideLike {
    version: string;
    runPython(code: string): unknown;
    globals: { get(name: string): ((request: string) => string) & { destroy?: () => void } };
}

const post = (message: FromWorker) => scope.postMessage(message);

let pyodide: Promise<{ api: PyodideLike; run: (request: string) => string }> | undefined;

function load(indexURL: string) {
    pyodide ??= (async () => {
        // The page serves Pyodide from /pyodide/ (apps/python-mastery/scripts/copy-pyodide.mjs). The
        // import is computed at run time on purpose: the bundler must leave it alone.
        const module = (await import(
            /* webpackIgnore: true */ /* turbopackIgnore: true */ `${indexURL}pyodide.mjs`
        )) as {
            loadPyodide(options: { indexURL: string; stdout: () => void; stderr: () => void }): Promise<PyodideLike>;
        };
        const api = await module.loadPyodide({ indexURL, stdout: () => {}, stderr: () => {} });
        api.runPython(PYTHON_HARNESS);
        return { api, run: api.globals.get("_mastery_run") };
    })();
    return pyodide;
}

scope.onmessage = async (event: MessageEvent<ToWorker>) => {
    const message = event.data;
    if (message.type === "init") {
        try {
            const { api } = await load(message.indexURL);
            post({ type: "ready", version: api.version });
        } catch (error) {
            // Offline, or a download that broke off: say so at once, so the page can offer a retry
            // instead of waiting for the engine's load timeout.
            post({ type: "loadFailed", error: error instanceof Error ? error.message : String(error) });
        }
        return;
    }
    const started = performance.now();
    try {
        if (!pyodide) throw new Error("Pyodide was not initialised.");
        const { run } = await pyodide;
        const outcome = JSON.parse(run(JSON.stringify(message.request))) as Omit<RunOutcome, "ms">;
        post({
            type: "outcome",
            requestId: message.requestId,
            outcome: { ...outcome, ms: performance.now() - started },
        });
    } catch (error) {
        post({
            type: "failed",
            requestId: message.requestId,
            error: error instanceof Error ? error.message : String(error),
        });
    }
};
