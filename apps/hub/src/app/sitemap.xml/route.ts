import { sitemapIndexXml } from "~/lib/seo";

export const dynamic = "force-static";

/** The sitemap index: submit this one address to Google Search Console. */
export function GET() {
    return new Response(sitemapIndexXml(), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
