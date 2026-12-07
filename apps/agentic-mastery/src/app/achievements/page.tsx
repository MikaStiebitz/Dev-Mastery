import type { Metadata } from "next";

import { AchievementsPage } from "~/components/achievements/AchievementsPage";

export const metadata: Metadata = { title: "Achievements · Agentic Mastery" };

export default function Page() {
    return <AchievementsPage />;
}
