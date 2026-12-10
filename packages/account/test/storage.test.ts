import { afterEach, describe, expect, it, vi } from "vitest";

import { levelsToUpload, mergeEntry, mergeLevels, sameLevels, sanitizeLevels, type LevelEntry } from "../src/levels";
import { createOutbox } from "../src/outbox";
import { passwordProblem, usernameProblem } from "../src/rules";
import { createSessionStore, GIT_LINKED_TOKEN_KEY, sessionKeys } from "../src/session";

const T1 = "2026-01-01T10:00:00.000Z";
const T2 = "2026-01-02T10:00:00.000Z";
const T3 = "2026-01-03T10:00:00.000Z";

describe("level merge", () => {
    it("takes every level from either side, the higher stars and the earlier time", () => {
        const local = { a: { stars: 3, at: T2 }, b: { stars: 1, at: T1 } } as const;
        const server = { b: { stars: 2, at: T3 }, c: { stars: 1, at: T3 } } as const;
        expect(mergeLevels(local, server)).toEqual({
            a: { stars: 3, at: T2 },
            b: { stars: 2, at: T1 },
            c: { stars: 1, at: T3 },
        });
        // Order does not matter.
        expect(mergeLevels(server, local)).toEqual(mergeLevels(local, server));
    });

    it("uploads only what the server lacks or has with fewer stars, oldest first", () => {
        const local = { a: { stars: 3, at: T2 }, b: { stars: 2, at: T1 }, c: { stars: 1, at: T1 } } as const;
        const server = { b: { stars: 3, at: T3 }, c: { stars: 1, at: T3 } } as const;
        expect(levelsToUpload(local, server)).toEqual([{ id: "a", stars: 3, at: T2 }]);
        expect(levelsToUpload({ ...local, d: { stars: 1, at: T1 } }, {}).map(entry => entry.id)).toEqual([
            "b",
            "c",
            "d",
            "a",
        ]);
    });

    it("never uploads an id the Worker would refuse the whole request over", () => {
        const local = { "Bad Id": { stars: 3, at: T1 }, ok: { stars: 1, at: T1 } } as const;
        expect(levelsToUpload(local, {})).toEqual([{ id: "ok", stars: 1, at: T1 }]);
        expect(sanitizeLevels({ ["x".repeat(65)]: { stars: 1, at: T1 }, "a-b": { stars: 1, at: T1 } })).toEqual({
            "a-b": { stars: 1, at: T1 },
        });
    });

    it("compares saves by content", () => {
        expect(sameLevels({ a: { stars: 1, at: T1 } }, { a: { stars: 1, at: T1 } })).toBe(true);
        expect(sameLevels({ a: { stars: 1, at: T1 } }, { a: { stars: 2, at: T1 } })).toBe(false);
        expect(sameLevels({ a: { stars: 1, at: T1 } }, {})).toBe(false);
    });

    it("drops malformed records", () => {
        expect(
            sanitizeLevels({ a: { stars: 2, at: T1 }, b: { stars: 0, at: T1 }, c: null, "": { stars: 1, at: T1 } }),
        ).toEqual({ a: { stars: 2, at: T1 } });
        expect(sanitizeLevels([1, 2])).toEqual({});
        expect(sanitizeLevels("x")).toEqual({});
    });

    it("merges two queued entries for one level", () => {
        expect(mergeEntry({ id: "a", stars: 1, at: T1 }, { id: "a", stars: 3, at: T2 })).toEqual({
            id: "a",
            stars: 3,
            at: T1,
        });
    });
});

describe("outbox", () => {
    const make = (max?: number) =>
        createOutbox<LevelEntry>({ storageKey: "test-outbox", keyOf: entry => entry.id, merge: mergeEntry, max });

    afterEach(() => vi.restoreAllMocks());

    it("keeps one entry per level and merges a replay into it", () => {
        const outbox = make();
        outbox.enqueue({ id: "a", stars: 1, at: T1 });
        outbox.enqueue({ id: "b", stars: 2, at: T2 });
        outbox.enqueue({ id: "a", stars: 3, at: T3 });
        expect(outbox.list()).toEqual([
            { id: "a", stars: 3, at: T1 },
            { id: "b", stars: 2, at: T2 },
        ]);
        // It is localStorage, so another outbox over the same key (another tab) sees the same queue.
        expect(make().size()).toBe(2);
    });

    it("settles exactly what was sent and keeps an entry that improved meanwhile", () => {
        const outbox = make();
        outbox.enqueueAll([
            { id: "a", stars: 1, at: T1 },
            { id: "b", stars: 2, at: T2 },
        ]);
        const sent = outbox.list();
        outbox.enqueue({ id: "a", stars: 2, at: T1 });
        outbox.settle(sent);
        expect(outbox.list()).toEqual([{ id: "a", stars: 2, at: T1 }]);
        outbox.settle(outbox.list());
        expect(outbox.size()).toBe(0);
        expect(localStorage.getItem("test-outbox")).toBeNull();
    });

    it("stops at its ceiling without dropping what it has", () => {
        const outbox = make(2);
        expect(outbox.enqueue({ id: "a", stars: 1, at: T1 })).toBe(true);
        expect(outbox.enqueue({ id: "b", stars: 1, at: T1 })).toBe(true);
        expect(outbox.enqueue({ id: "c", stars: 1, at: T1 })).toBe(false);
        // A known level still merges at the ceiling.
        expect(outbox.enqueue({ id: "a", stars: 3, at: T1 })).toBe(true);
        expect(outbox.list().map(entry => entry.stars)).toEqual([3, 1]);
    });

    it("ignores what is not an entry when told how to recognise one", () => {
        localStorage.setItem("test-outbox", JSON.stringify([{ id: "a", stars: 1, at: T1 }, { id: 4 }, "x"]));
        const outbox = createOutbox<LevelEntry>({
            storageKey: "test-outbox",
            keyOf: entry => entry.id,
            isEntry: (value): value is LevelEntry =>
                typeof value === "object" && value !== null && typeof (value as LevelEntry).id === "string",
        });
        expect(outbox.list()).toEqual([{ id: "a", stars: 1, at: T1 }]);
        localStorage.setItem("test-outbox", "{not json");
        expect(outbox.list()).toEqual([]);
    });

    it("keeps working in memory when storage refuses writes", () => {
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new DOMException("full", "QuotaExceededError");
        });
        const outbox = make();
        outbox.enqueue({ id: "a", stars: 1, at: T1 });
        expect(outbox.list()).toEqual([{ id: "a", stars: 1, at: T1 }]);
        outbox.clear();
        expect(outbox.size()).toBe(0);
    });
});

describe("session", () => {
    it("keeps the per-app key names of older builds", () => {
        expect(sessionKeys("sql")).toEqual({
            token: "sql-mastery-token",
            username: "sql-mastery-username",
            role: "sql-mastery-role",
        });
    });

    it("writes, updates, reads and clears one session shared by every app on the origin", () => {
        const sql = createSessionStore("sql");
        const math = createSessionStore("math");
        expect(sql.read()).toBeNull();
        sql.write({ token: "t", username: "Mika", role: "teacher" });
        expect(localStorage.getItem("dev-mastery-token")).toBe("t");
        expect(math.read()).toEqual({ token: "t", username: "Mika", role: "teacher" });
        math.update({ username: "Mila" });
        expect(sql.read()).toEqual({ token: "t", username: "Mila", role: "teacher" });
        localStorage.setItem("dev-mastery-role", "admin");
        expect(sql.read()?.role).toBeNull();
        math.clear();
        expect(sql.read()).toBeNull();
        expect(localStorage.length).toBe(0);
    });

    it("takes over an older per-app session, this app's own first, and removes the rest", () => {
        localStorage.setItem("math-mastery-token", "mtok");
        localStorage.setItem("math-mastery-username", "other");
        localStorage.setItem("sql-mastery-token", "stok");
        localStorage.setItem("sql-mastery-username", "mika");
        localStorage.setItem("sql-mastery-role", "student");
        localStorage.setItem("sql-mastery-hub-adopted", "htok");
        localStorage.setItem("sql-mastery-progress", "{}");

        expect(createSessionStore("sql").read()).toEqual({ token: "stok", username: "mika", role: "student" });
        expect(createSessionStore("math").read()?.token).toBe("stok");
        expect(localStorage.getItem("math-mastery-token")).toBeNull();
        expect(localStorage.getItem("sql-mastery-token")).toBeNull();
        expect(localStorage.getItem("sql-mastery-hub-adopted")).toBeNull();
        // Only sessions: the save stays where it is.
        expect(localStorage.getItem("sql-mastery-progress")).toBe("{}");
    });

    it("takes over Git Mastery's old session and marks it as already matched with Git's save", () => {
        localStorage.setItem("git-game-token", "gtok");
        localStorage.setItem("git-game-username", "ada");
        expect(createSessionStore("dev").read()).toEqual({ token: "gtok", username: "ada", role: null });
        expect(localStorage.getItem("git-game-token")).toBeNull();
        expect(localStorage.getItem(GIT_LINKED_TOKEN_KEY)).toBe("gtok");
    });

    it("prefers the hub's session over any older per-app one", () => {
        localStorage.setItem("dev-mastery-token", "htok");
        localStorage.setItem("dev-mastery-username", "mika");
        localStorage.setItem("sql-mastery-token", "stok");
        localStorage.setItem("sql-mastery-username", "other");
        expect(createSessionStore("sql").read()?.token).toBe("htok");
    });

    it("does not let an older per-app copy bring the session back after a sign-out", () => {
        const store = createSessionStore("sql");
        store.write({ token: "t", username: "mika", role: null });
        // An old cached build of another app signed in under its own keys.
        localStorage.setItem("math-mastery-token", "old");
        localStorage.setItem("math-mastery-username", "mika");
        localStorage.setItem("git-game-token", "older");
        localStorage.setItem("git-game-username", "mika");
        store.clear();
        expect(store.read()).toBeNull();
        expect(localStorage.length).toBe(0);
    });
});

describe("rules", () => {
    it.each([
        ["", "required"],
        ["  ", "required"],
        ["ab", "too_short"],
        ["a".repeat(21), "too_long"],
        ["mika!", "charset"],
        ["mïka", "charset"],
        ["___", "needs_letter_or_digit"],
        ["mika_42", null],
        [" mika ", null],
    ])("username %j: %s", (name, problem) => {
        expect(usernameProblem(name)).toBe(problem);
    });

    it("checks a new password's length, and only presence for signing in", () => {
        expect(passwordProblem("", "new")).toBe("required");
        expect(passwordProblem("short", "new")).toBe("too_short");
        expect(passwordProblem("x".repeat(257), "new")).toBe("too_long");
        expect(passwordProblem("long enough", "new")).toBeNull();
        expect(passwordProblem("short", "current")).toBeNull();
        expect(passwordProblem("", "current")).toBe("required");
    });
});
