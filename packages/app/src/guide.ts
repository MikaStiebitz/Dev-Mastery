/**
 * Guides: long-form pages for what people type into a search engine ("media queries responsive
 * breakpoints"). A level is an interactive page with little text; a guide explains one topic in prose,
 * shows the code, answers the questions people ask next, and ends in the playable level.
 *
 * The same shape in every app. The page component is `<GuideArticle>` (`@mastery/app/GuideArticle`);
 * `validateGuides` keeps the data honest in each app's tests.
 *
 * Guides are written in English only, on purpose: they answer English searches, and the app shell
 * around them is translated as everywhere else. Text uses `code` and **bold**, nothing else.
 */

export type GuideBlock =
    | { kind: "p"; text: string }
    | {
          kind: "code";
          lang: "css" | "html" | "js" | "rust" | "python" | "cpp" | "bash" | "text";
          code: string;
          caption?: string;
      }
    | { kind: "list"; items: readonly string[] }
    | { kind: "tip"; text: string };

export interface GuideSection {
    /** The anchor of the heading: lowercase words and hyphens. */
    id: string;
    heading: string;
    blocks: readonly GuideBlock[];
}

export interface Guide {
    /** The last path segment: `/guides/<slug>/`. */
    slug: string;
    /** The page's H1, written like the search it answers. */
    title: string;
    /** The meta description: what the page gives, in one or two sentences (up to about 160 characters). */
    description: string;
    /** The level the guide ends in. */
    levelId: string;
    /** The paragraphs above the first heading; the first one answers the question in a sentence or two. */
    intro: readonly string[];
    sections: readonly GuideSection[];
    /** The questions people ask next, each answered in a few sentences. */
    faq: readonly { q: string; a: string }[];
    /** Slugs of the guides to read next. */
    related: readonly string[];
    /** When the text last changed, `YYYY-MM-DD`. */
    updated: string;
}

/** The text of a block as words, markup removed. */
function blockText(block: GuideBlock): string {
    if (block.kind === "list") return block.items.join(" ");
    return block.kind === "code" ? block.code : block.text;
}

/** How many words the page has in prose and code, for the checks and for the structured data. */
export function guideWordCount(guide: Guide): number {
    const parts = [
        guide.title,
        ...guide.intro,
        ...guide.sections.flatMap(section => [section.heading, ...section.blocks.map(blockText)]),
        ...guide.faq.flatMap(item => [item.q, item.a]),
    ];
    return parts.join(" ").split(/\s+/).filter(Boolean).length;
}

/** The text without `code` and **bold** marks, for a meta tag or structured data. */
export function plainGuideText(text: string): string {
    return text.replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1");
}

/** The structured data of a guide page: an article with its breadcrumb, for `<script type="application/ld+json">`. */
export function guideJsonLd(options: {
    guide: Guide;
    url: string;
    appName: string;
    appUrl: string;
    guidesUrl: string;
    publisher: string;
    publisherUrl: string;
}): Record<string, unknown> {
    const { guide, url, appName, appUrl, guidesUrl, publisher, publisherUrl } = options;
    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Article",
                "@id": `${url}#article`,
                headline: guide.title,
                description: guide.description,
                inLanguage: "en",
                dateModified: guide.updated,
                mainEntityOfPage: url,
                wordCount: guideWordCount(guide),
                author: { "@type": "Organization", name: publisher, url: publisherUrl },
                publisher: { "@type": "Organization", name: publisher, url: publisherUrl },
            },
            {
                "@type": "BreadcrumbList",
                itemListElement: [
                    { "@type": "ListItem", position: 1, name: appName, item: appUrl },
                    { "@type": "ListItem", position: 2, name: "Guides", item: guidesUrl },
                    { "@type": "ListItem", position: 3, name: guide.title, item: url },
                ],
            },
        ],
    };
}

/** JSON for a `<script type="application/ld+json">`: "<" is escaped so no text can close the tag. */
export function jsonLdScript(data: unknown): string {
    return JSON.stringify(data).replace(/</g, "\\u003c");
}

export interface GuideCheckOptions {
    /** Every level id of the app. */
    levelIds: ReadonlySet<string>;
    /** The fewest words a guide may have: thinner pages are what search engines skip. */
    minWords?: number;
}

/** What is wrong with the guides, in words, for a test to print; an empty list means fine. */
export function validateGuides(guides: readonly Guide[], { levelIds, minWords = 450 }: GuideCheckOptions): string[] {
    const problems: string[] = [];
    const slugs = new Set(guides.map(guide => guide.slug));
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const guide of guides) {
        const at = `guide "${guide.slug}"`;
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(guide.slug))
            problems.push(`${at}: the slug must be lowercase words and hyphens`);
        if (slugs.size !== guides.length) problems.push(`${at}: slugs must be unique`);
        if (!levelIds.has(guide.levelId)) problems.push(`${at}: level "${guide.levelId}" does not exist`);
        if (titles.has(guide.title)) problems.push(`${at}: another guide has the same title`);
        titles.add(guide.title);
        if (descriptions.has(guide.description)) problems.push(`${at}: another guide has the same description`);
        descriptions.add(guide.description);
        if (guide.description.length < 70 || guide.description.length > 160)
            problems.push(`${at}: the description is ${guide.description.length} characters, aim for 70 to 160`);
        if (guide.title.length > 80) problems.push(`${at}: the title is too long for a heading`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(guide.updated)) problems.push(`${at}: "updated" must be YYYY-MM-DD`);
        if (guide.intro.length === 0) problems.push(`${at}: it needs an intro`);
        if (guide.sections.length < 3) problems.push(`${at}: it needs at least three sections`);
        if (guide.faq.length < 3) problems.push(`${at}: it needs at least three questions`);
        const ids = new Set<string>();
        for (const section of guide.sections) {
            if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(section.id))
                problems.push(`${at}: section id "${section.id}" is not a slug`);
            if (ids.has(section.id)) problems.push(`${at}: section id "${section.id}" is used twice`);
            ids.add(section.id);
            if (!section.blocks.some(block => block.kind === "p" || block.kind === "list"))
                problems.push(`${at}: section "${section.id}" has no text`);
        }
        if (!guide.sections.some(section => section.blocks.some(block => block.kind === "code")))
            problems.push(`${at}: it needs at least one code example`);
        for (const related of guide.related) {
            if (!slugs.has(related)) problems.push(`${at}: related guide "${related}" does not exist`);
            if (related === guide.slug) problems.push(`${at}: it lists itself as related`);
        }
        const words = guideWordCount(guide);
        if (words < minWords) problems.push(`${at}: ${words} words, the minimum is ${minWords}`);
        // The page must not promise what the writer did not check: no placeholder text slips through.
        const all = JSON.stringify(guide);
        if (/\b(TODO|lorem|FIXME)\b/i.test(all)) problems.push(`${at}: it still has placeholder text`);
    }
    return problems;
}

/**
 * Examples that would not work when copied: unbalanced braces or parentheses, and (for `html`) an opening
 * tag without its closing tag. A rough check, enough to catch a slip in a long text; `text` examples
 * (console sessions, tables) are skipped because a prompt or a pattern may leave a bracket open.
 */
export function guideCodeProblems(guides: readonly Guide[]): string[] {
    const problems: string[] = [];
    for (const guide of guides) {
        for (const section of guide.sections) {
            for (const block of section.blocks) {
                if (block.kind !== "code" || block.lang === "text") continue;
                const at = `${guide.slug}/${section.id}`;
                const count = (char: string) => block.code.split(char).length - 1;
                if (count("{") !== count("}")) problems.push(`${at}: braces are not balanced`);
                if (count("(") !== count(")")) problems.push(`${at}: parentheses are not balanced`);
                if (block.lang === "html") {
                    const opened = (block.code.match(/<(?!\/|!|img|br|input|meta|link)[a-z][a-z0-9]*/g) ?? []).length;
                    const closed = (block.code.match(/<\/[a-z][a-z0-9]*>/g) ?? []).length;
                    if (opened !== closed) problems.push(`${at}: an html tag is not closed`);
                }
            }
        }
    }
    return problems;
}

/** The sitemap entries of an app's guides: the index and one page per guide. */
export function guideSitemapEntries(
    guides: readonly Guide[],
    options: { pageUrl: (path: string) => string; guidesPath: string; guidePath: (slug: string) => string },
) {
    const { pageUrl, guidesPath, guidePath } = options;
    return [
        { url: pageUrl(guidesPath), changeFrequency: "monthly" as const, priority: 0.8 },
        ...guides.map(guide => ({
            url: pageUrl(guidePath(guide.slug)),
            lastModified: guide.updated,
            changeFrequency: "monthly" as const,
            priority: 0.8,
        })),
    ];
}
