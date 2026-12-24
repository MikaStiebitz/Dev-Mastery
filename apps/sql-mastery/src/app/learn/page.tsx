import type { Metadata } from "next";

import { LearnIndex } from "~/components/learn/LearnIndex";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

export const metadata: Metadata = {
    title: `${en["learn.nav"]} · SQL Mastery`,
    description: en["learn.index.lede"],
};

export default function LearnPage() {
    return (
        <>
            <PageTitle id="learn.nav" />
            <LearnIndex />
        </>
    );
}
