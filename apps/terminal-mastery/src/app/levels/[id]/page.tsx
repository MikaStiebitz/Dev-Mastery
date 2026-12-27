import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { terminalApp } from "~/app.config";
import { ProFrame } from "~/components/account/ProFrame";
import { LevelView } from "~/components/level/LevelView";
import { PageTitle } from "~/contexts/LanguageContext";
import { ALL_LEVELS, COURSES, findLevel } from "~/content";

interface LevelPageProps {
    params: Promise<{ id: string }>;
}

// Every level is a static page; there is nothing to render for an unknown id.
export const dynamicParams = false;

export function generateStaticParams() {
    return ALL_LEVELS.map(level => ({ id: level.id }));
}

export async function generateMetadata({ params }: LevelPageProps): Promise<Metadata> {
    const level = findLevel((await params).id);
    if (!level) return {};
    const course = COURSES.find(entry => entry.levels.some(candidate => candidate.id === level.id));
    return {
        title: `${level.title.en} · ${course?.title.en ?? ""} · Terminal Mastery`,
        description: level.task.en.replaceAll("`", ""),
    };
}

export default async function LevelPage({ params }: LevelPageProps) {
    const { id } = await params;
    const level = findLevel(id);
    const course = COURSES.find(entry => entry.levels.some(candidate => candidate.id === id));
    if (!level || !course) notFound();
    return (
        <>
            <PageTitle texts={[level.title, course.title]} />
            <ProFrame locked={terminalApp.isProLevel(id)}>
                <LevelView levelId={id} />
            </ProFrame>
        </>
    );
}
