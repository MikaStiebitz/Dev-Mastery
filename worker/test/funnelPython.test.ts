import { describe, expect, it } from "vitest";

import { PYTHON_LEVEL_IDS } from "../src/catalogs/python";
import { SQL_LEVEL_IDS } from "../src/catalogs/sql";
import { toDataPoint, validateFunnelEvent } from "../src/funnelEvents";
import { knownIdSubjects, parseReportArgs, stepsQuery, totalsQuery } from "../src/funnelReport";

/** Python Mastery's level funnel: same endpoint and dataset as SQL's, told apart by blob7. */

const pythonEvent = (overrides: Record<string, unknown> = {}) => ({
    app: "python",
    kind: "start",
    stage: "beginner",
    level: 2,
    levelId: "variables",
    lang: "en",
    mode: "terminal",
    course: "beginner",
    ...overrides,
});

describe("Python's funnel events", () => {
    it("accepts a Python level id and stores it under the python mark", () => {
        const event = validateFunnelEvent(pythonEvent());
        expect(event).toMatchObject({ app: "python", levelId: "variables" });
        const point = toDataPoint(event!);
        expect(point.indexes).toEqual(["python:variables"]);
        expect(point.blobs.slice(6)).toEqual(["python", "variables"]);
    });

    it("accepts every level the course has", () => {
        for (const levelId of PYTHON_LEVEL_IDS) expect(validateFunnelEvent(pythonEvent({ levelId }))).not.toBeNull();
    });

    it("refuses another app's level id, and a Python id sent as SQL", () => {
        const sqlOnly = SQL_LEVEL_IDS.find(id => !PYTHON_LEVEL_IDS.includes(id))!;
        expect(validateFunnelEvent(pythonEvent({ levelId: sqlOnly }))).toBeNull();
        expect(validateFunnelEvent(pythonEvent({ app: "sql" }))).toBeNull();
    });
});

describe("the report", () => {
    it("asks for Python's rows by their mark and keeps them out of Git's and SQL's", () => {
        expect(totalsQuery(30, "python")).toContain("blob7 = 'python'");
        expect(stepsQuery(30, "python")).toContain("blob7 = 'python'");
        expect(totalsQuery(30, "git")).toContain("blob7 != 'python'");
        expect(parseReportArgs(["--app", "python"])).toMatchObject({ app: "python" });
    });

    it("lists Python levels as python:level-id in course order", () => {
        const subjects = knownIdSubjects("python", PYTHON_LEVEL_IDS);
        expect(subjects[0]).toBe(`python:${PYTHON_LEVEL_IDS[0]}`);
        expect(subjects).toHaveLength(PYTHON_LEVEL_IDS.length);
    });
});
