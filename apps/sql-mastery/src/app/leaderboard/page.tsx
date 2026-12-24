import type { Metadata } from "next";

import { LeaderboardPage } from "~/components/leaderboard/LeaderboardPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

export const metadata: Metadata = {
    title: `${en["leaderboard.title"]} · SQL Mastery`,
    description: en["leaderboard.subtitle"],
};

export default function Leaderboard() {
    return (
        <>
            <PageTitle id="leaderboard.title" />
            <LeaderboardPage />
        </>
    );
}
