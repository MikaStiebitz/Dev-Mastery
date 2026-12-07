import { AttemptStore, encodeBatches, LevelFunnel, type FunnelEvent } from "@mastery/account/funnel";
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ALL_LEVELS } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { useLevelFunnel } from "~/lib/useLevelFunnel";

import { validateFunnelBatch } from "../../../../worker/src/funnelEvents";

/**
 * SQL Mastery's level funnel. The browser and the Worker each hold half of its contract, and a drift
 * fails silently (the Worker drops what it does not accept and the beacon never reads the answer),
 * so the real client builds the events here and the real Worker validator judges them.
 */

function playLevel(entry: (typeof ALL_LEVELS)[number]): FunnelEvent[] {
    const events: FunnelEvent[] = [];
    let now = 0;
    const funnel = new LevelFunnel({
        now: () => now,
        isVisible: () => true,
        defer: task => task(),
        emit: event => events.push(event),
        store: new AttemptStore(null),
    });
    funnel.setContext({ app: "sql", lang: "en", mode: "terminal", course: entry.course.id });
    const stage = entry.course.id;
    funnel.beginVisit({
        stage,
        level: entry.number,
        levelId: entry.level.id,
        completedAtStart: false,
        firstUnmetStep: () => 0,
    });
    now += 61_000;
    funnel.noteCommand(stage, entry.number);
    funnel.noteMistake(stage, entry.number);
    funnel.noteHintsOpened();
    funnel.noteReset();
    funnel.checkpoint();
    funnel.complete(2);
    return events;
}

describe("the SQL funnel's wire contract", () => {
    it("is accepted in full by the Worker, for every level of every course", () => {
        for (const entry of ALL_LEVELS) {
            const events = playLevel(entry);
            expect(events.map(event => event.kind)).toEqual(["start", "hint", "reset", "abandon", "complete"]);
            for (const body of encodeBatches(events)) {
                const parsed = validateFunnelBatch(JSON.parse(body));
                expect(parsed, entry.level.id).not.toBeNull();
                expect(parsed?.dropped, entry.level.id).toBe(0);
                expect(parsed?.events[0]).toMatchObject({
                    app: "sql",
                    stage: entry.course.id,
                    level: entry.number,
                    levelId: entry.level.id,
                });
            }
        }
    });
});

// ── The hook ──────────────────────────────────────────────────────────────────

const { funnel } = vi.hoisted(() => ({
    funnel: {
        setContext: vi.fn(),
        beginVisit: vi.fn(),
        endVisit: vi.fn(),
        complete: vi.fn(),
        noteHintsOpened: vi.fn(),
        noteReset: vi.fn(),
        noteCommand: vi.fn(),
        noteMistake: vi.fn(),
    },
}));
vi.mock("~/lib/levelTelemetry", () => ({ FUNNEL_APP: "sql", getLevelFunnel: () => funnel }));

afterEach(() => {
    cleanup();
    localStorage.clear();
    for (const fn of Object.values(funnel)) fn.mockClear();
});

const entry = ALL_LEVELS[2]!;
const wrapper = ({ children }: { children: React.ReactNode }) => <LanguageProvider>{children}</LanguageProvider>;

describe("useLevelFunnel", () => {
    it("begins a visit for the level with its course, place and id, and ends it on leaving", () => {
        const { unmount } = renderHook(
            () => useLevelFunnel({ entry, hintsOpen: false, solvedStars: undefined, step: 0 }),
            { wrapper },
        );
        expect(funnel.setContext).toHaveBeenCalledWith(
            expect.objectContaining({ app: "sql", mode: "terminal", course: entry.course.id }),
        );
        expect(funnel.beginVisit).toHaveBeenCalledWith(
            expect.objectContaining({
                stage: entry.course.id,
                level: entry.number,
                levelId: entry.level.id,
                completedAtStart: false,
            }),
        );
        unmount();
        expect(funnel.endVisit).toHaveBeenCalled();
    });

    it("treats a level that is already cleared as a replay", () => {
        localStorage.setItem(
            "sql-mastery-progress",
            JSON.stringify({ version: 1, levels: { [entry.level.id]: { stars: 3, at: "2026-12-01T00:00:00.000Z" } } }),
        );
        renderHook(() => useLevelFunnel({ entry, hintsOpen: false, solvedStars: undefined, step: 0 }), { wrapper });
        expect(funnel.beginVisit).toHaveBeenCalledWith(expect.objectContaining({ completedAtStart: true }));
    });

    it("reports a clear once, the hints only when the learner opens them, and scripts and resets", () => {
        const { result, rerender } = renderHook(
            (props: { hints: boolean; stars?: 1 | 2 | 3 }) =>
                useLevelFunnel({ entry, hintsOpen: props.hints, solvedStars: props.stars, step: 0 }),
            { wrapper, initialProps: { hints: true } as { hints: boolean; stars?: 1 | 2 | 3 } },
        );
        // Hints that were open on arrival are not the learner reaching for them.
        expect(funnel.noteHintsOpened).not.toHaveBeenCalled();
        rerender({ hints: false });
        rerender({ hints: true });
        expect(funnel.noteHintsOpened).toHaveBeenCalledTimes(1);

        result.current.noteScript(false);
        result.current.noteScript(true);
        expect(funnel.noteCommand).toHaveBeenCalledTimes(2);
        expect(funnel.noteMistake).toHaveBeenCalledTimes(1);
        result.current.noteReset();
        expect(funnel.noteReset).toHaveBeenCalledTimes(1);

        rerender({ hints: true, stars: 3 });
        expect(funnel.complete).toHaveBeenCalledWith(3);
    });
});
