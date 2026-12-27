import type { Metadata } from "next";

import { ProTermsPage } from "~/components/legal/ProTermsPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

// The title is the English one; <PageTitle> translates it in the browser.
export const metadata: Metadata = {
    title: en["legal.terms.meta"],
    alternates: { canonical: "/pro/bedingungen/" },
};

export default function Page() {
    return (
        <>
            <PageTitle id="legal.terms.meta" />
            <ProTermsPage />
        </>
    );
}
