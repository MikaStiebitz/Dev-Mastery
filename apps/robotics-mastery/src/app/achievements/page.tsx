import type { Metadata } from "next";

import { AchievementsPage } from "~/components/achievements/AchievementsPage";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = { title: "Achievements · Robotics Mastery" };

export default function Page() {
    return (
        <>
            <PageTitle id="achievements.title" />
            <AchievementsPage />
        </>
    );
}
