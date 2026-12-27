import { guideJsonLd, plainGuideText } from "@mastery/app/guide";
import { GuideArticle } from "@mastery/app/GuideArticle";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { terminalApp } from "~/app.config";
import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";
import { findLevel } from "~/content";
import { levelPath } from "~/lib/levelPaths";
import { findGuide, GUIDES } from "~/content/guides";
import { guidePath, GUIDES_PATH } from "~/lib/guides";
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
        title: `${plainGuideText(guide.title)} | Terminal Mastery`,
        description: plainGuideText(guide.description),
        alternates: { canonical: pageUrl(guidePath(guide.slug)) },
        openGraph: { title: guide.title, description: plainGuideText(guide.description), type: "article" },
    };
}

export default async function GuidePage({ params }: Props) {
    const guide = findGuide((await params).slug);
    if (!guide) notFound();
    const level = findLevel(guide.levelId);
    return (
        <PageLayout>
            <PageTitle texts={[plainGuideText(guide.title)]} />
            <GuideArticle
                guide={guide}
                guides={GUIDES}
                Link={Link}
                appName="Terminal Mastery"
                homeHref="/"
                guidesHref={GUIDES_PATH}
                guideHref={guidePath}
                play={{
                    pro: terminalApp.isProLevel(guide.levelId),
                    href: levelPath(guide.levelId),
                    title: level?.title.en ?? "The exercise",
                    goal: level ? plainGuideText(level.task.en) : "",
                    how: "You type real commands into a simulated terminal, the page checks the result in your browser, and your progress is saved on your device.",
                }}
                jsonLd={guideJsonLd({
                    guide,
                    url: pageUrl(guidePath(guide.slug)),
                    appName: "Terminal Mastery",
                    appUrl: pageUrl("/"),
                    guidesUrl: pageUrl(GUIDES_PATH),
                    publisher: "Dev Mastery",
                    publisherUrl: "https://devmastery.org/",
                })}
            />
        </PageLayout>
    );
}
