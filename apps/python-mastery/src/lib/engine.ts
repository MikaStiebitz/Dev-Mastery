"use client";

import { PythonWorkerEngine, type PythonRunner } from "@mastery/python-engine";
import { useSyncExternalStore } from "react";

/**
 * The page's one Python engine, started on first use (`useEngine`, `getEngine`). Pyodide is served
 * from `<basePath>/pyodide/` (apps/python-mastery/scripts/copy-pyodide.mjs): the worker needs an
 * absolute URL, so it is built from the page's origin.
 */

let engine: PythonWorkerEngine | undefined;
let loading = false;
const listeners = new Set<() => void>();

export function pyodideIndexUrl(): string {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    return new URL(`${basePath}/pyodide/`, window.location.origin).href;
}

export function getEngine(): PythonWorkerEngine {
    if (!engine) {
        engine = new PythonWorkerEngine({ indexURL: pyodideIndexUrl() });
        engine.onLoadingChange = value => {
            loading = value;
            for (const listener of listeners) listener();
        };
    }
    return engine;
}

/** A runner on the shared engine: stable across renders, starts Python the first time it is used. */
export const run: PythonRunner = request => getEngine().run(request);

/** Starts loading Python in the background, so a level opens with the interpreter already warm. */
export function warmUpPython() {
    getEngine().warmUp();
}

/** Whether Python is being loaded right now (the first run of a visit, or after a restart). */
export function usePythonLoading(): boolean {
    return useSyncExternalStore(
        listener => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        () => loading,
        () => false,
    );
}
