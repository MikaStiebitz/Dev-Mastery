import type { Metadata } from "next";

import { ProgressPage } from "~/components/progress/ProgressPage";

// A personal page, built from this browser's saves: nothing for a search engine to index.
export const metadata: Metadata = {
    title: "Your progress",
    robots: { index: false, follow: true },
    alternates: { canonical: "/progress/" },
};

export default function Page() {
    return <ProgressPage />;
}
