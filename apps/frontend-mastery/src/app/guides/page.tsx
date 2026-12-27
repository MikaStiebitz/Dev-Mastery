import { GuideIndex } from "@mastery/app/GuideIndex";
import type { Metadata } from "next";
import Link from "next/link";

import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";
import { GUIDES } from "~/content/guides";
import { guidePath } from "~/lib/guides";

export const metadata: Metadata = {
    title: "CSS and Tailwind guides with live examples | Frontend Mastery",
    description:
        "Short guides to the CSS and Tailwind questions people search for: media queries, flexbox, grid areas, border radius, sizing and units. Each one ends in a playable exercise.",
};

export default function GuidesPage() {
    return (
        <PageLayout>
            <PageTitle texts={["Guides"]} />
            <GuideIndex
                title="CSS and Tailwind guides"
                intro="Plain explanations of the things people look up while they build: what a property does, which values exist and why a layout does not behave. Every guide has a live example you can edit and ends in an exercise that checks your code in the browser."
                guides={GUIDES}
                Link={Link}
                guideHref={guidePath}
            />
        </PageLayout>
    );
}
