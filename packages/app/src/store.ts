import {
    createOutbox,
    createSessionStore,
    isLevelEntry,
    mergeEntry,
    pickStats,
    type LevelEntry,
    type LevelMap,
    type LevelProgressSource,
    type LevelStats,
    type Outbox,
    type SessionStore,
} from "@mastery/account";
import { useSyncExternalStore } from "react";

import type { MasteryApp, Tier } from "./defineApp";
import {
    continueLevel,
    EMPTY_PROGRESS,
    parseProgress,
    withCompletion,
    withCourseOpened,
    withExamResult,
    withPlacement,
    type AppProgress,
    type Stars,
} from "./progress";

/**
 * Where an app's progress lives: localStorage first, always. Gameplay writes here synchronously and
 * never waits for the network; while signed in, each new or improved result is also queued in the
 * outbox, which `@mastery/account`'s engine uploads on its own schedule (`<AuthProvider>` gets
 * `store.source` and `store.outbox`).
 *
 * One store per app, created once at module level:
 *
 *     export const progressStore = createProgressStore(terminalApp);
 */

export interface ProgressStore {
    readonly app: MasteryApp;
    read(): AppProgress;
    /** Every change: this tab's own writes and other tabs' (the storage event). Returns an unsubscribe. */
    subscribe(listener: () => void): () => void;

    complete(levelId: string, stars: Stars, stats?: LevelStats): AppProgress;
    openCourse(courseId: string): AppProgress;
    /** Records the first-visit answer; `quiz` is the score when it came from the one-minute quiz. */
    setPlacement(tier: Tier | null, quiz?: { correct: number; total: number }): AppProgress;
    recordExam(courseId: string, percent: number): AppProgress;
    /** Forget everything on this device. The account keeps its copy unless the app resets that too. */
    reset(): void;

    /** What `<AuthProvider progress={...}>` needs. */
    readonly source: LevelProgressSource;
    /** What `<AuthProvider outbox={...}>` needs. */
    readonly outbox: Outbox<LevelEntry>;
    readonly session: SessionStore;
}

export interface ProgressStoreOptions {
    /** Whether this build has accounts at all (`NEXT_PUBLIC_ACCOUNT_API_URL` set). Queues nothing without. */
    accountsEnabled?: boolean;
    /** Injected in tests. */
    now?: () => Date;
}

function storage(): Storage | null {
    try {
        return typeof window === "undefined" ? null : window.localStorage;
    } catch {
        return null;
    }
}

export function createProgressStore(app: MasteryApp, options: ProgressStoreOptions = {}): ProgressStore {
    const key = app.storageKeys.progress;
    const changeEvent = `${key}-change`;
    const now = options.now ?? (() => new Date());
    const accountApp = app.accountApp;

    const outbox = createOutbox<LevelEntry>({
        storageKey: app.storageKeys.outbox,
        keyOf: entry => entry.id,
        merge: mergeEntry,
        isEntry: isLevelEntry,
    });
    // An app without account sync still gets a session store; it is simply never written.
    const session = createSessionStore(accountApp ?? app.id);

    // Parsing on every read would hand React a new object each time; the raw string is the cache key.
    let cachedRaw: string | null | undefined;
    let cached: AppProgress = EMPTY_PROGRESS;
    // Used only while localStorage refuses (blocked cookies, a sandboxed frame, a full disk): the save
    // then lasts as long as the page, like the outbox. Without it a write would vanish at once, and the
    // first-visit question could never be answered or closed.
    let memory: string | null = null;

    function read(): AppProgress {
        let raw: string | null = memory;
        if (raw === null) {
            try {
                raw = storage()?.getItem(key) ?? null;
            } catch {
                raw = null;
            }
        }
        if (raw !== cachedRaw) {
            cachedRaw = raw;
            cached = parseProgress(raw);
        }
        return cached;
    }

    function write(next: AppProgress): AppProgress {
        const raw = JSON.stringify(next);
        try {
            const store = storage();
            if (!store) throw new Error("no storage");
            store.setItem(key, raw);
            memory = null;
        } catch {
            // Storage full or blocked: this session still plays, it just does not persist.
            memory = raw;
        }
        cachedRaw = undefined;
        if (typeof window !== "undefined") window.dispatchEvent(new Event(changeEvent));
        return read();
    }

    function update(change: (progress: AppProgress) => AppProgress): AppProgress {
        const before = read();
        const after = change(before);
        return after === before ? before : write(after);
    }

    function queue(levelId: string, progress: AppProgress) {
        const record = progress.levels[levelId];
        if (!record || !options.accountsEnabled || !accountApp || !session.read()) return;
        outbox.enqueue({ id: levelId, stars: record.stars, at: record.at, ...pickStats(record) });
    }

    function subscribe(listener: () => void): () => void {
        if (typeof window === "undefined") return () => {};
        const onStorage = (event: StorageEvent) => {
            if (event.key === null || event.key === key) listener();
        };
        window.addEventListener(changeEvent, listener);
        window.addEventListener("storage", onStorage);
        return () => {
            window.removeEventListener(changeEvent, listener);
            window.removeEventListener("storage", onStorage);
        };
    }

    const source: LevelProgressSource = {
        read: () => read().levels,
        write: (levels: LevelMap) => void update(progress => ({ ...progress, levels })),
        subscribe,
        cursor: () => continueLevel(app, read())?.level.id ?? null,
    };

    return {
        app,
        read,
        subscribe,
        complete(levelId, stars, stats) {
            if (!app.findLevel(levelId)) return read();
            const before = read();
            const after = update(progress => withCompletion(progress, levelId, stars, now(), stats));
            if (after !== before) queue(levelId, after);
            return after;
        },
        openCourse: courseId => update(progress => withCourseOpened(progress, courseId)),
        setPlacement: (tier, quiz) => update(progress => withPlacement(progress, tier, now(), quiz)),
        recordExam: (courseId, percent) => update(progress => withExamResult(progress, courseId, percent, now())),
        reset() {
            write(EMPTY_PROGRESS);
            outbox.clear();
        },
        source,
        outbox,
        session,
    };
}

/**
 * The store's progress in a component. The server render and the first client render see an empty
 * save, so a static export hydrates without a mismatch; the real save follows right after.
 */
export function useAppProgress(store: ProgressStore): AppProgress {
    return useSyncExternalStore(store.subscribe, store.read, () => EMPTY_PROGRESS);
}
