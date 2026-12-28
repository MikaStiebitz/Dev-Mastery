/**
 * API Mastery is a static export like its sister apps. It is served under the Dev Mastery hub at
 * devmastery.org/api-mastery (the hub deploy builds it with API_MASTERY_BASE_PATH=/api-mastery); with
 * no base path set it builds for the root of a domain of its own.
 *
 * The path is "/api-mastery" and not "/api" on purpose: the Worker lives on api.devmastery.org, and a
 * route called "api" would be one typo away from it.
 */
import { resolveBuildId } from "./src/config/buildId.js";

const rawBasePath = (process.env.API_MASTERY_BASE_PATH ?? "").trim().replace(/^\/+|\/+$/g, "");
const basePath = rawBasePath ? `/${rawBasePath}` : "";

/** @type {import("next").NextConfig} */
const config = {
    output: "export",
    basePath,
    assetPrefix: basePath || undefined,
    // The build id lets an open page tell that a newer deploy is live (@mastery/app/updateCheck).
    env: {
        NEXT_PUBLIC_BASE_PATH: basePath,
        NEXT_PUBLIC_BUILD_ID: resolveBuildId(process.env),
        // The year in "still a thing in 2026?" (@mastery/app/StillWorthIt) as the static page has it.
        NEXT_PUBLIC_BUILD_YEAR: String(new Date().getFullYear()),
    },

    // Workspace packages ship TypeScript source; Next compiles them like the app's own files.
    transpilePackages: ["@mastery/account", "@mastery/app", "@mastery/i18n", "@mastery/pwa", "@mastery/ui"],

    trailingSlash: true,
    images: { unoptimized: true },
};

export default config;
