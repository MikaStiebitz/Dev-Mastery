import { createSupporterStore } from "@mastery/supporter/store";

/**
 * Git Mastery's supporter record: the logic is `@mastery/supporter/store`, bound to this app's own
 * localStorage key. It lives apart from the game's progress on purpose: progress is synced to
 * accounts and checked by the Worker, and this has no business in either.
 */
export type { RedeemResult, SupporterRecord } from "@mastery/supporter/store";

export const SUPPORTER_KEY = "gitmastery-supporter";

export const { readSupporter, useSupporter, redeemSupporterCode, forgetSupporter } = createSupporterStore({
    key: SUPPORTER_KEY,
    event: "gitmastery-supporter-change",
});
