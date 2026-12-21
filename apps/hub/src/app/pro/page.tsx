import type { Metadata } from "next";

import { ProPage } from "~/components/pro/ProPage";
import { en } from "~/translations/en";

// The title is the English one; the page translates it in the browser (lib/pageTitle.ts).
export const metadata: Metadata = {
    title: en["pro.page.meta"],
    description: en["pro.lead"],
    alternates: { canonical: "/pro/" },
};

export default function Page() {
    return <ProPage />;
}
