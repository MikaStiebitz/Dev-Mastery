import {
    createBrowserFunnel,
    readTelemetryEnvironment,
    telemetryAllowed,
    type LevelFunnel,
} from "@mastery/account/funnel";

import { ACCOUNT_API_URL } from "~/env";

/**
 * Python Mastery's end of the anonymous level funnel (the rules, the batching and the privacy gating
 * are in `@mastery/account/funnel`, shared with Git and SQL Mastery). Events say `app: "python"`, name
 * the course as the stage, the level's place in its course as the level, and the level's id. Nothing
 * a learner typed and nothing that identifies them is sent: counts and times only. It stays off under
 * Global Privacy Control or Do Not Track, and without ACCOUNT_API_URL (the Worker's address) it is not
 * built in at all.
 */

export const FUNNEL_APP = "python";

let instance: LevelFunnel | null | undefined;

/** The tracker, or null when telemetry may not run here. Decided once per page load. */
export function getLevelFunnel(): LevelFunnel | null {
    if (instance !== undefined) return instance;
    const environment = readTelemetryEnvironment(ACCOUNT_API_URL);
    // Outside the browser nothing is cached, so the first call in the browser still decides.
    if (!environment) return null;
    try {
        instance = telemetryAllowed(environment) ? createBrowserFunnel(environment.apiUrl) : null;
    } catch {
        instance = null;
    }
    return instance;
}
