/**
 * Frontend Mastery is a static export like the other Mastery apps. It lives under the hub, at
 * devmastery.org/frontend, built with FRONTEND_MASTERY_BASE_PATH=/frontend; a local build has no prefix.
 */
import { resolveBasePath } from "./src/config/basePath.js";
import { resolveBuildId } from "./src/config/buildId.js";

const basePath = resolveBasePath(process.env);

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
