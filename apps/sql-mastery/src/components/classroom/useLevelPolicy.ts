"use client";

import { useSyncExternalStore } from "react";

import { levelPolicy, type LevelPolicy } from "~/lib/classPolicy";
import { cachedClassFor, readClassCache, subscribeClassCache } from "~/lib/classroom";
import { useProgress } from "~/lib/progress";

import { useClassroomAccount } from "./shared";

const onServer = () => null;

/**
 * The rules of the learner's class for one level, or null outside a class (signed out, a teacher,
 * a level the class does not follow, a build without accounts). Null during the server render and
 * hydration too, so the static HTML never depends on a class.
 */
export function useLevelPolicy(levelId: string): LevelPolicy | null {
    const account = useClassroomAccount();
    const progress = useProgress();
    const cache = useSyncExternalStore(subscribeClassCache, readClassCache, onServer);
    if (!account?.signedIn || account.role === "teacher") return null;
    return levelPolicy(cachedClassFor(cache, account.username), levelId, progress);
}
