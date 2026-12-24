import type { Metadata } from "next";

import { ProgressPage } from "~/components/progress/ProgressPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

// A personal page, built from this browser's saves: nothing for a search engine to index.
// The title is the English one; <PageTitle> translates it in the browser.
export const metadata: Metadata = {
    title: en["progress.page.meta"],
    robots: { index: false, follow: true },
    alternates: { canonical: "/progress/" },
};

export default function Page() {
    return (
        <>
            <PageTitle id="progress.page.meta" />
            <ProgressPage />
        </>
    );
}
