/**
 * The Math Mastery levels this Worker stores progress for.
 *
 * A copy of the ids in `apps/math-mastery/src/content`, not an import: the Worker is deployed on its
 * own and bundles nothing from the apps. A parity test in the app
 * (`apps/math-mastery/src/test/worker-catalog.test.ts`) fails the moment the two disagree, so a new
 * level is added here in the same change that adds it to the course.
 *
 * A level the app has and this list lacks is answered in `rejected` and not stored. The client keeps
 * it locally and sends it again, so deploying the Worker after the site loses nothing.
 */
export const MATH_COURSES: Readonly<Record<string, readonly string[]>> = {
    numbers: [
        "place-value",
        "order-of-operations",
        "powers-squares",
        "divisibility",
        "primes",
        "gcd-lcm",
        "negative-numbers",
        "integer-multiplication",
    ],
    fractions: [
        "fraction-basics",
        "simplify-fractions",
        "add-fractions",
        "multiply-fractions",
        "decimals",
        "decimal-addition",
        "percent",
        "percent-change",
        "ratios",
    ],
    "geometry-basics": [
        "coordinates",
        "angles",
        "perimeter-area",
        "triangle-area",
        "circles",
        "volume",
        "symmetry-transformations",
        "units",
    ],
    algebra: [
        "variables-terms",
        "expand",
        "binomials",
        "linear-equations",
        "inequalities",
        "linear-systems",
        "quadratic-equations",
        "powers-roots",
        "rearranging",
    ],
    functions: [
        "function-concept",
        "linear-functions",
        "line-through-points",
        "quadratic-functions",
        "zeros",
        "power-functions",
        "exponential",
        "logarithms",
        "transformations",
    ],
    geometry: [
        "pythagoras",
        "similarity",
        "trig-ratios",
        "unit-circle",
        "sine-cosine-law",
        "trig-functions",
        "solids",
        "distance-midpoint",
    ],
    stochastics: [
        "mean-median",
        "spread",
        "probability-basics",
        "tree-diagrams",
        "combinatorics",
        "conditional",
        "binomial",
        "expected-value",
        "hypothesis-tests",
        "confidence-intervals",
    ],
    calculus: [
        "sequences-limits",
        "limits-continuity",
        "derivative-concept",
        "derivative-rules",
        "product-quotient-chain",
        "tangent-lines",
        "curve-sketching",
        "optimization",
        "antiderivatives",
        "definite-integrals",
        "integration-techniques",
    ],
    "linear-algebra": [
        "vectors",
        "dot-product",
        "cross-product",
        "lines-planes",
        "relative-positions",
        "intersection-angles",
        "matrices",
        "gauss",
        "determinants",
        "inverse",
        "linear-maps",
        "eigenvalues",
    ],
    "higher-math": [
        "logic-sets",
        "proofs-induction",
        "complex-numbers",
        "series",
        "taylor",
        "partial-derivatives",
        "multiple-integrals",
        "differential-equations",
        "distributions",
        "newton-method",
    ],
};

/** Every level id, in teaching order (grade 5 to university): the order a class shows them in. */
export const MATH_LEVEL_IDS: readonly string[] = Object.values(MATH_COURSES).flat();
