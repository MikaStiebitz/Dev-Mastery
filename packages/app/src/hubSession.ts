import { asRole, createSessionStore, type Session, type SessionKeys, type SessionStore } from "@mastery/account";

import { MASTERY_APPS } from "./registry";

/**
 * Sign in once, under the hub.
 *
 * The hub (devmastery.org) and the copies of the apps under it (/git, /sql, ...) are one origin, so
 * they share localStorage. Each app still keeps its own session keys (an app on its own domain has
 * to), but under the hub a session made in one place can be picked up by the others:
 *
 * - the hub uses its own session, or else the first app session it finds on this origin;
 * - a level-based app with no session of its own adopts the hub's (`adoptHubSession`) before its
 *   account engine starts. A session it adopted and later signed out of is not adopted again, so
 *   signing out of an app sticks.
 *
 * Git Mastery does not adopt: its sign-in asks how to merge this device's save with the account's,
 * and that question must not be skipped. The hub can still read Git's session to show its progress.
 *
 * The token is the account's, not an app's: signing out anywhere ends that session everywhere on this
 * device, which is what "one account" means.
 */

export const HUB_SESSION_APP = "dev";

/** Git Mastery's own keys (apps/git-mastery/src/contexts/AuthContext.tsx), older than the shared scheme. */
export const GIT_SESSION_KEYS: SessionKeys = {
    token: "git-game-token",
    username: "git-game-username",
    role: "git-game-role",
};

function storage(): Storage | null {
    try {
        return typeof window === "undefined" ? null : window.localStorage;
    } catch {
        return null;
    }
}

function get(key: string): string | null {
    try {
        return storage()?.getItem(key) ?? null;
    } catch {
        return null;
    }
}

function set(key: string, value: string): void {
    try {
        storage()?.setItem(key, value);
    } catch {
        // Blocked storage: the app simply asks for a sign-in of its own.
    }
}

export function readSessionAt(keys: SessionKeys): Session | null {
    const token = get(keys.token);
    const username = get(keys.username);
    if (!token || !username) return null;
    return { token, username, role: asRole(get(keys.role)) };
}

/** The hub's session store (`dev-mastery-token`, ...). */
export function createHubSessionStore(): SessionStore {
    return createSessionStore(HUB_SESSION_APP);
}

/** Every live app's session keys on this origin, Git's included. */
export function appSessionKeys(): readonly { app: string; keys: SessionKeys }[] {
    return MASTERY_APPS.filter(app => app.status === "live" && app.accountApp).map(app => ({
        app: app.id,
        keys:
            app.accountApp === "git"
                ? GIT_SESSION_KEYS
                : createSessionStore(app.accountApp!).keys,
    }));
}

/**
 * The session the hub should use: its own, or the first app's on this origin, which it then keeps as
 * its own. Null when nobody is signed in anywhere here.
 */
export function resolveHubSession(hub: SessionStore = createHubSessionStore()): Session | null {
    const own = hub.read();
    if (own) return own;
    for (const { keys } of appSessionKeys()) {
        const found = readSessionAt(keys);
        if (found) {
            hub.write(found);
            return found;
        }
    }
    return null;
}

function adoptedKey(app: string): string {
    return `${app}-mastery-hub-adopted`;
}

/**
 * Give an app the hub's session when it has none. Call it before the app's account engine starts
 * (at module level of the app's account root is enough). Returns whether a session was adopted.
 */
export function adoptHubSession(app: string, store: SessionStore): boolean {
    if (store.read()) return false;
    const hub = readSessionAt(createSessionStore(HUB_SESSION_APP).keys);
    if (!hub) return false;
    // Adopted before and signed out of since: respect that until the hub has a different session.
    if (get(adoptedKey(app)) === hub.token) return false;
    store.write(hub);
    set(adoptedKey(app), hub.token);
    return true;
}
