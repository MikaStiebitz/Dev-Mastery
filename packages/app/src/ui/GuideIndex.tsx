import type { ComponentType, ReactNode } from "react";

import { plainGuideText, type Guide } from "../guide";

type LinkComponent = ComponentType<{ href: string; className?: string; children: ReactNode }>;

/**
 * The page body of an app's list of guides (wrap it in the app's page layout): a headline, a sentence about
 * what the guides are, and one card per guide. English text on a `lang="en"` element.
 */
export function GuideIndex({
    title,
    intro,
    guides,
    Link,
    guideHref,
}: {
    title: string;
    intro: string;
    guides: readonly Guide[];
    Link: LinkComponent;
    guideHref: (slug: string) => string;
}) {
    return (
        <div lang="en" dir="ltr" className="container mx-auto grid max-w-3xl gap-6 px-4 py-8 sm:py-12">
            <header className="grid gap-3">
                <h1 className="font-display text-gm-ink text-3xl leading-tight sm:text-4xl">{title}</h1>
                <p className="text-gm-ink-soft max-w-[68ch] leading-relaxed">{intro}</p>
            </header>
            <ul className="grid gap-3">
                {guides.map(guide => (
                    <li key={guide.slug}>
                        <Link
                            href={guideHref(guide.slug)}
                            className="border-gm-line bg-gm-night hover:border-gm-grape-hi focus-visible:outline-gm-cyan grid gap-1 rounded-[0.85rem] border-2 p-4 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2">
                            <span className="text-gm-ink text-lg font-bold">{plainGuideText(guide.title)}</span>
                            <span className="text-gm-ink-soft text-sm leading-relaxed">
                                {plainGuideText(guide.description)}
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
