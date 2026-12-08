import { hubSitemapXml } from "~/lib/seo";

export const dynamic = "force-static";

/** The hub's own pages. The games under it list theirs in their own sitemap.xml (see lib/seo.ts). */
export function GET() {
    return new Response(hubSitemapXml(), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
