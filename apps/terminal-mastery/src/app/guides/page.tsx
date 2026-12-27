import { GuideIndex } from "@mastery/app/GuideIndex";
import type { Metadata } from "next";
import Link from "next/link";

import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";
import { GUIDES } from "~/content/guides";
import { guidePath, GUIDES_PATH } from "~/lib/guides";
import { pageUrl } from "~/lib/site";

export const metadata: Metadata = {
    title: "Terminal guides | Terminal Mastery",
    description:
        "Short guides to the terminal questions people search for: finding your way with pwd, ls and cd, and what exit codes mean. Each one ends in a playable exercise.",
    alternates: { canonical: pageUrl(GUIDES_PATH) },
};

export default function GuidesPage() {
    return (
        <PageLayout>
            <PageTitle texts={["Guides"]} />
            <GuideIndex
                title="Terminal guides"
                intro="Plain explanations of the things people look up while they learn the command line. Every guide ends in an exercise in a simulated terminal that checks your commands in the browser."
                guides={GUIDES}
                Link={Link}
                guideHref={guidePath}
            />
        </PageLayout>
    );
}
