import type { Metadata } from "next";

import { allStages } from "~/levels";
import { getPageUrl } from "~/lib/site";
import en from "~/translations/en/levels";

const NAMES = en as Record<string, string>;

/**
 * The page metadata of one stage page (/intro, /merge, ...): its own title, description and canonical
 * link. Every stage is a static page of its own (src/app/<stage>/page.tsx re-exports the level page),
 * which skips the `[level]` layout, so without this each of them carried the home page's title and a
 * canonical link to the home page, and Google folded all of them into it.
 */
export function stageMetadata(stageId: string): Metadata {
    const stage = Object.values(allStages).find(candidate => candidate.id.toLowerCase() === stageId);
    const name = (stage && NAMES[stage.name]) || `Level ${stageId}`;
    const description = `Learn ${name.toLowerCase()} through interactive Git challenges. Practice Git commands in a safe environment with step-by-step guidance.`;
    return {
        title: `${name} - Git Mastery | Interactive Git Learning`,
        description,
        openGraph: {
            title: `${name} - Git Mastery`,
            description: `Learn ${name.toLowerCase()} through interactive Git challenges`,
            url: getPageUrl(`/${stageId}/`),
            siteName: "Git Mastery",
            images: [{ url: "/og-cover.jpg", width: 1200, height: 630, alt: `Git Mastery - ${name}` }],
            type: "website",
        },
        twitter: {
            card: "summary_large_image",
            title: `${name} - Git Mastery`,
            description: `Learn ${name.toLowerCase()} through interactive Git challenges`,
            images: ["/og-cover.jpg"],
        },
        alternates: { canonical: `/${stageId}` },
        robots: { index: true, follow: true },
    };
}
