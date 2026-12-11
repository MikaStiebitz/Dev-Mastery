import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PythonWorkerEngine, type PythonEngineStatus } from "../src/client";
import type { FromWorker, ToWorker } from "../src/protocol";

/** A worker the test plays: it records what the engine posts and answers when the test says so. */
class FakeWorker {
    onmessage: ((event: MessageEvent<FromWorker>) => void) | null = null;
    onerror: ((event: ErrorEvent) => void) | null = null;
    onmessageerror: (() => void) | null = null;
    readonly posted: ToWorker[] = [];
    terminated = false;

    postMessage(message: ToWorker) {
        this.posted.push(message);
    }

    terminate() {
        this.terminated = true;
    }

    answer(message: FromWorker) {
        this.onmessage?.({ data: message } as MessageEvent<FromWorker>);
    }

    lastRunId(): number {
        const run = [...this.posted].reverse().find(message => message.type === "run");
        if (!run || run.type !== "run") throw new Error("no run was posted");
        return run.requestId;
    }
}

function setUp(options: { budgetMs?: number; loadTimeoutMs?: number } = {}) {
    const workers: FakeWorker[] = [];
    const statuses: PythonEngineStatus[] = [];
    const engine = new PythonWorkerEngine({
        indexURL: "https://example.test/pyodide",
        createWorker: () => {
            const worker = new FakeWorker();
            workers.push(worker);
            return worker as unknown as Worker;
        },
        ...options,
    });
    engine.onStatusChange = status => statuses.push(status);
    return { engine, workers, statuses };
}

const flush = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("the page's Python engine", () => {
    it("loads on warm-up and tells the worker where Pyodide is", () => {
        const { engine, workers, statuses } = setUp();
        engine.warmUp();
        expect(workers[0]?.posted).toEqual([{ type: "init", indexURL: "https://example.test/pyodide/" }]);
        workers[0]!.answer({ type: "ready", version: "0.29.5" });
        expect(statuses).toEqual(["loading", "ready"]);
        expect(engine.version).toBe("0.29.5");
    });

    it("returns the worker's outcome for a run", async () => {
        const { engine, workers } = setUp();
        const result = engine.run({ code: "print(1)" });
        await flush();
        workers[0]!.answer({ type: "ready", version: "0.29.5" });
        workers[0]!.answer({
            type: "outcome",
            requestId: workers[0]!.lastRunId(),
            outcome: { ok: true, stdout: "1\n", ms: 1 },
        });
        expect(await result).toMatchObject({ ok: true, stdout: "1\n" });
    });

    it("reports a failed load at once, as unavailable and not as an endless loop", async () => {
        const { engine, workers, statuses } = setUp();
        const result = engine.run({ code: "print(1)" });
        await flush();
        workers[0]!.answer({ type: "loadFailed", error: "Failed to fetch" });
        const outcome = await result;
        expect(outcome).toMatchObject({ ok: false, unavailable: true });
        expect(outcome.timedOut).toBeUndefined();
        expect(outcome.error).toBeUndefined();
        expect(workers[0]!.terminated).toBe(true);
        expect(statuses).toEqual(["loading", "failed"]);
    });

    it("tries again with a new worker after a failed load", async () => {
        const { engine, workers, statuses } = setUp();
        engine.warmUp();
        workers[0]!.answer({ type: "loadFailed", error: "offline" });
        expect(engine.status).toBe("failed");

        engine.warmUp();
        expect(workers).toHaveLength(2);
        workers[1]!.answer({ type: "ready", version: "0.29.5" });
        expect(statuses).toEqual(["loading", "failed", "loading", "ready"]);
    });

    it("gives up on a load that never finishes and says Python is unavailable", async () => {
        const { engine, workers } = setUp({ loadTimeoutMs: 1000 });
        const result = engine.run({ code: "print(1)" });
        await vi.advanceTimersByTimeAsync(1000);
        expect(await result).toMatchObject({ unavailable: true });
        expect(engine.status).toBe("failed");
        expect(workers[0]!.terminated).toBe(true);
    });

    it("treats a worker that breaks while loading as a failed load", async () => {
        const { engine, workers } = setUp();
        const result = engine.run({ code: "print(1)" });
        await flush();
        workers[0]!.onerror?.({ preventDefault: () => undefined } as ErrorEvent);
        expect(await result).toMatchObject({ unavailable: true });
        expect(engine.status).toBe("failed");
    });

    it("does not start the time budget before Python has loaded", async () => {
        const { engine, workers } = setUp({ budgetMs: 100 });
        const result = engine.run({ code: "print(1)" });
        await vi.advanceTimersByTimeAsync(5000);
        expect(workers[0]!.terminated).toBe(false);
        workers[0]!.answer({ type: "ready", version: "0.29.5" });
        workers[0]!.answer({
            type: "outcome",
            requestId: workers[0]!.lastRunId(),
            outcome: { ok: true, stdout: "", ms: 1 },
        });
        expect(await result).toMatchObject({ ok: true });
    });

    it("stops a program that runs past its budget and starts the next worker right away", async () => {
        const { engine, workers, statuses } = setUp({ budgetMs: 100 });
        engine.warmUp();
        workers[0]!.answer({ type: "ready", version: "0.29.5" });
        const result = engine.run({ code: "while True: pass" });
        await vi.advanceTimersByTimeAsync(100);
        const outcome = await result;
        expect(outcome).toMatchObject({ ok: false, timedOut: true });
        expect(outcome.unavailable).toBeUndefined();
        expect(workers[0]!.terminated).toBe(true);
        expect(workers).toHaveLength(2);
        expect(statuses).toEqual(["loading", "ready", "idle", "loading"]);
        expect(engine.restarts).toBe(1);
    });

    it("runs one program at a time", async () => {
        const { engine, workers } = setUp();
        engine.warmUp();
        workers[0]!.answer({ type: "ready", version: "0.29.5" });
        const first = engine.run({ code: "a" });
        const second = engine.run({ code: "b" });
        await flush();
        expect(workers[0]!.posted.filter(message => message.type === "run")).toHaveLength(1);
        workers[0]!.answer({
            type: "outcome",
            requestId: workers[0]!.lastRunId(),
            outcome: { ok: true, stdout: "a", ms: 1 },
        });
        await first;
        await flush();
        expect(workers[0]!.posted.filter(message => message.type === "run")).toHaveLength(2);
        workers[0]!.answer({
            type: "outcome",
            requestId: workers[0]!.lastRunId(),
            outcome: { ok: true, stdout: "b", ms: 1 },
        });
        expect((await second).stdout).toBe("b");
    });
});
