/**
 * Loads the Worker's catalogs for `sync-catalog.mjs`. Needs Node 22.6+ (`--experimental-strip-types`),
 * because the catalogs are TypeScript. The tests do the same with Vite instead (test/catalog.test.ts).
 */
const worker = new URL("../../../worker/src/", import.meta.url);

export async function loadSources() {
    const [catalog, sql, api, python, frontend, agentic, terminal, rust, math, robotics, network] = await Promise.all([
        import(new URL("catalog.ts", worker).href),
        import(new URL("catalogs/sql.ts", worker).href),
        import(new URL("catalogs/api.ts", worker).href),
        import(new URL("catalogs/python.ts", worker).href),
        import(new URL("catalogs/frontend.ts", worker).href),
        import(new URL("catalogs/agentic.ts", worker).href),
        import(new URL("catalogs/terminal.ts", worker).href),
        import(new URL("catalogs/rust.ts", worker).href),
        import(new URL("catalogs/math.ts", worker).href),
        import(new URL("catalogs/robotics.ts", worker).href),
        import(new URL("catalogs/network.ts", worker).href),
    ]);
    return {
        git: { stageLevels: catalog.STAGE_LEVELS, difficultyStages: catalog.DIFFICULTY_STAGES },
        sql: { courses: sql.SQL_COURSES, stages: sql.SQL_STAGES },
        courses: {
            terminal: terminal.TERMINAL_COURSES,
            api: api.API_COURSES,
            frontend: frontend.FRONTEND_COURSES,
            python: python.PYTHON_COURSES,
            rust: rust.RUST_COURSES,
            math: math.MATH_COURSES,
            agentic: agentic.AGENTIC_COURSES,
            robotics: robotics.ROBOTICS_COURSES,
            network: network.NETWORK_COURSES,
        },
    };
}
