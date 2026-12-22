import type { AiLearnerSource, AiLevelResult } from "@mastery/account/aiLearner";

import { catalogLevel, completedRefs, levelCatalog, levelHref, levelRef, parseLevelRef } from "~/lib/classroom";
import type { UserProgress } from "~/types";

/**
 * Git Mastery as the AI tutor sees it: the three courses with their levels (links in the game's own
 * `/<stage>?stage=<Key>&level=<n>` shape) and the levels cleared on this device, with their stars.
 */
export function gitLearnerSource(
    translate: (key: string) => string,
    readProgress: () => UserProgress,
    basePath: string,
): AiLearnerSource {
    const base = basePath.replace(/\/+$/, "");
    return {
        outline: () =>
            levelCatalog().map(course => ({
                title: translate(course.nameKey),
                tier: course.id,
                levels: course.stages.flatMap(stage =>
                    stage.levels.map(level => ({
                        id: level.ref,
                        title: `${translate(stage.nameKey)}: ${translate(level.nameKey)}`,
                        href: `${base}${levelHref(level.ref) ?? "/"}`,
                    })),
                ),
            })),
        results: () => {
            const progress = readProgress();
            const out: Record<string, AiLevelResult> = {};
            for (const ref of completedRefs(progress.completedLevels ?? {})) {
                out[ref] = { stars: progress.levelStars?.[ref] ?? 1 };
            }
            return out;
        },
        levelAt: (_pathname, search) => {
            const params = new URLSearchParams(search);
            const stage = params.get("stage");
            const level = Number(params.get("level"));
            if (!stage || !Number.isInteger(level)) return null;
            const ref = levelRef(stage, level);
            return parseLevelRef(ref) && catalogLevel(ref) ? ref : null;
        },
    };
}
