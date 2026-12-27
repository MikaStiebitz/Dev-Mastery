import { GuideIndex } from "@mastery/app/GuideIndex";
import type { Metadata } from "next";
import Link from "next/link";

import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";
import { GUIDES } from "~/content/guides";
import { guidePath, GUIDES_PATH, pageUrl } from "~/lib/guides";

export const metadata: Metadata = {
    title: "Robotics guides | Robotics Mastery",
    description:
        "Short guides to the robotics questions people search for: inverse kinematics of a robot arm and PID controllers with code. Each one ends in a playable lesson.",
    alternates: { canonical: pageUrl(GUIDES_PATH) },
};

export default function GuidesPage() {
    return (
        <PageLayout>
            <PageTitle texts={["Guides"]} />
            <GuideIndex
                title="Robotics guides"
                intro="Plain explanations of the things people look up while they learn robotics: how to get joint angles for a target point and how to write and tune a PID controller. Every guide ends in a lesson with exercises in the browser."
                guides={GUIDES}
                Link={Link}
                guideHref={guidePath}
            />
        </PageLayout>
    );
}
