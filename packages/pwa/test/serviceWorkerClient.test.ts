import { afterEach, describe, expect, it, vi } from "vitest";
import {
    BUILD_ID_REQUEST,
    BUILD_ID_TIMEOUT_MS,
    SKIP_WAITING_MESSAGE,
    UPDATE_FALLBACK_MS,
    askBuildId,
    createUpdateApplier,
    serviceWorkerUrls,
    settleUpdate,
    watchForUpdates,
    type ChannelLike,
    type ContainerLike,
    type PortLike,
    type RegistrationLike,
    type WorkerLike,
} from "../src/client/serviceWorkerClient";

class FakeWorker extends EventTarget implements WorkerLike {
    readonly messages: unknown[] = [];
    constructor(public state: string) {
        super();
    }
    postMessage(message: unknown) {
        this.messages.push(message);
    }
    moveTo(state: string) {
        this.state = state;
        this.dispatchEvent(new Event("statechange"));
    }
}

class FakeRegistration extends EventTarget implements RegistrationLike {
    installing: FakeWorker | null = null;
    waiting: FakeWorker | null = null;
    startInstall(worker: FakeWorker) {
        this.installing = worker;
        this.dispatchEvent(new Event("updatefound"));
    }
}

class FakeContainer extends EventTarget implements ContainerLike {
    constructor(public controller: object | null) {
        super();
    }
    takeOver(worker: FakeWorker) {
        this.controller = worker;
        this.dispatchEvent(new Event("controllerchange"));
    }
}

describe("serviceWorkerUrls", () => {
    it("registers at the root for a root deployment", () => {
        expect(serviceWorkerUrls("")).toEqual({ scriptUrl: "/sw.js", scope: "/" });
    });

    it("keeps worker and scope inside a project page's basePath", () => {
        expect(serviceWorkerUrls("/preview")).toEqual({ scriptUrl: "/preview/sw.js", scope: "/preview/" });
        expect(serviceWorkerUrls("preview/")).toEqual({ scriptUrl: "/preview/sw.js", scope: "/preview/" });
    });
});

describe("watchForUpdates", () => {
    it("stays quiet on a first visit: the first install is not an update", () => {
        const registration = new FakeRegistration();
        const container = new FakeContainer(null);
        const onUpdate = vi.fn();
        watchForUpdates(registration, container, onUpdate);

        const worker = new FakeWorker("installing");
        registration.startInstall(worker);
        worker.moveTo("installed");
        worker.moveTo("activated");
        expect(onUpdate).not.toHaveBeenCalled();
    });

    it("reports a new version once it has installed next to the running one", () => {
        const registration = new FakeRegistration();
        const container = new FakeContainer(new FakeWorker("activated"));
        const onUpdate = vi.fn();
        watchForUpdates(registration, container, onUpdate);

        const worker = new FakeWorker("installing");
        registration.startInstall(worker);
        expect(onUpdate).not.toHaveBeenCalled();
        worker.moveTo("installed");
        expect(onUpdate).toHaveBeenCalledOnce();
        expect(onUpdate).toHaveBeenCalledWith(worker);
    });

    it("reports an update that was already waiting when the page loaded", () => {
        const registration = new FakeRegistration();
        const waiting = new FakeWorker("installed");
        registration.waiting = waiting;
        const onUpdate = vi.fn();
        watchForUpdates(registration, new FakeContainer(new FakeWorker("activated")), onUpdate);
        expect(onUpdate).toHaveBeenCalledOnce();
        expect(onUpdate).toHaveBeenCalledWith(waiting);
    });

    it("picks up an install that was already running when it started watching", () => {
        const registration = new FakeRegistration();
        const worker = new FakeWorker("installing");
        registration.installing = worker;
        const onUpdate = vi.fn();
        watchForUpdates(registration, new FakeContainer(new FakeWorker("activated")), onUpdate);
        worker.moveTo("installed");
        expect(onUpdate).toHaveBeenCalledOnce();
    });

    it("stops listening when disposed", () => {
        const registration = new FakeRegistration();
        const onUpdate = vi.fn();
        const stop = watchForUpdates(registration, new FakeContainer(new FakeWorker("activated")), onUpdate);
        const worker = new FakeWorker("installing");
        registration.startInstall(worker);
        stop();
        worker.moveTo("installed");
        registration.startInstall(new FakeWorker("installed"));
        expect(onUpdate).not.toHaveBeenCalled();
    });
});

describe("applying an update", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    function waitingUpdate() {
        const registration = new FakeRegistration();
        const waiting = new FakeWorker("installed");
        registration.waiting = waiting;
        const container = new FakeContainer(new FakeWorker("activated"));
        return { registration, waiting, container };
    }

    it("asks the waiting worker to take over and reloads once when it has", () => {
        vi.useFakeTimers();
        const { registration, waiting, container } = waitingUpdate();
        const reload = vi.fn();
        const apply = createUpdateApplier(reload);

        expect(apply(registration, container)).toBe(true);
        expect(waiting.messages).toEqual([SKIP_WAITING_MESSAGE]);
        expect(reload).not.toHaveBeenCalled();

        container.takeOver(waiting);
        expect(reload).toHaveBeenCalledOnce();

        // Neither a second controllerchange nor the fallback timer reloads again.
        container.takeOver(new FakeWorker("activated"));
        vi.advanceTimersByTime(UPDATE_FALLBACK_MS * 2);
        expect(reload).toHaveBeenCalledOnce();
    });

    it("does not reload on a controllerchange nobody asked for", () => {
        const { container } = waitingUpdate();
        const reload = vi.fn();
        createUpdateApplier(reload);
        container.takeOver(new FakeWorker("activated"));
        expect(reload).not.toHaveBeenCalled();
    });

    it("ignores repeated clicks while an update is under way", () => {
        const { registration, waiting, container } = waitingUpdate();
        const reload = vi.fn();
        const apply = createUpdateApplier(reload);
        apply(registration, container);
        expect(apply(registration, container)).toBe(false);
        expect(waiting.messages).toHaveLength(1);
        container.takeOver(waiting);
        expect(reload).toHaveBeenCalledOnce();
    });

    it("just reloads when another tab already applied the update", () => {
        const reload = vi.fn();
        const registration = new FakeRegistration();
        createUpdateApplier(reload)(registration, new FakeContainer(new FakeWorker("activated")));
        expect(reload).toHaveBeenCalledOnce();
    });

    it("reloads anyway if the new worker never takes over", () => {
        vi.useFakeTimers();
        const { registration, container } = waitingUpdate();
        const reload = vi.fn();
        createUpdateApplier(reload)(registration, container);
        vi.advanceTimersByTime(UPDATE_FALLBACK_MS - 1);
        expect(reload).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(reload).toHaveBeenCalledOnce();
    });
});

describe("settling an update", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    /** A channel whose far end is the worker: `answer` plays the worker replying on the port. */
    function fakeChannel() {
        const port1: PortLike & { closed: boolean } = {
            onmessage: null,
            closed: false,
            close() {
                this.closed = true;
            },
        };
        const port2 = {} as Transferable;
        const channel: ChannelLike = { port1, port2 };
        return {
            channel,
            port1,
            port2,
            answer: (data: unknown) => port1.onmessage?.(new MessageEvent("message", { data })),
        };
    }

    it("asks the worker for its build on a port and reads the answer", async () => {
        const { channel, port1, port2, answer } = fakeChannel();
        const worker = new FakeWorker("installed");
        const sent: unknown[][] = [];
        worker.postMessage = (message: unknown, transfer?: unknown[]) => void sent.push([message, transfer]);

        const asked = askBuildId(worker, BUILD_ID_TIMEOUT_MS, () => channel);
        expect(sent).toEqual([[BUILD_ID_REQUEST, [port2]]]);
        answer({ type: "BUILD_ID", buildId: "abc" });
        await expect(asked).resolves.toBe("abc");
        expect(port1.closed).toBe(true);
    });

    it("treats a worker that never answers as unknown", async () => {
        vi.useFakeTimers();
        const { channel } = fakeChannel();
        const asked = askBuildId(new FakeWorker("installed"), BUILD_ID_TIMEOUT_MS, () => channel);
        vi.advanceTimersByTime(BUILD_ID_TIMEOUT_MS);
        await expect(asked).resolves.toBeNull();
    });

    it("treats a garbled answer as unknown", async () => {
        const { channel, answer } = fakeChannel();
        const asked = askBuildId(new FakeWorker("installed"), BUILD_ID_TIMEOUT_MS, () => channel);
        answer({ type: "BUILD_ID", buildId: 42 });
        await expect(asked).resolves.toBeNull();
    });

    it("lets a worker of the page's own build take over quietly", async () => {
        // A fresh visit after a deploy: the page came from the network and is already the new build.
        const worker = new FakeWorker("installed");
        await expect(settleUpdate(worker, "build-2", async () => "build-2")).resolves.toBe("activated");
        expect(worker.messages).toEqual([SKIP_WAITING_MESSAGE]);
    });

    it("reports a worker that is newer than the page", async () => {
        // A tab left open across a deploy: the page is the old build.
        const worker = new FakeWorker("installed");
        await expect(settleUpdate(worker, "build-1", async () => "build-2")).resolves.toBe("notify");
        expect(worker.messages).toEqual([]);
    });

    it("reports when either side cannot say which build it is", async () => {
        const worker = new FakeWorker("installed");
        await expect(settleUpdate(worker, "build-1", async () => null)).resolves.toBe("notify");
        const ask = vi.fn(async () => "");
        await expect(settleUpdate(worker, "", ask)).resolves.toBe("notify");
        expect(ask).not.toHaveBeenCalled();
        expect(worker.messages).toEqual([]);
    });
});
