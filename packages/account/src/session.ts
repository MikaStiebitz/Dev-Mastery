import type { Role } from "./client";

/**
 * The signed-in session on this device: one per origin, shared by every app on it.
 *
 * Under the hub (devmastery.org) the hub and every app (/git, /sql, /math, ...) are one origin and
 * share localStorage, so they share one session under the hub's keys (`dev-mastery-token`, ...):
 * signing in or out in one of them signs in or out in all of them, in every open tab (the
 * `storage` event). An app on its own domain (sqlmastery.app, gitmastery.me) is alone on its
 * origin and uses the same keys there, which changes nothing for it.
 *
 * Older builds kept one session per app (`sql-mastery-token`, Git's `git-game-token`, ...). The
 * first read without a shared session takes one of those over (this app's own first) and removes
 * them all, so nobody has to sign in again and no stale copy can come back after a sign-out.
 */

export interface Session {
    token: string;
    username: string;
    /** `null` for a session stored before the server reported a role. */
    role: Role | null;
}

export interface SessionKeys {
    token: string;
    username: string;
    role: string;
}

export interface SessionStore {
    readonly keys: SessionKeys;
    read(): Session | null;
    write(session: Session): void;
    /** Update one field of the stored session, e.g. after a username change. */
    update(changes: Partial<Session>): void;
    clear(): void;
}

/** The per-app keys older builds used (`sql-mastery-token`, ...). Git's were different, see below. */
export function sessionKeys(app: string): SessionKeys {
    return {
        token: `${app}-mastery-token`,
        username: `${app}-mastery-username`,
        role: `${app}-mastery-role`,
    };
}

/** The one session on this origin. They were the hub's own keys, so a hub sign-in carries over as is. */
export const SHARED_SESSION_KEYS: SessionKeys = sessionKeys("dev");

/** Git Mastery's keys before the shared session (apps/git-mastery/src/contexts/AuthContext.tsx). */
export const GIT_LEGACY_SESSION_KEYS: SessionKeys = {
    token: "git-game-token",
    username: "git-game-username",
    role: "git-game-role",
};

/**
 * The token Git Mastery has already matched with this device's save. Git asks how to merge the two
 * when a session is new to it; a session taken over from Git's own old keys was matched long ago.
 */
export const GIT_LINKED_TOKEN_KEY = "git-game-linked-token";

/** A per-app token key of an older build, e.g. `sql-mastery-token`. */
const LEGACY_TOKEN_KEY = /^([a-z0-9]+)-mastery-token$/;
/** The markers of the older "adopt the hub's session once" scheme. */
const ADOPTED_MARKER_KEY = /^[a-z0-9]+-mastery-hub-adopted$/;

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

function set(key: string, value: string | null): void {
    try {
        const store = storage();
        if (!store) return;
        if (value === null) store.removeItem(key);
        else store.setItem(key, value);
    } catch {
        // A browser refusing storage means the session lasts until the tab closes, which is a
        // reasonable outcome and not worth interrupting anyone over.
    }
}

function storedKeys(): string[] {
    const store = storage();
    if (!store) return [];
    const keys: string[] = [];
    try {
        for (let i = 0; i < store.length; i++) {
            const key = store.key(i);
            if (key !== null) keys.push(key);
        }
    } catch {
        return [];
    }
    return keys;
}

export function asRole(value: unknown): Role | null {
    return value === "teacher" || value === "student" ? value : null;
}

export function readSessionAt(keys: SessionKeys): Session | null {
    const token = get(keys.token);
    const username = get(keys.username);
    if (!token || !username) return null;
    return { token, username, role: asRole(get(keys.role)) };
}

function legacyKeysOf(app: string): SessionKeys {
    return app === "git" ? GIT_LEGACY_SESSION_KEYS : sessionKeys(app);
}

/** Every per-app session left on this origin by an older build, this app's own first. */
function legacySessionKeys(app: string): SessionKeys[] {
    const found: SessionKeys[] = [];
    const seen = new Set<string>([SHARED_SESSION_KEYS.token]);
    const add = (keys: SessionKeys) => {
        if (seen.has(keys.token)) return;
        seen.add(keys.token);
        found.push(keys);
    };
    add(legacyKeysOf(app));
    for (const key of storedKeys()) {
        const match = LEGACY_TOKEN_KEY.exec(key);
        if (match) add(sessionKeys(match[1]!));
    }
    add(GIT_LEGACY_SESSION_KEYS);
    return found;
}

/** Removes every per-app session and adopt marker an older build left on this origin. */
function clearLegacy(app: string): void {
    for (const keys of legacySessionKeys(app)) {
        set(keys.token, null);
        set(keys.username, null);
        set(keys.role, null);
    }
    for (const key of storedKeys()) if (ADOPTED_MARKER_KEY.test(key)) set(key, null);
}

/**
 * Takes over a session an older build stored per app, if there is one. The hub, every app and both
 * standalone domains all run this, so whichever is opened first after the update does it.
 */
function migrateLegacy(app: string): Session | null {
    let taken: Session | null = null;
    for (const keys of legacySessionKeys(app)) {
        const found = readSessionAt(keys);
        if (!found) continue;
        taken = found;
        if (keys.token === GIT_LEGACY_SESSION_KEYS.token) set(GIT_LINKED_TOKEN_KEY, found.token);
        break;
    }
    if (taken) {
        set(SHARED_SESSION_KEYS.token, taken.token);
        set(SHARED_SESSION_KEYS.username, taken.username);
        set(SHARED_SESSION_KEYS.role, taken.role);
    }
    clearLegacy(app);
    return taken;
}

/**
 * The session store for an app. `app` only decides which older per-app session is taken over first;
 * the session itself is the one shared by everything on this origin.
 */
export function createSessionStore(app: string): SessionStore {
    const keys = SHARED_SESSION_KEYS;

    return {
        keys,
        read() {
            return readSessionAt(keys) ?? migrateLegacy(app);
        },
        write(session) {
            set(keys.token, session.token);
            set(keys.username, session.username);
            set(keys.role, session.role);
        },
        update(changes) {
            if (changes.token !== undefined) set(keys.token, changes.token);
            if (changes.username !== undefined) set(keys.username, changes.username);
            if (changes.role !== undefined) set(keys.role, changes.role);
        },
        clear() {
            set(keys.token, null);
            set(keys.username, null);
            set(keys.role, null);
            // An older build's copy must not bring the session back on the next read.
            clearLegacy(app);
        },
    };
}
