import { choices, gen, L, m, num, paren, round } from "./build";
import type { Level } from "./types";

/** Course 6, grade 8–10: Pythagoras, similarity, trigonometry, solids, coordinate geometry. */

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;

/** Pythagorean triples, scaled. */
const TRIPLES: readonly (readonly [number, number, number])[] = [
    [3, 4, 5],
    [5, 12, 13],
    [8, 15, 17],
    [7, 24, 25],
    [6, 8, 10],
    [9, 12, 15],
    [20, 21, 29],
];

export const GEOMETRY: readonly Level[] = [
    {
        id: "pythagoras",
        title: L("Pythagoras' theorem", "Satz des Pythagoras"),
        summary: L("In a right triangle: a² + b² = c².", "Im rechtwinkligen Dreieck: a² + b² = c²."),
        lesson: [
            {
                type: "math",
                tex: "a^2 + b^2 = c^2",
                caption: L(
                    "$c$ is the **hypotenuse**, the side opposite the right angle; $a$ and $b$ are the legs.",
                    "$c$ ist die **Hypotenuse**, die Seite gegenüber dem rechten Winkel; $a$ und $b$ sind die Katheten.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-1, 8, -1, 6],
                    items: [
                        {
                            kind: "polygon",
                            points: [
                                [0, 0],
                                [4, 0],
                                [0, 3],
                            ],
                            tone: "cyan",
                            fill: true,
                        },
                        { kind: "text", at: [2, -0.5], text: "a = 4" },
                        { kind: "text", at: [-0.7, 1.5], text: "b = 3" },
                        { kind: "text", at: [2.6, 1.9], text: "c = 5" },
                    ],
                    alt: L(
                        "A right triangle with legs 3 and 4 and hypotenuse 5.",
                        "Ein rechtwinkliges Dreieck mit Katheten 3 und 4 und Hypotenuse 5.",
                    ),
                },
            },
            {
                type: "text",
                text: L(
                    "Missing hypotenuse: $c = \\sqrt{a^2 + b^2}$. Missing leg: $a = \\sqrt{c^2 - b^2}$. The theorem also works backwards: if $a^2 + b^2 = c^2$, the triangle has a right angle.",
                    "Fehlende Hypotenuse: $c = \\sqrt{a^2 + b^2}$. Fehlende Kathete: $a = \\sqrt{c^2 - b^2}$. Der Satz gilt auch umgekehrt: Ist $a^2 + b^2 = c^2$, hat das Dreieck einen rechten Winkel.",
                ),
            },
        ],
        tasks: [
            gen("hypotenuse", rng => {
                const [a, b, c] = rng.pick(TRIPLES);
                const k = rng.int(1, 3);
                return {
                    kind: "number",
                    prompt: L(
                        m`A right triangle has legs $${a * k}$ cm and $${b * k}$ cm. How long is the hypotenuse?`,
                        m`Ein rechtwinkliges Dreieck hat die Katheten $${a * k}$ cm und $${b * k}$ cm. Wie lang ist die Hypotenuse?`,
                    ),
                    fields: [{ label: "$c =$", answer: c * k, unit: "cm" }],
                    explain: L(
                        m`$c = \\sqrt{${a * k}^2 + ${b * k}^2} = \\sqrt{${(c * k) ** 2}} = ${c * k}$ cm`,
                        m`$c = \\sqrt{${a * k}^2 + ${b * k}^2} = \\sqrt{${(c * k) ** 2}} = ${c * k}$ cm`,
                    ),
                };
            }),
            gen("leg", rng => {
                const a = rng.int(2, 12);
                const c = a + rng.int(1, 8);
                const b = Math.sqrt(c * c - a * a);
                return {
                    kind: "number",
                    prompt: L(
                        m`The hypotenuse is $${c}$ m, one leg $${a}$ m. How long is the other leg? Round to two decimals.`,
                        m`Die Hypotenuse ist $${c}$ m lang, eine Kathete $${a}$ m. Wie lang ist die andere Kathete? Runde auf zwei Nachkommastellen.`,
                    ),
                    fields: [{ label: "$b \\approx$", answer: round(b, 2), tol: 0.0051, unit: "m" }],
                    explain: L(
                        m`$b = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} \\approx ${num(round(b, 2))}$ m`,
                        m`$b = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} \\approx ${num(round(b, 2))}$ m`,
                    ),
                };
            }),
            gen("exact", rng => {
                const a = rng.int(1, 6);
                const drawn = rng.int(1, 6);
                // Not 2 and 3: their answer is the example in the task, sqrt(13).
                const b = a * a + drawn * drawn === 13 ? 5 : drawn;
                return {
                    kind: "number",
                    prompt: L(
                        m`Legs $${a}$ and $${b}$: give the hypotenuse exactly (as a root, e.g. sqrt(13)).`,
                        m`Katheten $${a}$ und $${b}$: Gib die Hypotenuse exakt an (als Wurzel, etwa sqrt(13)).`,
                    ),
                    fields: [{ label: "$c =$", answer: `sqrt(${a * a + b * b})`, form: "exact" }],
                    explain: L(
                        m`$c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a} + ${b * b}} = \\sqrt{${a * a + b * b}}${Number.isInteger(Math.sqrt(a * a + b * b)) ? ` = ${Math.sqrt(a * a + b * b)}` : ""}$`,
                        m`$c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a} + ${b * b}} = \\sqrt{${a * a + b * b}}${Number.isInteger(Math.sqrt(a * a + b * b)) ? ` = ${Math.sqrt(a * a + b * b)}` : ""}$`,
                    ),
                };
            }),
            gen("is-right", rng => {
                const [a, b, c] = rng.pick(TRIPLES);
                const right = rng.bool();
                const last = right ? c : c + rng.pick([-1, 1]);
                return {
                    kind: "choice",
                    prompt: L(
                        m`Is a triangle with sides $${a}$, $${b}$ and $${last}$ right-angled?`,
                        m`Ist ein Dreieck mit den Seiten $${a}$, $${b}$ und $${last}$ rechtwinklig?`,
                    ),
                    options: [
                        right ? { label: L("yes", "ja"), correct: true as const } : { label: L("yes", "ja") },
                        right ? { label: L("no", "nein") } : { label: L("no", "nein"), correct: true as const },
                    ],
                    explain: right
                        ? L(
                              m`$${a}^2 + ${b}^2 = ${a * a + b * b}$ and $${last}^2 = ${last * last}$: equal, so right-angled.`,
                              m`$${a}^2 + ${b}^2 = ${a * a + b * b}$ und $${last}^2 = ${last * last}$: gleich, also rechtwinklig.`,
                          )
                        : L(
                              m`$${a}^2 + ${b}^2 = ${a * a + b * b}$ and $${last}^2 = ${last * last}$: not equal.`,
                              m`$${a}^2 + ${b}^2 = ${a * a + b * b}$ und $${last}^2 = ${last * last}$: nicht gleich.`,
                          ),
                };
            }),
            gen("ladder", rng => {
                const ladder = rng.int(4, 9);
                const foot = rng.int(1, ladder - 2);
                const height = Math.sqrt(ladder * ladder - foot * foot);
                return {
                    kind: "number",
                    prompt: L(
                        m`A ${ladder} m ladder leans against a wall, its foot ${foot} m from the wall. How high up does it reach? Round to two decimals.`,
                        m`Eine ${ladder} m lange Leiter lehnt an einer Wand, ihr Fuß steht ${foot} m von der Wand entfernt. Wie hoch reicht sie? Runde auf zwei Nachkommastellen.`,
                    ),
                    fields: [{ answer: round(height, 2), tol: 0.0051, unit: "m" }],
                    explain: L(
                        m`$\\sqrt{${ladder}^2 - ${foot}^2} = \\sqrt{${ladder * ladder - foot * foot}} \\approx ${num(round(height, 2))}$ m`,
                        m`$\\sqrt{${ladder}^2 - ${foot}^2} = \\sqrt{${ladder * ladder - foot * foot}} \\approx ${num(round(height, 2))}$ m`,
                    ),
                };
            }),
        ],
    },
    {
        id: "similarity",
        title: L("Similarity and the intercept theorem", "Ähnlichkeit und Strahlensatz"),
        summary: L(
            "Same shape, other size: scale factors for lengths, areas and volumes.",
            "Gleiche Form, andere Größe: Streckfaktoren für Längen, Flächen und Volumen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Two figures are **similar** when one is a scaled copy of the other: all angles equal, all lengths multiplied by the same **scale factor** $k$. Areas then scale by $k^2$, volumes by $k^3$.",
                    "Zwei Figuren sind **ähnlich**, wenn die eine eine maßstäbliche Kopie der anderen ist: alle Winkel gleich, alle Längen mit demselben **Streckfaktor** $k$ multipliziert. Flächen ändern sich dann mit $k^2$, Volumen mit $k^3$.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-1, 9, -1, 5],
                    items: [
                        { kind: "segment", from: [0, 0], to: [8, 0], tone: "ink" },
                        { kind: "segment", from: [0, 0], to: [8, 4], tone: "ink" },
                        { kind: "segment", from: [3, 0], to: [3, 1.5], tone: "cyan", label: "2" },
                        { kind: "segment", from: [8, 0], to: [8, 4], tone: "lime", label: "?" },
                        { kind: "text", at: [1.5, -0.5], text: "3" },
                        { kind: "text", at: [5.5, -0.5], text: "5" },
                    ],
                },
                caption: L(
                    "Intercept theorem: $\\frac{?}{2} = \\frac{3 + 5}{3}$, so $? = \\frac{16}{3}$.",
                    "Strahlensatz: $\\frac{?}{2} = \\frac{3 + 5}{3}$, also $? = \\frac{16}{3}$.",
                ),
            },
        ],
        tasks: [
            gen("scale", rng => {
                const k = rng.pick([1.5, 2, 2.5, 3, 0.5]);
                const a = rng.int(2, 9) * 2;
                const drawn = rng.int(2, 9) * 2;
                // Two different sides, or "the side a" and "the other side" would be the same.
                const b = drawn === a ? drawn + 2 : drawn;
                return {
                    kind: "number",
                    prompt: L(
                        m`A rectangle with sides $${a}$ cm and $${b}$ cm is scaled so that the side $${a}$ cm becomes $${num(a * k)}$ cm. How long is the other side now?`,
                        m`Ein Rechteck mit den Seiten $${a}$ cm und $${b}$ cm wird so vergrößert oder verkleinert, dass aus $${a}$ cm nun $${num(a * k)}$ cm werden. Wie lang ist jetzt die andere Seite?`,
                    ),
                    fields: [{ answer: b * k, unit: "cm" }],
                    explain: L(
                        m`$k = \\frac{${num(a * k)}}{${a}} = ${num(k)}$, $${b} \\cdot ${num(k)} = ${num(b * k)}$ cm`,
                        m`$k = \\frac{${num(a * k)}}{${a}} = ${num(k)}$, $${b} \\cdot ${num(k)} = ${num(b * k)}$ cm`,
                    ),
                };
            }),
            gen("area-factor", rng => {
                const k = rng.int(2, 5);
                const area = rng.int(2, 20);
                return {
                    kind: "number",
                    prompt: L(
                        m`A triangle has an area of $${area}$ cm². All its sides are multiplied by $${k}$. What is the new area?`,
                        m`Ein Dreieck hat $${area}$ cm² Flächeninhalt. Alle Seiten werden mit $${k}$ multipliziert. Wie groß ist der neue Flächeninhalt?`,
                    ),
                    fields: [{ answer: area * k * k, unit: "cm²" }],
                    explain: L(
                        m`Areas scale by $k^2 = ${k * k}$: $${area * k * k}$ cm²`,
                        m`Flächen ändern sich mit $k^2 = ${k * k}$: $${area * k * k}$ cm²`,
                    ),
                };
            }),
            gen("intercept", rng => {
                let [a, b, h] = [rng.int(2, 6), rng.int(2, 8), rng.int(1, 4)];
                while (((a + b) / a) * h > 9) [a, b, h] = [rng.int(2, 6), rng.int(2, 8), rng.int(1, 4)];
                const H = ((a + b) / a) * h;
                return {
                    kind: "number",
                    prompt: L(
                        m`Two parallel posts stand on a line from a point $Z$. The small post is $${a}$ m from $Z$ and $${h}$ m tall; the big one is $${b}$ m behind it. The tops lie on one line through $Z$. How tall is the big post? Round to two decimals.`,
                        m`Von einem Punkt $Z$ aus stehen zwei parallele Pfosten auf einer Linie. Der kleine steht $${a}$ m von $Z$ entfernt und ist $${h}$ m hoch; der große steht $${b}$ m dahinter. Die Spitzen liegen auf einer Geraden durch $Z$. Wie hoch ist der große Pfosten? Runde auf zwei Nachkommastellen.`,
                    ),
                    figure: {
                        view: [-1, a + b + 1, -1, Math.ceil(H) + 1],
                        items: [
                            { kind: "segment", from: [0, 0], to: [a + b, 0], tone: "ink" },
                            { kind: "segment", from: [0, 0], to: [a + b, H], tone: "ink", dashed: true },
                            { kind: "segment", from: [a, 0], to: [a, h], tone: "cyan" },
                            { kind: "segment", from: [a + b, 0], to: [a + b, H], tone: "lime" },
                            { kind: "point", at: [0, 0], label: "Z" },
                        ],
                    },
                    fields: [{ answer: round(H, 2), tol: 0.0051, unit: "m" }],
                    explain: L(
                        m`The big post is $${a} + ${b} = ${a + b}$ m from $Z$. Same ratios: $\\frac{H}{${h}} = \\frac{${a + b}}{${a}}$, so $H = ${h === 1 ? "" : `${h} \\cdot `}\\frac{${a + b}}{${a}} ${Number.isInteger(H * 100) ? "=" : "\\approx"} ${num(round(H, 2))}$ m`,
                        m`Der große Pfosten steht $${a} + ${b} = ${a + b}$ m von $Z$ entfernt. Gleiche Verhältnisse: $\\frac{H}{${h}} = \\frac{${a + b}}{${a}}$, also $H = ${h === 1 ? "" : `${h} \\cdot `}\\frac{${a + b}}{${a}} ${Number.isInteger(H * 100) ? "=" : "\\approx"} ${num(round(H, 2))}$ m`,
                    ),
                };
            }),
            gen("volume-factor", rng => {
                const k = rng.pick([2, 3, 0.5]);
                return {
                    kind: "choice",
                    prompt: L(
                        m`A cube's edges are multiplied by $${num(k)}$. By which factor does its volume change?`,
                        m`Die Kanten eines Würfels werden mit $${num(k)}$ multipliziert. Um welchen Faktor ändert sich sein Volumen?`,
                    ),
                    options: choices(rng, `$${num(k ** 3)}$`, [`$${num(k)}$`, `$${num(k ** 2)}$`, `$${num(3 * k)}$`]),
                    explain: L(
                        m`Volumes scale by $k^3 = ${num(k ** 3)}$.`,
                        m`Volumen ändern sich mit $k^3 = ${num(k ** 3)}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "trig-ratios",
        title: L("Sine, cosine, tangent", "Sinus, Kosinus, Tangens"),
        summary: L(
            "Side ratios in the right triangle: finding sides and angles.",
            "Seitenverhältnisse im rechtwinkligen Dreieck: Seiten und Winkel berechnen.",
        ),
        lesson: [
            {
                type: "math",
                tex: "\\sin\\alpha = \\frac{\\text{opposite}}{\\text{hypotenuse}} \\qquad \\cos\\alpha = \\frac{\\text{adjacent}}{\\text{hypotenuse}} \\qquad \\tan\\alpha = \\frac{\\text{opposite}}{\\text{adjacent}}",
                caption: L(
                    "Opposite and adjacent are seen from the angle α.",
                    "Gegenkathete und Ankathete sieht man vom Winkel α aus.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-1, 7, -1, 5],
                    items: [
                        {
                            kind: "polygon",
                            points: [
                                [0, 0],
                                [6, 0],
                                [6, 4],
                            ],
                            tone: "cyan",
                            fill: true,
                        },
                        { kind: "text", at: [0.9, 0.25], text: "α" },
                        { kind: "text", at: [3, -0.5], text: "A" },
                        { kind: "text", at: [6.6, 2], text: "G" },
                        { kind: "text", at: [2.6, 2.4], text: "H" },
                    ],
                },
                caption: L(
                    "Seen from α: A = adjacent side, G = opposite side (German “Gegenkathete”), H = hypotenuse.",
                    "Von α aus: A = Ankathete, G = Gegenkathete, H = Hypotenuse.",
                ),
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Set the calculator to **DEG** for angles in degrees. To get the angle back, use the inverse: $\\alpha = \\sin^{-1}(0.5) = 30°$ (`asin(0.5)`).",
                    "Stelle den Rechner auf **DEG** für Winkel in Grad. Den Winkel zurück bekommst du mit der Umkehrfunktion: $\\alpha = \\sin^{-1}(0.5) = 30°$ (`asin(0.5)`).",
                ),
            },
        ],
        tasks: [
            gen("opposite", rng => {
                const alpha = rng.int(15, 75);
                const h = rng.int(4, 20);
                const value = h * Math.sin(rad(alpha));
                return {
                    kind: "number",
                    prompt: L(
                        m`In a right triangle, $\\alpha = ${alpha}°$ and the hypotenuse is $${h}$ cm. How long is the side opposite $\\alpha$? Round to two decimals.`,
                        m`In einem rechtwinkligen Dreieck ist $\\alpha = ${alpha}°$ und die Hypotenuse $${h}$ cm lang. Wie lang ist die Gegenkathete von $\\alpha$? Runde auf zwei Nachkommastellen.`,
                    ),
                    fields: [{ answer: round(value, 2), tol: 0.0051, unit: "cm" }],
                    explain: L(
                        m`$${h} \\cdot \\sin ${alpha}° \\approx ${num(round(value, 2))}$ cm`,
                        m`$${h} \\cdot \\sin ${alpha}° \\approx ${num(round(value, 2))}$ cm`,
                    ),
                };
            }),
            gen("adjacent", rng => {
                const alpha = rng.int(15, 75);
                const g = rng.int(3, 15);
                const value = g / Math.tan(rad(alpha));
                return {
                    kind: "number",
                    prompt: L(
                        m`In a right triangle, $\\alpha = ${alpha}°$ and the opposite side is $${g}$ m. How long is the adjacent side? Round to two decimals.`,
                        m`In einem rechtwinkligen Dreieck ist $\\alpha = ${alpha}°$ und die Gegenkathete $${g}$ m lang. Wie lang ist die Ankathete? Runde auf zwei Nachkommastellen.`,
                    ),
                    fields: [{ answer: round(value, 2), tol: 0.0051, unit: "m" }],
                    explain: L(
                        m`$\\tan\\alpha = \\frac{\\text{opposite}}{\\text{adjacent}}$, so the adjacent side is $\\frac{${g}}{\\tan ${alpha}°} \\approx ${num(round(value, 2))}$ m`,
                        m`$\\tan\\alpha = \\frac{\\text{opposite}}{\\text{adjacent}}$, also ist die Ankathete $\\frac{${g}}{\\tan ${alpha}°} \\approx ${num(round(value, 2))}$ m lang`,
                    ),
                };
            }),
            gen("angle", rng => {
                const a = rng.int(2, 12);
                const c = a + rng.int(1, 10);
                const alpha = deg(Math.acos(a / c));
                return {
                    kind: "number",
                    prompt: L(
                        m`The adjacent side of $\\alpha$ is $${a}$ cm, the hypotenuse $${c}$ cm. How big is $\\alpha$? Round to one decimal.`,
                        m`Die Ankathete von $\\alpha$ ist $${a}$ cm lang, die Hypotenuse $${c}$ cm. Wie groß ist $\\alpha$? Runde auf eine Nachkommastelle.`,
                    ),
                    fields: [{ label: "$\\alpha \\approx$", answer: round(alpha, 1), tol: 0.051, unit: "°" }],
                    explain: L(
                        m`$\\alpha = \\cos^{-1}\\left(\\frac{${a}}{${c}}\\right) \\approx ${num(round(alpha, 1))}°$`,
                        m`$\\alpha = \\cos^{-1}\\left(\\frac{${a}}{${c}}\\right) \\approx ${num(round(alpha, 1))}°$`,
                    ),
                };
            }),
            gen("which-ratio", rng => {
                const known = rng.pick([
                    {
                        question: L(
                            "You know $\\alpha$ and the hypotenuse and want the opposite side. Which ratio do you use?",
                            "Du kennst $\\alpha$ und die Hypotenuse und suchst die Gegenkathete. Welches Verhältnis nimmst du?",
                        ),
                        r: "\\sin",
                    },
                    {
                        question: L(
                            "You know $\\alpha$ and the hypotenuse and want the adjacent side. Which ratio do you use?",
                            "Du kennst $\\alpha$ und die Hypotenuse und suchst die Ankathete. Welches Verhältnis nimmst du?",
                        ),
                        r: "\\cos",
                    },
                    {
                        question: L(
                            "You know $\\alpha$ and the adjacent side and want the opposite side. Which ratio do you use?",
                            "Du kennst $\\alpha$ und die Ankathete und suchst die Gegenkathete. Welches Verhältnis nimmst du?",
                        ),
                        r: "\\tan",
                    },
                ]);
                return {
                    kind: "choice",
                    prompt: known.question,
                    options: ["\\sin", "\\cos", "\\tan"].map(r =>
                        r === known.r ? { label: `$${r}$`, correct: true as const } : { label: `$${r}$` },
                    ),
                    explain: L(
                        m`$${known.r}$ links exactly these two sides.`,
                        m`$${known.r}$ verbindet genau diese beiden Seiten.`,
                    ),
                };
            }),
            gen("slope-angle", rng => {
                const percent = rng.pick([5, 8, 10, 12, 15, 20, 25]);
                const angle = deg(Math.atan(percent / 100));
                return {
                    kind: "number",
                    prompt: L(
                        m`A road has a gradient of ${percent} %. What angle does it make with the horizontal? Round to one decimal.`,
                        m`Eine Straße hat ${percent} % Steigung. Welchen Winkel bildet sie mit der Waagrechten? Runde auf eine Nachkommastelle.`,
                    ),
                    fields: [{ answer: round(angle, 1), tol: 0.051, unit: "°" }],
                    explain: L(
                        m`${percent} % means $\\tan\\alpha = ${num(percent / 100)}$, $\\alpha \\approx ${num(round(angle, 1))}°$.`,
                        m`${percent} % heißt $\\tan\\alpha = ${num(percent / 100)}$, $\\alpha \\approx ${num(round(angle, 1))}°$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "unit-circle",
        title: L("The unit circle and radians", "Einheitskreis und Bogenmaß"),
        summary: L(
            "Sine and cosine for every angle, exact values, degrees and radians.",
            "Sinus und Kosinus für jeden Winkel, exakte Werte, Grad und Bogenmaß.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "On the circle of radius 1, the point at angle $\\alpha$ is $(\\cos\\alpha \\mid \\sin\\alpha)$. That defines sine and cosine for every angle, also beyond 90°.",
                    "Auf dem Kreis mit Radius 1 hat der Punkt zum Winkel $\\alpha$ die Koordinaten $(\\cos\\alpha \\mid \\sin\\alpha)$. So sind Sinus und Kosinus für jeden Winkel definiert, auch über 90° hinaus.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-1.5, 1.5, -1.3, 1.3],
                    grid: 0.5,
                    items: [
                        { kind: "circle", center: [0, 0], r: 1, tone: "ink" },
                        { kind: "segment", from: [0, 0], to: [0.866, 0.5], tone: "cyan" },
                        { kind: "segment", from: [0.866, 0], to: [0.866, 0.5], tone: "coral", label: "sin" },
                        { kind: "segment", from: [0, 0], to: [0.866, 0], tone: "lime", label: "cos" },
                        { kind: "point", at: [0.866, 0.5], tone: "cyan", label: "30°" },
                    ],
                },
            },
            {
                type: "table",
                head: ["$\\alpha$", "$0°$", "$30°$", "$45°$", "$60°$", "$90°$"],
                rows: [
                    [
                        "$\\sin\\alpha$",
                        "$0$",
                        "$\\frac{1}{2}$",
                        "$\\frac{\\sqrt{2}}{2}$",
                        "$\\frac{\\sqrt{3}}{2}$",
                        "$1$",
                    ],
                    [
                        "$\\cos\\alpha$",
                        "$1$",
                        "$\\frac{\\sqrt{3}}{2}$",
                        "$\\frac{\\sqrt{2}}{2}$",
                        "$\\frac{1}{2}$",
                        "$0$",
                    ],
                ],
            },
            {
                type: "text",
                text: L(
                    "**Radians** measure an angle by the arc length on the unit circle: $360° = 2\\pi$, so $x = \\frac{\\pi}{180°} \\cdot \\alpha$.",
                    "Das **Bogenmaß** misst einen Winkel durch die Bogenlänge auf dem Einheitskreis: $360° = 2\\pi$, also $x = \\frac{\\pi}{180°} \\cdot \\alpha$.",
                ),
            },
        ],
        tasks: [
            gen("exact", rng => {
                const entries: [number, string, string][] = [
                    [30, "1/2", "sqrt(3)/2"],
                    [45, "sqrt(2)/2", "sqrt(2)/2"],
                    [60, "sqrt(3)/2", "1/2"],
                    [120, "sqrt(3)/2", "-1/2"],
                    [135, "sqrt(2)/2", "-sqrt(2)/2"],
                    [150, "1/2", "-sqrt(3)/2"],
                    [210, "-1/2", "-sqrt(3)/2"],
                    [240, "-sqrt(3)/2", "-1/2"],
                    [300, "-sqrt(3)/2", "1/2"],
                    [330, "-1/2", "sqrt(3)/2"],
                ];
                const [angle, sin, cos] = rng.pick(entries);
                const which = rng.bool() ? "sin" : "cos";
                return {
                    kind: "number",
                    prompt: L(
                        m`Give $\\${which}(${angle}°)$ exactly, e.g. sqrt(3)/2.`,
                        m`Gib $\\${which}(${angle}°)$ exakt an, etwa sqrt(3)/2.`,
                    ),
                    fields: [{ answer: which === "sin" ? sin : cos, form: "exact" }],
                    explain: L(
                        m`Reference angle and quadrant: $\\${which}(${angle}°) = ${(which === "sin" ? sin : cos).replace(/sqrt\((\d)\)/, "\\sqrt{$1}")}$`,
                        m`Bezugswinkel und Quadrant: $\\${which}(${angle}°) = ${(which === "sin" ? sin : cos).replace(/sqrt\((\d)\)/, "\\sqrt{$1}")}$`,
                    ),
                };
            }),
            gen("to-radians", rng => {
                const [n, d] = rng.pick([
                    [1, 6],
                    [1, 4],
                    [1, 3],
                    [1, 2],
                    [2, 3],
                    [3, 4],
                    [5, 6],
                    [1, 1],
                    [3, 2],
                    [2, 1],
                    [5, 4],
                    [7, 6],
                ] as [number, number][]);
                const degrees = (180 * n) / d;
                return {
                    kind: "number",
                    prompt: L(
                        m`Write $${degrees}°$ in radians, exactly with $\\pi$ (like pi/3).`,
                        m`Schreibe $${degrees}°$ im Bogenmaß, exakt mit $\\pi$ (etwa pi/3).`,
                    ),
                    fields: [{ answer: `${n}*pi/${d}`, form: "exact" }],
                    explain: L(
                        m`$${degrees}° \\cdot \\frac{\\pi}{180°} = ${d === 1 ? `${n === 1 ? "" : n}\\pi` : `\\frac{${n === 1 ? "" : n}\\pi}{${d}}`}$`,
                        m`$${degrees}° \\cdot \\frac{\\pi}{180°} = ${d === 1 ? `${n === 1 ? "" : n}\\pi` : `\\frac{${n === 1 ? "" : n}\\pi}{${d}}`}$`,
                    ),
                };
            }),
            gen("to-degrees", rng => {
                const x = rng.int(1, 30) / 10;
                return {
                    kind: "number",
                    prompt: L(
                        m`Convert $${num(x)}$ (radians) to degrees. Round to one decimal.`,
                        m`Rechne $${num(x)}$ (Bogenmaß) in Grad um. Runde auf eine Nachkommastelle.`,
                    ),
                    fields: [{ answer: round(deg(x), 1), tol: 0.051, unit: "°" }],
                    explain: L(
                        m`$${num(x)} \\cdot \\frac{180°}{\\pi} \\approx ${num(round(deg(x), 1))}°$`,
                        m`$${num(x)} \\cdot \\frac{180°}{\\pi} \\approx ${num(round(deg(x), 1))}°$`,
                    ),
                };
            }),
            gen("sign", rng => {
                const angle = rng.pick([100, 160, 200, 250, 290, 340, 20, 70]);
                const sin = Math.sin(rad(angle)) > 0;
                const cos = Math.cos(rad(angle)) > 0;
                const label = (s: boolean, c: boolean) => `$\\sin ${s ? "> 0" : "< 0"},\\ \\cos ${c ? "> 0" : "< 0"}$`;
                return {
                    kind: "choice",
                    prompt: L(
                        m`What signs do $\\sin(${angle}°)$ and $\\cos(${angle}°)$ have?`,
                        m`Welche Vorzeichen haben $\\sin(${angle}°)$ und $\\cos(${angle}°)$?`,
                    ),
                    options: [
                        [true, true],
                        [true, false],
                        [false, false],
                        [false, true],
                    ].map(([s, c]) =>
                        s === sin && c === cos
                            ? { label: label(s!, c!), correct: true as const }
                            : { label: label(s!, c!) },
                    ),
                    explain: sin
                        ? cos
                            ? L(
                                  m`$${angle}°$ lies in quadrant I: the point is above the x-axis and right of the y-axis.`,
                                  m`$${angle}°$ liegt im I. Quadranten: Der Punkt liegt über der x-Achse und rechts der y-Achse.`,
                              )
                            : L(
                                  m`$${angle}°$ lies in quadrant II: the point is above the x-axis and left of the y-axis.`,
                                  m`$${angle}°$ liegt im II. Quadranten: Der Punkt liegt über der x-Achse und links der y-Achse.`,
                              )
                        : cos
                          ? L(
                                m`$${angle}°$ lies in quadrant IV: the point is below the x-axis and right of the y-axis.`,
                                m`$${angle}°$ liegt im IV. Quadranten: Der Punkt liegt unter der x-Achse und rechts der y-Achse.`,
                            )
                          : L(
                                m`$${angle}°$ lies in quadrant III: the point is below the x-axis and left of the y-axis.`,
                                m`$${angle}°$ liegt im III. Quadranten: Der Punkt liegt unter der x-Achse und links der y-Achse.`,
                            ),
                };
            }),
        ],
    },
    {
        id: "sine-cosine-law",
        title: L("Sine and cosine rule", "Sinussatz und Kosinussatz"),
        summary: L(
            "Trigonometry in any triangle, not just right-angled ones.",
            "Trigonometrie in jedem Dreieck, nicht nur im rechtwinkligen.",
        ),
        lesson: [
            {
                type: "math",
                tex: [
                    "\\frac{a}{\\sin\\alpha} = \\frac{b}{\\sin\\beta} = \\frac{c}{\\sin\\gamma}",
                    "c^2 = a^2 + b^2 - 2ab\\cos\\gamma",
                ],
            },
            {
                type: "text",
                text: L(
                    "Use the **sine rule** (law of sines) when you know a side and its opposite angle. Use the **cosine rule** (law of cosines) with two sides and the angle between them, or with all three sides. For $\\gamma = 90°$ it is Pythagoras.",
                    "Den **Sinussatz** nimmst du, wenn du eine Seite und ihren gegenüberliegenden Winkel kennst. Den **Kosinussatz** mit zwei Seiten und dem Winkel dazwischen, oder mit allen drei Seiten. Für $\\gamma = 90°$ ist er der Pythagoras.",
                ),
            },
            {
                type: "math",
                tex: "A = \\frac{1}{2} ab \\sin\\gamma",
                caption: L(
                    "The area from two sides and the angle between them.",
                    "Der Flächeninhalt aus zwei Seiten und dem Winkel dazwischen.",
                ),
            },
        ],
        tasks: [
            gen("cosine-side", rng => {
                const a = rng.int(3, 12);
                const b = rng.int(3, 12);
                const gamma = rng.int(20, 150);
                const c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(rad(gamma)));
                return {
                    kind: "number",
                    prompt: L(
                        m`In a triangle, $a = ${a}$ cm, $b = ${b}$ cm and $\\gamma = ${gamma}°$. How long is $c$? Round to two decimals.`,
                        m`In einem Dreieck ist $a = ${a}$ cm, $b = ${b}$ cm und $\\gamma = ${gamma}°$. Wie lang ist $c$? Runde auf zwei Nachkommastellen.`,
                    ),
                    fields: [{ label: "$c \\approx$", answer: round(c, 2), tol: 0.0051, unit: "cm" }],
                    explain: L(
                        m`$c = \\sqrt{${a}^2 + ${b}^2 - 2 \\cdot ${a} \\cdot ${b} \\cdot \\cos ${gamma}°} \\approx ${num(round(c, 2))}$ cm`,
                        m`$c = \\sqrt{${a}^2 + ${b}^2 - 2 \\cdot ${a} \\cdot ${b} \\cdot \\cos ${gamma}°} \\approx ${num(round(c, 2))}$ cm`,
                    ),
                };
            }),
            gen("cosine-angle", rng => {
                for (;;) {
                    const [a, b, c] = [rng.int(3, 10), rng.int(3, 10), rng.int(3, 10)];
                    if (a + b <= c || a + c <= b || b + c <= a) continue;
                    const gamma = deg(Math.acos((a * a + b * b - c * c) / (2 * a * b)));
                    return {
                        kind: "number",
                        prompt: L(
                            m`A triangle has the sides $a = ${a}$, $b = ${b}$, $c = ${c}$. How big is $\\gamma$ (opposite $c$)? Round to one decimal.`,
                            m`Ein Dreieck hat die Seiten $a = ${a}$, $b = ${b}$, $c = ${c}$. Wie groß ist $\\gamma$ (gegenüber $c$)? Runde auf eine Nachkommastelle.`,
                        ),
                        fields: [{ label: "$\\gamma \\approx$", answer: round(gamma, 1), tol: 0.051, unit: "°" }],
                        explain: L(
                            m`$\\cos\\gamma = \\frac{${a}^2 + ${b}^2 - ${c}^2}{2 \\cdot ${a} \\cdot ${b}} = \\frac{${a * a + b * b - c * c}}{${2 * a * b}}$, $\\gamma \\approx ${num(round(gamma, 1))}°$`,
                            m`$\\cos\\gamma = \\frac{${a}^2 + ${b}^2 - ${c}^2}{2 \\cdot ${a} \\cdot ${b}} = \\frac{${a * a + b * b - c * c}}{${2 * a * b}}$, $\\gamma \\approx ${num(round(gamma, 1))}°$`,
                        ),
                    };
                }
            }),
            gen("sine-rule", rng => {
                const alpha = rng.int(30, 80);
                const beta = rng.int(20, 150 - alpha);
                const a = rng.int(4, 15);
                const b = (a * Math.sin(rad(beta))) / Math.sin(rad(alpha));
                return {
                    kind: "number",
                    prompt: L(
                        m`In a triangle, $a = ${a}$ m, $\\alpha = ${alpha}°$ and $\\beta = ${beta}°$. How long is $b$? Round to two decimals.`,
                        m`In einem Dreieck ist $a = ${a}$ m, $\\alpha = ${alpha}°$ und $\\beta = ${beta}°$. Wie lang ist $b$? Runde auf zwei Nachkommastellen.`,
                    ),
                    fields: [{ label: "$b \\approx$", answer: round(b, 2), tol: 0.0051, unit: "m" }],
                    explain: L(
                        m`$b = \\frac{${a} \\cdot \\sin ${beta}°}{\\sin ${alpha}°} \\approx ${num(round(b, 2))}$ m`,
                        m`$b = \\frac{${a} \\cdot \\sin ${beta}°}{\\sin ${alpha}°} \\approx ${num(round(b, 2))}$ m`,
                    ),
                };
            }),
            gen("area", rng => {
                const a = rng.int(3, 12);
                const b = rng.int(3, 12);
                const gamma = rng.int(20, 160);
                const area = 0.5 * a * b * Math.sin(rad(gamma));
                return {
                    kind: "number",
                    prompt: L(
                        m`Two sides of a triangle are $${a}$ cm and $${b}$ cm, the angle between them is $${gamma}°$. What is the area? Round to two decimals.`,
                        m`Zwei Seiten eines Dreiecks sind $${a}$ cm und $${b}$ cm lang, der Winkel dazwischen ist $${gamma}°$. Wie groß ist der Flächeninhalt? Runde auf zwei Nachkommastellen.`,
                    ),
                    fields: [{ answer: round(area, 2), tol: 0.0051, unit: "cm²" }],
                    explain: L(
                        m`$\\frac{1}{2} \\cdot ${a} \\cdot ${b} \\cdot \\sin ${gamma}° \\approx ${num(round(area, 2))}$ cm²`,
                        m`$\\frac{1}{2} \\cdot ${a} \\cdot ${b} \\cdot \\sin ${gamma}° \\approx ${num(round(area, 2))}$ cm²`,
                    ),
                };
            }),
        ],
    },
    {
        id: "trig-functions",
        title: L("Trigonometric functions", "Trigonometrische Funktionen"),
        summary: L(
            "Sine and cosine as waves: amplitude, period, phase.",
            "Sinus und Kosinus als Wellen: Amplitude, Periode, Phase.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Walking around the unit circle and recording the height gives the **sine wave**. It repeats every $2\\pi$ (its **period**).",
                    "Läuft man den Einheitskreis ab und notiert die Höhe, entsteht die **Sinuskurve**. Sie wiederholt sich alle $2\\pi$ (ihre **Periode**).",
                ),
            },
            { type: "math", tex: "f(x) = a \\sin(b(x - c)) + d \\qquad \\text{Periode } p = \\frac{2\\pi}{b}" },
            {
                type: "explore",
                expr: "a*sin(b*x) + d",
                sliders: [
                    { name: "a", min: -3, max: 3, step: 0.5, value: 1 },
                    { name: "b", min: 0.5, max: 4, step: 0.5, value: 1 },
                    { name: "d", min: -2, max: 2, step: 0.5, value: 0 },
                ],
                view: [-7, 7, -5, 5],
                caption: L(
                    "a sets the amplitude, d moves the middle line up or down. The larger b is, the shorter the period: above 1 the wave is squeezed, below 1 it is stretched.",
                    "a bestimmt die Amplitude, d verschiebt die Mittellinie nach oben oder unten. Je größer b ist, desto kürzer die Periode: Über 1 wird die Welle gestaucht, unter 1 gestreckt.",
                ),
            },
        ],
        tasks: [
            gen("period", rng => {
                const b = rng.pick([2, 3, 4, 0.5, 6]);
                const p = (2 * Math.PI) / b;
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the period of $f(x) = \\sin(${num(b)}x)$? Give it exactly with $\\pi$.`,
                        m`Welche Periode hat $f(x) = \\sin(${num(b)}x)$? Gib sie exakt mit $\\pi$ an.`,
                    ),
                    fields: [{ label: "$p =$", answer: `2*pi/${b}`, form: "exact" }],
                    explain: L(
                        m`$p = \\frac{2\\pi}{${num(b)}} \\approx ${num(round(p, 3))}$`,
                        m`$p = \\frac{2\\pi}{${num(b)}} \\approx ${num(round(p, 3))}$`,
                    ),
                };
            }),
            gen("match", rng => {
                const a = rng.pick([0.5, 2, 3, -1, -2]);
                const b = rng.pick([1, 2, 0.5, 3]);
                const period =
                    b === 1 ? "2\\pi" : `\\frac{2\\pi}{${num(b)}} \\approx ${num(round((2 * Math.PI) / b, 2))}`;
                return {
                    kind: "graph",
                    prompt: L(
                        m`Shape $f(x) = ${a === -1 ? "-" : num(a)}\\sin(${b === 1 ? "" : num(b)}x)$.`,
                        m`Forme $f(x) = ${a === -1 ? "-" : num(a)}\\sin(${b === 1 ? "" : num(b)}x)$.`,
                    ),
                    expr: "a*sin(b*x)",
                    sliders: [
                        { name: "a", min: -3, max: 3, step: 0.5, value: 1 },
                        { name: "b", min: 0.5, max: 4, step: 0.5, value: 1.5 },
                    ],
                    target: { a, b },
                    view: [-7, 7, -4, 4],
                    showTarget: true,
                    explain:
                        a < 0
                            ? L(
                                  m`Amplitude $${num(-a)}$ (mirrored), so $a = ${num(a)}$; period $${period}$, so $b = ${num(b)}$.`,
                                  m`Amplitude $${num(-a)}$ (gespiegelt), also $a = ${num(a)}$; Periode $${period}$, also $b = ${num(b)}$.`,
                              )
                            : L(
                                  m`Amplitude $${num(a)}$, so $a = ${num(a)}$; period $${period}$, so $b = ${num(b)}$.`,
                                  m`Amplitude $${num(a)}$, also $a = ${num(a)}$; Periode $${period}$, also $b = ${num(b)}$.`,
                              ),
                };
            }),
            gen("range", rng => {
                const a = rng.int(1, 5);
                const d = rng.int(-4, 4);
                return {
                    kind: "number",
                    prompt: L(
                        m`What are the largest and smallest values of $f(x) = ${a === 1 ? "" : a}\\cos(x)${d === 0 ? "" : d > 0 ? ` + ${d}` : ` - ${-d}`}$?`,
                        m`Welches sind der größte und der kleinste Wert von $f(x) = ${a === 1 ? "" : a}\\cos(x)${d === 0 ? "" : d > 0 ? ` + ${d}` : ` - ${-d}`}$?`,
                    ),
                    fields: [
                        // The same two texts as below the box plot
                        {
                            label: L("max", "max", "largest value, below a box plot"),
                            answer: d + a,
                            form: "integer",
                        },
                        {
                            label: L("min", "min", "smallest value, below a box plot"),
                            answer: d - a,
                            form: "integer",
                        },
                    ],
                    explain: L(
                        m`$\\cos$ runs between $-1$ and $1$, so $f$ runs between $${d} - ${a} = ${d - a}$ and $${d} + ${a} = ${d + a}$.`,
                        m`$\\cos$ läuft zwischen $-1$ und $1$, also läuft $f$ zwischen $${d} - ${a} = ${d - a}$ und $${d} + ${a} = ${d + a}$.`,
                    ),
                };
            }),
            gen("zeros", rng => {
                const k = rng.int(1, 3);
                return {
                    kind: "set",
                    prompt: L(
                        m`Find all solutions of $\\sin(x) = 0$ with $0 \\le x \\le ${k * 2}\\pi$ (exactly, with pi).`,
                        m`Bestimme alle Lösungen von $\\sin(x) = 0$ mit $0 \\le x \\le ${k * 2}\\pi$ (exakt, mit pi).`,
                    ),
                    answer: Array.from({ length: 2 * k + 1 }, (_, i) => (i === 0 ? 0 : i === 1 ? "pi" : `${i}*pi`)),
                    variable: "x",
                    explain: L(
                        m`$\\sin$ is zero at every multiple of $\\pi$: $0, \\pi, 2\\pi, \\ldots, ${2 * k}\\pi$.`,
                        m`$\\sin$ ist bei jedem Vielfachen von $\\pi$ null: $0, \\pi, 2\\pi, \\ldots, ${2 * k}\\pi$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "solids",
        title: L("Cylinder, cone, sphere", "Zylinder, Kegel, Kugel"),
        summary: L(
            "Volumes and surfaces of round solids and pyramids.",
            "Volumen und Oberflächen runder Körper und Pyramiden.",
        ),
        lesson: [
            {
                type: "table",
                head: [L("Solid", "Körper"), L("Volume", "Volumen"), L("Surface", "Oberfläche")],
                rows: [
                    [L("cylinder", "Zylinder"), "$\\pi r^2 h$", "$2\\pi r^2 + 2\\pi r h$"],
                    [L("cone", "Kegel"), "$\\frac{1}{3}\\pi r^2 h$", "$\\pi r^2 + \\pi r s$"],
                    [
                        L("pyramid", "Pyramide"),
                        "$\\frac{1}{3} G h$",
                        L("base + side faces", "Grundfläche + Seitenflächen"),
                    ],
                    [L("sphere", "Kugel"), "$\\frac{4}{3}\\pi r^3$", "$4\\pi r^2$"],
                ],
            },
            {
                type: "text",
                text: L(
                    "Pointed solids have only a third of the volume: the cone a third of the cylinder with the same base and height, the pyramid a third of the prism. $G$ is the area of the base. $s$ is the cone's slant height: $s = \\sqrt{r^2 + h^2}$.",
                    "Spitze Körper haben nur ein Drittel des Volumens: der Kegel ein Drittel des Zylinders mit gleicher Grundfläche und Höhe, die Pyramide ein Drittel des Prismas. $G$ ist der Inhalt der Grundfläche. $s$ ist die Mantellinie des Kegels: $s = \\sqrt{r^2 + h^2}$.",
                ),
            },
        ],
        tasks: [
            gen("cylinder", rng => {
                const r = rng.int(1, 10);
                const h = rng.int(2, 20);
                return {
                    kind: "number",
                    prompt: L(
                        m`A cylinder has $r = ${r}$ cm and $h = ${h}$ cm. Give its volume exactly (with $\\pi$).`,
                        m`Ein Zylinder hat $r = ${r}$ cm und $h = ${h}$ cm. Gib sein Volumen exakt an (mit $\\pi$).`,
                    ),
                    fields: [{ label: "$V =$", answer: `${r * r * h}*pi`, form: "exact", unit: "cm³" }],
                    explain: L(
                        m`$\\pi \\cdot ${r}^2 \\cdot ${h} = ${r * r * h}\\pi$ cm³`,
                        m`$\\pi \\cdot ${r}^2 \\cdot ${h} = ${r * r * h}\\pi$ cm³`,
                    ),
                };
            }),
            gen("cone", rng => {
                const r = rng.int(1, 9);
                const h = rng.int(1, 6) * 3;
                return {
                    kind: "number",
                    prompt: L(
                        m`A cone has radius $${r}$ cm and height $${h}$ cm. Volume exactly with $\\pi$?`,
                        m`Ein Kegel hat den Radius $${r}$ cm und die Höhe $${h}$ cm. Volumen exakt mit $\\pi$?`,
                    ),
                    fields: [{ label: "$V =$", answer: `${(r * r * h) / 3}*pi`, form: "exact", unit: "cm³" }],
                    explain: L(
                        m`$V = \\frac{1}{3}\\pi r^2 h = \\frac{1}{3}\\pi \\cdot ${r}^2 \\cdot ${h} = ${(r * r * h) / 3 === 1 ? "" : (r * r * h) / 3}\\pi$ cm³`,
                        m`$V = \\frac{1}{3}\\pi r^2 h = \\frac{1}{3}\\pi \\cdot ${r}^2 \\cdot ${h} = ${(r * r * h) / 3 === 1 ? "" : (r * r * h) / 3}\\pi$ cm³`,
                    ),
                };
            }),
            gen("sphere", rng => {
                const r = rng.int(1, 12);
                const volume = (4 / 3) * Math.PI * r ** 3;
                return {
                    kind: "number",
                    prompt: L(
                        m`A ball has a radius of $${r}$ cm. What is its volume? Round to one decimal.`,
                        m`Eine Kugel hat $${r}$ cm Radius. Wie groß ist ihr Volumen? Runde auf eine Nachkommastelle.`,
                    ),
                    fields: [{ label: "$V \\approx$", answer: round(volume, 1), tol: 0.051, unit: "cm³" }],
                    explain: L(
                        m`$\\frac{4}{3}\\pi \\cdot ${r}^3 \\approx ${num(round(volume, 1))}$ cm³`,
                        m`$\\frac{4}{3}\\pi \\cdot ${r}^3 \\approx ${num(round(volume, 1))}$ cm³`,
                    ),
                };
            }),
            gen("pyramid", rng => {
                const a = rng.int(2, 12);
                const h = rng.int(1, 8) * 3;
                return {
                    kind: "number",
                    prompt: L(
                        m`A pyramid has a square base of side $${a}$ m and a height of $${h}$ m. What is its volume?`,
                        m`Eine Pyramide hat eine quadratische Grundfläche mit Seite $${a}$ m und eine Höhe von $${h}$ m. Wie groß ist ihr Volumen?`,
                    ),
                    fields: [{ answer: (a * a * h) / 3, unit: "m³" }],
                    explain: L(
                        m`$\\frac{1}{3} \\cdot ${a}^2 \\cdot ${h} = ${(a * a * h) / 3}$ m³`,
                        m`$\\frac{1}{3} \\cdot ${a}^2 \\cdot ${h} = ${(a * a * h) / 3}$ m³`,
                    ),
                };
            }),
            gen("sphere-surface", rng => {
                const r = rng.int(1, 10);
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the surface area of a sphere with $r = ${r}$? Exactly with $\\pi$.`,
                        m`Wie groß ist die Oberfläche einer Kugel mit $r = ${r}$? Exakt mit $\\pi$.`,
                    ),
                    fields: [{ label: "$O =$", answer: `${4 * r * r}*pi`, form: "exact" }],
                    explain: L(
                        m`$4\\pi \\cdot ${r}^2 = ${4 * r * r}\\pi$`,
                        m`$4\\pi \\cdot ${r}^2 = ${4 * r * r}\\pi$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "distance-midpoint",
        title: L("Distance, midpoint, circles", "Abstand, Mittelpunkt, Kreise"),
        summary: L(
            "Coordinate geometry: Pythagoras in the plane, and the circle equation.",
            "Analytische Geometrie: Pythagoras im Koordinatensystem, und die Kreisgleichung.",
        ),
        lesson: [
            {
                type: "math",
                tex: [
                    "d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}",
                    "M\\left(\\frac{x_1 + x_2}{2} \\;\\Big|\\; \\frac{y_1 + y_2}{2}\\right)",
                    "(x - x_M)^2 + (y - y_M)^2 = r^2",
                ],
            },
            {
                type: "figure",
                figure: {
                    view: [-1, 7, -1, 6],
                    items: [
                        { kind: "segment", from: [1, 1], to: [5, 4], tone: "cyan", label: "d = 5" },
                        { kind: "segment", from: [1, 1], to: [5, 1], tone: "ink", dashed: true },
                        { kind: "segment", from: [5, 1], to: [5, 4], tone: "ink", dashed: true },
                        { kind: "point", at: [1, 1], label: "A" },
                        { kind: "point", at: [5, 4], label: "B" },
                        { kind: "point", at: [3, 2.5], tone: "coral", label: "M" },
                    ],
                },
                caption: L(
                    "The distance is the hypotenuse of the slope triangle: $\\sqrt{4^2 + 3^2} = 5$.",
                    "Der Abstand ist die Hypotenuse des Steigungsdreiecks: $\\sqrt{4^2 + 3^2} = 5$.",
                ),
            },
        ],
        tasks: [
            gen("distance", rng => {
                const [a, b, c] = rng.pick(TRIPLES.slice(0, 2));
                const x1 = rng.int(-5, 3);
                const y1 = rng.int(-5, 3);
                const [dx, dy] = rng.bool() ? [a, b] : [b, a];
                const sx = rng.sign();
                const sy = rng.sign();
                return {
                    kind: "number",
                    prompt: L(
                        m`How far apart are $A(${x1} \\mid ${y1})$ and $B(${x1 + sx * dx} \\mid ${y1 + sy * dy})$?`,
                        m`Wie weit sind $A(${x1} \\mid ${y1})$ und $B(${x1 + sx * dx} \\mid ${y1 + sy * dy})$ voneinander entfernt?`,
                    ),
                    fields: [{ label: "$d =$", answer: c }],
                    explain: L(
                        m`$\\sqrt{${dx}^2 + ${dy}^2} = \\sqrt{${c * c}} = ${c}$`,
                        m`$\\sqrt{${dx}^2 + ${dy}^2} = \\sqrt{${c * c}} = ${c}$`,
                    ),
                };
            }),
            gen("midpoint", rng => {
                const x1 = rng.int(-6, 6);
                const y1 = rng.int(-6, 6);
                let [x2, y2] = [x1, y1];
                while ((x2 === x1 && y2 === y1) || Math.abs(x2) > 6 || Math.abs(y2) > 6) {
                    x2 = x1 + 2 * rng.int(-4, 4);
                    y2 = y1 + 2 * rng.int(-4, 4);
                }
                const middle: [number, number] = [(x1 + x2) / 2, (y1 + y2) / 2];
                return {
                    kind: "points",
                    prompt: L(
                        m`Place the midpoint of $A(${x1} \\mid ${y1})$ and $B(${x2} \\mid ${y2})$.`,
                        m`Setze den Mittelpunkt von $A(${x1} \\mid ${y1})$ und $B(${x2} \\mid ${y2})$.`,
                    ),
                    view: [-7, 7, -7, 7],
                    items: [
                        { kind: "point", at: [x1, y1], label: "A" },
                        { kind: "point", at: [x2, y2], label: "B" },
                        { kind: "segment", from: [x1, y1], to: [x2, y2], tone: "ink", dashed: true },
                    ],
                    answer: [middle],
                    explain: L(
                        m`$M\\left(\\frac{${x1} + ${paren(x2)}}{2} \\mid \\frac{${y1} + ${paren(y2)}}{2}\\right) = M(${middle[0]} \\mid ${middle[1]})$`,
                        m`$M\\left(\\frac{${x1} + ${paren(x2)}}{2} \\mid \\frac{${y1} + ${paren(y2)}}{2}\\right) = M(${middle[0]} \\mid ${middle[1]})$`,
                    ),
                };
            }),
            gen("circle", rng => {
                const xm = rng.int(-4, 4);
                const ym = rng.int(-4, 4);
                const r = rng.int(1, 6);
                const term = (v: string, c: number) =>
                    c === 0 ? `${v}^2` : `(${v} ${c > 0 ? "-" : "+"} ${Math.abs(c)})^2`;
                return {
                    kind: "number",
                    prompt: L(
                        m`Read centre and radius from $${term("x", xm)} + ${term("y", ym)} = ${r * r}$.`,
                        m`Lies Mittelpunkt und Radius ab: $${term("x", xm)} + ${term("y", ym)} = ${r * r}$.`,
                    ),
                    fields: [
                        { label: "$x_M =$", answer: xm, form: "integer" },
                        { label: "$y_M =$", answer: ym, form: "integer" },
                        { label: "$r =$", answer: r },
                    ],
                    explain: L(
                        m`$M(${xm} \\mid ${ym})$, $r = \\sqrt{${r * r}} = ${r}$`,
                        m`$M(${xm} \\mid ${ym})$, $r = \\sqrt{${r * r}} = ${r}$`,
                    ),
                };
            }),
            gen("on-circle", rng => {
                const r = rng.pick([5, 10, 13]);
                const points: [number, number][] =
                    r === 5
                        ? [
                              [3, 4],
                              [4, 3],
                              [5, 0],
                          ]
                        : r === 10
                          ? [
                                [6, 8],
                                [8, 6],
                                [10, 0],
                            ]
                          : [
                                [5, 12],
                                [12, 5],
                                [13, 0],
                            ];
                const [px, py] = rng.pick(points);
                const sx = rng.sign();
                const inside = rng.bool();
                const qx = sx * (inside ? px - 1 : px);
                const qy = py;
                return {
                    kind: "choice",
                    prompt: L(
                        m`Does $P(${qx} \\mid ${qy})$ lie on the circle $x^2 + y^2 = ${r * r}$?`,
                        m`Liegt $P(${qx} \\mid ${qy})$ auf dem Kreis $x^2 + y^2 = ${r * r}$?`,
                    ),
                    options: [
                        inside
                            ? { label: L("no, inside", "nein, innen"), correct: true as const }
                            : { label: L("no, inside", "nein, innen") },
                        inside ? { label: L("yes", "ja") } : { label: L("yes", "ja"), correct: true as const },
                        { label: L("no, outside", "nein, außen") },
                    ],
                    explain: inside
                        ? L(
                              m`Put the point in: $${paren(qx)}^2 + ${paren(qy)}^2 = ${qx * qx + qy * qy} < ${r * r}$, so it lies inside.`,
                              m`Punkt einsetzen: $${paren(qx)}^2 + ${paren(qy)}^2 = ${qx * qx + qy * qy} < ${r * r}$, er liegt also innen.`,
                          )
                        : L(
                              m`Put the point in: $${paren(qx)}^2 + ${paren(qy)}^2 = ${r * r}$, exactly the right side: it lies on the circle.`,
                              m`Punkt einsetzen: $${paren(qx)}^2 + ${paren(qy)}^2 = ${r * r}$, genau die rechte Seite: Er liegt auf dem Kreis.`,
                          ),
                };
            }),
        ],
    },
];
