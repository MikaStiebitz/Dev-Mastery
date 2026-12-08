import type { MetadataRoute } from "next";

import { pageUrl } from "~/lib/site";

export const dynamic = "force-static";

/**
 * Everything may be crawled (the /_next files too: Google needs them to render the pages). The
 * copies of Git and SQL are kept out of the index with a header instead (scripts/stage-subpath.mjs),
 * which only works while they stay crawlable. The sitemap index lists every sitemap of the site.
 */
export default function robots(): MetadataRoute.Robots {
    return { rules: { userAgent: "*", allow: "/" }, sitemap: pageUrl("/sitemap.xml") };
}
