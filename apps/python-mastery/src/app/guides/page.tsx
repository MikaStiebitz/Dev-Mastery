import { GuideIndex } from "@mastery/app/GuideIndex";
import type { Metadata } from "next";
import Link from "next/link";

import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";
import { GUIDES } from "~/content/guides";
import { guidePath, GUIDES_PATH } from "~/lib/guides";
import { pageUrl } from "~/lib/site";

export const metadata: Metadata = {
    title: "Python guides | Python Mastery",
    description:
        "Short guides to the Python questions people search for: collections.Counter and sorting with a lambda. Each one ends in a playable exercise.",
    alternates: { canonical: pageUrl(GUIDES_PATH) },
};

export default function GuidesPage() {
    return (
        <PageLayout>
            <PageTitle texts={["Guides"]} />
            <GuideIndex
                title="Python guides"
                intro="Plain explanations of the things people look up while they learn Python. Every guide ends in an exercise where you write code that the page runs in your browser."
                guides={GUIDES}
                Link={Link}
                guideHref={guidePath}
            />
        </PageLayout>
    );
}
