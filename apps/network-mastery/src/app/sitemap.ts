import { guideSitemapEntries } from "@mastery/app/guide";
import type { MetadataRoute } from "next";

import { ALL_LEVELS, COURSES, examPath, levelPath } from "~/content";
import { SITE_URL } from "~/env";
import { GUIDES } from "~/content/guides";
import { guidePath, GUIDES_PATH } from "~/lib/guides";

export const dynamic = "force-static";

const url = (path: string) => `${SITE_URL}${path}`;

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        { url: url("/"), changeFrequency: "weekly", priority: 1 },
        ...guideSitemapEntries(GUIDES, { pageUrl: url, guidesPath: GUIDES_PATH, guidePath }),
        { url: url("/lab/"), changeFrequency: "monthly", priority: 0.6 },
        { url: url("/cheatsheet/"), changeFrequency: "monthly", priority: 0.6 },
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
