import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LevelView } from "~/components/LevelView";
import { PageLayout } from "~/components/layout/PageLayout";
import { ALL_LEVELS, findLevelContent } from "~/content/courses";
import { pageUrl } from "~/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
    return ALL_LEVELS.map(entry => ({ id: entry.level.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const entry = findLevelContent((await params).id);
    if (!entry) return {};
    return {
        title: `${entry.level.title.en} · Rust Mastery`,
        // The summary marks code with backticks for the page; a search snippet shows plain text.
        description: entry.level.summary.en.replaceAll("`", ""),
        alternates: { canonical: pageUrl(`/levels/${entry.level.id}/`) },
    };
}

export default async function LevelPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (!findLevelContent(id)) notFound();
    return (
        <PageLayout>
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <LevelView key={id} levelId={id} />
            </div>
        </PageLayout>
    );
}
