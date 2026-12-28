/**
 * Robotics Mastery is a static export that lives under the hub (devmastery.org/robotics), so the
 * deploy builds it with ROBOTICS_MASTERY_BASE_PATH=/robotics. Without it (local development) it runs
 * at the root.
 */
import { resolveBuildId } from "./src/config/buildId.js";
import { resolveBasePath } from "./src/config/basePath.js";

const basePath = resolveBasePath(process.env);

/** @type {import("next").NextConfig} */
const config = {
    output: "export",
    basePath,
    assetPrefix: basePath || undefined,
    // The build id lets an open page notice a newer deploy (scripts/write-version.mjs writes it too).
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
