import type { Metadata } from "next";

import { AchievementsPage } from "~/components/achievements/AchievementsPage";

export const metadata: Metadata = { title: "Achievements · Python Mastery" };

export default function AchievementsRoute() {
    return <AchievementsPage />;
}
