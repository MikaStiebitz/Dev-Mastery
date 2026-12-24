import type { Metadata } from "next";

import { CertificatesPage } from "~/components/certificates/CertificatesPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

// A personal page: nothing for a search engine to index.
export const metadata: Metadata = {
    title: en["cert.page.meta"],
    robots: { index: false, follow: true },
    alternates: { canonical: "/certificates/" },
};

export default function Page() {
    return (
        <>
            <PageTitle id="cert.page.meta" />
            <CertificatesPage />
        </>
    );
}
