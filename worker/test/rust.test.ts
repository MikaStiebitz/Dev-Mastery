import { describe, expect, it } from "vitest";

import { findApp, findClassApp } from "../src/apps";
import { RUST_COURSES, RUST_LEVEL_IDS } from "../src/catalogs/rust";
import { SQL_LEVEL_IDS } from "../src/catalogs/sql";
import { findExtrasApp } from "../src/extras";
import { toDataPoint, validateFunnelEvent } from "../src/funnelEvents";
import { knownIdSubjects, parseReportArgs, stepsQuery, totalsQuery } from "../src/funnelReport";

/** Rust Mastery on the Worker: its progress catalog, its exam courses and its place in the funnel. */

const rustEvent = (overrides: Record<string, unknown> = {}) => ({
    app: "rust",
    kind: "start",
    stage: "beginner",
    level: 2,
    levelId: "variables",
    lang: "en",
    mode: "visual",
    course: "beginner",
    ...overrides,
});

describe("the Rust catalog", () => {
    it("is a registered app with its whole catalog, and accepts its level ids in a class", () => {
        const rust = findApp("rust")!;
        expect(rust.id).toBe("rust");
        expect([...rust.levelIds]).toEqual([...RUST_LEVEL_IDS]);
        expect(findClassApp("rust")?.isKnownLevel("ownership-move")).toBe(true);
        expect(findClassApp("rust")?.isKnownLevel("select-all")).toBe(false);
        expect(new Set(RUST_LEVEL_IDS).size).toBe(RUST_LEVEL_IDS.length);
        for (const id of RUST_LEVEL_IDS) expect(SQL_LEVEL_IDS).not.toContain(id);
        expect(Object.keys(RUST_COURSES)).toEqual(["beginner", "advanced", "pro"]);
    });

    it("has the three exam courses and neither shop nor arcade", () => {
        const extras = findExtrasApp("rust");
        expect(extras).not.toBeNull();
        expect([...extras!.courses]).toEqual(["beginner", "advanced", "pro"]);
        expect(extras!.shopItems.size).toBe(0);
        expect(extras!.arcadeGames.size).toBe(0);
    });
});

describe("Rust's funnel events", () => {
    it("accepts a Rust level id and stores it under the rust mark", () => {
        const event = validateFunnelEvent(rustEvent());
        expect(event).toMatchObject({ app: "rust", levelId: "variables" });
        const point = toDataPoint(event!);
        expect(point.indexes).toEqual(["rust:variables"]);
        expect(point.blobs.slice(6)).toEqual(["rust", "variables"]);
    });

    it("accepts every level the course has and refuses a level of another app", () => {
        for (const levelId of RUST_LEVEL_IDS) expect(validateFunnelEvent(rustEvent({ levelId }))).not.toBeNull();
        const sqlOnly = SQL_LEVEL_IDS.find(id => !RUST_LEVEL_IDS.includes(id))!;
        expect(validateFunnelEvent(rustEvent({ levelId: sqlOnly }))).toBeNull();
        expect(validateFunnelEvent(rustEvent({ app: "sql" }))).toBeNull();
    });
});

describe("the report for Rust", () => {
    it("asks for Rust's rows by their mark and keeps them out of Git's", () => {
        expect(totalsQuery(30, "rust")).toContain("blob7 = 'rust'");
        expect(stepsQuery(30, "rust")).toContain("blob7 = 'rust'");
        expect(totalsQuery(30, "git")).toContain("blob7 != 'rust'");
        expect(parseReportArgs(["--app", "rust"])).toMatchObject({ app: "rust" });
    });

    it("lists Rust levels as rust:level-id in course order", () => {
        const subjects = knownIdSubjects("rust", RUST_LEVEL_IDS);
        expect(subjects[0]).toBe("rust:hello-cargo");
        expect(subjects).toHaveLength(RUST_LEVEL_IDS.length);
    });
});
