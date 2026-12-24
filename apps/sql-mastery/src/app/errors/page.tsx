import type { Metadata } from "next";

import { ErrorFinder } from "~/components/errors/ErrorFinder";
import { PageTitle } from "~/contexts/LanguageContext";
import { ERROR_ENTRIES } from "~/lib/errors/entries";
import { errorPath } from "~/lib/errors/links";
import { pageUrl } from "~/lib/site";
import { ERROR_TEXT, FINDER_META, FINDER_UI } from "~/translations/errorFinder";

export const metadata: Metadata = FINDER_META;

/** The index is a list of answers, so it says so to search engines as an ItemList. */
const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: FINDER_UI["finder.title"].en,
    url: pageUrl("/errors/"),
    inLanguage: "en",
    mainEntity: {
        "@type": "ItemList",
        itemListElement: ERROR_ENTRIES.map((entry, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: pageUrl(errorPath(entry.slug)),
            name: ERROR_TEXT[entry.slug]!.title.en,
        })),
    },
};

export default function ErrorsPage() {
    return (
        <>
            <PageTitle texts={[FINDER_UI["finder.title"]]} />
            <ErrorFinder />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
            />
        </>
    );
}
