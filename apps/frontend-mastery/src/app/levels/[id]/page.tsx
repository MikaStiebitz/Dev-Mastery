import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { frontendApp } from "~/app.config";
import { ProFrame } from "~/components/account/ProFrame";
import { LevelPage } from "~/components/level/LevelPage";
import { ALL_LEVEL_IDS, findEntry } from "~/content";

interface Props {
    params: Promise<{ id: string }>;
}

// Every level is a static page; there is nothing to render for an unknown id.
export const dynamicParams = false;

export function generateStaticParams() {
    return ALL_LEVEL_IDS.map(id => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const entry = findEntry((await params).id);
    if (!entry) return {};
    if (entry.type === "battle") {
        return {
            title: `${entry.battle.title.en} · CSS battle ${entry.number} · Frontend Mastery`,
            description: entry.battle.goal.en.replaceAll("`", ""),
        };
    }
    return {
        title: `${entry.level.title.en} · ${entry.course.title.en} ${entry.number} · Frontend Mastery`,
        description: entry.level.goal.en.replaceAll("`", ""),
    };
}

export default async function Page({ params }: Props) {
    const { id } = await params;
    if (!findEntry(id)) notFound();
    return (
        <ProFrame locked={frontendApp.isProLevel(id)}>
            <LevelPage id={id} />
        </ProFrame>
    );
}
