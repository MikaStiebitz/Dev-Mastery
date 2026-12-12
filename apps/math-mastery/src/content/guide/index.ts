import type { Guide, Level } from "../types";
import { FRACTIONS_GUIDE } from "./fractions";
import { GEOMETRY_BASICS_GUIDE } from "./geometry-basics";
import { ALGEBRA_GUIDE } from "./algebra";
import { FUNCTIONS_GUIDE } from "./functions";
import { GEOMETRY_GUIDE } from "./geometry";
import { STOCHASTICS_GUIDE } from "./stochastics";
import { CALCULUS_GUIDE } from "./calculus";
import { LINEAR_ALGEBRA_GUIDE } from "./linear-algebra";
import { HIGHER_MATH_GUIDE } from "./higher-math";
import { NUMBERS_GUIDE } from "./numbers";

/**
 * The explanations of every level, by level id: the idea, worked examples, an experiment, the usual
 * mistakes, quick checks and the recap. Kept apart from the levels' rules and task generators so each
 * file stays readable. `src/test/guide.test.ts` fails for a level without a guide.
 */
export const GUIDES: Readonly<Record<string, Guide>> = {
    ...NUMBERS_GUIDE,
    ...FRACTIONS_GUIDE,
    ...GEOMETRY_BASICS_GUIDE,
    ...ALGEBRA_GUIDE,
    ...FUNCTIONS_GUIDE,
    ...GEOMETRY_GUIDE,
    ...STOCHASTICS_GUIDE,
    ...CALCULUS_GUIDE,
    ...LINEAR_ALGEBRA_GUIDE,
    ...HIGHER_MATH_GUIDE,
};

export function withGuides(levels: readonly Level[]): readonly Level[] {
    return levels.map(level => (GUIDES[level.id] ? { ...level, guide: GUIDES[level.id] } : level));
}
