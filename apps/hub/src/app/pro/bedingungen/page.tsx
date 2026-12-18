import type { Metadata } from "next";

import { ProTermsPage } from "~/components/legal/ProTermsPage";
import { en } from "~/translations/en";

// The title is the English one; the page translates it in the browser (lib/pageTitle.ts).
export const metadata: Metadata = {
    title: en["legal.terms.meta"],
    alternates: { canonical: "/pro/bedingungen/" },
};

export default function Page() {
    return <ProTermsPage />;
}
