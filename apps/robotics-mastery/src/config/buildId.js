// @ts-check

import { execSync } from "node:child_process";

/**
 * Which deploy a build belongs to: the commit it was built from.
 *
 * Two places need the same answer. `next.config.js` puts it in the page bundle as
 * NEXT_PUBLIC_BUILD_ID, and the service-worker build writes it into sw.js. When a new worker has
 * installed, the page asks it for its build id: if the page is already that build (a fresh visit
 * loads the page from the network, so it usually is), the worker can take over quietly and there is
 * nothing to tell the player. Only a page older than the worker shows "update available".
 *
 * It must come out the same in every process of one build (Next evaluates its config in several), so
 * it is derived from the commit, never from the clock.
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
