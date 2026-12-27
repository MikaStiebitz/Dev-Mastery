"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { createAccountClient } from "./client";
import { useOptionalAccountServices } from "./services";

/**
 * The account's side of the Hall of Fame on devmastery.org (`worker/src/supporterRoutes.ts`), for the
 * question asked of everyone with Pro. The board itself and changing an entry live in the hub.
 */

/** Set per account once it has answered, so the question is not asked again on this device. */
export const HALL_OF_FAME_ASKED_PREFIX = "mastery-hall-of-fame:";
/** Fired on `window` with `{ name, kind }` after an entry, for a board already on the page. */
export const HALL_OF_FAME_EVENT = "mastery:hall-of-fame";

export function hallOfFameAsked(username: string): boolean {
    try {
        return window.localStorage.getItem(HALL_OF_FAME_ASKED_PREFIX + username) !== null;
    } catch {
        // Without storage an answer could not be kept, and the question would come back on every page.
        return true;
    }
}

export function rememberHallOfFameAsked(username: string): void {
    try {
        window.localStorage.setItem(HALL_OF_FAME_ASKED_PREFIX + username, "1");
    } catch {
        // Storage refused: `hallOfFameAsked` then answers yes.
    }
}

export interface HallOfFameEntry {
    /**
     * `open`: there is a board and the account is not on it. `entered`: it just put itself there.
     * `none`: nothing to ask (not known yet, on the board already, or no board).
     */
    state: "none" | "open" | "entered";
    /** Null when it worked, otherwise the Worker's error code. */
    enter(name: string): Promise<string | null>;
}

/** `active` false makes no request at all. */
export function useHallOfFameEntry(active: boolean): HallOfFameEntry {
    const services = useOptionalAccountServices();
    const baseUrl = services?.billing.baseUrl;
    const username = services?.username ?? null;
    // The board is the hub's, whatever app asks.
    const client = useMemo(() => createAccountClient({ baseUrl, app: "hub" }), [baseUrl]);
    const [state, setState] = useState<HallOfFameEntry["state"]>("none");
    // The services object is new on every render of its provider; only the account matters here.
    const authed = services?.authed;

    useEffect(() => {
        setState("none");
        if (!active || !username || !authed || !client.enabled) return;
        let live = true;
        void authed(token =>
            client.call<{ available: boolean; name: string | null }>("/v1/supporters/me", { token }),
        ).then(result => {
            if (live && result.ok && result.available === true && result.name === null) setState("open");
        });
        return () => {
            live = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active, username, client]);

    const enter = useCallback(
        async (name: string) => {
            if (!authed || !username) return "unauthorized";
            const result = await authed(token =>
                client.call<{ name: string; kind: string }>("/v1/supporters/me", {
                    method: "POST",
                    token,
                    body: { name },
                }),
            );
            if (!result.ok) return result.code;
            rememberHallOfFameAsked(username);
            window.dispatchEvent(
                new CustomEvent(HALL_OF_FAME_EVENT, { detail: { name: result.name, kind: result.kind } }),
            );
            setState("entered");
            return null;
        },
        [authed, client, username],
    );

    return { state, enter };
}
