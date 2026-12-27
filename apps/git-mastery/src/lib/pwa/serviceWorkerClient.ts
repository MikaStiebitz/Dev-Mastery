import { normaliseBasePath } from "~/config/basePath.js";

/**
 * The page's half of the service-worker lifecycle: where the worker lives, how an update is noticed,
 * whether it is news to the player, how it is applied, and which files the page needs kept. The worker's
 * half is scripts/pwa/sw-template.js; the two meet in three messages (GET_BUILD_ID, SKIP_WAITING,
 * KEEP_FILES) and one event (`controllerchange`).
 *
 * Written against small structural types instead of the DOM classes, so the update flow — the part
 * that can trap a player in a reload loop if it is wrong — is unit-tested with plain EventTargets.
 */

/** The message the worker waits for before an update takes over. Mirrors the worker's handler. */
export const SKIP_WAITING_MESSAGE = { type: "SKIP_WAITING" } as const;

/** If the new worker has not taken over this long after the player asked, reload anyway. */
export const UPDATE_FALLBACK_MS = 4000;

/** Asks a worker which build it came from; it answers on the port sent along with it. */
export const BUILD_ID_REQUEST = { type: "GET_BUILD_ID" } as const;

/** A worker that has not answered by then is treated as unknown, which means "tell the player". */
export const BUILD_ID_TIMEOUT_MS = 3000;

/**
 * The worker script and its scope. Both carry the basePath: a worker registered at `/sw.js` on a
 * project page would sit outside the site and control nothing (or, worse, a neighbour's pages).
 */
export function serviceWorkerUrls(basePath: string): { scriptUrl: string; scope: string } {
    const base = normaliseBasePath(basePath);
    return { scriptUrl: `${base}/sw.js`, scope: `${base}/` };
}

type Listening = Pick<EventTarget, "addEventListener" | "removeEventListener">;

export interface WorkerLike extends Listening {
    readonly state: string;
    postMessage(message: unknown, transfer?: Transferable[]): void;
}

export interface PortLike {
    onmessage: ((event: MessageEvent) => void) | null;
    close(): void;
}

export interface ChannelLike {
    port1: PortLike;
    port2: Transferable;
}

export interface RegistrationLike extends Listening {
    readonly installing: WorkerLike | null;
    readonly waiting: WorkerLike | null;
}

export interface ContainerLike extends Listening {
    /** The worker controlling this page; `null` on a first visit and after a hard reload. */
    readonly controller: object | null;
}

export interface ReadyContainerLike extends ContainerLike {
    /** Resolves once the site has an active worker. */
    readonly ready: Promise<{ readonly active: WorkerLike | null }>;
}

/**
 * Calls `onUpdateReady` when a new version has finished installing next to the one running this page.
 *
 * "Next to the one running this page" is the whole condition: on a first visit nothing controls the
 * page yet, and a worker finishing its install there is the game becoming offline-ready, not an
 * update. A worker already waiting from an earlier visit (the player closed the notice and came back)
 * counts too. Whether the player needs to hear about it is settleUpdate's call. Returns a function that
 * stops watching.
 */
export function watchForUpdates(
    registration: RegistrationLike,
    container: ContainerLike,
    onUpdateReady: (worker: WorkerLike) => void,
): () => void {
    const tracked = new Map<WorkerLike, () => void>();

    const check = (worker: WorkerLike) => {
        if (worker.state === "installed" && container.controller) onUpdateReady(worker);
    };

    const track = (worker: WorkerLike | null) => {
        if (!worker || tracked.has(worker)) return;
        const onStateChange = () => check(worker);
        worker.addEventListener("statechange", onStateChange);
        tracked.set(worker, onStateChange);
        check(worker);
    };

    if (registration.waiting && container.controller) onUpdateReady(registration.waiting);
    track(registration.installing);

    const onUpdateFound = () => track(registration.installing);
    registration.addEventListener("updatefound", onUpdateFound);

    return () => {
        registration.removeEventListener("updatefound", onUpdateFound);
        for (const [worker, listener] of tracked) worker.removeEventListener("statechange", listener);
        tracked.clear();
    };
}

/**
 * Which build a worker came from, or `null` when it does not say within `timeoutMs` (a worker from
 * before this question existed, or one that is busy dying).
 */
export function askBuildId(
    worker: WorkerLike,
    timeoutMs = BUILD_ID_TIMEOUT_MS,
    createChannel: () => ChannelLike = () => new MessageChannel(),
): Promise<string | null> {
    return new Promise(resolve => {
        const channel = createChannel();
        const finish = (buildId: string | null) => {
            clearTimeout(timer);
            channel.port1.onmessage = null;
            channel.port1.close();
            resolve(buildId);
        };
        const timer = setTimeout(() => finish(null), timeoutMs);
        channel.port1.onmessage = event => {
            const data: unknown = event.data;
            const buildId =
                typeof data === "object" && data !== null && "buildId" in data && typeof data.buildId === "string"
                    ? data.buildId
                    : null;
            finish(buildId);
        };
        try {
            worker.postMessage(BUILD_ID_REQUEST, [channel.port2]);
        } catch {
            finish(null);
        }
    });
}

/**
 * Decides what a newly waiting worker means for this page.
 *
 * Pages are loaded network first, so a visit that starts after a deploy already runs the new build,
 * even though the worker that served it is still the old one. The browser then finds the new sw.js,
 * installs it and leaves it waiting, and "update available" would tell the player to reload into the
 * very version in front of them. That is the case this function catches: when the waiting worker
 * belongs to the page's own build, it takes over quietly (no reload, nothing on screen) and the
 * offline copy is up to date again. Only a page from an older build, or a worker that cannot say,
 * is reported.
 *
 * @returns `"activated"` when the worker took over quietly, `"notify"` when the player should be told.
 */
export async function settleUpdate(
    worker: WorkerLike,
    pageBuildId: string,
    ask: (worker: WorkerLike) => Promise<string | null> = askBuildId,
): Promise<"activated" | "notify"> {
    if (!pageBuildId) return "notify";
    const workerBuildId = await ask(worker);
    if (workerBuildId !== pageBuildId) return "notify";
    worker.postMessage(SKIP_WAITING_MESSAGE);
    return "activated";
}

/**
 * Applies a waiting update: asks the new worker to take over and reloads this page exactly once
 * when it has.
 *
 * The reload is tied to this call, never to `controllerchange` in general. A first install also
 * fires `controllerchange` (the new worker claims the open page), and reloading on that would throw
 * away a level the player just started; an unguarded listener is also the classic reload loop. If
 * another tab already applied the update there is nothing waiting, and a plain reload picks up the
 * new version. If the worker never takes over, the fallback reload keeps the button from doing
 * nothing.
 *
 * @returns `false` when an update from an earlier call is already under way.
 */
export function createUpdateApplier(reload: () => void, fallbackMs = UPDATE_FALLBACK_MS) {
    let applying = false;

    return function applyUpdate(registration: RegistrationLike, container: ContainerLike): boolean {
        if (applying) return false;
        applying = true;

        let reloaded = false;
        const reloadOnce = () => {
            if (reloaded) return;
            reloaded = true;
            container.removeEventListener("controllerchange", reloadOnce);
            reload();
        };

        const waiting = registration.waiting;
        if (!waiting) {
            reloadOnce();
            return true;
        }

        container.addEventListener("controllerchange", reloadOnce);
        waiting.postMessage(SKIP_WAITING_MESSAGE);
        setTimeout(reloadOnce, fallbackMs);
        return true;
    };
}

/**
 * The files under `/_next/static/` this page has loaded, from the browser's own record of it. The
 * catalog of the page's language is among them: the one kind of file the worker does not download on
 * its own (it cannot know the language).
 */
export function staticFilesInUse(
    basePath: string,
    origin: string = window.location.origin,
    entries: readonly { readonly name: string }[] = performance.getEntriesByType("resource"),
): string[] {
    const folder = `${origin}${normaliseBasePath(basePath)}/_next/static/`;
    return [...new Set(entries.map(entry => entry.name).filter(name => name.startsWith(folder)))];
}

/**
 * Asks a worker to keep these files for offline use. Resolves to whether it has all of them; a worker
 * from before this message existed never answers, and then this never resolves.
 */
export function keepFiles(
    worker: WorkerLike,
    urls: readonly string[],
    createChannel: () => ChannelLike = () => new MessageChannel(),
): Promise<boolean> {
    return new Promise(resolve => {
        const channel = createChannel();
        channel.port1.onmessage = event => {
            const data: unknown = event.data;
            channel.port1.close();
            resolve(typeof data === "object" && data !== null && "saved" in data && data.saved === true);
        };
        try {
            worker.postMessage({ type: "KEEP_FILES", urls }, [channel.port2]);
        } catch {
            resolve(false);
        }
    });
}

/**
 * Has every worker that becomes responsible for this page keep the files the page runs on: the first
 * one, which activates after the page has loaded them, and each update, which starts with a cache of its
 * own. `onKept` is called when a worker has them all, the moment "works offline" is true for this page.
 * Returns a function that stops it.
 */
export function keepFilesInUse(
    container: ReadyContainerLike,
    filesInUse: () => string[],
    onKept: () => void,
    keep: (worker: WorkerLike, urls: readonly string[]) => Promise<boolean> = keepFiles,
): () => void {
    let stopped = false;
    let asked: WorkerLike | null = null;

    const ask = async () => {
        const { active } = await container.ready;
        // A first install makes the worker ready and then lets it take control: one worker, one question.
        if (stopped || !active || active === asked) return;
        asked = active;
        if ((await keep(active, filesInUse())) && !stopped) onKept();
    };

    void ask();
    container.addEventListener("controllerchange", ask);
    return () => {
        stopped = true;
        container.removeEventListener("controllerchange", ask);
    };
}
