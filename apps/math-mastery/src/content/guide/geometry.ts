import type { FigureItem, Guide } from "../types";
import {
    angleDeg,
    ask,
    br,
    circle,
    dist,
    dot,
    ex,
    fn,
    fr,
    L,
    m,
    no,
    plus,
    poly,
    r,
    rect,
    seg,
    triangleArea,
    txt,
    yes,
} from "./kit";

const RAD = Math.PI / 180;

export const GEOMETRY_GUIDE: Record<string, Guide> = {
    pythagoras: {
        idea: L(
            "A ladder against a wall, the diagonal of a screen, the straight-line distance across a field: each time two lengths meet at a right angle and you want the third, slanted one. You cannot simply add them, the diagonal is a shortcut. But the **areas** add up: the squares on the two short sides together are exactly as large as the square on the long side. This one fact is the bridge between right angles and lengths, and half of geometry rests on it.",
            "Eine Leiter an der Wand, die Diagonale eines Bildschirms, die Luftlinie über ein Feld: Jedes Mal treffen sich zwei Längen im rechten Winkel, und du suchst die dritte, schräge. Einfach addieren geht nicht, die Schräge ist eine Abkürzung. Aber die **Flächen** addieren sich: Die Quadrate über den beiden kurzen Seiten sind zusammen genau so groß wie das Quadrat über der langen. Diese eine Tatsache ist die Brücke zwischen rechten Winkeln und Längen, und die halbe Geometrie ruht auf ihr.",
        ),
        examples: [
            ex(
                L(
                    "A 65-inch TV is 144 cm wide and 81 cm high. Check the diagonal.",
                    "Ein 65-Zoll-Fernseher ist 144 cm breit und 81 cm hoch. Prüfe die Diagonale.",
                ),
                L(
                    "Width and height form a right angle, the diagonal is the hypotenuse.",
                    "Breite und Höhe bilden einen rechten Winkel, die Diagonale ist die Hypotenuse.",
                ),
                L(
                    "$c^2 = 144^2 + 81^2 = 20\\,736 + 6561 = 27\\,297$.",
                    "$c^2 = 144^2 + 81^2 = 20\\,736 + 6561 = 27\\,297$.",
                ),
                L("$c = \\sqrt{27\\,297} \\approx 165.2$ cm.", "$c = \\sqrt{27\\,297} \\approx 165.2$ cm."),
                L("In inches: $165.2 : 2.54 \\approx 65$. Correct.", "In Zoll: $165.2 : 2.54 \\approx 65$. Stimmt."),
            ),
            ex(
                L("Missing leg: hypotenuse 13, one leg 5", "Fehlende Kathete: Hypotenuse 13, eine Kathete 5"),
                L(
                    "Now you subtract: $a^2 = c^2 - b^2 = 169 - 25 = 144$.",
                    "Jetzt wird subtrahiert: $a^2 = c^2 - b^2 = 169 - 25 = 144$.",
                ),
                L("$a = \\sqrt{144} = 12$.", "$a = \\sqrt{144} = 12$."),
                L(
                    "Check: a leg must be shorter than the hypotenuse. $12 < 13$.",
                    "Probe: Eine Kathete muss kürzer sein als die Hypotenuse. $12 < 13$.",
                ),
            ),
        ],
        lab: {
            view: [-7, 13, -7, 13],
            axes: false,
            grid: 1,
            sliders: [
                { name: "a", label: L("leg $a$", "Kathete $a$", "right triangle"), min: 1, max: 6, step: 1, value: 4 },
                { name: "b", label: L("leg $b$", "Kathete $b$", "right triangle"), min: 1, max: 6, step: 1, value: 3 },
            ],
            scene: v => {
                const [a, b] = [v.a!, v.b!];
                const c = Math.hypot(a, b);
                return {
                    items: [
                        rect(0, 0, a, -a, "cyan"),
                        rect(0, 0, -b, b, "gold"),
                        poly(
                            [
                                [a, 0],
                                [0, b],
                                [b, a + b],
                                [a + b, a],
                            ],
                            "lime",
                        ),
                        poly(
                            [
                                [0, 0],
                                [a, 0],
                                [0, b],
                            ],
                            "ink",
                            false,
                        ),
                        txt([a / 2, -a / 2], `a² = ${a * a}`, "cyan"),
                        txt([-b / 2, b / 2], `b² = ${b * b}`, "gold"),
                        txt([(a + b) / 2, (a + b) / 2], `c² = ${a * a + b * b}`, "lime"),
                    ],
                    readouts: [
                        { label: L("squares", "Quadrate"), tex: `${a * a} + ${b * b} = ${a * a + b * b}` },
                        {
                            label: L("hypotenuse", "Hypotenuse"),
                            tex: `c = \\sqrt{${a * a + b * b}} ${Number.isInteger(c) ? "=" : "\\approx"} ${r(c)}`,
                            tone: "lime",
                        },
                        {
                            label: L("the sum, not $c$", "die Summe, nicht $c$"),
                            tex: `a + b = ${a + b}`,
                            tone: "coral",
                        },
                    ],
                    note: Number.isInteger(c)
                        ? L(
                              "A whole-number triple: all three sides are integers.",
                              "Ein ganzzahliges Tripel: Alle drei Seiten sind ganze Zahlen.",
                          )
                        : undefined,
                };
            },
            caption: L(
                "A square stands on each side of the right triangle. Count the grid cells: yellow plus orange always equals green. Find the leg lengths for which $c$ is a whole number.",
                "Über jeder Seite des rechtwinkligen Dreiecks steht ein Quadrat. Zähl die Kästchen: Gelb plus Orange ist immer gleich Grün. Finde Kathetenlängen, bei denen $c$ eine ganze Zahl ist.",
            ),
        },
        mistakes: [
            L(
                "Adding the lengths instead of the squares: $c$ is not $a + b$, and $\\sqrt{a^2 + b^2}$ is not $a + b$ either.",
                "Die Längen statt der Quadrate addieren: $c$ ist nicht $a + b$, und $\\sqrt{a^2 + b^2}$ ist auch nicht $a + b$.",
            ),
            L(
                "Adding when a **leg** is missing. Then you subtract: $a^2 = c^2 - b^2$. The hypotenuse is always the longest side.",
                "Addieren, obwohl eine **Kathete** fehlt. Dann wird subtrahiert: $a^2 = c^2 - b^2$. Die Hypotenuse ist immer die längste Seite.",
            ),
            L(
                "Using the theorem in a triangle without a right angle. It only holds in right triangles; elsewhere you need the law of cosines.",
                "Den Satz in einem Dreieck ohne rechten Winkel anwenden. Er gilt nur in rechtwinkligen Dreiecken; sonst brauchst du den Kosinussatz.",
            ),
        ],
        checks: [
            ask(
                L("Legs 6 and 8. The hypotenuse is …", "Katheten 6 und 8. Die Hypotenuse ist …"),
                no(
                    "$14$",
                    L(
                        "That is $6 + 8$. The squares are added, not the lengths.",
                        "Das ist $6 + 8$. Addiert werden die Quadrate, nicht die Längen.",
                    ),
                ),
                yes("$10$", L("$36 + 64 = 100$, and $\\sqrt{100} = 10$.", "$36 + 64 = 100$, und $\\sqrt{100} = 10$.")),
                no("$100$", L("That is $c^2$. Take the root.", "Das ist $c^2$. Noch die Wurzel ziehen.")),
            ),
            ask(
                L(
                    "Is a triangle with sides 5, 6, 8 right-angled?",
                    "Ist ein Dreieck mit den Seiten 5, 6, 8 rechtwinklig?",
                ),
                no(L("Yes", "Ja"), L("$25 + 36 = 61$, but $8^2 = 64$.", "$25 + 36 = 61$, aber $8^2 = 64$.")),
                yes(L("No", "Nein"), L("$5^2 + 6^2 = 61 \\ne 64 = 8^2$.", "$5^2 + 6^2 = 61 \\ne 64 = 8^2$.")),
            ),
        ],
        recap: [
            L(
                "In a right triangle: $a^2 + b^2 = c^2$, with $c$ opposite the right angle.",
                "Im rechtwinkligen Dreieck: $a^2 + b^2 = c^2$, $c$ liegt dem rechten Winkel gegenüber.",
            ),
            L(
                "Hypotenuse wanted: add the squares. Leg wanted: subtract.",
                "Hypotenuse gesucht: Quadrate addieren. Kathete gesucht: subtrahieren.",
            ),
            L("Do not forget the root at the end.", "Am Ende die Wurzel nicht vergessen."),
        ],
    },

    similarity: {
        idea: L(
            "A map, a model railway, a photo on your phone that you zoom: each is the same shape in a different size. Mathematicians call that **similar**. Everything rests on one number, the scale factor $k$: every length is multiplied by it. With it you can measure things you cannot reach, like the height of a tree from its shadow. But beware: doubling all lengths does not double the area. It quadruples it.",
            "Eine Landkarte, eine Modelleisenbahn, ein Foto auf dem Handy, das du zoomst: jeweils dieselbe Form in anderer Größe. In der Mathematik heißt das **ähnlich**. Alles hängt an einer Zahl, dem Streckfaktor $k$: Jede Länge wird damit malgenommen. So kannst du Dinge messen, an die du nicht herankommst, etwa die Höhe eines Baums aus seinem Schatten. Aber Vorsicht: Alle Längen zu verdoppeln verdoppelt nicht die Fläche. Es vervierfacht sie.",
        ),
        examples: [
            ex(
                L(
                    "A 1.80 m person casts a 2.40 m shadow, a tree a 10 m shadow. How tall is the tree?",
                    "Ein 1,80 m großer Mensch wirft 2,40 m Schatten, ein Baum 10 m Schatten. Wie hoch ist der Baum?",
                ),
                L(
                    "Same sun, same angle: the two triangles (height, shadow) are similar.",
                    "Gleiche Sonne, gleicher Winkel: Die beiden Dreiecke (Höhe, Schatten) sind ähnlich.",
                ),
                L(
                    "Scale factor from the shadows: $k = \\frac{10}{2.4} \\approx 4.17$.",
                    "Streckfaktor aus den Schatten: $k = \\frac{10}{2.4} \\approx 4.17$.",
                ),
                L(
                    "The same factor for the heights: $1.8 \\cdot \\frac{10}{2.4} = 7.5$.",
                    "Derselbe Faktor für die Höhen: $1.8 \\cdot \\frac{10}{2.4} = 7.5$.",
                ),
                L("The tree is 7.5 m tall.", "Der Baum ist 7,5 m hoch."),
            ),
        ],
        lab: {
            view: [-1, 14, -1, 10],
            axes: false,
            grid: 1,
            sliders: [
                { name: "k", label: L("scale factor $k$", "Streckfaktor $k$"), min: 0.5, max: 3, step: 0.5, value: 2 },
            ],
            scene: v => {
                const k = v.k!;
                return {
                    items: [
                        poly(
                            [
                                [0, 0],
                                [4 * k, 0],
                                [k, 3 * k],
                            ],
                            "gold",
                        ),
                        poly(
                            [
                                [0, 0],
                                [4, 0],
                                [1, 3],
                            ],
                            "cyan",
                        ),
                        seg([4, 0], [1, 3], "ink"),
                        txt([2, -0.5], "4", "cyan"),
                        txt([4 * k - 0.4, -0.5], r(4 * k), "gold"),
                        dot([0, 0], "ink", "Z"),
                    ],
                    readouts: [
                        { label: L("lengths", "Längen"), tex: `4 \\cdot ${r(k)} = ${r(4 * k)}`, tone: "gold" },
                        { label: L("area before", "Fläche vorher"), tex: "6", tone: "cyan" },
                        {
                            label: L("area after", "Fläche nachher"),
                            tex: `6 \\cdot ${r(k)}^2 = ${r(6 * k * k)}`,
                            tone: "gold",
                        },
                    ],
                    note:
                        k === 1
                            ? L(
                                  "Factor 1: the copy lies exactly on the original.",
                                  "Faktor 1: Die Kopie liegt genau auf dem Original.",
                              )
                            : k < 1
                              ? L("A factor below 1 shrinks the figure.", "Ein Faktor unter 1 verkleinert die Figur.")
                              : L(
                                    "The area grows much faster than the lengths: with $k^2$.",
                                    "Die Fläche wächst viel schneller als die Längen: mit $k^2$.",
                                ),
                };
            },
            caption: L(
                "The yellow triangle is stretched from $Z$. Its third side and that of the copy are parallel: this is the intercept theorem. Count how many yellow triangles fit into the orange one for $k = 2$ and $k = 3$.",
                "Das gelbe Dreieck wird von $Z$ aus gestreckt. Seine dritte Seite und die der Kopie sind parallel: Das ist der Strahlensatz. Zähl, wie viele gelbe Dreiecke bei $k = 2$ und $k = 3$ in das orangefarbene passen.",
            ),
        },
        mistakes: [
            L(
                "Scaling areas with $k$ instead of $k^2$ (and volumes with $k$ instead of $k^3$). Twice as long means four times the area and eight times the volume.",
                "Flächen mit $k$ statt $k^2$ skalieren (und Volumen mit $k$ statt $k^3$). Doppelt so lang heißt vierfache Fläche und achtfaches Volumen.",
            ),
            L(
                "In the intercept theorem, comparing a **piece** with a **whole** distance. Both distances must be measured from $Z$: $3 + 5$ against 3, not 5 against 3.",
                "Beim Strahlensatz ein **Teilstück** mit einer **ganzen** Strecke vergleichen. Beide Strecken müssen von $Z$ aus gemessen werden: $3 + 5$ zu 3, nicht 5 zu 3.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A photo is enlarged with $k = 3$. Its area becomes …",
                    "Ein Foto wird mit $k = 3$ vergrößert. Seine Fläche wird …",
                ),
                no(
                    L("3 times as large", "3-mal so groß"),
                    L(
                        "Both width and height triple: $3 \\cdot 3$.",
                        "Breite und Höhe verdreifachen sich beide: $3 \\cdot 3$.",
                    ),
                ),
                yes(
                    L("9 times as large", "9-mal so groß"),
                    L("Areas scale with $k^2 = 9$.", "Flächen ändern sich mit $k^2 = 9$."),
                ),
                no(
                    L("6 times as large", "6-mal so groß"),
                    L("$k^2$ is $3 \\cdot 3$, not $3 \\cdot 2$.", "$k^2$ ist $3 \\cdot 3$, nicht $3 \\cdot 2$."),
                ),
            ),
            ask(
                L(
                    "On a 1 : 50 000 map two towns are 4 cm apart. In reality?",
                    "Auf einer Karte 1 : 50 000 liegen zwei Orte 4 cm auseinander. In Wirklichkeit?",
                ),
                yes(
                    "$2$ km",
                    L(
                        "$4 \\cdot 50\\,000 = 200\\,000$ cm $= 2000$ m.",
                        "$4 \\cdot 50\\,000 = 200\\,000$ cm $= 2000$ m.",
                    ),
                ),
                no(
                    "$20$ km",
                    L(
                        "$200\\,000$ cm are $2000$ m, not $20\\,000$ m.",
                        "$200\\,000$ cm sind $2000$ m, nicht $20\\,000$ m.",
                    ),
                ),
                no("$200$ m", L("Check the units: 100 cm in a metre.", "Prüf die Einheiten: 100 cm sind ein Meter.")),
            ),
        ],
        recap: [
            L(
                "Similar: same angles, all lengths times the same factor $k$.",
                "Ähnlich: gleiche Winkel, alle Längen mal denselben Faktor $k$.",
            ),
            L(
                "Lengths scale with $k$, areas with $k^2$, volumes with $k^3$.",
                "Längen ändern sich mit $k$, Flächen mit $k^2$, Volumen mit $k^3$.",
            ),
            L(
                "Intercept theorem: measure both distances from the common point $Z$.",
                "Strahlensatz: beide Strecken vom gemeinsamen Punkt $Z$ aus messen.",
            ),
        ],
    },

    "trig-ratios": {
        idea: L(
            "All right triangles with a 30° angle are similar: large or small, the side opposite the 30° is always exactly half the hypotenuse. So this ratio depends only on the angle, not on the size, and deserves a name: $\\sin 30° = 0.5$. Sine, cosine and tangent are just a table of such ratios for every angle. With it one angle and one side are enough to find the whole triangle, which is how heights of towers and widths of rivers are measured.",
            "Alle rechtwinkligen Dreiecke mit einem 30°-Winkel sind ähnlich: Ob groß oder klein, die Seite gegenüber den 30° ist immer genau halb so lang wie die Hypotenuse. Dieses Verhältnis hängt also nur vom Winkel ab, nicht von der Größe, und verdient einen Namen: $\\sin 30° = 0.5$. Sinus, Kosinus und Tangens sind nur eine Tabelle solcher Verhältnisse für jeden Winkel. Damit reichen ein Winkel und eine Seite, um das ganze Dreieck zu bestimmen, so misst man Turmhöhen und Flussbreiten.",
        ),
        examples: [
            ex(
                L(
                    "From 50 m away you see the top of a tower at an angle of 35° above the horizontal. How tall is the tower?",
                    "Aus 50 m Entfernung siehst du eine Turmspitze unter einem Winkel von 35° zur Waagerechten. Wie hoch ist der Turm?",
                ),
                L(
                    "Seen from the angle: 50 m is the **adjacent** side, the height the **opposite** side.",
                    "Vom Winkel aus gesehen: 50 m ist die **Ankathete**, die Höhe die **Gegenkathete**.",
                ),
                L(
                    "Opposite and adjacent: that is the tangent. $\\tan 35° = \\frac{h}{50}$.",
                    "Gegenkathete und Ankathete: Das ist der Tangens. $\\tan 35° = \\frac{h}{50}$.",
                ),
                L(
                    "$h = 50 \\cdot \\tan 35° \\approx 50 \\cdot 0.7002$.",
                    "$h = 50 \\cdot \\tan 35° \\approx 50 \\cdot 0.7002$.",
                ),
                L("$h \\approx 35$ m. (Calculator in DEG.)", "$h \\approx 35$ m. (Rechner auf DEG.)"),
            ),
        ],
        lab: {
            view: [-1, 12, -1, 11],
            axes: false,
            grid: 0,
            sliders: [
                { name: "w", label: L("angle $\\alpha$", "Winkel $\\alpha$"), min: 10, max: 80, step: 5, value: 35 },
                { name: "h", label: L("hypotenuse", "Hypotenuse"), min: 4, max: 11, step: 1, value: 10 },
            ],
            scene: v => {
                const [w, h] = [v.w!, v.h!];
                const x = h * Math.cos(w * RAD);
                const y = h * Math.sin(w * RAD);
                return {
                    items: [
                        poly(
                            [
                                [0, 0],
                                [x, 0],
                                [x, y],
                            ],
                            "ink",
                            false,
                        ),
                        seg([0, 0], [x, 0], "cyan", false, "A"),
                        seg([x, 0], [x, y], "coral", false, "G"),
                        seg([0, 0], [x, y], "gold", false, "H"),
                        txt([1.1, 0.35], "α", "ink"),
                    ],
                    readouts: [
                        { label: L("opposite", "Gegenkathete"), tex: `G = ${r(y)}`, tone: "coral" },
                        { label: L("adjacent", "Ankathete"), tex: `A = ${r(x)}`, tone: "cyan" },
                        { label: "sin", tex: `\\frac{G}{H} = \\frac{${r(y)}}{${r(h)}} = ${r(Math.sin(w * RAD), 3)}` },
                        { label: "cos", tex: `\\frac{A}{H} = ${r(Math.cos(w * RAD), 3)}` },
                        { label: "tan", tex: `\\frac{G}{A} = ${r(Math.tan(w * RAD), 3)}` },
                    ],
                };
            },
            caption: L(
                "Change the hypotenuse: the triangle grows or shrinks, the sides change, but the three ratios stay the same. Change the angle: now the ratios change. That is why they are functions of the angle alone.",
                "Ändere die Hypotenuse: Das Dreieck wächst oder schrumpft, die Seiten ändern sich, aber die drei Verhältnisse bleiben gleich. Ändere den Winkel: Jetzt ändern sich die Verhältnisse. Deshalb sind sie Funktionen allein des Winkels.",
            ),
        },
        mistakes: [
            L(
                "Naming the sides without looking at the angle. Opposite and adjacent swap when you switch to the other acute angle; only the hypotenuse stays.",
                "Die Seiten benennen, ohne auf den Winkel zu schauen. Gegenkathete und Ankathete tauschen, wenn du zum anderen spitzen Winkel wechselst; nur die Hypotenuse bleibt.",
            ),
            L(
                "Calculator in RAD instead of DEG: $\\sin(30)$ then gives $-0.988$ instead of $0.5$. A sine of an acute angle is always between 0 and 1.",
                "Rechner auf RAD statt DEG: $\\sin(30)$ ergibt dann $-0.988$ statt $0.5$. Der Sinus eines spitzen Winkels liegt immer zwischen 0 und 1.",
            ),
            L(
                "Using $\\sin$ when the angle is wanted. For that you need the inverse: $\\alpha = \\sin^{-1}(0.5)$.",
                "$\\sin$ benutzen, wenn der Winkel gesucht ist. Dafür brauchst du die Umkehrung: $\\alpha = \\sin^{-1}(0.5)$.",
            ),
        ],
        checks: [
            ask(
                L(
                    "You know the angle and the adjacent side and want the hypotenuse. Which ratio?",
                    "Du kennst den Winkel und die Ankathete und suchst die Hypotenuse. Welches Verhältnis?",
                ),
                no("$\\sin$", L("Sine uses the opposite side.", "Der Sinus benutzt die Gegenkathete.")),
                yes(
                    "$\\cos$",
                    L(
                        "$\\cos\\alpha = \\frac{A}{H}$, so $H = \\frac{A}{\\cos\\alpha}$.",
                        "$\\cos\\alpha = \\frac{A}{H}$, also $H = \\frac{A}{\\cos\\alpha}$.",
                    ),
                ),
                no("$\\tan$", L("Tangent has no hypotenuse in it.", "Im Tangens kommt keine Hypotenuse vor.")),
            ),
            ask(
                L(
                    "$\\sin\\alpha = \\frac{3}{5}$ and the hypotenuse is 20. The opposite side is …",
                    "$\\sin\\alpha = \\frac{3}{5}$ und die Hypotenuse ist 20. Die Gegenkathete ist …",
                ),
                yes(
                    "$12$",
                    L(
                        "$G = H \\cdot \\sin\\alpha = 20 \\cdot \\frac{3}{5}$.",
                        "$G = H \\cdot \\sin\\alpha = 20 \\cdot \\frac{3}{5}$.",
                    ),
                ),
                no(
                    "$3$",
                    L(
                        "3 and 5 are only the ratio; the sides are 4 times as long.",
                        "3 und 5 sind nur das Verhältnis; die Seiten sind 4-mal so lang.",
                    ),
                ),
                no(
                    "$33.3$",
                    L(
                        "Multiply by the sine, do not divide: a leg is shorter than the hypotenuse.",
                        "Mit dem Sinus malnehmen, nicht teilen: Eine Kathete ist kürzer als die Hypotenuse.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "sin = opposite / hypotenuse, cos = adjacent / hypotenuse, tan = opposite / adjacent.",
                "sin = Gegenkathete / Hypotenuse, cos = Ankathete / Hypotenuse, tan = Gegenkathete / Ankathete.",
            ),
            L("Name the sides from the angle you are using.", "Benenne die Seiten von dem Winkel aus, den du benutzt."),
            L(
                "Angle wanted: use $\\sin^{-1}$, $\\cos^{-1}$ or $\\tan^{-1}$.",
                "Winkel gesucht: $\\sin^{-1}$, $\\cos^{-1}$ oder $\\tan^{-1}$ nehmen.",
            ),
        ],
    },

    "unit-circle": {
        idea: L(
            "In a right triangle the other two angles stay below 90°. But a wheel turns further: 120°, 270°, several full turns. To give sine and cosine a meaning there, put a point on a circle of radius 1 and let it travel. Its **x-coordinate is the cosine, its y-coordinate the sine** of the angle travelled. For small angles this agrees with the triangle (hypotenuse 1), and it simply keeps working all the way round, with signs showing in which quadrant the point is.",
            "Im rechtwinkligen Dreieck bleiben die beiden anderen Winkel unter 90°. Aber ein Rad dreht sich weiter: 120°, 270°, mehrere volle Umdrehungen. Damit Sinus und Kosinus dort einen Sinn haben, setzt man einen Punkt auf einen Kreis mit Radius 1 und lässt ihn wandern. Seine **x-Koordinate ist der Kosinus, seine y-Koordinate der Sinus** des zurückgelegten Winkels. Für kleine Winkel passt das zum Dreieck (Hypotenuse 1), und es funktioniert einfach rundherum weiter, wobei die Vorzeichen zeigen, in welchem Quadranten der Punkt liegt.",
        ),
        examples: [
            ex(
                L("$\\sin(150°)$ and $\\cos(150°)$ exactly", "$\\sin(150°)$ und $\\cos(150°)$ exakt"),
                L(
                    "150° lies in the second quadrant: left of the y-axis, above the x-axis.",
                    "150° liegt im zweiten Quadranten: links von der y-Achse, über der x-Achse.",
                ),
                L(
                    "It is 30° short of 180°, so the point is the mirror image of the 30° point.",
                    "Es fehlen 30° bis 180°, der Punkt ist also das Spiegelbild des 30°-Punkts.",
                ),
                L(
                    "Same height: $\\sin(150°) = \\sin(30°) = \\frac{1}{2}$.",
                    "Gleiche Höhe: $\\sin(150°) = \\sin(30°) = \\frac{1}{2}$.",
                ),
                L(
                    "Mirrored to the left: $\\cos(150°) = -\\cos(30°) = -\\frac{\\sqrt{3}}{2}$.",
                    "Nach links gespiegelt: $\\cos(150°) = -\\cos(30°) = -\\frac{\\sqrt{3}}{2}$.",
                ),
            ),
        ],
        lab: {
            view: [-1.6, 1.6, -1.6, 1.6],
            grid: 0.5,
            sliders: [
                {
                    name: "w",
                    label: L("angle $\\alpha$ in degrees", "Winkel $\\alpha$ in Grad"),
                    min: 0,
                    max: 360,
                    step: 15,
                    value: 60,
                },
            ],
            scene: v => {
                const w = v.w!;
                const x = Math.cos(w * RAD);
                const y = Math.sin(w * RAD);
                const quadrant =
                    x > 1e-9 && y > 1e-9
                        ? 1
                        : x < -1e-9 && y > 1e-9
                          ? 2
                          : x < -1e-9 && y < -1e-9
                            ? 3
                            : x > 1e-9 && y < -1e-9
                              ? 4
                              : 0;
                const names = ["", "I", "II", "III", "IV"];
                return {
                    items: [
                        circle([0, 0], 1, "ink"),
                        seg([0, 0], [x, y], "gold"),
                        seg([0, 0], [x, 0], "cyan", false, "cos"),
                        seg([x, 0], [x, y], "coral", false, "sin"),
                        dot([x, y], "gold", "P"),
                    ],
                    readouts: [
                        {
                            label: L("radians", "Bogenmaß"),
                            tex: w === 0 ? "0" : `${fr(w, 180)}\\pi`.replace(/^1\\pi$/, "\\pi"),
                        },
                        { label: "cos", tex: r(x, 3), tone: "cyan" },
                        { label: "sin", tex: r(y, 3), tone: "coral" },
                    ],
                    note: quadrant
                        ? L(m`Quadrant ${names[quadrant]!}.`, m`Quadrant ${names[quadrant]!}.`)
                        : L(
                              "The point lies on an axis: one of the two values is 0, the other 1 or −1.",
                              "Der Punkt liegt auf einer Achse: Einer der beiden Werte ist 0, der andere 1 oder −1.",
                          ),
                };
            },
            caption: L(
                "The point $P$ travels around the circle of radius 1. The yellow segment is its x-coordinate ($\\cos$), the red one its y-coordinate ($\\sin$). Watch where each becomes negative.",
                "Der Punkt $P$ wandert auf dem Kreis mit Radius 1. Die gelbe Strecke ist seine x-Koordinate ($\\cos$), die rote seine y-Koordinate ($\\sin$). Beobachte, wo welche negativ wird.",
            ),
        },
        mistakes: [
            L(
                "Swapping the coordinates: the point is $(\\cos\\alpha \\mid \\sin\\alpha)$. Cosine is across (x), sine is up (y).",
                "Die Koordinaten vertauschen: Der Punkt ist $(\\cos\\alpha \\mid \\sin\\alpha)$. Kosinus ist quer (x), Sinus ist hoch (y).",
            ),
            L(
                "Converting with the fraction upside down. Degrees to radians: times $\\frac{\\pi}{180}$. Test with 180°, which must give $\\pi$.",
                "Mit dem Bruch verkehrt herum umrechnen. Grad in Bogenmaß: mal $\\frac{\\pi}{180}$. Teste mit 180°, das muss $\\pi$ ergeben.",
            ),
        ],
        checks: [
            ask(
                L(
                    "In which quadrant are sine **and** cosine negative?",
                    "In welchem Quadranten sind Sinus **und** Kosinus negativ?",
                ),
                no(
                    "II",
                    L(
                        "There the point is left (cos negative) but above (sin positive).",
                        "Dort liegt der Punkt links (cos negativ), aber oben (sin positiv).",
                    ),
                ),
                yes(
                    "III",
                    L("Left and below: both coordinates negative.", "Links und unten: beide Koordinaten negativ."),
                ),
                no(
                    "IV",
                    L(
                        "There the point is right (cos positive) and below.",
                        "Dort liegt der Punkt rechts (cos positiv) und unten.",
                    ),
                ),
            ),
            ask(
                L("$90°$ in radians?", "$90°$ im Bogenmaß?"),
                yes(
                    "$\\frac{\\pi}{2}$",
                    L("A quarter of the full turn $2\\pi$.", "Ein Viertel der vollen Umdrehung $2\\pi$."),
                ),
                no("$\\frac{\\pi}{4}$", L("That is 45°.", "Das sind 45°.")),
                no("$2\\pi$", L("That is the full circle, 360°.", "Das ist der volle Kreis, 360°.")),
            ),
        ],
        recap: [
            L(
                "On the unit circle the point for $\\alpha$ is $(\\cos\\alpha \\mid \\sin\\alpha)$.",
                "Auf dem Einheitskreis ist der Punkt zu $\\alpha$ gleich $(\\cos\\alpha \\mid \\sin\\alpha)$.",
            ),
            L(
                "$360° = 2\\pi$. Degrees to radians: times $\\frac{\\pi}{180}$.",
                "$360° = 2\\pi$. Grad in Bogenmaß: mal $\\frac{\\pi}{180}$.",
            ),
            L(
                "The quadrant gives the signs; the mirrored acute angle gives the value.",
                "Der Quadrant liefert die Vorzeichen, der gespiegelte spitze Winkel den Wert.",
            ),
        ],
    },

    "sine-cosine-law": {
        idea: L(
            "Most triangles in the world have no right angle: a plot of land, the triangle between two ships and a lighthouse. Surveyors still need their sides and angles. Two tools are enough. The **law of sines** says: a large angle faces a long side, in a fixed ratio. The **law of cosines** is Pythagoras with a correction term for angles that are not 90°. Which one you take depends only on what you are given.",
            "Die meisten Dreiecke der Welt haben keinen rechten Winkel: ein Grundstück, das Dreieck zwischen zwei Schiffen und einem Leuchtturm. Vermesser brauchen ihre Seiten und Winkel trotzdem. Zwei Werkzeuge genügen. Der **Sinussatz** sagt: Einem großen Winkel liegt eine lange Seite gegenüber, in festem Verhältnis. Der **Kosinussatz** ist der Pythagoras mit einem Korrekturterm für Winkel, die nicht 90° sind. Welchen du nimmst, hängt nur davon ab, was gegeben ist.",
        ),
        examples: [
            ex(
                L(
                    "$a = 7$, $b = 5$, $\\gamma = 60°$. Find $c$.",
                    "$a = 7$, $b = 5$, $\\gamma = 60°$. Gesucht ist $c$.",
                ),
                L(
                    "Two sides and the angle **between** them: law of cosines.",
                    "Zwei Seiten und der Winkel **dazwischen**: Kosinussatz.",
                ),
                L(
                    "$c^2 = 7^2 + 5^2 - 2 \\cdot 7 \\cdot 5 \\cdot \\cos 60°$.",
                    "$c^2 = 7^2 + 5^2 - 2 \\cdot 7 \\cdot 5 \\cdot \\cos 60°$.",
                ),
                L("$c^2 = 49 + 25 - 70 \\cdot 0.5 = 39$.", "$c^2 = 49 + 25 - 70 \\cdot 0.5 = 39$."),
                L("$c = \\sqrt{39} \\approx 6.24$.", "$c = \\sqrt{39} \\approx 6.24$."),
            ),
            ex(
                L(
                    "$a = 8$, $\\alpha = 40°$, $\\beta = 75°$. Find $b$.",
                    "$a = 8$, $\\alpha = 40°$, $\\beta = 75°$. Gesucht ist $b$.",
                ),
                L(
                    "A side and its opposite angle are known: law of sines.",
                    "Eine Seite und ihr Gegenwinkel sind bekannt: Sinussatz.",
                ),
                L("$\\frac{b}{\\sin 75°} = \\frac{8}{\\sin 40°}$.", "$\\frac{b}{\\sin 75°} = \\frac{8}{\\sin 40°}$."),
                L(
                    "$b = 8 \\cdot \\frac{\\sin 75°}{\\sin 40°} \\approx 12.02$.",
                    "$b = 8 \\cdot \\frac{\\sin 75°}{\\sin 40°} \\approx 12.02$.",
                ),
            ),
        ],
        lab: {
            view: [-7, 7, -5, 7],
            axes: false,
            points: [
                { name: "A", at: [-4, -2], snap: 1, tone: "cyan" },
                { name: "B", at: [4, -2], snap: 1, tone: "gold" },
                { name: "C", at: [1, 4], snap: 1, tone: "coral" },
            ],
            scene: (_, p) => {
                const [A, B, C] = [p.A!, p.B!, p.C!];
                const items: FigureItem[] = [poly([A, B, C], "lime", true, ["A", "B", "C"])];
                if (triangleArea(A, B, C) === 0) {
                    return {
                        items,
                        note: L(
                            "The three points lie on one line: no triangle.",
                            "Die drei Punkte liegen auf einer Geraden: kein Dreieck.",
                        ),
                    };
                }
                const [a, b, c] = [dist(B, C), dist(A, C), dist(A, B)];
                const [al, be, ga] = [angleDeg(A, B, C), angleDeg(B, A, C), angleDeg(C, A, B)];
                return {
                    items,
                    readouts: [
                        {
                            label: "a",
                            tex: `\\frac{${r(a)}}{\\sin ${r(al, 1)}°} = ${r(a / Math.sin(al * RAD))}`,
                            tone: "cyan",
                        },
                        {
                            label: "b",
                            tex: `\\frac{${r(b)}}{\\sin ${r(be, 1)}°} = ${r(b / Math.sin(be * RAD))}`,
                            tone: "gold",
                        },
                        {
                            label: "c",
                            tex: `\\frac{${r(c)}}{\\sin ${r(ga, 1)}°} = ${r(c / Math.sin(ga * RAD))}`,
                            tone: "coral",
                        },
                        {
                            label: L("law of cosines", "Kosinussatz"),
                            tex: `c^2 = ${r(a * a)} + ${r(b * b)} ${plus(-2 * a * b * Math.cos(ga * RAD))} = ${r(c * c)}`,
                        },
                    ],
                    note:
                        Math.abs(ga - 90) < 1e-6
                            ? L(
                                  "Right angle at $C$: the correction term is 0 and Pythagoras remains.",
                                  "Rechter Winkel bei $C$: Der Korrekturterm ist 0, übrig bleibt der Pythagoras.",
                              )
                            : ga > 90
                              ? L(
                                    "Obtuse angle at $C$: the cosine is negative, so $c^2$ is larger than $a^2 + b^2$.",
                                    "Stumpfer Winkel bei $C$: Der Kosinus ist negativ, also ist $c^2$ größer als $a^2 + b^2$.",
                                )
                              : L(
                                    "Acute angle at $C$: $c^2$ is smaller than $a^2 + b^2$.",
                                    "Spitzer Winkel bei $C$: $c^2$ ist kleiner als $a^2 + b^2$.",
                                ),
                };
            },
            caption: L(
                "Drag the corners. The three ratios side over sine of the opposite angle are always equal: that is the law of sines. Below, the law of cosines for the side $c$ opposite $C$.",
                "Zieh an den Ecken. Die drei Verhältnisse Seite durch Sinus des Gegenwinkels sind immer gleich: Das ist der Sinussatz. Darunter der Kosinussatz für die Seite $c$ gegenüber von $C$.",
            ),
        },
        mistakes: [
            L(
                "Pairing a side with the wrong angle. In both laws side $a$ belongs to the **opposite** angle $\\alpha$.",
                "Eine Seite mit dem falschen Winkel paaren. In beiden Sätzen gehört die Seite $a$ zum **gegenüberliegenden** Winkel $\\alpha$.",
            ),
            L(
                "Law of cosines with an angle that is not between the two sides: in $c^2 = a^2 + b^2 - 2ab\\cos\\gamma$ the angle $\\gamma$ lies between $a$ and $b$.",
                "Kosinussatz mit einem Winkel, der nicht zwischen den beiden Seiten liegt: In $c^2 = a^2 + b^2 - 2ab\\cos\\gamma$ liegt $\\gamma$ zwischen $a$ und $b$.",
            ),
            L(
                "Calculating $(a^2 + b^2 - 2ab) \\cdot \\cos\\gamma$. Only the product $2ab$ is multiplied by the cosine.",
                "$(a^2 + b^2 - 2ab) \\cdot \\cos\\gamma$ rechnen. Nur das Produkt $2ab$ wird mit dem Kosinus malgenommen.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Given: all three sides. Wanted: an angle. Which law?",
                    "Gegeben: alle drei Seiten. Gesucht: ein Winkel. Welcher Satz?",
                ),
                yes(
                    L("law of cosines", "Kosinussatz"),
                    L(
                        "Solve it for $\\cos\\gamma$. The law of sines needs at least one angle.",
                        "Nach $\\cos\\gamma$ auflösen. Der Sinussatz braucht mindestens einen Winkel.",
                    ),
                ),
                no(
                    L("law of sines", "Sinussatz"),
                    L(
                        "Without any angle there is no complete pair of side and opposite angle.",
                        "Ohne Winkel gibt es kein vollständiges Paar aus Seite und Gegenwinkel.",
                    ),
                ),
                no(
                    L("Pythagoras", "Pythagoras"),
                    L(
                        "Only if the triangle happens to be right-angled.",
                        "Nur wenn das Dreieck zufällig rechtwinklig ist.",
                    ),
                ),
            ),
            ask(
                L(
                    "In a triangle $\\alpha = 30°$ faces $a = 5$. How long is the side facing $\\beta = 90°$?",
                    "In einem Dreieck liegt $\\alpha = 30°$ der Seite $a = 5$ gegenüber. Wie lang ist die Seite gegenüber von $\\beta = 90°$?",
                ),
                yes(
                    "$10$",
                    L(
                        "$b = a \\cdot \\frac{\\sin 90°}{\\sin 30°} = 5 \\cdot \\frac{1}{0.5}$.",
                        "$b = a \\cdot \\frac{\\sin 90°}{\\sin 30°} = 5 \\cdot \\frac{1}{0.5}$.",
                    ),
                ),
                no(
                    "$15$",
                    L(
                        "Sides are not proportional to the angles, but to their sines.",
                        "Seiten sind nicht proportional zu den Winkeln, sondern zu deren Sinus.",
                    ),
                ),
                no(
                    "$2.5$",
                    L(
                        "The larger angle faces the longer side.",
                        "Dem größeren Winkel liegt die längere Seite gegenüber.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Law of sines: $\\frac{a}{\\sin\\alpha} = \\frac{b}{\\sin\\beta}$. Needs a side with its opposite angle.",
                "Sinussatz: $\\frac{a}{\\sin\\alpha} = \\frac{b}{\\sin\\beta}$. Braucht eine Seite mit ihrem Gegenwinkel.",
            ),
            L(
                "Law of cosines: $c^2 = a^2 + b^2 - 2ab\\cos\\gamma$. For two sides and the angle between, or three sides.",
                "Kosinussatz: $c^2 = a^2 + b^2 - 2ab\\cos\\gamma$. Für zwei Seiten und den Winkel dazwischen oder drei Seiten.",
            ),
            L("The longest side faces the largest angle.", "Die längste Seite liegt dem größten Winkel gegenüber."),
        ],
    },

    "trig-functions": {
        idea: L(
            "Sit on a Ferris wheel and note your height every second: up, down, up, down, always the same pattern. Drawn over time this is a wave, the sine curve. Everything that repeats in a regular way, sound, alternating current, tides, daylight over the year, can be described with such waves. Three numbers do it: how high the wave swings (amplitude), how long one round takes (period) and where its middle line lies.",
            "Setz dich in ein Riesenrad und notiere jede Sekunde deine Höhe: hoch, runter, hoch, runter, immer dasselbe Muster. Über der Zeit gezeichnet ist das eine Welle, die Sinuskurve. Alles, was sich regelmäßig wiederholt, Schall, Wechselstrom, Gezeiten, Tageslicht übers Jahr, lässt sich mit solchen Wellen beschreiben. Drei Zahlen genügen: wie hoch die Welle ausschlägt (Amplitude), wie lange eine Runde dauert (Periode) und wo ihre Mittellinie liegt.",
        ),
        examples: [
            ex(
                L("What does $f(x) = 3\\sin(2x) + 1$ look like?", "Wie sieht $f(x) = 3\\sin(2x) + 1$ aus?"),
                L(
                    "Amplitude 3: the wave swings 3 up and 3 down from its middle.",
                    "Amplitude 3: Die Welle schlägt von der Mitte aus 3 nach oben und 3 nach unten aus.",
                ),
                L(
                    "Middle line $y = 1$: largest value $1 + 3 = 4$, smallest $1 - 3 = -2$.",
                    "Mittellinie $y = 1$: größter Wert $1 + 3 = 4$, kleinster $1 - 3 = -2$.",
                ),
                L(
                    "Period: $p = \\frac{2\\pi}{2} = \\pi$. The wave runs twice as fast.",
                    "Periode: $p = \\frac{2\\pi}{2} = \\pi$. Die Welle läuft doppelt so schnell.",
                ),
            ),
        ],
        lab: {
            view: [-4, 7, -2.2, 2.2],
            grid: 1,
            sliders: [
                { name: "w", label: L("angle in degrees", "Winkel in Grad"), min: 0, max: 360, step: 15, value: 60 },
            ],
            scene: v => {
                const w = v.w!;
                const x = w * RAD;
                const [cx, cy] = [-2.5 + Math.cos(x), Math.sin(x)];
                return {
                    items: [
                        circle([-2.5, 0], 1, "ink"),
                        seg([-2.5, 0], [cx, cy], "gold"),
                        dot([cx, cy], "gold"),
                        fn("sin(x)", "ink", true, [0, 6.2832]),
                        fn("sin(x)", "cyan", false, [0, Math.max(0.001, x)]),
                        seg([cx, cy], [x, cy], "coral", true),
                        dot([x, cy], "coral"),
                    ],
                    readouts: [
                        { label: L("angle", "Winkel"), tex: `${w}° = ${r(x)}` },
                        { label: L("height", "Höhe"), tex: `\\sin(${w}°) = ${r(Math.sin(x), 3)}`, tone: "coral" },
                    ],
                    note:
                        w === 360
                            ? L(
                                  "One full turn: the wave has completed one period, $2\\pi \\approx 6.28$.",
                                  "Eine volle Umdrehung: Die Welle hat eine Periode vollendet, $2\\pi \\approx 6.28$.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "On the left a point runs round the unit circle. Its height is carried over to the right, above the angle travelled (in radians). The trace is the sine curve.",
                "Links läuft ein Punkt um den Einheitskreis. Seine Höhe wird nach rechts übertragen, über den zurückgelegten Winkel (im Bogenmaß). Die Spur ist die Sinuskurve.",
            ),
        },
        mistakes: [
            L(
                "Taking $b$ itself for the period. In $\\sin(bx)$ a larger $b$ makes the period **shorter**: $p = \\frac{2\\pi}{b}$.",
                "$b$ selbst für die Periode halten. In $\\sin(bx)$ macht ein größeres $b$ die Periode **kürzer**: $p = \\frac{2\\pi}{b}$.",
            ),
            L(
                "Forgetting the middle line for the largest value: $2\\sin(x) - 5$ has the maximum $-5 + 2 = -3$, not 2.",
                "Beim größten Wert die Mittellinie vergessen: $2\\sin(x) - 5$ hat das Maximum $-5 + 2 = -3$, nicht 2.",
            ),
        ],
        checks: [
            ask(
                L("Period of $f(x) = \\sin(4x)$?", "Periode von $f(x) = \\sin(4x)$?"),
                no(
                    "$4$",
                    L("4 is how many waves fit into $2\\pi$.", "4 ist die Zahl der Wellen, die in $2\\pi$ passen."),
                ),
                yes("$\\frac{\\pi}{2}$", L("$\\frac{2\\pi}{4}$.", "$\\frac{2\\pi}{4}$.")),
                no("$8\\pi$", L("A larger $b$ shortens the period.", "Ein größeres $b$ verkürzt die Periode.")),
            ),
            ask(
                L("Smallest value of $f(x) = 4\\cos(x) + 1$?", "Kleinster Wert von $f(x) = 4\\cos(x) + 1$?"),
                yes("$-3$", L("Middle 1, minus the amplitude 4.", "Mitte 1, minus die Amplitude 4.")),
                no("$-4$", L("The middle line is shifted up by 1.", "Die Mittellinie ist um 1 nach oben verschoben.")),
                no("$1$", L("That is the middle line.", "Das ist die Mittellinie.")),
            ),
        ],
        recap: [
            L(
                "$f(x) = a\\sin(bx) + d$: amplitude $|a|$, period $\\frac{2\\pi}{b}$, middle line $y = d$.",
                "$f(x) = a\\sin(bx) + d$: Amplitude $|a|$, Periode $\\frac{2\\pi}{b}$, Mittellinie $y = d$.",
            ),
            L("Values lie between $d - |a|$ and $d + |a|$.", "Die Werte liegen zwischen $d - |a|$ und $d + |a|$."),
            L(
                "The cosine is the sine shifted by $\\frac{\\pi}{2}$ to the left.",
                "Der Kosinus ist der um $\\frac{\\pi}{2}$ nach links verschobene Sinus.",
            ),
        ],
    },

    solids: {
        idea: L(
            "A tin can, an ice-cream cone, a football: round solids are everywhere, and their formulas look harder than they are. A cylinder is a stack of equal circles: base area times height, exactly like a box. A cone with the same base and height holds precisely **one third** of it; you can test that by pouring water. And the sphere fits a famous pattern Archimedes was so proud of that he wanted it on his tombstone.",
            "Eine Konservendose, eine Eiswaffel, ein Fußball: Runde Körper sind überall, und ihre Formeln sehen schwerer aus, als sie sind. Ein Zylinder ist ein Stapel gleicher Kreise: Grundfläche mal Höhe, genau wie bei einer Schachtel. Ein Kegel mit gleicher Grundfläche und Höhe fasst genau **ein Drittel** davon; das kannst du durch Umgießen von Wasser prüfen. Und die Kugel passt in ein berühmtes Muster, auf das Archimedes so stolz war, dass er es auf seinem Grabstein haben wollte.",
        ),
        examples: [
            ex(
                L(
                    "How much ice cream fits in a cone with $r = 3$ cm, $h = 12$ cm, plus half a scoop of the same radius on top?",
                    "Wie viel Eis passt in eine Waffel mit $r = 3$ cm, $h = 12$ cm, plus eine halbe Kugel mit demselben Radius obendrauf?",
                ),
                L(
                    "Cone: $V = \\frac{1}{3}\\pi r^2 h = \\frac{1}{3}\\pi \\cdot 9 \\cdot 12 = 36\\pi$.",
                    "Kegel: $V = \\frac{1}{3}\\pi r^2 h = \\frac{1}{3}\\pi \\cdot 9 \\cdot 12 = 36\\pi$.",
                ),
                L(
                    "Half sphere: $\\frac{1}{2} \\cdot \\frac{4}{3}\\pi r^3 = \\frac{2}{3}\\pi \\cdot 27 = 18\\pi$.",
                    "Halbkugel: $\\frac{1}{2} \\cdot \\frac{4}{3}\\pi r^3 = \\frac{2}{3}\\pi \\cdot 27 = 18\\pi$.",
                ),
                L(
                    "Together $54\\pi \\approx 169.6$ cm³, about 170 ml.",
                    "Zusammen $54\\pi \\approx 169.6$ cm³, etwa 170 ml.",
                ),
            ),
        ],
        lab: {
            view: [-1, 19, -1, 11],
            axes: false,
            grid: 0,
            sliders: [
                { name: "r", label: L("radius $r$", "Radius $r$"), min: 1, max: 3, step: 0.5, value: 2 },
                { name: "h", label: L("height $h$", "Höhe $h$"), min: 1, max: 9, step: 1, value: 4 },
            ],
            scene: v => {
                const [rad, h] = [v.r!, v.h!];
                const cyl = rad * rad * h;
                const cone = cyl / 3;
                const sphere = (4 / 3) * rad ** 3;
                return {
                    items: [
                        rect(0, 0, 2 * rad, h, "cyan"),
                        txt([rad, -0.6], "①", "cyan"),
                        poly(
                            [
                                [6.5, 0],
                                [6.5 + 2 * rad, 0],
                                [6.5 + rad, h],
                            ],
                            "gold",
                        ),
                        txt([6.5 + rad, -0.6], "②", "gold"),
                        circle([13 + rad, rad], rad, "coral", true),
                        txt([13 + rad, -0.6], "③", "coral"),
                    ],
                    readouts: [
                        {
                            label: L("① cylinder", "① Zylinder"),
                            tex: `\\pi \\cdot ${r(rad)}^2 \\cdot ${h} = ${r(cyl)}\\pi`,
                            tone: "cyan",
                        },
                        {
                            label: L("② cone", "② Kegel"),
                            tex: `\\tfrac{1}{3} \\cdot ${r(cyl)}\\pi = ${r(cone)}\\pi`,
                            tone: "gold",
                        },
                        {
                            label: L("③ sphere", "③ Kugel"),
                            tex: `\\tfrac{4}{3}\\pi \\cdot ${r(rad)}^3 = ${r(sphere)}\\pi`,
                            tone: "coral",
                        },
                    ],
                    note:
                        h === 2 * rad
                            ? L(
                                  "Height = diameter: the volumes of cone, sphere and cylinder are in the ratio 1 : 2 : 3. That is Archimedes' discovery.",
                                  "Höhe = Durchmesser: Die Volumen von Kegel, Kugel und Zylinder stehen im Verhältnis 1 : 2 : 3. Das ist die Entdeckung des Archimedes.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "The three solids seen from the side, with the same radius. The cone always has a third of the cylinder. Set the height to twice the radius, so the sphere just fits into the cylinder, and compare the three volumes.",
                "Die drei Körper von der Seite, mit gleichem Radius. Der Kegel hat immer ein Drittel des Zylinders. Stell die Höhe auf den doppelten Radius, sodass die Kugel genau in den Zylinder passt, und vergleiche die drei Volumen.",
            ),
        },
        mistakes: [
            L(
                "Using the diameter as the radius. With $d = 10$ cm the formulas need $r = 5$ cm; the error is a factor 4 in the area and 8 in the sphere volume.",
                "Den Durchmesser als Radius einsetzen. Bei $d = 10$ cm brauchen die Formeln $r = 5$ cm; der Fehler ist Faktor 4 bei der Fläche und 8 beim Kugelvolumen.",
            ),
            L(
                "Forgetting the $\\frac{1}{3}$ for pointed solids (cone, pyramid).",
                "Das $\\frac{1}{3}$ bei spitzen Körpern (Kegel, Pyramide) vergessen.",
            ),
            L(
                "Mixing up the sphere formulas: volume has $r^3$ (cm³), surface has $r^2$ (cm²). The units tell you which is which.",
                "Die Kugelformeln verwechseln: Das Volumen hat $r^3$ (cm³), die Oberfläche $r^2$ (cm²). Die Einheiten verraten, was was ist.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A cylinder holds 600 ml. A cone with the same base and height holds …",
                    "Ein Zylinder fasst 600 ml. Ein Kegel mit gleicher Grundfläche und Höhe fasst …",
                ),
                no("$300$ ml", L("It is a third, not a half.", "Es ist ein Drittel, nicht die Hälfte.")),
                yes("$200$ ml", L("$\\frac{1}{3} \\cdot 600$.", "$\\frac{1}{3} \\cdot 600$.")),
                no(
                    "$1800$ ml",
                    L(
                        "The cone fits inside the cylinder, so it holds less.",
                        "Der Kegel passt in den Zylinder, also fasst er weniger.",
                    ),
                ),
            ),
            ask(
                L(
                    "The radius of a sphere doubles. Its volume becomes …",
                    "Der Radius einer Kugel verdoppelt sich. Ihr Volumen wird …",
                ),
                no(
                    L("2 times as large", "2-mal so groß"),
                    L("Volume depends on $r^3$.", "Das Volumen hängt von $r^3$ ab."),
                ),
                no(
                    L("4 times as large", "4-mal so groß"),
                    L("That is the surface ($r^2$).", "Das gilt für die Oberfläche ($r^2$)."),
                ),
                yes(L("8 times as large", "8-mal so groß"), L("$2^3 = 8$.", "$2^3 = 8$.")),
            ),
        ],
        recap: [
            L("Cylinder and prism: base area times height.", "Zylinder und Prisma: Grundfläche mal Höhe."),
            L("Cone and pyramid: one third of that.", "Kegel und Pyramide: ein Drittel davon."),
            L(
                "Sphere: $V = \\frac{4}{3}\\pi r^3$, $O = 4\\pi r^2$.",
                "Kugel: $V = \\frac{4}{3}\\pi r^3$, $O = 4\\pi r^2$.",
            ),
        ],
    },

    "distance-midpoint": {
        idea: L(
            "With coordinates, geometry turns into arithmetic. How far apart are two points? Walk from one to the other, first sideways, then up: those two steps are the legs of a right triangle, and the direct distance is its hypotenuse. So the distance formula is nothing new, it is Pythagoras wearing coordinates. And a circle is simply all points with the same distance from a centre, which gives its equation straight away.",
            "Mit Koordinaten wird Geometrie zu Rechnen. Wie weit liegen zwei Punkte auseinander? Geh von einem zum anderen, erst seitwärts, dann nach oben: Diese zwei Schritte sind die Katheten eines rechtwinkligen Dreiecks, und der direkte Abstand ist seine Hypotenuse. Die Abstandsformel ist also nichts Neues, sie ist der Pythagoras in Koordinaten. Und ein Kreis ist einfach die Menge aller Punkte mit demselben Abstand von einem Mittelpunkt, daraus folgt seine Gleichung sofort.",
        ),
        examples: [
            ex(
                L(
                    "Circle with diameter from $A(-2 \\mid 1)$ to $B(4 \\mid 9)$",
                    "Kreis mit Durchmesser von $A(-2 \\mid 1)$ bis $B(4 \\mid 9)$",
                ),
                L(
                    "Centre = midpoint: $M\\left(\\frac{-2 + 4}{2} \\mid \\frac{1 + 9}{2}\\right) = (1 \\mid 5)$.",
                    "Mittelpunkt: $M\\left(\\frac{-2 + 4}{2} \\mid \\frac{1 + 9}{2}\\right) = (1 \\mid 5)$.",
                ),
                L(
                    "Diameter: $d = \\sqrt{6^2 + 8^2} = \\sqrt{100} = 10$.",
                    "Durchmesser: $d = \\sqrt{6^2 + 8^2} = \\sqrt{100} = 10$.",
                ),
                L("Radius 5, so $r^2 = 25$.", "Radius 5, also $r^2 = 25$."),
                L("Equation: $(x - 1)^2 + (y - 5)^2 = 25$.", "Gleichung: $(x - 1)^2 + (y - 5)^2 = 25$."),
            ),
        ],
        lab: {
            view: [-8, 8, -8, 8],
            points: [
                { name: "A", at: [-3, -2], snap: 1, tone: "cyan" },
                { name: "B", at: [3, 2], snap: 1, tone: "gold" },
            ],
            scene: (_, p) => {
                const [A, B] = [p.A!, p.B!];
                const [dx, dy] = [B[0] - A[0], B[1] - A[1]];
                const d = Math.hypot(dx, dy);
                const M: [number, number] = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
                return {
                    items: [
                        circle(M, d / 2, "grape"),
                        seg(A, [B[0], A[1]], "ink", true),
                        seg([B[0], A[1]], B, "ink", true),
                        seg(A, B, "lime"),
                        dot(M, "coral", "M"),
                    ],
                    readouts: [
                        {
                            label: L("steps", "Schritte", "differences in x and y"),
                            tex: `\\Delta x = ${r(dx)},\\ \\Delta y = ${r(dy)}`,
                        },
                        {
                            label: L("distance", "Abstand"),
                            tex: `\\sqrt{${br(dx)}^2 + ${br(dy)}^2} = ${r(d)}`,
                            tone: "lime",
                        },
                        { label: L("midpoint", "Mittelpunkt"), tex: `M(${r(M[0])} \\mid ${r(M[1])})`, tone: "coral" },
                        {
                            label: L("circle", "Kreis"),
                            tex: `(x ${plus(-M[0])})^2 + (y ${plus(-M[1])})^2 = ${r((d * d) / 4)}`,
                            tone: "grape",
                        },
                    ],
                    note:
                        d === 0
                            ? L("Both points coincide: distance 0.", "Beide Punkte fallen zusammen: Abstand 0.")
                            : undefined,
                };
            },
            caption: L(
                "Drag $A$ and $B$. The dashed steps are the legs, the green segment the hypotenuse. $M$ lies halfway in both directions, and the circle around $M$ through both points has the equation shown.",
                "Zieh $A$ und $B$. Die gestrichelten Schritte sind die Katheten, die grüne Strecke die Hypotenuse. $M$ liegt in beiden Richtungen auf halbem Weg, und der Kreis um $M$ durch beide Punkte hat die angezeigte Gleichung.",
            ),
        },
        mistakes: [
            L(
                "Sign slip with negative coordinates: the difference between $-5$ and $3$ is $3 - (-5) = 8$, not $-2$.",
                "Vorzeichenfehler bei negativen Koordinaten: Der Unterschied zwischen $-5$ und $3$ ist $3 - (-5) = 8$, nicht $-2$.",
            ),
            L(
                "Subtracting for the midpoint. The midpoint is the **average**: add the coordinates and halve.",
                "Beim Mittelpunkt subtrahieren. Der Mittelpunkt ist der **Durchschnitt**: Koordinaten addieren und halbieren.",
            ),
            L(
                "Reading the circle equation wrongly: $(x + 4)^2 + y^2 = 36$ has the centre $(-4 \\mid 0)$ and the radius 6, not 36.",
                "Die Kreisgleichung falsch lesen: $(x + 4)^2 + y^2 = 36$ hat den Mittelpunkt $(-4 \\mid 0)$ und den Radius 6, nicht 36.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Distance between $(1 \\mid 2)$ and $(4 \\mid 6)$?",
                    "Abstand zwischen $(1 \\mid 2)$ und $(4 \\mid 6)$?",
                ),
                yes("$5$", L("$\\sqrt{3^2 + 4^2} = \\sqrt{25}$.", "$\\sqrt{3^2 + 4^2} = \\sqrt{25}$.")),
                no(
                    "$7$",
                    L(
                        "That is the detour $3 + 4$, not the direct way.",
                        "Das ist der Umweg $3 + 4$, nicht der direkte Weg.",
                    ),
                ),
                no("$25$", L("Take the root.", "Noch die Wurzel ziehen.")),
            ),
            ask(
                L(
                    "Is $(3 \\mid 4)$ inside, on or outside the circle $x^2 + y^2 = 20$?",
                    "Liegt $(3 \\mid 4)$ innerhalb, auf oder außerhalb des Kreises $x^2 + y^2 = 20$?",
                ),
                no(L("inside", "innerhalb"), L("$9 + 16 = 25$ is larger than 20.", "$9 + 16 = 25$ ist größer als 20.")),
                no(L("on it", "darauf"), L("That would need $9 + 16 = 20$.", "Dafür müsste $9 + 16 = 20$ sein.")),
                yes(
                    L("outside", "außerhalb"),
                    L(
                        "$3^2 + 4^2 = 25 > 20$: further from the centre than the radius.",
                        "$3^2 + 4^2 = 25 > 20$: weiter vom Mittelpunkt entfernt als der Radius.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Distance: $d = \\sqrt{\\Delta x^2 + \\Delta y^2}$, Pythagoras in coordinates.",
                "Abstand: $d = \\sqrt{\\Delta x^2 + \\Delta y^2}$, der Pythagoras in Koordinaten.",
            ),
            L(
                "Midpoint: the average of the x-values and of the y-values.",
                "Mittelpunkt: der Durchschnitt der x-Werte und der y-Werte.",
            ),
            L("Circle: $(x - x_M)^2 + (y - y_M)^2 = r^2$.", "Kreis: $(x - x_M)^2 + (y - y_M)^2 = r^2$."),
        ],
    },
};
