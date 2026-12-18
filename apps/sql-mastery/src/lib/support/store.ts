"use client";

import { createNudgeStore } from "@mastery/supporter/nudge";
import { readCachedPro, useEntitlements } from "@mastery/account/useEntitlements";
import { createSupporterStore, type SupporterRecord } from "@mastery/supporter/store";
import { useSyncExternalStore } from "react";

/**
 * SQL Mastery's side of sponsoring. The logic (the signed code, the schedule of the ask) is shared
 * with Git Mastery in `@mastery/supporter`, with one key for all apps, so a code works in both. The
 * records live in this app's own localStorage, apart from the progress that syncs to the account.
 */

export const SUPPORTER_KEY = "sql-mastery-supporter";
export const NUDGE_KEY = "sql-mastery-support-nudge";
export const BARISTA_KEY = "sql-mastery-barista";

const codes = createSupporterStore({ key: SUPPORTER_KEY, event: "sql-mastery-supporter-change" });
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
    event: "sql-mastery-support-nudge-change",
});

// ── The Barista look ─────────────────────────────────────────────────────────
//
// A supporters' colour scheme, not sold and not earned by playing. It is switched by its own
// attribute on <html> (not the shop's `data-sql-theme`), so the shop and this never fight over one
// attribute, and it wins over a shop theme where both are on (styles/support.css comes later).

const BARISTA_EVENT = "sql-mastery-barista-change";

/** Whether the supporter switched the Barista look on (it only shows for a supporter). */
export function readBarista(): boolean {
    try {
        return localStorage.getItem(BARISTA_KEY) === "1";
    } catch {
        return false;
    }
}

export function setBarista(on: boolean): void {
    try {
        if (on) localStorage.setItem(BARISTA_KEY, "1");
        else localStorage.removeItem(BARISTA_KEY);
    } catch {
        // Storage blocked: the look lasts for this page only, which is nothing, and that is fine.
    }
    window.dispatchEvent(new Event(BARISTA_EVENT));
}

function subscribeBarista(listener: () => void): () => void {
    const onStorage = (event: StorageEvent) => {
        if (event.key === BARISTA_KEY) listener();
    };
    window.addEventListener(BARISTA_EVENT, listener);
    window.addEventListener("storage", onStorage);
    return () => {
        window.removeEventListener(BARISTA_EVENT, listener);
        window.removeEventListener("storage", onStorage);
    };
}

export function useBarista(): boolean {
    return useSyncExternalStore(subscribeBarista, readBarista, () => false);
}

/** Puts the attribute on <html>: on for a supporter who switched it on, off for everyone else. */
export function applyBarista(on: boolean, root: HTMLElement = document.documentElement): void {
    if (on) root.setAttribute("data-sql-barista", "");
    else root.removeAttribute("data-sql-barista");
}

/**
 * Runs before first paint (an inline script in the layout), like the shop's, so the look never
 * flashes. It repeats `applyBarista`'s rule: the switch is on and a supporter record exists.
 */
export const BARISTA_BOOT_SCRIPT = `(function(){try{if(localStorage.getItem(${JSON.stringify(BARISTA_KEY)})==="1"&&localStorage.getItem(${JSON.stringify(SUPPORTER_KEY)}))document.documentElement.setAttribute("data-sql-barista","")}catch(e){}})();`;
