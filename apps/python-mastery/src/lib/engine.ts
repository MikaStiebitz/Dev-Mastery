"use client";

import { PythonWorkerEngine, type PythonEngineStatus, type PythonRunner } from "@mastery/python-engine";
import { useSyncExternalStore } from "react";

/**
 * The page's one Python engine, started on first use (`usePython`, `getEngine`). Pyodide is served
 * from `<basePath>/pyodide/` (apps/python-mastery/scripts/copy-pyodide.mjs): the worker needs an
 * absolute URL, so it is built from the page's origin.
 */

export interface PythonState {
    /** Python is being loaded right now: the first run of a visit, or a restart after a program was stopped. */
    loading: boolean;
    /** Python had already run on this page and is starting again: nothing is downloaded this time. */
    restarting: boolean;
    /** The last attempt to load Python failed (offline, a broken download). `retryPython()` tries again. */
    failed: boolean;
}

const IDLE: PythonState = { loading: false, restarting: false, failed: false };

let engine: PythonWorkerEngine | undefined;
let state: PythonState = IDLE;
let keptOffline = false;
const listeners = new Set<() => void>();

export function pyodideIndexUrl(): string {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    return new URL(`${basePath}/pyodide/`, window.location.origin).href;
}

/** What the page shows for an engine status. `loadedBefore`: Pyodide had loaded on this page already. */
export function pythonStateFor(status: PythonEngineStatus, loadedBefore: boolean): PythonState {
    return {
        loading: status === "loading",
        restarting: status === "loading" && loadedBefore,
        failed: status === "failed",
    };
}

/**
 * Python is running: ask the service worker to keep its files. On a first visit they are often
 * fetched before the worker controls the page, and then "works offline once Python has loaded" would
 * only come true a visit later (scripts/pwa/sw-template.js, KEEP_PYODIDE). Once per page is enough.
 */
function keepPythonOffline() {
    if (keptOffline || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    keptOffline = true;
    navigator.serviceWorker.ready
        .then(registration => registration.active?.postMessage({ type: "KEEP_PYODIDE" }))
        .catch(() => undefined);
}

export function getEngine(): PythonWorkerEngine {
    if (!engine) {
        const created = new PythonWorkerEngine({ indexURL: pyodideIndexUrl() });
        created.onStatusChange = status => {
            // `version` is set the first time Pyodide loads, so a later load is a restart.
            state = pythonStateFor(status, created.version !== null);
            if (status === "ready") keepPythonOffline();
            for (const listener of listeners) listener();
        };
        engine = created;
    }
    return engine;
}

/** A runner on the shared engine: stable across renders, starts Python the first time it is used. */
export const run: PythonRunner = request => getEngine().run(request);

/** Starts loading Python in the background, so a level opens with the interpreter already warm. */
export function warmUpPython() {
    getEngine().warmUp();
}

/** Tries to load Python again after a failed attempt. */
export function retryPython() {
    getEngine().warmUp();
}

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

/** Where Python stands: loading, restarting, or failed to load (then the page offers a retry). */
export function usePython(): PythonState {
    return useSyncExternalStore(
        subscribe,
        () => state,
        () => IDLE,
    );
}
