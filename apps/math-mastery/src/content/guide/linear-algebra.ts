import type { FigureItem, Guide, Pt } from "../types";
import { angleDeg, arrow, ask, br, dot, ex, fn, L, m, no, plus, poly, r, rect, seg, txt, yes } from "./kit";

const col = (a: number, b: number, digits = 2) =>
    `\\begin{pmatrix} ${r(a, digits)} \\\\ ${r(b, digits)} \\end{pmatrix}`;
const mat = (a: number, b: number, c: number, d: number, digits = 2) =>
    `\\begin{pmatrix} ${r(a, digits)} & ${r(b, digits)} \\\\ ${r(c, digits)} & ${r(d, digits)} \\end{pmatrix}`;
const O: Pt = [0, 0];

/** The line a·x + b·y = c as a figure item (a vertical segment when b is 0, nothing when a and b are both 0). */
function line(a: number, b: number, c: number, tone: "cyan" | "gold" | "lime" | "coral", size: number): FigureItem[] {
    if (b !== 0) return [fn(`(${c} - (${a})*x)/(${b})`, tone)];
    if (a !== 0) return [seg([c / a, -size], [c / a, size], tone)];
    return [];
}

export const LINEAR_ALGEBRA_GUIDE: Record<string, Guide> = {
    vectors: {
        idea: L(
            "“Walk 3 km east and 2 km north.” That instruction has a direction and a length, but no starting point: it works from anywhere. This is a vector. A number says how much; a vector says **how much and in which direction**, which is exactly what forces, velocities and movements in a game need. Adding vectors means following one instruction after the other. Multiplying by a number means walking the same way, only further, or backwards.",
            "„Geh 3 km nach Osten und 2 km nach Norden.“ Diese Anweisung hat eine Richtung und eine Länge, aber keinen Startpunkt: Sie funktioniert von überall. Das ist ein Vektor. Eine Zahl sagt, wie viel; ein Vektor sagt, **wie viel und in welche Richtung**, genau das brauchen Kräfte, Geschwindigkeiten und Bewegungen in einem Spiel. Vektoren addieren heißt, eine Anweisung nach der anderen zu befolgen. Mit einer Zahl malnehmen heißt, denselben Weg zu gehen, nur weiter oder rückwärts.",
        ),
        examples: [
            ex(
                L(
                    "$A(1 \\mid 2 \\mid 0)$, $B(4 \\mid 6 \\mid 12)$. How far is it from $A$ to $B$?",
                    "$A(1 \\mid 2 \\mid 0)$, $B(4 \\mid 6 \\mid 12)$. Wie weit ist es von $A$ nach $B$?",
                ),
                L(
                    "Connection vector, tip minus foot: $\\overrightarrow{AB} = B - A$.",
                    "Verbindungsvektor, Spitze minus Fuß: $\\overrightarrow{AB} = B - A$.",
                ),
                L(
                    "Component by component: $(4 - 1,\\ 6 - 2,\\ 12 - 0) = (3,\\ 4,\\ 12)$.",
                    "Komponentenweise: $(4 - 1,\\ 6 - 2,\\ 12 - 0) = (3,\\ 4,\\ 12)$.",
                ),
                L(
                    "Length: $\\sqrt{3^2 + 4^2 + 12^2} = \\sqrt{169}$.",
                    "Länge: $\\sqrt{3^2 + 4^2 + 12^2} = \\sqrt{169}$.",
                ),
                L(
                    "$= 13$. Pythagoras, once more, in three dimensions.",
                    "$= 13$. Wieder der Pythagoras, in drei Dimensionen.",
                ),
            ),
        ],
        lab: {
            view: [-8, 8, -8, 8],
            points: [
                { name: "A", at: [4, 1], snap: 1, tone: "cyan", label: "a" },
                { name: "B", at: [1, 3], snap: 1, tone: "gold", label: "b" },
            ],
            scene: (_, p) => {
                const [a, b] = [p.A!, p.B!];
                const s: Pt = [a[0] + b[0], a[1] + b[1]];
                return {
                    items: [
                        arrow(O, a, "cyan"),
                        arrow(O, b, "gold"),
                        seg(a, s, "gold", true),
                        seg(b, s, "cyan", true),
                        arrow(O, s, "lime", "a + b"),
                    ],
                    readouts: [
                        {
                            label: L("sum", "Summe"),
                            tex: `${col(a[0], a[1])} + ${col(b[0], b[1])} = ${col(s[0], s[1])}`,
                            tone: "lime",
                        },
                        {
                            label: L("length of $a + b$", "Länge von $a + b$"),
                            tex: `\\sqrt{${br(s[0])}^2 + ${br(s[1])}^2} = ${r(Math.hypot(...s))}`,
                        },
                        {
                            label: L("sum of the lengths", "Summe der Längen"),
                            tex: r(Math.hypot(...a) + Math.hypot(...b)),
                            tone: "coral",
                        },
                    ],
                    note:
                        s[0] === 0 && s[1] === 0
                            ? L(
                                  "The two vectors cancel exactly: there and back again.",
                                  "Die beiden Vektoren heben sich genau auf: hin und wieder zurück.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "Drag the tips of $a$ and $b$. The dashed copies show “tip to tail”: both routes lead to the same point, the tip of $a + b$. The detour is never shorter than the direct way: compare the two lengths.",
                "Zieh an den Spitzen von $a$ und $b$. Die gestrichelten Kopien zeigen „Spitze an Fuß“: Beide Wege führen zum selben Punkt, der Spitze von $a + b$. Der Umweg ist nie kürzer als der direkte Weg: Vergleiche die beiden Längen.",
            ),
        },
        mistakes: [
            L(
                "Computing $\\overrightarrow{AB}$ as $A - B$. It is **tip minus foot**: $B - A$.",
                "$\\overrightarrow{AB}$ als $A - B$ rechnen. Es gilt **Spitze minus Fuß**: $B - A$.",
            ),
            L(
                "Adding lengths: $|\\vec{a} + \\vec{b}|$ is usually smaller than $|\\vec{a}| + |\\vec{b}|$. Add the components first, then take the length.",
                "Längen addieren: $|\\vec{a} + \\vec{b}|$ ist meist kleiner als $|\\vec{a}| + |\\vec{b}|$. Erst die Komponenten addieren, dann die Länge bestimmen.",
            ),
        ],
        checks: [
            ask(
                L("Length of $\\binom{-3}{4}$?", "Länge von $\\binom{-3}{4}$?"),
                yes(
                    "$5$",
                    L(
                        "$\\sqrt{9 + 16}$. The square removes the minus.",
                        "$\\sqrt{9 + 16}$. Das Quadrat beseitigt das Minus.",
                    ),
                ),
                no(
                    "$1$",
                    L(
                        "That is $-3 + 4$. Square the components first.",
                        "Das ist $-3 + 4$. Erst die Komponenten quadrieren.",
                    ),
                ),
                no("$\\sqrt{7}$", L("$(-3)^2 = +9$, not $-9$.", "$(-3)^2 = +9$, nicht $-9$.")),
            ),
            ask(
                L(
                    "What does $-2 \\cdot \\vec{a}$ do to the vector $\\vec{a}$?",
                    "Was macht $-2 \\cdot \\vec{a}$ mit dem Vektor $\\vec{a}$?",
                ),
                yes(
                    L("twice as long, opposite direction", "doppelt so lang, entgegengesetzte Richtung"),
                    L("The 2 stretches, the minus turns it round.", "Die 2 streckt, das Minus dreht ihn um."),
                ),
                no(
                    L("twice as long, same direction", "doppelt so lang, gleiche Richtung"),
                    L("That is $2 \\cdot \\vec{a}$.", "Das ist $2 \\cdot \\vec{a}$."),
                ),
                no(
                    L("shorter by 2", "um 2 kürzer"),
                    L("A factor stretches; it does not subtract.", "Ein Faktor streckt; er zieht nichts ab."),
                ),
            ),
        ],
        recap: [
            L(
                "A vector is a shift: direction and length, no fixed place.",
                "Ein Vektor ist eine Verschiebung: Richtung und Länge, kein fester Ort.",
            ),
            L("Add and scale component by component.", "Addieren und Vervielfachen komponentenweise."),
            L(
                "Length: root of the sum of the squared components. $\\overrightarrow{AB} = B - A$.",
                "Länge: Wurzel aus der Summe der quadrierten Komponenten. $\\overrightarrow{AB} = B - A$.",
            ),
        ],
    },

    "dot-product": {
        idea: L(
            "Pull a sledge with a rope that points upwards at an angle: only the part of your force that points **along the way** moves the sledge. The dot product measures exactly this: how much two vectors point in the same direction. Fully aligned gives the largest value, at right angles it is zero, opposite directions give a negative number. That makes it the tool for angles, and the quickest test for “perpendicular” there is.",
            "Zieh einen Schlitten an einem Seil, das schräg nach oben zeigt: Nur der Teil deiner Kraft, der **in Wegrichtung** zeigt, bewegt den Schlitten. Das Skalarprodukt misst genau das: wie sehr zwei Vektoren in dieselbe Richtung zeigen. Ganz gleich ausgerichtet ergibt den größten Wert, im rechten Winkel ist es null, entgegengesetzt ergibt eine negative Zahl. Damit ist es das Werkzeug für Winkel und der schnellste Test auf „senkrecht“, den es gibt.",
        ),
        examples: [
            ex(
                L(
                    "Angle between $\\binom{3}{4}$ and $\\binom{4}{3}$",
                    "Winkel zwischen $\\binom{3}{4}$ und $\\binom{4}{3}$",
                ),
                L("Dot product: $3 \\cdot 4 + 4 \\cdot 3 = 24$.", "Skalarprodukt: $3 \\cdot 4 + 4 \\cdot 3 = 24$."),
                L("Lengths: both $\\sqrt{9 + 16} = 5$.", "Längen: beide $\\sqrt{9 + 16} = 5$."),
                L(
                    "$\\cos\\varphi = \\frac{24}{5 \\cdot 5} = 0.96$.",
                    "$\\cos\\varphi = \\frac{24}{5 \\cdot 5} = 0.96$.",
                ),
                L("$\\varphi = \\cos^{-1}(0.96) \\approx 16.3°$.", "$\\varphi = \\cos^{-1}(0.96) \\approx 16.3°$."),
            ),
        ],
        lab: {
            view: [-8, 8, -8, 8],
            points: [
                { name: "A", at: [5, 1], snap: 1, tone: "cyan", label: "a" },
                { name: "B", at: [2, 4], snap: 1, tone: "gold", label: "b" },
            ],
            scene: (_, p) => {
                const [a, b] = [p.A!, p.B!];
                const product = a[0] * b[0] + a[1] * b[1];
                const lengthA = Math.hypot(...a);
                const items: FigureItem[] = [arrow(O, a, "cyan"), arrow(O, b, "gold")];
                if (lengthA > 0) {
                    const t = product / (lengthA * lengthA);
                    const foot: Pt = [a[0] * t, a[1] * t];
                    items.push(seg(b, foot, "ink", true), seg(O, foot, "coral"), dot(foot, "coral"));
                }
                const zero = lengthA === 0 || Math.hypot(...b) === 0;
                return {
                    items,
                    readouts: [
                        {
                            label: L("dot product", "Skalarprodukt"),
                            tex: `${br(a[0])} \\cdot ${br(b[0])} + ${br(a[1])} \\cdot ${br(b[1])} = ${r(product)}`,
                            tone: product === 0 ? "lime" : undefined,
                        },
                        {
                            label: L("angle", "Winkel"),
                            tex: zero ? "\\text{—}" : `\\varphi = ${r(angleDeg(O, a, b), 1)}°`,
                        },
                    ],
                    note: zero
                        ? L(
                              "A zero vector has no direction, so there is no angle.",
                              "Ein Nullvektor hat keine Richtung, also gibt es keinen Winkel.",
                          )
                        : product === 0
                          ? L(
                                "Dot product 0: the vectors are perpendicular, the shadow has no length.",
                                "Skalarprodukt 0: Die Vektoren stehen senkrecht, der Schatten hat keine Länge.",
                            )
                          : product > 0
                            ? L(
                                  "Positive: the angle is below 90°, the shadow of $b$ points along $a$.",
                                  "Positiv: Der Winkel liegt unter 90°, der Schatten von $b$ zeigt in Richtung von $a$.",
                              )
                            : L(
                                  "Negative: the angle is above 90°, the shadow of $b$ points against $a$.",
                                  "Negativ: Der Winkel liegt über 90°, der Schatten von $b$ zeigt gegen $a$.",
                              ),
                };
            },
            caption: L(
                "The red segment is the shadow that $b$ casts on the line of $a$. The dot product is this shadow times the length of $a$. Turn $b$ until the shadow vanishes: what angle is that?",
                "Die rote Strecke ist der Schatten, den $b$ auf die Gerade von $a$ wirft. Das Skalarprodukt ist dieser Schatten mal die Länge von $a$. Dreh $b$, bis der Schatten verschwindet: Welcher Winkel ist das?",
            ),
        },
        mistakes: [
            L(
                "Expecting a vector as the result. The dot product is a **number** (a scalar): multiply component by component and **add up**.",
                "Als Ergebnis einen Vektor erwarten. Das Skalarprodukt ist eine **Zahl** (ein Skalar): komponentenweise malnehmen und **aufsummieren**.",
            ),
            L(
                "Forgetting the lengths in the angle formula. $\\cos\\varphi$ is the dot product **divided by both lengths**; the dot product itself is not the cosine.",
                "Die Längen in der Winkelformel vergessen. $\\cos\\varphi$ ist das Skalarprodukt **geteilt durch beide Längen**; das Skalarprodukt selbst ist nicht der Kosinus.",
            ),
        ],
        checks: [
            ask(
                L("$\\binom{2}{-1} \\cdot \\binom{3}{6} = {?}$", "$\\binom{2}{-1} \\cdot \\binom{3}{6} = {?}$"),
                yes("$0$", L("$6 - 6$: the vectors are perpendicular.", "$6 - 6$: Die Vektoren stehen senkrecht.")),
                no("$12$", L("$(-1) \\cdot 6 = -6$, not $+6$.", "$(-1) \\cdot 6 = -6$, nicht $+6$.")),
                no(
                    "$\\binom{6}{-6}$",
                    L(
                        "Add the two products: the result is a number.",
                        "Die beiden Produkte addieren: Das Ergebnis ist eine Zahl.",
                    ),
                ),
            ),
            ask(
                L(
                    "The dot product of two non-zero vectors is negative. The angle is …",
                    "Das Skalarprodukt zweier Vektoren (nicht null) ist negativ. Der Winkel ist …",
                ),
                no(
                    L("acute", "spitz", "kind of angle"),
                    L("An acute angle has a positive cosine.", "Ein spitzer Winkel hat einen positiven Kosinus."),
                ),
                yes(
                    L("obtuse", "stumpf", "kind of angle"),
                    L("Above 90° the cosine is negative.", "Über 90° ist der Kosinus negativ."),
                ),
                no(
                    L("negative", "negativ"),
                    L(
                        "The angle between vectors lies between 0° and 180°.",
                        "Der Winkel zwischen Vektoren liegt zwischen 0° und 180°.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "$\\vec{a} \\cdot \\vec{b} = a_1 b_1 + a_2 b_2 + a_3 b_3$: a number.",
                "$\\vec{a} \\cdot \\vec{b} = a_1 b_1 + a_2 b_2 + a_3 b_3$: eine Zahl.",
            ),
            L(
                "Zero exactly when the vectors are perpendicular.",
                "Null genau dann, wenn die Vektoren senkrecht stehen.",
            ),
            L(
                "$\\cos\\varphi = \\frac{\\vec{a} \\cdot \\vec{b}}{|\\vec{a}| \\cdot |\\vec{b}|}$.",
                "$\\cos\\varphi = \\frac{\\vec{a} \\cdot \\vec{b}}{|\\vec{a}| \\cdot |\\vec{b}|}$.",
            ),
        ],
    },

    "cross-product": {
        idea: L(
            "Two vectors in space that are not parallel span a flat sheet, a parallelogram. Two natural questions: how **large** is the sheet, and which direction sticks **straight out** of it? The cross product answers both at once. Its result is a new vector, perpendicular to both, whose length is the area. That is how computer graphics finds the direction a surface faces, and how physics describes torque.",
            "Zwei Vektoren im Raum, die nicht parallel sind, spannen ein flaches Blatt auf, ein Parallelogramm. Zwei naheliegende Fragen: Wie **groß** ist das Blatt, und welche Richtung steht **senkrecht** darauf? Das Kreuzprodukt beantwortet beide zugleich. Sein Ergebnis ist ein neuer Vektor, senkrecht zu beiden, dessen Länge der Flächeninhalt ist. So findet die Computergrafik die Richtung, in die eine Fläche zeigt, und so beschreibt die Physik das Drehmoment.",
        ),
        examples: [
            ex(
                L(
                    "$\\vec{a} = (1,\\ 2,\\ 3)$, $\\vec{b} = (4,\\ 5,\\ 6)$",
                    "$\\vec{a} = (1,\\ 2,\\ 3)$, $\\vec{b} = (4,\\ 5,\\ 6)$",
                ),
                L(
                    "First: $a_2 b_3 - a_3 b_2 = 2 \\cdot 6 - 3 \\cdot 5 = -3$.",
                    "Erste: $a_2 b_3 - a_3 b_2 = 2 \\cdot 6 - 3 \\cdot 5 = -3$.",
                ),
                L(
                    "Second: $a_3 b_1 - a_1 b_3 = 3 \\cdot 4 - 1 \\cdot 6 = 6$.",
                    "Zweite: $a_3 b_1 - a_1 b_3 = 3 \\cdot 4 - 1 \\cdot 6 = 6$.",
                ),
                L(
                    "Third: $a_1 b_2 - a_2 b_1 = 1 \\cdot 5 - 2 \\cdot 4 = -3$.",
                    "Dritte: $a_1 b_2 - a_2 b_1 = 1 \\cdot 5 - 2 \\cdot 4 = -3$.",
                ),
                L(
                    "Check with the dot product: $(-3,\\ 6,\\ -3) \\cdot (1,\\ 2,\\ 3) = -3 + 12 - 9 = 0$. Perpendicular.",
                    "Probe mit dem Skalarprodukt: $(-3,\\ 6,\\ -3) \\cdot (1,\\ 2,\\ 3) = -3 + 12 - 9 = 0$. Senkrecht.",
                ),
            ),
        ],
        lab: {
            view: [-8, 8, -8, 8],
            points: [
                { name: "A", at: [4, 1], snap: 1, tone: "cyan", label: "a" },
                { name: "B", at: [1, 3], snap: 1, tone: "gold", label: "b" },
            ],
            scene: (_, p) => {
                const [a, b] = [p.A!, p.B!];
                const z = a[0] * b[1] - a[1] * b[0];
                return {
                    items: [
                        poly([O, a, [a[0] + b[0], a[1] + b[1]], b], z >= 0 ? "lime" : "coral"),
                        arrow(O, a, "cyan"),
                        arrow(O, b, "gold"),
                    ],
                    readouts: [
                        {
                            label: L("third component", "dritte Komponente"),
                            tex: `a_1 b_2 - a_2 b_1 = ${br(a[0])} \\cdot ${br(b[1])} - ${br(a[1])} \\cdot ${br(b[0])} = ${r(z)}`,
                        },
                        {
                            label: L("area", "Flächeninhalt"),
                            tex: `|\\vec{a} \\times \\vec{b}| = ${r(Math.abs(z))}`,
                            tone: "lime",
                        },
                    ],
                    note:
                        z === 0
                            ? L(
                                  "The vectors are parallel (or one is zero): no sheet, area 0, cross product $\\vec{0}$.",
                                  "Die Vektoren sind parallel (oder einer ist null): kein Blatt, Fläche 0, Kreuzprodukt $\\vec{0}$.",
                              )
                            : z > 0
                              ? L(
                                    "From $a$ to $b$ it goes anticlockwise: $\\vec{a} \\times \\vec{b}$ points out of the screen, towards you.",
                                    "Von $a$ nach $b$ geht es gegen den Uhrzeigersinn: $\\vec{a} \\times \\vec{b}$ zeigt aus dem Bildschirm heraus, auf dich zu.",
                                )
                              : L(
                                    "From $a$ to $b$ it goes clockwise: $\\vec{a} \\times \\vec{b}$ points into the screen.",
                                    "Von $a$ nach $b$ geht es im Uhrzeigersinn: $\\vec{a} \\times \\vec{b}$ zeigt in den Bildschirm hinein.",
                                ),
                };
            },
            caption: L(
                "Both vectors lie in the screen plane (third component 0), so their cross product points straight out of the screen or into it. Its length is the area of the parallelogram. Swap the positions of $a$ and $b$ and watch the sign.",
                "Beide Vektoren liegen in der Bildschirmebene (dritte Komponente 0), ihr Kreuzprodukt zeigt also senkrecht aus dem Bildschirm heraus oder hinein. Seine Länge ist der Flächeninhalt des Parallelogramms. Vertausche die Lagen von $a$ und $b$ und beobachte das Vorzeichen.",
            ),
        },
        mistakes: [
            L(
                "Swapping the factors: $\\vec{b} \\times \\vec{a} = -(\\vec{a} \\times \\vec{b})$. Here the order matters.",
                "Die Faktoren vertauschen: $\\vec{b} \\times \\vec{a} = -(\\vec{a} \\times \\vec{b})$. Hier zählt die Reihenfolge.",
            ),
            L(
                "Sign error in the middle component: it is $a_3 b_1 - a_1 b_3$, the indices run “the other way round” there.",
                "Vorzeichenfehler in der mittleren Komponente: Sie lautet $a_3 b_1 - a_1 b_3$, die Indizes laufen dort „andersherum“.",
            ),
            L(
                "Taking the cross product for the triangle area. It gives the parallelogram; the triangle is **half** of it.",
                "Das Kreuzprodukt für die Dreiecksfläche halten. Es liefert das Parallelogramm; das Dreieck ist die **Hälfte** davon.",
            ),
        ],
        checks: [
            ask(
                L("$\\vec{a} \\times \\vec{a} = {?}$", "$\\vec{a} \\times \\vec{a} = {?}$"),
                yes(
                    "$\\vec{0}$",
                    L("A vector spans no area with itself.", "Ein Vektor spannt mit sich selbst keine Fläche auf."),
                ),
                no(
                    "$|\\vec{a}|^2$",
                    L(
                        "That is the dot product $\\vec{a} \\cdot \\vec{a}$, a number.",
                        "Das ist das Skalarprodukt $\\vec{a} \\cdot \\vec{a}$, eine Zahl.",
                    ),
                ),
                no("$2\\vec{a}$", L("That is $\\vec{a} + \\vec{a}$.", "Das ist $\\vec{a} + \\vec{a}$.")),
            ),
            ask(
                L(
                    "$\\vec{n} = \\vec{a} \\times \\vec{b}$. Then $\\vec{n} \\cdot \\vec{a}$ is …",
                    "$\\vec{n} = \\vec{a} \\times \\vec{b}$. Dann ist $\\vec{n} \\cdot \\vec{a}$ …",
                ),
                yes(
                    "$0$",
                    L(
                        "$\\vec{n}$ is perpendicular to $\\vec{a}$. A handy check of every cross product.",
                        "$\\vec{n}$ steht senkrecht auf $\\vec{a}$. Eine praktische Probe für jedes Kreuzprodukt.",
                    ),
                ),
                no(
                    L("the area", "der Flächeninhalt"),
                    L(
                        "The area is the **length** of $\\vec{n}$.",
                        "Der Flächeninhalt ist die **Länge** von $\\vec{n}$.",
                    ),
                ),
                no(
                    "$1$",
                    L(
                        "Perpendicular vectors have the dot product 0.",
                        "Senkrechte Vektoren haben das Skalarprodukt 0.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "$\\vec{a} \\times \\vec{b}$ is a vector perpendicular to both.",
                "$\\vec{a} \\times \\vec{b}$ ist ein Vektor senkrecht zu beiden.",
            ),
            L(
                "Its length is the area of the parallelogram; the triangle has half.",
                "Seine Länge ist die Fläche des Parallelogramms; das Dreieck hat die Hälfte.",
            ),
            L("Order matters: swapping flips the sign.", "Die Reihenfolge zählt: Vertauschen dreht das Vorzeichen um."),
        ],
    },

    "lines-planes": {
        idea: L(
            "How do you describe a straight flight path in space? Give a starting point and a direction, and let a parameter $t$ run like a clock: at $t = 0$ you are at the start, at $t = 1$ one step along, at $t = -2$ two steps behind. Every point of the line belongs to exactly one $t$. A plane works differently: the easiest way to pin down a flat surface is to say which direction is **perpendicular** to it. All points whose connection to a fixed point of the plane is at right angles to that normal lie in the plane.",
            "Wie beschreibst du eine gerade Flugbahn im Raum? Gib einen Startpunkt und eine Richtung an und lass einen Parameter $t$ wie eine Uhr laufen: Bei $t = 0$ bist du am Start, bei $t = 1$ einen Schritt weiter, bei $t = -2$ zwei Schritte dahinter. Jeder Punkt der Geraden gehört zu genau einem $t$. Eine Ebene funktioniert anders: Am einfachsten legst du eine flache Fläche fest, indem du sagst, welche Richtung **senkrecht** auf ihr steht. Alle Punkte, deren Verbindung zu einem festen Punkt der Ebene im rechten Winkel zu dieser Normalen steht, liegen in der Ebene.",
        ),
        examples: [
            ex(
                L(
                    "Where does $g: \\vec{x} = (1,\\ 0,\\ 2) + t\\,(1,\\ 1,\\ -1)$ meet the plane $x_1 + 2x_2 + x_3 = 9$?",
                    "Wo trifft $g: \\vec{x} = (1,\\ 0,\\ 2) + t\\,(1,\\ 1,\\ -1)$ die Ebene $x_1 + 2x_2 + x_3 = 9$?",
                ),
                L("A point of the line: $(1 + t,\\ t,\\ 2 - t)$.", "Ein Punkt der Geraden: $(1 + t,\\ t,\\ 2 - t)$."),
                L(
                    "Put it into the plane: $(1 + t) + 2t + (2 - t) = 9$.",
                    "In die Ebene einsetzen: $(1 + t) + 2t + (2 - t) = 9$.",
                ),
                L("$3 + 2t = 9$, so $t = 3$.", "$3 + 2t = 9$, also $t = 3$."),
                L(
                    "Back into the line: $(4,\\ 3,\\ -1)$. Check: $4 + 6 - 1 = 9$.",
                    "Zurück in die Gerade: $(4,\\ 3,\\ -1)$. Probe: $4 + 6 - 1 = 9$.",
                ),
            ),
        ],
        lab: {
            view: [-8, 8, -8, 8],
            sliders: [{ name: "t", label: L("parameter $t$", "Parameter $t$"), min: -3, max: 3, step: 0.5, value: 1 }],
            points: [
                { name: "P", at: [-2, 1], snap: 1, tone: "cyan", label: "P" },
                { name: "U", at: [0, 2], snap: 1, tone: "gold", label: "P + u" },
            ],
            scene: (v, p) => {
                const t = v.t!;
                const [P, U] = [p.P!, p.U!];
                const u: Pt = [U[0] - P[0], U[1] - P[1]];
                const X: Pt = [P[0] + t * u[0], P[1] + t * u[1]];
                if (u[0] === 0 && u[1] === 0) {
                    return {
                        items: [dot(P, "cyan")],
                        note: L(
                            "The direction vector is zero: no direction, no line.",
                            "Der Richtungsvektor ist null: keine Richtung, keine Gerade.",
                        ),
                    };
                }
                const n: Pt = [-u[1], u[0]];
                const far = 20 / Math.hypot(...u);
                return {
                    items: [
                        seg([P[0] - far * u[0], P[1] - far * u[1]], [P[0] + far * u[0], P[1] + far * u[1]], "ink"),
                        arrow(P, U, "gold", "u"),
                        arrow(P, [P[0] + n[0], P[1] + n[1]], "coral", "n"),
                        dot(X, "lime", "X"),
                    ],
                    readouts: [
                        {
                            label: L("parametric form", "Parameterform"),
                            tex: `\\vec{x} = ${col(P[0], P[1])} + t \\cdot ${col(u[0], u[1])}`,
                        },
                        {
                            label: L("point for $t$", "Punkt zu $t$"),
                            tex: `t = ${r(t)}:\\ X(${r(X[0])} \\mid ${r(X[1])})`,
                            tone: "lime",
                        },
                        {
                            label: L("normal form", "Normalenform"),
                            tex: `${r(n[0])}x_1 ${plus(n[1])}x_2 = ${r(n[0] * P[0] + n[1] * P[1])}`,
                            tone: "coral",
                        },
                    ],
                };
            },
            caption: L(
                "A line in the plane, described in two ways. With point and direction: move $t$ and $X$ runs along the line. With a normal $n$: every point of the line fulfils the same equation. In space, exactly this normal form describes a plane.",
                "Eine Gerade in der Ebene, auf zwei Arten beschrieben. Mit Punkt und Richtung: Beweg $t$, und $X$ läuft die Gerade entlang. Mit einer Normalen $n$: Jeder Punkt der Geraden erfüllt dieselbe Gleichung. Im Raum beschreibt genau diese Normalenform eine Ebene.",
            ),
        },
        mistakes: [
            L(
                "Confusing point and direction. In $\\vec{x} = \\vec{p} + t\\vec{u}$ the vector $\\vec{p}$ is a place **on** the line, $\\vec{u}$ is a direction and usually not a point of it.",
                "Punkt und Richtung verwechseln. In $\\vec{x} = \\vec{p} + t\\vec{u}$ ist $\\vec{p}$ ein Ort **auf** der Geraden, $\\vec{u}$ eine Richtung und meist kein Punkt von ihr.",
            ),
            L(
                "Reading the normal vector as a direction inside the plane. It stands **perpendicular** to it.",
                "Den Normalenvektor für eine Richtung in der Ebene halten. Er steht **senkrecht** auf ihr.",
            ),
            L(
                "Forgetting to divide by $|\\vec{n}|$ in the distance formula. Without it the result depends on how long the normal happens to be.",
                "In der Abstandsformel das Teilen durch $|\\vec{n}|$ vergessen. Ohne es hängt das Ergebnis davon ab, wie lang die Normale zufällig ist.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Does $Q(3 \\mid 1 \\mid 2)$ lie in the plane $2x_1 - x_2 + x_3 = 7$?",
                    "Liegt $Q(3 \\mid 1 \\mid 2)$ in der Ebene $2x_1 - x_2 + x_3 = 7$?",
                ),
                yes(
                    L("Yes", "Ja"),
                    L("$6 - 1 + 2 = 7$. The equation is fulfilled.", "$6 - 1 + 2 = 7$. Die Gleichung ist erfüllt."),
                ),
                no(
                    L("No", "Nein"),
                    L(
                        "Put the coordinates in: $2 \\cdot 3 - 1 + 2 = 7$.",
                        "Setze die Koordinaten ein: $2 \\cdot 3 - 1 + 2 = 7$.",
                    ),
                ),
            ),
            ask(
                L(
                    "A normal vector of the plane $3x_1 - 2x_2 + 5x_3 = 4$ is …",
                    "Ein Normalenvektor der Ebene $3x_1 - 2x_2 + 5x_3 = 4$ ist …",
                ),
                yes(
                    "$(3,\\ -2,\\ 5)$",
                    L(
                        "The coefficients of the equation are the normal.",
                        "Die Koeffizienten der Gleichung sind die Normale.",
                    ),
                ),
                no(
                    "$(3,\\ 2,\\ 5)$",
                    L("The sign belongs to the coefficient.", "Das Vorzeichen gehört zum Koeffizienten."),
                ),
                no(
                    "$(4,\\ 4,\\ 4)$",
                    L("The 4 on the right only shifts the plane.", "Die 4 rechts verschiebt die Ebene nur."),
                ),
            ),
        ],
        recap: [
            L("Line: point plus $t$ times direction.", "Gerade: Punkt plus $t$ mal Richtung."),
            L(
                "Plane: $\\vec{n} \\cdot \\vec{x} = d$, with the normal $\\vec{n}$ perpendicular to it.",
                "Ebene: $\\vec{n} \\cdot \\vec{x} = d$, mit der Normalen $\\vec{n}$ senkrecht darauf.",
            ),
            L(
                "Intersection: put the line into the plane equation and solve for $t$.",
                "Schnittpunkt: die Gerade in die Ebenengleichung einsetzen und nach $t$ auflösen.",
            ),
        ],
    },

    "relative-positions": {
        idea: L(
            "Two roads on a map cross. In reality one may run over a bridge, and no car can turn from one into the other. In space there is room for things to miss each other without being parallel, and that is what makes it different from the plane. So before you calculate an intersection, you ask what kind of pair you have: the direction vectors answer half of the question, one common point the other half.",
            "Zwei Straßen kreuzen sich auf der Karte. In Wirklichkeit führt vielleicht eine über eine Brücke, und kein Auto kann von der einen in die andere abbiegen. Im Raum ist Platz, sich zu verfehlen, ohne parallel zu sein, und genau das unterscheidet ihn von der Ebene. Bevor du also einen Schnittpunkt ausrechnest, fragst du, was für ein Paar du hast: Die Richtungsvektoren beantworten die eine Hälfte der Frage, ein gemeinsamer Punkt die andere.",
        ),
        lab: {
            view: [-6, 6, -6, 6],
            sliders: [
                { name: "m", label: L("direction of $h$", "Richtung von $h$"), min: -3, max: 3, step: 0.5, value: 1 },
                { name: "s", label: L("shift of $h$", "Verschiebung von $h$"), min: -4, max: 4, step: 1, value: 2 },
                { name: "z", label: L("height of $h$", "Höhe von $h$"), min: -3, max: 3, step: 1, value: 2 },
            ],
            scene: v => {
                const [m1, shift, z] = [v.m!, v.s!, v.z!];
                const items: FigureItem[] = [fn("0", "cyan"), fn(`(${m1})*x + (${shift})`, "gold")];
                if (m1 !== 0) items.push(dot([-shift / m1, 0], z === 0 ? "lime" : "coral"));
                const note =
                    m1 === 0
                        ? shift === 0 && z === 0
                            ? L(
                                  "Same direction, common points: identical.",
                                  "Gleiche Richtung, gemeinsame Punkte: identisch.",
                              )
                            : L(
                                  "Same direction, no common point: parallel.",
                                  "Gleiche Richtung, kein gemeinsamer Punkt: parallel.",
                              )
                        : z === 0
                          ? L(
                                "Both at height 0 and not parallel: they intersect.",
                                "Beide auf Höhe 0 und nicht parallel: Sie schneiden sich.",
                            )
                          : L(
                                "They cross only in the view from above; one passes over the other: skew.",
                                "Sie kreuzen sich nur in der Ansicht von oben; die eine führt über die andere: windschief.",
                            );
                return {
                    items,
                    readouts: [
                        {
                            label: L("direction of $g$", "Richtung von $g$"),
                            tex: "\\begin{pmatrix} 1 \\\\ 0 \\\\ 0 \\end{pmatrix}",
                            tone: "cyan",
                        },
                        {
                            label: L("direction of $h$", "Richtung von $h$"),
                            tex: `\\begin{pmatrix} 1 \\\\ ${r(m1)} \\\\ 0 \\end{pmatrix}`,
                            tone: "gold",
                        },
                        { label: L("height of $h$", "Höhe von $h$"), tex: `x_3 = ${r(z)}` },
                    ],
                    note,
                };
            },
            caption: L(
                "You look from above. $g$ lies on the ground along the first axis; $h$ runs level at the height you set. Find all four cases.",
                "Du schaust von oben. $g$ liegt am Boden entlang der ersten Achse; $h$ verläuft waagrecht in der eingestellten Höhe. Finde alle vier Fälle.",
            ),
        },
        mistakes: [
            L(
                "Calling lines parallel because they never meet. Skew lines never meet either: check the directions first.",
                "Geraden parallel nennen, weil sie sich nie treffen. Windschiefe tun das auch nicht: Erst die Richtungen prüfen.",
            ),
            L(
                "Using the same letter for both parameters. Each line needs its own: $s$ for one, $t$ for the other.",
                "Für beide Parameter denselben Buchstaben nehmen. Jede Gerade braucht ihren eigenen: $s$ für die eine, $t$ für die andere.",
            ),
            L(
                "Solving two equations and stopping. The third must hold too, or there is no intersection.",
                "Zwei Gleichungen lösen und aufhören. Auch die dritte muss stimmen, sonst gibt es keinen Schnittpunkt.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Directions $\\begin{pmatrix} 1 \\\\ 2 \\\\ 0 \\end{pmatrix}$ and $\\begin{pmatrix} 2 \\\\ 4 \\\\ 0 \\end{pmatrix}$. Which two cases are possible?",
                    "Richtungen $\\begin{pmatrix} 1 \\\\ 2 \\\\ 0 \\end{pmatrix}$ und $\\begin{pmatrix} 2 \\\\ 4 \\\\ 0 \\end{pmatrix}$. Welche zwei Fälle sind möglich?",
                ),
                yes(
                    L("identical or parallel", "identisch oder parallel"),
                    L("The second is twice the first.", "Der zweite ist das Doppelte des ersten."),
                ),
                no(
                    L("intersecting or skew", "schneidend oder windschief"),
                    L(
                        "For those the directions must not be multiples.",
                        "Dafür dürfen die Richtungen keine Vielfachen sein.",
                    ),
                ),
            ),
            ask(
                L(
                    "$\\vec{n} \\cdot \\vec{u} = 0$ for a line and a plane. What can it mean?",
                    "Für eine Gerade und eine Ebene ist $\\vec{n} \\cdot \\vec{u} = 0$. Was kann das bedeuten?",
                ),
                yes(
                    L(
                        "the line is parallel to the plane or lies in it",
                        "die Gerade ist parallel zur Ebene oder liegt in ihr",
                    ),
                    L("One point decides between the two.", "Ein Punkt entscheidet zwischen beiden."),
                ),
                no(
                    L("the line stands upright on the plane", "die Gerade steht senkrecht auf der Ebene"),
                    L(
                        "Then $\\vec{u}$ would be a multiple of $\\vec{n}$.",
                        "Dann wäre $\\vec{u}$ ein Vielfaches von $\\vec{n}$.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Lines: identical, parallel, intersecting or skew. Directions first, then a common point.",
                "Geraden: identisch, parallel, schneidend oder windschief. Erst die Richtungen, dann ein gemeinsamer Punkt.",
            ),
            L(
                "Line and plane: $\\vec{n} \\cdot \\vec{u} \\ne 0$ means one point.",
                "Gerade und Ebene: $\\vec{n} \\cdot \\vec{u} \\ne 0$ bedeutet ein Schnittpunkt.",
            ),
            L(
                "Planes: compare the normals; without a multiple they share a line.",
                "Ebenen: Normalenvektoren vergleichen; ohne Vielfaches haben sie eine Gerade gemeinsam.",
            ),
        ],
    },

    "intersection-angles": {
        idea: L(
            "How steep is a ramp, a roof, a zip line? How sharply does one wall meet another? All of these are angles between lines and planes in space, and you never need a protractor: one dot product gives them. The only thing to watch is which vectors you put in. A line brings its direction, a plane brings its normal, and the normal is turned by a right angle against the plane itself.",
            "Wie steil ist eine Rampe, ein Dach, eine Seilrutsche? Wie spitz trifft eine Wand auf die andere? All das sind Winkel zwischen Geraden und Ebenen im Raum, und du brauchst nie ein Geodreieck: Ein Skalarprodukt liefert sie. Achten musst du nur darauf, welche Vektoren du einsetzt. Eine Gerade bringt ihren Richtungsvektor mit, eine Ebene ihren Normalenvektor, und der ist gegen die Ebene selbst um einen rechten Winkel gedreht.",
        ),
        lab: {
            view: [-8, 8, -8, 8],
            points: [{ name: "B", at: [4, 3], snap: 1, tone: "cyan", label: "u" }],
            scene: (_, p) => {
                const [x, y] = p.B!;
                const size = Math.hypot(x, y);
                const plane = size === 0 ? 0 : (Math.asin(Math.abs(y) / size) * 180) / Math.PI;
                return {
                    items: [
                        seg([-8, 0], [8, 0], "ink", false, "E"),
                        arrow(O, [0, 5], "lime", "n"),
                        arrow(O, [x, y], "cyan"),
                    ],
                    readouts: [
                        {
                            label: L("angle with the plane", "Winkel zur Ebene"),
                            tex: size === 0 ? "-" : `\\varphi = ${r(plane, 1)}°`,
                            tone: "cyan",
                        },
                        {
                            label: L("angle with the normal", "Winkel zum Normalenvektor"),
                            tex: size === 0 ? "-" : `90° - \\varphi = ${r(90 - plane, 1)}°`,
                            tone: "lime",
                        },
                    ],
                    note:
                        size === 0
                            ? L("A vector of length 0 has no direction.", "Ein Vektor der Länge 0 hat keine Richtung.")
                            : y === 0
                              ? L("The line runs along the plane: 0°.", "Die Gerade verläuft in der Ebene: 0°.")
                              : x === 0
                                ? L(
                                      "The line stands upright on the plane: 90°.",
                                      "Die Gerade steht senkrecht auf der Ebene: 90°.",
                                  )
                                : undefined,
                };
            },
            caption: L(
                "The plane seen from the side. Drag the tip of $u$: the two angles always add up to $90°$.",
                "Die Ebene von der Seite gesehen. Zieh an der Spitze von $u$: Die beiden Winkel ergeben zusammen immer $90°$.",
            ),
        },
        mistakes: [
            L(
                "Using the cosine for a line and a plane. That gives the angle with the normal, $90° - \\varphi$.",
                "Bei Gerade und Ebene den Kosinus nehmen. Er liefert den Winkel zum Normalenvektor, $90° - \\varphi$.",
            ),
            L(
                "Leaving out the bars: a negative dot product then gives an angle over $90°$, the other side of the same crossing.",
                "Die Betragsstriche weglassen: Ein negatives Skalarprodukt ergibt dann einen Winkel über $90°$, den Nebenwinkel derselben Kreuzung.",
            ),
            L(
                "Putting a point of the line or the number $d$ into the formula. Only directions and normals count.",
                "Einen Punkt der Geraden oder die Zahl $d$ in die Formel setzen. Nur Richtungen und Normalenvektoren zählen.",
            ),
        ],
        checks: [
            ask(
                L(
                    "For a line and a plane, $\\frac{|\\vec{n} \\cdot \\vec{u}|}{|\\vec{n}| \\cdot |\\vec{u}|} = 0.5$. What is the angle between them?",
                    "Für eine Gerade und eine Ebene ist $\\frac{|\\vec{n} \\cdot \\vec{u}|}{|\\vec{n}| \\cdot |\\vec{u}|} = 0.5$. Wie groß ist der Winkel zwischen ihnen?",
                ),
                yes("$30°$", L("$\\sin 30° = 0.5$.", "$\\sin 30° = 0.5$.")),
                no(
                    "$60°$",
                    L(
                        "$\\cos 60° = 0.5$ is the angle with the normal.",
                        "$\\cos 60° = 0.5$ ist der Winkel zum Normalenvektor.",
                    ),
                ),
                no("$45°$", L("$\\sin 45° \\approx 0.71$.", "$\\sin 45° \\approx 0.71$.")),
            ),
            ask(
                L(
                    "How large is the angle of two planes with orthogonal normals?",
                    "Wie groß ist der Winkel zweier Ebenen mit orthogonalen Normalenvektoren?",
                ),
                yes("$90°$", L("The planes stand like floor and wall.", "Die Ebenen stehen wie Boden und Wand.")),
                no("$0°$", L("That would be parallel normals.", "Das wären parallele Normalenvektoren.")),
            ),
        ],
        recap: [
            L(
                "Lines: directions, cosine. Planes: normals, cosine.",
                "Geraden: Richtungsvektoren, Kosinus. Ebenen: Normalenvektoren, Kosinus.",
            ),
            L("Line and plane: normal and direction, sine.", "Gerade und Ebene: Normalen- und Richtungsvektor, Sinus."),
            L(
                "Bars in the numerator: the angle lies from $0°$ to $90°$.",
                "Betrag im Zähler: Der Winkel liegt zwischen $0°$ und $90°$.",
            ),
        ],
    },

    matrices: {
        idea: L(
            "A shop sells 3 products in 2 branches: that is a table of numbers, a matrix. So far nothing exciting. It becomes powerful through multiplication, which looks odd at first: **row times column**. Take the quantities bought (a row) and the prices (a column), multiply pairwise and add up: the bill. Matrix multiplication does this for every row and every column at once. That is why the sizes must fit and why the order cannot simply be swapped.",
            "Ein Laden verkauft 3 Produkte in 2 Filialen: Das ist eine Zahlentabelle, eine Matrix. Bis hierhin nichts Aufregendes. Mächtig wird sie durch die Multiplikation, die erst seltsam aussieht: **Zeile mal Spalte**. Nimm die gekauften Mengen (eine Zeile) und die Preise (eine Spalte), nimm paarweise mal und addiere: die Rechnung. Die Matrizenmultiplikation macht das für jede Zeile und jede Spalte auf einmal. Darum müssen die Größen passen, und darum lässt sich die Reihenfolge nicht einfach tauschen.",
        ),
        examples: [
            ex(
                L(
                    "$\\begin{pmatrix} 2 & 0 & 1 \\\\ 1 & 3 & 2 \\end{pmatrix} \\begin{pmatrix} 4 \\\\ 1 \\\\ 5 \\end{pmatrix}$",
                    "$\\begin{pmatrix} 2 & 0 & 1 \\\\ 1 & 3 & 2 \\end{pmatrix} \\begin{pmatrix} 4 \\\\ 1 \\\\ 5 \\end{pmatrix}$",
                ),
                L(
                    "Sizes: $2 \\times 3$ times $3 \\times 1$. The inner numbers agree (3 and 3), the result is $2 \\times 1$.",
                    "Größen: $2 \\times 3$ mal $3 \\times 1$. Die inneren Zahlen stimmen überein (3 und 3), das Ergebnis ist $2 \\times 1$.",
                ),
                L(
                    "Row 1 times the column: $2 \\cdot 4 + 0 \\cdot 1 + 1 \\cdot 5 = 13$.",
                    "Zeile 1 mal die Spalte: $2 \\cdot 4 + 0 \\cdot 1 + 1 \\cdot 5 = 13$.",
                ),
                L(
                    "Row 2 times the column: $1 \\cdot 4 + 3 \\cdot 1 + 2 \\cdot 5 = 17$.",
                    "Zeile 2 mal die Spalte: $1 \\cdot 4 + 3 \\cdot 1 + 2 \\cdot 5 = 17$.",
                ),
                L("Result: $\\binom{13}{17}$.", "Ergebnis: $\\binom{13}{17}$."),
            ),
        ],
        lab: {
            view: [0, 16, -1, 5],
            axes: false,
            grid: 0,
            sliders: [
                { name: "i", label: L("row $i$ of $A$", "Zeile $i$ von $A$"), min: 1, max: 2, step: 1, value: 1 },
                { name: "j", label: L("column $j$ of $B$", "Spalte $j$ von $B$"), min: 1, max: 2, step: 1, value: 2 },
            ],
            scene: v => {
                const [i, j] = [v.i!, v.j!];
                const A = [
                    [1, 2],
                    [3, 4],
                ];
                const B = [
                    [5, 6],
                    [7, 8],
                ];
                const C = A.map(row => [0, 1].map(c => row[0]! * B[0]![c]! + row[1]! * B[1]![c]!));
                const y = (row: number) => 3 - row * 2;
                const grid = (M: number[][], x0: number, tone: "ink" | "lime", only?: [number, number]): FigureItem[] =>
                    M.flatMap((row, a) =>
                        row.map((value, b) =>
                            txt(
                                [x0 + b * 1.6, y(a)],
                                only && (only[0] !== a || only[1] !== b) ? "·" : String(value),
                                tone,
                            ),
                        ),
                    );
                return {
                    items: [
                        rect(0.4, y(i - 1) - 0.7, 3.2, y(i - 1) + 0.7, "cyan"),
                        rect(5.6 + (j - 1) * 1.6, -0.2, 6.8 + (j - 1) * 1.6, 4.2, "gold"),
                        ...grid(A, 1, "ink"),
                        txt([4.3, 2], "·", "ink"),
                        ...grid(B, 6.2, "ink"),
                        txt([9.6, 2], "=", "ink"),
                        rect(10.5 + (j - 1) * 1.9, y(i - 1) - 0.7, 12.3 + (j - 1) * 1.9, y(i - 1) + 0.7, "lime"),
                        ...C.flatMap((row, a) =>
                            row.map((value, b) => txt([11.4 + b * 1.9, y(a)], String(value), "ink")),
                        ),
                    ],
                    readouts: [
                        {
                            label: L(m`entry (${i}, ${j})`, m`Eintrag (${i}, ${j})`),
                            tex: `${A[i - 1]![0]} \\cdot ${B[0]![j - 1]} + ${A[i - 1]![1]} \\cdot ${B[1]![j - 1]} = ${C[i - 1]![j - 1]}`,
                            tone: "lime",
                        },
                    ],
                };
            },
            caption: L(
                "Choose a row of $A$ (yellow) and a column of $B$ (orange). Their pairwise products, added up, give the highlighted entry of $AB$. Go through all four entries.",
                "Wähle eine Zeile von $A$ (gelb) und eine Spalte von $B$ (orange). Ihre paarweisen Produkte, aufsummiert, ergeben den markierten Eintrag von $AB$. Geh alle vier Einträge durch.",
            ),
        },
        mistakes: [
            L(
                "Multiplying entry by entry. That works for adding, not for multiplying: the product is row times column.",
                "Eintrag für Eintrag malnehmen. Das stimmt beim Addieren, nicht beim Multiplizieren: Das Produkt ist Zeile mal Spalte.",
            ),
            L(
                "Assuming $AB = BA$. Usually both are different, and often one of them does not even exist.",
                "$AB = BA$ annehmen. Meist sind beide verschieden, und oft existiert eines davon gar nicht.",
            ),
            L(
                "Not checking the sizes. $(m \\times n) \\cdot (n \\times p)$ works and gives $m \\times p$; the inner numbers must agree.",
                "Die Größen nicht prüfen. $(m \\times n) \\cdot (n \\times p)$ geht und ergibt $m \\times p$; die inneren Zahlen müssen übereinstimmen.",
            ),
        ],
        checks: [
            ask(
                L(
                    "$A$ is $2 \\times 3$, $B$ is $3 \\times 4$. What size is $AB$?",
                    "$A$ ist $2 \\times 3$, $B$ ist $3 \\times 4$. Welche Größe hat $AB$?",
                ),
                yes(
                    "$2 \\times 4$",
                    L(
                        "Outer numbers: rows of $A$, columns of $B$.",
                        "Die äußeren Zahlen: Zeilen von $A$, Spalten von $B$.",
                    ),
                ),
                no(
                    "$3 \\times 3$",
                    L(
                        "The inner numbers must agree; they do not appear in the result.",
                        "Die inneren Zahlen müssen übereinstimmen; im Ergebnis kommen sie nicht vor.",
                    ),
                ),
                no(
                    L("not defined", "nicht definiert"),
                    L(
                        "3 columns meet 3 rows: it fits. $BA$ would not be defined.",
                        "3 Spalten treffen auf 3 Zeilen: Es passt. $BA$ wäre nicht definiert.",
                    ),
                ),
            ),
            ask(
                L("What does the transpose $A^T$ do?", "Was macht die Transponierte $A^T$?"),
                yes(
                    L("rows become columns", "Zeilen werden zu Spalten"),
                    L(
                        "A $2 \\times 3$ matrix becomes $3 \\times 2$.",
                        "Aus einer $2 \\times 3$-Matrix wird eine $3 \\times 2$-Matrix.",
                    ),
                ),
                no(L("all signs flip", "alle Vorzeichen drehen sich um"), L("That is $-A$.", "Das ist $-A$.")),
                no(
                    L("it undoes $A$", "sie macht $A$ rückgängig"),
                    L("That is the inverse $A^{-1}$.", "Das ist die Inverse $A^{-1}$."),
                ),
            ),
        ],
        recap: [
            L(
                "Entry $(i, j)$ of $AB$: row $i$ of $A$ times column $j$ of $B$.",
                "Eintrag $(i, j)$ von $AB$: Zeile $i$ von $A$ mal Spalte $j$ von $B$.",
            ),
            L(
                "$(m \\times n) \\cdot (n \\times p) = (m \\times p)$.",
                "$(m \\times n) \\cdot (n \\times p) = (m \\times p)$.",
            ),
            L("Usually $AB \\ne BA$.", "Meist ist $AB \\ne BA$."),
        ],
    },

    gauss: {
        idea: L(
            "Three equations with three unknowns look like a knot. Gauss's idea is to untie it systematically: use the first equation to remove $x$ from the others, then the second to remove $y$ from the third. What remains is a staircase in which the last equation has only one unknown. From there you solve upwards, one unknown at a time. The row operations are allowed because they never change the solution, only the look of the equations.",
            "Drei Gleichungen mit drei Unbekannten sehen aus wie ein Knoten. Die Idee von Gauß ist, ihn systematisch zu lösen: Nutze die erste Gleichung, um $x$ aus den anderen zu entfernen, dann die zweite, um $y$ aus der dritten zu entfernen. Übrig bleibt eine Treppe, in der die letzte Gleichung nur noch eine Unbekannte hat. Von dort löst du nach oben auf, eine Unbekannte nach der anderen. Die Zeilenumformungen sind erlaubt, weil sie nie die Lösung ändern, nur das Aussehen der Gleichungen.",
        ),
        examples: [
            ex(
                L(
                    "$x + y + z = 6$, $\\ 2x + 3y + z = 11$, $\\ x + 2y + 3z = 14$",
                    "$x + y + z = 6$, $\\ 2x + 3y + z = 11$, $\\ x + 2y + 3z = 14$",
                ),
                L("Row 2 minus 2 times row 1: $y - z = -1$.", "Zeile 2 minus 2-mal Zeile 1: $y - z = -1$."),
                L("Row 3 minus row 1: $y + 2z = 8$.", "Zeile 3 minus Zeile 1: $y + 2z = 8$."),
                L(
                    "New row 3 minus new row 2: $3z = 9$, so $z = 3$.",
                    "Neue Zeile 3 minus neue Zeile 2: $3z = 9$, also $z = 3$.",
                ),
                L("Upwards: $y - 3 = -1$ gives $y = 2$.", "Nach oben: $y - 3 = -1$ ergibt $y = 2$."),
                L(
                    "$x + 2 + 3 = 6$ gives $x = 1$. Check in row 3: $1 + 4 + 9 = 14$.",
                    "$x + 2 + 3 = 6$ ergibt $x = 1$. Probe in Zeile 3: $1 + 4 + 9 = 14$.",
                ),
            ),
        ],
        lab: {
            view: [-4, 8, -4, 8],
            sliders: [
                {
                    name: "k",
                    label: L("multiple $k$ of row 1", "Vielfaches $k$ von Zeile 1"),
                    min: -2,
                    max: 2,
                    step: 0.5,
                    value: 0,
                },
            ],
            scene: v => {
                const k = v.k!;
                // Row 1: x + y = 4.  Row 2: -x + 2y = 2.  New row 2 = row 2 + k * row 1.
                const [a, b, c] = [-1 + k, 2 + k, 2 + 4 * k];
                return {
                    items: [...line(1, 1, 4, "cyan", 8), ...line(a, b, c, "gold", 8), dot([2, 2], "lime", "S")],
                    readouts: [
                        { label: L("row 1", "Zeile 1"), tex: "x + y = 4", tone: "cyan" },
                        {
                            label: L("row 2 + k · row 1", "Zeile 2 + k · Zeile 1"),
                            tex: `${r(a)}x ${plus(b)}y = ${r(c)}`,
                            tone: "gold",
                        },
                        { label: L("solution", "Lösung"), tex: "(2 \\mid 2)", tone: "lime" },
                    ],
                    note:
                        a === 0
                            ? L(
                                  "$x$ is eliminated: the row reads $3y = 6$, a horizontal line. $y = 2$ can be read off.",
                                  "$x$ ist eliminiert: Die Zeile lautet $3y = 6$, eine waagerechte Gerade. $y = 2$ lässt sich ablesen.",
                              )
                            : b === 0
                              ? L(
                                    "$y$ is eliminated: the row reads $-3x = -6$, a vertical line.",
                                    "$y$ ist eliminiert: Die Zeile lautet $-3x = -6$, eine senkrechte Gerade.",
                                )
                              : undefined,
                };
            },
            caption: L(
                "Two equations, two lines. Adding a multiple of row 1 to row 2 turns the orange line around the solution $S$, but never moves $S$. Find the $k$ that eliminates $x$: the line becomes horizontal.",
                "Zwei Gleichungen, zwei Geraden. Ein Vielfaches von Zeile 1 zu Zeile 2 zu addieren dreht die orangefarbene Gerade um die Lösung $S$, verschiebt $S$ aber nie. Finde das $k$, das $x$ eliminiert: Die Gerade wird waagerecht.",
            ),
        },
        mistakes: [
            L(
                "Applying an operation to the left side only. The right side, behind the bar, takes part in every step.",
                "Eine Umformung nur auf die linke Seite anwenden. Die rechte Seite, hinter dem Strich, macht jeden Schritt mit.",
            ),
            L(
                "Sign slips when subtracting rows. Safer: multiply the row by a negative number and **add**.",
                "Vorzeichenfehler beim Subtrahieren von Zeilen. Sicherer: die Zeile mit einer negativen Zahl malnehmen und **addieren**.",
            ),
            L(
                "Misreading the end: $0\\ 0\\ 0 \\mid 5$ means no solution, $0\\ 0\\ 0 \\mid 0$ means infinitely many.",
                "Das Ende falsch lesen: $0\\ 0\\ 0 \\mid 5$ heißt keine Lösung, $0\\ 0\\ 0 \\mid 0$ heißt unendlich viele.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Row 1 is $(2,\\ 1 \\mid 5)$, row 2 is $(6,\\ 4 \\mid 18)$. Which step removes the 6?",
                    "Zeile 1 ist $(2,\\ 1 \\mid 5)$, Zeile 2 ist $(6,\\ 4 \\mid 18)$. Welcher Schritt beseitigt die 6?",
                ),
                yes(
                    L("row 2 minus 3 times row 1", "Zeile 2 minus 3-mal Zeile 1"),
                    L(
                        "$6 - 3 \\cdot 2 = 0$. The new row: $(0,\\ 1 \\mid 3)$.",
                        "$6 - 3 \\cdot 2 = 0$. Die neue Zeile: $(0,\\ 1 \\mid 3)$.",
                    ),
                ),
                no(
                    L("row 2 minus row 1", "Zeile 2 minus Zeile 1"),
                    L("That leaves $6 - 2 = 4$.", "Dann bleibt $6 - 2 = 4$."),
                ),
                no(
                    L("row 2 divided by 6", "Zeile 2 durch 6 teilen"),
                    L("That makes a 1, not a 0.", "Das ergibt eine 1, keine 0."),
                ),
            ),
            ask(
                L("Which operation is **not** allowed?", "Welche Umformung ist **nicht** erlaubt?"),
                no(
                    L("swapping two rows", "zwei Zeilen tauschen"),
                    L(
                        "The order of the equations does not matter.",
                        "Die Reihenfolge der Gleichungen spielt keine Rolle.",
                    ),
                ),
                yes(
                    L("multiplying a row by 0", "eine Zeile mit 0 malnehmen"),
                    L(
                        "That destroys the equation and its information.",
                        "Das zerstört die Gleichung und ihre Information.",
                    ),
                ),
                no(
                    L(
                        "adding a multiple of one row to another",
                        "ein Vielfaches einer Zeile zu einer anderen addieren",
                    ),
                    L("That is the main tool.", "Das ist das Hauptwerkzeug."),
                ),
            ),
        ],
        recap: [
            L(
                "Row operations change the equations, never the solution.",
                "Zeilenumformungen ändern die Gleichungen, nie die Lösung.",
            ),
            L("Goal: a staircase of zeros below the diagonal.", "Ziel: eine Treppe aus Nullen unter der Diagonale."),
            L("Then solve from the bottom row upwards.", "Dann von der untersten Zeile aus nach oben auflösen."),
        ],
    },

    determinants: {
        idea: L(
            "A matrix moves every point of the plane. A small square becomes a parallelogram, and the determinant is one number that tells what happened to its **area**: 3 means three times as large, $0.5$ means half. A negative sign means the figure was flipped over like a pancake. And the most important case: determinant 0 means the whole plane was squashed flat onto a line. Then information is lost and there is no way back, which is why such a matrix has no inverse.",
            "Eine Matrix bewegt jeden Punkt der Ebene. Aus einem kleinen Quadrat wird ein Parallelogramm, und die Determinante ist eine Zahl, die sagt, was mit seiner **Fläche** passiert ist: 3 heißt dreimal so groß, $0.5$ heißt halb so groß. Ein negatives Vorzeichen heißt, die Figur wurde umgedreht wie ein Pfannkuchen. Und der wichtigste Fall: Determinante 0 heißt, die ganze Ebene wurde auf eine Gerade plattgedrückt. Dann geht Information verloren, und es gibt keinen Weg zurück, deshalb hat eine solche Matrix keine Inverse.",
        ),
        examples: [
            ex(
                L(
                    "$\\det \\begin{pmatrix} 1 & 2 & 0 \\\\ 3 & 1 & 2 \\\\ 0 & 1 & 1 \\end{pmatrix}$ with Sarrus",
                    "$\\det \\begin{pmatrix} 1 & 2 & 0 \\\\ 3 & 1 & 2 \\\\ 0 & 1 & 1 \\end{pmatrix}$ mit Sarrus",
                ),
                L(
                    "Diagonals to the lower right: $1 \\cdot 1 \\cdot 1 + 2 \\cdot 2 \\cdot 0 + 0 \\cdot 3 \\cdot 1 = 1$.",
                    "Diagonalen nach rechts unten: $1 \\cdot 1 \\cdot 1 + 2 \\cdot 2 \\cdot 0 + 0 \\cdot 3 \\cdot 1 = 1$.",
                ),
                L(
                    "Diagonals to the upper right: $0 \\cdot 1 \\cdot 0 + 1 \\cdot 2 \\cdot 1 + 1 \\cdot 3 \\cdot 2 = 8$.",
                    "Diagonalen nach rechts oben: $0 \\cdot 1 \\cdot 0 + 1 \\cdot 2 \\cdot 1 + 1 \\cdot 3 \\cdot 2 = 8$.",
                ),
                L("Difference: $1 - 8 = -7$.", "Differenz: $1 - 8 = -7$."),
                L("Not zero, so the matrix is invertible.", "Nicht null, also ist die Matrix invertierbar."),
            ),
        ],
        lab: {
            view: [-6, 6, -6, 6],
            points: [
                { name: "A", at: [3, 1], snap: 1, tone: "cyan", label: "A·e₁" },
                { name: "B", at: [1, 2], snap: 1, tone: "gold", label: "A·e₂" },
            ],
            scene: (_, p) => {
                const [a, b] = [p.A!, p.B!];
                const det = a[0] * b[1] - b[0] * a[1];
                return {
                    items: [
                        rect(0, 0, 1, 1, "ink", false),
                        poly([O, a, [a[0] + b[0], a[1] + b[1]], b], det > 0 ? "lime" : "coral"),
                        arrow(O, a, "cyan"),
                        arrow(O, b, "gold"),
                    ],
                    readouts: [
                        { label: L("matrix", "Matrix"), tex: `A = ${mat(a[0], b[0], a[1], b[1])}` },
                        {
                            label: L("determinant", "Determinante"),
                            tex: `${br(a[0])} \\cdot ${br(b[1])} - ${br(b[0])} \\cdot ${br(a[1])} = ${r(det)}`,
                            tone: det === 0 ? "coral" : "lime",
                        },
                    ],
                    note:
                        det === 0
                            ? L(
                                  "The parallelogram has collapsed to a line: determinant 0, the matrix is not invertible.",
                                  "Das Parallelogramm ist zu einer Strecke zusammengefallen: Determinante 0, die Matrix ist nicht invertierbar.",
                              )
                            : det < 0
                              ? L(
                                    "Negative: from the first column to the second it now goes clockwise, the figure is mirrored.",
                                    "Negativ: Von der ersten zur zweiten Spalte geht es jetzt im Uhrzeigersinn, die Figur ist gespiegelt.",
                                )
                              : L(
                                    "The unit square (outlined) of area 1 becomes a parallelogram with this area.",
                                    "Das Einheitsquadrat (umrandet) mit Fläche 1 wird zu einem Parallelogramm mit dieser Fläche.",
                                ),
                };
            },
            caption: L(
                "The two arrows are the columns of the matrix: the images of the unit vectors. The parallelogram is the image of the unit square, and its area is the absolute value of the determinant. Drag one arrow onto the line of the other.",
                "Die beiden Pfeile sind die Spalten der Matrix: die Bilder der Einheitsvektoren. Das Parallelogramm ist das Bild des Einheitsquadrats, und seine Fläche ist der Betrag der Determinante. Zieh einen Pfeil auf die Gerade des anderen.",
            ),
        },
        mistakes: [
            L(
                "Adding instead of subtracting: $\\det = ad - bc$, main diagonal **minus** the other one.",
                "Addieren statt subtrahieren: $\\det = ad - bc$, Hauptdiagonale **minus** die andere.",
            ),
            L(
                "Assuming that $\\det(2A) = 2\\det A$. For an $n \\times n$ matrix every row is doubled, so the factor is $2^n$.",
                "Annehmen, dass $\\det(2A) = 2\\det A$ gilt. Bei einer $n \\times n$-Matrix wird jede Zeile verdoppelt, der Faktor ist also $2^n$.",
            ),
            L(
                "Using Sarrus for $4 \\times 4$ matrices. It only works for $3 \\times 3$; beyond that expand along a row or use Gauss.",
                "Sarrus bei $4 \\times 4$-Matrizen benutzen. Die Regel gilt nur für $3 \\times 3$; darüber nach einer Zeile entwickeln oder Gauß nehmen.",
            ),
        ],
        checks: [
            ask(
                L(
                    "$\\det \\begin{pmatrix} 3 & 2 \\\\ 6 & 4 \\end{pmatrix} = {?}$",
                    "$\\det \\begin{pmatrix} 3 & 2 \\\\ 6 & 4 \\end{pmatrix} = {?}$",
                ),
                yes(
                    "$0$",
                    L(
                        "$12 - 12$. The second row is twice the first.",
                        "$12 - 12$. Die zweite Zeile ist das Doppelte der ersten.",
                    ),
                ),
                no("$24$", L("$ad + bc$: it must be minus.", "$ad + bc$: Es muss ein Minus sein.")),
                no("$-6$", L("$3 \\cdot 4 - 2 \\cdot 6 = 12 - 12$.", "$3 \\cdot 4 - 2 \\cdot 6 = 12 - 12$.")),
            ),
            ask(
                L(
                    "$\\det A = 3$ and $\\det B = -2$. Then $\\det(AB) = {?}$",
                    "$\\det A = 3$ und $\\det B = -2$. Dann ist $\\det(AB) = {?}$",
                ),
                no(
                    "$1$",
                    L("Determinants multiply, they do not add.", "Determinanten werden malgenommen, nicht addiert."),
                ),
                yes("$-6$", L("First areas times $-2$, then times 3.", "Erst Flächen mal $-2$, dann mal 3.")),
                no(
                    "$6$",
                    L(
                        "The mirror image of $B$ stays a mirror image.",
                        "Die Spiegelung durch $B$ bleibt eine Spiegelung.",
                    ),
                ),
            ),
        ],
        recap: [
            L("$2 \\times 2$: $\\det = ad - bc$.", "$2 \\times 2$: $\\det = ad - bc$."),
            L(
                "$|\\det A|$ is the factor by which $A$ changes areas (volumes).",
                "$|\\det A|$ ist der Faktor, um den $A$ Flächen (Volumen) ändert.",
            ),
            L("$\\det A = 0$: squashed flat, not invertible.", "$\\det A = 0$: plattgedrückt, nicht invertierbar."),
        ],
    },

    inverse: {
        idea: L(
            "You encrypt a message by multiplying with a matrix. To read it, the receiver needs a matrix that **undoes** the first one: the inverse. It is the matrix version of dividing. For numbers, the inverse of 5 is $\\frac{1}{5}$, and only 0 has none. For matrices it is the same story with the determinant: if it is 0, the matrix has squashed different points onto the same place, and nothing can tell them apart again.",
            "Du verschlüsselst eine Nachricht, indem du sie mit einer Matrix malnimmst. Zum Lesen braucht der Empfänger eine Matrix, die die erste **rückgängig macht**: die Inverse. Sie ist die Matrix-Version des Teilens. Bei Zahlen ist der Kehrwert von 5 gleich $\\frac{1}{5}$, und nur die 0 hat keinen. Bei Matrizen ist es dieselbe Geschichte mit der Determinante: Ist sie 0, hat die Matrix verschiedene Punkte auf dieselbe Stelle gedrückt, und nichts kann sie wieder auseinanderhalten.",
        ),
        examples: [
            ex(
                L(
                    "Inverse of $A = \\begin{pmatrix} 3 & 1 \\\\ 5 & 2 \\end{pmatrix}$",
                    "Inverse von $A = \\begin{pmatrix} 3 & 1 \\\\ 5 & 2 \\end{pmatrix}$",
                ),
                L(
                    "Determinant: $3 \\cdot 2 - 1 \\cdot 5 = 1$. Not zero, so the inverse exists.",
                    "Determinante: $3 \\cdot 2 - 1 \\cdot 5 = 1$. Nicht null, also gibt es die Inverse.",
                ),
                L(
                    "Swap the diagonal entries, flip the signs of the others: $\\begin{pmatrix} 2 & -1 \\\\ -5 & 3 \\end{pmatrix}$.",
                    "Diagonaleinträge tauschen, bei den anderen das Vorzeichen drehen: $\\begin{pmatrix} 2 & -1 \\\\ -5 & 3 \\end{pmatrix}$.",
                ),
                L(
                    "Divide by the determinant 1: nothing changes.",
                    "Durch die Determinante 1 teilen: Es ändert sich nichts.",
                ),
                L(
                    "Check the first entry of $A A^{-1}$: $3 \\cdot 2 + 1 \\cdot (-5) = 1$. Correct.",
                    "Probe am ersten Eintrag von $A A^{-1}$: $3 \\cdot 2 + 1 \\cdot (-5) = 1$. Stimmt.",
                ),
            ),
        ],
        lab: {
            view: [-8, 8, -8, 8],
            sliders: [
                {
                    name: "s",
                    label: L("entry $s$ of the matrix", "Eintrag $s$ der Matrix"),
                    min: -1,
                    max: 3,
                    step: 1,
                    value: 1,
                },
            ],
            points: [{ name: "P", at: [1, 2], snap: 1, tone: "cyan", label: "P" }],
            scene: (v, p) => {
                const s = v.s!;
                const P = p.P!;
                const Q: Pt = [2 * P[0] + s * P[1], P[0] + P[1]];
                const det = 2 - s;
                const items: FigureItem[] = [arrow(P, Q, "gold", "A"), dot(Q, "gold", "Q")];
                if (det === 0) items.unshift(fn("x/2", "coral", true));
                return {
                    items,
                    readouts: [
                        { label: L("matrix", "Matrix"), tex: `A = ${mat(2, s, 1, 1)},\\ \\det A = ${det}` },
                        {
                            label: L("there", "hin", "from P to its image Q"),
                            tex: `Q = A \\cdot ${col(P[0], P[1])} = ${col(Q[0], Q[1])}`,
                            tone: "gold",
                        },
                        {
                            label: L("back", "zurück", "from Q back to P"),
                            tex:
                                det === 0
                                    ? "\\text{—}"
                                    : `A^{-1} = \\frac{1}{${det}}${mat(1, -s, -1, 2)},\\ A^{-1} Q = ${col((Q[0] - s * Q[1]) / det, (-Q[0] + 2 * Q[1]) / det)}`,
                            tone: "cyan",
                        },
                    ],
                    note:
                        det === 0
                            ? L(
                                  "Determinant 0: every point lands on the dashed line. Many points share the same image, so there is no way back.",
                                  "Determinante 0: Jeder Punkt landet auf der gestrichelten Geraden. Viele Punkte teilen sich dasselbe Bild, also gibt es keinen Weg zurück.",
                              )
                            : L(
                                  "The inverse brings $Q$ back exactly to $P$.",
                                  "Die Inverse bringt $Q$ genau zurück zu $P$.",
                              ),
                };
            },
            caption: L(
                "The matrix sends $P$ to $Q$; its inverse sends $Q$ back. Drag $P$ around. Then set $s = 2$: the determinant becomes 0, and all images lie on one line.",
                "Die Matrix schickt $P$ nach $Q$; ihre Inverse schickt $Q$ zurück. Zieh $P$ umher. Stell dann $s = 2$ ein: Die Determinante wird 0, und alle Bilder liegen auf einer Geraden.",
            ),
        },
        mistakes: [
            L(
                "Taking the reciprocal of every entry. The inverse is not built entry by entry; use the formula or Gauss-Jordan.",
                "Von jedem Eintrag den Kehrwert nehmen. Die Inverse entsteht nicht Eintrag für Eintrag; nimm die Formel oder Gauß-Jordan.",
            ),
            L(
                "Forgetting to divide by the determinant in the $2 \\times 2$ formula.",
                "In der $2 \\times 2$-Formel das Teilen durch die Determinante vergessen.",
            ),
            L(
                "Assuming that $(AB)^{-1} = A^{-1}B^{-1}$. The order reverses: $(AB)^{-1} = B^{-1}A^{-1}$, like taking off shoes before socks.",
                "Annehmen, dass $(AB)^{-1} = A^{-1}B^{-1}$ gilt. Die Reihenfolge dreht sich um: $(AB)^{-1} = B^{-1}A^{-1}$, wie Schuhe vor den Socken ausziehen.",
            ),
        ],
        checks: [
            ask(
                L("$A^{-1}$ exists exactly when …", "$A^{-1}$ existiert genau dann, wenn …"),
                yes(
                    "$\\det A \\ne 0$",
                    L(
                        "Then nothing was squashed flat and every image comes from exactly one point.",
                        "Dann wurde nichts plattgedrückt, und jeder Bildpunkt kommt von genau einem Punkt.",
                    ),
                ),
                no(
                    L("no entry of $A$ is 0", "kein Eintrag von $A$ 0 ist"),
                    L(
                        "The identity matrix has zeros and is its own inverse.",
                        "Die Einheitsmatrix hat Nullen und ist ihre eigene Inverse.",
                    ),
                ),
                no(
                    "$\\det A > 0$",
                    L("Negative determinants are fine too.", "Negative Determinanten sind auch in Ordnung."),
                ),
            ),
            ask(
                L(
                    "$A\\vec{x} = \\vec{b}$ with invertible $A$. Then $\\vec{x} = {?}$",
                    "$A\\vec{x} = \\vec{b}$ mit invertierbarem $A$. Dann ist $\\vec{x} = {?}$",
                ),
                yes(
                    "$A^{-1}\\vec{b}$",
                    L(
                        "Multiply both sides from the left by $A^{-1}$.",
                        "Beide Seiten von links mit $A^{-1}$ malnehmen.",
                    ),
                ),
                no(
                    "$\\vec{b}A^{-1}$",
                    L(
                        "The sizes do not fit, and the order matters.",
                        "Die Größen passen nicht, und die Reihenfolge zählt.",
                    ),
                ),
                no(
                    "$\\frac{\\vec{b}}{A}$",
                    L(
                        "There is no division by a matrix; the inverse takes that role.",
                        "Durch eine Matrix teilt man nicht; diese Rolle übernimmt die Inverse.",
                    ),
                ),
            ),
        ],
        recap: [
            L("$A A^{-1} = E$: the inverse undoes $A$.", "$A A^{-1} = E$: Die Inverse macht $A$ rückgängig."),
            L("It exists exactly when $\\det A \\ne 0$.", "Sie existiert genau dann, wenn $\\det A \\ne 0$."),
            L(
                "$2 \\times 2$: swap the diagonal, flip the other signs, divide by $\\det A$.",
                "$2 \\times 2$: Diagonale tauschen, andere Vorzeichen drehen, durch $\\det A$ teilen.",
            ),
        ],
    },

    "linear-maps": {
        idea: L(
            "Rotate a picture on your phone, zoom it, tilt it: each of these is a matrix at work. A linear map moves all points at once, and it keeps the grid in order: straight lines stay straight, parallel lines stay parallel, the origin stays put. The great simplification: you only need to know where the **two unit arrows** land. Those two images are the columns of the matrix, and everything else follows.",
            "Dreh ein Bild auf dem Handy, zoom es, kipp es: Jedes Mal ist eine Matrix am Werk. Eine lineare Abbildung bewegt alle Punkte auf einmal und hält dabei das Gitter in Ordnung: Geraden bleiben Geraden, Parallelen bleiben parallel, der Ursprung bleibt, wo er ist. Die große Vereinfachung: Du musst nur wissen, wo die **zwei Einheitspfeile** landen. Diese beiden Bilder sind die Spalten der Matrix, und alles andere folgt daraus.",
        ),
        examples: [
            ex(
                L(
                    "Where does $A = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$ send the point $(3 \\mid 2)$?",
                    "Wohin schickt $A = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$ den Punkt $(3 \\mid 2)$?",
                ),
                L(
                    "Read the columns: $\\vec{e}_1 \\mapsto (0,\\ 1)$, $\\vec{e}_2 \\mapsto (-1,\\ 0)$. Both are turned by 90°.",
                    "Lies die Spalten: $\\vec{e}_1 \\mapsto (0,\\ 1)$, $\\vec{e}_2 \\mapsto (-1,\\ 0)$. Beide sind um 90° gedreht.",
                ),
                L(
                    "$(3 \\mid 2)$ is 3 times $\\vec{e}_1$ plus 2 times $\\vec{e}_2$.",
                    "$(3 \\mid 2)$ ist 3-mal $\\vec{e}_1$ plus 2-mal $\\vec{e}_2$.",
                ),
                L(
                    "So the image is $3 \\cdot (0,\\ 1) + 2 \\cdot (-1,\\ 0) = (-2,\\ 3)$.",
                    "Also ist das Bild $3 \\cdot (0,\\ 1) + 2 \\cdot (-1,\\ 0) = (-2,\\ 3)$.",
                ),
                L(
                    "The matrix is the rotation by 90° anticlockwise.",
                    "Die Matrix ist die Drehung um 90° gegen den Uhrzeigersinn.",
                ),
            ),
        ],
        lab: {
            view: [-6, 6, -6, 6],
            sliders: [
                {
                    name: "w",
                    label: L("rotation in degrees", "Drehung in Grad"),
                    min: -180,
                    max: 180,
                    step: 15,
                    value: 30,
                },
                { name: "s", label: L("shear", "Scherung"), min: -2, max: 2, step: 0.5, value: 0 },
            ],
            scene: v => {
                const [w, s] = [(v.w! * Math.PI) / 180, v.s!];
                // Rotation after shear: R(w) · [[1, s], [0, 1]]
                const [a, c] = [Math.cos(w), Math.sin(w)];
                const [b, d] = [a * s - c, c * s + a];
                const map = (pt: Pt): Pt => [a * pt[0] + b * pt[1], c * pt[0] + d * pt[1]];
                const house: Pt[] = [
                    [0, 0],
                    [3, 0],
                    [3, 2],
                    [1.5, 3.5],
                    [0, 2],
                ];
                return {
                    items: [
                        poly(house, "ink", false),
                        poly(house.map(map), "lime"),
                        arrow(O, map([1, 0]), "cyan", "A·e₁"),
                        arrow(O, map([0, 1]), "gold", "A·e₂"),
                    ],
                    readouts: [
                        { label: L("matrix", "Matrix"), tex: `A = ${mat(a, b, c, d)}` },
                        { label: L("determinant", "Determinante"), tex: r(a * d - b * c), tone: "lime" },
                    ],
                    note:
                        v.w === 0 && s === 0
                            ? L("The identity: nothing moves.", "Die Identität: Nichts bewegt sich.")
                            : s === 0
                              ? L(
                                    "A pure rotation: lengths and angles are kept.",
                                    "Eine reine Drehung: Längen und Winkel bleiben erhalten.",
                                )
                              : L(
                                    "With shear the house leans, but its area stays the same: determinant 1.",
                                    "Mit Scherung neigt sich das Haus, aber seine Fläche bleibt gleich: Determinante 1.",
                                ),
                };
            },
            caption: L(
                "The outlined house is the original, the green one its image. The two arrows are the images of the unit vectors; their coordinates are the columns of the matrix. Rotation and shear both keep the area.",
                "Das umrandete Haus ist das Original, das grüne sein Bild. Die beiden Pfeile sind die Bilder der Einheitsvektoren; ihre Koordinaten sind die Spalten der Matrix. Drehung und Scherung erhalten beide die Fläche.",
            ),
        },
        mistakes: [
            L(
                "Reading the images of the unit vectors from the **rows**. They are the **columns**.",
                "Die Bilder der Einheitsvektoren aus den **Zeilen** ablesen. Es sind die **Spalten**.",
            ),
            L(
                "Combining maps in the wrong order: $BA\\vec{x}$ applies $A$ first, then $B$. The matrix next to the vector acts first.",
                "Abbildungen in der falschen Reihenfolge verketten: $BA\\vec{x}$ wendet zuerst $A$ an, dann $B$. Die Matrix neben dem Vektor wirkt zuerst.",
            ),
            L(
                "Expecting a shift. A linear map always keeps the origin; a translation is not linear.",
                "Eine Verschiebung erwarten. Eine lineare Abbildung lässt den Ursprung immer fest; eine Verschiebung ist nicht linear.",
            ),
        ],
        checks: [
            ask(
                L(
                    "$A = \\begin{pmatrix} 2 & 0 \\\\ 0 & 2 \\end{pmatrix}$ is …",
                    "$A = \\begin{pmatrix} 2 & 0 \\\\ 0 & 2 \\end{pmatrix}$ ist …",
                ),
                yes(
                    L("a stretch by the factor 2", "eine Streckung mit Faktor 2"),
                    L(
                        "Both unit vectors double: every point moves twice as far out.",
                        "Beide Einheitsvektoren verdoppeln sich: Jeder Punkt rückt doppelt so weit hinaus.",
                    ),
                ),
                no(
                    L("a rotation", "eine Drehung"),
                    L("The unit vectors keep their directions.", "Die Einheitsvektoren behalten ihre Richtungen."),
                ),
                no(
                    L("a shift by 2", "eine Verschiebung um 2"),
                    L("The origin stays where it is.", "Der Ursprung bleibt, wo er ist."),
                ),
            ),
            ask(
                L(
                    "A map sends $\\vec{e}_1$ to $(1,\\ 0)$ and $\\vec{e}_2$ to $(0,\\ -1)$. It is …",
                    "Eine Abbildung schickt $\\vec{e}_1$ auf $(1,\\ 0)$ und $\\vec{e}_2$ auf $(0,\\ -1)$. Sie ist …",
                ),
                yes(
                    L("the mirror at the x-axis", "die Spiegelung an der x-Achse"),
                    L("x stays, y changes its sign.", "x bleibt, y wechselt das Vorzeichen."),
                ),
                no(
                    L("the mirror at the y-axis", "die Spiegelung an der y-Achse"),
                    L(
                        "That would flip $\\vec{e}_1$, not $\\vec{e}_2$.",
                        "Die würde $\\vec{e}_1$ umdrehen, nicht $\\vec{e}_2$.",
                    ),
                ),
                no(
                    L("a rotation by 180°", "eine Drehung um 180°"),
                    L("That flips both unit vectors.", "Die dreht beide Einheitsvektoren um."),
                ),
            ),
        ],
        recap: [
            L(
                "The columns of the matrix are the images of $\\vec{e}_1$ and $\\vec{e}_2$.",
                "Die Spalten der Matrix sind die Bilder von $\\vec{e}_1$ und $\\vec{e}_2$.",
            ),
            L("Lines stay lines, the origin stays fixed.", "Geraden bleiben Geraden, der Ursprung bleibt fest."),
            L("$BA$ means: first $A$, then $B$.", "$BA$ heißt: erst $A$, dann $B$."),
        ],
    },

    eigenvalues: {
        idea: L(
            "A matrix usually turns and stretches every arrow, and it all looks like chaos. But many matrices have a few special directions in which it does nothing but stretch: an arrow pointing there stays on its own line and only becomes longer, shorter or reversed. These are the **eigenvectors**, and the stretch factor is the **eigenvalue**. Seen along these directions, the matrix is suddenly simple. That is why they are behind search engines, vibrations of bridges and the long-term behaviour of populations.",
            "Eine Matrix dreht und streckt normalerweise jeden Pfeil, und das Ganze sieht nach Chaos aus. Aber viele Matrizen haben ein paar besondere Richtungen, in denen sie nichts tut außer strecken: Ein Pfeil, der dorthin zeigt, bleibt auf seiner Geraden und wird nur länger, kürzer oder umgedreht. Das sind die **Eigenvektoren**, und der Streckfaktor ist der **Eigenwert**. Entlang dieser Richtungen betrachtet ist die Matrix plötzlich einfach. Deshalb stecken sie hinter Suchmaschinen, Brückenschwingungen und dem Langzeitverhalten von Populationen.",
        ),
        examples: [
            ex(
                L(
                    "Eigenvalues and eigenvectors of $A = \\begin{pmatrix} 4 & 1 \\\\ 2 & 3 \\end{pmatrix}$",
                    "Eigenwerte und Eigenvektoren von $A = \\begin{pmatrix} 4 & 1 \\\\ 2 & 3 \\end{pmatrix}$",
                ),
                L(
                    "Trace $4 + 3 = 7$, determinant $12 - 2 = 10$: $\\lambda^2 - 7\\lambda + 10 = 0$.",
                    "Spur $4 + 3 = 7$, Determinante $12 - 2 = 10$: $\\lambda^2 - 7\\lambda + 10 = 0$.",
                ),
                L(
                    "$(\\lambda - 2)(\\lambda - 5) = 0$, so $\\lambda = 2$ and $\\lambda = 5$.",
                    "$(\\lambda - 2)(\\lambda - 5) = 0$, also $\\lambda = 2$ und $\\lambda = 5$.",
                ),
                L(
                    "For $\\lambda = 5$: $(A - 5E)\\vec{v} = \\vec{0}$ gives $-x + y = 0$, so $\\vec{v} = \\binom{1}{1}$.",
                    "Für $\\lambda = 5$: $(A - 5E)\\vec{v} = \\vec{0}$ ergibt $-x + y = 0$, also $\\vec{v} = \\binom{1}{1}$.",
                ),
                L(
                    "Check: $A\\binom{1}{1} = \\binom{5}{5} = 5\\binom{1}{1}$.",
                    "Probe: $A\\binom{1}{1} = \\binom{5}{5} = 5\\binom{1}{1}$.",
                ),
            ),
        ],
        lab: {
            view: [-9, 9, -9, 9],
            points: [{ name: "V", at: [2, 0], snap: 1, tone: "cyan", label: "v" }],
            scene: (_, p) => {
                const V = p.V!;
                const W: Pt = [2 * V[0] + V[1], V[0] + 2 * V[1]];
                const cross = V[0] * W[1] - V[1] * W[0];
                const zero = V[0] === 0 && V[1] === 0;
                const lambda = zero ? 0 : V[0] !== 0 ? W[0] / V[0] : W[1] / V[1];
                return {
                    items: [
                        fn("x", "ink", true),
                        fn("-x", "ink", true),
                        arrow(O, W, cross === 0 && !zero ? "lime" : "gold", "A·v"),
                        arrow(O, V, "cyan"),
                    ],
                    readouts: [
                        { label: L("matrix", "Matrix"), tex: `A = ${mat(2, 1, 1, 2)}` },
                        {
                            label: L("image", "Bild", "image of a vector"),
                            tex: `A \\cdot ${col(V[0], V[1])} = ${col(W[0], W[1])}`,
                            tone: "gold",
                        },
                        {
                            label: L("angle between $v$ and $Av$", "Winkel zwischen $v$ und $Av$"),
                            tex: zero ? "\\text{—}" : `${r(angleDeg(O, V, W), 1)}°`,
                        },
                    ],
                    note: zero
                        ? L(
                              "The zero vector does not count as an eigenvector.",
                              "Der Nullvektor zählt nicht als Eigenvektor.",
                          )
                        : cross === 0
                          ? L(
                                m`Same direction: $v$ is an eigenvector, with the eigenvalue ${r(lambda)}.`,
                                m`Gleiche Richtung: $v$ ist ein Eigenvektor, mit dem Eigenwert ${r(lambda)}.`,
                            )
                          : L(
                                "$Av$ points in a different direction than $v$: not an eigenvector.",
                                "$Av$ zeigt in eine andere Richtung als $v$: kein Eigenvektor.",
                            ),
                };
            },
            caption: L(
                "Drag $v$ around and watch its image $Av$. Usually the matrix turns the arrow. Find the directions in which $v$ and $Av$ lie on one line: there are two, and they are marked by the dashed lines.",
                "Zieh $v$ umher und beobachte sein Bild $Av$. Meist dreht die Matrix den Pfeil. Finde die Richtungen, in denen $v$ und $Av$ auf einer Geraden liegen: Es gibt zwei, und die gestrichelten Geraden markieren sie.",
            ),
        },
        mistakes: [
            L(
                "Subtracting $\\lambda$ from every entry. It is subtracted only on the **diagonal**: $A - \\lambda E$.",
                "$\\lambda$ von jedem Eintrag abziehen. Es wird nur auf der **Diagonale** abgezogen: $A - \\lambda E$.",
            ),
            L(
                "Looking for “the” eigenvector. Every multiple (except zero) is one too; an eigenvalue has a whole direction.",
                "„Den“ Eigenvektor suchen. Jedes Vielfache (außer null) ist auch einer; zu einem Eigenwert gehört eine ganze Richtung.",
            ),
            L(
                "Accepting the zero vector. $A\\vec{0} = \\lambda\\vec{0}$ is true for every $\\lambda$ and says nothing.",
                "Den Nullvektor gelten lassen. $A\\vec{0} = \\lambda\\vec{0}$ stimmt für jedes $\\lambda$ und sagt nichts aus.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Eigenvalues of the triangular matrix $\\begin{pmatrix} 3 & 7 \\\\ 0 & -2 \\end{pmatrix}$?",
                    "Eigenwerte der Dreiecksmatrix $\\begin{pmatrix} 3 & 7 \\\\ 0 & -2 \\end{pmatrix}$?",
                ),
                yes(
                    "$3$; $-2$",
                    L(
                        "For a triangular matrix they stand on the diagonal.",
                        "Bei einer Dreiecksmatrix stehen sie auf der Diagonale.",
                    ),
                ),
                no(
                    "$3$; $7$",
                    L(
                        "The 7 lies above the diagonal and plays no part.",
                        "Die 7 liegt über der Diagonale und spielt keine Rolle.",
                    ),
                ),
                no(
                    "$-6$",
                    L(
                        "That is the determinant, the **product** of the eigenvalues.",
                        "Das ist die Determinante, das **Produkt** der Eigenwerte.",
                    ),
                ),
            ),
            ask(
                L(
                    "$A\\vec{v} = \\binom{6}{-3}$ for $\\vec{v} = \\binom{2}{-1}$. Then …",
                    "$A\\vec{v} = \\binom{6}{-3}$ für $\\vec{v} = \\binom{2}{-1}$. Dann …",
                ),
                yes(
                    L(
                        "$\\vec{v}$ is an eigenvector with $\\lambda = 3$",
                        "ist $\\vec{v}$ ein Eigenvektor mit $\\lambda = 3$",
                    ),
                    L("$\\binom{6}{-3} = 3 \\cdot \\binom{2}{-1}$.", "$\\binom{6}{-3} = 3 \\cdot \\binom{2}{-1}$."),
                ),
                no(
                    L("$\\vec{v}$ is not an eigenvector", "ist $\\vec{v}$ kein Eigenvektor"),
                    L(
                        "The image is a multiple of $\\vec{v}$: same direction.",
                        "Das Bild ist ein Vielfaches von $\\vec{v}$: gleiche Richtung.",
                    ),
                ),
                no(
                    L("$\\lambda = 4$", "ist $\\lambda = 4$"),
                    L("$6 : 2 = 3$ and $-3 : (-1) = 3$.", "$6 : 2 = 3$ und $-3 : (-1) = 3$."),
                ),
            ),
        ],
        recap: [
            L(
                "$A\\vec{v} = \\lambda\\vec{v}$: the arrow stays on its own line, it is only stretched by $\\lambda$.",
                "$A\\vec{v} = \\lambda\\vec{v}$: Der Pfeil bleibt auf seiner Geraden, er wird nur um $\\lambda$ gestreckt.",
            ),
            L("Eigenvalues: solve $\\det(A - \\lambda E) = 0$.", "Eigenwerte: $\\det(A - \\lambda E) = 0$ lösen."),
            L(
                "$2 \\times 2$: sum of the eigenvalues = trace, product = determinant.",
                "$2 \\times 2$: Summe der Eigenwerte = Spur, Produkt = Determinante.",
            ),
        ],
    },
};
