/**
 * Rust Mastery is a static export like the other Mastery apps. It is served under the hub at
 * devmastery.org/rust (RUST_MASTERY_BASE_PATH=/rust in deploy-hub.yml); without the variable it
 * builds for the root of a domain.
 */
import { resolveBuildId } from "./src/config/buildId.js";

const rawBasePath = (process.env.RUST_MASTERY_BASE_PATH ?? "").trim().replace(/^\/+|\/+$/g, "");
const basePath = rawBasePath ? `/${rawBasePath}` : "";

/** @type {import("next").NextConfig} */
const config = {
    output: "export",
    basePath,
    assetPrefix: basePath || undefined,
    // The build id lets the page tell a newer deploy from the one it runs (@mastery/app/updateCheck).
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
