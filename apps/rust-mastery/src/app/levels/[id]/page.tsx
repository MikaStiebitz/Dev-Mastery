import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProGate } from "@mastery/account/Pro";

import { rustApp } from "~/app.config";
import { LevelView } from "~/components/LevelView";
import { PageLayout } from "~/components/layout/PageLayout";
import { ProPackContent } from "~/components/ProPack";
import { PageTitle } from "~/contexts/LanguageContext";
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
    const entry = findLevelContent(id);
    if (!entry) notFound();
    return (
        <PageLayout>
            <PageTitle texts={[entry.level.title, entry.course.title]} />
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <ProGate locked={rustApp.isProLevel(id)}>
                    <ProPackContent key={id} levelId={id}>
                        <LevelView levelId={id} />
                    </ProPackContent>
                </ProGate>
            </div>
        </PageLayout>
    );
}
