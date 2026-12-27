import { guideJsonLd, plainGuideText } from "@mastery/app/guide";
import { GuideArticle } from "@mastery/app/GuideArticle";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { roboticsApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";
import { findLevelContent, levelPath } from "~/content";
import { findGuide, GUIDES } from "~/content/guides";
import { guidePath, GUIDES_PATH, pageUrl } from "~/lib/guides";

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
        title: `${plainGuideText(guide.title)} | Robotics Mastery`,
        description: plainGuideText(guide.description),
        alternates: { canonical: pageUrl(guidePath(guide.slug)) },
        openGraph: { title: guide.title, description: plainGuideText(guide.description), type: "article" },
    };
}

export default async function GuidePage({ params }: Props) {
    const guide = findGuide((await params).slug);
    if (!guide) notFound();
    const level = findLevelContent(guide.levelId)?.level;
    return (
        <PageLayout>
            <PageTitle texts={[plainGuideText(guide.title)]} />
            <GuideArticle
                guide={guide}
                guides={GUIDES}
                Link={Link}
                appName="Robotics Mastery"
                homeHref="/"
                guidesHref={GUIDES_PATH}
                guideHref={guidePath}
                play={{
                    pro: roboticsApp.isProLevel(guide.levelId),
                    href: levelPath(guide.levelId),
                    title: level?.title.en ?? "The exercise",
                    goal: level ? plainGuideText(level.summary.en) : "",
                    how: "You read the lesson with a live demo, then answer questions; the page checks them in your browser and saves your progress on your device.",
                }}
                jsonLd={guideJsonLd({
                    guide,
                    url: pageUrl(guidePath(guide.slug)),
                    appName: "Robotics Mastery",
                    appUrl: pageUrl("/"),
                    guidesUrl: pageUrl(GUIDES_PATH),
                    publisher: "Dev Mastery",
                    publisherUrl: "https://devmastery.org/",
                })}
            />
        </PageLayout>
    );
}
