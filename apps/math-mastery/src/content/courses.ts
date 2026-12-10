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
            "Place value, the order of operations, divisibility, primes, gcd and lcm, negative numbers and powers.",
            "Stellenwerte, Punkt vor Strich, Teilbarkeit, Primzahlen, ggT und kgV, negative Zahlen und Potenzen.",
        ),
        stage: L("Grade 5–6", "Klasse 5–6"),
        calculator: false,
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
        levels: withGuides(GEOMETRY),
    },
    {
        id: "stochastics",
        tier: "advanced",
        title: L("Statistics and probability", "Statistik und Wahrscheinlichkeit"),
        description: L(
            "Mean, median and spread, probability, tree diagrams, counting, conditional probability, the binomial distribution, expected value.",
            "Mittelwert, Median und Streuung, Wahrscheinlichkeit, Baumdiagramme, Kombinatorik, bedingte Wahrscheinlichkeit, Binomialverteilung, Erwartungswert.",
        ),
        stage: L("Grade 6–12", "Klasse 6–12"),
        calculator: true,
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
        levels: withGuides(CALCULUS),
    },
    {
        id: "linear-algebra",
        tier: "pro",
        title: L("Linear algebra", "Lineare Algebra"),
        description: L(
            "Vectors, dot and cross product, lines and planes, matrices, Gaussian elimination, determinants, inverses, linear maps, eigenvalues.",
            "Vektoren, Skalar- und Kreuzprodukt, Geraden und Ebenen, Matrizen, Gauß-Verfahren, Determinanten, Inverse, lineare Abbildungen, Eigenwerte.",
        ),
        stage: L("Upper school and first semester", "Oberstufe und erstes Semester"),
        calculator: true,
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

export function findCourseContent(id: string) {
    return COURSES.find(course => course.id === id);
}

export function levelPath(id: string): string {
    return `/levels/${id}/`;
}

export function examPath(course: string): string {
    return `/exam/${course}/`;
}
