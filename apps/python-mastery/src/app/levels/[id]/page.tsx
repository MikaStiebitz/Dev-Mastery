import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { pythonApp } from "~/app.config";
import { ProFrame } from "~/components/account/ProFrame";
import { LevelView } from "~/components/LevelView";
import { PageTitle } from "~/contexts/LanguageContext";
import { ALL_LEVELS, findLevel } from "~/content";
import { levelPosition } from "~/lib/levels";

interface LevelPageProps {
    params: Promise<{ id: string }>;
}

// Every level is a static page; there is nothing to render for an unknown id.
export const dynamicParams = false;

export function generateStaticParams() {
    return ALL_LEVELS.map(level => ({ id: level.id }));
}

export async function generateMetadata({ params }: LevelPageProps): Promise<Metadata> {
    const id = (await params).id;
    const level = findLevel(id);
    const position = levelPosition(id);
    if (!level || !position) return {};
    // Level numbers start again in every course, so the title names the course.
    return {
        title: `${level.title.en} · ${position.course.title.en} Level ${position.number} · Python Mastery`,
        description: level.task.en.replaceAll("`", ""),
    };
}

export default async function LevelPage({ params }: LevelPageProps) {
    const { id } = await params;
    const level = findLevel(id);
    const position = levelPosition(id);
    if (!level || !position) notFound();
    return (
        <>
            <PageTitle texts={[level.title, position.course.title]} />
            <ProFrame locked={pythonApp.isProLevel(id)}>
                <LevelView levelId={id} />
            </ProFrame>
        </>
    );
}
