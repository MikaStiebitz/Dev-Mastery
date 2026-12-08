import { describe, expect, it } from "vitest";

import { CATALOG } from "~/lib/catalog.generated";
import { buildOverview, dayKey, readDeviceSaves, readExtras, streakOf } from "~/lib/overview";

const NOW = new Date(2026, 11, 9, 15, 0).getTime();
const at = (month: number, day: number, hour = 12) => new Date(2026, month - 1, day, hour).toISOString();

const sqlLevels = (course: string) => CATALOG.sql!.courses.find(c => c.id === course)!.levels;
const levelSave = (ids: readonly string[], stars = 3, when = at(12, 8), exams?: object) => ({
    version: 1,
    levels: Object.fromEntries(ids.map(id => [id, { stars, at: when }])),
    ...(exams ? { exams } : {}),
});

describe("the overview's totals", () => {
    it("counts against every level that exists, per tier, and says 100 only for everything", () => {
        const beginner = sqlLevels("beginner");
        const overview = buildOverview({ device: { sql: levelSave(beginner.slice(0, 6), 2) }, now: NOW });
        const sql = overview.apps.find(app => app.id === "sql")!;
        expect(sql.done).toBe(6);
        expect(sql.total).toBe(CATALOG.sql!.courses.reduce((sum, c) => sum + c.levels.length, 0));
        expect(sql.stars).toBe(12);
        expect(sql.tiers.map(tier => [tier.tier, tier.done])).toEqual([
            ["beginner", 6],
            ["advanced", 0],
            ["pro", 0],
        ]);
        expect(sql.tiers[0]!.total).toBe(beginner.length);
        expect(overview.done).toBe(6);
        expect(overview.appsStarted).toBe(1);

        const everything = buildOverview({
            device: { sql: levelSave(CATALOG.sql!.courses.flatMap(c => c.levels)) },
            now: NOW,
        });
        expect(everything.apps.find(app => app.id === "sql")!.percent).toBe(100);
        const almost = buildOverview({
            device: { sql: levelSave(CATALOG.sql!.courses.flatMap(c => c.levels).slice(1)) },
            now: NOW,
        });
        expect(almost.apps.find(app => app.id === "sql")!.percent).toBe(98);
    });

    it("ignores saved levels the catalog does not know and survives malformed saves", () => {
        const overview = buildOverview({
            device: {
                sql: levelSave(["nope", sqlLevels("beginner")[0]!]),
                rust: "garbage",
                git: [],
                api: { version: 1 },
            },
            now: NOW,
        });
        expect(overview.apps.find(app => app.id === "sql")!.done).toBe(1);
        expect(overview.done).toBe(1);
    });

    it("reads Git's capitalised stages and coins, and its exam results", () => {
        const overview = buildOverview({
            device: {
                git: {
                    completedLevels: { Intro: [1, 2, 2, 3], TeamWork: [1] },
                    coins: 90.9,
                    lastSavedAt: at(12, 7),
                    examResults: { beginner: { passed: true, passedAt: at(12, 6), bestSolved: 8, total: 10 } },
                },
            },
            now: NOW,
        });
        const git = overview.apps.find(app => app.id === "git")!;
        expect(git.done).toBe(4);
        expect(git.coins).toBe(90);
        expect(git.tiers.find(t => t.tier === "advanced")!.done).toBe(1);
        expect(git.tiers.find(t => t.tier === "beginner")).toMatchObject({
            examPercent: 80,
            examsPassed: 1,
            certificates: 0,
        });
        expect(git.lastAt).toBe(Date.parse(at(12, 7)));
    });
});

describe("exams and certificates", () => {
    it("needs every level of the course and a passed exam", () => {
        const beginner = CATALOG.rust!.courses.find(c => c.id === "beginner")!;
        const all = beginner.levels;
        const passed = buildOverview({
            device: { rust: levelSave(all, 3, at(12, 8), { beginner: { percent: 85, at: at(12, 8) } }) },
            now: NOW,
        }).apps.find(app => app.id === "rust")!;
        expect(passed.certificates).toBe(1);
        expect(passed.tiers[0]).toMatchObject({ certificates: 1, certificatesTotal: 1, examPercent: 85 });

        const failedExam = buildOverview({
            device: { rust: levelSave(all, 3, at(12, 8), { beginner: { percent: 60, at: at(12, 8) } }) },
            now: NOW,
        }).apps.find(app => app.id === "rust")!;
        expect(failedExam.certificates).toBe(0);
        expect(failedExam.examsPassed).toBe(0);

        const missingLevel = buildOverview({
            device: { rust: levelSave(all.slice(1), 3, at(12, 8), { beginner: { percent: 100, at: at(12, 8) } }) },
            now: NOW,
        }).apps.find(app => app.id === "rust")!;
        expect(missingLevel.certificates).toBe(0);
        expect(missingLevel.examsPassed).toBe(1);
    });

    it("takes SQL's earned certificates from its own list, and has no exam for CSS battles", () => {
        const sql = buildOverview({
            device: { sql: levelSave(sqlLevels("sql-advanced")) },
            extras: { sqlCertificates: ["sql-advanced"] },
            now: NOW,
        }).apps.find(app => app.id === "sql")!;
        expect(sql.certificates).toBe(1);
        expect(sql.certificatesTotal).toBe(3);

        const frontend = buildOverview({ device: {}, now: NOW }).apps.find(app => app.id === "frontend")!;
        expect(frontend.certificatesTotal).toBe(4);
        expect(frontend.courses.find(course => course.id === "battles")!.exam).toBeNull();
        expect(frontend.tiers.find(t => t.tier === "advanced")!.certificatesTotal).toBe(2);
    });
});

describe("device and account together", () => {
    it("unions the levels, keeps the higher stars and the earlier time, and says where it came from", () => {
        const [a, b, c] = sqlLevels("beginner") as [string, string, string];
        const device = {
            sql: { version: 1, levels: { [a]: { stars: 1, at: at(12, 5) }, [b]: { stars: 3, at: at(12, 6) } } },
        };
        const account = {
            sql: { version: 1, levels: { [a]: { stars: 3, at: at(12, 4) }, [c]: { stars: 2, at: at(12, 3) } } },
        };
        const overview = buildOverview({ device, account, now: NOW });
        const sql = overview.apps.find(app => app.id === "sql")!;
        expect(sql.done).toBe(3);
        expect(sql.stars).toBe(3 + 3 + 2);
        expect(sql.source).toBe("both");
        expect(overview.activity[dayKey(Date.parse(at(12, 4)))]).toBe(1);
        expect(overview.activity[dayKey(Date.parse(at(12, 5)))]).toBeUndefined();
        expect(buildOverview({ device: {}, account, now: NOW }).apps.find(app => app.id === "sql")!.source).toBe(
            "account",
        );
        expect(buildOverview({ device: {}, now: NOW }).apps.find(app => app.id === "sql")!.source).toBeNull();
    });
});

describe("streaks and activity", () => {
    const days = (...list: string[]) => Object.fromEntries(list.map(day => [day, 1]));

    it("counts the days in a row up to today, or up to yesterday while today is open", () => {
        expect(streakOf(days("2026-12-09", "2026-12-08", "2026-12-07", "2026-12-04"), NOW)).toEqual({
            current: 3,
            best: 3,
        });
        expect(streakOf(days("2026-12-08", "2026-12-07"), NOW)).toEqual({ current: 2, best: 2 });
        expect(streakOf(days("2026-12-07", "2026-12-01", "2026-12-02", "2026-12-03"), NOW)).toEqual({
            current: 0,
            best: 3,
        });
        expect(streakOf({}, NOW)).toEqual({ current: 0, best: 0 });
    });

    it("walks across month and year ends", () => {
        const newYear = new Date(2027, 0, 2, 10).getTime();
        expect(streakOf(days("2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"), newYear)).toEqual({
            current: 4,
            best: 4,
        });
    });

    it("builds the activity from first completions across apps", () => {
        const overview = buildOverview({
            device: {
                sql: levelSave(sqlLevels("beginner").slice(0, 2), 3, at(12, 8)),
                rust: levelSave(CATALOG.rust!.courses[0]!.levels.slice(0, 1), 3, at(12, 9, 1)),
            },
            now: NOW,
        });
        expect(overview.activity).toEqual({ "2026-12-08": 2, "2026-12-09": 1 });
        expect(overview.streak).toEqual({ current: 2, best: 2 });
        expect(overview.lastApp).toBe("rust");
    });
});

describe("reading the device", () => {
    it("reads each app's key and survives broken JSON or a throwing storage", () => {
        const store = new Map([
            ["sql-mastery-progress", JSON.stringify(levelSave(["x"]))],
            ["rust-mastery-progress", "{"],
            ["sql-mastery-certificate-kept", JSON.stringify(["beginner", 4])],
        ]);
        const storage = { getItem: (key: string) => store.get(key) ?? null };
        const saves = readDeviceSaves(storage, { sql: "sql-mastery-progress", rust: "rust-mastery-progress" });
        expect(saves.sql).toMatchObject({ version: 1 });
        expect(saves.rust).toBeNull();
        expect(readExtras(storage)).toEqual({ sqlCertificates: ["beginner"] });
        const denied = {
            getItem: () => {
                throw new Error("denied");
            },
        };
        expect(readDeviceSaves(denied, { sql: "k" })).toEqual({ sql: null });
        expect(readExtras(denied)).toEqual({ sqlCertificates: [] });
        expect(readDeviceSaves(null, { sql: "k" })).toEqual({});
    });
});
