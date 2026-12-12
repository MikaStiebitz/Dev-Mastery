import type { Metadata } from "next";

import { ImprintPage } from "~/components/legal/ImprintPage";
import { en } from "~/translations/en";

// The title is the English one; the page translates it in the browser (lib/pageTitle.ts).
export const metadata: Metadata = {
    title: en["legal.imprint.meta"],
    alternates: { canonical: "/impressum/" },
};

export default function Page() {
    return <ImprintPage />;
}
