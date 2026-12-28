/**
 * Builds the hub's level catalog from the Worker's catalogs, which are the one list of "every level
 * of every app" outside the apps themselves.
 *
 * Pure and dependency-free so that two callers share it: `scripts/sync-catalog.mjs` writes
 * `catalog.generated.ts` from it, and `test/catalog.test.ts` rebuilds it and fails when the generated
 * file is stale. A new level is therefore added to the Worker's catalog (which the apps' own parity
 * tests already force), then `npm run sync:catalog -w dev-mastery-hub` refreshes the hub.
 */

export type Tier = "beginner" | "advanced" | "pro";

export interface CatalogCourse {
    /** The course id the app saves exam results under ("sql-advanced", "css-layout"). */
    id: string;
    tier: Tier;
    /** Whether the course has a final exam, and so a certificate. */
    exam: boolean;
    /** Level ids in teaching order. Git's are "stage/number" in lowercase, like the Worker's refs. */
    levels: readonly string[];
}

export interface CatalogApp {
    courses: readonly CatalogCourse[];
}

export type Catalog = Readonly<Record<string, CatalogApp>>;

type CourseMap = Readonly<Record<string, readonly string[]>>;

export interface CatalogSources {
    git: { stageLevels: Readonly<Record<string, readonly number[]>>; difficultyStages: CourseMap };
    sql: { courses: CourseMap; stages: CourseMap };
    /** Every other app: its `<APP>_COURSES` (course id to level ids). */
    courses: Readonly<Record<string, CourseMap>>;
}

/** Which of the three tiers a course belongs to. A course not listed here fails the build on purpose. */
const TIER_OF_COURSE: Readonly<Record<string, Tier>> = {
    beginner: "beginner",
    advanced: "advanced",
    pro: "pro",
    "sql-advanced": "advanced",
    "sql-pro": "pro",
    "css-basics": "beginner",
    "html-a11y": "beginner",
    "css-layout": "advanced",
    "css-modern": "pro",
    tailwind: "advanced",
    battles: "advanced",
};

/**
 * Apps whose course ids are topics rather than tiers (Math Mastery's "algebra", "calculus") list
 * their own table, so a topic name in one app never decides the tier of another app's course.
 */
const TIER_OF_APP_COURSE: Readonly<Record<string, Readonly<Record<string, Tier>>>> = {
    math: {
        numbers: "beginner",
        fractions: "beginner",
        "geometry-basics": "beginner",
        algebra: "advanced",
        functions: "advanced",
        geometry: "advanced",
        stochastics: "advanced",
        calculus: "pro",
        "linear-algebra": "pro",
        "higher-math": "pro",
    },
    agentic: {
        toolbox: "advanced",
        review: "advanced",
    },
};

/** Courses without a final exam (Frontend's CSS battles are a practice mode, not a course). */
const NO_EXAM = new Set(["battles"]);

function tierOf(app: string, course: string): Tier {
    const tier = TIER_OF_APP_COURSE[app]?.[course] ?? TIER_OF_COURSE[course];
    if (!tier) throw new Error(`catalog: ${app} has a course "${course}" with no tier; add it to TIER_OF_COURSE`);
    return tier;
}

function fromCourses(app: string, courses: CourseMap): CatalogApp {
    return {
        courses: Object.entries(courses).map(([id, levels]) => ({
            id,
            tier: tierOf(app, id),
            exam: !NO_EXAM.has(id),
            levels: [...levels],
        })),
    };
}

export function buildCatalog(sources: CatalogSources): Catalog {
    const git: CatalogApp = {
        courses: Object.entries(sources.git.difficultyStages).map(([id, stages]) => ({
            id,
            tier: tierOf("git", id),
            exam: true,
            levels: stages.flatMap(stage => (sources.git.stageLevels[stage] ?? []).map(number => `${stage}/${number}`)),
        })),
    };
    const sql: CatalogApp = {
        courses: Object.entries(sources.sql.courses).map(([id, stages]) => ({
            id,
            tier: tierOf("sql", id),
            exam: true,
            levels: stages.flatMap(stage => sources.sql.stages[stage] ?? []),
        })),
    };
    const rest = Object.fromEntries(
        Object.entries(sources.courses).map(([app, courses]) => [app, fromCourses(app, courses)]),
    );
    return { git, sql, ...rest };
}

/** The source of `catalog.generated.ts`: one level list per line group, so a diff reads like the catalog. */
export function renderCatalog(catalog: Catalog): string {
    const wrap = (levels: readonly string[], indent: string): string => {
        const lines: string[] = [];
        let line = "";
        for (const level of levels) {
            const piece = `${JSON.stringify(level)},`;
            if (line && (indent + line + " " + piece).length > 110) {
                lines.push(line);
                line = piece;
            } else {
                line = line ? `${line} ${piece}` : piece;
            }
        }
        if (line) lines.push(line);
        return lines.map(entry => `${indent}${entry}`).join("\n");
    };

    const apps = Object.entries(catalog)
        .map(([app, { courses }]) => {
            const body = courses
                .map(
                    course =>
                        `            {\n` +
                        `                id: ${JSON.stringify(course.id)},\n` +
                        `                tier: ${JSON.stringify(course.tier)},\n` +
                        `                exam: ${course.exam},\n` +
                        `                levels: [\n${wrap(course.levels, "                    ")}\n                ],\n` +
                        `            },`,
                )
                .join("\n");
            return `    ${app}: {\n        courses: [\n${body}\n        ],\n    },`;
        })
        .join("\n");

    return (
        `/**\n` +
        ` * GENERATED by scripts/sync-catalog.mjs from worker/src/catalogs. Do not edit by hand:\n` +
        ` * run \`npm run sync:catalog -w dev-mastery-hub\`. test/catalog.test.ts fails while it is stale.\n` +
        ` */\n` +
        `import type { Catalog } from "./catalog.build";\n\n` +
        `// prettier-ignore\n` +
        `export const CATALOG: Catalog = {\n${apps}\n};\n`
    );
}
