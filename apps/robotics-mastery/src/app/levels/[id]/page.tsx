import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { roboticsApp } from "~/app.config";
import { ProFrame } from "~/components/account/ProFrame";
import { LevelPage } from "~/components/level/LevelPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { ALL_LEVELS, findLevelContent } from "~/content";

export const dynamicParams = false;

export function generateStaticParams() {
    return ALL_LEVELS.map(entry => ({ id: entry.level.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const entry = findLevelContent((await params).id);
    if (!entry) return {};
    return {
        title: `${entry.level.title.en} · ${entry.course.title.en} · Robotics Mastery`,
        description: entry.level.summary.en.replaceAll("`", ""),
    };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const entry = findLevelContent(id);
    if (!entry) notFound();
    return (
        <>
            <PageTitle texts={[entry.level.title, entry.course.title]} />
            <ProFrame locked={roboticsApp.isProLevel(id)}>
                <LevelPage id={id} />
            </ProFrame>
        </>
    );
}
