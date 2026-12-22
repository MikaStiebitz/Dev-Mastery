"use client";

import { levelIdFromPath, type AiLearnerSource, type AiOutlineCourse } from "@mastery/account/aiLearner";
import { useAiLearner } from "@mastery/account/aiContext";
import { useMemo } from "react";

import { localize } from "./registry";
import type { ProgressStore } from "./store";

/**
 * A `defineApp` app as the AI tutor sees it: its courses and levels (links under the app's base path)
 * and the results in its save on this device. See `@mastery/account/aiLearner`.
 */
export function appLearnerSource(store: ProgressStore, language: string, basePath: string): AiLearnerSource {
    const app = store.app;
    const base = basePath.replace(/\/+$/, "");
    let outline: readonly AiOutlineCourse[] | null = null;
    return {
        outline() {
            outline ??= app.courses.map(course => ({
                title: localize(course.title, language),
                tier: course.tier,
                levels: course.levels.map(level => ({
                    id: level.id,
                    title: localize(level.title, language),
                    href: `${base}/levels/${level.id}/`,
                })),
            }));
            return outline;
        },
        results() {
            return store.read().levels;
        },
        levelAt(pathname) {
            const id = levelIdFromPath(pathname);
            return id && app.findLevel(id) ? id : null;
        },
    };
}

/** Tell the tutor about this app's progress. Call once where the app mounts `<AiAssistant>`. */
export function useAppAiLearner(store: ProgressStore, language: string, basePath: string): void {
    const source = useMemo(() => appLearnerSource(store, language, basePath), [store, language, basePath]);
    useAiLearner(source);
}
