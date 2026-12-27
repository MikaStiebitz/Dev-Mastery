import { guideSitemapEntries } from "@mastery/app/guide";
import type { MetadataRoute } from "next";

import { pythonApp } from "~/app.config";
import { ALL_LEVELS } from "~/content";
import { GUIDES } from "~/content/guides";
import { guidePath, GUIDES_PATH } from "~/lib/guides";
import { pageUrl } from "~/lib/site";

export const dynamic = "force-static";

/** Every page as the static export serves it, with the trailing slash that is its canonical form. */
export default function sitemap(): MetadataRoute.Sitemap {
    return [
        { url: pageUrl("/"), changeFrequency: "weekly", priority: 1 },
        ...guideSitemapEntries(GUIDES, { pageUrl, guidesPath: GUIDES_PATH, guidePath }),
        { url: pageUrl("/playground/"), changeFrequency: "monthly", priority: 0.6 },
        { url: pageUrl("/exam/"), changeFrequency: "monthly", priority: 0.5 },
        ...pythonApp.courses.map(course => ({
            url: pageUrl(`/exam/${course.id}/`),
            changeFrequency: "monthly" as const,
            priority: 0.4,
        })),
        { url: pageUrl("/cheatsheet/"), changeFrequency: "monthly", priority: 0.6 },
        { url: pageUrl("/achievements/"), changeFrequency: "monthly", priority: 0.3 },
        ...ALL_LEVELS.map(level => ({
            url: pageUrl(`/levels/${level.id}/`),
            changeFrequency: "monthly" as const,
            priority: 0.5,
        })),
    ];
}
