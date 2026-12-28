/**
 * Dev Mastery, the hub at https://devmastery.org: a static export like both games, served as Cloudflare
 * Workers static assets (wrangler.jsonc). It lives at the root of its domain; the games under it
 * (/git, /sql, later apps) are separate deploys on their own Cloudflare routes, not part of this build.
 */
import { resolveBuildId } from "./src/config/buildId.js";

/** @type {import("next").NextConfig} */
const config = {
    output: "export",
    env: {
        // The page compares this with out/version.json to notice a newer deploy (UpdateNotice).
        NEXT_PUBLIC_BUILD_ID: resolveBuildId(process.env),
        // The year in "still a thing in 2026?" (@mastery/app/StillWorthIt) as the static page has it.
        NEXT_PUBLIC_BUILD_YEAR: String(new Date().getFullYear()),
    },
    // Workspace packages ship TypeScript source; Next compiles them like the app's own files.
    transpilePackages: ["@mastery/account", "@mastery/app", "@mastery/i18n", "@mastery/ui"],
    trailingSlash: true,
    images: { unoptimized: true },
};

export default config;
