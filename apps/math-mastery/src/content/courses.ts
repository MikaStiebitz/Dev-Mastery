import { L } from "./build";
import { ALGEBRA } from "./algebra";
import { CALCULUS } from "./calculus";
import { FRACTIONS } from "./fractions";
import { FUNCTIONS } from "./functions";
import { GEOMETRY } from "./geometry";
import { GEOMETRY_BASICS } from "./geometry-basics";
import { withGuides } from "./guide";
import { HIGHER_MATH } from "./higher-math";
import { LINEAR_ALGEBRA } from "./linear-algebra";
import { NUMBERS } from "./numbers";
import { STOCHASTICS } from "./stochastics";
import type { Course, Level } from "./types";

/**
 * The whole curriculum, from about grade 5 to university: ten courses in the framework's three tiers.
 * The calculator is closed in the beginner courses (mental arithmetic is the point there) and open
 * from the advanced courses on; a level can override that.
 */
export const COURSES: readonly Course[] = [
    {
        id: "numbers",
        tier: "beginner",
        title: L("Numbers and arithmetic", "Zahlen und Rechnen"),
        description: L(
            "Place value, the order of operations, powers, divisibility, primes, gcd and lcm, negative numbers.",
            "Stellenwerte, Punkt vor Strich, Potenzen, Teilbarkeit, Primzahlen, ggT und kgV, negative Zahlen.",
        ),
        stage: L("Grade 5–6", "Klasse 5–6"),
        calculator: false,
        topic: L("Numbers", "Zahlen"),
        sections: [
            {
                id: "place-value-rules",
                title: L("Place value, rules and powers", "Stellenwerte, Rechenregeln und Potenzen"),
                levels: ["place-value", "order-of-operations", "powers-squares"],
            },
            {
                id: "divisors-primes",
                title: L("Divisors and primes", "Teiler und Primzahlen"),
                levels: ["divisibility", "primes", "gcd-lcm"],
            },
            {
                id: "negatives-powers",
                title: L("Negative numbers", "Negative Zahlen"),
                levels: ["negative-numbers", "integer-multiplication"],
            },
        ],
        levels: withGuides(NUMBERS),
    },
    {
        id: "fractions",
        tier: "beginner",
        title: L("Fractions, decimals, percentages", "Brüche, Dezimalzahlen, Prozente"),
        description: L(
            "Fractions and their arithmetic, decimals, percentages, growth factors, ratios and the rule of three.",
            "Brüche und Bruchrechnen, Dezimalzahlen, Prozentrechnung, Wachstumsfaktoren, Verhältnisse und Dreisatz.",
        ),
        stage: L("Grade 6–7", "Klasse 6–7"),
        calculator: false,
        topic: L("Fractions and percentages", "Brüche und Prozente"),
        sections: [
            {
                id: "fractions",
                title: L("Fractions", "Brüche"),
                levels: ["fraction-basics", "simplify-fractions", "add-fractions", "multiply-fractions"],
            },
            { id: "decimals", title: L("Decimals", "Dezimalzahlen"), levels: ["decimals", "decimal-addition"] },
            { id: "percentages", title: L("Percentages", "Prozente"), levels: ["percent", "percent-change"] },
            { id: "ratios", title: L("Ratios", "Verhältnisse"), levels: ["ratios"] },
        ],
        levels: withGuides(FRACTIONS),
    },
    {
        id: "geometry-basics",
        tier: "beginner",
        title: L("Shapes and space", "Figuren und Körper"),
        description: L(
            "The coordinate plane, angles, areas of polygons and circles, volumes, reflections and rotations, units.",
            "Koordinatensystem, Winkel, Flächen von Vielecken und Kreisen, Volumen, Spiegelungen und Drehungen, Einheiten.",
        ),
        stage: L("Grade 5–7", "Klasse 5–7"),
        calculator: false,
        topic: L("Shapes", "Figuren"),
        sections: [
            {
                id: "position-angles",
                title: L("Position and angles", "Lage und Winkel"),
                levels: ["coordinates", "angles"],
            },
            {
                id: "area-volume",
                title: L("Area and volume", "Flächen und Volumen"),
                levels: ["perimeter-area", "triangle-area", "circles", "volume"],
            },
            {
                id: "symmetry-units",
                title: L("Symmetry and units", "Symmetrie und Einheiten"),
                levels: ["symmetry-transformations", "units"],
            },
        ],
        levels: withGuides(GEOMETRY_BASICS),
    },
    {
        id: "algebra",
        tier: "advanced",
        title: L("Algebra", "Algebra"),
        description: L(
            "Terms and brackets, binomial formulas, linear and quadratic equations, inequalities, systems, power laws, formulas.",
            "Terme und Klammern, binomische Formeln, lineare und quadratische Gleichungen, Ungleichungen, Gleichungssysteme, Potenzgesetze, Formeln.",
        ),
        stage: L("Grade 7–10", "Klasse 7–10"),
        calculator: true,
        topic: L("Algebra", "Algebra"),
        sections: [
            { id: "terms", title: L("Terms", "Terme"), levels: ["variables-terms", "expand", "binomials"] },
            {
                id: "equations",
                title: L("Equations and inequalities", "Gleichungen und Ungleichungen"),
                levels: ["linear-equations", "inequalities", "linear-systems", "quadratic-equations"],
            },
            {
                id: "powers-formulas",
                title: L("Powers and formulas", "Potenzen und Formeln"),
                levels: ["powers-roots", "rearranging"],
            },
        ],
        levels: withGuides(ALGEBRA),
    },
    {
        id: "functions",
        tier: "advanced",
        title: L("Functions and graphs", "Funktionen und Graphen"),
        description: L(
            "Linear, quadratic, power, exponential and logarithmic functions; zeros, intersections and transformations of graphs.",
            "Lineare, quadratische, Potenz-, Exponential- und Logarithmusfunktionen; Nullstellen, Schnittpunkte und Verschiebungen von Graphen.",
        ),
        stage: L("Grade 8–11", "Klasse 8–11"),
        calculator: true,
        topic: L("Functions", "Funktionen"),
        sections: [
            {
                id: "lines",
                title: L("Functions and lines", "Funktionen und Geraden"),
                levels: ["function-concept", "linear-functions", "line-through-points"],
            },
            {
                id: "parabolas-polynomials",
                title: L("Parabolas and polynomials", "Parabeln und Polynome"),
                levels: ["quadratic-functions", "zeros", "power-functions"],
            },
            {
                id: "exp-log",
                title: L("Exponentials and logarithms", "Exponentialfunktionen und Logarithmen"),
                levels: ["exponential", "logarithms"],
            },
            {
                id: "transforming-graphs",
                title: L("Transforming graphs", "Graphen verändern"),
                levels: ["transformations"],
            },
        ],
        levels: withGuides(FUNCTIONS),
    },
    {
        id: "geometry",
        tier: "advanced",
        title: L("Geometry and trigonometry", "Geometrie und Trigonometrie"),
        description: L(
            "Pythagoras, similarity, sine, cosine and tangent, the unit circle, the sine and cosine rule, round solids, coordinate geometry.",
            "Pythagoras, Ähnlichkeit, Sinus, Kosinus und Tangens, Einheitskreis, Sinus- und Kosinussatz, runde Körper, analytische Geometrie.",
        ),
        stage: L("Grade 8–10", "Klasse 8–10"),
        calculator: true,
        topic: L("Geometry", "Geometrie"),
        sections: [
            {
                id: "triangles",
                title: L("Pythagoras and similarity", "Pythagoras und Ähnlichkeit"),
                levels: ["pythagoras", "similarity"],
            },
            {
                id: "trigonometry",
                title: L("Trigonometry", "Trigonometrie"),
                levels: ["trig-ratios", "unit-circle", "sine-cosine-law", "trig-functions"],
            },
            {
                id: "solids-coordinates",
                title: L("Solids and coordinates", "Körper und Koordinaten"),
                levels: ["solids", "distance-midpoint"],
            },
        ],
        levels: withGuides(GEOMETRY),
    },
    {
        id: "stochastics",
        tier: "advanced",
        title: L("Statistics and probability", "Statistik und Wahrscheinlichkeit"),
        description: L(
            "Mean, median and spread, probability, tree diagrams, counting, conditional probability, the binomial distribution, expected value, hypothesis tests and confidence intervals.",
            "Mittelwert, Median und Streuung, Wahrscheinlichkeit, Baumdiagramme, Kombinatorik, bedingte Wahrscheinlichkeit, Binomialverteilung, Erwartungswert, Hypothesentests und Konfidenzintervalle.",
        ),
        stage: L("Grade 6–12", "Klasse 6–12"),
        calculator: true,
        topic: L("Statistics", "Statistik"),
        sections: [
            { id: "statistics", title: L("Statistics", "Statistik"), levels: ["mean-median", "spread"] },
            {
                id: "probability",
                title: L("Probability", "Wahrscheinlichkeit"),
                levels: ["probability-basics", "tree-diagrams", "combinatorics", "conditional"],
            },
            {
                id: "random-variables",
                title: L("Distributions", "Verteilungen"),
                levels: ["binomial", "expected-value"],
            },
            {
                id: "inference",
                title: L("Tests and estimates", "Testen und Schätzen"),
                levels: ["hypothesis-tests", "confidence-intervals"],
            },
        ],
        levels: withGuides(STOCHASTICS),
    },
    {
        id: "calculus",
        tier: "pro",
        title: L("Calculus", "Analysis"),
        description: L(
            "Sequences and limits, derivatives and their rules, curve sketching, optimisation, antiderivatives, integrals and integration techniques.",
            "Folgen und Grenzwerte, Ableitungen und Ableitungsregeln, Kurvendiskussion, Extremwertaufgaben, Stammfunktionen, Integrale und Integrationstechniken.",
        ),
        stage: L("Upper school (grade 11–13)", "Oberstufe (Klasse 11–13)"),
        calculator: true,
        topic: L("Calculus", "Analysis"),
        sections: [
            { id: "limits", title: L("Limits", "Grenzwerte"), levels: ["sequences-limits", "limits-continuity"] },
            {
                id: "differentiation",
                title: L("Differentiation", "Ableiten"),
                levels: ["derivative-concept", "derivative-rules", "product-quotient-chain"],
            },
            {
                id: "using-derivatives",
                title: L("Using derivatives", "Ableitungen anwenden"),
                levels: ["tangent-lines", "curve-sketching", "optimization"],
            },
            {
                id: "integration",
                title: L("Integration", "Integrieren"),
                levels: ["antiderivatives", "definite-integrals", "integration-techniques"],
            },
        ],
        levels: withGuides(CALCULUS),
    },
    {
        id: "linear-algebra",
        tier: "pro",
        title: L("Linear algebra", "Lineare Algebra"),
        description: L(
            "Vectors, dot and cross product, lines and planes and the angles between them, matrices, Gaussian elimination, determinants, inverses, linear maps, eigenvalues.",
            "Vektoren, Skalar- und Kreuzprodukt, Geraden und Ebenen und ihre Schnittwinkel, Matrizen, Gauß-Verfahren, Determinanten, Inverse, lineare Abbildungen, Eigenwerte.",
        ),
        stage: L("Upper school and first semester", "Oberstufe und erstes Semester"),
        calculator: true,
        topic: L("Linear algebra", "Lineare Algebra"),
        sections: [
            {
                id: "vectors",
                title: L("Vectors", "Vektoren"),
                levels: [
                    "vectors",
                    "dot-product",
                    "cross-product",
                    "lines-planes",
                    "relative-positions",
                    "intersection-angles",
                ],
            },
            {
                id: "matrices-systems",
                title: L("Matrices and systems", "Matrizen und Gleichungssysteme"),
                levels: ["matrices", "gauss", "determinants", "inverse"],
            },
            {
                id: "maps-eigenvalues",
                title: L("Maps and eigenvalues", "Abbildungen und Eigenwerte"),
                levels: ["linear-maps", "eigenvalues"],
            },
        ],
        levels: withGuides(LINEAR_ALGEBRA),
    },
    {
        id: "higher-math",
        tier: "pro",
        title: L("University mathematics", "Mathe im Studium"),
        description: L(
            "Logic and sets, proofs and induction, complex numbers, series, Taylor polynomials, partial derivatives, double integrals, differential equations, distributions, numerics.",
            "Logik und Mengen, Beweise und Induktion, komplexe Zahlen, Reihen, Taylorpolynome, partielle Ableitungen, Doppelintegrale, Differentialgleichungen, Verteilungen, Numerik.",
        ),
        stage: L("University, first year", "Studium, erstes Jahr"),
        calculator: true,
        topic: L("University", "Studium"),
        sections: [
            {
                id: "foundations",
                title: L("Logic, proofs, complex numbers", "Logik, Beweise, komplexe Zahlen"),
                levels: ["logic-sets", "proofs-induction", "complex-numbers"],
            },
            { id: "series", title: L("Series", "Reihen"), levels: ["series", "taylor"] },
            {
                id: "several-variables",
                title: L("Several variables", "Mehrere Variablen"),
                levels: ["partial-derivatives", "multiple-integrals"],
            },
            {
                id: "models-numerics",
                title: L(
                    "Differential equations, distributions, numerics",
                    "Differentialgleichungen, Verteilungen, Numerik",
                ),
                levels: ["differential-equations", "distributions", "newton-method"],
            },
        ],
        levels: withGuides(HIGHER_MATH),
    },
];

export function calculatorAllowed(course: Course, level?: Level): boolean {
    return level?.calculator ?? course.calculator;
}

export const ALL_LEVELS: readonly { level: Level; course: Course; index: number }[] = COURSES.flatMap(course =>
    course.levels.map((level, index) => ({ level, course, index })),
);

export function findLevelContent(id: string) {
    return ALL_LEVELS.find(entry => entry.level.id === id);
}

/** The section of its course a level belongs to. */
export function findSection(levelId: string) {
    const course = COURSES.find(candidate => candidate.levels.some(level => level.id === levelId));
    return course?.sections.find(section => section.levels.includes(levelId));
}

export function findCourseContent(id: string) {
    return COURSES.find(course => course.id === id);
}

export function levelPath(id: string): string {
    return `/levels/${id}/`;
}

export function examPath(course: string): string {
    return `/exam/${course}/`;
}
