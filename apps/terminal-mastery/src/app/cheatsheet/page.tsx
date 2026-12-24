import type { Metadata } from "next";

import { CheatSheetPage } from "~/components/cheatsheet/CheatSheetPage";
import { PageTitle } from "~/contexts/LanguageContext";

export const metadata: Metadata = {
    title: "Linux command cheat sheet · Terminal Mastery",
    description: "The shell commands this course teaches, with the options you use most and small examples.",
};

export default function CheatSheetRoute() {
    return (
        <>
            <PageTitle id="cheat.title" />
            <CheatSheetPage />
        </>
    );
}
