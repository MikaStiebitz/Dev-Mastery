import type { Metadata } from "next";

import { CheatSheetPage } from "~/components/cheatsheet/CheatSheetPage";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = { title: "Cheat sheet · Robotics Mastery" };

export default function CheatSheetRoute() {
    return (
        <>
            <PageTitle id="cheatsheet.title" />
            <CheatSheetPage />
        </>
    );
}
