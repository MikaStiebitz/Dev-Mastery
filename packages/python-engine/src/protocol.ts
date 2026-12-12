/** Messages between the page (PythonWorkerEngine) and the Web Worker that owns Pyodide. */
import type { RunOutcome, RunRequest } from "./types";

export type ToWorker =
    /** First message: where the Pyodide files are served from (an absolute URL ending in "/"). */
    { type: "init"; indexURL: string } | { type: "run"; requestId: number; request: RunRequest };

export type FromWorker =
    /** Sent once, unprompted, when Pyodide has loaded: from then on the worker answers promptly. */
    | { type: "ready"; version: string }
    /** Sent instead of "ready" when Pyodide could not be loaded (offline, a failed download). The worker is of no use after it. */
    | { type: "loadFailed"; error: string }
    | { type: "outcome"; requestId: number; outcome: RunOutcome }
    | { type: "failed"; requestId: number; error: string };
