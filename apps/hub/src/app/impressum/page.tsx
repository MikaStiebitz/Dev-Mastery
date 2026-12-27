import type { Metadata } from "next";

import { ImprintPage } from "~/components/legal/ImprintPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

// The title is the English one; <PageTitle> translates it in the browser.
export const metadata: Metadata = {
    title: en["legal.imprint.meta"],
    alternates: { canonical: "/impressum/" },
};

export default function Page() {
    return (
        <>
            <PageTitle id="legal.imprint.meta" />
            <ImprintPage />
        </>
    );
}
