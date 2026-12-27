import type { Guide } from "@mastery/app/guide";

import { cssUnitsGuide } from "./css-units";
import { flexboxAlignmentGuide } from "./flexbox";
import { gridAreasGuide } from "./grid-areas";
import { mediaQueriesGuide } from "./media-queries";
import { tailwindBorderRadiusGuide } from "./tailwind-border-radius";
import { tailwindFlexGuide } from "./tailwind-flex";
import { tailwindSizingGuide } from "./tailwind-sizing";
import { tailwindTypographyGuide } from "./tailwind-typography";

/**
 * The guides: pages for what people search for (see @mastery/app/guide). The topics come from the queries
 * that already bring visitors to devmastery.org in Search Console, most searched first.
 */
export const GUIDES: readonly Guide[] = [
    mediaQueriesGuide,
    gridAreasGuide,
    flexboxAlignmentGuide,
    tailwindBorderRadiusGuide,
    tailwindSizingGuide,
    tailwindTypographyGuide,
    tailwindFlexGuide,
    cssUnitsGuide,
];

export function findGuide(slug: string): Guide | undefined {
    return GUIDES.find(guide => guide.slug === slug);
}

/** The guide that ends in a level, if there is one: the level page links to it. */
export function guideForLevel(levelId: string): Guide | undefined {
    return GUIDES.find(guide => guide.levelId === levelId);
}
