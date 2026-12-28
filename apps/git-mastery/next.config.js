/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
await import("./src/env.js");
const { resolveBasePath } = await import("./src/config/basePath.js");
const { resolveBuildId } = await import("./src/config/buildId.js");

// GitHub project pages are served from /<repo-name>/, a custom domain from the root. The rule is
// shared with the service-worker build (scripts/build-service-worker.mjs), so it lives in one module.
const basePath = resolveBasePath(process.env);

/** @type {import("next").NextConfig} */
const config = {
    // Static export for GitHub Pages
    output: "export",

    // GitHub project pages are served from /<repo-name>/
    basePath,
    assetPrefix: basePath || undefined,

    // The client registers the service worker and the manifest names its start URL and scope; both
    // have to carry the same prefix as every other URL of the build.
    // The build id lets the page tell a worker of its own deploy from a newer one (src/config/buildId.js).
    env: {
        NEXT_PUBLIC_BASE_PATH: basePath,
        NEXT_PUBLIC_BUILD_ID: resolveBuildId(process.env),
        // The year in "still a thing in 2026?" (@mastery/app/StillWorthIt) as the static page has it.
        NEXT_PUBLIC_BUILD_YEAR: String(new Date().getFullYear()),
    },

    // Workspace packages ship TypeScript source; Next compiles them like the app's own files.
    transpilePackages: ["@mastery/app", "@mastery/i18n", "@mastery/supporter", "@mastery/ui"],

    // Exported pages work best with folder-style routes
    trailingSlash: true,

    // next/image optimization requires a server runtime
    images: {
        unoptimized: true,
    },

    // Enable React 19 features
    experimental: {
        // Better development experience with server components HMR
        serverComponentsHmrCache: true,
    },
};

export default config;
