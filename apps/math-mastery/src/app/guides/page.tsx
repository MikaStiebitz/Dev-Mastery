import { GuideIndex } from "@mastery/app/GuideIndex";
import type { Metadata } from "next";
import Link from "next/link";

import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";
import { GUIDES } from "~/content/guides";
import { guidePath, GUIDES_PATH } from "~/lib/guides";
import { pageUrl } from "~/lib/site";

export const metadata: Metadata = {
    title: "Math guides | Math Mastery",
    description:
        "Short guides to the maths questions people search for: place value and rounding, tangent and normal lines, midpoint and circle equations. Each one ends in a playable exercise.",
    alternates: { canonical: pageUrl(GUIDES_PATH) },
};

export default function GuidesPage() {
    return (
        <PageLayout>
            <PageTitle texts={["Guides"]} />
            <GuideIndex
                title="Math guides"
                intro="Plain explanations of the maths questions people look up: how to round, how to find a tangent or a normal, how to get the midpoint and the equation of a circle. Every guide ends in an exercise that checks your answers in the browser."
                guides={GUIDES}
                Link={Link}
                guideHref={guidePath}
            />
        </PageLayout>
    );
}
