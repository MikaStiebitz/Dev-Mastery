"use client";

import {
    classRules,
    HINTS_AFTER_ATTEMPTS,
    levelDue,
    levelHints,
    type HintPolicy,
    type Session,
} from "@mastery/account";
import { useEffect } from "react";

import { findLevel } from "~/content";

import { accountSession, accountsEnabled } from "./accountSync";
import {
    cachedClassFor,
    classCacheKnows,
    classroomApi,
    readClassCache,
    rememberClasses,
    type CachedClass,
} from "./classroom";
import type { Progress } from "./progress";

/**
 * What a learner's class says about one level: how much the hints help, whether the query builder
 * may be used, the deadline, and, for a class played in order, the class level to finish first.
 *
 * Read from the class cache (`lib/classroom.ts`), so a level page never waits for a request. Like the
 * graph settings in Git Mastery's classes, it guides this browser and locks nothing: the levels stay
 * open to anyone outside the class, and the Worker never enforces it.
 */
export interface LevelPolicy {
    classId: number;
    className: string;
    teacher: string;
    hints: HintPolicy;
    builder: boolean;
    dueAt: string | null;
    /** The first earlier class level not done yet, when the class is played in order. */
    blockedBy: string | null;
}

/** The policy for `levelId` in `active`, or null when the level is not one of the class's. */
export function levelPolicy(active: CachedClass | null, levelId: string, progress: Progress): LevelPolicy | null {
    if (!active) return null;
    const index = active.levels.indexOf(levelId);
    if (index === -1) return null;
    const rules = classRules(active);
    const blockedBy =
        active.sequential && !progress.levels[levelId]
            ? (active.levels.slice(0, index).find(id => findLevel(id) && !progress.levels[id]) ?? null)
            : null;
    return {
        classId: active.id,
        className: active.name,
        teacher: active.teacher,
        hints: levelHints(rules, levelId),
        builder: rules.builder,
        dueAt: levelDue(rules, active.dueAt ?? null, levelId),
        blockedBy,
    };
}

/** Whether the hints may be opened, after `tries` failed tries on this visit. */
export function hintsOpen(policy: Pick<LevelPolicy, "hints"> | null, tries: number): boolean {
    if (!policy || policy.hints === "on") return true;
    if (policy.hints === "off") return false;
    return tries >= HINTS_AFTER_ATTEMPTS;
}

/** The signed-in learner's session, when it is a learner's. */
export function learnerSession(): Session | null {
    if (!accountsEnabled()) return null;
    const session = accountSession.read();
    return session && session.role !== "teacher" ? session : null;
}

// ── Keeping the cache fresh ──────────────────────────────────────────────────
//
// A teacher may change the rules at any time, and the cache is only written when the learner opens
// the classroom. So a level page asks for the list once in a while: at most every few minutes per
// tab, and only for a signed-in learner who is in a class already, or whose classes this browser has
// never listed (signed in on a new device and went straight to a level). A learner known to be in
// no class never asks.

const REFRESH_KEY = "sql-mastery-classes-refreshed";
export const REFRESH_EVERY_MS = 5 * 60_000;

export async function refreshClassCache(now = Date.now()): Promise<void> {
    const session = learnerSession();
    if (!session) return;
    const raw = readClassCache();
    if (classCacheKnows(raw, session.username) && !cachedClassFor(raw, session.username)) return;
    try {
        const last = Number(sessionStorage.getItem(REFRESH_KEY) ?? 0);
        if (now - last < REFRESH_EVERY_MS) return;
        sessionStorage.setItem(REFRESH_KEY, String(now));
    } catch {
        return;
    }
    const result = await classroomApi.list(session.token);
    if (result.ok && accountSession.read()?.username === session.username) {
        rememberClasses(session.username, result.joined);
    }
}

export function useClassCacheRefresh(enabled: boolean) {
    useEffect(() => {
        if (enabled) void refreshClassCache();
    }, [enabled]);
}
