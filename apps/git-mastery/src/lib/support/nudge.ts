import { createNudgeStore } from "@mastery/supporter/nudge";

/**
 * The schedule of the support ask lives in `@mastery/supporter/nudge`, shared with the other
 * Mastery apps (see there for the rules). This file keeps the names Git Mastery has always used and
 * binds the record to its own localStorage key.
 */
export * from "@mastery/supporter/nudge";

export const NUDGE_KEY = "gitmastery-support-nudge";

export const { readNudgeState, writeNudgeState, useNudgeState, ensureFirstSeen } = createNudgeStore({
    key: NUDGE_KEY,
    event: "gitmastery-support-nudge-change",
});
