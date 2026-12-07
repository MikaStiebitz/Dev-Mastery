/**
 * The page's handle on Python: talks to the Web Worker and makes sure nothing the learner types can
 * freeze the tab.
 *
 * A program that runs past its time budget cannot be interrupted from inside (that would need
 * cross-origin isolation, which a static site on a shared hub cannot ask for), so the worker is
 * terminated and a new one started. Runs are stateless, so nothing is lost but the load time: the
 * Pyodide files come from the browser's cache after the first visit.
 *
 * Timeouts only start once the worker has said it is ready, i.e. Pyodide has loaded: on a slow
 * connection the download alone (about 12 MB the first time) can take longer than any budget, and
 * killing the worker then would only start the download again. Loading has a generous ceiling
 * (loadTimeoutMs), so a download that stalls for good still ends in a clear failure.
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

/** What the engine reports when it killed a program that ran too long. */
export const TIMEOUT_MESSAGE = "timeout";

const defaultWorker = () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

export class PythonWorkerEngine {
    private worker: Worker | null = null;
    private workerReady = false;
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
    version: string | null = null;
    /** Called when the worker starts loading and when it is ready, so the page can show "loading Python". */
    onLoadingChange: ((loading: boolean) => void) | null = null;

    constructor(options: PythonWorkerEngineOptions) {
        this.indexURL = options.indexURL.endsWith("/") ? options.indexURL : `${options.indexURL}/`;
        this.options = {
            createWorker: options.createWorker ?? defaultWorker,
            budgetMs: options.budgetMs ?? 4000,
            loadTimeoutMs: options.loadTimeoutMs ?? 120_000,
        };
    }

    private ensureWorker(): Worker {
        if (this.worker) return this.worker;
        const worker = this.options.createWorker();
        this.workerReady = false;
        this.onLoadingChange?.(true);
        this.clearLoadTimer();
        this.loadTimer = setTimeout(() => {
            if (worker === this.worker && !this.workerReady) this.terminate();
        }, this.options.loadTimeoutMs);
        worker.onmessage = (event: MessageEvent<FromWorker>) => {
            if (worker !== this.worker) return;
            const message = event.data;
            if (message.type === "ready") {
                this.workerReady = true;
                this.clearLoadTimer();
                this.version ??= message.version;
                this.onLoadingChange?.(false);
                for (const [requestId, pending] of this.pending) this.startTimer(requestId, pending);
                return;
            }
            const pending = this.pending.get(message.requestId);
            if (!pending) return;
            this.pending.delete(message.requestId);
            if (pending.timer) clearTimeout(pending.timer);
            pending.resolve(message);
        };
        worker.onerror = event => {
            event.preventDefault?.();
            if (worker === this.worker) this.terminate();
        };
        worker.onmessageerror = () => {
            if (worker === this.worker) this.terminate();
        };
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
            this.terminate();
            pending.resolve({ type: "failed", requestId, error: TIMEOUT_MESSAGE });
        }, this.options.budgetMs);
    }

    private send(request: RunRequest): Promise<FromWorker> {
        const worker = this.ensureWorker();
        const requestId = this.nextRequestId++;
        return new Promise(resolve => {
            const pending: Pending = { resolve };
            this.pending.set(requestId, pending);
            if (this.workerReady) this.startTimer(requestId, pending);
            worker.postMessage({ type: "run", requestId, request } satisfies ToWorker);
        });
    }

    /** Kills the worker. Requests still waiting fail with a timeout; the next run starts a new one. */
    private terminate() {
        this.worker?.terminate();
        this.worker = null;
        this.workerReady = false;
        this.clearLoadTimer();
        this.restarts++;
        this.onLoadingChange?.(false);
        for (const [requestId, pending] of this.pending) {
            if (pending.timer) clearTimeout(pending.timer);
            pending.resolve({ type: "failed", requestId, error: TIMEOUT_MESSAGE });
        }
        this.pending.clear();
    }

    /** Runs one program. Never rejects: a program that does not finish comes back as `timedOut`. */
    readonly run: PythonRunner = request => {
        const task = async (): Promise<RunOutcome> => {
            const started = performance.now();
            const answer = await this.send(request);
            if (answer.type === "outcome") return answer.outcome;
            if (answer.type !== "failed") throw new Error("Unexpected answer from the Python worker.");
            const timedOut = answer.error === TIMEOUT_MESSAGE;
            return {
                ok: false,
                stdout: "",
                timedOut,
                error: timedOut ? undefined : { type: "EngineError", message: answer.error, line: null },
                ms: performance.now() - started,
            };
        };
        const next = this.queue.then(task, task);
        this.queue = next.catch(() => undefined);
        return next;
    };

    /** Starts loading Pyodide without running anything, so the first Run is quick. */
    warmUp() {
        this.ensureWorker();
    }

    dispose() {
        this.worker?.terminate();
        this.worker = null;
        this.workerReady = false;
        this.clearLoadTimer();
        for (const pending of this.pending.values()) if (pending.timer) clearTimeout(pending.timer);
        this.pending.clear();
    }
}
