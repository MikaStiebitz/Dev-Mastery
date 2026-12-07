import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ApiResult } from "../src/client";
import {
    createExtrasSync,
    emptyExtras,
    mergeExtras,
    type Extras,
    type ExtrasApp,
    type ExtrasRequest,
    type ExtrasSource,
} from "../src/extras";

const APP: ExtrasApp = {
    id: "sql",
    courses: ["beginner", "sql-advanced"],
    shopItems: ["zebra", "wide"],
    arcadeGames: ["bug-hunt"],
};

/** A device's extras plus the change listeners the engine hooks into. */
function makeSource(initial: Partial<Extras> = {}) {
    let data: Extras = { ...emptyExtras(), ...initial };
    const listeners = new Set<() => void>();
    const writes: Extras[] = [];
    const source: ExtrasSource = {
        read: () => structuredClone(data),
        write(merged) {
            writes.push(merged);
            data = structuredClone(merged);
            for (const listener of listeners) listener();
        },
        subscribe(onChange) {
            listeners.add(onChange);
            return () => listeners.delete(onChange);
        },
    };
    return {
        source,
        writes,
        get: () => data,
        /** The player did something on this device. */
        change(next: Extras) {
            data = next;
            for (const listener of listeners) listener();
        },
    };
}

/** A server that merges, like the Worker's. */
function makeServer(initial: Extras = emptyExtras()) {
    let stored = initial;
    const posts: unknown[] = [];
    const request: ExtrasRequest = vi.fn(async (method, body) => {
        if (method === "POST") {
            posts.push(body);
            stored = mergeExtras(stored, body as Extras, APP);
        }
        return { ok: true, ...stored } as unknown as ApiResult<Record<string, unknown>>;
    });
    return { request, posts, get: () => stored, set: (next: Extras) => (stored = next) };
}

const flush = () => vi.advanceTimersByTimeAsync(2_000);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("createExtrasSync", () => {
    it("does nothing while signed out", async () => {
        const device = makeSource({ shop: { owned: ["zebra"] } });
        const server = makeServer();
        const sync = createExtrasSync({ app: APP, source: device.source, request: server.request });
        const stop = sync.start();
        device.change({ ...device.get(), shop: { owned: ["zebra", "wide"] } });
        await flush();
        expect(server.request).not.toHaveBeenCalled();
        stop();
    });

    it("merges this device and the account on sign-in, in both directions with one request", async () => {
        const device = makeSource({ shop: { owned: ["zebra"] } });
        const server = makeServer({
            ...emptyExtras(),
            shop: { owned: ["wide"] },
            certificates: { kept: ["beginner"], issued: {} },
        });
        const sync = createExtrasSync({ app: APP, source: device.source, request: server.request });
        const stop = sync.start();
        sync.setSignedIn(true);
        await flush();

        expect(server.request).toHaveBeenCalledTimes(1);
        expect(server.get().shop.owned).toEqual(["zebra", "wide"]); // the device's purchase went up
        expect(device.get().shop.owned).toEqual(["zebra", "wide"]); // the account's came down
        expect(device.get().certificates.kept).toEqual(["beginner"]);
        stop();
    });

    it("uploads a later change after the debounce, as one request for a burst", async () => {
        const device = makeSource();
        const server = makeServer();
        const sync = createExtrasSync({ app: APP, source: device.source, request: server.request });
        const stop = sync.start();
        sync.setSignedIn(true);
        await flush();
        expect(server.request).toHaveBeenCalledTimes(1);

        device.change({ ...emptyExtras(), shop: { owned: ["zebra"] } });
        device.change({ ...emptyExtras(), shop: { owned: ["zebra", "wide"] } });
        await vi.advanceTimersByTimeAsync(500);
        expect(server.request).toHaveBeenCalledTimes(1); // still waiting
        await flush();
        expect(server.request).toHaveBeenCalledTimes(2);
        expect(server.get().shop.owned).toEqual(["zebra", "wide"]);
        stop();
    });

    it("does not send again after it adopted what the account had", async () => {
        const device = makeSource();
        const server = makeServer({ ...emptyExtras(), shop: { owned: ["zebra"] } });
        const sync = createExtrasSync({ app: APP, source: device.source, request: server.request });
        const stop = sync.start();
        sync.setSignedIn(true);
        await flush();
        await flush();
        expect(device.writes).toHaveLength(1);
        expect(server.request).toHaveBeenCalledTimes(1); // its own write is not a change to upload
        stop();
    });

    it("never takes anything away from this device", async () => {
        const exam = { passed: true, bestSolved: 4, total: 4, attempts: 1, lastTaskIds: [] };
        const device = makeSource({ exams: { beginner: exam } });
        const empty: ExtrasRequest = vi.fn(
            async () => ({ ok: true, ...emptyExtras() }) as unknown as ApiResult<Record<string, unknown>>,
        );
        const sync = createExtrasSync({ app: APP, source: device.source, request: empty });
        const stop = sync.start();
        sync.setSignedIn(true);
        await flush();
        expect(device.get().exams.beginner).toEqual(exam);
        stop();
    });

    it("retries a retryable failure with backoff, and gives a refused one no retry", async () => {
        const device = makeSource({ shop: { owned: ["zebra"] } });
        const answers: ApiResult<Record<string, unknown>>[] = [
            { ok: false, code: "network_error", status: 0, retryable: true },
            { ok: true, ...emptyExtras() } as unknown as ApiResult<Record<string, unknown>>,
        ];
        const request: ExtrasRequest = vi.fn(async () => answers.shift() ?? answers[0]!);
        const sync = createExtrasSync({ app: APP, source: device.source, request, backoffMs: [3_000] });
        const stop = sync.start();
        sync.setSignedIn(true);
        await vi.advanceTimersByTimeAsync(100);
        expect(request).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(3_000);
        expect(request).toHaveBeenCalledTimes(2);
        stop();

        const refused: ExtrasRequest = vi.fn(async () => ({
            ok: false,
            code: "not_found",
            status: 404,
            retryable: false,
        }));
        const other = createExtrasSync({
            app: APP,
            source: makeSource({ shop: { owned: ["wide"] } }).source,
            request: refused,
        });
        const stop2 = other.start();
        other.setSignedIn(true);
        await vi.advanceTimersByTimeAsync(700_000);
        expect(refused).toHaveBeenCalledTimes(1);
        stop2();
    });

    it("drops an answer that arrives after signing out", async () => {
        const device = makeSource();
        let release: (value: ApiResult<Record<string, unknown>>) => void = () => {};
        const request: ExtrasRequest = vi.fn(
            () => new Promise<ApiResult<Record<string, unknown>>>(resolve => (release = resolve)),
        );
        const sync = createExtrasSync({ app: APP, source: device.source, request });
        const stop = sync.start();
        sync.setSignedIn(true);
        await vi.advanceTimersByTimeAsync(10);
        sync.setSignedIn(false);
        release({ ok: true, ...emptyExtras(), shop: { owned: ["zebra"] } } as unknown as ApiResult<
            Record<string, unknown>
        >);
        await vi.advanceTimersByTimeAsync(10);
        expect(device.writes).toHaveLength(0);
        stop();
    });
});
