import { describe, expect, it } from "vitest";

import { SQL_COURSES, SQL_LEVEL_IDS, SQL_STAGES } from "../src/catalogs/sql";
import { SQL_ACHIEVEMENT_IDS, unlockedSqlAchievements, type SqlStars } from "../src/sqlAchievements";

const stars = (ids: readonly string[], value = 1): SqlStars => Object.fromEntries(ids.map(id => [id, value]));
const course = (id: string) => (SQL_COURSES[id] ?? []).flatMap(stage => SQL_STAGES[stage] ?? []);

describe("SQL achievements", () => {
    it("unlocks nothing for an empty save", () => {
        expect(unlockedSqlAchievements({})).toEqual([]);
    });

    it("keeps the display order, whatever order the rules fire in", () => {
        const all = unlockedSqlAchievements(stars(SQL_LEVEL_IDS, 3));
        expect(all).toEqual([...SQL_ACHIEVEMENT_IDS]);
    });

    it("counts levels: first query, ten for getting going, half and all", () => {
        expect(unlockedSqlAchievements(stars(["select-all"]))).toEqual(["first-query"]);
        expect(unlockedSqlAchievements(stars(SQL_LEVEL_IDS.slice(0, 10)))).toContain("getting-going");
        expect(unlockedSqlAchievements(stars(SQL_LEVEL_IDS.slice(0, 9)))).not.toContain("getting-going");
        const half = Math.ceil(SQL_LEVEL_IDS.length / 2);
        expect(unlockedSqlAchievements(stars(SQL_LEVEL_IDS.slice(0, half)))).toContain("halfway");
        expect(unlockedSqlAchievements(stars(SQL_LEVEL_IDS.slice(0, half - 1)))).not.toContain("halfway");
        expect(unlockedSqlAchievements(stars(SQL_LEVEL_IDS))).toContain("completionist");
    });

    it("needs every level of a stage for the stage badges", () => {
        const filter = SQL_STAGES.filter!;
        expect(unlockedSqlAchievements(stars(filter))).toEqual(expect.arrayContaining(["filter-fan", "stage-clear"]));
        expect(unlockedSqlAchievements(stars(filter.slice(1)))).not.toContain("filter-fan");
        expect(unlockedSqlAchievements(stars(SQL_STAGES.modify!))).toContain("data-editor");
        expect(unlockedSqlAchievements(stars(SQL_STAGES.join!))).toContain("joiner");
    });

    it("asks for both aggregate stages for the aggregator", () => {
        expect(unlockedSqlAchievements(stars(SQL_STAGES.aggregate!))).not.toContain("aggregator");
        expect(unlockedSqlAchievements(stars([...SQL_STAGES.aggregate!, ...SQL_STAGES.group!]))).toContain(
            "aggregator",
        );
    });

    it("finds the three subquery levels, in any course", () => {
        expect(unlockedSqlAchievements(stars(["subquery-scalar", "subquery-in"]))).not.toContain("subquery-sage");
        expect(unlockedSqlAchievements(stars(["subquery-scalar", "subquery-in", "update-subquery"]))).toContain(
            "subquery-sage",
        );
    });

    it("unlocks a course badge only when its whole course is done", () => {
        expect(unlockedSqlAchievements(stars(course("beginner")))).toContain("beginner-course");
        expect(unlockedSqlAchievements(stars(course("beginner")))).not.toContain("advanced-course");
        expect(unlockedSqlAchievements(stars(course("sql-advanced")))).toContain("advanced-course");
    });

    it("counts stars: flawless, perfectionist at 20 three-star levels, 60 stars", () => {
        expect(unlockedSqlAchievements({ "select-all": 3 })).toContain("flawless");
        expect(unlockedSqlAchievements({ "select-all": 2 })).not.toContain("flawless");

        const twenty = stars(SQL_LEVEL_IDS.slice(0, 20), 3);
        expect(unlockedSqlAchievements(twenty)).toContain("perfectionist");
        expect(unlockedSqlAchievements(stars(SQL_LEVEL_IDS.slice(0, 19), 3))).not.toContain("perfectionist");

        expect(unlockedSqlAchievements(stars(SQL_LEVEL_IDS.slice(0, 20), 3))).toContain("star-collector");
        expect(unlockedSqlAchievements(stars(SQL_LEVEL_IDS.slice(0, 29), 2))).not.toContain("star-collector");
        expect(unlockedSqlAchievements(stars(SQL_LEVEL_IDS.slice(0, 30), 2))).toContain("star-collector");
    });

    it("wants three stars on every beginner level for the flawless course", () => {
        expect(unlockedSqlAchievements(stars(course("beginner"), 3))).toContain("flawless-course");
        const oneShort = { ...stars(course("beginner"), 3), where: 2 };
        expect(unlockedSqlAchievements(oneShort)).not.toContain("flawless-course");
    });

    it("ignores levels the catalog does not know, and reads odd star values as one", () => {
        expect(unlockedSqlAchievements({ "no-such-level": 3, __proto__: 3 } as unknown as SqlStars)).toEqual([]);
        expect(unlockedSqlAchievements({ "select-all": 9 })).not.toContain("flawless");
        expect(unlockedSqlAchievements({ "select-all": Number.NaN })).toEqual(["first-query"]);
    });
});
