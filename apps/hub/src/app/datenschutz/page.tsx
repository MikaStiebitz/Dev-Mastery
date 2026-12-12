import type { Metadata } from "next";

import { PrivacyPage } from "~/components/legal/PrivacyPage";
import { en } from "~/translations/en";

// The title is the English one; the page translates it in the browser (lib/pageTitle.ts).
export const metadata: Metadata = {
    title: en["legal.privacy.meta"],
    alternates: { canonical: "/datenschutz/" },
};

export default function Page() {
    return <PrivacyPage />;
}
