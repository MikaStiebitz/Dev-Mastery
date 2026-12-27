import type { Guide } from "@mastery/app/guide";

import { midpointCircleGuide } from "./midpoint-circle";
import { roundingGuide } from "./rounding";
import { tangentNormalGuide } from "./tangent-normal";

/**
 * The search guides: pages for what people search for (see @mastery/app/guide). The topics come from the
 * queries that already bring visitors to devmastery.org in Search Console. Not to be confused with
 * `../guide`, the explanations that belong to each level.
 */
export const GUIDES: readonly Guide[] = [roundingGuide, tangentNormalGuide, midpointCircleGuide];

export function findGuide(slug: string): Guide | undefined {
    return GUIDES.find(guide => guide.slug === slug);
}

/** The guide that ends in a level, if there is one: the level page links to it. */
export function guideForLevel(levelId: string): Guide | undefined {
    return GUIDES.find(guide => guide.levelId === levelId);
}
