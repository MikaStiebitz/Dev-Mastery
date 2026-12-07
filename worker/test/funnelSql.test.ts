import { describe, expect, it, vi } from "vitest";

import { FUNNEL_SCHEMA_VERSION, toDataPoint, validateFunnelBatch, validateFunnelEvent } from "../src/funnelEvents";
import { buildFunnelReport, knownSqlSubjects, parseReportArgs, stepsQuery, totalsQuery } from "../src/funnelReport";
import { SQL_LEVEL_IDS } from "../src/catalogs/sql";
import { handleTelemetry } from "../src/telemetry";
import type { Env } from "../src/types";

/**
 * SQL Mastery's level funnel. It rides on the same endpoint and dataset as Git's, so the rules
 * that matter are: an SQL event names its level by id and only ids the game has are stored, Git's
 * events and data points stay exactly what they were, and the report keeps the two apart.
 */

const sqlEvent = (overrides: Record<string, unknown> = {}) => ({
    app: "sql",
    kind: "start",
    stage: "beginner",
    level: 3,
    levelId: "calculate",
    lang: "de",
    mode: "terminal",
    course: "beginner",
    ...overrides,
});

describe("validating an SQL event", () => {
    it("accepts a known level id and reports it as an SQL event", () => {
        expect(validateFunnelEvent(sqlEvent())).toMatchObject({
            app: "sql",
            stage: "beginner",
            level: 3,
            levelId: "calculate",
        });
    });

    it("takes a course the Worker has no special word for as 'other', like Git does", () => {
        const parsed = validateFunnelEvent(sqlEvent({ course: "sql-advanced", stage: "sql-advanced", level: 2 }));
        expect(parsed).toMatchObject({ course: "other", stage: "sql-advanced" });
    });

    it.each([
        ["an unknown level id", { levelId: "drop-everything" }],
        ["a level id of the wrong shape", { levelId: "Select All" }],
        ["no level id", { levelId: undefined }],
        ["a level id that is not text", { levelId: 7 }],
        ["a place in the course below 1", { level: 0 }],
        ["a place in the course that is no whole number", { level: 2.5 }],
        ["an unknown app", { app: "nosql" }],
        ["an app that is not text", { app: 1 }],
        ["a stage that is not a plain id", { stage: "../x" }],
    ])("refuses %s", (_name, change) => {
        expect(validateFunnelEvent(sqlEvent(change))).toBeNull();
    });

    it("accepts every level id the game has, so a new level is counted as soon as it syncs", () => {
        for (const levelId of SQL_LEVEL_IDS) {
            expect(validateFunnelEvent(sqlEvent({ levelId }))).not.toBeNull();
        }
    });

    it("does not let Git events borrow the SQL fields", () => {
        const git = { kind: "start", stage: "intro", level: 1, lang: "de", mode: "terminal", course: "beginner" };
        expect(validateFunnelEvent({ ...git, levelId: "calculate" })).toBeNull();
        expect(validateFunnelEvent({ ...git, app: "git" })).toMatchObject({ app: "git", levelId: "" });
    });

    it("keeps one bad event from taking a good one down in the same batch", () => {
        const batch = validateFunnelBatch({
            v: FUNNEL_SCHEMA_VERSION,
            events: [sqlEvent(), sqlEvent({ levelId: "nope" })],
        });
        expect(batch).toMatchObject({ dropped: 1 });
        expect(batch?.events).toHaveLength(1);
    });
});

describe("the data point", () => {
    it("is indexed by level id and marks the app in blob7, with the level id in blob8", () => {
        const parsed = validateFunnelEvent(sqlEvent({ kind: "abandon", seconds: 90, commands: 4, failed: 2, step: 1 }));
        expect(toDataPoint(parsed!)).toEqual({
            indexes: ["sql:calculate"],
            blobs: ["abandon", "beginner", "3", "de", "terminal", "beginner", "sql", "calculate"],
            doubles: [90, 4, 2, 0, 1, 0, 0, -1, FUNNEL_SCHEMA_VERSION],
        });
    });

    it("leaves Git's data point exactly as it was: six blobs, no app", () => {
        const parsed = validateFunnelEvent({
            kind: "start",
            stage: "intro",
            level: 1,
            lang: "en",
            mode: "visual",
            course: "beginner",
        });
        expect(toDataPoint(parsed!).blobs).toEqual(["start", "intro", "1", "en", "visual", "beginner"]);
        expect(toDataPoint(parsed!).indexes).toEqual(["intro/1"]);
    });
});

describe("POST /v1/telemetry with an SQL event", () => {
    it("writes the data point for a page on the SQL site", async () => {
        const dataset = { writeDataPoint: vi.fn() };
        const env = {
            ALLOWED_ORIGINS: "https://gitmastery.me,https://sqlmastery.app",
            SESSION_TTL_DAYS: "90",
            LEVEL_FUNNEL: dataset as unknown as AnalyticsEngineDataset,
        } as Env;
        const request = new Request("https://accounts.example/v1/telemetry", {
            method: "POST",
            headers: { Origin: "https://sqlmastery.app", "Content-Type": "text/plain;charset=UTF-8" },
            body: JSON.stringify({ v: FUNNEL_SCHEMA_VERSION, events: [sqlEvent()] }),
        });
        const response = await handleTelemetry(request, env);
        expect(response.status).toBe(204);
        expect(dataset.writeDataPoint).toHaveBeenCalledTimes(1);
        expect(dataset.writeDataPoint.mock.calls[0]![0].indexes).toEqual(["sql:calculate"]);
    });
});

describe("the report", () => {
    it("asks for one app's rows only: SQL by its mark, Git as everything that is not SQL", () => {
        expect(totalsQuery(30, "sql")).toContain("blob7 = 'sql'");
        expect(stepsQuery(30, "sql")).toContain("blob7 = 'sql'");
        expect(totalsQuery(30)).toContain("blob7 != 'sql'");
        expect(stepsQuery(30, "git")).toContain("blob7 != 'sql'");
    });

    it("takes --app, and refuses an app it does not know", () => {
        expect(parseReportArgs(["--app", "sql"])).toMatchObject({ app: "sql" });
        expect(parseReportArgs(["--app=git"])).toMatchObject({ app: "git" });
        expect(parseReportArgs(["--app", "nosql"])).toEqual({ error: expect.stringContaining("--app") });
        expect(parseReportArgs(["--app"])).toEqual({ error: expect.stringContaining("--app") });
    });

    it("lists SQL levels by id, in the game's order, and ranks them like Git's", () => {
        const subjects = knownSqlSubjects(SQL_LEVEL_IDS);
        expect(subjects[0]).toBe("sql:select-all");
        const report = buildFunnelReport(
            [
                {
                    subject: "sql:calculate",
                    kind: "start",
                    events: 40,
                    seconds: 0,
                    failed: 0,
                    supersedes: 0,
                    medianSeconds: 0,
                },
                {
                    subject: "sql:calculate",
                    kind: "abandon",
                    events: 20,
                    seconds: 0,
                    failed: 0,
                    supersedes: 0,
                    medianSeconds: 0,
                },
            ],
            [{ subject: "sql:calculate", kind: "abandon", step: 0, supersededStep: -1, events: 20 }],
            { days: 30, minStarts: 20, knownSubjects: subjects },
        );
        expect(report.ranked[0]).toMatchObject({ subject: "sql:calculate", abandons: 20, abandonRate: 0.5 });
        expect(report.notEnoughData.some(stats => stats.subject === "sql:select-all")).toBe(true);
    });
});
