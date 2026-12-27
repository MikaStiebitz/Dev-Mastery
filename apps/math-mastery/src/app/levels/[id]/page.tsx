import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProGate } from "@mastery/account/Pro";

import { mathApp } from "~/app.config";
import { LevelView } from "~/components/LevelView";
import { PageLayout } from "~/components/layout/PageLayout";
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
        title: `${entry.level.title.en} · Math Mastery`,
        description: entry.level.summary.en,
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
                <ProGate locked={mathApp.isProLevel(id)}>
                    <LevelView key={id} levelId={id} />
                </ProGate>
            </div>
        </PageLayout>
    );
}
