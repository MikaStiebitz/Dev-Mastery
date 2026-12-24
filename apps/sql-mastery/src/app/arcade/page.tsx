import type { Metadata } from "next";

import { ArcadePage } from "~/components/arcade/ArcadePage";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

export const metadata: Metadata = {
    title: `${en["arcade.title"]} · SQL Mastery`,
    description: en["arcade.lead"],
};

export default function Arcade() {
    return (
        <>
            <PageTitle id="arcade.title" />
            <ArcadePage />
        </>
    );
}
