import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
    appSitemapUrl,
    hubSitemapUrls,
    hubSitemapXml,
    indexableApps,
    jsonLdScript,
    LOGO_PATH,
    OG_IMAGE,
    siteJsonLd,
    sitemapIndexXml,
} from "~/lib/seo";

const PUBLIC = join(__dirname, "../../public");

describe("which apps are indexed under the hub", () => {
    it("lists the apps without a domain, never Git or SQL", () => {
        const ids = indexableApps().map(app => app.id);
        expect(ids).toContain("python");
        expect(ids).not.toContain("git");
        expect(ids).not.toContain("sql");
        for (const app of indexableApps()) expect(app.domain).toBeNull();
    });

    // Without a canonical link Google has to guess which of two similar pages is the real one, and
    // reported 14 of them as "duplicate, user did not select a canonical" (2026-12-18).
    it("gives every indexable app a canonical link on each page, and keeps certificates out of search", () => {
        const repo = join(__dirname, "../../../..");
        for (const app of indexableApps()) {
            const dir = join(repo, "apps", app.id === "api" ? "api-mastery" : `${app.id}-mastery`, "src/app");
            expect(readFileSync(join(dir, "layout.tsx"), "utf8"), app.id).toContain('canonical: "./"');
            const certificate = join(dir, "certificate/[course]/page.tsx");
            if (existsSync(certificate)) expect(readFileSync(certificate, "utf8"), app.id).toContain("index: false");
        }
    });

    it("puts the hub and every indexable app front page in the hub sitemap, with https and a trailing slash", () => {
        const urls = hubSitemapUrls();
        expect(urls[0]).toBe("https://devmastery.org/");
        expect(urls).toContain("https://devmastery.org/python/");
        for (const url of urls) expect(url).toMatch(/^https:\/\/devmastery\.org\/.*\/$|^https:\/\/devmastery\.org\/$/);
        expect(urls).not.toContain("https://devmastery.org/git/");
        expect(hubSitemapXml()).toContain("<loc>https://devmastery.org/python/</loc>");
    });

    it("points the index at the hub list and at each indexable app's own sitemap", () => {
        const xml = sitemapIndexXml();
        expect(xml).toContain("<loc>https://devmastery.org/sitemap-hub.xml</loc>");
        for (const app of indexableApps()) expect(xml).toContain(`<loc>${appSitemapUrl(app)}</loc>`);
        expect(xml).not.toContain("/git/sitemap.xml");
        expect(xml).not.toContain("/sql/sitemap.xml");
    });
});

describe("structured data", () => {
    it("names the site and its logo for Google", () => {
        const graph = (siteJsonLd()["@graph"] as Record<string, unknown>[]) ?? [];
        const website = graph.find(node => node["@type"] === "WebSite");
        const organization = graph.find(node => node["@type"] === "Organization");
        expect(website).toMatchObject({ name: "Dev Mastery", url: "https://devmastery.org/" });
        expect(organization).toMatchObject({
            name: "Dev Mastery",
            logo: { url: `https://devmastery.org${LOGO_PATH}` },
        });
    });

    it("cannot close its script tag", () => {
        expect(jsonLdScript({ name: "</script><script>alert(1)" })).not.toContain("</script>");
    });
});

describe("the icon and preview files exist", () => {
    it.each([
        LOGO_PATH,
        OG_IMAGE.url,
        "/favicon.ico",
        "/icon.svg",
        "/icon-192.png",
        "/icon-512.png",
        "/icon-maskable-512.png",
        "/apple-touch-icon.png",
    ])("%s", path => {
        expect(existsSync(join(PUBLIC, path))).toBe(true);
    });

    it("keeps three sizes in favicon.ico, the largest 48 px", () => {
        const ico = readFileSync(join(PUBLIC, "favicon.ico"));
        expect(ico.readUInt16LE(2)).toBe(1);
        expect(ico.readUInt16LE(4)).toBe(3);
        const sizes = [0, 1, 2].map(i => ico[6 + i * 16] || 256);
        expect(sizes.sort((a, b) => a - b)).toEqual([16, 32, 48]);
    });
});
