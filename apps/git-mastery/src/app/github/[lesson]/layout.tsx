import type { Metadata } from "next";
import { getLesson, LESSONS } from "~/github/lessons";
import { GITHUB_STRINGS } from "~/github/strings";
import { getPageUrl } from "~/lib/site";

interface Props {
    params: Promise<{ lesson: string }>;
}

// Every lesson is known at build time; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
    return LESSONS.map(lesson => ({ lesson: lesson.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lesson: id } = await params;
    const lesson = getLesson(id);
    if (!lesson) return {};

    const en = GITHUB_STRINGS.en;
    const title = `${en[`gh.${lesson.id}.title`]} - GitHub and Actions Course | Git Mastery`;
    const description = en[`gh.${lesson.id}.story`]?.replace(/`/g, "");

    return {
        title,
        description,
        alternates: { canonical: `/github/${lesson.id}` },
        // A Pro lesson shows signed-out visitors a lock: nothing for a search result to land on.
        robots: { index: lesson.free, follow: true },
    };
}

export default function LessonLayout({ children }: { children: React.ReactNode }) {
    return children;
}
