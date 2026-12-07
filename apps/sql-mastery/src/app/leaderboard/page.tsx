import type { Metadata } from "next";

import { LeaderboardPage } from "~/components/leaderboard/LeaderboardPage";
import { en } from "~/translations/en";

export const metadata: Metadata = {
    title: `${en["leaderboard.title"]} · SQL Mastery`,
    description: en["leaderboard.subtitle"],
};

export default function Leaderboard() {
    return <LeaderboardPage />;
}
