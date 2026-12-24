import { choices, gen, L, m, num, round } from "./build";
import type { Level, Pt } from "./types";

/** Course 3, grade 5–7: the coordinate plane, angles, areas, circles, solids, transformations, units. */

export const GEOMETRY_BASICS: readonly Level[] = [
    {
        id: "coordinates",
        title: L("The coordinate plane", "Das Koordinatensystem"),
        summary: L(
            "Points as number pairs: first right or left, then up or down.",
            "Punkte als Zahlenpaare: erst nach rechts oder links, dann nach oben oder unten.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Every point in the plane has two coordinates $P(x \\mid y)$: $x$ says how far right (negative: left) of the origin, $y$ how far up (negative: down).",
                    "Jeder Punkt der Ebene hat zwei Koordinaten $P(x \\mid y)$: $x$ sagt, wie weit rechts (negativ: links) vom Ursprung, $y$, wie weit oben (negativ: unten).",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-5, 5, -4, 4],
                    items: [
                        { kind: "point", at: [3, 2], tone: "cyan", label: "A(3|2)" },
                        { kind: "point", at: [-4, 1], tone: "lime", label: "B(-4|1)" },
                        { kind: "point", at: [-2, -3], tone: "coral", label: "C(-2|-3)" },
                        { kind: "segment", from: [3, 0], to: [3, 2], tone: "cyan", dashed: true },
                        { kind: "segment", from: [0, 2], to: [3, 2], tone: "cyan", dashed: true },
                    ],
                    alt: L(
                        "Three points in the plane: A(3|2), B(-4|1), C(-2|-3).",
                        "Drei Punkte im Koordinatensystem: A(3|2), B(-4|1), C(-2|-3).",
                    ),
                },
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "The axes split the plane into four **quadrants**, counted anticlockwise from the top right: in quadrant II, $x < 0$ and $y > 0$.",
                    "Die Achsen teilen die Ebene in vier **Quadranten**, gegen den Uhrzeigersinn ab rechts oben gezählt: Im II. Quadranten ist $x < 0$ und $y > 0$.",
                ),
            },
        ],
        tasks: [
            gen("place", rng => {
                const at: Pt = [rng.nonzero(-5, 5), rng.nonzero(-4, 4)];
                const [x, y] = [Math.abs(at[0]), Math.abs(at[1])];
                return {
                    kind: "points",
                    prompt: L(
                        m`Place the point $P(${at[0]} \\mid ${at[1]})$.`,
                        m`Setze den Punkt $P(${at[0]} \\mid ${at[1]})$.`,
                    ),
                    view: [-6, 6, -5, 5],
                    answer: [at],
                    explain:
                        at[0] > 0
                            ? at[1] > 0
                                ? L(m`${x} right, then ${y} up.`, m`${x} nach rechts, dann ${y} nach oben.`)
                                : L(m`${x} right, then ${y} down.`, m`${x} nach rechts, dann ${y} nach unten.`)
                            : at[1] > 0
                              ? L(m`${x} left, then ${y} up.`, m`${x} nach links, dann ${y} nach oben.`)
                              : L(m`${x} left, then ${y} down.`, m`${x} nach links, dann ${y} nach unten.`),
                };
            }),
            gen("read", rng => {
                const at: Pt = [rng.nonzero(-5, 5), rng.nonzero(-4, 4)];
                return {
                    kind: "number",
                    prompt: L("Read off the coordinates of the point Q.", "Lies die Koordinaten des Punktes Q ab."),
                    figure: {
                        view: [-6, 6, -5, 5],
                        items: [{ kind: "point", at, tone: "lime", label: "Q" }],
                        alt: L("A point Q in the plane.", "Ein Punkt Q im Koordinatensystem."),
                    },
                    fields: [
                        { label: "$x =$", answer: at[0], form: "integer" },
                        { label: "$y =$", answer: at[1], form: "integer" },
                    ],
                    explain: L(m`$Q(${at[0]} \\mid ${at[1]})$`, m`$Q(${at[0]} \\mid ${at[1]})$`),
                };
            }),
            gen("rectangle", rng => {
                const x1 = rng.int(-5, 0);
                const y1 = rng.int(-4, 0);
                const x2 = x1 + rng.int(2, 5);
                const y2 = y1 + rng.int(2, 4);
                return {
                    kind: "points",
                    prompt: L(
                        m`$A(${x1} \\mid ${y1})$, $B(${x2} \\mid ${y1})$ and $C(${x2} \\mid ${y2})$ are corners of a rectangle $ABCD$. Place $D$.`,
                        m`$A(${x1} \\mid ${y1})$, $B(${x2} \\mid ${y1})$ und $C(${x2} \\mid ${y2})$ sind Ecken eines Rechtecks $ABCD$. Setze $D$.`,
                    ),
                    view: [-6, 6, -5, 5],
                    answer: [[x1, y2]],
                    items: [
                        { kind: "point", at: [x1, y1], label: "A" },
                        { kind: "point", at: [x2, y1], label: "B" },
                        { kind: "point", at: [x2, y2], label: "C" },
                        { kind: "segment", from: [x1, y1], to: [x2, y1], tone: "ink" },
                        { kind: "segment", from: [x2, y1], to: [x2, y2], tone: "ink" },
                    ],
                    explain: L(
                        m`$D$ lies above $A$ and level with $C$: $D(${x1} \\mid ${y2})$.`,
                        m`$D$ liegt über $A$ und auf Höhe von $C$: $D(${x1} \\mid ${y2})$.`,
                    ),
                };
            }),
            gen("quadrant", rng => {
                const x = rng.nonzero(-9, 9);
                const y = rng.nonzero(-9, 9);
                const quadrant = x > 0 ? (y > 0 ? "I" : "IV") : y > 0 ? "II" : "III";
                return {
                    kind: "choice",
                    prompt: L(
                        m`In which quadrant is $P(${x} \\mid ${y})$?`,
                        m`In welchem Quadranten liegt $P(${x} \\mid ${y})$?`,
                    ),
                    options: ["I", "II", "III", "IV"].map(q =>
                        q === quadrant ? { label: q, correct: true as const } : { label: q },
                    ),
                    explain: L(
                        m`$x ${x > 0 ? ">" : "<"} 0$ and $y ${y > 0 ? ">" : "<"} 0$: quadrant ${quadrant}.`,
                        m`$x ${x > 0 ? ">" : "<"} 0$ und $y ${y > 0 ? ">" : "<"} 0$: Quadrant ${quadrant}.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "angles",
        title: L("Angles", "Winkel"),
        summary: L(
            "Kinds of angles, angles at intersecting lines and the angle sum in a triangle.",
            "Winkelarten, Winkel an Geradenkreuzungen und die Winkelsumme im Dreieck.",
        ),
        lesson: [
            {
                type: "table",
                head: [
                    L("acute", "spitz", "kind of angle"),
                    L("right", "recht", "kind of angle"),
                    L("obtuse", "stumpf", "kind of angle"),
                    L("straight", "gestreckt", "kind of angle"),
                    L("reflex", "überstumpf", "kind of angle"),
                ],
                rows: [["$< 90°$", "$= 90°$", "$90° \\ldots 180°$", "$= 180°$", "$> 180°$"]],
            },
            {
                type: "text",
                text: L(
                    "Where two lines cross, **vertical angles** are equal and **adjacent angles** add up to $180°$. At parallel lines cut by a third line, **corresponding angles** are equal.",
                    "Wo sich zwei Geraden schneiden, sind **Scheitelwinkel** gleich groß und **Nebenwinkel** ergeben zusammen $180°$. An parallelen Geraden, die eine dritte schneidet, sind **Stufenwinkel** gleich groß.",
                ),
            },
            {
                type: "math",
                tex: "\\alpha + \\beta + \\gamma = 180°",
                caption: L(
                    "The angles of every triangle add up to 180°.",
                    "Die Winkel jedes Dreiecks ergeben zusammen 180°.",
                ),
            },
        ],
        tasks: [
            gen("kind", rng => {
                const angle = rng.pick([rng.int(5, 85), 90, rng.int(95, 175), 180, rng.int(185, 355)]);
                const kinds = [
                    { label: L("acute", "spitz", "kind of angle"), ok: angle < 90 },
                    { label: L("right", "recht", "kind of angle"), ok: angle === 90 },
                    { label: L("obtuse", "stumpf", "kind of angle"), ok: angle > 90 && angle < 180 },
                    { label: L("straight", "gestreckt", "kind of angle"), ok: angle === 180 },
                    { label: L("reflex", "überstumpf", "kind of angle"), ok: angle > 180 },
                ];
                return {
                    kind: "choice",
                    prompt: L(m`What kind of angle is $${angle}°$?`, m`Was für ein Winkel ist $${angle}°$?`),
                    options: kinds.map(k => (k.ok ? { label: k.label, correct: true as const } : { label: k.label })),
                    explain: L(
                        "acute < 90° = right < obtuse < 180° = straight < reflex",
                        "spitz < 90° = recht < stumpf < 180° = gestreckt < überstumpf",
                    ),
                };
            }),
            gen("adjacent", rng => {
                const alpha = rng.int(25, 155);
                return {
                    kind: "number",
                    prompt: L(
                        m`Two lines cross. One angle is $\\alpha = ${alpha}°$. How big is its adjacent angle $\\beta$?`,
                        m`Zwei Geraden schneiden sich. Ein Winkel ist $\\alpha = ${alpha}°$. Wie groß ist sein Nebenwinkel $\\beta$?`,
                    ),
                    fields: [{ label: "$\\beta =$", answer: 180 - alpha, unit: "°" }],
                    explain: L(
                        m`$\\beta = 180° - ${alpha}° = ${180 - alpha}°$`,
                        m`$\\beta = 180° - ${alpha}° = ${180 - alpha}°$`,
                    ),
                };
            }),
            gen("triangle", rng => {
                const a = rng.int(20, 100);
                const b = rng.int(20, 160 - a);
                return {
                    kind: "number",
                    prompt: L(
                        m`A triangle has the angles $\\alpha = ${a}°$ and $\\beta = ${b}°$. How big is $\\gamma$?`,
                        m`Ein Dreieck hat die Winkel $\\alpha = ${a}°$ und $\\beta = ${b}°$. Wie groß ist $\\gamma$?`,
                    ),
                    fields: [{ label: "$\\gamma =$", answer: 180 - a - b, unit: "°" }],
                    explain: L(
                        m`$\\gamma = 180° - ${a}° - ${b}° = ${180 - a - b}°$`,
                        m`$\\gamma = 180° - ${a}° - ${b}° = ${180 - a - b}°$`,
                    ),
                };
            }),
            gen("isosceles", rng => {
                const top = rng.int(10, 80) * 2;
                return {
                    kind: "number",
                    prompt: L(
                        m`In an isosceles triangle the angle at the apex is $${top}°$. How big is each base angle?`,
                        m`In einem gleichschenkligen Dreieck ist der Winkel an der Spitze $${top}°$ groß. Wie groß ist jeder Basiswinkel?`,
                    ),
                    fields: [{ answer: (180 - top) / 2, unit: "°" }],
                    explain: L(
                        m`The base angles are equal: $(180° - ${top}°) : 2 = ${(180 - top) / 2}°$.`,
                        m`Die Basiswinkel sind gleich groß: $(180° - ${top}°) : 2 = ${(180 - top) / 2}°$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "perimeter-area",
        title: L("Perimeter and area", "Umfang und Flächeninhalt"),
        summary: L(
            "Rectangles, squares and shapes made of rectangles.",
            "Rechtecke, Quadrate und zusammengesetzte Figuren.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "The **perimeter** is the length around a shape, the **area** counts the unit squares inside it. In the formulas, $u$ is the perimeter and $A$ the area.",
                    "Der **Umfang** ist die Länge rund um eine Figur, der **Flächeninhalt** zählt die Einheitsquadrate darin. In den Formeln steht $u$ für den Umfang und $A$ für den Flächeninhalt.",
                ),
            },
            { type: "math", tex: ["A = a \\cdot b \\qquad u = 2a + 2b", "\\text{Square: } A = a^2 \\qquad u = 4a"] },
            {
                type: "figure",
                figure: {
                    view: [0, 8, 0, 5],
                    items: [
                        {
                            kind: "polygon",
                            points: [
                                [1, 1],
                                [6, 1],
                                [6, 4],
                                [1, 4],
                            ],
                            tone: "cyan",
                            fill: true,
                        },
                        { kind: "text", at: [3.5, 0.5], text: "a = 5" },
                        { kind: "text", at: [6.8, 2.5], text: "b = 3" },
                    ],
                },
                caption: L(
                    "$5 \\cdot 3 = 15$ unit squares, perimeter $2 \\cdot 5 + 2 \\cdot 3 = 16$.",
                    "$5 \\cdot 3 = 15$ Einheitsquadrate, Umfang $2 \\cdot 5 + 2 \\cdot 3 = 16$.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "For an L-shape, split it into rectangles, or subtract the missing corner from the big rectangle.",
                    "Eine L-Form zerlegst du in Rechtecke, oder du ziehst die fehlende Ecke vom großen Rechteck ab.",
                ),
            },
        ],
        tasks: [
            gen("rectangle-area", rng => {
                const a = rng.int(3, 25);
                const b = rng.int(2, 20);
                return {
                    kind: "number",
                    prompt: L(
                        m`A rectangle is $${a}$ cm long and $${b}$ cm wide. What is its area?`,
                        m`Ein Rechteck ist $${a}$ cm lang und $${b}$ cm breit. Wie groß ist sein Flächeninhalt?`,
                    ),
                    fields: [{ answer: a * b, unit: "cm²" }],
                    explain: L(m`$A = ${a} \\cdot ${b} = ${a * b}$ cm²`, m`$A = ${a} \\cdot ${b} = ${a * b}$ cm²`),
                };
            }),
            gen("perimeter", rng => {
                const a = rng.int(3, 25);
                const b = rng.int(2, 20);
                return {
                    kind: "number",
                    prompt: L(
                        m`A rectangle is $${a}$ m long and $${b}$ m wide. What is its perimeter?`,
                        m`Ein Rechteck ist $${a}$ m lang und $${b}$ m breit. Wie groß ist sein Umfang?`,
                    ),
                    fields: [{ answer: 2 * (a + b), unit: "m" }],
                    explain: L(
                        m`$u = 2 \\cdot ${a} + 2 \\cdot ${b} = ${2 * (a + b)}$ m`,
                        m`$u = 2 \\cdot ${a} + 2 \\cdot ${b} = ${2 * (a + b)}$ m`,
                    ),
                };
            }),
            gen("missing-side", rng => {
                const a = rng.int(3, 15);
                const b = rng.int(2, 12);
                return {
                    kind: "number",
                    prompt: L(
                        m`A rectangle has an area of $${a * b}$ cm² and one side of $${a}$ cm. How long is the other side?`,
                        m`Ein Rechteck hat $${a * b}$ cm² Flächeninhalt und eine Seite von $${a}$ cm. Wie lang ist die andere Seite?`,
                    ),
                    fields: [{ answer: b, unit: "cm" }],
                    explain: L(m`$${a * b} : ${a} = ${b}$ cm`, m`$${a * b} : ${a} = ${b}$ cm`),
                };
            }),
            gen("l-shape", rng => {
                const w = rng.int(5, 8);
                const h = rng.int(4, 6);
                const cw = rng.int(2, w - 2);
                const ch = rng.int(1, h - 2);
                const points: Pt[] = [
                    [0, 0],
                    [w, 0],
                    [w, h - ch],
                    [w - cw, h - ch],
                    [w - cw, h],
                    [0, h],
                ];
                return {
                    kind: "number",
                    prompt: L(
                        "What is the area of this shape? One grid square is 1 cm².",
                        "Wie groß ist der Flächeninhalt dieser Figur? Ein Kästchen ist 1 cm².",
                    ),
                    figure: {
                        view: [-1, 9, -1, 7],
                        items: [{ kind: "polygon", points, tone: "lime", fill: true }],
                        alt: L(
                            m`An L-shape: a ${w} by ${h} rectangle with a ${cw} by ${ch} corner missing.`,
                            m`Eine L-Form: ein ${w} mal ${h} Rechteck, dem eine Ecke von ${cw} mal ${ch} fehlt.`,
                        ),
                    },
                    fields: [{ answer: w * h - cw * ch, unit: "cm²" }],
                    explain: L(
                        m`Big rectangle $${w} \\cdot ${h} = ${w * h}$, minus the corner $${cw} \\cdot ${ch} = ${cw * ch}$: $${w * h - cw * ch}$ cm².`,
                        m`Großes Rechteck $${w} \\cdot ${h} = ${w * h}$, minus Ecke $${cw} \\cdot ${ch} = ${cw * ch}$: $${w * h - cw * ch}$ cm².`,
                    ),
                };
            }),
        ],
    },
    {
        id: "triangle-area",
        title: L("Triangles, parallelograms, trapezoids", "Dreieck, Parallelogramm, Trapez"),
        summary: L(
            "Base times height, and where the halves come from.",
            "Grundseite mal Höhe, und woher die Hälften kommen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A parallelogram can be cut and rearranged into a rectangle. Its area is base $g$ times height $h$: $A = g \\cdot h$. A triangle is half a parallelogram. The height is always **perpendicular** to the base.",
                    "Ein Parallelogramm lässt sich zu einem Rechteck umlegen. Sein Flächeninhalt ist Grundseite $g$ mal Höhe $h$: $A = g \\cdot h$. Ein Dreieck ist ein halbes Parallelogramm. Die Höhe steht immer **senkrecht** auf der Grundseite.",
                ),
            },
            {
                type: "math",
                tex: [
                    "A_{\\triangle} = \\frac{1}{2} \\cdot g \\cdot h \\qquad A_{\\text{par}} = g \\cdot h",
                    "A_{\\text{trap}} = \\frac{a + c}{2} \\cdot h",
                ],
            },
            {
                type: "figure",
                figure: {
                    view: [-1, 8, -1, 5],
                    items: [
                        {
                            kind: "polygon",
                            points: [
                                [0, 0],
                                [6, 0],
                                [2, 4],
                            ],
                            tone: "cyan",
                            fill: true,
                        },
                        { kind: "segment", from: [2, 0], to: [2, 4], tone: "coral", dashed: true, label: "h" },
                        { kind: "text", at: [4, -0.5], text: "g" },
                    ],
                },
                caption: L(
                    "$g = 6$, $h = 4$: $A = \\frac{1}{2} \\cdot 6 \\cdot 4 = 12$",
                    "$g = 6$, $h = 4$: $A = \\frac{1}{2} \\cdot 6 \\cdot 4 = 12$",
                ),
            },
        ],
        tasks: [
            gen("triangle", rng => {
                const g = rng.int(2, 9);
                const h = rng.int(2, 6);
                const apex = rng.int(-1, g + 1);
                return {
                    kind: "number",
                    prompt: L(
                        "What is the area of the triangle? One grid square is 1 cm².",
                        "Wie groß ist der Flächeninhalt des Dreiecks? Ein Kästchen ist 1 cm².",
                    ),
                    figure: {
                        view: [-2, 11, -1, 7],
                        items: [
                            {
                                kind: "polygon",
                                points: [
                                    [0, 0],
                                    [g, 0],
                                    [apex, h],
                                ],
                                tone: "lime",
                                fill: true,
                            },
                            { kind: "segment", from: [apex, 0], to: [apex, h], tone: "coral", dashed: true },
                        ],
                        alt: L(
                            m`A triangle with base ${g} and height ${h}.`,
                            m`Ein Dreieck mit Grundseite ${g} und Höhe ${h}.`,
                        ),
                    },
                    fields: [{ answer: (g * h) / 2, unit: "cm²" }],
                    explain: L(
                        m`$g = ${g}$, $h = ${h}$: $\\frac{1}{2} \\cdot ${g} \\cdot ${h} = ${num((g * h) / 2)}$ cm²`,
                        m`$g = ${g}$, $h = ${h}$: $\\frac{1}{2} \\cdot ${g} \\cdot ${h} = ${num((g * h) / 2)}$ cm²`,
                    ),
                };
            }),
            gen("parallelogram", rng => {
                const g = rng.int(3, 20);
                const h = rng.int(2, 15);
                const side = h + rng.int(1, 5);
                return {
                    kind: "number",
                    prompt: L(
                        m`A parallelogram has a base of $${g}$ cm, a slanted side of $${side}$ cm and a height of $${h}$ cm. What is its area?`,
                        m`Ein Parallelogramm hat eine Grundseite von $${g}$ cm, eine schräge Seite von $${side}$ cm und eine Höhe von $${h}$ cm. Wie groß ist sein Flächeninhalt?`,
                    ),
                    fields: [{ answer: g * h, unit: "cm²" }],
                    hint: L("The slanted side is not the height.", "Die schräge Seite ist nicht die Höhe."),
                    explain: L(
                        m`$A = g \\cdot h = ${g} \\cdot ${h} = ${g * h}$ cm²; the slanted side is not needed.`,
                        m`$A = g \\cdot h = ${g} \\cdot ${h} = ${g * h}$ cm²; die schräge Seite braucht man nicht.`,
                    ),
                };
            }),
            gen("trapezoid", rng => {
                const a = rng.int(4, 16);
                const c = rng.int(2, a - 1);
                const h = rng.int(2, 10);
                return {
                    kind: "number",
                    prompt: L(
                        m`A trapezoid has parallel sides $a = ${a}$ m and $c = ${c}$ m and the height $h = ${h}$ m. What is its area?`,
                        m`Ein Trapez hat die parallelen Seiten $a = ${a}$ m und $c = ${c}$ m und die Höhe $h = ${h}$ m. Wie groß ist sein Flächeninhalt?`,
                    ),
                    fields: [{ answer: ((a + c) / 2) * h, unit: "m²" }],
                    explain: L(
                        m`$\\frac{${a} + ${c}}{2} \\cdot ${h} = ${num(((a + c) / 2) * h)}$ m²`,
                        m`$\\frac{${a} + ${c}}{2} \\cdot ${h} = ${num(((a + c) / 2) * h)}$ m²`,
                    ),
                };
            }),
            gen("height", rng => {
                const g = rng.int(2, 12);
                const h = rng.int(2, 12);
                return {
                    kind: "number",
                    prompt: L(
                        m`A triangle has an area of $${num((g * h) / 2)}$ cm² and a base of $${g}$ cm. How long is the height?`,
                        m`Ein Dreieck hat $${num((g * h) / 2)}$ cm² Flächeninhalt und eine Grundseite von $${g}$ cm. Wie lang ist die Höhe?`,
                    ),
                    fields: [{ label: "$h =$", answer: h, unit: "cm" }],
                    explain: L(
                        m`$h = \\frac{2A}{g} = \\frac{${num(g * h)}}{${g}} = ${h}$ cm`,
                        m`$h = \\frac{2A}{g} = \\frac{${num(g * h)}}{${g}} = ${h}$ cm`,
                    ),
                };
            }),
        ],
    },
    {
        id: "circles",
        title: L("Circles and π", "Kreis und π"),
        summary: L(
            "Circumference and area, exactly with π and rounded.",
            "Umfang und Flächeninhalt, exakt mit π und gerundet.",
        ),
        calculator: true,
        lesson: [
            {
                type: "text",
                text: L(
                    "In every circle, circumference divided by diameter gives the same number: $\\pi \\approx 3.14159$. With the radius $r$:",
                    "In jedem Kreis ergibt Umfang durch Durchmesser dieselbe Zahl: $\\pi \\approx 3.14159$. Mit dem Radius $r$:",
                ),
            },
            { type: "math", tex: "u = 2\\pi r = \\pi d \\qquad A = \\pi r^2" },
            {
                type: "explore",
                expr: "sqrt(r^2 - x^2)",
                sliders: [{ name: "r", min: 0.5, max: 4, step: 0.5, value: 2 }],
                view: [-5, 5, -0.5, 4.5],
                caption: L(
                    "The upper half of a circle of radius r. Doubling r doubles the circumference but quadruples the area.",
                    "Die obere Hälfte eines Kreises mit Radius r. Doppelter Radius heißt doppelter Umfang, aber vierfacher Flächeninhalt.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "**Exact** means: leave $\\pi$ standing. $r = 3$ gives $A = 9\\pi$; type it as `9pi` or `9π`.",
                    "**Exakt** heißt: $\\pi$ stehen lassen. $r = 3$ ergibt $A = 9\\pi$; tippe das als `9pi` oder `9π`.",
                ),
            },
        ],
        tasks: [
            gen("area-exact", rng => {
                const r = rng.int(2, 12);
                return {
                    kind: "number",
                    prompt: L(
                        m`A circle has radius $r = ${r}$ cm. Give its area exactly (with $\\pi$).`,
                        m`Ein Kreis hat den Radius $r = ${r}$ cm. Gib seinen Flächeninhalt exakt an (mit $\\pi$).`,
                    ),
                    fields: [{ label: "$A =$", answer: `${r * r}*pi`, form: "exact", unit: "cm²" }],
                    explain: L(
                        m`$A = \\pi \\cdot ${r}^2 = ${r * r}\\pi$ cm²`,
                        m`$A = \\pi \\cdot ${r}^2 = ${r * r}\\pi$ cm²`,
                    ),
                };
            }),
            gen("circumference", rng => {
                const d = rng.int(2, 30);
                return {
                    kind: "number",
                    prompt: L(
                        m`A wheel has a diameter of $${d}$ cm. What is its circumference? Round to one decimal.`,
                        m`Ein Rad hat $${d}$ cm Durchmesser. Wie groß ist sein Umfang? Runde auf eine Nachkommastelle.`,
                    ),
                    fields: [{ label: "$u \\approx$", answer: round(Math.PI * d, 1), tol: 0.051, unit: "cm" }],
                    explain: L(
                        m`$u = \\pi \\cdot ${d} \\approx ${num(round(Math.PI * d, 1))}$ cm`,
                        m`$u = \\pi \\cdot ${d} \\approx ${num(round(Math.PI * d, 1))}$ cm`,
                    ),
                };
            }),
            gen("radius-from-area", rng => {
                const r = rng.int(2, 10);
                return {
                    kind: "number",
                    prompt: L(
                        m`A circle has the area $${r * r}\\pi$ m². What is its radius?`,
                        m`Ein Kreis hat den Flächeninhalt $${r * r}\\pi$ m². Wie groß ist sein Radius?`,
                    ),
                    fields: [{ label: "$r =$", answer: r, unit: "m" }],
                    explain: L(
                        m`$\\pi r^2 = ${r * r}\\pi \\Rightarrow r^2 = ${r * r} \\Rightarrow r = ${r}$ m`,
                        m`$\\pi r^2 = ${r * r}\\pi \\Rightarrow r^2 = ${r * r} \\Rightarrow r = ${r}$ m`,
                    ),
                };
            }),
            gen("double", rng => {
                const k = rng.pick([2, 3]);
                return {
                    kind: "choice",
                    prompt:
                        k === 2
                            ? L(
                                  "The radius of a circle is multiplied by 2. What happens to its area?",
                                  "Der Radius eines Kreises wird verdoppelt. Was passiert mit dem Flächeninhalt?",
                              )
                            : L(
                                  "The radius of a circle is multiplied by 3. What happens to its area?",
                                  "Der Radius eines Kreises wird verdreifacht. Was passiert mit dem Flächeninhalt?",
                              ),
                    options: choices(rng, L(m`it is multiplied by ${k * k}`, m`er wird mit ${k * k} multipliziert`), [
                        {
                            label: L(m`it is multiplied by ${k}`, m`er wird mit ${k} multipliziert`),
                            why: L(
                                "That is true for the circumference. The area grows with r².",
                                "Das gilt für den Umfang. Der Flächeninhalt wächst mit r².",
                            ),
                        },
                        L(m`it is multiplied by ${2 * k}`, m`er wird mit ${2 * k} multipliziert`),
                        L(m`it is multiplied by ${k}π`, m`er wird mit ${k}π multipliziert`),
                    ]),
                    explain: L(m`$\\pi (${k}r)^2 = ${k * k}\\pi r^2$`, m`$\\pi (${k}r)^2 = ${k * k}\\pi r^2$`),
                };
            }),
        ],
    },
    {
        id: "volume",
        title: L("Cuboids and prisms", "Quader und Prismen"),
        summary: L("Volume and surface area of boxes, and litres.", "Volumen und Oberfläche von Quadern, und Liter."),
        lesson: [
            { type: "math", tex: ["V = a \\cdot b \\cdot c", "O = 2ab + 2ac + 2bc"] },
            {
                type: "text",
                text: L(
                    "A **prism** is a base shape pushed straight up: $V = G \\cdot h$ (area of the base times height). The cuboid is the prism with a rectangle as base. $O$ is the surface area: all faces added up.",
                    "Ein **Prisma** ist eine Grundfläche, senkrecht nach oben geschoben: $V = G \\cdot h$ (Grundfläche mal Höhe). Der Quader ist das Prisma mit Rechteck als Grundfläche. $O$ ist die Oberfläche: alle Seitenflächen zusammen.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "$1\\,\\ell = 1\\,\\text{dm}^3 = 1000\\,\\text{cm}^3$, and $1\\,\\text{m}^3 = 1000\\,\\ell$.",
                    "$1\\,\\ell = 1\\,\\text{dm}^3 = 1000\\,\\text{cm}^3$, und $1\\,\\text{m}^3 = 1000\\,\\ell$.",
                ),
            },
        ],
        tasks: [
            gen("cuboid", rng => {
                const [a, b, c] = [rng.int(2, 12), rng.int(2, 10), rng.int(2, 9)];
                return {
                    kind: "number",
                    prompt: L(
                        m`A box is $${a}$ cm long, $${b}$ cm wide and $${c}$ cm high. What is its volume?`,
                        m`Eine Schachtel ist $${a}$ cm lang, $${b}$ cm breit und $${c}$ cm hoch. Wie groß ist ihr Volumen?`,
                    ),
                    fields: [{ answer: a * b * c, unit: "cm³" }],
                    explain: L(
                        m`$${a} \\cdot ${b} \\cdot ${c} = ${a * b * c}$ cm³`,
                        m`$${a} \\cdot ${b} \\cdot ${c} = ${a * b * c}$ cm³`,
                    ),
                };
            }),
            gen("surface", rng => {
                const [a, b, c] = [rng.int(2, 10), rng.int(2, 8), rng.int(2, 6)];
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the surface area of a cuboid with edges $${a}$ cm, $${b}$ cm and $${c}$ cm?`,
                        m`Wie groß ist die Oberfläche eines Quaders mit den Kanten $${a}$ cm, $${b}$ cm und $${c}$ cm?`,
                    ),
                    fields: [{ answer: 2 * (a * b + a * c + b * c), unit: "cm²" }],
                    explain: L(
                        m`$2 \\cdot ${a * b} + 2 \\cdot ${a * c} + 2 \\cdot ${b * c} = ${2 * (a * b + a * c + b * c)}$ cm²`,
                        m`$2 \\cdot ${a * b} + 2 \\cdot ${a * c} + 2 \\cdot ${b * c} = ${2 * (a * b + a * c + b * c)}$ cm²`,
                    ),
                };
            }),
            gen("litres", rng => {
                const [a, b, c] = [rng.int(2, 8) * 10, rng.int(2, 6) * 10, rng.int(2, 6) * 10];
                return {
                    kind: "number",
                    prompt: L(
                        m`An aquarium is $${a}$ cm long, $${b}$ cm wide and $${c}$ cm high. How many litres of water fit into it?`,
                        m`Ein Aquarium ist $${a}$ cm lang, $${b}$ cm breit und $${c}$ cm hoch. Wie viele Liter Wasser passen hinein?`,
                    ),
                    fields: [{ answer: (a * b * c) / 1000, unit: "ℓ" }],
                    explain: L(
                        m`$${a} \\cdot ${b} \\cdot ${c} = ${a * b * c}$ cm³ $= ${num((a * b * c) / 1000)}\\,\\ell$`,
                        m`$${a} \\cdot ${b} \\cdot ${c} = ${a * b * c}$ cm³ $= ${num((a * b * c) / 1000)}\\,\\ell$`,
                    ),
                };
            }),
            gen("prism", rng => {
                const g = rng.int(2, 10);
                const h = rng.int(2, 8);
                const length = rng.int(3, 15);
                return {
                    kind: "number",
                    prompt: L(
                        m`A tent is a prism. Its front is a triangle with base $${g}$ dm and height $${h}$ dm, and it is $${length}$ dm long. What is its volume?`,
                        m`Ein Zelt ist ein Prisma. Seine Vorderseite ist ein Dreieck mit Grundseite $${g}$ dm und Höhe $${h}$ dm, und es ist $${length}$ dm lang. Wie groß ist sein Volumen?`,
                    ),
                    fields: [{ answer: ((g * h) / 2) * length, unit: "dm³" }],
                    explain: L(
                        m`$G = \\frac{1}{2} \\cdot ${g} \\cdot ${h} = ${num((g * h) / 2)}$, $V = ${num((g * h) / 2)} \\cdot ${length} = ${num(((g * h) / 2) * length)}$ dm³`,
                        m`$G = \\frac{1}{2} \\cdot ${g} \\cdot ${h} = ${num((g * h) / 2)}$, $V = ${num((g * h) / 2)} \\cdot ${length} = ${num(((g * h) / 2) * length)}$ dm³`,
                    ),
                };
            }),
        ],
    },
    {
        id: "symmetry-transformations",
        title: L("Reflections, translations, rotations", "Spiegeln, Verschieben, Drehen"),
        summary: L(
            "Moving shapes in the coordinate plane without changing them.",
            "Figuren im Koordinatensystem bewegen, ohne sie zu verändern.",
        ),
        lesson: [
            {
                type: "table",
                head: [L("Move", "Abbildung", "reflection, rotation, translation"), L("Rule", "Regel")],
                rows: [
                    [L("reflect in the y-axis", "an der y-Achse spiegeln"), "$(x \\mid y) \\to (-x \\mid y)$"],
                    [L("reflect in the x-axis", "an der x-Achse spiegeln"), "$(x \\mid y) \\to (x \\mid -y)$"],
                    [L("translate by (a|b)", "um (a|b) verschieben"), "$(x \\mid y) \\to (x + a \\mid y + b)$"],
                    [L("rotate 180° about O", "um 180° um O drehen"), "$(x \\mid y) \\to (-x \\mid -y)$"],
                    [
                        L("rotate 90° anticlockwise about O", "um 90° gegen den Uhrzeigersinn um O drehen"),
                        "$(x \\mid y) \\to (-y \\mid x)$",
                    ],
                ],
            },
            {
                type: "figure",
                figure: {
                    view: [-6, 6, -4, 5],
                    items: [
                        {
                            kind: "polygon",
                            points: [
                                [1, 1],
                                [4, 1],
                                [2, 4],
                            ],
                            tone: "cyan",
                            fill: true,
                            labels: ["A", "B", "C"],
                        },
                        {
                            kind: "polygon",
                            points: [
                                [-1, 1],
                                [-4, 1],
                                [-2, 4],
                            ],
                            tone: "lime",
                            fill: true,
                            labels: ["A'", "B'", "C'"],
                        },
                    ],
                },
                caption: L(
                    "Reflected in the y-axis: every x changes its sign.",
                    "An der y-Achse gespiegelt: Jedes x wechselt sein Vorzeichen.",
                ),
            },
            {
                type: "text",
                text: L(
                    "Reflections, translations and rotations keep lengths and angles: image and original are **congruent**.",
                    "Spiegelung, Verschiebung und Drehung erhalten Längen und Winkel: Bild und Original sind **deckungsgleich** (kongruent).",
                ),
            },
            {
                type: "text",
                text: L(
                    "A shape has an **axis of symmetry** when reflecting it in that line gives the same shape again: the letter A has one, H has two. It is **point symmetric** when a turn by 180° gives the same shape again, like the letter N.",
                    "Eine Figur hat eine **Symmetrieachse**, wenn das Spiegeln an dieser Geraden wieder dieselbe Figur ergibt: Der Buchstabe A hat eine, H hat zwei. **Punktsymmetrisch** ist sie, wenn eine Drehung um 180° wieder dieselbe Figur ergibt, wie beim Buchstaben N.",
                ),
            },
        ],
        tasks: [
            gen("reflect", rng => {
                const axis = rng.pick(["x", "y"] as const);
                const a: Pt = [rng.int(1, 5), rng.int(1, 4)];
                const b: Pt = [rng.int(1, 5), rng.int(-3, 0)];
                const image = (p: Pt): Pt => (axis === "y" ? [-p[0], p[1]] : [p[0], -p[1]]);
                return {
                    kind: "points",
                    prompt: L(
                        m`Reflect the segment $AB$ in the ${axis}-axis: place $A'$ and $B'$.`,
                        m`Spiegle die Strecke $AB$ an der ${axis}-Achse: Setze $A'$ und $B'$.`,
                    ),
                    view: [-6, 6, -5, 5],
                    items: [
                        { kind: "segment", from: a, to: b, tone: "cyan" },
                        { kind: "point", at: a, label: "A" },
                        { kind: "point", at: b, label: "B" },
                    ],
                    answer: [image(a), image(b)],
                    explain: L(
                        m`$A'(${image(a)[0]} \\mid ${image(a)[1]})$, $B'(${image(b)[0]} \\mid ${image(b)[1]})$`,
                        m`$A'(${image(a)[0]} \\mid ${image(a)[1]})$, $B'(${image(b)[0]} \\mid ${image(b)[1]})$`,
                    ),
                };
            }),
            gen("translate", rng => {
                const p: Pt = [rng.int(-2, 2), rng.int(-2, 2)];
                const v: Pt = [rng.nonzero(-3, 3), rng.nonzero(-2, 2)];
                const image: Pt = [p[0] + v[0], p[1] + v[1]];
                return {
                    kind: "points",
                    prompt: L(
                        m`Translate $P(${p[0]} \\mid ${p[1]})$ by the vector $\\binom{${v[0]}}{${v[1]}}$. Place $P'$.`,
                        m`Verschiebe $P(${p[0]} \\mid ${p[1]})$ um den Vektor $\\binom{${v[0]}}{${v[1]}}$. Setze $P'$.`,
                    ),
                    view: [-6, 6, -5, 5],
                    items: [{ kind: "point", at: p, label: "P" }],
                    answer: [image],
                    explain: L(
                        m`$P'(${p[0]} ${v[0] < 0 ? "-" : "+"} ${Math.abs(v[0])} \\mid ${p[1]} ${v[1] < 0 ? "-" : "+"} ${Math.abs(v[1])}) = P'(${image[0]} \\mid ${image[1]})$`,
                        m`$P'(${p[0]} ${v[0] < 0 ? "-" : "+"} ${Math.abs(v[0])} \\mid ${p[1]} ${v[1] < 0 ? "-" : "+"} ${Math.abs(v[1])}) = P'(${image[0]} \\mid ${image[1]})$`,
                    ),
                };
            }),
            gen("rotate", rng => {
                const p: Pt = [rng.nonzero(-4, 4), rng.nonzero(-4, 4)];
                const quarter = rng.bool();
                const image: Pt = quarter ? [-p[1], p[0]] : [-p[0], -p[1]];
                return {
                    kind: "number",
                    prompt: quarter
                        ? L(
                              m`Rotate $P(${p[0]} \\mid ${p[1]})$ by 90° anticlockwise about the origin. Where does it land?`,
                              m`Drehe $P(${p[0]} \\mid ${p[1]})$ um 90° gegen den Uhrzeigersinn um den Ursprung. Wo landet er?`,
                          )
                        : L(
                              m`Rotate $P(${p[0]} \\mid ${p[1]})$ by 180° about the origin. Where does it land?`,
                              m`Drehe $P(${p[0]} \\mid ${p[1]})$ um 180° um den Ursprung. Wo landet er?`,
                          ),
                    fields: [
                        { label: "$x' =$", answer: image[0], form: "integer" },
                        { label: "$y' =$", answer: image[1], form: "integer" },
                    ],
                    explain: L(
                        m`${quarter ? "$(x \\mid y) \\to (-y \\mid x)$" : "$(x \\mid y) \\to (-x \\mid -y)$"}: $P'(${image[0]} \\mid ${image[1]})$`,
                        m`${quarter ? "$(x \\mid y) \\to (-y \\mid x)$" : "$(x \\mid y) \\to (-x \\mid -y)$"}: $P'(${image[0]} \\mid ${image[1]})$`,
                    ),
                };
            }),
            gen("axes-of-symmetry", rng => {
                const shapes = [
                    {
                        question: L(
                            "How many axes of symmetry does a square have?",
                            "Wie viele Symmetrieachsen hat ein Quadrat?",
                        ),
                        n: 4,
                    },
                    {
                        question: L(
                            "How many axes of symmetry does a rectangle (not a square) have?",
                            "Wie viele Symmetrieachsen hat ein Rechteck (kein Quadrat)?",
                        ),
                        n: 2,
                    },
                    {
                        question: L(
                            "How many axes of symmetry does an equilateral triangle have?",
                            "Wie viele Symmetrieachsen hat ein gleichseitiges Dreieck?",
                        ),
                        n: 3,
                    },
                    {
                        question: L(
                            "How many axes of symmetry does an isosceles triangle (not equilateral) have?",
                            "Wie viele Symmetrieachsen hat ein gleichschenkliges Dreieck (nicht gleichseitig)?",
                        ),
                        n: 1,
                    },
                    {
                        question: L(
                            "How many axes of symmetry does a regular hexagon have?",
                            "Wie viele Symmetrieachsen hat ein regelmäßiges Sechseck?",
                        ),
                        n: 6,
                    },
                    {
                        question: L(
                            "How many axes of symmetry does a parallelogram (not a rectangle or rhombus) have?",
                            "Wie viele Symmetrieachsen hat ein Parallelogramm (kein Rechteck, keine Raute)?",
                        ),
                        n: 0,
                    },
                    {
                        question: L(
                            "How many axes of symmetry does a rhombus (not a square) have?",
                            "Wie viele Symmetrieachsen hat eine Raute (kein Quadrat)?",
                        ),
                        n: 2,
                    },
                ];
                const shape = rng.pick(shapes);
                return {
                    kind: "number",
                    prompt: shape.question,
                    fields: [{ answer: shape.n, form: "integer" }],
                    explain:
                        shape.n === 0
                            ? L(
                                  "0 axes. A parallelogram only has point symmetry.",
                                  "0 Achsen. Ein Parallelogramm ist nur punktsymmetrisch.",
                              )
                            : shape.n === 1
                              ? L("1 axis.", "1 Achse.", "axis of symmetry")
                              : L(m`${shape.n} axes.`, m`${shape.n} Achsen.`, "axes of symmetry"),
                };
            }),
        ],
    },
    {
        id: "units",
        title: L("Units and conversions", "Einheiten umrechnen"),
        summary: L(
            "Length, area, volume, mass and time: what the factors are and why.",
            "Länge, Fläche, Volumen, Masse und Zeit: welche Faktoren und warum.",
        ),
        lesson: [
            {
                type: "table",
                head: [
                    L("Quantity", "Größe"),
                    L("Steps", "Stufen", "units from small to large"),
                    L("Factor", "Faktor", "between neighbouring units"),
                ],
                rows: [
                    [L("length", "Länge"), "mm, cm, dm, m, km", L("10 (m to km: 1000)", "10 (m zu km: 1000)")],
                    [L("area", "Fläche"), "mm², cm², dm², m²", "100"],
                    [L("volume", "Volumen"), "mm³, cm³, dm³, m³", "1000"],
                    [L("mass", "Masse"), "mg, g, kg, t", "1000"],
                    [L("time", "Zeit"), "s, min, h", "60"],
                ],
            },
            {
                type: "text",
                text: L(
                    "Why 100 for areas? A square of $1\\,\\text{dm}$ side is $10 \\cdot 10 = 100$ squares of $1\\,\\text{cm}$. For volumes it is $10 \\cdot 10 \\cdot 10 = 1000$.",
                    "Warum 100 bei Flächen? Ein Quadrat mit $1\\,\\text{dm}$ Seite besteht aus $10 \\cdot 10 = 100$ Quadraten mit $1\\,\\text{cm}$ Seite. Bei Volumen sind es $10 \\cdot 10 \\cdot 10 = 1000$.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "To a smaller unit the number gets bigger: $3.5\\,\\text{m} = 350\\,\\text{cm}$.",
                    "Zur kleineren Einheit wird die Zahl größer: $3.5\\,\\text{m} = 350\\,\\text{cm}$.",
                ),
            },
        ],
        tasks: [
            gen("length", rng => {
                const cases = [
                    { from: "m", to: "cm", f: 100 },
                    { from: "km", to: "m", f: 1000 },
                    { from: "cm", to: "mm", f: 10 },
                    { from: "m", to: "mm", f: 1000 },
                ];
                const c = rng.pick(cases);
                const value = rng.int(5, 95) / 10;
                return {
                    kind: "number",
                    prompt: L(
                        m`Convert $${num(value)}\\,\\text{${c.from}}$ to ${c.to}.`,
                        m`Rechne $${num(value)}\\,\\text{${c.from}}$ in ${c.to} um.`,
                    ),
                    fields: [{ answer: round(value * c.f, 6), unit: c.to }],
                    explain: L(
                        m`$1\\,\\text{${c.from}} = ${c.f}\\,\\text{${c.to}}$: $${num(value)} \\cdot ${c.f} = ${num(round(value * c.f, 6))}$`,
                        m`$1\\,\\text{${c.from}} = ${c.f}\\,\\text{${c.to}}$: $${num(value)} \\cdot ${c.f} = ${num(round(value * c.f, 6))}$`,
                    ),
                };
            }),
            gen("area", rng => {
                const value = rng.int(2, 90);
                const down = rng.bool();
                return down
                    ? {
                          kind: "number",
                          prompt: L(
                              m`Convert $${value}\\,\\text{dm}^2$ to cm².`,
                              m`Rechne $${value}\\,\\text{dm}^2$ in cm² um.`,
                          ),
                          fields: [{ answer: value * 100, unit: "cm²" }],
                          explain: L(
                              m`$1\\,\\text{dm}^2 = 100\\,\\text{cm}^2$: $${value * 100}\\,\\text{cm}^2$`,
                              m`$1\\,\\text{dm}^2 = 100\\,\\text{cm}^2$: $${value * 100}\\,\\text{cm}^2$`,
                          ),
                      }
                    : {
                          kind: "number",
                          prompt: L(
                              m`Convert $${value * 100}\\,\\text{cm}^2$ to dm².`,
                              m`Rechne $${value * 100}\\,\\text{cm}^2$ in dm² um.`,
                          ),
                          fields: [{ answer: value, unit: "dm²" }],
                          explain: L(
                              m`$100\\,\\text{cm}^2 = 1\\,\\text{dm}^2$: $${value}\\,\\text{dm}^2$`,
                              m`$100\\,\\text{cm}^2 = 1\\,\\text{dm}^2$: $${value}\\,\\text{dm}^2$`,
                          ),
                      };
            }),
            gen("volume", rng => {
                const tenths = rng.int(2, 40);
                // Not "1 litres"
                const value = (tenths === 10 ? 11 : tenths) / 10;
                return {
                    kind: "number",
                    prompt: L(
                        m`How many cm³ are $${num(value)}$ litres?`,
                        m`Wie viele cm³ sind $${num(value)}$ Liter?`,
                    ),
                    fields: [{ answer: round(value * 1000, 6), unit: "cm³" }],
                    explain: L(
                        m`$1\\,\\ell = 1\\,\\text{dm}^3 = 1000\\,\\text{cm}^3$: $${num(round(value * 1000, 6))}\\,\\text{cm}^3$`,
                        m`$1\\,\\ell = 1\\,\\text{dm}^3 = 1000\\,\\text{cm}^3$: $${num(round(value * 1000, 6))}\\,\\text{cm}^3$`,
                    ),
                };
            }),
            gen("time", rng => {
                const hours = rng.int(1, 4);
                const minutes = rng.int(1, 11) * 5;
                return {
                    kind: "number",
                    prompt: L(
                        m`How many minutes are $${hours}$ h $${minutes}$ min?`,
                        m`Wie viele Minuten sind $${hours}$ h $${minutes}$ min?`,
                    ),
                    fields: [{ answer: hours * 60 + minutes, unit: "min" }],
                    explain: L(
                        m`$${hours} \\cdot 60 + ${minutes} = ${hours * 60 + minutes}$ min`,
                        m`$${hours} \\cdot 60 + ${minutes} = ${hours * 60 + minutes}$ min`,
                    ),
                };
            }),
            gen("which-factor", rng => {
                const kind = rng.pick(["area", "volume"] as const);
                return {
                    kind: "choice",
                    prompt:
                        kind === "area"
                            ? L("How many cm² are 1 m²?", "Wie viele cm² sind 1 m²?")
                            : L("How many cm³ are 1 m³?", "Wie viele cm³ sind 1 m³?"),
                    options: choices(
                        rng,
                        kind === "area" ? "$10\\,000$" : "$1\\,000\\,000$",
                        kind === "area"
                            ? ["$100$", "$1000$", "$1\\,000\\,000$"]
                            : ["$1000$", "$10\\,000$", "$100\\,000$"],
                    ),
                    explain:
                        kind === "area"
                            ? L(
                                  "$100 \\cdot 100 = 10\\,000$: two steps of 100.",
                                  "$100 \\cdot 100 = 10\\,000$: zwei Stufen zu je 100.",
                              )
                            : L(
                                  "$100^3 = 1\\,000\\,000$: two steps of 1000.",
                                  "$100^3 = 1\\,000\\,000$: zwei Stufen zu je 1000.",
                              ),
                };
            }),
        ],
    },
];
