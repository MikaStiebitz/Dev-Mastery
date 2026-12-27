import type { Metadata } from "next";
import Link from "next/link";

import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";
import { GUIDES } from "~/content/guides";
import { guidePath } from "~/lib/guides";

export const metadata: Metadata = {
    title: "CSS and Tailwind guides with live examples | Frontend Mastery",
    description:
        "Short guides to the CSS and Tailwind questions people search for: media queries, flexbox, grid areas, border radius, sizing and units. Each one ends in a playable exercise.",
};

export default function GuidesPage() {
    return (
        <PageLayout>
            <PageTitle texts={["Guides"]} />
            <div lang="en" dir="ltr" className="container mx-auto grid max-w-3xl gap-6 px-4 py-8 sm:py-12">
                <header className="grid gap-3">
                    <h1 className="font-display text-gm-ink text-3xl leading-tight sm:text-4xl">
                        CSS and Tailwind guides
                    </h1>
                    <p className="text-gm-ink-soft max-w-[68ch] leading-relaxed">
                        Plain explanations of the things people look up while they build: what a property does, which
                        values exist and why a layout does not behave. Every guide has a live example you can edit and
                        ends in an exercise that checks your code in the browser.
                    </p>
                </header>
                <ul className="grid gap-3">
                    {GUIDES.map(guide => (
                        <li key={guide.slug}>
                            <Link
                                href={guidePath(guide.slug)}
                                className="border-gm-line bg-gm-night hover:border-gm-grape-hi focus-visible:outline-gm-cyan grid gap-1 rounded-[0.85rem] border-2 p-4 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2">
                                <span className="text-gm-ink text-lg font-bold">{guide.title}</span>
                                <span className="text-gm-ink-soft text-sm leading-relaxed">
                                    {guide.description.replace(/`/g, "")}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </PageLayout>
    );
}
