import type { Metadata } from "next";

import { AchievementsPage } from "~/components/achievements/AchievementsPage";
import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = { title: "Achievements · Math Mastery" };

export default function Page() {
    return (
        <PageLayout>
            <PageTitle id="achievements.title" />
            <div className="container mx-auto px-4 py-8 sm:py-12">
                <AchievementsPage />
            </div>
        </PageLayout>
    );
}
