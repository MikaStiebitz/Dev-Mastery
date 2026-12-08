import type { MetadataRoute } from "next";

import { ALL_LEVEL_IDS, COURSES } from "~/content";
import { levelPath } from "~/lib/levels";
import { pageUrl } from "~/lib/site";

export const dynamic = "force-static";

/** Every page as the static export serves it, with the trailing slash that is its canonical form. */
export default function sitemap(): MetadataRoute.Sitemap {
    const fixed = [
        ["/", 1],
        ["/battles/", 0.7],
        ["/playground/", 0.6],
        ["/components/", 0.7],
        ["/inspiration/", 0.6],
        ["/rules/", 0.7],
        ["/exam/", 0.4],
        ["/cheatsheet/", 0.6],
        ["/achievements/", 0.3],
    ] as const;
    return [
        ...fixed.map(([path, priority]) => ({ url: pageUrl(path), changeFrequency: "monthly" as const, priority })),
        ...COURSES.map(course => ({
            url: pageUrl(`/exam/${course.id}/`),
            changeFrequency: "monthly" as const,
            priority: 0.4,
        })),
        ...ALL_LEVEL_IDS.map(id => ({
            url: pageUrl(levelPath(id)),
            changeFrequency: "monthly" as const,
            priority: 0.5,
        })),
    ];
}
