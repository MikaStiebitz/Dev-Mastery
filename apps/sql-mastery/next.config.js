/**
 * SQL Mastery is a static export like Git Mastery. It is meant for Cloudflare Pages at the root of
 * its own domain, so there is no basePath unless SQL_MASTERY_BASE_PATH asks for one (a preview under
 * a sub-path, for example).
 */
import { resolveBuildId } from "./src/config/buildId.js";

const rawBasePath = (process.env.SQL_MASTERY_BASE_PATH ?? "").trim().replace(/^\/+|\/+$/g, "");
const basePath = rawBasePath ? `/${rawBasePath}` : "";

/** @type {import("next").NextConfig} */
const config = {
    output: "export",
    basePath,
    assetPrefix: basePath || undefined,
    // The build id lets the page tell a worker of its own deploy from a newer one (src/config/buildId.js).
    env: {
        NEXT_PUBLIC_BASE_PATH: basePath,
        NEXT_PUBLIC_BUILD_ID: resolveBuildId(process.env),
        // The year in "still a thing in 2026?" (@mastery/app/StillWorthIt) as the static page has it.
        NEXT_PUBLIC_BUILD_YEAR: String(new Date().getFullYear()),
    },

    // Workspace packages ship TypeScript source; Next compiles them like the app's own files.
    transpilePackages: ["@mastery/account", "@mastery/app", "@mastery/i18n", "@mastery/sql-engine", "@mastery/supporter", "@mastery/ui"],

    trailingSlash: true,
    images: { unoptimized: true },

    turbopack: {
        resolveAlias: {
            // @sqlite.org/sqlite-wasm also ships a ready-made worker ("Worker API #1") that it starts with
            // `new Worker(new URL(<computed>))`, which Turbopack cannot resolve. SQL Mastery runs its own
            // worker (@mastery/sql-engine/worker), so that file is replaced by an empty module.
            "./sqlite3-worker1.mjs": "./src/lib/empty.js",
        },
    },
};

export default config;
