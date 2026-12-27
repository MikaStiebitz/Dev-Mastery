import type { Guide } from "@mastery/app/guide";

import { inverseKinematicsGuide } from "./inverse-kinematics";
import { pidGuide } from "./pid";

/**
 * The guides: pages for what people search for (see @mastery/app/guide). The topics come from the queries
 * that already bring visitors to devmastery.org in Search Console.
 */
export const GUIDES: readonly Guide[] = [inverseKinematicsGuide, pidGuide];

export function findGuide(slug: string): Guide | undefined {
    return GUIDES.find(guide => guide.slug === slug);
}

/** The guide that ends in a level, if there is one: the level page links to it. */
export function guideForLevel(levelId: string): Guide | undefined {
    return GUIDES.find(guide => guide.levelId === levelId);
}
