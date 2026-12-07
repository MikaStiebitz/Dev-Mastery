"use client";

import { createNudgeStore } from "@mastery/supporter/nudge";
import { createSupporterStore } from "@mastery/supporter/store";

/**
 * The hub's side of sponsoring. The logic (the signed supporter code, the schedule of the ask) is
 * the one every Mastery app shares in `@mastery/supporter`, with one key for all apps, so a code
 * redeemed in Git or SQL Mastery also works here. The records live in the hub's own localStorage.
 */

export const SUPPORTER_KEY = "dev-mastery-supporter";
export const NUDGE_KEY = "dev-mastery-support-nudge";

export const { readSupporter, useSupporter, redeemSupporterCode, forgetSupporter, supporterCodesConfigured } =
    createSupporterStore({ key: SUPPORTER_KEY, event: "dev-mastery-supporter-change" });

export const { readNudgeState, writeNudgeState, useNudgeState, ensureFirstSeen } = createNudgeStore({
    key: NUDGE_KEY,
    event: "dev-mastery-support-nudge-change",
});
