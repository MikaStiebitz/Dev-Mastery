import type { MetadataRoute } from "next";

import { ALL_LEVELS, levelPath } from "~/content";
import { EXAMS, examPath } from "~/content/exams";
import { CHEATSHEET_PATH } from "~/lib/cheatsheet/entries";
import { ERROR_ENTRIES } from "~/lib/errors/entries";
import { errorPath } from "~/lib/errors/links";
import { CHAPTER_SLUGS, chapterPath } from "~/lib/learn/chapters";
import { pageUrl } from "~/lib/site";

export const dynamic = "force-static";

/** Every page as the static export serves it, with the trailing slash that is its canonical form. */
export default function sitemap(): MetadataRoute.Sitemap {
    return [
        { url: pageUrl("/"), changeFrequency: "weekly", priority: 1 },
        { url: pageUrl("/learn/"), changeFrequency: "monthly", priority: 0.8 },
        ...CHAPTER_SLUGS.map(slug => ({
            url: pageUrl(chapterPath(slug)),
            changeFrequency: "monthly" as const,
            priority: 0.7,
        })),
        { url: pageUrl("/playground/"), changeFrequency: "monthly", priority: 0.6 },
        { url: pageUrl(CHEATSHEET_PATH), changeFrequency: "monthly", priority: 0.7 },
        { url: pageUrl("/arcade/"), changeFrequency: "monthly", priority: 0.5 },
        { url: pageUrl("/shop/"), changeFrequency: "monthly", priority: 0.4 },
        ...EXAMS.map(exam => ({
            url: pageUrl(examPath(exam.course)),
            changeFrequency: "monthly" as const,
            priority: 0.5,
        })),
        { url: pageUrl("/errors/"), changeFrequency: "monthly", priority: 0.6 },
        ...ERROR_ENTRIES.map(entry => ({
            url: pageUrl(errorPath(entry.slug)),
            changeFrequency: "monthly" as const,
            priority: 0.5,
        })),
        { url: pageUrl("/achievements/"), changeFrequency: "monthly", priority: 0.3 },
        { url: pageUrl("/leaderboard/"), changeFrequency: "daily", priority: 0.3 },
        ...ALL_LEVELS.map(entry => ({
            url: pageUrl(levelPath(entry.level.id)),
            changeFrequency: "monthly" as const,
            priority: 0.5,
        })),
    ];
}
