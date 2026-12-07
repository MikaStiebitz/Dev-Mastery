import type { Metadata } from "next";

import { CheatSheetPage } from "~/components/cheatsheet/CheatSheetPage";
import { CHEAT_ENTRIES, CHEATSHEET_PATH, cheatEntryPath } from "~/lib/cheatsheet/entries";
import { pageUrl } from "~/lib/site";
import { CHEAT_UI } from "~/translations/cheatsheet";

export const metadata: Metadata = {
    title: CHEAT_UI.en["cheat.meta.title"],
    description: CHEAT_UI.en["cheat.meta.description"],
};

/** The page is a reference, so it says so to search engines: a list of defined terms with anchors. */
const structuredData = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: CHEAT_UI.en["cheat.title"],
    url: pageUrl(CHEATSHEET_PATH),
    inLanguage: "en",
    hasDefinedTerm: CHEAT_ENTRIES.map(entry => ({
        "@type": "DefinedTerm",
        name: entry.name,
        description: `${entry.title.en}. ${entry.summary.en.replaceAll("`", "")}`,
        url: pageUrl(cheatEntryPath(entry.id)),
    })),
};

export default function CheatSheetRoute() {
    return (
        <>
            <CheatSheetPage />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
            />
        </>
    );
}
