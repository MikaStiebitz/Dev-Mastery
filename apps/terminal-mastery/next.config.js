/**
 * Terminal Mastery is a static export served under the Dev Mastery hub (devmastery.org/terminal), built
 * with TERMINAL_MASTERY_BASE_PATH=/terminal. Without it (local development) it runs at the root.
 */
import { resolveBasePath } from "./src/config/basePath.js";

const basePath = resolveBasePath(process.env);

/** @type {import("next").NextConfig} */
const config = {
    output: "export",
    basePath,
    assetPrefix: basePath || undefined,
    env: { NEXT_PUBLIC_BASE_PATH: basePath },

    // Workspace packages ship TypeScript source; Next compiles them like the app's own files.
    transpilePackages: ["@mastery/account", "@mastery/app", "@mastery/i18n", "@mastery/ui"],

    trailingSlash: true,
    images: { unoptimized: true },
};

export default config;
