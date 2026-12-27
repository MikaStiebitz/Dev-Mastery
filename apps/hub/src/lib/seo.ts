import { LIVE_APPS, type MasteryAppEntry } from "@mastery/app/registry";

import { pageUrl, REPOSITORY_URL } from "~/lib/site";

/**
 * What search engines and link previews know about devmastery.org: the name, the description, the
 * images and the structured data. The hub's page text lives in translations/; this is the one place
 * for the English text a crawler reads (a static export serves one HTML, and it is English).
 */

export const SITE_NAME = "Dev Mastery";

export const SITE_DESCRIPTION =
    "Free browser games that teach real developer tools: Git, SQL, Terminal, Python, Rust and more. Type real commands and code, no install, no account.";

/** The link-preview picture (public/og-cover.png), 1200 by 630. */
export const OG_IMAGE = {
    url: "/og-cover.png",
    width: 1200,
    height: 630,
    alt: "Dev Mastery: learn Git, SQL, Python and more by playing",
} as const;

/** The square logo for structured data (public/logo-512.png). */
export const LOGO_PATH = "/logo-512.png";

/**
 * The apps whose copy under the hub is their only home, so search engines may index it: the ones
 * without a domain of their own. Git and SQL keep gitmastery.me and sqlmastery.app as the indexed
 * homes, and their /git and /sql copies send `X-Robots-Tag: noindex` (scripts/stage-subpath.mjs).
 * An app listed here must be staged with `--indexable` in .github/workflows/deploy-hub.yml.
 */
export function indexableApps(apps: readonly MasteryAppEntry[] = LIVE_APPS): MasteryAppEntry[] {
    return apps.filter(app => app.domain === null);
}

/** Each app builds its own sitemap.xml (every level page) under its path. */
export function appSitemapUrl(app: MasteryAppEntry): string {
    return pageUrl(`${app.path}sitemap.xml`);
}

/** The hub's own sitemap: its home page and the front page of every indexable app. */
export function hubSitemapUrls(): string[] {
    return [pageUrl("/"), pageUrl("/pro/"), ...indexableApps().map(app => pageUrl(app.path))];
}

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8"?>\n';

function escapeXml(text: string): string {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** /sitemap.xml: the one address to submit; it points at the hub's page list and at each app's sitemap. */
export function sitemapIndexXml(): string {
    const locations = [pageUrl("/sitemap-hub.xml"), ...indexableApps().map(appSitemapUrl)];
    const entries = locations.map(loc => `  <sitemap><loc>${escapeXml(loc)}</loc></sitemap>`).join("\n");
    return `${XML_HEAD}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</sitemapindex>\n`;
}

/** /sitemap-hub.xml: the hub's own pages. */
export function hubSitemapXml(): string {
    const entries = hubSitemapUrls()
        .map(loc => `  <url><loc>${escapeXml(loc)}</loc></url>`)
        .join("\n");
    return `${XML_HEAD}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

/**
 * The structured data on the home page. `WebSite` with a `name` is what Google reads for the site
 * name in its results; `Organization` with a `logo` is what it may show as the site's logo.
 */
export function siteJsonLd(): Record<string, unknown> {
    const home = pageUrl("/");
    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Organization",
                "@id": `${home}#organization`,
                name: SITE_NAME,
                url: home,
                logo: { "@type": "ImageObject", url: pageUrl(LOGO_PATH), width: 512, height: 512 },
                sameAs: [REPOSITORY_URL],
            },
            {
                "@type": "WebSite",
                "@id": `${home}#website`,
                url: home,
                name: SITE_NAME,
                alternateName: ["DevMastery"],
                description: SITE_DESCRIPTION,
                inLanguage: ["en", "de", "es", "fa", "hi", "pt-BR", "tr"],
                publisher: { "@id": `${home}#organization` },
            },
        ],
    };
}

/** JSON for a <script type="application/ld+json">: "<" is escaped so no value can close the tag. */
export function jsonLdScript(data: unknown): string {
    return JSON.stringify(data).replace(/</g, "\\u003c");
}
