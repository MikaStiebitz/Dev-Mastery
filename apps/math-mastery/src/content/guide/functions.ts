import type { FigureItem, Guide } from "../types";
import { ask, br, dot, ex, fn, L, no, plus, r, seg, yes } from "./kit";

export const FUNCTIONS_GUIDE: Record<string, Guide> = {
    "function-concept": {
        idea: L(
            "A function is a machine: you put a number in, it follows a fixed rule, one number comes out. A drinks machine is a good picture: press button 3 and you always get the same drink. Two buttons may give the same drink, but one button never gives two different drinks. That is the whole definition: **each input has exactly one output**. The graph is just a picture of all the pairs (input, output) side by side.",
            "Eine Funktion ist eine Maschine: Du steckst eine Zahl hinein, sie folgt einer festen Regel, und eine Zahl kommt heraus. Ein Getränkeautomat ist ein gutes Bild: Drückst du Taste 3, bekommst du immer dasselbe Getränk. Zwei Tasten dürfen dasselbe Getränk liefern, aber eine Taste liefert nie zwei verschiedene. Das ist die ganze Definition: **Jede Eingabe hat genau eine Ausgabe**. Der Graph ist nur ein Bild aller Paare (Eingabe, Ausgabe) nebeneinander.",
        ),
        examples: [
            ex(
                L("$f(x) = x^2 - 3x$. Find $f(-2)$.", "$f(x) = x^2 - 3x$. Berechne $f(-2)$."),
                L(
                    "$f(-2)$ means: replace every $x$ by $-2$, in brackets.",
                    "$f(-2)$ heißt: Ersetze jedes $x$ durch $-2$, in Klammern.",
                ),
                L("$f(-2) = (-2)^2 - 3 \\cdot (-2)$.", "$f(-2) = (-2)^2 - 3 \\cdot (-2)$."),
                L("$= 4 + 6 = 10$.", "$= 4 + 6 = 10$."),
                L(
                    "So the point $(-2 \\mid 10)$ lies on the graph.",
                    "Also liegt der Punkt $(-2 \\mid 10)$ auf dem Graphen.",
                ),
            ),
        ],
        lab: {
            view: [-5, 5, -4, 8],
            points: [{ name: "P", at: [2, 0], axis: "x", snap: 0.5, label: "x" }],
            scene: (_, p) => {
                const x = p.P![0];
                const y = 0.5 * x * x - 2;
                return {
                    items: [
                        fn("0.5x^2 - 2", "cyan"),
                        seg([x, 0], [x, y], "gold", true),
                        seg([x, y], [0, y], "gold", true),
                        dot([x, y], "gold"),
                        dot([0, y], "lime", "f(x)"),
                    ],
                    readouts: [
                        { label: L("in", "hinein", "into the function machine"), tex: `x = ${r(x)}` },
                        { label: L("rule", "Regel"), tex: `f(${r(x)}) = 0.5 \\cdot ${br(x)}^2 - 2` },
                        {
                            label: L("out", "heraus", "out of the function machine"),
                            tex: `f(x) = ${r(y)}`,
                            tone: "lime",
                        },
                    ],
                };
            },
            caption: L(
                "Drag the input $x$ along the x-axis. Go up to the graph, then across to the y-axis: there you read the output $f(x)$. Try $x = 2$ and $x = -2$: two inputs, the same output. That is allowed.",
                "Zieh die Eingabe $x$ auf der x-Achse. Geh hoch zum Graphen, dann hinüber zur y-Achse: Dort liest du die Ausgabe $f(x)$ ab. Probier $x = 2$ und $x = -2$: zwei Eingaben, dieselbe Ausgabe. Das ist erlaubt.",
            ),
        },
        mistakes: [
            L(
                "Reading $f(x)$ as “$f$ times $x$”. It is one name: “$f$ of $x$”, the output for the input $x$.",
                "$f(x)$ als „$f$ mal $x$“ lesen. Es ist ein Name: „$f$ von $x$“, die Ausgabe zur Eingabe $x$.",
            ),
            L(
                "Mixing up input and output when reading a graph. $f(0)$ is read **on the y-axis** (where $x = 0$); a zero is read on the x-axis (where $f(x) = 0$).",
                "Beim Ablesen Eingabe und Ausgabe verwechseln. $f(0)$ liest du **auf der y-Achse** ab (dort ist $x = 0$); eine Nullstelle auf der x-Achse (dort ist $f(x) = 0$).",
            ),
        ],
        checks: [
            ask(
                L("$f(x) = 2x + 1$. What is $f(3)$?", "$f(x) = 2x + 1$. Was ist $f(3)$?"),
                yes("$7$", L("$2 \\cdot 3 + 1$.", "$2 \\cdot 3 + 1$.")),
                no(
                    "$1$",
                    L(
                        "That is the solution of $2x + 1 = 3$: there 3 would be the output.",
                        "Das ist die Lösung von $2x + 1 = 3$: Da wäre 3 die Ausgabe.",
                    ),
                ),
                no(
                    "$24$",
                    L(
                        "$2x$ means $2 \\cdot 3$, not the digits 2 and 3 side by side.",
                        "$2x$ heißt $2 \\cdot 3$, nicht die Ziffern 2 und 3 nebeneinander.",
                    ),
                ),
            ),
            ask(
                L("Which of these is **not** a function of $x$?", "Was davon ist **keine** Funktion von $x$?"),
                no(
                    L("a parabola opening upwards", "eine nach oben geöffnete Parabel"),
                    L(
                        "Each $x$ has one $y$, even though two $x$ share a $y$.",
                        "Jedes $x$ hat ein $y$, auch wenn sich zwei $x$ ein $y$ teilen.",
                    ),
                ),
                yes(
                    L("a circle", "ein Kreis"),
                    L(
                        "A vertical line cuts it twice: one $x$, two $y$.",
                        "Eine Senkrechte schneidet ihn zweimal: ein $x$, zwei $y$.",
                    ),
                ),
                no(
                    L("a horizontal line", "eine waagerechte Gerade"),
                    L(
                        "Every $x$ gets the same single $y$. That is fine.",
                        "Jedes $x$ bekommt dasselbe eine $y$. Das ist in Ordnung.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "A function gives each input $x$ exactly one output $f(x)$.",
                "Eine Funktion gibt jeder Eingabe $x$ genau eine Ausgabe $f(x)$.",
            ),
            L("$f(3)$: replace every $x$ by 3 and calculate.", "$f(3)$: jedes $x$ durch 3 ersetzen und ausrechnen."),
            L("The graph holds all points $(x \\mid f(x))$.", "Der Graph enthält alle Punkte $(x \\mid f(x))$."),
        ],
    },

    "linear-functions": {
        idea: L(
            "A taxi charges 4 € to get in and 2 € per kilometre. After $x$ kilometres you pay $2x + 4$. That is a linear function: a **start value** and a **fixed rate** of change. The start value $b$ is where the line meets the y-axis, the rate $m$ is how steeply it climbs. Whenever something grows by the same amount in every step, its graph is a straight line.",
            "Ein Taxi kostet 4 € Grundpreis und 2 € pro Kilometer. Nach $x$ Kilometern zahlst du $2x + 4$. Das ist eine lineare Funktion: ein **Startwert** und eine **feste Änderungsrate**. Der Startwert $b$ ist die Stelle, an der die Gerade die y-Achse trifft, die Rate $m$ sagt, wie steil sie steigt. Immer wenn etwas in jedem Schritt um denselben Betrag wächst, ist der Graph eine Gerade.",
        ),
        examples: [
            ex(
                L(
                    "Draw $f(x) = -\\frac{1}{2}x + 3$ without a table",
                    "Zeichne $f(x) = -\\frac{1}{2}x + 3$ ohne Wertetabelle",
                ),
                L(
                    "Start at the y-intercept: the point $(0 \\mid 3)$.",
                    "Starte am y-Achsenabschnitt: Punkt $(0 \\mid 3)$.",
                ),
                L(
                    "Slope $-\\frac{1}{2}$: 2 to the right, 1 **down**. That gives $(2 \\mid 2)$.",
                    "Steigung $-\\frac{1}{2}$: 2 nach rechts, 1 nach **unten**. Das ergibt $(2 \\mid 2)$.",
                ),
                L("Draw the line through both points.", "Zeichne die Gerade durch beide Punkte."),
                L(
                    "Zero: $-\\frac{1}{2}x + 3 = 0$ gives $x = 6$.",
                    "Nullstelle: $-\\frac{1}{2}x + 3 = 0$ ergibt $x = 6$.",
                ),
            ),
        ],
        lab: {
            view: [-7, 7, -7, 7],
            sliders: [
                { name: "m", label: L("slope $m$", "Steigung $m$"), min: -3, max: 3, step: 0.5, value: 1.5 },
                {
                    name: "b",
                    label: L("y-intercept $b$", "y-Achsenabschnitt $b$"),
                    min: -4,
                    max: 4,
                    step: 1,
                    value: -1,
                },
            ],
            scene: v => {
                const [m, b] = [v.m!, v.b!];
                const items: FigureItem[] = [
                    fn(`${m}*x + (${b})`, "cyan"),
                    seg([0, b], [2, b], "gold", false, "2"),
                    seg([2, b], [2, b + 2 * m], "coral", false, r(2 * m)),
                    dot([0, b], "lime", "b"),
                    dot([2, b + 2 * m], "cyan"),
                ];
                if (m !== 0) items.push(dot([-b / m, 0], "grape", "N"));
                return {
                    items,
                    readouts: [
                        { label: L("equation", "Gleichung"), tex: `f(x) = ${r(m)}x ${plus(b)}` },
                        {
                            label: L("slope triangle", "Steigungsdreieck"),
                            tex: `m = \\frac{${r(2 * m)}}{2} = ${r(m)}`,
                            tone: "coral",
                        },
                        {
                            label: L("zero", "Nullstelle", "zero of a function"),
                            tex: m === 0 ? "\\text{—}" : `x = ${r(-b / m)}`,
                            tone: "grape",
                        },
                    ],
                    note:
                        m === 0
                            ? L(
                                  "Slope 0: a horizontal line. It never meets the x-axis, unless it lies on it.",
                                  "Steigung 0: eine waagerechte Gerade. Sie trifft die x-Achse nie, außer sie liegt darauf.",
                              )
                            : m < 0
                              ? L(
                                    "Negative slope: the line falls from left to right.",
                                    "Negative Steigung: Die Gerade fällt von links nach rechts.",
                                )
                              : undefined,
                };
            },
            caption: L(
                "The slope triangle starts at $b$ on the y-axis: 2 to the right (orange), then up or down (red). Height divided by width is the slope $m$. $N$ marks the zero.",
                "Das Steigungsdreieck beginnt bei $b$ auf der y-Achse: 2 nach rechts (orange), dann hoch oder runter (rot). Höhe durch Breite ist die Steigung $m$. $N$ markiert die Nullstelle.",
            ),
        },
        mistakes: [
            L(
                "Swapping the roles: in $f(x) = 2x + 4$ the number **with** $x$ is the slope, the number alone is the y-intercept. In $f(x) = 4 + 2x$ too.",
                "Die Rollen vertauschen: In $f(x) = 2x + 4$ ist die Zahl **mit** $x$ die Steigung, die Zahl allein der y-Achsenabschnitt. Auch in $f(x) = 4 + 2x$.",
            ),
            L(
                "Slope upside down: it is height difference over width, $\\frac{\\Delta y}{\\Delta x}$, not $\\frac{\\Delta x}{\\Delta y}$.",
                "Die Steigung verkehrt herum: Sie ist Höhenunterschied durch Breite, $\\frac{\\Delta y}{\\Delta x}$, nicht $\\frac{\\Delta x}{\\Delta y}$.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A line goes 3 to the right and 6 down. Its slope is …",
                    "Eine Gerade geht 3 nach rechts und 6 nach unten. Ihre Steigung ist …",
                ),
                yes("$-2$", L("$\\frac{-6}{3} = -2$.", "$\\frac{-6}{3} = -2$.")),
                no(
                    "$2$",
                    L("It goes down, so the slope is negative.", "Sie geht nach unten, also ist die Steigung negativ."),
                ),
                no(
                    "$-\\frac{1}{2}$",
                    L("Height over width, not the other way round.", "Höhe durch Breite, nicht umgekehrt."),
                ),
            ),
            ask(
                L("Where does $f(x) = 3x - 6$ cross the y-axis?", "Wo schneidet $f(x) = 3x - 6$ die y-Achse?"),
                no("$(2 \\mid 0)$", L("That is the zero, on the x-axis.", "Das ist die Nullstelle, auf der x-Achse.")),
                yes(
                    "$(0 \\mid -6)$",
                    L("On the y-axis $x = 0$, and $f(0) = -6$.", "Auf der y-Achse ist $x = 0$, und $f(0) = -6$."),
                ),
                no(
                    "$(0 \\mid 3)$",
                    L("3 is the slope, not the intercept.", "3 ist die Steigung, nicht der Achsenabschnitt."),
                ),
            ),
        ],
        recap: [
            L(
                "$f(x) = mx + b$: $b$ is the start value on the y-axis, $m$ the slope.",
                "$f(x) = mx + b$: $b$ ist der Startwert auf der y-Achse, $m$ die Steigung.",
            ),
            L(
                "Slope: 1 to the right, $m$ up (down if negative).",
                "Steigung: 1 nach rechts, $m$ nach oben (bei negativer Steigung nach unten).",
            ),
            L("Zero: solve $mx + b = 0$.", "Nullstelle: $mx + b = 0$ lösen."),
        ],
    },

    "line-through-points": {
        idea: L(
            "Two points fix a line: there is exactly one ruler position that touches both. So from two measurements, say the temperature at 8 and at 12 o'clock, you can build the whole function and predict the values in between. The recipe always has two steps: first the slope from the two points (how much up per step to the right), then the y-intercept by putting one of the points into the equation.",
            "Zwei Punkte legen eine Gerade fest: Es gibt genau eine Lage des Lineals, die beide berührt. Aus zwei Messungen, etwa der Temperatur um 8 und um 12 Uhr, kannst du also die ganze Funktion bauen und die Werte dazwischen vorhersagen. Das Rezept hat immer zwei Schritte: zuerst die Steigung aus den beiden Punkten (wie viel nach oben pro Schritt nach rechts), dann den y-Achsenabschnitt, indem du einen der Punkte in die Gleichung einsetzt.",
        ),
        examples: [
            ex(
                L(
                    "Perpendicular to $y = 2x + 1$ through $P(4 \\mid 3)$",
                    "Senkrechte zu $y = 2x + 1$ durch $P(4 \\mid 3)$",
                ),
                L(
                    "The slopes must multiply to $-1$: $m = -\\frac{1}{2}$.",
                    "Die Steigungen müssen malgenommen $-1$ ergeben: $m = -\\frac{1}{2}$.",
                ),
                L("Put in $P$: $3 = -\\frac{1}{2} \\cdot 4 + b$.", "$P$ einsetzen: $3 = -\\frac{1}{2} \\cdot 4 + b$."),
                L("$3 = -2 + b$, so $b = 5$.", "$3 = -2 + b$, also $b = 5$."),
                L("$y = -\\frac{1}{2}x + 5$.", "$y = -\\frac{1}{2}x + 5$."),
            ),
        ],
        lab: {
            view: [-7, 7, -7, 7],
            points: [
                { name: "P", at: [-3, -2], snap: 1, tone: "cyan" },
                { name: "Q", at: [3, 2], snap: 1, tone: "gold" },
            ],
            scene: (_, p) => {
                const [px, py] = p.P!;
                const [qx, qy] = p.Q!;
                if (px === qx) {
                    return {
                        items: py === qy ? [dot([px, py], "coral")] : [seg([px, -7], [px, 7], "coral")],
                        readouts: [{ label: L("slope", "Steigung"), tex: `\\frac{${r(qy - py)}}{0}`, tone: "coral" }],
                        note:
                            py === qy
                                ? L("One point alone does not fix a line.", "Ein Punkt allein legt keine Gerade fest.")
                                : L(
                                      "Vertical: dividing by 0 is impossible. This line is not the graph of a function.",
                                      "Senkrecht: Teilen durch 0 geht nicht. Diese Gerade ist kein Funktionsgraph.",
                                  ),
                    };
                }
                const m = (qy - py) / (qx - px);
                const b = py - m * px;
                return {
                    items: [
                        fn(`${m}*x + (${b})`, "lime"),
                        seg([px, py], [qx, py], "gold", true),
                        seg([qx, py], [qx, qy], "coral", true),
                    ],
                    readouts: [
                        {
                            label: L("slope", "Steigung"),
                            tex: `m = \\frac{${r(qy)} - ${br(py)}}{${r(qx)} - ${br(px)}} = ${r(m)}`,
                            tone: "coral",
                        },
                        {
                            label: L("y-intercept", "y-Achsenabschnitt"),
                            tex: `b = ${r(py)} - ${br(m)} \\cdot ${br(px)} = ${r(b)}`,
                        },
                        { label: L("line", "Gerade", "straight line"), tex: `y = ${r(m)}x ${plus(b)}`, tone: "lime" },
                    ],
                };
            },
            caption: L(
                "Drag $P$ and $Q$ anywhere. The dashed triangle shows the differences $\\Delta x$ and $\\Delta y$, the readouts build the equation from them. What happens when one point is exactly above the other?",
                "Zieh $P$ und $Q$ an beliebige Stellen. Das gestrichelte Dreieck zeigt die Unterschiede $\\Delta x$ und $\\Delta y$, die Anzeigen bauen daraus die Gleichung. Was passiert, wenn ein Punkt genau über dem anderen liegt?",
            ),
        },
        mistakes: [
            L(
                "Mixing the order in the slope formula: $\\frac{y_2 - y_1}{x_1 - x_2}$ gives the wrong sign. Start with the same point on top and bottom.",
                "Die Reihenfolge in der Steigungsformel mischen: $\\frac{y_2 - y_1}{x_1 - x_2}$ gibt das falsche Vorzeichen. Oben und unten mit demselben Punkt beginnen.",
            ),
            L(
                "Perpendicular means only “the other sign”: no, it is the negative **reciprocal**. For $m = 2$ the perpendicular slope is $-\\frac{1}{2}$, not $-2$.",
                "Senkrecht heißt nur „anderes Vorzeichen“: nein, es ist der negative **Kehrwert**. Zu $m = 2$ gehört die senkrechte Steigung $-\\frac{1}{2}$, nicht $-2$.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Slope of the line through $(1 \\mid 5)$ and $(3 \\mid 1)$?",
                    "Steigung der Geraden durch $(1 \\mid 5)$ und $(3 \\mid 1)$?",
                ),
                yes("$-2$", L("$\\frac{1 - 5}{3 - 1} = \\frac{-4}{2}$.", "$\\frac{1 - 5}{3 - 1} = \\frac{-4}{2}$.")),
                no(
                    "$2$",
                    L(
                        "From left to right the line falls from 5 to 1.",
                        "Von links nach rechts fällt die Gerade von 5 auf 1.",
                    ),
                ),
                no("$-\\frac{1}{2}$", L("$\\Delta y$ goes on top.", "$\\Delta y$ steht oben.")),
            ),
            ask(
                L("Which line is parallel to $y = 3x - 2$?", "Welche Gerade ist parallel zu $y = 3x - 2$?"),
                no(
                    "$y = -3x - 2$",
                    L("Same intercept, but the slope differs.", "Gleicher Achsenabschnitt, aber andere Steigung."),
                ),
                yes(
                    "$y = 3x + 5$",
                    L("Same slope 3, different intercept.", "Gleiche Steigung 3, anderer Achsenabschnitt."),
                ),
                no(
                    "$y = -\\frac{1}{3}x + 1$",
                    L(
                        "That one is perpendicular: $3 \\cdot (-\\frac{1}{3}) = -1$.",
                        "Die steht senkrecht: $3 \\cdot (-\\frac{1}{3}) = -1$.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Slope from two points: $m = \\frac{y_2 - y_1}{x_2 - x_1}$.",
                "Steigung aus zwei Punkten: $m = \\frac{y_2 - y_1}{x_2 - x_1}$.",
            ),
            L(
                "Then put one point into $y = mx + b$ to get $b$.",
                "Dann einen Punkt in $y = mx + b$ einsetzen, um $b$ zu bekommen.",
            ),
            L(
                "Parallel: same slope. Perpendicular: $m_1 \\cdot m_2 = -1$.",
                "Parallel: gleiche Steigung. Senkrecht: $m_1 \\cdot m_2 = -1$.",
            ),
        ],
    },

    "quadratic-functions": {
        idea: L(
            "Water from a fountain, a ball in flight, the cable of a suspension bridge: all follow the same curve, the parabola. Every parabola is the standard parabola $y = x^2$, only moved and stretched. That is why the **vertex form** is so handy: it tells you directly where the turning point lies and how the curve is stretched. Find the vertex and you know the highest or lowest value, which is what most real questions ask for.",
            "Wasser aus einem Springbrunnen, ein Ball im Flug, das Seil einer Hängebrücke: Alle folgen derselben Kurve, der Parabel. Jede Parabel ist die Normalparabel $y = x^2$, nur verschoben und gestreckt. Darum ist die **Scheitelpunktform** so praktisch: Sie sagt dir direkt, wo der Umkehrpunkt liegt und wie die Kurve gestreckt ist. Findest du den Scheitel, kennst du den größten oder kleinsten Wert, und danach fragen die meisten echten Aufgaben.",
        ),
        examples: [
            ex(
                L("Vertex form of $f(x) = x^2 - 6x + 11$", "Scheitelpunktform von $f(x) = x^2 - 6x + 11$"),
                L(
                    "Half of $-6$ is $-3$: aim for $(x - 3)^2 = x^2 - 6x + 9$.",
                    "Die Hälfte von $-6$ ist $-3$: Ziel ist $(x - 3)^2 = x^2 - 6x + 9$.",
                ),
                L(
                    "We have 11, the square needs 9: $11 = 9 + 2$.",
                    "Wir haben 11, das Quadrat braucht 9: $11 = 9 + 2$.",
                ),
                L("$f(x) = (x^2 - 6x + 9) + 2 = (x - 3)^2 + 2$.", "$f(x) = (x^2 - 6x + 9) + 2 = (x - 3)^2 + 2$."),
                L(
                    "Vertex $S(3 \\mid 2)$, opening upwards: the smallest value is 2.",
                    "Scheitel $S(3 \\mid 2)$, nach oben geöffnet: Der kleinste Wert ist 2.",
                ),
            ),
        ],
        lab: {
            view: [-7, 7, -7, 7],
            sliders: [{ name: "a", label: L("stretch $a$", "Streckfaktor $a$"), min: -2, max: 2, step: 0.5, value: 1 }],
            points: [{ name: "S", at: [2, -3], snap: 1, tone: "gold" }],
            scene: (v, p) => {
                const a = v.a!;
                const [d, e] = p.S!;
                const zeros = a === 0 ? (e === 0 ? "\\infty" : "0") : -e / a > 0 ? "2" : e === 0 ? "1" : "0";
                return {
                    items: [fn("x^2", "ink", true), fn(`${a}*(x - (${d}))^2 + (${e})`, "cyan")],
                    readouts: [
                        {
                            label: L("vertex form", "Scheitelpunktform"),
                            tex: `f(x) = ${r(a)}(x ${plus(-d)})^2 ${plus(e)}`,
                        },
                        {
                            label: L("expanded", "ausmultipliziert"),
                            tex: `f(x) = ${r(a)}x^2 ${plus(-2 * a * d)}x ${plus(a * d * d + e)}`,
                            tone: "lime",
                        },
                        { label: L("number of zeros", "Anzahl der Nullstellen"), tex: zeros, tone: "grape" },
                    ],
                    note:
                        a === 0
                            ? L(
                                  "With $a = 0$ the square disappears: a horizontal line, no parabola.",
                                  "Mit $a = 0$ verschwindet das Quadrat: eine waagerechte Gerade, keine Parabel.",
                              )
                            : a < 0
                              ? L(
                                    "Negative $a$: opening downwards, the vertex is the highest point.",
                                    "Negatives $a$: nach unten geöffnet, der Scheitel ist der höchste Punkt.",
                                )
                              : L(
                                    "Positive $a$: opening upwards, the vertex is the lowest point.",
                                    "Positives $a$: nach oben geöffnet, der Scheitel ist der tiefste Punkt.",
                                ),
                };
            },
            caption: L(
                "Drag the vertex $S$ and change $a$. The dashed curve is the standard parabola. Watch the sign in the bracket: a vertex to the right of the y-axis gives a **minus** in the bracket.",
                "Zieh den Scheitel $S$ und ändere $a$. Die gestrichelte Kurve ist die Normalparabel. Achte auf das Vorzeichen in der Klammer: Ein Scheitel rechts von der y-Achse ergibt ein **Minus** in der Klammer.",
            ),
        },
        mistakes: [
            L(
                "Reading the vertex with the wrong sign: $(x + 4)^2 - 1$ has its vertex at $x = -4$, because the bracket is zero there.",
                "Den Scheitel mit falschem Vorzeichen ablesen: $(x + 4)^2 - 1$ hat den Scheitel bei $x = -4$, denn dort wird die Klammer null.",
            ),
            L(
                "Thinking a larger $a$ makes the parabola wider. It is the opposite: $3x^2$ climbs faster and looks **narrower**, $0.2x^2$ is wide.",
                "Glauben, ein größeres $a$ mache die Parabel breiter. Es ist umgekehrt: $3x^2$ steigt schneller und sieht **schmaler** aus, $0.2x^2$ ist breit.",
            ),
        ],
        checks: [
            ask(
                L("Vertex of $f(x) = -2(x + 1)^2 + 5$?", "Scheitel von $f(x) = -2(x + 1)^2 + 5$?"),
                no(
                    "$(1 \\mid 5)$",
                    L("The bracket $x + 1$ is zero at $x = -1$.", "Die Klammer $x + 1$ wird bei $x = -1$ null."),
                ),
                yes("$(-1 \\mid 5)$", L("$d = -1$ and $e = 5$.", "$d = -1$ und $e = 5$.")),
                no(
                    "$(-1 \\mid -2)$",
                    L("$-2$ is the stretch factor, not a coordinate.", "$-2$ ist der Streckfaktor, keine Koordinate."),
                ),
            ),
            ask(
                L("$f(x) = -(x - 2)^2 + 3$ has …", "$f(x) = -(x - 2)^2 + 3$ hat …"),
                yes(
                    L("a highest value of 3", "den größten Wert 3"),
                    L(
                        "It opens downwards, so the vertex $(2 \\mid 3)$ is on top.",
                        "Sie ist nach unten geöffnet, also liegt der Scheitel $(2 \\mid 3)$ oben.",
                    ),
                ),
                no(
                    L("a lowest value of 3", "den kleinsten Wert 3"),
                    L(
                        "The minus in front turns the parabola upside down.",
                        "Das Minus davor stellt die Parabel auf den Kopf.",
                    ),
                ),
                no(
                    L("no zeros", "keine Nullstellen"),
                    L(
                        "Its vertex lies above the axis and it opens downwards: it must cross the axis twice.",
                        "Ihr Scheitel liegt über der Achse, und sie öffnet sich nach unten: Sie muss die Achse zweimal schneiden.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "$f(x) = a(x - d)^2 + e$ has the vertex $S(d \\mid e)$.",
                "$f(x) = a(x - d)^2 + e$ hat den Scheitel $S(d \\mid e)$.",
            ),
            L(
                "$a > 0$ opens upwards, $a < 0$ downwards; a large $|a|$ makes it narrow.",
                "$a > 0$ öffnet nach oben, $a < 0$ nach unten; ein großes $|a|$ macht sie schmal.",
            ),
            L(
                "The vertex gives the smallest or largest value of the function.",
                "Der Scheitel liefert den kleinsten oder größten Wert der Funktion.",
            ),
        ],
    },

    zeros: {
        idea: L(
            "“When does the ball hit the ground?” “When does the company break even?” “When are both phone plans equally expensive?” All three are the same question in disguise: **where is something equal to zero**, or where are two things equal. On the graph you see the answer at once: a zero is where the curve meets the x-axis, and two graphs are equal where they cross. Calculating means solving $f(x) = 0$ or $f(x) = g(x)$.",
            "„Wann trifft der Ball den Boden?“ „Ab wann macht die Firma Gewinn?“ „Wann sind beide Handytarife gleich teuer?“ Alle drei sind dieselbe Frage in Verkleidung: **Wo ist etwas gleich null**, oder wo sind zwei Dinge gleich? Am Graphen siehst du die Antwort sofort: Eine Nullstelle liegt dort, wo die Kurve die x-Achse trifft, und zwei Graphen sind gleich, wo sie sich schneiden. Rechnen heißt $f(x) = 0$ oder $f(x) = g(x)$ lösen.",
        ),
        examples: [
            ex(
                L(
                    "Where do $f(x) = x^2$ and $g(x) = x + 6$ meet?",
                    "Wo schneiden sich $f(x) = x^2$ und $g(x) = x + 6$?",
                ),
                L("Set them equal: $x^2 = x + 6$.", "Gleichsetzen: $x^2 = x + 6$."),
                L("Everything to one side: $x^2 - x - 6 = 0$.", "Alles auf eine Seite: $x^2 - x - 6 = 0$."),
                L(
                    "Factor (or pq formula): $(x - 3)(x + 2) = 0$, so $x = 3$ or $x = -2$.",
                    "Faktorisieren (oder pq-Formel): $(x - 3)(x + 2) = 0$, also $x = 3$ oder $x = -2$.",
                ),
                L(
                    "The y-values from $g$: $(3 \\mid 9)$ and $(-2 \\mid 4)$.",
                    "Die y-Werte aus $g$: $(3 \\mid 9)$ und $(-2 \\mid 4)$.",
                ),
            ),
        ],
        lab: {
            view: [-6, 6, -8, 10],
            sliders: [
                {
                    name: "m",
                    label: L("slope of the line", "Steigung der Geraden"),
                    min: -2,
                    max: 2,
                    step: 1,
                    value: 1,
                },
                { name: "c", label: L("height of the line", "Höhe der Geraden"), min: -8, max: 4, step: 1, value: -2 },
            ],
            scene: v => {
                const [m, c] = [v.m!, v.c!];
                // x^2 - 4 = m x + c  <=>  x^2 - m x - (4 + c) = 0
                const D = m * m + 4 * (4 + c);
                const items: FigureItem[] = [fn("x^2 - 4", "cyan"), fn(`${m}*x + (${c})`, "gold")];
                const xs = D > 0 ? [(m - Math.sqrt(D)) / 2, (m + Math.sqrt(D)) / 2] : D === 0 ? [m / 2] : [];
                xs.forEach((x, index) => items.push(dot([x, m * x + c], "lime", `S${index + 1}`)));
                return {
                    items,
                    readouts: [
                        { label: L("set equal", "gleichgesetzt"), tex: `x^2 - 4 = ${r(m)}x ${plus(c)}` },
                        { label: L("one side", "auf einer Seite"), tex: `x^2 ${plus(-m)}x ${plus(-(4 + c))} = 0` },
                        {
                            label: L("crossings at", "Schnittstellen"),
                            tex: xs.length ? xs.map(x => `x = ${r(x)}`).join(";\\ ") : "\\text{—}",
                            tone: "lime",
                        },
                    ],
                    note:
                        D < 0
                            ? L(
                                  "The line runs below the parabola: no crossing, the equation has no solution.",
                                  "Die Gerade läuft unter der Parabel durch: kein Schnittpunkt, die Gleichung hat keine Lösung.",
                              )
                            : D === 0
                              ? L(
                                    "The line just touches the parabola: exactly one common point.",
                                    "Die Gerade berührt die Parabel gerade so: genau ein gemeinsamer Punkt.",
                                )
                              : undefined,
                };
            },
            caption: L(
                "The parabola $y = x^2 - 4$ and a line you can move. Their crossings are the solutions of the equation in the readout. Lower the line until it only touches, then until it misses.",
                "Die Parabel $y = x^2 - 4$ und eine Gerade, die du bewegen kannst. Ihre Schnittstellen sind die Lösungen der Gleichung in der Anzeige. Senk die Gerade, bis sie nur noch berührt, dann bis sie vorbeiläuft.",
            ),
        },
        mistakes: [
            L(
                "Confusing zero and y-intercept: the zero solves $f(x) = 0$ (a point on the x-axis), the y-intercept is $f(0)$.",
                "Nullstelle und y-Achsenabschnitt verwechseln: Die Nullstelle löst $f(x) = 0$ (ein Punkt auf der x-Achse), der y-Achsenabschnitt ist $f(0)$.",
            ),
            L(
                "Reading zeros off a product with the wrong sign: $(x + 1)(x - 2)$ has the zeros $-1$ and $2$, the numbers that make a bracket zero.",
                "Nullstellen einer Produktform mit falschem Vorzeichen ablesen: $(x + 1)(x - 2)$ hat die Nullstellen $-1$ und $2$, also die Zahlen, die eine Klammer null machen.",
            ),
            L(
                "Giving only the x-value when a crossing **point** is asked for. Put $x$ back into one of the functions to get $y$.",
                "Nur den x-Wert angeben, wenn ein Schnitt**punkt** gefragt ist. Setze $x$ wieder in eine der Funktionen ein, um $y$ zu bekommen.",
            ),
        ],
        checks: [
            ask(
                L("Zeros of $f(x) = x(x - 5)$?", "Nullstellen von $f(x) = x(x - 5)$?"),
                no(
                    "$5$",
                    L(
                        "The factor $x$ alone is zero for $x = 0$ as well.",
                        "Der Faktor $x$ allein ist für $x = 0$ ebenfalls null.",
                    ),
                ),
                yes(
                    "$0$; $5$",
                    L("A product is zero when one factor is.", "Ein Produkt ist null, wenn ein Faktor es ist."),
                ),
                no("$0$; $-5$", L("$x - 5 = 0$ gives $x = +5$.", "$x - 5 = 0$ ergibt $x = +5$.")),
            ),
            ask(
                L(
                    "At a double zero like in $(x - 1)^2$ the graph …",
                    "An einer doppelten Nullstelle wie bei $(x - 1)^2$ …",
                ),
                yes(
                    L("touches the axis and turns back", "berührt der Graph die Achse und kehrt um"),
                    L(
                        "The sign does not change: a square is never negative.",
                        "Das Vorzeichen wechselt nicht: Ein Quadrat ist nie negativ.",
                    ),
                ),
                no(
                    L("crosses the axis", "schneidet der Graph die Achse"),
                    L(
                        "That happens at single zeros, where the sign changes.",
                        "Das passiert an einfachen Nullstellen, wo das Vorzeichen wechselt.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Zeros: solve $f(x) = 0$. Crossings of two graphs: solve $f(x) = g(x)$.",
                "Nullstellen: $f(x) = 0$ lösen. Schnittstellen zweier Graphen: $f(x) = g(x)$ lösen.",
            ),
            L(
                "In product form the zeros are the numbers that make a factor zero.",
                "In der Produktform sind die Nullstellen die Zahlen, die einen Faktor null machen.",
            ),
            L("A double zero only touches the axis.", "Eine doppelte Nullstelle berührt die Achse nur."),
        ],
    },

    "power-functions": {
        idea: L(
            "$x^2$, $x^3$, $x^4$ … look like many different functions, but there are really just two families. Even exponents make a “bowl”: a negative input gives the same output as the positive one, because the minus signs cancel in pairs. Odd exponents make an “S”: a negative input gives a negative output, one minus sign is left over. Polynomials are sums of such powers, and far out the highest power decides everything, like the loudest voice in a room.",
            "$x^2$, $x^3$, $x^4$ … sehen aus wie viele verschiedene Funktionen, aber eigentlich gibt es nur zwei Familien. Gerade Exponenten ergeben eine „Schüssel“: Eine negative Eingabe liefert dieselbe Ausgabe wie die positive, weil sich die Minuszeichen paarweise aufheben. Ungerade Exponenten ergeben ein „S“: Eine negative Eingabe liefert eine negative Ausgabe, ein Minuszeichen bleibt übrig. Polynome sind Summen solcher Potenzen, und weit draußen entscheidet die höchste Potenz alles, wie die lauteste Stimme im Raum.",
        ),
        examples: [
            ex(
                L("Behaviour of $f(x) = -2x^3 + 5x^2 + 1$ far out", "Verhalten von $f(x) = -2x^3 + 5x^2 + 1$ am Rand"),
                L("Only the highest term matters: $-2x^3$.", "Nur der höchste Term zählt: $-2x^3$."),
                L(
                    "For large positive $x$: $x^3$ is huge and positive, times $-2$ gives $f(x) \\to -\\infty$.",
                    "Für große positive $x$: $x^3$ ist riesig und positiv, mal $-2$ ergibt $f(x) \\to -\\infty$.",
                ),
                L(
                    "For large negative $x$: $x^3$ is hugely negative, times $-2$ gives $f(x) \\to +\\infty$.",
                    "Für große negative $x$: $x^3$ ist riesig negativ, mal $-2$ ergibt $f(x) \\to +\\infty$.",
                ),
                L(
                    "The graph comes from the top left and leaves to the bottom right.",
                    "Der Graph kommt von links oben und geht nach rechts unten.",
                ),
            ),
        ],
        lab: {
            view: [-3, 3, -6, 6],
            sliders: [
                { name: "n", label: L("exponent $n$", "Exponent $n$"), min: -2, max: 6, step: 1, value: 3 },
                { name: "x", label: L("position $x$", "Stelle $x$"), min: 0.5, max: 1.5, step: 0.25, value: 1.25 },
            ],
            scene: v => {
                const [n, x] = [v.n!, v.x!];
                const right = x ** n;
                const left = (-x) ** n;
                const even = n % 2 === 0;
                return {
                    items: [
                        fn(`x^(${n})`, "cyan"),
                        dot([x, right], "gold", "P"),
                        dot([-x, left], "lime", "P′"),
                        seg([x, right], [-x, left], "ink", true),
                    ],
                    readouts: [
                        { label: L("function", "Funktion"), tex: `f(x) = x^{${n}}` },
                        { label: "P", tex: `f(${r(x)}) = ${r(right)}`, tone: "gold" },
                        { label: "P′", tex: `f(${r(-x)}) = ${r(left)}`, tone: "lime" },
                    ],
                    note: even
                        ? L(
                              "Even exponent: $f(-x) = f(x)$. The graph is a mirror image across the y-axis.",
                              "Gerader Exponent: $f(-x) = f(x)$. Der Graph ist spiegelbildlich zur y-Achse.",
                          )
                        : L(
                              "Odd exponent: $f(-x) = -f(x)$. The graph is symmetric about the origin.",
                              "Ungerader Exponent: $f(-x) = -f(x)$. Der Graph ist punktsymmetrisch zum Ursprung.",
                          ),
                };
            },
            caption: L(
                "Step through the exponents. $P$ and $P′$ belong to $x$ and $-x$: for even $n$ they sit at the same height, for odd $n$ opposite each other through the origin. Negative $n$ gives hyperbolas with a gap at $x = 0$.",
                "Geh die Exponenten durch. $P$ und $P′$ gehören zu $x$ und $-x$: Bei geradem $n$ liegen sie auf gleicher Höhe, bei ungeradem $n$ einander durch den Ursprung gegenüber. Negatives $n$ ergibt Hyperbeln mit einer Lücke bei $x = 0$.",
            ),
        },
        mistakes: [
            L(
                "Judging the far-out behaviour by the first term written instead of the **highest power**: in $1 + 5x^2 - 2x^3$ it is $-2x^3$ that decides.",
                "Das Verhalten am Rand nach dem zuerst geschriebenen Term beurteilen statt nach der **höchsten Potenz**: In $1 + 5x^2 - 2x^3$ entscheidet $-2x^3$.",
            ),
            L(
                "Calling a polynomial symmetric because its highest exponent is even. Symmetry to the y-axis needs **only** even exponents: $x^4 + x$ is not symmetric.",
                "Ein Polynom symmetrisch nennen, weil sein höchster Exponent gerade ist. Symmetrie zur y-Achse braucht **nur** gerade Exponenten: $x^4 + x$ ist nicht symmetrisch.",
            ),
        ],
        checks: [
            ask(
                L("$f(x) = x^5$. If $f(2) = 32$, what is $f(-2)$?", "$f(x) = x^5$. Wenn $f(2) = 32$, was ist $f(-2)$?"),
                yes(
                    "$-32$",
                    L(
                        "Odd exponent: one minus sign is left over.",
                        "Ungerader Exponent: Ein Minuszeichen bleibt übrig.",
                    ),
                ),
                no("$32$", L("That would be an even exponent.", "Das wäre ein gerader Exponent.")),
                no(
                    "$-10$",
                    L(
                        "$(-2)^5$ is five factors of $-2$, not $5 \\cdot (-2)$.",
                        "$(-2)^5$ sind fünf Faktoren $-2$, nicht $5 \\cdot (-2)$.",
                    ),
                ),
            ),
            ask(
                L(
                    "Where does $f(x) = -x^4 + 100x^3$ go for $x \\to \\infty$?",
                    "Wohin geht $f(x) = -x^4 + 100x^3$ für $x \\to \\infty$?",
                ),
                no(
                    "$+\\infty$",
                    L(
                        "The 100 helps only for a while. $x^4$ outgrows $100x^3$ once $x > 100$.",
                        "Die 100 hilft nur eine Weile. $x^4$ überholt $100x^3$, sobald $x > 100$.",
                    ),
                ),
                yes("$-\\infty$", L("The highest power $-x^4$ decides.", "Die höchste Potenz $-x^4$ entscheidet.")),
                no(
                    "$0$",
                    L(
                        "Only a constant polynomial levels off, all others run away.",
                        "Nur ein konstantes Polynom pendelt sich ein, alle anderen laufen davon.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Even exponent: symmetric to the y-axis. Odd exponent: symmetric about the origin.",
                "Gerader Exponent: symmetrisch zur y-Achse. Ungerader Exponent: punktsymmetrisch zum Ursprung.",
            ),
            L(
                "Far out a polynomial behaves like its highest term.",
                "Am Rand verhält sich ein Polynom wie sein höchster Term.",
            ),
            L(
                "The degree is the highest exponent after expanding.",
                "Der Grad ist der höchste Exponent nach dem Ausmultiplizieren.",
            ),
        ],
    },

    exponential: {
        idea: L(
            "Fold a sheet of paper: 2 layers, then 4, 8, 16. After 10 folds there are 1024, after 42 the stack would reach the Moon. That is exponential growth: not “always the same amount more” but “always the same **factor**”. It starts harmlessly and then explodes, which is why people underestimate it so often, with interest, with viruses, with rumours. Decay is the same thing with a factor below 1: half of it, then half of the rest.",
            "Falte ein Blatt Papier: 2 Lagen, dann 4, 8, 16. Nach 10 Faltungen sind es 1024, nach 42 würde der Stapel bis zum Mond reichen. Das ist exponentielles Wachstum: nicht „immer derselbe Betrag dazu“, sondern „immer derselbe **Faktor**“. Es beginnt harmlos und explodiert dann, deshalb wird es so oft unterschätzt, bei Zinsen, bei Viren, bei Gerüchten. Zerfall ist dasselbe mit einem Faktor unter 1: die Hälfte, dann die Hälfte vom Rest.",
        ),
        examples: [
            ex(
                L(
                    "A town of 20 000 grows by 3 % per year. Size after 10 years?",
                    "Eine Stadt mit 20 000 Einwohnern wächst um 3 % pro Jahr. Größe nach 10 Jahren?",
                ),
                L(
                    "Plus 3 % means times $1.03$ each year: that is the factor $b$.",
                    "Plus 3 % heißt jedes Jahr mal $1.03$: Das ist der Faktor $b$.",
                ),
                L("$f(t) = 20\\,000 \\cdot 1.03^t$.", "$f(t) = 20\\,000 \\cdot 1.03^t$."),
                L(
                    "$f(10) = 20\\,000 \\cdot 1.03^{10} \\approx 20\\,000 \\cdot 1.3439$.",
                    "$f(10) = 20\\,000 \\cdot 1.03^{10} \\approx 20\\,000 \\cdot 1.3439$.",
                ),
                L(
                    "About 26 878. Linear thinking ($10 \\cdot 3\\,\\% = 30\\,\\%$) would give only 26 000.",
                    "Etwa 26 878. Lineares Denken ($10 \\cdot 3\\,\\% = 30\\,\\%$) ergäbe nur 26 000.",
                ),
            ),
        ],
        lab: {
            view: [-1, 9, -4, 40],
            sliders: [
                {
                    name: "b",
                    label: L("factor $b$ per step", "Faktor $b$ pro Schritt"),
                    min: 0.5,
                    max: 1.6,
                    step: 0.1,
                    value: 1.3,
                },
                { name: "t", label: L("steps $t$", "Schritte $t$"), min: 0, max: 8, step: 1, value: 4 },
            ],
            scene: v => {
                const [b, t] = [v.b!, v.t!];
                const a = 4;
                const step = a * (b - 1);
                const items: FigureItem[] = [fn(`${a}*${b}^x`, "cyan"), fn(`${a} + (${step})*x`, "gold", true)];
                for (let k = 0; k <= 8; k += 1) items.push(dot([k, a * b ** k], k === t ? "lime" : "cyan"));
                items.push(dot([t, a + step * t], "gold"));
                const exp = a * b ** t;
                const lin = a + step * t;
                return {
                    items,
                    readouts: [
                        {
                            label: L("exponential", "exponentiell"),
                            tex: `4 \\cdot ${r(b)}^{${t}} = ${r(exp)}`,
                            tone: "lime",
                        },
                        {
                            label: L("linear, same first step", "linear, gleicher erster Schritt"),
                            tex: `4 ${plus(step)} \\cdot ${t} = ${r(lin)}`,
                            tone: "gold",
                        },
                    ],
                    note:
                        b === 1
                            ? L("Factor 1: nothing changes.", "Faktor 1: Es ändert sich nichts.")
                            : b < 1
                              ? L(
                                    "Factor below 1: decay. The curve gets ever closer to 0 but never reaches it, while the line would drop below zero.",
                                    "Faktor unter 1: Zerfall. Die Kurve nähert sich der 0 immer mehr, erreicht sie aber nie, während die Gerade unter null fallen würde.",
                                )
                              : L(
                                    "Both start with the same first step. After that the curve pulls away from the line, faster and faster.",
                                    "Beide beginnen mit demselben ersten Schritt. Danach zieht die Kurve der Geraden davon, immer schneller.",
                                ),
                };
            },
            caption: L(
                "Start value 4. The curve multiplies by $b$ in each step, the dashed line adds the same amount each step. Increase $t$ and compare.",
                "Startwert 4. Die Kurve nimmt in jedem Schritt mal $b$, die gestrichelte Gerade addiert in jedem Schritt denselben Betrag. Erhöhe $t$ und vergleiche.",
            ),
        },
        mistakes: [
            L(
                "Adding percentages over several steps: 10 years of 3 % is not 30 %, it is the factor $1.03^{10} \\approx 1.344$, so about 34.4 %.",
                "Prozente über mehrere Schritte addieren: 10 Jahre mit 3 % sind nicht 30 %, sondern der Faktor $1.03^{10} \\approx 1.344$, also etwa 34,4 %.",
            ),
            L(
                "Using the percentage as the factor: growth by 5 % is the factor $1.05$, not $0.05$ and not $5$. A loss of 5 % is $0.95$.",
                "Den Prozentsatz als Faktor nehmen: Wachstum um 5 % ist der Faktor $1.05$, nicht $0.05$ und nicht $5$. Ein Verlust von 5 % ist $0.95$.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A substance halves every 3 days. What is left of 80 g after 9 days?",
                    "Ein Stoff halbiert sich alle 3 Tage. Was ist von 80 g nach 9 Tagen übrig?",
                ),
                no("$0$ g", L("Halving never reaches zero.", "Halbieren erreicht nie null.")),
                yes(
                    "$10$ g",
                    L(
                        "Three half-lives: $80 \\to 40 \\to 20 \\to 10$.",
                        "Drei Halbwertszeiten: $80 \\to 40 \\to 20 \\to 10$.",
                    ),
                ),
                no("$40$ g", L("That is after one half-life, 3 days.", "Das ist nach einer Halbwertszeit, 3 Tagen.")),
            ),
            ask(
                L("Which factor belongs to “minus 20 % per year”?", "Welcher Faktor gehört zu „minus 20 % pro Jahr“?"),
                yes("$0.8$", L("80 % remain: $1 - 0.2$.", "80 % bleiben übrig: $1 - 0.2$.")),
                no("$0.2$", L("That would mean only 20 % remain.", "Das hieße, nur 20 % bleiben übrig.")),
                no("$-0.2$", L("A growth factor is never negative.", "Ein Wachstumsfaktor ist nie negativ.")),
            ),
        ],
        recap: [
            L(
                "$f(t) = a \\cdot b^t$: start value $a$, factor $b$ per step.",
                "$f(t) = a \\cdot b^t$: Startwert $a$, Faktor $b$ pro Schritt.",
            ),
            L(
                "Plus $p\\,\\%$ means $b = 1 + \\frac{p}{100}$, minus $p\\,\\%$ means $b = 1 - \\frac{p}{100}$.",
                "Plus $p\\,\\%$ heißt $b = 1 + \\frac{p}{100}$, minus $p\\,\\%$ heißt $b = 1 - \\frac{p}{100}$.",
            ),
            L(
                "Linear adds the same amount, exponential multiplies by the same factor.",
                "Linear addiert denselben Betrag, exponentiell nimmt mit demselben Faktor mal.",
            ),
        ],
    },

    logarithms: {
        idea: L(
            "“2 to the power of what is 8?” You know the answer, 3, and you have just taken a logarithm. A logarithm is nothing but a **question about an exponent**: $\\log_2(8)$ asks how many times you must multiply by 2 to get from 1 to 8. It undoes the exponential function, just as the root undoes the square. You need it whenever the unknown sits in the exponent: “after how many years has the money doubled?”",
            "„2 hoch wie viel ist 8?“ Du kennst die Antwort, 3, und hast gerade einen Logarithmus gezogen. Ein Logarithmus ist nichts als eine **Frage nach dem Exponenten**: $\\log_2(8)$ fragt, wie oft du mit 2 malnehmen musst, um von 1 auf 8 zu kommen. Er macht die Exponentialfunktion rückgängig, so wie die Wurzel das Quadrat. Du brauchst ihn immer, wenn die Unbekannte im Exponenten sitzt: „Nach wie vielen Jahren hat sich das Geld verdoppelt?“",
        ),
        examples: [
            ex(
                L("Solve $5 \\cdot 1.2^x = 40$", "Löse $5 \\cdot 1.2^x = 40$"),
                L(
                    "First isolate the power: divide by 5, $1.2^x = 8$.",
                    "Zuerst die Potenz freistellen: durch 5 teilen, $1.2^x = 8$.",
                ),
                L(
                    "Take the logarithm on both sides: $\\ln(1.2^x) = \\ln 8$.",
                    "Auf beiden Seiten logarithmieren: $\\ln(1.2^x) = \\ln 8$.",
                ),
                L(
                    "The exponent comes down in front: $x \\cdot \\ln 1.2 = \\ln 8$.",
                    "Der Exponent kommt nach vorn: $x \\cdot \\ln 1.2 = \\ln 8$.",
                ),
                L("$x = \\frac{\\ln 8}{\\ln 1.2} \\approx 11.41$.", "$x = \\frac{\\ln 8}{\\ln 1.2} \\approx 11.41$."),
            ),
        ],
        lab: {
            view: [-4, 5, -2, 18],
            sliders: [{ name: "b", label: L("base $b$", "Basis $b$"), min: 2, max: 4, step: 1, value: 2 }],
            points: [{ name: "Y", at: [0, 8], axis: "y", snap: 1, tone: "gold", label: "y" }],
            scene: (v, p) => {
                const b = v.b!;
                const y = p.Y![1];
                if (y <= 0) {
                    return {
                        items: [fn(`${b}^x`, "cyan")],
                        readouts: [{ label: L("question", "Frage"), tex: `${b}^x = ${r(y)}`, tone: "coral" }],
                        note: L(
                            "No power of a positive base is zero or negative: the logarithm does not exist here.",
                            "Keine Potenz einer positiven Basis ist null oder negativ: Hier gibt es keinen Logarithmus.",
                        ),
                    };
                }
                const x = Math.log(y) / Math.log(b);
                return {
                    items: [
                        fn(`${b}^x`, "cyan"),
                        seg([0, y], [x, y], "gold", true),
                        seg([x, y], [x, 0], "lime", true),
                        dot([x, y], "gold"),
                        dot([x, 0], "lime", "x"),
                    ],
                    readouts: [
                        { label: L("question", "Frage"), tex: `${b}^x = ${r(y)}` },
                        { label: L("answer", "Antwort"), tex: `x = \\log_{${b}}(${r(y)}) = ${r(x)}`, tone: "lime" },
                    ],
                    note: Number.isInteger(Number(x.toFixed(9)))
                        ? L(
                              "A whole exponent: you can do this one in your head.",
                              "Ein ganzer Exponent: Das geht im Kopf.",
                          )
                        : undefined,
                };
            },
            caption: L(
                "The curve is $b^x$. Choose a value $y$ on the y-axis, go across to the curve and down: there is the exponent that produces $y$. That backward reading **is** the logarithm.",
                "Die Kurve ist $b^x$. Wähle einen Wert $y$ auf der y-Achse, geh hinüber zur Kurve und hinunter: Dort steht der Exponent, der $y$ erzeugt. Dieses Rückwärtslesen **ist** der Logarithmus.",
            ),
        },
        mistakes: [
            L(
                "Splitting the log of a sum: $\\log(u + v)$ is **not** $\\log u + \\log v$. The rule belongs to products: $\\log(u \\cdot v) = \\log u + \\log v$.",
                "Den Logarithmus einer Summe aufteilen: $\\log(u + v)$ ist **nicht** $\\log u + \\log v$. Die Regel gehört zu Produkten: $\\log(u \\cdot v) = \\log u + \\log v$.",
            ),
            L(
                "Taking logarithms before isolating the power: in $5 \\cdot 2^x = 40$ first divide by 5.",
                "Logarithmieren, bevor die Potenz allein steht: In $5 \\cdot 2^x = 40$ erst durch 5 teilen.",
            ),
            L(
                "Thinking $\\log_2(\\frac{1}{4})$ does not exist. It is $-2$: a logarithm can be negative, but its input must be positive.",
                "Glauben, $\\log_2(\\frac{1}{4})$ gebe es nicht. Es ist $-2$: Ein Logarithmus darf negativ sein, aber sein Argument muss positiv sein.",
            ),
        ],
        checks: [
            ask(
                L("$\\log_3(81) = {?}$", "$\\log_3(81) = {?}$"),
                no(
                    "$27$",
                    L(
                        "$81 : 3 = 27$, but the question is: 3 to the power of what is 81?",
                        "$81 : 3 = 27$, aber die Frage ist: 3 hoch wie viel ist 81?",
                    ),
                ),
                yes("$4$", L("$3^4 = 81$.", "$3^4 = 81$.")),
                no("$3$", L("$3^3 = 27$.", "$3^3 = 27$.")),
            ),
            ask(
                L("$\\lg(1000) + \\lg(0.01) = {?}$", "$\\lg(1000) + \\lg(0.01) = {?}$"),
                yes(
                    "$1$",
                    L(
                        "$3 + (-2)$, or $\\lg(1000 \\cdot 0.01) = \\lg 10$.",
                        "$3 + (-2)$, oder $\\lg(1000 \\cdot 0.01) = \\lg 10$.",
                    ),
                ),
                no(
                    "$5$",
                    L("$\\lg(0.01) = -2$, because $10^{-2} = 0.01$.", "$\\lg(0.01) = -2$, denn $10^{-2} = 0.01$."),
                ),
                no(
                    "$10$",
                    L(
                        "10 is the product of the inputs; its logarithm is 1.",
                        "10 ist das Produkt der Argumente; sein Logarithmus ist 1.",
                    ),
                ),
            ),
        ],
        recap: [
            L("$\\log_b(y)$ is the exponent $x$ with $b^x = y$.", "$\\log_b(y)$ ist der Exponent $x$ mit $b^x = y$."),
            L(
                "Product becomes sum, quotient becomes difference, exponent becomes factor.",
                "Produkt wird Summe, Quotient wird Differenz, Exponent wird Faktor.",
            ),
            L(
                "Unknown in the exponent: isolate the power, then take logarithms.",
                "Unbekannte im Exponenten: Potenz freistellen, dann logarithmieren.",
            ),
        ],
    },

    transformations: {
        idea: L(
            "You do not need to learn a thousand graphs. Learn a handful of basic shapes, parabola, root, sine, and four moves: shift up or down, shift left or right, stretch, mirror. Every other graph is a basic shape after some of these moves. Changes **outside** the function ($+d$, $\\cdot a$) act on the heights and do what you expect. Changes **inside**, at the $x$, act on the inputs and do the opposite of what you expect.",
            "Du musst keine tausend Graphen lernen. Lerne eine Handvoll Grundformen, Parabel, Wurzel, Sinus, und vier Bewegungen: nach oben oder unten schieben, nach links oder rechts schieben, strecken, spiegeln. Jeder andere Graph ist eine Grundform nach einigen dieser Bewegungen. Änderungen **außen** an der Funktion ($+d$, $\\cdot a$) wirken auf die Höhen und tun, was du erwartest. Änderungen **innen**, am $x$, wirken auf die Eingaben und tun das Gegenteil dessen, was du erwartest.",
        ),
        examples: [
            ex(
                L(
                    "How does $g(x) = -2\\sqrt{x - 3} + 1$ come from $\\sqrt{x}$?",
                    "Wie entsteht $g(x) = -2\\sqrt{x - 3} + 1$ aus $\\sqrt{x}$?",
                ),
                L(
                    "Inside, $x - 3$: shift 3 to the **right**. The start point moves to $(3 \\mid 0)$.",
                    "Innen, $x - 3$: 3 nach **rechts** schieben. Der Startpunkt wandert zu $(3 \\mid 0)$.",
                ),
                L("Factor 2 outside: every height is doubled.", "Faktor 2 außen: Jede Höhe wird verdoppelt."),
                L(
                    "The minus outside: mirror at the x-axis, the curve now falls.",
                    "Das Minus außen: an der x-Achse spiegeln, die Kurve fällt jetzt.",
                ),
                L(
                    "$+1$ outside: shift 1 up. Start point $(3 \\mid 1)$, falling from there.",
                    "$+1$ außen: 1 nach oben schieben. Startpunkt $(3 \\mid 1)$, von dort fallend.",
                ),
            ),
        ],
        lab: {
            view: [-7, 7, -7, 7],
            sliders: [{ name: "a", label: L("stretch $a$", "Streckfaktor $a$"), min: -2, max: 2, step: 0.5, value: 1 }],
            points: [{ name: "C", at: [2, 1], snap: 1, tone: "gold", label: "(c | d)" }],
            scene: (v, p) => {
                const a = v.a!;
                const [c, d] = p.C!;
                return {
                    items: [
                        fn("x^3 - 3x", "ink", true),
                        fn(`${a}*((x - (${c}))^3 - 3*(x - (${c}))) + (${d})`, "cyan"),
                        dot([0, 0], "ink", undefined, true),
                        seg([0, 0], [c, d], "gold", true),
                    ],
                    readouts: [
                        { label: L("basic shape", "Grundform"), tex: "f(x) = x^3 - 3x" },
                        {
                            label: L("new graph", "neuer Graph"),
                            tex: `g(x) = ${r(a)} \\cdot f(x ${plus(-c)}) ${plus(d)}`,
                            tone: "cyan",
                        },
                    ],
                    note:
                        a === 0
                            ? L(
                                  "Factor 0 squashes everything onto a horizontal line.",
                                  "Faktor 0 drückt alles auf eine waagerechte Gerade zusammen.",
                              )
                            : a < 0
                              ? L(
                                    "Negative factor: the graph is mirrored at the x-axis before it is moved.",
                                    "Negativer Faktor: Der Graph wird an der x-Achse gespiegelt, bevor er verschoben wird.",
                                )
                              : c > 0
                                ? L(
                                      "Shifted to the right, and yet the bracket shows a minus.",
                                      "Nach rechts verschoben, und trotzdem steht in der Klammer ein Minus.",
                                  )
                                : undefined,
                };
            },
            caption: L(
                "The dashed curve is the basic shape. Drag the orange point: it carries the centre of the curve to $(c \\mid d)$. Compare the direction of the shift with the sign in the bracket.",
                "Die gestrichelte Kurve ist die Grundform. Zieh den orangefarbenen Punkt: Er trägt das Zentrum der Kurve nach $(c \\mid d)$. Vergleiche die Richtung der Verschiebung mit dem Vorzeichen in der Klammer.",
            ),
        },
        mistakes: [
            L(
                "Shifting the wrong way: $f(x + 2)$ moves the graph 2 to the **left**. The graph needs an input 2 smaller to produce the same height.",
                "In die falsche Richtung schieben: $f(x + 2)$ verschiebt den Graphen um 2 nach **links**. Der Graph braucht eine um 2 kleinere Eingabe für dieselbe Höhe.",
            ),
            L(
                "Mixing up the two mirrors: $-f(x)$ flips top and bottom (x-axis), $f(-x)$ flips left and right (y-axis).",
                "Die beiden Spiegelungen verwechseln: $-f(x)$ tauscht oben und unten (x-Achse), $f(-x)$ tauscht links und rechts (y-Achse).",
            ),
        ],
        checks: [
            ask(
                L(
                    "$g(x) = (x - 4)^2$ is the standard parabola shifted …",
                    "$g(x) = (x - 4)^2$ ist die Normalparabel, verschoben um …",
                ),
                yes(
                    L("4 to the right", "4 nach rechts"),
                    L(
                        "The vertex is where the bracket is zero: $x = 4$.",
                        "Der Scheitel liegt dort, wo die Klammer null ist: $x = 4$.",
                    ),
                ),
                no(
                    L("4 to the left", "4 nach links"),
                    L("Inside changes act the other way round.", "Änderungen innen wirken andersherum."),
                ),
                no(
                    L("4 down", "4 nach unten"),
                    L("That would be $x^2 - 4$, outside the square.", "Das wäre $x^2 - 4$, außerhalb des Quadrats."),
                ),
            ),
            ask(
                L(
                    "What does the factor in $g(x) = 3 \\cdot \\sin(x)$ do?",
                    "Was macht der Faktor in $g(x) = 3 \\cdot \\sin(x)$?",
                ),
                no(
                    L("three times as many waves", "dreimal so viele Wellen"),
                    L("That would be $\\sin(3x)$, a factor inside.", "Das wäre $\\sin(3x)$, ein Faktor innen."),
                ),
                yes(
                    L("waves three times as high", "dreimal so hohe Wellen"),
                    L("A factor outside multiplies every height.", "Ein Faktor außen vervielfacht jede Höhe."),
                ),
                no(
                    L("shifts it 3 up", "schiebt um 3 nach oben"),
                    L("That would be $\\sin(x) + 3$.", "Das wäre $\\sin(x) + 3$."),
                ),
            ),
        ],
        recap: [
            L(
                "$f(x) + d$: up by $d$. $f(x - c)$: right by $c$.",
                "$f(x) + d$: um $d$ nach oben. $f(x - c)$: um $c$ nach rechts.",
            ),
            L(
                "$a \\cdot f(x)$ stretches the heights; a negative $a$ mirrors at the x-axis.",
                "$a \\cdot f(x)$ streckt die Höhen; ein negatives $a$ spiegelt an der x-Achse.",
            ),
            L(
                "Outside changes act as expected, inside changes act the other way round.",
                "Änderungen außen wirken wie erwartet, Änderungen innen andersherum.",
            ),
        ],
    },
};
