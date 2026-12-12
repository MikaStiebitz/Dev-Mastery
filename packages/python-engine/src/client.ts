/**
 * The page's handle on Python: talks to the Web Worker and makes sure nothing the learner types can
 * freeze the tab.
 *
 * A program that runs past its time budget cannot be interrupted from inside (that would need
 * cross-origin isolation, which a static site on a shared hub cannot ask for), so the worker is
 * terminated and a new one started at once, so the next run does not wait for it. Runs are
 * stateless, so nothing is lost but the load time: the Pyodide files come from the browser's cache
 * after the first visit.
 *
 * Timeouts only start once the worker has said it is ready, i.e. Pyodide has loaded: on a slow
 * connection the download alone (about 12 MB the first time) can take longer than any budget, and
 * killing the worker then would only start the download again. Loading has a generous ceiling
 * (loadTimeoutMs), so a download that stalls for good still ends in a clear failure.
 *
 * When Pyodide cannot be loaded at all (offline before it was ever cached, a download that broke
 * off), the worker says so, the engine's status becomes "failed" and every waiting run comes back as
 * `unavailable`. The next run, or `warmUp()`, simply tries again with a new worker.
 */
import type { FromWorker, ToWorker } from "./protocol";
import type { PythonRunner, RunOutcome, RunRequest } from "./types";

interface Pending {
    resolve: (message: FromWorker) => void;
    timer?: ReturnType<typeof setTimeout>;
}

export interface PythonWorkerEngineOptions {
    /** Where the Pyodide files are served from: an absolute URL, with or without the trailing slash. */
    indexURL: string;
    /** Starts the worker. Defaults to the package's own worker module. */
    createWorker?: () => Worker;
    /** Time one program may run. Default 4000 ms. */
    budgetMs?: number;
    /** How long a new worker may take to load Pyodide before it is given up. Default 120 s. */
    loadTimeoutMs?: number;
}

/**
 * Where the engine stands: no worker yet ("idle"), a worker loading Pyodide ("loading"), Python
 * ready to run ("ready"), or the last attempt to load it failed ("failed": the next run retries).
 */
export type PythonEngineStatus = "idle" | "loading" | "ready" | "failed";

/** What the engine reports when it killed a program that ran too long. */
export const TIMEOUT_MESSAGE = "timeout";
/** What the engine reports when Pyodide could not be loaded. */
export const UNAVAILABLE_MESSAGE = "unavailable";

const defaultWorker = () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

export class PythonWorkerEngine {
    private worker: Worker | null = null;
    private loadTimer: ReturnType<typeof setTimeout> | undefined;
    private readonly pending = new Map<number, Pending>();
    private nextRequestId = 1;
    /** Serialises runs: one program at a time, so a kill never takes an innocent request with it. */
    private queue: Promise<unknown> = Promise.resolve();
    private readonly indexURL: string;
    private readonly options: Required<Omit<PythonWorkerEngineOptions, "indexURL" | "createWorker">> & {
        createWorker: () => Worker;
    };
    /** How often the worker had to be terminated. Exposed for tests and diagnostics. */
    restarts = 0;
    /** Pyodide's version, once it has loaded at least once: after that a load is a restart, not a download. */
    version: string | null = null;
    status: PythonEngineStatus = "idle";
    /** Called whenever `status` changes, so the page can show "loading Python" or offer a retry. */
    onStatusChange: ((status: PythonEngineStatus) => void) | null = null;

    constructor(options: PythonWorkerEngineOptions) {
        this.indexURL = options.indexURL.endsWith("/") ? options.indexURL : `${options.indexURL}/`;
        this.options = {
            createWorker: options.createWorker ?? defaultWorker,
            budgetMs: options.budgetMs ?? 4000,
            loadTimeoutMs: options.loadTimeoutMs ?? 120_000,
        };
    }

    private setStatus(status: PythonEngineStatus) {
        if (this.status === status) return;
        this.status = status;
        this.onStatusChange?.(status);
    }

    private ensureWorker(): Worker {
        if (this.worker) return this.worker;
        let worker: Worker;
        try {
            worker = this.options.createWorker();
        } catch (error) {
            // No Web Workers here (a very old browser, a blocked script): there is nothing to wait for.
            this.setStatus("failed");
            throw error;
        }
        this.setStatus("loading");
        this.clearLoadTimer();
        this.loadTimer = setTimeout(() => {
            if (worker === this.worker && this.status === "loading") this.stop("failed", UNAVAILABLE_MESSAGE);
        }, this.options.loadTimeoutMs);
        worker.onmessage = (event: MessageEvent<FromWorker>) => {
            if (worker !== this.worker) return;
            const message = event.data;
            if (message.type === "ready") {
                this.clearLoadTimer();
                this.version ??= message.version;
                this.setStatus("ready");
                for (const [requestId, pending] of this.pending) this.startTimer(requestId, pending);
                return;
            }
            if (message.type === "loadFailed") {
                this.stop("failed", UNAVAILABLE_MESSAGE);
                return;
            }
            const pending = this.pending.get(message.requestId);
            if (!pending) return;
            this.pending.delete(message.requestId);
            if (pending.timer) clearTimeout(pending.timer);
            pending.resolve(message);
        };
        // A worker that breaks before Python is up never loaded it (its script is missing, say); one
        // that breaks later died under a program, which is reported like a program that never ended.
        const broken = () => {
            if (worker !== this.worker) return;
            if (this.status === "ready") this.stop("idle", TIMEOUT_MESSAGE);
            else this.stop("failed", UNAVAILABLE_MESSAGE);
        };
        worker.onerror = event => {
            event.preventDefault?.();
            broken();
        };
        worker.onmessageerror = broken;
        this.worker = worker;
        worker.postMessage({ type: "init", indexURL: this.indexURL } satisfies ToWorker);
        return worker;
    }

    private clearLoadTimer() {
        if (this.loadTimer) clearTimeout(this.loadTimer);
        this.loadTimer = undefined;
    }

    private startTimer(requestId: number, pending: Pending) {
        if (pending.timer) return;
        pending.timer = setTimeout(() => {
            this.stop("idle", TIMEOUT_MESSAGE);
            // Start the next worker now: by the time the learner has read "took too long" and fixed
            // the loop, Python is back.
            try {
                this.ensureWorker();
            } catch {
                // Reported by the next run.
            }
        }, this.options.budgetMs);
    }

    private send(request: RunRequest): Promise<FromWorker> {
        const requestId = this.nextRequestId++;
        let worker: Worker;
        try {
            worker = this.ensureWorker();
        } catch {
            return Promise.resolve({ type: "failed", requestId, error: UNAVAILABLE_MESSAGE });
        }
        return new Promise(resolve => {
            const pending: Pending = { resolve };
            this.pending.set(requestId, pending);
            if (this.status === "ready") this.startTimer(requestId, pending);
            worker.postMessage({ type: "run", requestId, request } satisfies ToWorker);
        });
    }

    /** Kills the worker. Requests still waiting fail with `reason`; the next run starts a new one. */
    private stop(status: PythonEngineStatus, reason: string) {
        this.worker?.terminate();
        this.worker = null;
        this.clearLoadTimer();
        this.restarts++;
        const waiting = [...this.pending];
        this.pending.clear();
        this.setStatus(status);
        for (const [requestId, pending] of waiting) {
            if (pending.timer) clearTimeout(pending.timer);
            pending.resolve({ type: "failed", requestId, error: reason });
        }
    }

    /** Runs one program. Never rejects: a program that does not finish comes back as `timedOut`. */
    readonly run: PythonRunner = request => {
        const task = async (): Promise<RunOutcome> => {
            const started = performance.now();
            const answer = await this.send(request);
            if (answer.type === "outcome") return answer.outcome;
            if (answer.type !== "failed") throw new Error("Unexpected answer from the Python worker.");
            const timedOut = answer.error === TIMEOUT_MESSAGE;
            const unavailable = answer.error === UNAVAILABLE_MESSAGE;
            return {
                ok: false,
                stdout: "",
                ...(timedOut ? { timedOut } : {}),
                ...(unavailable ? { unavailable } : {}),
                error: timedOut || unavailable ? undefined : { type: "EngineError", message: answer.error, line: null },
                ms: performance.now() - started,
            };
        };
        const next = this.queue.then(task, task);
        this.queue = next.catch(() => undefined);
        return next;
    };

    /** Starts loading Pyodide without running anything, so the first Run is quick. Also the retry after a failed load. */
    warmUp() {
        try {
            this.ensureWorker();
        } catch {
            // The status says "failed"; a run reports it.
        }
    }

    dispose() {
        this.worker?.terminate();
        this.worker = null;
        this.clearLoadTimer();
        for (const pending of this.pending.values()) if (pending.timer) clearTimeout(pending.timer);
        this.pending.clear();
        this.setStatus("idle");
    }
}
