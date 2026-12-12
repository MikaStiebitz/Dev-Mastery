import { createSessionStore, type Session, type SessionStore } from "@mastery/account";

/**
 * Sign in once, under the hub.
 *
 * The hub (devmastery.org) and the copies of the apps under it (/git, /sql, ...) are one origin, so
 * they share localStorage, and since the shared session (`@mastery/account` session.ts) they share
 * one session too: a sign-in or sign-out in the hub or in any app holds for all of them, in every
 * open tab. Git Mastery included: a session that is new to it still asks how to merge this device's
 * save with the account's (apps/git-mastery/src/contexts/AuthContext.tsx).
 */

/** The hub's id for the session store; it only decides which older per-app session is taken over first. */
export const HUB_SESSION_APP = "dev";

/** The session store on this origin, as the hub uses it. */
export function createHubSessionStore(): SessionStore {
    return createSessionStore(HUB_SESSION_APP);
}

/** The session on this origin, taking over one an older build stored per app. Null when signed out. */
export function resolveHubSession(hub: SessionStore = createHubSessionStore()): Session | null {
    return hub.read();
}

/**
 * @deprecated Every app shares the session now, so there is nothing to adopt. Kept so an app that
 * still calls it builds; it only takes over an older per-app session, like any read does.
 */
export function adoptHubSession(_app: string, store: SessionStore): boolean {
    store.read();
    return false;
}
