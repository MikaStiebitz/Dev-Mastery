"use client";

import { createNudgeStore } from "@mastery/supporter/nudge";
import { readCachedPro, useEntitlements } from "@mastery/account/useEntitlements";
import { createSupporterStore, type SupporterRecord } from "@mastery/supporter/store";

/**
 * The hub's side of sponsoring. The logic (the signed supporter code, the schedule of the ask) is
 * the one every Mastery app shares in `@mastery/supporter`, with one key for all apps, so a code
 * redeemed in Git or SQL Mastery also works here. The records live in the hub's own localStorage.
 */

export const SUPPORTER_KEY = "dev-mastery-supporter";
export const NUDGE_KEY = "dev-mastery-support-nudge";

const codes = createSupporterStore({ key: SUPPORTER_KEY, event: "dev-mastery-supporter-change" });
export const { redeemSupporterCode, forgetSupporter, supporterCodesConfigured } = codes;

const PRO_SUPPORTER: SupporterRecord = { since: "", pro: true };

/** The supporter on this device: a redeemed code, or Dev Mastery Pro on the signed-in account. */
export function readSupporter(): SupporterRecord | null {
    return codes.readSupporter() ?? (readCachedPro() ? PRO_SUPPORTER : null);
}

/** The same for a render. Pro brings every supporter perk, in every app. */
export function useSupporter(): SupporterRecord | null {
    const code = codes.useSupporter();
    const { pro } = useEntitlements();
    return code ?? (pro ? PRO_SUPPORTER : null);
}

export const { readNudgeState, writeNudgeState, useNudgeState, ensureFirstSeen } = createNudgeStore({
    key: NUDGE_KEY,
    event: "dev-mastery-support-nudge-change",
});
