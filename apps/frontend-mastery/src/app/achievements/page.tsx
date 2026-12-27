import type { Metadata } from "next";

import { AchievementsPage } from "~/components/achievements/AchievementsPage";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = { title: "Achievements · Frontend Mastery" };

export default function AchievementsRoute() {
    return (
        <>
            <PageTitle id="achievements.title" />
            <AchievementsPage />
        </>
    );
}
