import { GuideIndex } from "@mastery/app/GuideIndex";
import type { Metadata } from "next";
import Link from "next/link";

import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";
import { GUIDES } from "~/content/guides";
import { guidePath, GUIDES_PATH, pageUrl } from "~/lib/guides";

export const metadata: Metadata = {
    title: "Networking guides | Network Mastery",
    description:
        "Short guides to the networking questions people search for: wildcard masks, ACLs, VLSM subnetting and device hardening. Each one ends in a playable exercise.",
    alternates: { canonical: pageUrl(GUIDES_PATH) },
};

export default function GuidesPage() {
    return (
        <PageLayout>
            <PageTitle texts={["Guides"]} />
            <GuideIndex
                title="Networking guides"
                intro="Plain explanations of the things people look up while they learn networking: how to calculate a wildcard mask, how to write an ACL, how to plan subnets and how to secure a router or switch. Every guide ends in an exercise that checks your answers in the browser."
                guides={GUIDES}
                Link={Link}
                guideHref={guidePath}
            />
        </PageLayout>
    );
}
