import { L } from "@mastery/i18n/text";
import type { CheatEntry, CheatGroup } from "@mastery/app/cheatsheet";
import type { Localized } from "@mastery/app/registry";

/** One formula: id, name, summary, the formula itself (LaTeX), examples as [LaTeX, meaning]. */
function f(
    id: string,
    name: Localized,
    summary: Localized,
    syntax: string,
    examples: readonly (readonly [string, Localized])[],
    parts?: readonly (readonly [string, Localized])[],
): CheatEntry<string> {
    return parts ? { id, name, summary, syntax, examples, parts } : { id, name, summary, syntax, examples };
}

/**
 * The formula collection: the cheat-sheet shape of the framework, with LaTeX in `syntax`, the parts'
 * labels and the examples (CheatSheetPage typesets them). Summaries and meanings may hold $math$.
 */
export const FORMULA_GROUPS: readonly CheatGroup<string>[] = [
    {
        id: "arithmetic",
        title: L("Arithmetic", "Arithmetik"),
        entries: [
            f(
                "order-of-operations",
                L("Order of operations", "Rechenreihenfolge"),
                L(
                    "Brackets, powers, then · and :, then + and −; equal rank from left to right.",
                    "Klammern, Potenzen, dann · und :, dann + und −; Gleichrangiges von links nach rechts.",
                ),
                "3 + 4 \\cdot (6 - 1)^2 = 103",
                [["20 - 5 - 3 = 12", L("left to right", "von links nach rechts")]],
            ),
            f(
                "fractions",
                L("Fraction arithmetic", "Bruchrechnen"),
                L(
                    "Add with a common denominator; multiply straight across; divide by multiplying with the reciprocal.",
                    "Addieren mit Hauptnenner; multiplizieren Zähler mal Zähler, Nenner mal Nenner; teilen mit dem Kehrwert.",
                ),
                "\\begin{gathered} \\frac{a}{b} + \\frac{c}{d} = \\frac{ad + bc}{bd} \\\\ \\frac{a}{b} \\cdot \\frac{c}{d} = \\frac{ac}{bd} \\qquad \\frac{a}{b} : \\frac{c}{d} = \\frac{a}{b} \\cdot \\frac{d}{c} \\end{gathered}",
                [
                    [
                        "\\frac{1}{4} + \\frac{1}{6} = \\frac{3}{12} + \\frac{2}{12} = \\frac{5}{12}",
                        L("lcm 12 as common denominator", "kgV 12 als Hauptnenner"),
                    ],
                ],
            ),
            f(
                "percent",
                L("Percentages", "Prozentrechnung"),
                L("Part $W$, base $G$, rate $p\\,\\%$.", "Prozentwert $W$, Grundwert $G$, Prozentsatz $p\\,\\%$."),
                "W = G \\cdot \\frac{p}{100}",
                [["25\\,\\% \\text{ of } 80 = 20", L("one quarter", "ein Viertel")]],
            ),
            f(
                "growth-factor",
                L("Growth factor", "Wachstumsfaktor"),
                L(
                    "A change by $p\\,\\%$ is one multiplication.",
                    "Eine Änderung um $p\\,\\%$ ist eine Multiplikation.",
                ),
                "q = 1 \\pm \\frac{p}{100} \\qquad K_n = K_0 \\cdot q^n",
                [["1000 \\cdot 1.03^{5} \\approx 1159.27", L("5 years at 3 % interest", "5 Jahre zu 3 % Zinsen")]],
            ),
            f(
                "gcd-lcm",
                L("gcd and lcm", "ggT und kgV"),
                L(
                    "From the prime factorisations: gcd takes the smaller, lcm the larger powers.",
                    "Aus den Primfaktorzerlegungen: ggT nimmt die kleineren, kgV die größeren Potenzen.",
                ),
                "\\gcd(a, b) \\cdot \\operatorname{lcm}(a, b) = a \\cdot b",
                [
                    [
                        "\\gcd(12, 18) = 6,\\ \\operatorname{lcm}(12, 18) = 36",
                        L("$12 = 2^2 \\cdot 3$, $18 = 2 \\cdot 3^2$", "$12 = 2^2 \\cdot 3$, $18 = 2 \\cdot 3^2$"),
                    ],
                ],
            ),
        ],
    },
    {
        id: "algebra",
        title: L("Algebra", "Algebra"),
        entries: [
            f(
                "binomials",
                L("Binomial formulas", "Binomische Formeln"),
                L(
                    "Shortcuts for squares of sums, and for factoring.",
                    "Abkürzungen für Quadrate von Summen, und zum Faktorisieren.",
                ),
                "(a \\pm b)^2 = a^2 \\pm 2ab + b^2 \\qquad (a + b)(a - b) = a^2 - b^2",
                [
                    ["(x - 3)^2 = x^2 - 6x + 9", L("second formula", "zweite Formel")],
                    ["x^2 - 25 = (x + 5)(x - 5)", L("third formula backwards", "dritte Formel rückwärts")],
                ],
            ),
            f(
                "power-laws",
                L("Power laws", "Potenzgesetze"),
                L(
                    "Same base: add exponents; power of a power: multiply.",
                    "Gleiche Basis: Exponenten addieren; Potenz einer Potenz: multiplizieren.",
                ),
                "a^m a^n = a^{m+n} \\quad \\frac{a^m}{a^n} = a^{m-n} \\quad (a^m)^n = a^{mn} \\quad a^{-n} = \\frac{1}{a^n} \\quad a^{\\frac{1}{n}} = \\sqrt[n]{a}",
                [
                    ["2^3 \\cdot 2^4 = 2^7 = 128", L("same base", "gleiche Basis")],
                    [
                        "8^{\\frac{2}{3}} = \\left(\\sqrt[3]{8}\\right)^2 = 4",
                        L("fractional exponent", "gebrochener Exponent"),
                    ],
                ],
            ),
            f(
                "log-laws",
                L("Logarithm laws", "Logarithmusgesetze"),
                L(
                    "The logarithm is the exponent: $\\log_b y = x \\iff b^x = y$.",
                    "Der Logarithmus ist der Exponent: $\\log_b y = x \\iff b^x = y$.",
                ),
                "\\log(uv) = \\log u + \\log v \\quad \\log\\frac{u}{v} = \\log u - \\log v \\quad \\log u^r = r \\log u \\quad \\log_b y = \\frac{\\ln y}{\\ln b}",
                [
                    ["\\log_2 32 = 5", L("because $2^5 = 32$", "weil $2^5 = 32$")],
                    [
                        "3^x = 20 \\Rightarrow x = \\frac{\\ln 20}{\\ln 3} \\approx 2.73",
                        L("exponential equation", "Exponentialgleichung"),
                    ],
                ],
            ),
            f(
                "pq-formula",
                L("pq formula", "pq-Formel"),
                L("For $x^2 + px + q = 0$.", "Für $x^2 + px + q = 0$."),
                "x_{1,2} = -\\frac{p}{2} \\pm \\sqrt{\\left(\\frac{p}{2}\\right)^2 - q}",
                [["x^2 - 2x - 3 = 0 \\Rightarrow x = 1 \\pm 2", L("$x = 3$ or $x = -1$", "$x = 3$ oder $x = -1$")]],
            ),
            f(
                "quadratic-formula",
                L("Quadratic formula", "Mitternachtsformel"),
                L(
                    "For $ax^2 + bx + c = 0$; the discriminant $D = b^2 - 4ac$ counts the solutions.",
                    "Für $ax^2 + bx + c = 0$; die Diskriminante $D = b^2 - 4ac$ zählt die Lösungen.",
                ),
                "x_{1,2} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}",
                [
                    [
                        "2x^2 + 3x - 2 = 0 \\Rightarrow x = \\frac{-3 \\pm 5}{4}",
                        L("$x = \\frac{1}{2}$ or $x = -2$", "$x = \\frac{1}{2}$ oder $x = -2$"),
                    ],
                ],
                [
                    ["D > 0", L("two solutions", "zwei Lösungen")],
                    ["D = 0", L("one solution", "eine Lösung")],
                    ["D < 0", L("none (in ℝ)", "keine (in ℝ)")],
                ],
            ),
            f(
                "vieta",
                L("Vieta's formulas", "Satz von Vieta"),
                L(
                    "For $x^2 + px + q = 0$ with solutions $x_1, x_2$.",
                    "Für $x^2 + px + q = 0$ mit den Lösungen $x_1, x_2$.",
                ),
                "x_1 + x_2 = -p \\qquad x_1 \\cdot x_2 = q",
                [["x^2 - 5x + 6 = (x - 2)(x - 3)", L("2 + 3 = 5, 2 · 3 = 6", "2 + 3 = 5, 2 · 3 = 6")]],
            ),
        ],
    },
    {
        id: "functions",
        title: L("Functions", "Funktionen"),
        entries: [
            f(
                "linear-function",
                L("Linear function", "Lineare Funktion"),
                L("Slope $m$, y-intercept $b$.", "Steigung $m$, y-Achsenabschnitt $b$."),
                "f(x) = mx + b \\qquad m = \\frac{y_2 - y_1}{x_2 - x_1}",
                [
                    [
                        "P(1|2),\\ Q(3|8): m = 3,\\ f(x) = 3x - 1",
                        L("line through two points", "Gerade durch zwei Punkte"),
                    ],
                ],
                [["m_1 m_2 = -1", L("perpendicular lines", "senkrechte Geraden")]],
            ),
            f(
                "vertex-form",
                L("Vertex form", "Scheitelpunktform"),
                L("A parabola with vertex $S(d \\mid e)$.", "Eine Parabel mit Scheitel $S(d \\mid e)$."),
                "f(x) = a(x - d)^2 + e",
                [
                    [
                        "x^2 - 4x + 1 = (x - 2)^2 - 3",
                        L("completing the square: $S(2 \\mid -3)$", "quadratische Ergänzung: $S(2 \\mid -3)$"),
                    ],
                ],
            ),
            f(
                "exponential-function",
                L("Exponential function", "Exponentialfunktion"),
                L("Start value $a$, growth factor $b$ per step.", "Anfangswert $a$, Wachstumsfaktor $b$ pro Schritt."),
                "f(t) = a \\cdot b^t = a \\cdot e^{kt},\\quad k = \\ln b",
                [["T_{1/2} = \\frac{\\ln 2}{|k|}", L("half-life / doubling time", "Halbwertszeit / Verdopplungszeit")]],
            ),
            f(
                "transformations",
                L("Transforming graphs", "Graphen verschieben und strecken"),
                L("What each number does to the graph of $f$.", "Was jede Zahl mit dem Graphen von $f$ macht."),
                "a \\cdot f(b(x - c)) + d",
                [["(x - 2)^2 + 1", L("parabola 2 right, 1 up", "Parabel 2 nach rechts, 1 nach oben")]],
                [
                    ["c", L("right by $c$", "um $c$ nach rechts")],
                    ["d", L("up by $d$", "um $d$ nach oben")],
                    ["a", L("vertical stretch (flip if $a < 0$)", "senkrecht strecken (spiegeln falls $a < 0$)")],
                    ["b", L("horizontal squeeze", "waagrecht stauchen")],
                ],
            ),
            f(
                "sine-function",
                L("General sine function", "Allgemeine Sinusfunktion"),
                L(
                    "Amplitude $|a|$, period $\\frac{2\\pi}{|b|}$, shift $c$, middle line $y = d$.",
                    "Amplitude $|a|$, Periode $\\frac{2\\pi}{|b|}$, Verschiebung $c$, Mittellinie $y = d$.",
                ),
                "f(x) = a \\sin(b(x - c)) + d",
                [["2\\sin(3x) \\Rightarrow p = \\frac{2\\pi}{3}", L("amplitude 2", "Amplitude 2")]],
            ),
        ],
    },
    {
        id: "geometry",
        title: L("Geometry", "Geometrie"),
        entries: [
            f(
                "areas",
                L("Areas", "Flächeninhalte"),
                L("$g$ base, $h$ height perpendicular to it.", "$g$ Grundseite, $h$ die Höhe senkrecht dazu."),
                "A_{\\square} = ab \\quad A_{\\triangle} = \\frac{1}{2} g h \\quad A_{\\text{par}} = g h \\quad A_{\\text{trap}} = \\frac{a + c}{2} h",
                [["g = 6,\\ h = 4: A_{\\triangle} = 12", L("triangle", "Dreieck")]],
            ),
            f(
                "circle",
                L("Circle", "Kreis"),
                L("Radius $r$, diameter $d = 2r$.", "Radius $r$, Durchmesser $d = 2r$."),
                "u = 2\\pi r \\qquad A = \\pi r^2 \\qquad b = \\frac{\\alpha}{360°} \\cdot 2\\pi r",
                [["r = 3: A = 9\\pi \\approx 28.27", L("exact and rounded", "exakt und gerundet")]],
                [["b", L("arc length for the angle $\\alpha$", "Bogenlänge zum Winkel $\\alpha$")]],
            ),
            f(
                "solids",
                L("Volumes", "Volumen"),
                L(
                    "Prisms and cylinders: base times height; pointed solids: a third of that.",
                    "Prismen und Zylinder: Grundfläche mal Höhe; spitze Körper: ein Drittel davon.",
                ),
                "V_{\\text{prism}} = G h \\quad V_{\\text{cyl}} = \\pi r^2 h \\quad V_{\\text{cone}} = \\frac{1}{3}\\pi r^2 h \\quad V_{\\text{sphere}} = \\frac{4}{3}\\pi r^3",
                [["O_{\\text{sphere}} = 4\\pi r^2", L("surface of a sphere", "Kugeloberfläche")]],
            ),
            f(
                "pythagoras",
                L("Pythagoras", "Pythagoras"),
                L(
                    "In a right triangle; $c$ is opposite the right angle.",
                    "Im rechtwinkligen Dreieck; $c$ liegt dem rechten Winkel gegenüber.",
                ),
                "a^2 + b^2 = c^2",
                [["3^2 + 4^2 = 5^2", L("the 3-4-5 triangle", "das 3-4-5-Dreieck")]],
            ),
            f(
                "trig-ratios",
                L("Sine, cosine, tangent", "Sinus, Kosinus, Tangens"),
                L(
                    "In a right triangle, seen from the angle $\\alpha$.",
                    "Im rechtwinkligen Dreieck, vom Winkel $\\alpha$ aus gesehen.",
                ),
                "\\sin\\alpha = \\frac{G}{H} \\quad \\cos\\alpha = \\frac{A}{H} \\quad \\tan\\alpha = \\frac{G}{A}",
                [["\\sin^2\\alpha + \\cos^2\\alpha = 1", L("always true", "gilt immer")]],
                [
                    ["G", L("opposite side", "Gegenkathete")],
                    ["A", L("adjacent side", "Ankathete")],
                    ["H", L("hypotenuse", "Hypotenuse")],
                ],
            ),
            f(
                "sine-cosine-rule",
                L("Sine and cosine rule", "Sinus- und Kosinussatz"),
                L("For every triangle.", "Für jedes Dreieck."),
                "\\frac{a}{\\sin\\alpha} = \\frac{b}{\\sin\\beta} \\qquad c^2 = a^2 + b^2 - 2ab\\cos\\gamma",
                [
                    [
                        "A = \\frac{1}{2}ab\\sin\\gamma",
                        L(
                            "area from two sides and the angle between them",
                            "Fläche aus zwei Seiten und dem Winkel dazwischen",
                        ),
                    ],
                ],
            ),
            f(
                "unit-circle-values",
                L("Exact trig values", "Exakte Winkelwerte"),
                L("Worth knowing by heart.", "Lohnt sich auswendig."),
                "\\sin 30° = \\tfrac{1}{2} \\quad \\sin 45° = \\tfrac{\\sqrt{2}}{2} \\quad \\sin 60° = \\tfrac{\\sqrt{3}}{2}",
                [["180° = \\pi", L("degrees to radians", "Grad in Bogenmaß")]],
            ),
        ],
    },
    {
        id: "coordinate-geometry",
        title: L("Vectors and coordinate geometry", "Vektoren und analytische Geometrie"),
        entries: [
            f(
                "distance",
                L("Distance and midpoint", "Abstand und Mittelpunkt"),
                L("Pythagoras in coordinates.", "Pythagoras in Koordinaten."),
                "d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2} \\qquad M = \\tfrac{1}{2}(A + B)",
                [["A(1|1),\\ B(5|4): d = 5", L("a 3-4-5 triangle", "ein 3-4-5-Dreieck")]],
            ),
            f(
                "circle-equation",
                L("Circle equation", "Kreisgleichung"),
                L("Centre $M(x_M \\mid y_M)$, radius $r$.", "Mittelpunkt $M(x_M \\mid y_M)$, Radius $r$."),
                "(x - x_M)^2 + (y - y_M)^2 = r^2",
                [
                    [
                        "(x - 1)^2 + (y + 2)^2 = 9",
                        L("centre $(1 \\mid -2)$, radius 3", "Mittelpunkt $(1 \\mid -2)$, Radius 3"),
                    ],
                ],
            ),
            f(
                "dot-product",
                L("Dot product", "Skalarprodukt"),
                L(
                    "Zero exactly when the vectors are orthogonal.",
                    "Null genau dann, wenn die Vektoren senkrecht stehen.",
                ),
                "\\vec{a} \\cdot \\vec{b} = a_1 b_1 + a_2 b_2 + a_3 b_3 = |\\vec{a}||\\vec{b}|\\cos\\varphi",
                [["\\binom{1}{2} \\cdot \\binom{4}{-2} = 0", L("orthogonal", "orthogonal")]],
            ),
            f(
                "cross-product",
                L("Cross product", "Kreuzprodukt"),
                L(
                    "Orthogonal to both; its length is the area of the parallelogram.",
                    "Senkrecht auf beiden; seine Länge ist die Fläche des Parallelogramms.",
                ),
                "\\vec{a} \\times \\vec{b} = \\begin{pmatrix} a_2 b_3 - a_3 b_2 \\\\ a_3 b_1 - a_1 b_3 \\\\ a_1 b_2 - a_2 b_1 \\end{pmatrix}",
                [["\\vec{e}_1 \\times \\vec{e}_2 = \\vec{e}_3", L("right-hand rule", "Rechte-Hand-Regel")]],
            ),
            f(
                "line-plane",
                L("Lines and planes", "Geraden und Ebenen"),
                L("Parametric form and normal form.", "Parameterform und Normalenform."),
                "g: \\vec{x} = \\vec{p} + t\\vec{u} \\qquad E: \\vec{n} \\cdot \\vec{x} = d",
                [
                    [
                        "\\text{distance}(Q, E) = \\frac{|\\vec{n} \\cdot \\vec{q} - d|}{|\\vec{n}|}",
                        L("distance point to plane", "Abstand Punkt–Ebene"),
                    ],
                ],
            ),
        ],
    },
    {
        id: "stochastics",
        title: L("Statistics and probability", "Statistik und Wahrscheinlichkeit"),
        entries: [
            f(
                "mean-sd",
                L("Mean and standard deviation", "Mittelwert und Standardabweichung"),
                L("Centre and spread of $n$ values.", "Lage und Streuung von $n$ Werten."),
                "\\bar{x} = \\frac{1}{n}\\sum x_i \\qquad s = \\sqrt{\\frac{1}{n}\\sum (x_i - \\bar{x})^2}",
                [
                    [
                        "2, 4, 6: \\bar{x} = 4,\\ s \\approx 1.63",
                        L("divide by $n$ (samples often by $n - 1$)", "durch $n$ (bei Stichproben oft $n - 1$)"),
                    ],
                ],
            ),
            f(
                "laplace",
                L("Laplace probability", "Laplace-Wahrscheinlichkeit"),
                L("All outcomes equally likely.", "Alle Ergebnisse gleich wahrscheinlich."),
                "P(E) = \\frac{|E|}{|\\Omega|} \\qquad P(\\bar{E}) = 1 - P(E)",
                [["P(\\text{6}) = \\frac{1}{6}", L("fair die", "fairer Würfel")]],
            ),
            f(
                "counting",
                L("Counting", "Kombinatorik", "combinatorics"),
                L("$k$ out of $n$.", "$k$ aus $n$."),
                "n! \\qquad \\frac{n!}{(n-k)!} \\qquad \\binom{n}{k} = \\frac{n!}{k!(n-k)!} \\qquad n^k",
                [["\\binom{49}{6} = 13\\,983\\,816", L("lotto 6 out of 49", "Lotto 6 aus 49")]],
                [
                    ["n!", L("arrangements of $n$", "Anordnungen von $n$")],
                    ["\\binom{n}{k}", L("choices without order", "Auswahlen ohne Reihenfolge")],
                    ["n^k", L("with repetition and order", "mit Wiederholung und Reihenfolge")],
                ],
            ),
            f(
                "conditional",
                L("Conditional probability and Bayes", "Bedingte Wahrscheinlichkeit und Bayes"),
                L("Probability of $A$ when $B$ is known.", "Wahrscheinlichkeit von $A$, wenn $B$ bekannt ist."),
                "P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{P(B \\mid A) P(A)}{P(B)}",
                [["P(A \\cap B) = P(A)P(B)", L("independent events", "unabhängige Ereignisse")]],
            ),
            f(
                "binomial",
                L("Binomial distribution", "Binomialverteilung"),
                L(
                    "$n$ independent trials, success probability $p$.",
                    "$n$ unabhängige Versuche, Trefferwahrscheinlichkeit $p$.",
                ),
                "P(X = k) = \\binom{n}{k} p^k (1 - p)^{n - k} \\qquad \\mu = np \\qquad \\sigma = \\sqrt{np(1 - p)}",
                [
                    [
                        "n = 10,\\ p = 0.5: P(X = 5) \\approx 0.2461",
                        L("five heads in ten flips", "fünfmal Kopf bei zehn Würfen"),
                    ],
                ],
            ),
            f(
                "expected-value",
                L("Expected value", "Erwartungswert"),
                L(
                    "The long-run average; a game is fair when the expected gain is 0.",
                    "Der langfristige Durchschnitt; ein Spiel ist fair, wenn der erwartete Gewinn 0 ist.",
                ),
                "E(X) = \\sum x_i P(X = x_i) \\qquad E(X) = \\int x f(x)\\,dx",
                [["E(X) = \\frac{1 + 2 + \\ldots + 6}{6} = 3.5", L("one die roll", "ein Würfelwurf")]],
            ),
            f(
                "normal",
                L("Normal distribution", "Normalverteilung"),
                L("The bell curve; the sigma rules.", "Die Glockenkurve; die Sigma-Regeln."),
                "f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} e^{-\\frac{(x - \\mu)^2}{2\\sigma^2}} \\qquad z = \\frac{x - \\mu}{\\sigma}",
                [["\\mu \\pm \\sigma: 68\\,\\%,\\ \\mu \\pm 2\\sigma: 95\\,\\%", L("sigma rules", "Sigma-Regeln")]],
            ),
            f(
                "hypothesis-test",
                L("Binomial test", "Binomialtest"),
                L(
                    "Reject $H_0: p = p_0$ when the count lies in the rejection region $K$.",
                    "$H_0: p = p_0$ verwerfen, wenn die Anzahl im Ablehnungsbereich $K$ liegt.",
                ),
                "H_1: p < p_0 \\Rightarrow P(X \\le k) \\le \\alpha \\qquad H_1: p > p_0 \\Rightarrow P(X \\ge k) \\le \\alpha",
                [
                    [
                        "n = 20,\\ p_0 = 0.5,\\ \\alpha = 5\\,\\%: K = \\{0, \\ldots, 5\\}",
                        L("left-tailed test", "linksseitiger Test"),
                    ],
                ],
            ),
            f(
                "confidence-interval",
                L("Confidence interval", "Konfidenzintervall"),
                L(
                    "The range for $p$ from a relative frequency $h$; $z = 1.96$ for $95\\,\\%$.",
                    "Der Bereich für $p$ aus der relativen Häufigkeit $h$; $z = 1.96$ bei $95\\,\\%$.",
                ),
                "h - z \\sqrt{\\frac{h (1 - h)}{n}} \\le p \\le h + z \\sqrt{\\frac{h (1 - h)}{n}}",
                [["n = 400,\\ h = 0.4: 0.352 \\le p \\le 0.448", L("at $95\\,\\%$", "bei $95\\,\\%$")]],
            ),
        ],
    },
    {
        id: "derivatives",
        title: L("Derivatives", "Ableitungen"),
        entries: [
            f(
                "derivative-definition",
                L("Derivative", "Ableitung"),
                L(
                    "Slope of the tangent, the limit of secant slopes.",
                    "Steigung der Tangente, Grenzwert der Sekantensteigungen.",
                ),
                "f'(x_0) = \\lim_{h \\to 0} \\frac{f(x_0 + h) - f(x_0)}{h}",
                [["t(x) = f'(x_0)(x - x_0) + f(x_0)", L("tangent line", "Tangentengleichung")]],
            ),
            f(
                "basic-derivatives",
                L("Basic derivatives", "Grundableitungen"),
                L("Power rule and the standard functions.", "Potenzregel und die Standardfunktionen."),
                "(x^n)' = nx^{n-1} \\quad (e^x)' = e^x \\quad (\\ln x)' = \\frac{1}{x} \\quad (\\sin x)' = \\cos x \\quad (\\cos x)' = -\\sin x",
                [
                    [
                        "(\\sqrt{x})' = \\frac{1}{2\\sqrt{x}}",
                        L("power rule with $n = \\frac{1}{2}$", "Potenzregel mit $n = \\frac{1}{2}$"),
                    ],
                ],
            ),
            f(
                "derivative-rules",
                L("Product, quotient, chain rule", "Produkt-, Quotienten-, Kettenregel"),
                L("For products, fractions and nested functions.", "Für Produkte, Brüche und verkettete Funktionen."),
                "(uv)' = u'v + uv' \\quad \\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2} \\quad (f(g(x)))' = f'(g(x))\\,g'(x)",
                [["(e^{3x^2})' = 6x\\,e^{3x^2}", L("chain rule", "Kettenregel")]],
            ),
            f(
                "curve-sketching",
                L("Extrema and inflection points", "Extrem- und Wendepunkte"),
                L("Necessary and sufficient conditions.", "Notwendige und hinreichende Bedingungen."),
                "f'(x_0) = 0,\\ f''(x_0) \\lessgtr 0 \\qquad f''(x_0) = 0,\\ f'''(x_0) \\ne 0",
                [["x^3 - 3x: \\max(-1|2),\\ \\min(1|-2)", L("maximum and minimum", "Hoch- und Tiefpunkt")]],
                [
                    ["f'' < 0", L("maximum", "Hochpunkt")],
                    ["f'' > 0", L("minimum", "Tiefpunkt")],
                ],
            ),
            f(
                "partial",
                L("Partial derivatives", "Partielle Ableitungen"),
                L(
                    "Differentiate by one variable, the others stay fixed.",
                    "Nach einer Variablen ableiten, die anderen bleiben fest.",
                ),
                "\\nabla f = \\begin{pmatrix} f_x \\\\ f_y \\end{pmatrix} \\qquad H = \\begin{pmatrix} f_{xx} & f_{xy} \\\\ f_{yx} & f_{yy} \\end{pmatrix}",
                [["f = x^2 y: f_x = 2xy,\\ f_y = x^2", L("one variable at a time", "eine Variable nach der anderen")]],
            ),
        ],
    },
    {
        id: "integrals",
        title: L("Integrals", "Integrale"),
        entries: [
            f(
                "antiderivatives",
                L("Basic antiderivatives", "Grundintegrale"),
                L("Plus a constant $C$.", "Plus eine Konstante $C$."),
                "\\int x^n dx = \\frac{x^{n+1}}{n+1}\\ (n \\ne -1) \\quad \\int \\frac{1}{x} dx = \\ln|x| \\quad \\int e^x dx = e^x \\quad \\int \\sin x\\,dx = -\\cos x",
                [["\\int (3x^2 + 2)\\,dx = x^3 + 2x + C", L("term by term", "Summand für Summand")]],
            ),
            f(
                "fundamental-theorem",
                L("Fundamental theorem", "Hauptsatz"),
                L("Definite integral from any antiderivative.", "Bestimmtes Integral aus einer Stammfunktion."),
                "\\int_a^b f(x)\\,dx = F(b) - F(a)",
                [["\\int_0^2 x^2\\,dx = \\frac{8}{3}", L("area under the parabola", "Fläche unter der Parabel")]],
            ),
            f(
                "substitution",
                L("Substitution", "Substitution"),
                L("The chain rule backwards.", "Die Kettenregel rückwärts."),
                "\\int f(g(x))\\,g'(x)\\,dx = F(g(x)) + C",
                [["\\int 2x\\,e^{x^2}\\,dx = e^{x^2} + C", L("$u = x^2$", "$u = x^2$")]],
            ),
            f(
                "by-parts",
                L("Integration by parts", "Partielle Integration"),
                L("The product rule backwards.", "Die Produktregel rückwärts."),
                "\\int u v'\\,dx = uv - \\int u' v\\,dx",
                [["\\int x e^x\\,dx = (x - 1)e^x + C", L("$u = x$, $v' = e^x$", "$u = x$, $v' = e^x$")]],
            ),
            f(
                "area-between",
                L("Area between curves", "Fläche zwischen Kurven"),
                L(
                    "Split at the intersections and add absolute values.",
                    "An den Schnittstellen teilen und Beträge addieren.",
                ),
                "A = \\int_a^b |f(x) - g(x)|\\,dx",
                [["\\int_0^1 (x - x^2)\\,dx = \\frac{1}{6}", L("between $x$ and $x^2$", "zwischen $x$ und $x^2$")]],
            ),
        ],
    },
    {
        id: "linear-algebra",
        title: L("Linear algebra", "Lineare Algebra"),
        entries: [
            f(
                "matrix-product",
                L("Matrix product", "Matrizenprodukt"),
                L("Row times column; in general $AB \\ne BA$.", "Zeile mal Spalte; im Allgemeinen ist $AB \\ne BA$."),
                "(AB)_{ij} = \\sum_k a_{ik} b_{kj}",
                [
                    [
                        "\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}\\begin{pmatrix} 5 \\\\ 6 \\end{pmatrix} = \\begin{pmatrix} 17 \\\\ 39 \\end{pmatrix}",
                        L("matrix times vector", "Matrix mal Vektor"),
                    ],
                ],
            ),
            f(
                "determinant",
                L("Determinant", "Determinante"),
                L(
                    "Zero exactly when the matrix is not invertible.",
                    "Null genau dann, wenn die Matrix nicht invertierbar ist.",
                ),
                "\\det\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = ad - bc \\qquad \\det(AB) = \\det A \\det B",
                [["\\det\\begin{pmatrix} 2 & 1 \\\\ 4 & 3 \\end{pmatrix} = 2", L("area factor 2", "Flächenfaktor 2")]],
            ),
            f(
                "inverse-2x2",
                L("Inverse of a 2×2 matrix", "Inverse einer 2×2-Matrix"),
                L(
                    "Swap the diagonal, negate the rest, divide by the determinant.",
                    "Diagonale tauschen, Rest negieren, durch die Determinante teilen.",
                ),
                "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}^{-1} = \\frac{1}{ad - bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}",
                [["(AB)^{-1} = B^{-1}A^{-1}", L("order reverses", "Reihenfolge dreht sich um")]],
            ),
            f(
                "eigen",
                L("Eigenvalues", "Eigenwerte"),
                L("Directions that are only stretched.", "Richtungen, die nur gestreckt werden."),
                "A\\vec{v} = \\lambda\\vec{v} \\qquad \\det(A - \\lambda E) = 0",
                [
                    [
                        "\\lambda^2 - \\operatorname{tr}(A)\\lambda + \\det A = 0",
                        L("for 2×2 matrices", "für 2×2-Matrizen"),
                    ],
                ],
            ),
            f(
                "angles-in-space",
                L("Angles in space", "Winkel im Raum"),
                L(
                    "Lines by their directions, planes by their normals; line and plane with the sine.",
                    "Geraden über ihre Richtungen, Ebenen über ihre Normalenvektoren; Gerade und Ebene mit dem Sinus.",
                ),
                "\\cos\\varphi = \\frac{|\\vec{a} \\cdot \\vec{b}|}{|\\vec{a}| |\\vec{b}|} \\qquad \\sin\\varphi = \\frac{|\\vec{n} \\cdot \\vec{u}|}{|\\vec{n}| |\\vec{u}|}",
                [
                    [
                        "\\vec{n} = (0, 0, 1),\\ \\vec{u} = (1, 2, 2): \\varphi \\approx 41.8^\\circ",
                        L("line and plane", "Gerade und Ebene"),
                    ],
                ],
            ),
        ],
    },
    {
        id: "higher-math",
        title: L("University", "Studium"),
        entries: [
            f(
                "series",
                L("Important series", "Wichtige Reihen"),
                L("Geometric series and the p-series test.", "Geometrische Reihe und p-Reihen."),
                "\\sum_{k=0}^{\\infty} q^k = \\frac{1}{1 - q}\\ (|q| < 1) \\qquad \\sum \\frac{1}{k^p} < \\infty \\iff p > 1",
                [
                    [
                        "\\sum_{k=1}^{\\infty} \\frac{1}{k} = \\infty",
                        L("the harmonic series diverges", "die harmonische Reihe divergiert"),
                    ],
                ],
            ),
            f(
                "taylor",
                L("Taylor series", "Taylorreihe"),
                L(
                    "A function as a polynomial built from its derivatives at $a$.",
                    "Eine Funktion als Polynom aus ihren Ableitungen bei $a$.",
                ),
                "f(x) = \\sum_{k=0}^{\\infty} \\frac{f^{(k)}(a)}{k!}(x - a)^k",
                [["e^x = 1 + x + \\frac{x^2}{2} + \\frac{x^3}{6} + \\ldots", L("at $a = 0$", "bei $a = 0$")]],
            ),
            f(
                "complex",
                L("Complex numbers", "Komplexe Zahlen"),
                L(
                    "$i^2 = -1$; polar form multiplies lengths and adds angles.",
                    "$i^2 = -1$; in Polarform werden Längen multipliziert und Winkel addiert.",
                ),
                "z = a + bi = r e^{i\\varphi} \\qquad |z| = \\sqrt{a^2 + b^2} \\qquad e^{i\\varphi} = \\cos\\varphi + i\\sin\\varphi",
                [["e^{i\\pi} + 1 = 0", L("Euler's identity", "Eulersche Identität")]],
            ),
            f(
                "ode",
                L("Basic differential equations", "Grundlegende Differentialgleichungen"),
                L("Growth and oscillation.", "Wachstum und Schwingung."),
                "y' = ky \\Rightarrow y = y_0 e^{kx} \\qquad y'' + \\omega^2 y = 0 \\Rightarrow y = A\\cos\\omega x + B\\sin\\omega x",
                [
                    [
                        "y' = g(x)h(y): \\int \\frac{dy}{h(y)} = \\int g(x)\\,dx",
                        L("separation of variables", "Trennung der Variablen"),
                    ],
                ],
            ),
            f(
                "newton",
                L("Newton's method", "Newton-Verfahren"),
                L(
                    "Follow the tangent to the next estimate of a zero.",
                    "Der Tangente zum nächsten Schätzwert einer Nullstelle folgen.",
                ),
                "x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}",
                [
                    [
                        "x^2 - 2,\\ x_0 = 1: x_1 = 1.5,\\ x_2 \\approx 1.4167",
                        L("towards $\\sqrt{2}$", "Richtung $\\sqrt{2}$"),
                    ],
                ],
            ),
            f(
                "induction",
                L("Induction", "Vollständige Induktion"),
                L(
                    "Base case and step prove a statement for all $n \\ge n_0$.",
                    "Anfang und Schritt beweisen eine Aussage für alle $n \\ge n_0$.",
                ),
                "A(n_0) \\land (A(n) \\Rightarrow A(n + 1))",
                [["\\sum_{k=1}^{n} k = \\frac{n(n + 1)}{2}", L("Gauss' sum", "Gaußsche Summenformel")]],
            ),
        ],
    },
];
