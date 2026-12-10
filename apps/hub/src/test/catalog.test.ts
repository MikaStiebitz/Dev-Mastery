import { describe, expect, it } from "vitest";

import { AGENTIC_COURSES } from "../../../../worker/src/catalogs/agentic";
import { API_COURSES } from "../../../../worker/src/catalogs/api";
import { FRONTEND_COURSES } from "../../../../worker/src/catalogs/frontend";
import { PYTHON_COURSES } from "../../../../worker/src/catalogs/python";
import { MATH_COURSES } from "../../../../worker/src/catalogs/math";
import { NETWORK_COURSES } from "../../../../worker/src/catalogs/network";
import { ROBOTICS_COURSES } from "../../../../worker/src/catalogs/robotics";
import { RUST_COURSES } from "../../../../worker/src/catalogs/rust";
import { SQL_COURSES, SQL_LEVEL_IDS, SQL_STAGES } from "../../../../worker/src/catalogs/sql";
import { TERMINAL_COURSES } from "../../../../worker/src/catalogs/terminal";
import { DIFFICULTY_STAGES, STAGE_LEVELS } from "../../../../worker/src/catalog";
import { MASTERY_APPS } from "@mastery/app/registry";
import { buildCatalog, renderCatalog } from "~/lib/catalog.build";
import { CATALOG } from "~/lib/catalog.generated";
import { readFileSync } from "node:fs";
import path from "node:path";

const fresh = buildCatalog({
    git: { stageLevels: STAGE_LEVELS, difficultyStages: DIFFICULTY_STAGES },
    sql: { courses: SQL_COURSES, stages: SQL_STAGES },
    courses: {
        terminal: TERMINAL_COURSES,
        api: API_COURSES,
        frontend: FRONTEND_COURSES,
        python: PYTHON_COURSES,
        rust: RUST_COURSES,
        math: MATH_COURSES,
        agentic: AGENTIC_COURSES,
        robotics: ROBOTICS_COURSES,
        network: NETWORK_COURSES,
    },
});

describe("the hub's level catalog", () => {
    it("is up to date with the Worker's catalogs (run `npm run sync:catalog -w dev-mastery-hub` if not)", () => {
        const file = readFileSync(path.resolve(__dirname, "../lib/catalog.generated.ts"), "utf8");
        expect(file).toBe(renderCatalog(fresh));
        expect(CATALOG).toEqual(fresh);
    });

    it("has every live app, each with levels in all three tiers and no level twice", () => {
        const live = MASTERY_APPS.filter(app => app.status === "live").map(app => app.id);
        expect(Object.keys(CATALOG).sort()).toEqual([...live].sort());
        for (const [id, app] of Object.entries(CATALOG)) {
            const levels = app.courses.flatMap(course => course.levels);
            expect(new Set(levels).size, `${id} lists a level twice`).toBe(levels.length);
            expect(new Set(app.courses.map(course => course.tier)), id).toEqual(
                new Set(["beginner", "advanced", "pro"]),
            );
        }
    });

    it("counts SQL's levels the way the Worker does", () => {
        const sql = CATALOG.sql!.courses.flatMap(course => course.levels);
        expect(sql).toEqual([...SQL_LEVEL_IDS]);
    });

    it("gives Git 13 stages across its three difficulties", () => {
        const git = CATALOG.git!.courses.flatMap(course => course.levels);
        expect(git).toHaveLength(Object.values(STAGE_LEVELS).flat().length);
        expect(git[0]).toBe("intro/1");
    });

    it("fails on a course it cannot place in a tier", () => {
        expect(() =>
            buildCatalog({
                ...{ git: { stageLevels: {}, difficultyStages: {} }, sql: { courses: {}, stages: {} } },
                courses: { x: { mystery: ["a"] } },
            }),
        ).toThrow(/mystery/);
    });
});
