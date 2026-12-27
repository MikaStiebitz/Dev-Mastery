import { ArrowRight, Clock } from "lucide-react";
import type { ComponentType, ReactNode } from "react";

import { guideWordCount, jsonLdScript, type Guide, type GuideBlock } from "../guide";

type LinkComponent = ComponentType<{ href: string; className?: string; children: ReactNode }>;

/** A name with a hyphen (`p-6`) that would be torn apart there at the end of a line. */
const HYPHENATED = /^(?=.{2,24}$)\S*-\S*$/;

/** `code` and **bold** in a guide text. Nothing else, so a text can never carry HTML into the page. */
function Marked({ text }: { text: string }) {
    return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, index) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
            const code = part.slice(1, -1);
            return (
                <code
                    key={index}
                    className={`bg-gm-void border-gm-line text-gm-cyan rounded-md border px-[0.4em] py-[0.05em] [font-family:var(--font-code)] text-[0.875em] ${
                        HYPHENATED.test(code) ? "whitespace-nowrap" : "[overflow-wrap:anywhere]"
                    }`}>
                    {code}
                </code>
            );
        }
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return (
                <strong key={index} className="text-gm-ink font-semibold">
                    <Marked text={part.slice(2, -2)} />
                </strong>
            );
        }
        return part;
    });
}

function Block({ block }: { block: GuideBlock }) {
    switch (block.kind) {
        case "p":
            return (
                <p className="text-gm-ink-soft max-w-[68ch] leading-relaxed">
                    <Marked text={block.text} />
                </p>
            );
        case "tip":
            return (
                <p className="border-gm-gold-edge bg-gm-night text-gm-ink-soft max-w-[68ch] rounded-[0.7rem] border-2 border-dashed px-3 py-2 text-sm leading-relaxed">
                    <Marked text={block.text} />
                </p>
            );
        case "list":
            return (
                <ul className="text-gm-ink-soft marker:text-gm-ink-dim grid max-w-[68ch] list-disc gap-1.5 ps-5 leading-relaxed">
                    {block.items.map((item, index) => (
                        <li key={index}>
                            <Marked text={item} />
                        </li>
                    ))}
                </ul>
            );
        case "code":
            return (
                <figure className="min-w-0">
                    <pre
                        dir="ltr"
                        className="gm-inset overflow-x-auto p-3 [font-family:var(--font-code)] text-sm leading-relaxed">
                        <code>{block.code}</code>
                    </pre>
                    {block.caption && <figcaption className="text-gm-ink-dim mt-1 text-xs">{block.caption}</figcaption>}
                </figure>
            );
    }
}

export interface GuideArticleProps {
    guide: Guide;
    /** Every guide of the app, to name the related ones. */
    guides: readonly Guide[];
    /** The app's link component (`next/link`), so the base path is applied. */
    Link: LinkComponent;
    /** The app's name and the addresses the breadcrumb and the links use. */
    appName: string;
    homeHref: string;
    guidesHref: string;
    guideHref: (slug: string) => string;
    /** The playable level the guide ends in. */
    play: {
        href: string;
        title: string;
        goal: string;
        /** What the exercise is like, one sentence; the default fits any app. */
        how?: string;
        /** The level is in the Pro part of its course: the page must not call it free. */
        pro?: boolean;
    };
    /** A live example, shown under the introduction. */
    demo?: ReactNode;
    /** The structured data of the page, already built (see `guideJsonLd`). */
    jsonLd: unknown;
}

/**
 * The page body of a guide (wrap it in the app's page layout): breadcrumb, headline, a short contents
 * list, the sections, an optional live demo, the questions, the playable exercise and the related guides.
 * English text on an `lang="en"` element, whatever language the app around it is in.
 */
export function GuideArticle({
    guide,
    guides,
    Link,
    appName,
    homeHref,
    guidesHref,
    guideHref,
    play,
    demo,
    jsonLd,
}: GuideArticleProps) {
    const minutes = Math.max(2, Math.round(guideWordCount(guide) / 200));
    const related = guide.related.flatMap(slug => guides.find(entry => entry.slug === slug) ?? []);
    return (
        <article lang="en" dir="ltr" className="container mx-auto grid max-w-3xl gap-8 px-4 py-8 sm:py-12">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />

            <header className="grid gap-4">
                <nav aria-label="Breadcrumb" className="text-gm-ink-dim flex flex-wrap items-center gap-1.5 text-sm">
                    <Link href={homeHref} className="hover:text-gm-ink underline-offset-4 hover:underline">
                        {appName}
                    </Link>
                    <span aria-hidden="true">/</span>
                    <Link href={guidesHref} className="hover:text-gm-ink underline-offset-4 hover:underline">
                        Guides
                    </Link>
                </nav>
                <h1 className="font-display text-gm-ink text-3xl leading-tight [overflow-wrap:anywhere] sm:text-4xl">
                    {guide.title}
                </h1>
                <p className="text-gm-ink-dim flex items-center gap-2 text-xs font-semibold">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {minutes} min read · updated <time dateTime={guide.updated}>{guide.updated}</time>
                </p>
                <div className="grid gap-3">
                    {guide.intro.map((text, index) => (
                        <p
                            key={index}
                            className={`max-w-[68ch] leading-relaxed ${index === 0 ? "text-gm-ink text-lg" : "text-gm-ink-soft"}`}>
                            <Marked text={text} />
                        </p>
                    ))}
                </div>
            </header>

            {demo}

            <nav aria-label="On this page" className="border-gm-line bg-gm-night rounded-[0.85rem] border-2 p-4">
                <p className="text-gm-ink-dim mb-2 text-xs font-bold tracking-wide uppercase">On this page</p>
                <ol className="text-gm-ink-soft grid gap-1 text-sm">
                    {guide.sections.map(section => (
                        <li key={section.id}>
                            <a
                                href={`#${section.id}`}
                                className="hover:text-gm-lime underline-offset-4 hover:underline">
                                {section.heading}
                            </a>
                        </li>
                    ))}
                    <li>
                        <a href="#questions" className="hover:text-gm-lime underline-offset-4 hover:underline">
                            Questions people ask
                        </a>
                    </li>
                </ol>
            </nav>

            {guide.sections.map(section => (
                <section
                    key={section.id}
                    id={section.id}
                    aria-labelledby={`${section.id}-title`}
                    className="grid scroll-mt-24 gap-3">
                    <h2 id={`${section.id}-title`} className="font-display text-gm-ink text-2xl">
                        {section.heading}
                    </h2>
                    {section.blocks.map((block, index) => (
                        <Block key={index} block={block} />
                    ))}
                </section>
            ))}

            <section id="questions" aria-labelledby="questions-title" className="grid scroll-mt-24 gap-4">
                <h2 id="questions-title" className="font-display text-gm-ink text-2xl">
                    Questions people ask
                </h2>
                {guide.faq.map(item => (
                    <div key={item.q} className="grid gap-1">
                        <h3 className="text-gm-ink text-lg font-bold">{item.q}</h3>
                        <p className="text-gm-ink-soft max-w-[68ch] leading-relaxed">
                            <Marked text={item.a} />
                        </p>
                    </div>
                ))}
            </section>

            <section
                aria-labelledby="play-title"
                className="border-gm-lime-edge bg-gm-night grid gap-3 rounded-[0.85rem] border-2 p-5">
                <h2 id="play-title" className="font-display text-gm-ink text-xl">
                    Now solve it yourself
                </h2>
                <p className="text-gm-ink-soft max-w-[68ch] leading-relaxed">
                    <strong className="text-gm-ink font-semibold">{play.title}</strong>: {play.goal}{" "}
                    {play.how ??
                        "You work through it on the page, it checks your answers in your browser, and your progress is saved on your device."}{" "}
                    {play.pro
                        ? "This one is in the Pro part of the course (Dev Mastery Pro is a single payment, not a subscription). The first levels of every Pro course are free to try."
                        : "It is free."}
                </p>
                <div>
                    <Link href={play.href} className="btn-arcade btn-arcade-lime">
                        {play.pro ? "See the exercise" : "Start the exercise"}
                        <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                    </Link>
                </div>
            </section>

            {related.length > 0 && (
                <nav aria-labelledby="related-title" className="grid gap-2">
                    <h2 id="related-title" className="font-display text-gm-ink text-xl">
                        Keep reading
                    </h2>
                    <ul className="grid gap-1.5">
                        {related.map(entry => (
                            <li key={entry.slug}>
                                <Link
                                    href={guideHref(entry.slug)}
                                    className="text-gm-cyan font-semibold underline-offset-4 hover:underline">
                                    {entry.title}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            )}
        </article>
    );
}
