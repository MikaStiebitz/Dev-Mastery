import { levelIdFromPath, type AiLearnerSource } from "@mastery/account/aiLearner";

import { COURSES, findLevel } from "~/content";
import { readProgress } from "~/lib/progress";

/** SQL Mastery as the AI tutor sees it: every course with its levels, and the results on this device. */
export function sqlLearnerSource(language: string, basePath: string): AiLearnerSource {
    const pick = (text: { en: string; de: string }) => (language === "de" ? text.de : text.en);
    const base = basePath.replace(/\/+$/, "");
    return {
        outline: () =>
            COURSES.map(course => ({
                title: pick(course.title),
                tier: course.tier,
                levels: course.stages.flatMap(stage =>
                    stage.levels.map(level => ({
                        id: level.id,
                        title: pick(level.title),
                        href: `${base}/levels/${level.id}/`,
                    })),
                ),
            })),
        results: () => readProgress().levels,
        levelAt: pathname => {
            const id = levelIdFromPath(pathname);
            return id && findLevel(id) ? id : null;
        },
    };
}
