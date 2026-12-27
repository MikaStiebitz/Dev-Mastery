import { guideJsonLd, plainGuideText } from "@mastery/app/guide";
import { GuideArticle } from "@mastery/app/GuideArticle";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { frontendApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";
import { GuideDemo } from "~/components/guides/GuideDemo";
import { findEntry } from "~/content";
import { findGuide, GUIDES } from "~/content/guides";
import { guidePath, GUIDES_PATH } from "~/lib/guides";
import { levelPath } from "~/lib/levels";
import { pageUrl } from "~/lib/site";

interface Props {
    params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
    return GUIDES.map(guide => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const guide = findGuide((await params).slug);
    if (!guide) return {};
    return {
        title: `${guide.title} | Frontend Mastery`,
        description: plainGuideText(guide.description),
        openGraph: { title: guide.title, description: plainGuideText(guide.description), type: "article" },
    };
}

export default async function GuidePage({ params }: Props) {
    const guide = findGuide((await params).slug);
    if (!guide) notFound();
    const entry = findEntry(guide.levelId);
    const level = entry?.type === "lesson" ? entry.level : null;
    return (
        <PageLayout>
            <PageTitle texts={[plainGuideText(guide.title)]} />
            <GuideArticle
                guide={guide}
                guides={GUIDES}
                Link={Link}
                appName="Frontend Mastery"
                homeHref="/"
                guidesHref={GUIDES_PATH}
                guideHref={guidePath}
                play={{
                    pro: frontendApp.isProLevel(guide.levelId),
                    href: levelPath(guide.levelId),
                    title: level?.title.en ?? "The exercise",
                    goal: level ? plainGuideText(level.goal.en) : "",
                    how: "You write the code, the page checks it in your browser, and your progress is saved on your device.",
                }}
                demo={<GuideDemo levelId={guide.levelId} />}
                jsonLd={guideJsonLd({
                    guide,
                    url: pageUrl(guidePath(guide.slug)),
                    appName: "Frontend Mastery",
                    appUrl: pageUrl("/"),
                    guidesUrl: pageUrl(GUIDES_PATH),
                    publisher: "Dev Mastery",
                    publisherUrl: "https://devmastery.org/",
                })}
            />
        </PageLayout>
    );
}
