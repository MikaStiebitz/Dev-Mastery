/**
 * Terminal Mastery is a static export served under the Dev Mastery hub (devmastery.org/terminal), built
 * with TERMINAL_MASTERY_BASE_PATH=/terminal. Without it (local development) it runs at the root.
 */
import { resolveBuildId } from "@mastery/pwa/buildId";

import { resolveBasePath } from "./src/config/basePath.js";

const basePath = resolveBasePath(process.env);

/** @type {import("next").NextConfig} */
const config = {
    output: "export",
    basePath,
    assetPrefix: basePath || undefined,
    // The build id lets the page tell a worker of its own deploy from a newer one (@mastery/pwa).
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
