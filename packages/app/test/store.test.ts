import { afterEach, describe, expect, it, vi } from "vitest";

import { createProgressStore } from "../src/store";
import { demoApp } from "./fixture";

const now = () => new Date("2026-12-07T10:00:00Z");

describe("createProgressStore", () => {
    it("persists to localStorage and notifies subscribers", () => {
        const store = createProgressStore(demoApp, { now });
        let calls = 0;
        const stop = store.subscribe(() => (calls += 1));
        store.complete("basics-1", 3);
        expect(JSON.parse(localStorage.getItem("demo-mastery-progress")!).levels["basics-1"].stars).toBe(3);
        expect(store.read().levels["basics-1"]?.stars).toBe(3);
        expect(calls).toBe(1);
        // A non-improving replay writes nothing.
        store.complete("basics-1", 2);
        expect(calls).toBe(1);
        stop();
    });

    it("ignores unknown levels and returns the same object while nothing changed", () => {
        const store = createProgressStore(demoApp, { now });
        const before = store.read();
        expect(store.complete("not-a-level", 3)).toBe(before);
        expect(store.read()).toBe(before);
    });

    it("queues results for the account only while signed in and accounts are on", () => {
        const store = createProgressStore(demoApp, { now, accountsEnabled: true });
        store.complete("basics-1", 2);
        expect(store.outbox.size()).toBe(0);
        store.session.write({ token: "t", username: "mika", role: null });
        store.complete("basics-2", 3);
        expect(store.outbox.list()).toEqual([{ id: "basics-2", stars: 3, at: now().toISOString() }]);
    });

    it("gives the account engine a source that merges and a cursor", () => {
        const store = createProgressStore(demoApp, { now });
        store.source.write({ "basics-1": { stars: 3, at: now().toISOString() } });
        expect(store.source.read()).toEqual({ "basics-1": { stars: 3, at: now().toISOString() } });
        expect(store.source.cursor?.()).toBe("basics-2");
        store.reset();
        expect(store.read().levels).toEqual({});
    });

    describe("when the browser refuses storage", () => {
        afterEach(() => vi.restoreAllMocks());

        it("keeps the save for the page when localStorage is blocked", () => {
            // Blocked cookies or a sandboxed frame: reading `window.localStorage` itself throws.
            vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
                throw new DOMException("denied", "SecurityError");
            });
            const store = createProgressStore(demoApp, { now });
            let calls = 0;
            const stop = store.subscribe(() => (calls += 1));
            // The first-visit question must stay answered, or its dialog could never be closed.
            store.setPlacement(null);
            expect(store.read().placement?.tier).toBeNull();
            store.complete("basics-1", 3);
            expect(store.read().levels["basics-1"]?.stars).toBe(3);
            expect(store.source.cursor?.()).toBe("basics-2");
            expect(calls).toBe(2);
            store.reset();
            expect(store.read().levels).toEqual({});
            stop();
        });

        it("keeps a result the full disk would not take, and persists again once it can", () => {
            const store = createProgressStore(demoApp, { now });
            store.complete("basics-1", 2);
            const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
                throw new DOMException("full", "QuotaExceededError");
            });
            store.complete("basics-2", 3);
            expect(Object.keys(store.read().levels)).toEqual(["basics-1", "basics-2"]);
            expect(JSON.parse(localStorage.getItem("demo-mastery-progress")!).levels["basics-2"]).toBeUndefined();

            setItem.mockRestore();
            store.complete("basics-3", 1);
            const saved = JSON.parse(localStorage.getItem("demo-mastery-progress")!).levels;
            expect(Object.keys(saved)).toEqual(["basics-1", "basics-2", "basics-3"]);
        });
    });
});
