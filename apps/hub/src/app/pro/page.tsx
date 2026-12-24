import type { Metadata } from "next";

import { ProPage } from "~/components/pro/ProPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

// The title is the English one; <PageTitle> translates it in the browser.
export const metadata: Metadata = {
    title: en["pro.page.meta"],
    description: en["pro.lead"],
    alternates: { canonical: "/pro/" },
};

export default function Page() {
    return (
        <>
            <PageTitle id="pro.page.meta" />
            <ProPage />
        </>
    );
}
