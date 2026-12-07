import { describe, expect, it } from "vitest";

import {
    AttemptStore,
    encodeBatches,
    LevelFunnel,
    MAX_EVENTS_PER_REQUEST,
    MAX_REQUEST_BYTES,
    telemetryAllowed,
    type FunnelEvent,
    type TelemetryEnvironment,
} from "../src/funnel";

/**
 * The shared level funnel, as SQL Mastery uses it. Git Mastery's own copy of the same design has
 * the exhaustive suite (apps/git-mastery/src/test/lib/levelTelemetry.test.ts); this one pins what
 * the SQL side relies on: the app and level id travel with every event, a replay is not tracked,
 * and privacy signals win.
 */

function setup() {
    const events: FunnelEvent[] = [];
    let now = 0;
    const funnel = new LevelFunnel({
        now: () => now,
        isVisible: () => true,
        defer: task => task(),
        emit: event => events.push(event),
        store: new AttemptStore(null),
    });
    funnel.setContext({ app: "sql", lang: "de", mode: "visual", course: "beginner" });
    return { funnel, events, advance: (ms: number) => (now += ms) };
}

const visit = { stage: "beginner", level: 3, levelId: "calculate", completedAtStart: false, firstUnmetStep: () => 0 };

describe("an SQL attempt", () => {
    it("names its app and level id on every event", () => {
        const { funnel, events, advance } = setup();
        funnel.beginVisit(visit);
        advance(30_000);
        funnel.noteCommand("beginner", 3);
        funnel.noteMistake("beginner", 3);
        funnel.noteHintsOpened();
        funnel.noteReset();
        funnel.complete(2);

        expect(events.map(event => event.kind)).toEqual(["start", "hint", "reset", "complete"]);
        for (const event of events) {
            expect(event).toMatchObject({
                app: "sql",
                stage: "beginner",
                level: 3,
                levelId: "calculate",
                lang: "de",
                mode: "visual",
                course: "beginner",
            });
        }
        expect(events[3]).toMatchObject({ stars: 2, commands: 1, failed: 1, seconds: 30 });
    });

    it("sends nothing for a level that was already cleared when the page opened", () => {
        const { funnel, events } = setup();
        funnel.beginVisit({ ...visit, completedAtStart: true });
        funnel.noteCommand("beginner", 3);
        funnel.endVisit();
        expect(events).toEqual([]);
    });

    it("sends no event for Git's shape: events without a level id carry none", () => {
        const { funnel, events } = setup();
        funnel.beginVisit({ stage: "Intro", level: 1, completedAtStart: false, firstUnmetStep: () => 0 });
        expect(events[0]).not.toHaveProperty("levelId");
        expect(events[0]).toMatchObject({ stage: "intro" });
    });

    it("keeps a batch of them within the Worker's limits", () => {
        const { funnel, events } = setup();
        funnel.beginVisit(visit);
        for (let index = 0; index < 60; index++) funnel.noteReset();
        const bodies = encodeBatches([...events, ...events, ...events, ...events, ...events, ...events]);
        for (const body of bodies) {
            expect(new TextEncoder().encode(body).byteLength).toBeLessThanOrEqual(MAX_REQUEST_BYTES);
            expect((JSON.parse(body) as { events: unknown[] }).events.length).toBeLessThanOrEqual(
                MAX_EVENTS_PER_REQUEST,
            );
        }
    });
});

describe("when telemetry may run", () => {
    const production: TelemetryEnvironment = {
        apiUrl: "https://accounts.example",
        production: true,
        hostname: "sqlmastery.app",
        optIn: false,
        globalPrivacyControl: undefined,
        doNotTrack: null,
    };

    it("runs on the production site, for everyone who has not said no", () => {
        expect(telemetryAllowed(production)).toBe(true);
    });

    it("stays off without a Worker, locally, and under any privacy signal, even with the developer flag", () => {
        expect(telemetryAllowed({ ...production, apiUrl: "" })).toBe(false);
        expect(telemetryAllowed({ ...production, hostname: "localhost" })).toBe(false);
        expect(telemetryAllowed({ ...production, production: false })).toBe(false);
        expect(telemetryAllowed({ ...production, globalPrivacyControl: true, optIn: true })).toBe(false);
        expect(telemetryAllowed({ ...production, doNotTrack: "1", optIn: true })).toBe(false);
    });
});
