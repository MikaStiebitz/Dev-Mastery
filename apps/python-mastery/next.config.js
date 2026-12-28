/**
 * Python Mastery is a static export like SQL Mastery. It only lives under the Dev Mastery hub, at
 * devmastery.org/python, so the deploy builds it with PYTHON_MASTERY_BASE_PATH=/python; without it
 * the app is served from the root (local development).
 */
import { resolveBuildId } from "./src/config/buildId.js";

const rawBasePath = (process.env.PYTHON_MASTERY_BASE_PATH ?? "").trim().replace(/^\/+|\/+$/g, "");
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
    transpilePackages: ["@mastery/account", "@mastery/app", "@mastery/i18n", "@mastery/python-engine", "@mastery/supporter", "@mastery/ui"],

    trailingSlash: true,
    images: { unoptimized: true },
};

export default config;
