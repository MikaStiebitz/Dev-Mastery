import type { MetadataRoute } from "next";

import { ALL_LEVELS, COURSES, examPath, levelPath } from "~/content";
import { SITE_URL } from "~/env";

export const dynamic = "force-static";

const url = (path: string) => `${SITE_URL}${path}`;

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        { url: url("/"), changeFrequency: "weekly", priority: 1 },
        { url: url("/cheatsheet/"), changeFrequency: "monthly", priority: 0.6 },
        { url: url("/directory/"), changeFrequency: "monthly", priority: 0.7 },
        { url: url("/presets/"), changeFrequency: "monthly", priority: 0.7 },
        { url: url("/news/"), changeFrequency: "daily", priority: 0.7 },
        { url: url("/achievements/"), changeFrequency: "monthly", priority: 0.3 },
        ...COURSES.map(course => ({
            url: url(examPath(course.id)),
            changeFrequency: "monthly" as const,
            priority: 0.4,
        })),
        ...ALL_LEVELS.map(entry => ({
            url: url(levelPath(entry.level.id)),
            changeFrequency: "monthly" as const,
            priority: 0.5,
        })),
    ];
}
