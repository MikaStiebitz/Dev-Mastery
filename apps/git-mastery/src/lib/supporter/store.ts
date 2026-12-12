import { readCachedPro, useEntitlements } from "@mastery/account/useEntitlements";
import { createSupporterStore, type SupporterRecord } from "@mastery/supporter/store";

/**
 * Git Mastery's supporter record: the logic is `@mastery/supporter/store`, bound to this app's own
 * localStorage key. It lives apart from the game's progress on purpose: progress is synced to
 * accounts and checked by the Worker, and this has no business in either.
 */
export type { RedeemResult, SupporterRecord } from "@mastery/supporter/store";

export const SUPPORTER_KEY = "gitmastery-supporter";

const codes = createSupporterStore({ key: SUPPORTER_KEY, event: "gitmastery-supporter-change" });
export const { redeemSupporterCode, forgetSupporter } = codes;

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
