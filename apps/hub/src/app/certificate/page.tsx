import type { Metadata } from "next";

import { CertificateView } from "~/components/certificates/CertificateView";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

// Shared by link only: the pages name people, so search engines are asked to leave them out.
export const metadata: Metadata = {
    title: en["cert.public.meta"],
    robots: { index: false, follow: false },
};

export default function Page() {
    return (
        <>
            <PageTitle id="cert.public.meta" />
            <CertificateView />
        </>
    );
}
