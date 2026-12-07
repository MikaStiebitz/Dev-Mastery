// @ts-check

import { execSync } from "node:child_process";

/**
 * Which deploy a build belongs to: the commit it was built from (the same rule as both games).
 *
 * `next.config.js` puts it in the page bundle as NEXT_PUBLIC_BUILD_ID and scripts/write-version.mjs
 * writes it to out/version.json. An open page compares the two now and then: a different id on the
 * server means a newer deploy, and the page offers a reload instead of changing under the visitor.
 *
 * Derived from the commit, never from the clock, so every process of one build agrees on it.
 *
 * @param {Record<string, string | undefined>} env usually `process.env`
 * @returns {string}
 */
export function resolveBuildId(env) {
    if (env.GITHUB_SHA) return env.GITHUB_SHA;
    try {
        return (
            execSync("git rev-parse HEAD", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || "local"
        );
    } catch {
        return "local";
    }
}
