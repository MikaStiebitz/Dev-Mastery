import type { MetadataRoute } from "next";

import { pageUrl } from "~/lib/site";

export const dynamic = "force-static";

/**
 * Only the hub's own page. /git and /sql are copies of the games whose canonical links point at their
 * own domains, so search engines index gitmastery.me and sqlmastery.app, not the copies.
 */
export default function sitemap(): MetadataRoute.Sitemap {
    return [{ url: pageUrl("/"), changeFrequency: "weekly", priority: 1 }];
}
