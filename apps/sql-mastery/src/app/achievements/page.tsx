import type { Metadata } from "next";

import { AchievementsPage } from "~/components/achievements/AchievementsPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

export const metadata: Metadata = {
    title: `${en["achievements.title"]} · SQL Mastery`,
    description: en["achievements.lead"],
};

export default function Achievements() {
    return (
        <>
            <PageTitle id="achievements.title" />
            <AchievementsPage />
        </>
    );
}
