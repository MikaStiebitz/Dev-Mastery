import type { Metadata } from "next";

import { PrivacyPage } from "~/components/legal/PrivacyPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

// The title is the English one; <PageTitle> translates it in the browser.
export const metadata: Metadata = {
    title: en["legal.privacy.meta"],
    alternates: { canonical: "/datenschutz/" },
};

export default function Page() {
    return (
        <>
            <PageTitle id="legal.privacy.meta" />
            <PrivacyPage />
        </>
    );
}
