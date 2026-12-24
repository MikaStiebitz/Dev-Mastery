import type { FigureItem, Guide, Pt } from "../types";
import { angleDeg, ask, circle, dot, ex, L, m, no, poly, r, rect, seg, triangleArea, txt, yes } from "./kit";

const QUADRANT = ["I", "II", "III", "IV"] as const;

function quadrant([x, y]: Pt): string | null {
    if (x === 0 || y === 0) return null;
    return QUADRANT[x > 0 ? (y > 0 ? 0 : 3) : y > 0 ? 1 : 2]!;
}

export const GEOMETRY_BASICS_GUIDE: Record<string, Guide> = {
    coordinates: {
        idea: L(
            "“Row 7, seat 12” finds your place in a cinema. A city map uses “C4”. A coordinate system does the same for every point of a flat surface: two numbers, one for left–right and one for up–down. With it, shapes turn into numbers and numbers into pictures, which is the bridge between geometry and algebra that the rest of this course stands on.",
            "„Reihe 7, Platz 12“ findet deinen Sitz im Kino. Ein Stadtplan sagt „C4“. Ein Koordinatensystem tut dasselbe für jeden Punkt einer Fläche: zwei Zahlen, eine für links–rechts und eine für oben–unten. Damit werden Figuren zu Zahlen und Zahlen zu Bildern, das ist die Brücke zwischen Geometrie und Algebra, auf der alles Weitere steht.",
        ),
        examples: [
            ex(
                L("Plot $P(-3 \\mid 2)$", "Zeichne $P(-3 \\mid 2)$ ein"),
                L(
                    "Start at the origin $(0 \\mid 0)$, where the axes cross.",
                    "Starte im Ursprung $(0 \\mid 0)$, wo sich die Achsen kreuzen.",
                ),
                L(
                    "First number, $x = -3$: go 3 steps to the **left** (negative).",
                    "Erste Zahl, $x = -3$: geh 3 Schritte nach **links** (negativ).",
                ),
                L(
                    "Second number, $y = 2$: from there go 2 steps **up**.",
                    "Zweite Zahl, $y = 2$: von dort 2 Schritte nach **oben**.",
                ),
                L(
                    "Left of the y-axis and above the x-axis: that is quadrant II.",
                    "Links von der y-Achse und über der x-Achse: Das ist der II. Quadrant.",
                ),
            ),
        ],
        lab: {
            view: [-7, 7, -7, 7],
            points: [{ name: "P", at: [4, 3], snap: 1 }],
            scene: (_, p) => {
                const [x, y] = p.P!;
                const where = quadrant([x, y]);
                return {
                    items: [
                        seg([x, 0], [x, y], "gold", true),
                        seg([0, y], [x, y], "cyan", true),
                        dot([x, 0], "cyan"),
                        dot([0, y], "gold"),
                    ],
                    readouts: [
                        { label: "x", tex: r(x), tone: "cyan" },
                        { label: "y", tex: r(y), tone: "gold" },
                        { label: L("point", "Punkt"), tex: `P(${r(x)} \\mid ${r(y)})` },
                        { label: L("quadrant", "Quadrant"), tex: where ? `\\text{${where}}` : "\\text{—}" },
                    ],
                    note: where
                        ? undefined
                        : L(
                              "On an axis: the point belongs to no quadrant.",
                              "Auf einer Achse: Der Punkt gehört zu keinem Quadranten.",
                          ),
                };
            },
            caption: L(
                "Drag $P$ through all four quadrants. The dashed lines show how far it is from each axis. Which coordinate changes when you move straight up?",
                "Zieh $P$ durch alle vier Quadranten. Die gestrichelten Linien zeigen den Abstand zu jeder Achse. Welche Koordinate ändert sich, wenn du gerade nach oben gehst?",
            ),
        },
        mistakes: [
            L(
                "Swapping the order: $(2 \\mid 5)$ and $(5 \\mid 2)$ are different points. Always $x$ first (sideways), then $y$ (up or down). “Along the corridor, then up the stairs.”",
                "Die Reihenfolge vertauschen: $(2 \\mid 5)$ und $(5 \\mid 2)$ sind verschiedene Punkte. Immer zuerst $x$ (seitwärts), dann $y$ (hoch oder runter). „Erst den Flur entlang, dann die Treppe hoch.“",
            ),
            L(
                "Counting the grid lines instead of the steps, or starting to count at 1 at the origin. The origin is 0.",
                "Gitterlinien statt Schritte zählen, oder im Ursprung mit 1 anfangen. Der Ursprung ist die 0.",
            ),
        ],
        checks: [
            ask(
                L("Where is $P(0 \\mid -4)$?", "Wo liegt $P(0 \\mid -4)$?"),
                no(
                    L("on the x-axis", "auf der x-Achse"),
                    L(
                        "Points on the x-axis have $y = 0$. Here $x = 0$.",
                        "Punkte auf der x-Achse haben $y = 0$. Hier ist $x = 0$.",
                    ),
                ),
                yes(
                    L("on the y-axis", "auf der y-Achse"),
                    L("$x = 0$: no step sideways, then 4 down.", "$x = 0$: kein Schritt zur Seite, dann 4 nach unten."),
                ),
                no(
                    L("in quadrant III", "im III. Quadranten"),
                    L(
                        "A point on an axis lies in no quadrant.",
                        "Ein Punkt auf einer Achse liegt in keinem Quadranten.",
                    ),
                ),
            ),
            ask(
                L(
                    "In which quadrant are both coordinates negative?",
                    "In welchem Quadranten sind beide Koordinaten negativ?",
                ),
                no("II", L("In II, $x$ is negative but $y$ is positive.", "Im II. ist $x$ negativ, aber $y$ positiv.")),
                yes("III", L("Left and down: bottom left.", "Links und unten: links unten.")),
                no("IV", L("In IV, $x$ is positive.", "Im IV. ist $x$ positiv.")),
            ),
        ],
        recap: [
            L(
                "$P(x \\mid y)$: first sideways ($x$), then up or down ($y$).",
                "$P(x \\mid y)$: erst seitwärts ($x$), dann hoch oder runter ($y$).",
            ),
            L("Negative $x$ is left, negative $y$ is down.", "Negatives $x$ ist links, negatives $y$ ist unten."),
            L(
                "Quadrants are counted anticlockwise, starting top right.",
                "Die Quadranten zählt man gegen den Uhrzeigersinn, beginnend rechts oben.",
            ),
        ],
    },

    angles: {
        idea: L(
            "An angle measures a **turn**, not a length: how far you have to rotate one line to land on the other. A full turn is $360°$, half a turn (a straight line) is $180°$, a quarter turn (a corner of a sheet of paper) is $90°$. From these few facts almost every angle in a figure can be worked out without measuring.",
            "Ein Winkel misst eine **Drehung**, keine Länge: wie weit du eine Linie drehen musst, bis sie auf der anderen liegt. Eine volle Drehung sind $360°$, eine halbe (eine gerade Linie) $180°$, eine Vierteldrehung (die Ecke eines Blatts Papier) $90°$. Aus diesen wenigen Tatsachen lässt sich fast jeder Winkel einer Figur berechnen, ohne zu messen.",
        ),
        examples: [
            ex(
                L(
                    "Two angles of a triangle are $48°$ and $67°$. The third?",
                    "Zwei Winkel eines Dreiecks sind $48°$ und $67°$. Der dritte?",
                ),
                L("All three add up to $180°$.", "Alle drei ergeben zusammen $180°$."),
                L("The two known ones: $48° + 67° = 115°$.", "Die zwei bekannten: $48° + 67° = 115°$."),
                L("The rest: $180° - 115° = 65°$.", "Der Rest: $180° - 115° = 65°$."),
            ),
            ex(
                L(
                    "Isosceles triangle with base angles of $70°$",
                    "Gleichschenkliges Dreieck mit Basiswinkeln von $70°$",
                ),
                L(
                    "Isosceles means two equal sides, and so two equal base angles: $70°$ and $70°$.",
                    "Gleichschenklig heißt zwei gleich lange Seiten und damit zwei gleiche Basiswinkel: $70°$ und $70°$.",
                ),
                L(
                    "Angle at the top: $180° - 2 \\cdot 70° = 40°$.",
                    "Winkel an der Spitze: $180° - 2 \\cdot 70° = 40°$.",
                ),
            ),
        ],
        lab: {
            view: [-7, 7, -6, 6],
            points: [
                { name: "A", at: [-5, -3], snap: 1, tone: "cyan" },
                { name: "B", at: [5, -3], snap: 1, tone: "gold" },
                { name: "C", at: [1, 4], snap: 1, tone: "coral" },
            ],
            scene: (_, p) => {
                const [A, B, C] = [p.A!, p.B!, p.C!];
                const flat = triangleArea(A, B, C) === 0;
                const alpha = Math.round(angleDeg(A, B, C));
                const beta = Math.round(angleDeg(B, A, C));
                const gamma = flat ? 180 - alpha - beta : 180 - alpha - beta;
                const kind = flat ? null : Math.max(alpha, beta, gamma);
                return {
                    items: [poly([A, B, C], "lime")],
                    readouts: [
                        { label: "α (A)", tex: `${alpha}°`, tone: "cyan" },
                        { label: "β (B)", tex: `${beta}°`, tone: "gold" },
                        { label: "γ (C)", tex: `${gamma}°`, tone: "coral" },
                        { label: L("sum", "Summe"), tex: `${alpha}° + ${beta}° + ${gamma}° = 180°`, tone: "lime" },
                    ],
                    note:
                        kind === null
                            ? L(
                                  "The three points lie on one line: this is no triangle.",
                                  "Die drei Punkte liegen auf einer Linie: Das ist kein Dreieck.",
                              )
                            : kind === 90
                              ? L(
                                    "One angle is exactly 90°: a right triangle.",
                                    "Ein Winkel ist genau 90°: ein rechtwinkliges Dreieck.",
                                )
                              : kind > 90
                                ? L(
                                      "One angle is larger than 90°: an obtuse triangle.",
                                      "Ein Winkel ist größer als 90°: ein stumpfwinkliges Dreieck.",
                                  )
                                : L(
                                      "All angles are smaller than 90°: an acute triangle.",
                                      "Alle Winkel sind kleiner als 90°: ein spitzwinkliges Dreieck.",
                                  ),
                };
            },
            caption: L(
                "Drag the corners. The angles change, their sum does not (angles are rounded to whole degrees). Can you make a triangle with two obtuse angles?",
                "Zieh an den Ecken. Die Winkel ändern sich, ihre Summe nicht (Winkel sind auf ganze Grad gerundet). Schaffst du ein Dreieck mit zwei stumpfen Winkeln?",
            ),
        },
        mistakes: [
            L(
                "Judging an angle by the length of its arms. Longer arms do not make a larger angle: only the opening counts.",
                "Einen Winkel nach der Länge seiner Schenkel beurteilen. Längere Schenkel machen keinen größeren Winkel: Es zählt nur die Öffnung.",
            ),
            L(
                "Mixing up vertical and adjacent angles: angles **opposite** each other at a crossing are equal, angles **next to** each other add up to $180°$.",
                "Scheitel- und Nebenwinkel verwechseln: Winkel, die sich an einer Kreuzung **gegenüber** liegen, sind gleich, Winkel **nebeneinander** ergeben zusammen $180°$.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Two lines cross. One angle is $35°$. How large is the angle opposite?",
                    "Zwei Geraden kreuzen sich. Ein Winkel ist $35°$. Wie groß ist der gegenüberliegende?",
                ),
                yes("$35°$", L("Vertical angles are equal.", "Scheitelwinkel sind gleich groß.")),
                no(
                    "$145°$",
                    L(
                        "That is the angle next to it (the adjacent angle).",
                        "Das ist der Winkel daneben (der Nebenwinkel).",
                    ),
                ),
                no(
                    "$55°$",
                    L(
                        "That would complete it to $90°$. Nothing here is a right angle.",
                        "Das würde zu $90°$ ergänzen. Hier ist kein rechter Winkel.",
                    ),
                ),
            ),
            ask(
                L("Can a triangle have two right angles?", "Kann ein Dreieck zwei rechte Winkel haben?"),
                no(
                    L("Yes", "Ja"),
                    L(
                        "$90° + 90° = 180°$ already: nothing would be left for the third angle.",
                        "$90° + 90° = 180°$ ist schon alles: Für den dritten Winkel bliebe nichts.",
                    ),
                ),
                yes(
                    L("No", "Nein"),
                    L("Two right angles use up the whole $180°$.", "Zwei rechte Winkel verbrauchen die ganzen $180°$."),
                ),
            ),
        ],
        recap: [
            L(
                "Acute: below $90°$. Right: $90°$. Obtuse: between $90°$ and $180°$. Straight: $180°$.",
                "Spitz: unter $90°$. Recht: $90°$. Stumpf: zwischen $90°$ und $180°$. Gestreckt: $180°$.",
            ),
            L(
                "At a crossing: opposite angles are equal, neighbours add up to $180°$.",
                "An einer Kreuzung: gegenüberliegende Winkel sind gleich, benachbarte ergeben $180°$.",
            ),
            L("The angles of every triangle add up to $180°$.", "Die Winkel jedes Dreiecks ergeben zusammen $180°$."),
        ],
    },

    "perimeter-area": {
        idea: L(
            "A garden needs a fence and it needs turf. The fence runs **around** it: that is the perimeter, a length, measured in metres. The turf **covers** it: that is the area, measured in square metres, and it literally counts how many 1 m squares fit inside. Two different questions with two different units, and the same fence can enclose very different amounts of lawn.",
            "Ein Garten braucht einen Zaun und Rollrasen. Der Zaun läuft **außen herum**: Das ist der Umfang, eine Länge, gemessen in Metern. Der Rasen **bedeckt** ihn: Das ist der Flächeninhalt, gemessen in Quadratmetern, und er zählt wörtlich, wie viele 1-m-Quadrate hineinpassen. Zwei verschiedene Fragen mit zwei verschiedenen Einheiten, und derselbe Zaun kann sehr unterschiedlich viel Rasen einschließen.",
        ),
        examples: [
            ex(
                L(
                    "An L-shape: a $6 \\times 5$ rectangle with a $2 \\times 3$ corner missing",
                    "Eine L-Form: ein Rechteck $6 \\times 5$, dem eine Ecke $2 \\times 3$ fehlt",
                ),
                L("Large rectangle: $6 \\cdot 5 = 30$.", "Großes Rechteck: $6 \\cdot 5 = 30$."),
                L("Missing corner: $2 \\cdot 3 = 6$.", "Fehlende Ecke: $2 \\cdot 3 = 6$."),
                L("Area: $30 - 6 = 24$ square units.", "Flächeninhalt: $30 - 6 = 24$ Flächeneinheiten."),
                L(
                    "The perimeter stays $2 \\cdot 6 + 2 \\cdot 5 = 22$: the notch has the same edge lengths as the corner it replaces.",
                    "Der Umfang bleibt $2 \\cdot 6 + 2 \\cdot 5 = 22$: Die Einbuchtung hat dieselben Kantenlängen wie die Ecke, die sie ersetzt.",
                ),
            ),
        ],
        lab: {
            view: [-1, 13, -1, 13],
            points: [{ name: "P", at: [8, 4], snap: 1, label: "" }],
            scene: (_, p) => {
                const a = Math.abs(p.P![0]);
                const b = Math.abs(p.P![1]);
                return {
                    items: [
                        rect(0, 0, p.P![0], p.P![1], "cyan"),
                        txt([p.P![0] / 2, -0.85], `a = ${r(a)}`, "ink"),
                        txt([-0.6, p.P![1] / 2], r(b), "ink"),
                    ],
                    readouts: [
                        {
                            label: L("area", "Flächeninhalt"),
                            tex: `${r(a)} \\cdot ${r(b)} = ${r(a * b)}`,
                            tone: "cyan",
                        },
                        {
                            label: L("perimeter", "Umfang"),
                            tex: `2 \\cdot ${r(a)} + 2 \\cdot ${r(b)} = ${r(2 * a + 2 * b)}`,
                            tone: "gold",
                        },
                    ],
                    note:
                        a === b && a > 0
                            ? L(
                                  "A square: of all rectangles with the same perimeter it has the largest area.",
                                  "Ein Quadrat: Von allen Rechtecken mit gleichem Umfang hat es den größten Flächeninhalt.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "Drag the corner. Find three rectangles with perimeter 24 (for example $10 \\times 2$, $8 \\times 4$, $6 \\times 6$) and compare their areas.",
                "Zieh an der Ecke. Finde drei Rechtecke mit Umfang 24 (zum Beispiel $10 \\times 2$, $8 \\times 4$, $6 \\times 6$) und vergleiche ihre Flächeninhalte.",
            ),
        },
        mistakes: [
            L(
                "Mixing up the units: a perimeter is a length (cm, m), an area is in square units (cm², m²). “The area is 12 cm” cannot be right.",
                "Die Einheiten verwechseln: Ein Umfang ist eine Länge (cm, m), ein Flächeninhalt hat Quadrateinheiten (cm², m²). „Der Flächeninhalt ist 12 cm“ kann nicht stimmen.",
            ),
            L(
                "Thinking the same perimeter means the same area. $10 \\times 2$ and $6 \\times 6$ both have perimeter 24, but areas 20 and 36.",
                "Glauben, gleicher Umfang heißt gleicher Flächeninhalt. $10 \\times 2$ und $6 \\times 6$ haben beide den Umfang 24, aber die Flächeninhalte 20 und 36.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A room is 4 m by 5 m. How much skirting board runs around it?",
                    "Ein Zimmer ist 4 m mal 5 m groß. Wie viel Fußleiste läuft außen herum?",
                ),
                no(
                    "$20$ m",
                    L(
                        "$4 \\cdot 5 = 20$ is the area (in m²): the floor, not the edge.",
                        "$4 \\cdot 5 = 20$ ist der Flächeninhalt (in m²): der Boden, nicht der Rand.",
                    ),
                ),
                yes("$18$ m", L("$2 \\cdot 4 + 2 \\cdot 5$.", "$2 \\cdot 4 + 2 \\cdot 5$.")),
                no("$9$ m", L("That is only two of the four walls.", "Das sind nur zwei der vier Wände.")),
            ),
            ask(
                L(
                    "A square has an area of $49$ cm². How long is one side?",
                    "Ein Quadrat hat $49$ cm² Flächeninhalt. Wie lang ist eine Seite?",
                ),
                yes("$7$ cm", L("$7 \\cdot 7 = 49$.", "$7 \\cdot 7 = 49$.")),
                no(
                    "$12.25$ cm",
                    L(
                        "That is $49 : 4$, which would go from the perimeter to the side.",
                        "Das ist $49 : 4$, so käme man vom Umfang zur Seite.",
                    ),
                ),
                no("$24.5$ cm", L("Halving is not taking the root.", "Halbieren ist nicht Wurzelziehen.")),
            ),
        ],
        recap: [
            L(
                "Perimeter: once around, a length. Rectangle: $u = 2a + 2b$.",
                "Umfang: einmal außen herum, eine Länge. Rechteck: $u = 2a + 2b$.",
            ),
            L(
                "Area: how many unit squares fit in. Rectangle: $A = a \\cdot b$.",
                "Flächeninhalt: wie viele Einheitsquadrate hineinpassen. Rechteck: $A = a \\cdot b$.",
            ),
            L(
                "Composite shapes: split them into rectangles, or subtract what is missing.",
                "Zusammengesetzte Figuren: in Rechtecke zerlegen, oder das Fehlende abziehen.",
            ),
        ],
    },

    "triangle-area": {
        idea: L(
            "Every area formula here is the rectangle formula in disguise. Cut the slanted end off a parallelogram and move it to the other side: a rectangle with the same base and height. Cut a parallelogram along its diagonal: two equal triangles, so a triangle is half of it. Nothing to memorise blindly, only one idea: **rearrange until it is a rectangle**.",
            "Jede Flächenformel hier ist die Rechteckformel in Verkleidung. Schneide das schräge Ende eines Parallelogramms ab und setze es auf die andere Seite: ein Rechteck mit gleicher Grundseite und Höhe. Schneide ein Parallelogramm entlang der Diagonale: zwei gleiche Dreiecke, ein Dreieck ist also die Hälfte. Nichts zum blinden Auswendiglernen, nur eine Idee: **umlegen, bis es ein Rechteck ist**.",
        ),
        examples: [
            ex(
                L("Trapezoid with $a = 9$ cm, $c = 5$ cm, $h = 4$ cm", "Trapez mit $a = 9$ cm, $c = 5$ cm, $h = 4$ cm"),
                L(
                    "Average the two parallel sides: $\\frac{9 + 5}{2} = 7$ cm.",
                    "Mittle die beiden parallelen Seiten: $\\frac{9 + 5}{2} = 7$ cm.",
                ),
                L(
                    "A rectangle 7 cm wide and 4 cm high has the same area.",
                    "Ein Rechteck mit 7 cm Breite und 4 cm Höhe hat denselben Flächeninhalt.",
                ),
                L("$A = 7 \\cdot 4 = 28$ cm².", "$A = 7 \\cdot 4 = 28$ cm²."),
            ),
        ],
        lab: {
            view: [-2, 12, -2, 9],
            points: [
                { name: "B", at: [8, 0], axis: "x", snap: 1, tone: "cyan" },
                { name: "C", at: [3, 5], snap: 1, tone: "gold" },
            ],
            scene: (_, p) => {
                const B = p.B!;
                const C = p.C!;
                const g = Math.abs(B[0]);
                const h = Math.abs(C[1]);
                return {
                    items: [
                        rect(0, 0, B[0], C[1], "ink", false),
                        poly([[0, 0], B, C], "lime", true, ["A", "", ""]),
                        seg([C[0], 0], C, "gold", true, "h"),
                        seg([Math.min(0, C[0]), 0], [Math.max(B[0], C[0]), 0], "ink", true),
                    ],
                    readouts: [
                        { label: L("base $g$", "Grundseite $g$"), tex: r(g), tone: "cyan" },
                        { label: L("height $h$", "Höhe $h$"), tex: r(h), tone: "gold" },
                        {
                            label: L("area", "Flächeninhalt"),
                            tex: `\\tfrac{1}{2} \\cdot ${r(g)} \\cdot ${r(h)} = ${r((g * h) / 2)}`,
                            tone: "lime",
                        },
                    ],
                    note: L(
                        "The outlined rectangle is $g \\cdot h$: the triangle is always half of it.",
                        "Das umrandete Rechteck ist $g \\cdot h$: Das Dreieck ist immer die Hälfte davon.",
                    ),
                };
            },
            caption: L(
                "Drag $C$ sideways, parallel to the base: the triangle leans, but its area does not change. Only the base and the height (dashed, at right angles to the base) matter.",
                "Zieh $C$ seitwärts, parallel zur Grundseite: Das Dreieck neigt sich, aber sein Flächeninhalt bleibt gleich. Nur Grundseite und Höhe (gestrichelt, senkrecht zur Grundseite) zählen.",
            ),
        },
        mistakes: [
            L(
                "Using a slanted side as the height. The height is always **perpendicular** to the base; in a parallelogram with base 3, slanted side 7 and height 2 the area is $3 \\cdot 2$, the 7 is not needed.",
                "Eine schräge Seite als Höhe nehmen. Die Höhe steht immer **senkrecht** auf der Grundseite; im Parallelogramm mit der Grundseite 3, der schrägen Seite 7 und der Höhe 2 ist der Flächeninhalt $3 \\cdot 2$, die 7 wird nicht gebraucht.",
            ),
            L(
                "Forgetting the half for triangles: $g \\cdot h$ is the whole parallelogram, the triangle is $\\frac{1}{2} g h$.",
                "Beim Dreieck die Hälfte vergessen: $g \\cdot h$ ist das ganze Parallelogramm, das Dreieck ist $\\frac{1}{2} g h$.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A triangle has base 10 cm and height 6 cm. Its area is …",
                    "Ein Dreieck hat die Grundseite 10 cm und die Höhe 6 cm. Sein Flächeninhalt ist …",
                ),
                no(
                    "$60$ cm²",
                    L(
                        "That is the rectangle around it. The triangle is half.",
                        "Das ist das Rechteck außen herum. Das Dreieck ist die Hälfte.",
                    ),
                ),
                yes("$30$ cm²", L("$\\frac{1}{2} \\cdot 10 \\cdot 6$.", "$\\frac{1}{2} \\cdot 10 \\cdot 6$.")),
                no(
                    "$16$ cm²",
                    L(
                        "That adds base and height. Area needs a product.",
                        "Das addiert Grundseite und Höhe. Eine Fläche braucht ein Produkt.",
                    ),
                ),
            ),
            ask(
                L(
                    "You push the top of a triangle sideways, parallel to its base. The area …",
                    "Du schiebst die Spitze eines Dreiecks seitwärts, parallel zur Grundseite. Der Flächeninhalt …",
                ),
                no(
                    L("grows", "wächst"),
                    L(
                        "The sides get longer, but base and height stay the same.",
                        "Die Seiten werden länger, aber Grundseite und Höhe bleiben gleich.",
                    ),
                ),
                yes(
                    L("stays the same", "bleibt gleich"),
                    L(
                        "Base and height are unchanged, and only they enter the formula.",
                        "Grundseite und Höhe sind unverändert, und nur sie stehen in der Formel.",
                    ),
                ),
                no(
                    L("shrinks", "schrumpft"),
                    L(
                        "The triangle looks thinner, but its height is the same.",
                        "Das Dreieck sieht dünner aus, aber seine Höhe ist dieselbe.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Parallelogram: $A = g \\cdot h$. Triangle: $A = \\frac{1}{2} g h$.",
                "Parallelogramm: $A = g \\cdot h$. Dreieck: $A = \\frac{1}{2} g h$.",
            ),
            L(
                "Trapezoid: the average of the parallel sides times the height.",
                "Trapez: Mittelwert der parallelen Seiten mal Höhe.",
            ),
            L("The height is always perpendicular to the base.", "Die Höhe steht immer senkrecht auf der Grundseite."),
        ],
    },

    circles: {
        idea: L(
            "Wrap a string once around any round thing (a cup, a bicycle wheel, a planet) and compare it with the width across: the string is always a bit more than 3 times as long. That “bit more than 3” is the same number for every circle in the universe. It is called $\\pi$, it never ends and never repeats, and it is all you need for circumference and area.",
            "Leg eine Schnur einmal um irgendetwas Rundes (eine Tasse, ein Fahrrad-Rad, einen Planeten) und vergleiche sie mit der Breite: Die Schnur ist immer etwas mehr als 3-mal so lang. Dieses „etwas mehr als 3“ ist für jeden Kreis im Universum dieselbe Zahl. Sie heißt $\\pi$, endet nie und wiederholt sich nie, und mehr brauchst du nicht für Umfang und Flächeninhalt.",
        ),
        examples: [
            ex(
                L("A circle with diameter $10$ cm", "Ein Kreis mit Durchmesser $10$ cm"),
                L("The radius is half the diameter: $r = 5$ cm.", "Der Radius ist der halbe Durchmesser: $r = 5$ cm."),
                L(
                    "Circumference: $u = \\pi d = 10\\pi \\approx 31.4$ cm.",
                    "Umfang: $u = \\pi d = 10\\pi \\approx 31.4$ cm.",
                ),
                L(
                    "Area: $A = \\pi r^2 = \\pi \\cdot 5^2 = 25\\pi \\approx 78.5$ cm².",
                    "Flächeninhalt: $A = \\pi r^2 = \\pi \\cdot 5^2 = 25\\pi \\approx 78.5$ cm².",
                ),
                L(
                    "$10\\pi$ and $25\\pi$ are the exact values, the decimals are rounded.",
                    "$10\\pi$ und $25\\pi$ sind die exakten Werte, die Dezimalzahlen sind gerundet.",
                ),
            ),
        ],
        lab: {
            view: [-7, 7, -7, 7],
            points: [{ name: "P", at: [3, 0], axis: "x", snap: 0.5, label: "" }],
            scene: (_, p) => {
                const radius = Math.abs(p.P![0]);
                return {
                    items: [
                        rect(0, 0, radius, radius, "gold"),
                        circle([0, 0], radius, "cyan", true),
                        seg([0, 0], [p.P![0], 0], "gold", false, "r"),
                    ],
                    readouts: [
                        { label: L("radius", "Radius"), tex: r(radius), tone: "gold" },
                        {
                            label: L("circumference", "Umfang"),
                            tex: `2\\pi \\cdot ${r(radius)} \\approx ${r(2 * Math.PI * radius)}`,
                        },
                        {
                            label: L("area", "Flächeninhalt"),
                            tex: `\\pi \\cdot ${r(radius)}^2 \\approx ${r(Math.PI * radius * radius)}`,
                            tone: "cyan",
                        },
                        { label: L("area : $r^2$", "Fläche : $r^2$"), tex: radius ? r(Math.PI, 4) : "\\text{—}" },
                    ],
                };
            },
            caption: L(
                "Drag the point to change the radius. The small square has the area $r^2$; the circle is always a little more than 3 of them. Double the radius: what happens to circumference and area?",
                "Zieh den Punkt und ändere den Radius. Das kleine Quadrat hat den Flächeninhalt $r^2$; der Kreis ist immer etwas mehr als 3 davon. Verdopple den Radius: Was passiert mit Umfang und Flächeninhalt?",
            ),
        },
        mistakes: [
            L(
                "Using the diameter in the area formula. $A = \\pi r^2$ needs the **radius**: for $d = 10$ that is $\\pi \\cdot 5^2$, not $\\pi \\cdot 10^2$.",
                "Den Durchmesser in die Flächenformel einsetzen. $A = \\pi r^2$ braucht den **Radius**: Bei $d = 10$ ist das $\\pi \\cdot 5^2$, nicht $\\pi \\cdot 10^2$.",
            ),
            L(
                "Mixing up $2\\pi r$ and $\\pi r^2$. The unit helps: a squared length ($r^2$) gives an area, a plain length gives the circumference.",
                "$2\\pi r$ und $\\pi r^2$ verwechseln. Die Einheit hilft: Eine quadrierte Länge ($r^2$) gibt eine Fläche, eine einfache Länge den Umfang.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A circle has radius 3. Its exact area is …",
                    "Ein Kreis hat den Radius 3. Sein exakter Flächeninhalt ist …",
                ),
                no("$6\\pi$", L("That is the circumference $2\\pi r$.", "Das ist der Umfang $2\\pi r$.")),
                yes("$9\\pi$", L("$\\pi \\cdot 3^2$.", "$\\pi \\cdot 3^2$.")),
                no(
                    "$28.27$",
                    L(
                        "Close, but rounded. Exact means leaving $\\pi$ in.",
                        "Nah dran, aber gerundet. Exakt heißt: $\\pi$ stehen lassen.",
                    ),
                ),
            ),
            ask(
                L(
                    "The radius is tripled. The area becomes …",
                    "Der Radius wird verdreifacht. Der Flächeninhalt wird …",
                ),
                no(
                    L("3 times as large", "3-mal so groß"),
                    L(
                        "That is true for the circumference. The radius is squared in the area.",
                        "Das gilt für den Umfang. Im Flächeninhalt wird der Radius quadriert.",
                    ),
                ),
                no(L("6 times as large", "6-mal so groß"), L("$3^2$ is 9, not 6.", "$3^2$ ist 9, nicht 6.")),
                yes(L("9 times as large", "9-mal so groß"), L("$(3r)^2 = 9r^2$.", "$(3r)^2 = 9r^2$.")),
            ),
        ],
        recap: [
            L(
                "$\\pi \\approx 3.14$ is circumference divided by diameter, for every circle.",
                "$\\pi \\approx 3.14$ ist Umfang durch Durchmesser, bei jedem Kreis.",
            ),
            L(
                "$u = 2\\pi r$ and $A = \\pi r^2$. Both need the radius, half the diameter.",
                "$u = 2\\pi r$ und $A = \\pi r^2$. Beide brauchen den Radius, den halben Durchmesser.",
            ),
            L(
                "Double radius: double circumference, four times the area.",
                "Doppelter Radius: doppelter Umfang, vierfacher Flächeninhalt.",
            ),
        ],
    },

    volume: {
        idea: L(
            "How much water fits into an aquarium, how much air is in a room? That is **volume**: the number of unit cubes that fill a solid. Build it in layers: the bottom layer has as many cubes as the base has squares, and then you stack as many layers as the solid is high. So for every straight solid, volume is base area times height.",
            "Wie viel Wasser passt in ein Aquarium, wie viel Luft ist in einem Zimmer? Das ist das **Volumen**: die Anzahl der Einheitswürfel, die einen Körper füllen. Bau es in Schichten: Die unterste Schicht hat so viele Würfel, wie die Grundfläche Quadrate hat, und dann stapelst du so viele Schichten, wie der Körper hoch ist. Bei jedem geraden Körper ist das Volumen also Grundfläche mal Höhe.",
        ),
        examples: [
            ex(
                L(
                    "An aquarium $60$ cm $\\times$ $30$ cm $\\times$ $40$ cm, in litres",
                    "Ein Aquarium $60$ cm $\\times$ $30$ cm $\\times$ $40$ cm, in Litern",
                ),
                L(
                    "Change to decimetres first, because $1$ dm³ is $1$ litre: $6$ dm, $3$ dm, $4$ dm.",
                    "Rechne zuerst in Dezimeter um, denn $1$ dm³ ist $1$ Liter: $6$ dm, $3$ dm, $4$ dm.",
                ),
                L("$V = 6 \\cdot 3 \\cdot 4 = 72$ dm³.", "$V = 6 \\cdot 3 \\cdot 4 = 72$ dm³."),
                L("So $72$ litres fit in.", "Es passen also $72$ Liter hinein."),
            ),
            ex(
                L("Surface of a box $4 \\times 3 \\times 2$", "Oberfläche einer Schachtel $4 \\times 3 \\times 2$"),
                L(
                    "A box has 6 faces, in 3 pairs of equal ones.",
                    "Eine Schachtel hat 6 Flächen, in 3 Paaren gleicher Flächen.",
                ),
                L(
                    "The three different faces: $4 \\cdot 3 = 12$, $4 \\cdot 2 = 8$, $3 \\cdot 2 = 6$.",
                    "Die drei verschiedenen Flächen: $4 \\cdot 3 = 12$, $4 \\cdot 2 = 8$, $3 \\cdot 2 = 6$.",
                ),
                L("Each twice: $O = 2 \\cdot (12 + 8 + 6) = 52$.", "Jede zweimal: $O = 2 \\cdot (12 + 8 + 6) = 52$."),
            ),
        ],
        lab: {
            view: [-1, 13, -1, 11],
            axes: false,
            grid: 0,
            sliders: [
                { name: "a", label: L("length $a$", "Länge $a$"), min: 1, max: 8, step: 1, value: 4 },
                { name: "b", label: L("depth $b$", "Tiefe $b$"), min: 1, max: 6, step: 1, value: 3 },
                { name: "c", label: L("height $c$", "Höhe $c$"), min: 1, max: 6, step: 1, value: 2 },
            ],
            scene: v => {
                const [a, b, c] = [v.a!, v.b!, v.c!];
                const [dx, dy] = [b * 0.6, b * 0.45];
                const items: FigureItem[] = [];
                // Layers of the front face, then the slanted top and side.
                for (let layer = 0; layer < c; layer += 1) items.push(rect(0, layer, a, layer + 1, "cyan"));
                for (let column = 1; column < a; column += 1) items.push(seg([column, 0], [column, c], "cyan"));
                items.push(
                    poly(
                        [
                            [0, c],
                            [a, c],
                            [a + dx, c + dy],
                            [dx, c + dy],
                        ],
                        "lime",
                    ),
                    poly(
                        [
                            [a, 0],
                            [a + dx, dy],
                            [a + dx, c + dy],
                            [a, c],
                        ],
                        "grape",
                    ),
                );
                return {
                    items,
                    readouts: [
                        { label: L("base area", "Grundfläche"), tex: `${a} \\cdot ${b} = ${a * b}`, tone: "lime" },
                        {
                            label: L("volume", "Volumen"),
                            tex: `${a} \\cdot ${b} \\cdot ${c} = ${a * b * c}`,
                            tone: "cyan",
                        },
                        {
                            label: L("surface", "Oberfläche"),
                            tex: `2 \\cdot (${a * b} + ${a * c} + ${b * c}) = ${2 * (a * b + a * c + b * c)}`,
                        },
                    ],
                    note: L(m`${c} layers of ${a * b} cubes each.`, m`${c} Schichten mit je ${a * b} Würfeln.`),
                };
            },
            caption: L(
                "Build a box from unit cubes. The green top shows the base area, the height stacks the layers. Double one edge: the volume doubles. Double all three?",
                "Bau einen Quader aus Einheitswürfeln. Die grüne Deckfläche zeigt die Grundfläche, die Höhe stapelt die Schichten. Verdopple eine Kante: Das Volumen verdoppelt sich. Und wenn du alle drei verdoppelst?",
            ),
        },
        mistakes: [
            L(
                "Confusing volume and surface: volume is what fits **inside** (cm³), surface is the wrapping paper **outside** (cm²).",
                "Volumen und Oberfläche verwechseln: Das Volumen ist, was **hineinpasst** (cm³), die Oberfläche ist das Geschenkpapier **außen** (cm²).",
            ),
            L(
                "Multiplying edges in different units. Convert first: $2$ m $\\cdot$ $50$ cm $\\cdot$ $30$ cm is not $3\\,000$ of anything.",
                "Kanten in verschiedenen Einheiten malnehmen. Erst umrechnen: $2$ m $\\cdot$ $50$ cm $\\cdot$ $30$ cm sind nicht $3\\,000$ von irgendetwas.",
            ),
        ],
        checks: [
            ask(
                L("A cube has edges of 3 cm. Its volume is …", "Ein Würfel hat 3 cm Kantenlänge. Sein Volumen ist …"),
                no(
                    "$9$ cm³",
                    L(
                        "$3 \\cdot 3$ is one face. There are 3 layers of it.",
                        "$3 \\cdot 3$ ist eine Fläche. Davon gibt es 3 Schichten.",
                    ),
                ),
                yes("$27$ cm³", L("$3 \\cdot 3 \\cdot 3$.", "$3 \\cdot 3 \\cdot 3$.")),
                no(
                    "$54$ cm³",
                    L(
                        "54 is the surface: six faces of 9 cm² (and the unit would be cm²).",
                        "54 ist die Oberfläche: sechs Flächen zu 9 cm² (und die Einheit wäre cm²).",
                    ),
                ),
            ),
            ask(
                L("How many litres are $2$ m³?", "Wie viele Liter sind $2$ m³?"),
                no(
                    "$20$",
                    L(
                        "One m³ is a cube of 10 dm edges: $10 \\cdot 10 \\cdot 10$ litres.",
                        "Ein m³ ist ein Würfel mit 10 dm Kantenlänge: $10 \\cdot 10 \\cdot 10$ Liter.",
                    ),
                ),
                no(
                    "$200$",
                    L("The factor for volumes is 1000, not 100.", "Der Faktor bei Volumen ist 1000, nicht 100."),
                ),
                yes(
                    "$2\\,000$",
                    L("$1$ m³ $= 1\\,000$ dm³ $= 1\\,000$ litres.", "$1$ m³ $= 1\\,000$ dm³ $= 1\\,000$ Liter."),
                ),
            ),
        ],
        recap: [
            L(
                "Volume of a box: $V = a \\cdot b \\cdot c$. Every prism: base area times height.",
                "Volumen des Quaders: $V = a \\cdot b \\cdot c$. Jedes Prisma: Grundfläche mal Höhe.",
            ),
            L(
                "Surface: the sum of all faces, for a box $2ab + 2ac + 2bc$.",
                "Oberfläche: die Summe aller Flächen, beim Quader $2ab + 2ac + 2bc$.",
            ),
            L("$1$ litre $= 1$ dm³ $= 1\\,000$ cm³.", "$1$ Liter $= 1$ dm³ $= 1\\,000$ cm³."),
        ],
    },

    "symmetry-transformations": {
        idea: L(
            "Fold a sheet with wet ink and you get a mirror image. Slide a stencil and you get a copy next to it. Turn a wheel and every spoke lands where another was. Reflection, translation and rotation move a figure **without changing it**: same lengths, same angles, same shape. In coordinates each of them is a small rule for what happens to $x$ and $y$.",
            "Falte ein Blatt mit nasser Tinte und du bekommst ein Spiegelbild. Schiebe eine Schablone und du bekommst eine Kopie daneben. Dreh ein Rad und jede Speiche landet dort, wo eine andere war. Spiegelung, Verschiebung und Drehung bewegen eine Figur, **ohne sie zu verändern**: gleiche Längen, gleiche Winkel, gleiche Form. In Koordinaten ist jede davon eine kleine Regel dafür, was mit $x$ und $y$ passiert.",
        ),
        examples: [
            ex(
                L(
                    "Reflect $A(2 \\mid 5)$ in the y-axis, then shift it by $\\binom{-3}{1}$",
                    "Spiegle $A(2 \\mid 5)$ an der y-Achse und verschiebe dann um $\\binom{-3}{1}$",
                ),
                L(
                    "Reflection in the y-axis: left and right swap, so $x$ changes its sign. $A'(-2 \\mid 5)$.",
                    "Spiegelung an der y-Achse: links und rechts tauschen, also wechselt $x$ das Vorzeichen. $A'(-2 \\mid 5)$.",
                ),
                L("The height did not change: $y$ stays 5.", "Die Höhe hat sich nicht geändert: $y$ bleibt 5."),
                L(
                    "Translation: add the vector. $x$: $-2 + (-3) = -5$, $y$: $5 + 1 = 6$.",
                    "Verschiebung: den Vektor addieren. $x$: $-2 + (-3) = -5$, $y$: $5 + 1 = 6$.",
                ),
                L("Result: $A''(-5 \\mid 6)$.", "Ergebnis: $A''(-5 \\mid 6)$."),
            ),
        ],
        lab: {
            view: [-7, 7, -7, 7],
            points: [{ name: "A", at: [4, 2], snap: 1, tone: "gold" }],
            scene: (_, p) => {
                const [x, y] = p.A!;
                const shape = (sx: number, sy: number): Pt[] => [
                    [sx * x, sy * y],
                    [sx * (x - 2), sy * y],
                    [sx * x, sy * (y + 2)],
                ];
                return {
                    items: [
                        poly(shape(1, 1), "gold"),
                        poly(shape(-1, 1), "cyan"),
                        poly(shape(1, -1), "lime"),
                        poly(shape(-1, -1), "coral"),
                        dot([-x, y], "cyan"),
                        dot([x, -y], "lime"),
                        dot([-x, -y], "coral"),
                    ],
                    readouts: [
                        { label: L("original", "Original"), tex: `(${r(x)} \\mid ${r(y)})`, tone: "gold" },
                        { label: L("in the y-axis", "an der y-Achse"), tex: `(${r(-x)} \\mid ${r(y)})`, tone: "cyan" },
                        { label: L("in the x-axis", "an der x-Achse"), tex: `(${r(x)} \\mid ${r(-y)})`, tone: "lime" },
                        { label: L("turned 180°", "um 180° gedreht"), tex: `(${r(-x)} \\mid ${r(-y)})`, tone: "coral" },
                    ],
                };
            },
            caption: L(
                "Drag the orange triangle by its corner $A$. The three images follow: mirrored in the y-axis, mirrored in the x-axis, and turned by 180° about the origin. Watch which signs change.",
                "Zieh das orangefarbene Dreieck an der Ecke $A$. Die drei Bilder folgen: an der y-Achse gespiegelt, an der x-Achse gespiegelt und um 180° um den Ursprung gedreht. Achte darauf, welche Vorzeichen wechseln.",
            ),
        },
        mistakes: [
            L(
                "Changing the wrong coordinate: reflecting in the **y**-axis changes the sign of **x** (left–right flips), reflecting in the **x**-axis changes **y**.",
                "Die falsche Koordinate ändern: Spiegeln an der **y**-Achse ändert das Vorzeichen von **x** (links–rechts kippt), Spiegeln an der **x**-Achse ändert **y**.",
            ),
            L(
                "Treating a reflection like a translation. A mirror image is flipped: clockwise becomes anticlockwise. A shifted or rotated copy is not flipped.",
                "Eine Spiegelung wie eine Verschiebung behandeln. Ein Spiegelbild ist umgeklappt: Aus Uhrzeigersinn wird Gegenuhrzeigersinn. Eine verschobene oder gedrehte Kopie ist nicht umgeklappt.",
            ),
        ],
        checks: [
            ask(
                L(
                    "$P(3 \\mid -4)$ is reflected in the x-axis. Where does it land?",
                    "$P(3 \\mid -4)$ wird an der x-Achse gespiegelt. Wo landet er?",
                ),
                yes(
                    "$(3 \\mid 4)$",
                    L(
                        "Up and down swap: $y$ changes its sign.",
                        "Oben und unten tauschen: $y$ wechselt das Vorzeichen.",
                    ),
                ),
                no(
                    "$(-3 \\mid -4)$",
                    L("That is the reflection in the y-axis.", "Das ist die Spiegelung an der y-Achse."),
                ),
                no(
                    "$(-3 \\mid 4)$",
                    L("That is the half turn about the origin.", "Das ist die halbe Drehung um den Ursprung."),
                ),
            ),
            ask(
                L("Which movement turns a “b” into a “d”?", "Welche Bewegung macht aus einem „b“ ein „d“?"),
                no(
                    L("a translation", "eine Verschiebung"),
                    L("Sliding keeps the letter as it is.", "Schieben lässt den Buchstaben, wie er ist."),
                ),
                yes(
                    L("a reflection in a vertical line", "eine Spiegelung an einer senkrechten Achse"),
                    L(
                        "Left and right swap, exactly what turns b into d.",
                        "Links und rechts tauschen, genau das macht aus b ein d.",
                    ),
                ),
                no(
                    L("a half turn", "eine halbe Drehung"),
                    L("A half turn makes a “q” out of a “b”.", "Eine halbe Drehung macht aus „b“ ein „q“."),
                ),
            ),
        ],
        recap: [
            L(
                "Reflection in the y-axis: $(x \\mid y) \\to (-x \\mid y)$. In the x-axis: $(x \\mid y) \\to (x \\mid -y)$.",
                "Spiegelung an der y-Achse: $(x \\mid y) \\to (-x \\mid y)$. An der x-Achse: $(x \\mid y) \\to (x \\mid -y)$.",
            ),
            L("Translation: add the vector to every point.", "Verschiebung: den Vektor zu jedem Punkt addieren."),
            L(
                "Half turn about the origin: both signs change.",
                "Halbe Drehung um den Ursprung: beide Vorzeichen wechseln.",
            ),
            L(
                "All three keep lengths and angles: the image is congruent.",
                "Alle drei erhalten Längen und Winkel: Das Bild ist deckungsgleich.",
            ),
        ],
    },

    units: {
        idea: L(
            "A number without a unit says nothing: “the table is 120 long” could be a dollhouse or a banquet hall. Units are the measuring sticks, and converting just means swapping one stick for another. The only tricky part is that areas and volumes do not use the length factor: a square with 10 times the side has $10 \\cdot 10$ times the area, a cube $10 \\cdot 10 \\cdot 10$ times the volume.",
            "Eine Zahl ohne Einheit sagt nichts: „Der Tisch ist 120 lang“ kann ein Puppenhaus sein oder ein Festsaal. Einheiten sind die Messlatten, und Umrechnen heißt nur, eine Latte gegen eine andere zu tauschen. Knifflig ist allein, dass Flächen und Volumen nicht den Längenfaktor benutzen: Ein Quadrat mit 10-facher Seite hat $10 \\cdot 10$-mal die Fläche, ein Würfel $10 \\cdot 10 \\cdot 10$-mal das Volumen.",
        ),
        examples: [
            ex(
                L("$2.5$ m² in cm²", "$2.5$ m² in cm²"),
                L("Lengths: $1$ m $= 100$ cm.", "Längen: $1$ m $= 100$ cm."),
                L(
                    "Areas use the factor twice: $1$ m² $= 100 \\cdot 100 = 10\\,000$ cm².",
                    "Flächen benutzen den Faktor zweimal: $1$ m² $= 100 \\cdot 100 = 10\\,000$ cm².",
                ),
                L("$2.5 \\cdot 10\\,000 = 25\\,000$ cm².", "$2.5 \\cdot 10\\,000 = 25\\,000$ cm²."),
                L("Smaller unit, larger number: that fits.", "Kleinere Einheit, größere Zahl: Das passt."),
            ),
            ex(
                L("$200$ minutes in hours and minutes", "$200$ Minuten in Stunden und Minuten"),
                L("Time does not run in tens: $1$ h $= 60$ min.", "Zeit läuft nicht in Zehnern: $1$ h $= 60$ min."),
                L("$200 : 60 = 3$ remainder $20$.", "$200 : 60 = 3$ Rest $20$."),
                L(
                    "$200$ min $= 3$ h $20$ min (not $3.20$ h, and not $2$ h).",
                    "$200$ min $= 3$ h $20$ min (nicht $3.20$ h, und nicht $2$ h).",
                ),
            ),
        ],
        lab: {
            view: [-1, 11, -1, 11],
            sliders: [
                { name: "s", label: L("side length in dm", "Seitenlänge in dm"), min: 1, max: 10, step: 1, value: 3 },
            ],
            scene: v => {
                const s = v.s!;
                return {
                    items: [rect(0, 0, s, s, "cyan"), rect(0, 0, 1, 1, "gold")],
                    readouts: [
                        { label: L("side", "Seite"), tex: `${s}\\text{ dm} = ${s * 10}\\text{ cm}` },
                        {
                            label: L("area", "Fläche"),
                            tex: `${s * s}\\text{ dm}^2 = ${s * s * 100}\\text{ cm}^2`,
                            tone: "cyan",
                        },
                        { label: L("length factor", "Faktor Länge"), tex: "10" },
                        { label: L("area factor", "Faktor Fläche"), tex: "10 \\cdot 10 = 100", tone: "gold" },
                    ],
                };
            },
            caption: L(
                "One grid square is $1$ dm². The orange one alone holds $10 \\cdot 10 = 100$ cm². Grow the square: the side in cm is 10 times the number in dm, the area in cm² is 100 times the number in dm².",
                "Ein Gitterkästchen ist $1$ dm². Das orangefarbene allein fasst $10 \\cdot 10 = 100$ cm². Vergrößere das Quadrat: Die Seite in cm ist das 10-Fache der Zahl in dm, die Fläche in cm² das 100-Fache der Zahl in dm².",
            ),
        },
        mistakes: [
            L(
                "Using the length factor for areas: $1$ m² is not $100$ cm², it is $100 \\cdot 100 = 10\\,000$ cm².",
                "Den Längenfaktor für Flächen nehmen: $1$ m² sind nicht $100$ cm², sondern $100 \\cdot 100 = 10\\,000$ cm².",
            ),
            L(
                "Going the wrong way: to a **smaller** unit the number gets **larger** (multiply), to a larger unit it gets smaller (divide). $3.5$ m $= 350$ cm, not $0.035$ cm.",
                "In die falsche Richtung rechnen: Zur **kleineren** Einheit wird die Zahl **größer** (malnehmen), zur größeren kleiner (teilen). $3.5$ m $= 350$ cm, nicht $0.035$ cm.",
            ),
        ],
        checks: [
            ask(
                L("$4$ dm³ are how many cm³?", "$4$ dm³ sind wie viele cm³?"),
                no("$40$", L("That is the factor for lengths.", "Das ist der Faktor für Längen.")),
                no("$400$", L("That is the factor for areas.", "Das ist der Faktor für Flächen.")),
                yes(
                    "$4\\,000$",
                    L(
                        "Volumes: $10 \\cdot 10 \\cdot 10 = 1\\,000$ per step.",
                        "Volumen: $10 \\cdot 10 \\cdot 10 = 1\\,000$ pro Stufe.",
                    ),
                ),
            ),
            ask(
                L("$90$ minutes are …", "$90$ Minuten sind …"),
                no("$0.9$ h", L("An hour has 60 minutes, not 100.", "Eine Stunde hat 60 Minuten, nicht 100.")),
                yes("$1.5$ h", L("$90 : 60 = 1.5$: one and a half hours.", "$90 : 60 = 1.5$: anderthalb Stunden.")),
                no(
                    "$1.3$ h",
                    L(
                        "1 h 30 min is not $1.3$ h: 30 minutes are half an hour.",
                        "1 h 30 min sind nicht $1.3$ h: 30 Minuten sind eine halbe Stunde.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Lengths: factor 10 per step (mm, cm, dm, m), 1000 from m to km.",
                "Längen: Faktor 10 pro Stufe (mm, cm, dm, m), 1000 von m zu km.",
            ),
            L(
                "Areas: factor 100 per step. Volumes: factor 1000 per step.",
                "Flächen: Faktor 100 pro Stufe. Volumen: Faktor 1000 pro Stufe.",
            ),
            L(
                "Smaller unit, larger number. Time counts in 60s.",
                "Kleinere Einheit, größere Zahl. Zeit zählt in 60ern.",
            ),
        ],
    },
};
