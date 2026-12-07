import type { Metadata } from "next";

import { AchievementsPage } from "~/components/achievements/AchievementsPage";

export const metadata: Metadata = { title: "Achievements · Terminal Mastery" };

export default function AchievementsRoute() {
    return <AchievementsPage />;
}
