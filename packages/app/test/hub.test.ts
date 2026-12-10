import { describe, expect, it, vi } from "vitest";

import { fetchAccountProgress, fuller, lastPlayedApp, readLocalProgress } from "../src/hubProgress";
import { adoptHubSession, createHubSessionStore, resolveHubSession } from "../src/hubSession";
import { appHref, hubHref, LIVE_APPS, MASTERY_APPS, UPCOMING_APPS } from "../src/registry";
import { createSessionStore } from "@mastery/account";

describe("registry", () => {
    it("lists Git, SQL, Terminal, API, Frontend, Python, Rust, Agentic, Math, Robotics and Network as live and the announced apps, without Regex", () => {
        expect(LIVE_APPS.map(app => app.id)).toEqual(["git", "sql", "terminal", "api", "frontend", "python", "rust", "agentic", "math", "robotics", "network"]);
        expect(UPCOMING_APPS.map(app => app.id)).toEqual([]);
        expect(MASTERY_APPS.some(app => app.id === "regex")).toBe(false);
        expect(new Set(MASTERY_APPS.map(app => app.path)).size).toBe(MASTERY_APPS.length);
    });

    it("links home and between apps, staying on the hub when built for it", () => {
        const sql = MASTERY_APPS.find(app => app.id === "sql")!;
        const rust = MASTERY_APPS.find(app => app.id === "rust")!;
        expect(hubHref("")).toBe("https://devmastery.org/");
        expect(hubHref("/")).toBe("/");
        expect(appHref(sql, { hubUrl: "/" })).toBe("/sql/");
        expect(appHref(sql, { hubUrl: "" })).toBe("https://sqlmastery.app/");
        expect(appHref(rust, {})).toBe("https://devmastery.org/rust/");
        expect(appHref(sql, { hubUrl: "/", override: "http://localhost:3001" })).toBe("http://localhost:3001");
    });
});

describe("hub progress", () => {
    it("reads Git's and the level-based saves from this device", () => {
        localStorage.setItem(
            "git-game-progress",
            JSON.stringify({ completedLevels: { Intro: [1, 2, 2] }, coins: 30, lastSavedAt: "2026-12-07T09:00:00Z" }),
        );
        localStorage.setItem(
            "sql-mastery-progress",
            JSON.stringify({ version: 1, levels: { a: { stars: 3, at: "2026-12-08T09:00:00Z" }, b: { stars: 1, at: "2026-12-01T09:00:00Z" } } }),
        );
        const progress = readLocalProgress(localStorage);
        expect(progress.git).toEqual({ levels: 2, points: 30, pointsKind: "coins", at: Date.parse("2026-12-07T09:00:00Z") });
        expect(progress.sql).toMatchObject({ levels: 2, points: 4, pointsKind: "stars" });
        expect(progress.terminal).toBeNull();
        expect(lastPlayedApp(progress)).toBe("sql");
    });

    it("prefers the fuller snapshot", () => {
        const a = { levels: 2, points: 5, pointsKind: "stars" as const, at: 1 };
        const b = { levels: 3, points: 1, pointsKind: "stars" as const, at: 2 };
        expect(fuller(a, b)).toBe(b);
        expect(fuller(null, a)).toBe(a);
    });

    it("fetches every live app's progress from the account", async () => {
        const fetch = vi.fn(async (url: string) => {
            if (url.endsWith("/v1/state")) {
                return new Response(JSON.stringify({ username: "m", state: { completedLevels: { Intro: [1] }, coins: 10 } }));
            }
            return new Response(JSON.stringify({ app: "sql", levels: { a: { stars: 2, at: "2026-12-01T00:00:00Z" } } }));
        });
        const result = await fetchAccountProgress({ baseUrl: "https://api.example/", token: "tok", fetch: fetch as never });
        expect(result.ok).toBe(true);
        expect(result.progress.git?.levels).toBe(1);
        expect(result.progress.sql?.points).toBe(2);
        // The unsummarized saves come along for the hub's detailed overview.
        expect(result.saves.git).toEqual({ completedLevels: { Intro: [1] }, coins: 10 });
        expect(result.saves.sql).toMatchObject({ levels: { a: { stars: 2 } } });
        expect(fetch).toHaveBeenCalledWith("https://api.example/v1/apps/sql/state", expect.anything());
    });

    it("reports an expired session", async () => {
        const fetch = vi.fn(async () => new Response("{}", { status: 401 }));
        const result = await fetchAccountProgress({ baseUrl: "https://api.example", token: "tok", fetch: fetch as never });
        expect(result).toMatchObject({ ok: false, expired: true });
    });
});

describe("hub session", () => {
    it("lets the hub pick up a session made in an app on this origin", () => {
        localStorage.setItem("git-game-token", "gtok");
        localStorage.setItem("git-game-username", "mika");
        const hub = createHubSessionStore();
        expect(resolveHubSession(hub)).toEqual({ token: "gtok", username: "mika", role: null });
        expect(hub.read()?.token).toBe("gtok");
    });

    it("hands the hub's session to an app once, and respects a later sign-out", () => {
        createHubSessionStore().write({ token: "htok", username: "mika", role: "student" });
        const sql = createSessionStore("sql");
        expect(adoptHubSession("sql", sql)).toBe(true);
        expect(sql.read()).toEqual({ token: "htok", username: "mika", role: "student" });
        sql.clear();
        expect(adoptHubSession("sql", sql)).toBe(false);
        // A new sign-in on the hub is offered again.
        createHubSessionStore().write({ token: "htok2", username: "mika", role: "student" });
        expect(adoptHubSession("sql", sql)).toBe(true);
    });

    it("never replaces an app's own session", () => {
        createHubSessionStore().write({ token: "htok", username: "mika", role: null });
        const sql = createSessionStore("sql");
        sql.write({ token: "own", username: "other", role: null });
        expect(adoptHubSession("sql", sql)).toBe(false);
        expect(sql.read()?.token).toBe("own");
    });
});
