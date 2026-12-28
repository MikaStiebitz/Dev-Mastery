import { choices, fracInput, fracTex, gen, L, m, num, paren, poly, same, signed } from "./build";
import type { Level } from "./types";

/** Course 9, upper school and first semester: vectors, matrices, linear systems, eigenvalues. */

type Vec = number[];
type Mat = number[][];

const vecTex = (v: readonly number[]) => `\\begin{pmatrix} ${v.map(num).join(" \\\\ ")} \\end{pmatrix}`;
const matTex = (m: readonly (readonly number[])[]) =>
    `\\begin{pmatrix} ${m.map(row => row.map(num).join(" & ")).join(" \\\\ ")} \\end{pmatrix}`;
const dot = (a: Vec, b: Vec) => a.reduce((sum, x, i) => sum + x * b[i]!, 0);
const cross = (a: Vec, b: Vec): Vec => [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
];
const matMul = (a: Mat, b: Mat): Mat =>
    a.map(row => b[0]!.map((_, j) => row.reduce((sum, x, k) => sum + x * b[k]![j]!, 0)));
const det2 = (m: Mat) => m[0]![0]! * m[1]![1]! - m[0]![1]! * m[1]![0]!;
const det3 = (m: Mat) =>
    m[0]![0]! * (m[1]![1]! * m[2]![2]! - m[1]![2]! * m[2]![1]!) -
    m[0]![1]! * (m[1]![0]! * m[2]![2]! - m[1]![2]! * m[2]![0]!) +
    m[0]![2]! * (m[1]![0]! * m[2]![1]! - m[1]![1]! * m[2]![0]!);

type R = { int(a: number, b: number): number; nonzero(a: number, b: number): number };
const randomVec = (rng: R, n: number, range = 5): Vec => Array.from({ length: n }, () => rng.int(-range, range));
const randomMat = (rng: R, rows: number, columns: number, range = 4): Mat =>
    Array.from({ length: rows }, () => randomVec(rng, columns, range));
const fields = (values: readonly number[], labels?: readonly string[]) =>
    values.map((answer, i) => ({ answer, ...(labels ? { label: labels[i] } : {}) }));

/** A coefficient in front of a term: 1 and -1 show only their sign. */
const lead = (value: number): string => (value === 1 ? "" : value === -1 ? "-" : num(value));

/** The same for a later term: "+ ", "- ", "+ 3", "- 3". */
const more = (value: number): string => (Math.abs(value) === 1 ? (value < 0 ? "- " : "+ ") : signed(value));

/** The left side of a plane equation, n1 x1 + n2 x2 + n3 x3, without zero terms and without "1x". */
function planeTex(n: readonly number[]): string {
    const parts: string[] = [];
    n.forEach((c, i) => {
        if (c === 0) return;
        parts.push(`${parts.length === 0 ? lead(c) : more(c)}x_${i + 1}`);
    });
    return parts.join(" ");
}

/** a1 * b1 + a2 * b2 + ... written out with the numbers. */
const dotTex = (a: readonly number[], b: readonly number[]) =>
    a.map((x, i) => `${paren(x)} \\cdot ${paren(b[i]!)}`).join(" + ");

const add = (a: Vec, b: Vec): Vec => a.map((x, i) => x + b[i]!);
const times = (r: number, a: Vec): Vec => a.map(x => r * x || 0);
const isZero = (a: Vec) => a.every(x => x === 0);
const gcdOf2 = (a: number, b: number): number => (b === 0 ? a : gcdOf2(b, a % b));
const gcdOf = (a: Vec): number => a.reduce((x, y) => gcdOf2(x, Math.abs(y)), 0) || 1;
const length = (a: Vec) => Math.sqrt(dot(a, a));
/** A vector that is not zero. */
const direction = (rng: R, range = 3): Vec => {
    let v = randomVec(rng, 3, range);
    while (isZero(v)) v = randomVec(rng, 3, range);
    return v;
};
/** A vector that is no multiple of v. */
const skewTo = (rng: R, v: Vec): Vec => {
    let w = direction(rng);
    while (isZero(cross(v, w))) w = direction(rng);
    return w;
};
const lineTex = (name: string, p: Vec, parameter: string, u: Vec) =>
    `${name}: \\vec{x} = ${vecTex(p)} + ${parameter} ${vecTex(u)}`;
const degrees = (radians: number) => (radians * 180) / Math.PI;
/** The angle of two directions, 0° to 90°; `sine` for the angle between a line and a plane. */
const between = (a: Vec, b: Vec, sine = false) => {
    const value = Math.min(1, Math.abs(dot(a, b)) / (length(a) * length(b)));
    return degrees(sine ? Math.asin(value) : Math.acos(value));
};
/** A fraction under the bars, over the two lengths. */
const angleTex = (fn: "cos" | "sin", a: Vec, b: Vec) =>
    `\\${fn}\\varphi = \\frac{|${dot(a, b)}|}{\\sqrt{${dot(a, a)}} \\cdot \\sqrt{${dot(b, b)}}}`;
const angleField = (angle: number) => ({
    label: "$\\varphi \\approx$",
    answer: Math.round(angle * 10) / 10,
    tol: 0.051,
    unit: "°",
});

export const LINEAR_ALGEBRA: readonly Level[] = [
    {
        id: "vectors",
        title: L("Vectors", "Vektoren"),
        summary: L(
            "Arrows with direction and length: adding, scaling, length.",
            "Pfeile mit Richtung und Länge: addieren, vervielfachen, Länge.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A **vector** $\\vec{v} = \\binom{3}{2}$ is a shift: 3 right, 2 up. It has no fixed place. Vectors add tip to tail, and a number stretches them.",
                    "Ein **Vektor** $\\vec{v} = \\binom{3}{2}$ ist eine Verschiebung: 3 nach rechts, 2 nach oben. Er hat keinen festen Ort. Vektoren addiert man Spitze an Fuß, eine Zahl streckt sie.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-1, 7, -1, 5],
                    items: [
                        { kind: "vector", to: [3, 1], tone: "cyan", label: "a" },
                        { kind: "vector", from: [3, 1], to: [5, 4], tone: "lime", label: "b" },
                        { kind: "vector", to: [5, 4], tone: "coral", label: "a + b" },
                    ],
                },
            },
            {
                type: "math",
                tex: [
                    "\\vec{a} + \\vec{b} = \\begin{pmatrix} a_1 + b_1 \\\\ a_2 + b_2 \\end{pmatrix} \\qquad r \\cdot \\vec{a} = \\begin{pmatrix} r a_1 \\\\ r a_2 \\end{pmatrix}",
                    "|\\vec{a}| = \\sqrt{a_1^2 + a_2^2 + a_3^2}",
                    "\\overrightarrow{AB} = B - A",
                ],
            },
        ],
        tasks: [
            gen("combination", rng => {
                const a = randomVec(rng, 3);
                const b = randomVec(rng, 3);
                const r = rng.nonzero(-3, 3);
                const s = rng.nonzero(-3, 3);
                const result = a.map((x, i) => r * x + s * b[i]!);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $${lead(r)}${vecTex(a)} ${s < 0 ? "-" : "+"} ${Math.abs(s) === 1 ? "" : num(Math.abs(s))}${vecTex(b)}$.`,
                        m`Berechne $${lead(r)}${vecTex(a)} ${s < 0 ? "-" : "+"} ${Math.abs(s) === 1 ? "" : num(Math.abs(s))}${vecTex(b)}$.`,
                    ),
                    fields: fields(result),
                    columns: 1,
                    explain: L(
                        m`Component by component. The first: $${paren(r)} \\cdot ${paren(a[0]!)} + ${paren(s)} \\cdot ${paren(b[0]!)} = ${result[0]!}$. The others work the same way: $${vecTex(result)}$`,
                        m`Komponentenweise. Die erste: $${paren(r)} \\cdot ${paren(a[0]!)} + ${paren(s)} \\cdot ${paren(b[0]!)} = ${result[0]!}$. Die anderen gehen genauso: $${vecTex(result)}$`,
                    ),
                };
            }),
            gen("between", rng => {
                const a = randomVec(rng, 3);
                const b = randomVec(rng, 3);
                const ab = b.map((x, i) => x - a[i]!);
                return {
                    kind: "number",
                    prompt: L(
                        m`$A(${a.join(" \\mid ")})$, $B(${b.join(" \\mid ")})$. Calculate $\\overrightarrow{AB}$.`,
                        m`$A(${a.join(" \\mid ")})$, $B(${b.join(" \\mid ")})$. Berechne $\\overrightarrow{AB}$.`,
                    ),
                    fields: fields(ab),
                    columns: 1,
                    explain: L(
                        m`End point minus start point: $\\overrightarrow{AB} = ${vecTex(b)} - ${vecTex(a)} = ${vecTex(ab)}$`,
                        m`Endpunkt minus Anfangspunkt: $\\overrightarrow{AB} = ${vecTex(b)} - ${vecTex(a)} = ${vecTex(ab)}$`,
                    ),
                };
            }),
            gen("length", rng => {
                const v = rng
                    .pick([
                        [1, 2, 2],
                        [2, 3, 6],
                        [1, 4, 8],
                        [2, 6, 9],
                        [4, 4, 7],
                        [2, 10, 11],
                        [6, 6, 7],
                    ])
                    .map(x => x * (rng.int(0, 1) ? -1 : 1));
                const length = Math.round(Math.hypot(...v));
                return {
                    kind: "number",
                    prompt: L(m`How long is $${vecTex(v)}$?`, m`Wie lang ist $${vecTex(v)}$?`),
                    fields: [{ label: "$|\\vec{v}| =$", answer: length }],
                    explain: L(
                        m`$\\sqrt{${v.map(x => `${paren(x)}^2`).join(" + ")}} = \\sqrt{${length * length}} = ${length}$`,
                        m`$\\sqrt{${v.map(x => `${paren(x)}^2`).join(" + ")}} = \\sqrt{${length * length}} = ${length}$`,
                    ),
                };
            }),
            gen("draw-sum", rng => {
                let a: [number, number] = [rng.int(-3, 3), rng.int(-3, 3)];
                let b: [number, number] = [rng.int(-3, 3), rng.int(-3, 3)];
                // Two visible arrows that do not lie on top of each other, and a sum that is not the origin.
                const flat = (v: [number, number]) => v[0] === 0 && v[1] === 0;
                while (flat(a) || flat(b) || a[0] * b[1] === a[1] * b[0]) {
                    a = [rng.int(-3, 3), rng.int(-3, 3)];
                    b = [rng.int(-3, 3), rng.int(-3, 3)];
                }
                return {
                    kind: "points",
                    prompt: L(
                        `Starting at the origin, where does the tip of $\\vec{a} + \\vec{b}$ land? Place it.`,
                        `Vom Ursprung aus: Wo landet die Spitze von $\\vec{a} + \\vec{b}$? Setze sie.`,
                    ),
                    view: [-7, 7, -7, 7],
                    items: [
                        { kind: "vector", to: a, tone: "cyan", label: "a" },
                        { kind: "vector", to: b, tone: "lime", label: "b" },
                    ],
                    answer: [[a[0] + b[0], a[1] + b[1]]],
                    explain: L(
                        m`Put $\\vec{b}$ at the tip of $\\vec{a}$, or add the components: $\\binom{${a[0]}}{${a[1]}} + \\binom{${b[0]}}{${b[1]}} = \\binom{${a[0] + b[0]}}{${a[1] + b[1]}}$`,
                        m`Hänge $\\vec{b}$ an die Spitze von $\\vec{a}$ oder addiere die Komponenten: $\\binom{${a[0]}}{${a[1]}} + \\binom{${b[0]}}{${b[1]}} = \\binom{${a[0] + b[0]}}{${a[1] + b[1]}}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "dot-product",
        title: L("Dot product and angles", "Skalarprodukt und Winkel"),
        summary: L(
            "Multiplying vectors to a number: orthogonality and the angle between vectors.",
            "Vektoren zu einer Zahl multiplizieren: Orthogonalität und der Winkel zwischen Vektoren.",
        ),
        lesson: [
            {
                type: "math",
                tex: [
                    "\\vec{a} \\cdot \\vec{b} = a_1 b_1 + a_2 b_2 + a_3 b_3",
                    "\\cos\\varphi = \\frac{\\vec{a} \\cdot \\vec{b}}{|\\vec{a}| \\cdot |\\vec{b}|}",
                ],
            },
            {
                type: "text",
                text: L(
                    "Two vectors are **orthogonal** (at a right angle) exactly when their dot product is $0$. A positive dot product means an angle under 90°, a negative one over 90°.",
                    "Zwei Vektoren sind **orthogonal** (stehen senkrecht), genau wenn ihr Skalarprodukt $0$ ist. Ein positives Skalarprodukt heißt Winkel unter 90°, ein negatives über 90°.",
                ),
            },
        ],
        tasks: [
            gen("compute", rng => {
                const a = randomVec(rng, 3);
                const b = randomVec(rng, 3);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $${vecTex(a)} \\cdot ${vecTex(b)}$.`,
                        m`Berechne $${vecTex(a)} \\cdot ${vecTex(b)}$.`,
                    ),
                    fields: [{ answer: dot(a, b), form: "integer" }],
                    explain: L(
                        m`$${a.map((x, i) => `${paren(x)} \\cdot ${paren(b[i]!)}`).join(" + ")} = ${dot(a, b)}$`,
                        m`$${a.map((x, i) => `${paren(x)} \\cdot ${paren(b[i]!)}`).join(" + ")} = ${dot(a, b)}$`,
                    ),
                };
            }),
            gen("orthogonal", rng => {
                const a = [rng.nonzero(-4, 4), rng.nonzero(-4, 4), rng.int(-4, 4)];
                const b1 = rng.int(-4, 4);
                const b3 = rng.int(-4, 4);
                // a·b = 0 with b = (b1, t, b3): t = -(a1 b1 + a3 b3) / a2
                const numerator = -(a[0]! * b1 + a[2]! * b3);
                // Thirds have no finite decimal, so a rounded one counts too.
                const rounds = !Number.isInteger((numerator / a[1]!) * 1000);
                const note = rounds
                    ? L(
                          " Give a fraction or round to three decimals.",
                          " Gib einen Bruch an oder runde auf drei Nachkommastellen.",
                      )
                    : same("");
                return {
                    kind: "number",
                    prompt: L(
                        m`For which $t$ is $${vecTex(a)}$ orthogonal to $\\begin{pmatrix} ${b1} \\\\ t \\\\ ${b3} \\end{pmatrix}$?${note}`,
                        m`Für welches $t$ ist $${vecTex(a)}$ orthogonal zu $\\begin{pmatrix} ${b1} \\\\ t \\\\ ${b3} \\end{pmatrix}$?${note}`,
                    ),
                    fields: [{ label: "$t =$", answer: fracInput(numerator, a[1]!), ...(rounds && { tol: 0.00051 }) }],
                    explain: L(
                        m`The dot product must be $0$: $${paren(a[0]!)} \\cdot ${paren(b1)} + ${paren(a[1]!)} \\cdot t + ${paren(a[2]!)} \\cdot ${paren(b3)} = 0$, so $${lead(a[1]!)}t = ${numerator}$ and $t = ${fracTex(numerator, a[1]!)}$.`,
                        m`Das Skalarprodukt muss $0$ sein: $${paren(a[0]!)} \\cdot ${paren(b1)} + ${paren(a[1]!)} \\cdot t + ${paren(a[2]!)} \\cdot ${paren(b3)} = 0$, also $${lead(a[1]!)}t = ${numerator}$ und $t = ${fracTex(numerator, a[1]!)}$.`,
                    ),
                };
            }),
            gen("angle", rng => {
                let a = randomVec(rng, 2, 5);
                let b = randomVec(rng, 2, 5);
                while (dot(a, a) === 0 || dot(b, b) === 0) [a, b] = [randomVec(rng, 2, 5), randomVec(rng, 2, 5)];
                const angle = (Math.acos(dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b))) * 180) / Math.PI;
                return {
                    kind: "number",
                    prompt: L(
                        m`What angle lies between $${vecTex(a)}$ and $${vecTex(b)}$? Round to one decimal.`,
                        m`Welcher Winkel liegt zwischen $${vecTex(a)}$ und $${vecTex(b)}$? Runde auf eine Nachkommastelle.`,
                    ),
                    fields: [
                        { label: "$\\varphi \\approx$", answer: Math.round(angle * 10) / 10, tol: 0.051, unit: "°" },
                    ],
                    explain: L(
                        m`$\\cos\\varphi = \\frac{${dot(a, b)}}{\\sqrt{${dot(a, a)}} \\cdot \\sqrt{${dot(b, b)}}}$, $\\varphi \\approx ${num(Math.round(angle * 10) / 10)}°$`,
                        m`$\\cos\\varphi = \\frac{${dot(a, b)}}{\\sqrt{${dot(a, a)}} \\cdot \\sqrt{${dot(b, b)}}}$, $\\varphi \\approx ${num(Math.round(angle * 10) / 10)}°$`,
                    ),
                };
            }),
            gen("sign", rng => {
                const a = randomVec(rng, 3);
                const b = randomVec(rng, 3);
                const d = dot(a, b);
                const options = [
                    { label: L("less than 90°", "kleiner als 90°"), ok: d > 0 },
                    { label: L("exactly 90°", "genau 90°"), ok: d === 0 },
                    { label: L("more than 90°", "größer als 90°"), ok: d < 0 },
                ];
                return {
                    kind: "choice",
                    prompt: L(
                        m`$\\vec{a} \\cdot \\vec{b} = ${d}$ (both not zero). What is the angle between them?`,
                        m`$\\vec{a} \\cdot \\vec{b} = ${d}$ (beide nicht null). Wie groß ist der Winkel zwischen ihnen?`,
                    ),
                    options: options.map(o => (o.ok ? { label: o.label, correct: true as const } : { label: o.label })),
                    explain:
                        d > 0
                            ? L(
                                  "The dot product has the sign of $\\cos\\varphi$. Positive means $\\cos\\varphi > 0$: an angle under 90°.",
                                  "Das Skalarprodukt hat das Vorzeichen von $\\cos\\varphi$. Positiv heißt $\\cos\\varphi > 0$: ein Winkel unter 90°.",
                              )
                            : d < 0
                              ? L(
                                    "The dot product has the sign of $\\cos\\varphi$. Negative means $\\cos\\varphi < 0$: an angle over 90°.",
                                    "Das Skalarprodukt hat das Vorzeichen von $\\cos\\varphi$. Negativ heißt $\\cos\\varphi < 0$: ein Winkel über 90°.",
                                )
                              : L(
                                    "The dot product has the sign of $\\cos\\varphi$. Zero means $\\cos\\varphi = 0$: a right angle.",
                                    "Das Skalarprodukt hat das Vorzeichen von $\\cos\\varphi$. Null heißt $\\cos\\varphi = 0$: ein rechter Winkel.",
                                ),
                };
            }),
        ],
    },
    {
        id: "cross-product",
        title: L("Cross product", "Kreuzprodukt"),
        summary: L(
            "A vector perpendicular to two others, and the area they span.",
            "Ein Vektor senkrecht zu zwei anderen, und die Fläche, die sie aufspannen.",
        ),
        lesson: [
            {
                type: "math",
                tex: "\\vec{a} \\times \\vec{b} = \\begin{pmatrix} a_2 b_3 - a_3 b_2 \\\\ a_3 b_1 - a_1 b_3 \\\\ a_1 b_2 - a_2 b_1 \\end{pmatrix}",
            },
            {
                type: "text",
                text: L(
                    "$\\vec{a} \\times \\vec{b}$ is orthogonal to both, follows the right-hand rule, and its length is the area of the parallelogram spanned by $\\vec{a}$ and $\\vec{b}$. The triangle has half that area.",
                    "$\\vec{a} \\times \\vec{b}$ steht senkrecht auf beiden, folgt der Rechte-Hand-Regel, und seine Länge ist der Flächeninhalt des von $\\vec{a}$ und $\\vec{b}$ aufgespannten Parallelogramms. Das Dreieck hat die Hälfte.",
                ),
            },
            {
                type: "text",
                text: L(
                    "Right-hand rule: point the thumb of your right hand along $\\vec{a}$ and the index finger along $\\vec{b}$. The middle finger then points along $\\vec{a} \\times \\vec{b}$.",
                    "Rechte-Hand-Regel: Daumen der rechten Hand entlang $\\vec{a}$, Zeigefinger entlang $\\vec{b}$. Der Mittelfinger zeigt dann in Richtung $\\vec{a} \\times \\vec{b}$.",
                ),
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Order matters: $\\vec{b} \\times \\vec{a} = -(\\vec{a} \\times \\vec{b})$.",
                    "Die Reihenfolge zählt: $\\vec{b} \\times \\vec{a} = -(\\vec{a} \\times \\vec{b})$.",
                ),
            },
        ],
        tasks: [
            gen("compute", rng => {
                const a = randomVec(rng, 3, 4);
                const b = randomVec(rng, 3, 4);
                const c = cross(a, b);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $${vecTex(a)} \\times ${vecTex(b)}$.`,
                        m`Berechne $${vecTex(a)} \\times ${vecTex(b)}$.`,
                    ),
                    fields: fields(c),
                    columns: 1,
                    explain: L(
                        m`First component: $a_2 b_3 - a_3 b_2 = ${paren(a[1]!)} \\cdot ${paren(b[2]!)} - ${paren(a[2]!)} \\cdot ${paren(b[1]!)} = ${c[0]!}$. The other two follow the same pattern: $${vecTex(c)}$. Check: the dot product with both vectors is 0.`,
                        m`Erste Komponente: $a_2 b_3 - a_3 b_2 = ${paren(a[1]!)} \\cdot ${paren(b[2]!)} - ${paren(a[2]!)} \\cdot ${paren(b[1]!)} = ${c[0]!}$. Die beiden anderen gehen nach demselben Muster: $${vecTex(c)}$. Probe: Das Skalarprodukt mit beiden Vektoren ist 0.`,
                    ),
                };
            }),
            gen("area", rng => {
                let a = randomVec(rng, 3, 4);
                let b = randomVec(rng, 3, 4);
                while (dot(cross(a, b), cross(a, b)) === 0) [a, b] = [randomVec(rng, 3, 4), randomVec(rng, 3, 4)];
                const c = cross(a, b);
                const squared = dot(c, c);
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the area of the parallelogram spanned by $${vecTex(a)}$ and $${vecTex(b)}$? Exactly (a root is fine).`,
                        m`Wie groß ist der Flächeninhalt des von $${vecTex(a)}$ und $${vecTex(b)}$ aufgespannten Parallelogramms? Exakt (eine Wurzel ist in Ordnung).`,
                    ),
                    fields: [{ label: "$A =$", answer: `sqrt(${squared})`, form: "exact" }],
                    explain: L(
                        m`$\\vec{a} \\times \\vec{b} = ${vecTex(c)}$, $A = \\sqrt{${squared}}${Number.isInteger(Math.sqrt(squared)) ? ` = ${Math.sqrt(squared)}` : ` \\approx ${num(Math.round(Math.sqrt(squared) * 100) / 100)}`}$`,
                        m`$\\vec{a} \\times \\vec{b} = ${vecTex(c)}$, $A = \\sqrt{${squared}}${Number.isInteger(Math.sqrt(squared)) ? ` = ${Math.sqrt(squared)}` : ` \\approx ${num(Math.round(Math.sqrt(squared) * 100) / 100)}`}$`,
                    ),
                };
            }),
            gen("order", rng => {
                let c = randomVec(rng, 3, 6);
                while (c.every(x => x === 0)) c = randomVec(rng, 3, 6);
                return {
                    kind: "choice",
                    prompt: L(
                        m`$\\vec{a} \\times \\vec{b} = ${vecTex(c)}$. What is $\\vec{b} \\times \\vec{a}$?`,
                        m`$\\vec{a} \\times \\vec{b} = ${vecTex(c)}$. Was ist $\\vec{b} \\times \\vec{a}$?`,
                    ),
                    options: choices(rng, `$${vecTex(c.map(x => -x))}$`, [
                        `$${vecTex(c)}$`,
                        `$${vecTex([0, 0, 0])}$`,
                        `$${vecTex([c[2]!, c[1]!, c[0]!])}$`,
                    ]),
                    explain: L(
                        "Swapping the factors flips the sign.",
                        "Vertauschen der Faktoren dreht das Vorzeichen um.",
                    ),
                };
            }),
            gen("unit", rng => {
                const axes = [
                    { a: "\\vec{e}_1", b: "\\vec{e}_2", c: [0, 0, 1] },
                    { a: "\\vec{e}_2", b: "\\vec{e}_3", c: [1, 0, 0] },
                    { a: "\\vec{e}_3", b: "\\vec{e}_1", c: [0, 1, 0] },
                    { a: "\\vec{e}_2", b: "\\vec{e}_1", c: [0, 0, -1] },
                ];
                const pick = axes[rng.int(0, axes.length - 1)]!;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $${pick.a} \\times ${pick.b}$ (unit vectors along the axes).`,
                        m`Berechne $${pick.a} \\times ${pick.b}$ (Einheitsvektoren entlang der Achsen).`,
                    ),
                    fields: fields(pick.c),
                    columns: 1,
                    explain: L(
                        m`$${vecTex(pick.c)}$ by the right-hand rule.`,
                        m`$${vecTex(pick.c)}$ nach der Rechte-Hand-Regel.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "lines-planes",
        title: L("Lines and planes in space", "Geraden und Ebenen im Raum"),
        summary: L(
            "Parametric and normal forms, points on lines and planes.",
            "Parameter- und Normalenform, Punkte auf Geraden und Ebenen.",
        ),
        lesson: [
            {
                type: "math",
                tex: [
                    "g: \\vec{x} = \\vec{p} + t \\cdot \\vec{u}",
                    "E: \\vec{n} \\cdot (\\vec{x} - \\vec{p}) = 0 \\iff n_1 x_1 + n_2 x_2 + n_3 x_3 = d",
                ],
            },
            {
                type: "text",
                text: L(
                    "A line needs a point and a direction vector. A plane needs a point and a **normal vector** $\\vec{n}$ orthogonal to it; then $d = \\vec{n} \\cdot \\vec{p}$.",
                    "Eine Gerade braucht einen Punkt und einen Richtungsvektor. Eine Ebene braucht einen Punkt und einen **Normalenvektor** $\\vec{n}$, der senkrecht auf ihr steht; dann ist $d = \\vec{n} \\cdot \\vec{p}$.",
                ),
            },
            {
                type: "math",
                tex: "\\text{distance}(Q, E) = \\frac{|\\vec{n} \\cdot \\vec{q} - d|}{|\\vec{n}|}",
                caption: L(
                    "Distance of a point from a plane (Hesse normal form).",
                    "Abstand eines Punktes von einer Ebene (Hesse'sche Normalform).",
                ),
            },
        ],
        tasks: [
            gen("point-on-line", rng => {
                const p = randomVec(rng, 3);
                const u = randomVec(rng, 3, 3).map((x, i) => (i === 0 && x === 0 ? 1 : x));
                const t = rng.nonzero(-3, 3);
                const q = p.map((x, i) => x + t * u[i]!);
                return {
                    kind: "number",
                    prompt: L(
                        m`$g: \\vec{x} = ${vecTex(p)} + t ${vecTex(u)}$. For which $t$ is the point $Q(${q.join(" \\mid ")})$ reached?`,
                        m`$g: \\vec{x} = ${vecTex(p)} + t ${vecTex(u)}$. Für welches $t$ wird der Punkt $Q(${q.join(" \\mid ")})$ erreicht?`,
                    ),
                    fields: [{ label: "$t =$", answer: t, form: "integer" }],
                    explain: L(
                        m`First component: $${p[0]!} + t \\cdot ${paren(u[0]!)} = ${q[0]!}$, so $t = ${t}$; the others agree.`,
                        m`Erste Komponente: $${p[0]!} + t \\cdot ${paren(u[0]!)} = ${q[0]!}$, also $t = ${t}$; die anderen passen.`,
                    ),
                };
            }),
            gen("plane-d", rng => {
                const n = randomVec(rng, 3, 4).map((x, i) => (i === 2 && x === 0 ? 1 : x));
                const p = randomVec(rng, 3);
                return {
                    kind: "number",
                    prompt: L(
                        m`A plane has normal vector $${vecTex(n)}$ and contains $P(${p.join(" \\mid ")})$. Write it as $${planeTex(n)} = d$: what is $d$?`,
                        m`Eine Ebene hat den Normalenvektor $${vecTex(n)}$ und enthält $P(${p.join(" \\mid ")})$. Schreibe sie als $${planeTex(n)} = d$: Wie groß ist $d$?`,
                    ),
                    fields: [{ label: "$d =$", answer: dot(n, p), form: "integer" }],
                    explain: L(
                        m`$P$ lies in the plane, so its coordinates fit the equation: $d = \\vec{n} \\cdot \\vec{p} = ${dotTex(n, p)} = ${dot(n, p)}$`,
                        m`$P$ liegt in der Ebene, also erfüllen seine Koordinaten die Gleichung: $d = \\vec{n} \\cdot \\vec{p} = ${dotTex(n, p)} = ${dot(n, p)}$`,
                    ),
                };
            }),
            gen("intersection", rng => {
                const n = [rng.nonzero(-3, 3), rng.int(-3, 3), rng.int(-3, 3)];
                const u = [rng.nonzero(-2, 2), rng.int(-2, 2), rng.int(-2, 2)];
                while (dot(n, u) === 0) u[0] = u[0]! + 1;
                const p = randomVec(rng, 3, 4);
                const t = rng.nonzero(-3, 3);
                const s = p.map((x, i) => x + t * u[i]!);
                const d = dot(n, s);
                return {
                    kind: "number",
                    prompt: L(
                        m`Where does $g: \\vec{x} = ${vecTex(p)} + t ${vecTex(u)}$ meet $E: ${planeTex(n)} = ${d}$?`,
                        m`Wo schneidet $g: \\vec{x} = ${vecTex(p)} + t ${vecTex(u)}$ die Ebene $E: ${planeTex(n)} = ${d}$?`,
                    ),
                    fields: fields(s, ["$x_1 =$", "$x_2 =$", "$x_3 =$"]),
                    hint: L(
                        "Put the line into the plane equation and solve for t.",
                        "Setze die Gerade in die Ebenengleichung ein und löse nach t auf.",
                    ),
                    explain: L(
                        m`Putting the line into the plane equation leaves $${dot(n, p) === 0 ? `${lead(dot(n, u))}t` : `${dot(n, p)} ${more(dot(n, u))}t`} = ${d}$, so $t = ${t}$. Put that into the line: $S(${s.join(" \\mid ")})$.`,
                        m`Die Gerade in die Ebenengleichung eingesetzt ergibt $${dot(n, p) === 0 ? `${lead(dot(n, u))}t` : `${dot(n, p)} ${more(dot(n, u))}t`} = ${d}$, also $t = ${t}$. Das in die Gerade eingesetzt: $S(${s.join(" \\mid ")})$.`,
                    ),
                };
            }),
            gen("distance", rng => {
                const n = rng.pick([
                    [1, 2, 2],
                    [2, 3, 6],
                    [2, 1, 2],
                    [1, 4, 8],
                    [0, 3, 4],
                ]);
                const length = Math.round(Math.hypot(...n));
                const d = rng.int(-10, 10);
                const q = randomVec(rng, 3, 4);
                const value = Math.abs(dot(n, q) - d) / length;
                return {
                    kind: "number",
                    prompt: L(
                        m`How far is $Q(${q.join(" \\mid ")})$ from the plane $${planeTex(n)} = ${d}$? Give a fraction or round to two decimals.`,
                        m`Wie weit ist $Q(${q.join(" \\mid ")})$ von der Ebene $${planeTex(n)} = ${d}$ entfernt? Gib einen Bruch an oder runde auf zwei Nachkommastellen.`,
                    ),
                    fields: [{ answer: fracInput(Math.abs(dot(n, q) - d), length), tol: 0.0051 }],
                    explain: L(
                        m`Put $Q$ into the left side: $${dot(n, q)}$. The normal vector has length $\\sqrt{${dot(n, n)}} = ${length}$. Distance: $\\frac{|${dot(n, q)}${d === 0 ? "" : ` ${signed(-d)}`}|}{${length}} = ${fracTex(Math.abs(dot(n, q) - d), length)}${Number.isInteger(value) ? "" : ` \\approx ${num(Math.round(value * 100) / 100)}`}$`,
                        m`Setze $Q$ in die linke Seite ein: $${dot(n, q)}$. Der Normalenvektor hat die Länge $\\sqrt{${dot(n, n)}} = ${length}$. Abstand: $\\frac{|${dot(n, q)}${d === 0 ? "" : ` ${signed(-d)}`}|}{${length}} = ${fracTex(Math.abs(dot(n, q) - d), length)}${Number.isInteger(value) ? "" : ` \\approx ${num(Math.round(value * 100) / 100)}`}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "relative-positions",
        title: L("How lines and planes lie", "Lagebeziehungen von Geraden und Ebenen"),
        summary: L(
            "Parallel, intersecting, skew or contained: how two objects in space lie.",
            "Parallel, sich schneidend, windschief oder enthalten: wie zwei Objekte im Raum liegen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "For two lines, first compare the **direction vectors**: is one a multiple of the other? Then look for a common point.",
                    "Bei zwei Geraden vergleichst du zuerst die **Richtungsvektoren**: Ist einer ein Vielfaches des anderen? Dann suchst du nach einem gemeinsamen Punkt.",
                ),
            },
            {
                type: "table",
                head: [
                    L("Directions", "Richtungen"),
                    L("a common point", "ein gemeinsamer Punkt"),
                    L("no common point", "kein gemeinsamer Punkt"),
                ],
                rows: [
                    [
                        L("multiples of each other", "Vielfache voneinander"),
                        L("identical", "identisch"),
                        L("parallel", "parallel"),
                    ],
                    [
                        L("not multiples", "keine Vielfachen"),
                        L("intersecting", "sich schneidend"),
                        L("skew", "windschief"),
                    ],
                ],
            },
            {
                type: "text",
                text: L(
                    "**Skew** lines are neither parallel nor do they meet, like a bridge over a road. To find a common point, set the two lines equal: three equations for $s$ and $t$. Solve two of them and check the third.",
                    "**Windschiefe** Geraden sind weder parallel noch treffen sie sich, wie eine Brücke über einer Straße. Um einen gemeinsamen Punkt zu finden, setzt du die Geraden gleich: drei Gleichungen für $s$ und $t$. Löse zwei davon und prüfe die dritte.",
                ),
            },
            {
                type: "example",
                title: L(
                    "$g: \\vec{x} = \\begin{pmatrix} 1 \\\\ 0 \\\\ 0 \\end{pmatrix} + s \\begin{pmatrix} 1 \\\\ 1 \\\\ 0 \\end{pmatrix}$, $h: \\vec{x} = \\begin{pmatrix} 3 \\\\ 1 \\\\ 2 \\end{pmatrix} + t \\begin{pmatrix} 0 \\\\ 1 \\\\ 2 \\end{pmatrix}$",
                    "$g: \\vec{x} = \\begin{pmatrix} 1 \\\\ 0 \\\\ 0 \\end{pmatrix} + s \\begin{pmatrix} 1 \\\\ 1 \\\\ 0 \\end{pmatrix}$, $h: \\vec{x} = \\begin{pmatrix} 3 \\\\ 1 \\\\ 2 \\end{pmatrix} + t \\begin{pmatrix} 0 \\\\ 1 \\\\ 2 \\end{pmatrix}$",
                ),
                steps: [
                    L(
                        "The directions are not multiples of each other.",
                        "Die Richtungen sind keine Vielfachen voneinander.",
                    ),
                    L("First equation: $1 + s = 3$, so $s = 2$.", "Erste Gleichung: $1 + s = 3$, also $s = 2$."),
                    L("Second: $s = 1 + t$, so $t = 1$.", "Zweite: $s = 1 + t$, also $t = 1$."),
                    L(
                        "Third: $0 = 2 + 2t = 4$ is wrong. No common point: the lines are skew.",
                        "Dritte: $0 = 2 + 2t = 4$ ist falsch. Kein gemeinsamer Punkt: Die Geraden sind windschief.",
                    ),
                ],
            },
            {
                type: "text",
                text: L(
                    "For a line and a plane, compare $\\vec{u}$ with the normal $\\vec{n}$. If $\\vec{n} \\cdot \\vec{u} \\ne 0$, they meet in one point. If $\\vec{n} \\cdot \\vec{u} = 0$, the line runs parallel to the plane: it lies **in** the plane if its start point fits the plane equation, otherwise beside it.",
                    "Bei Gerade und Ebene vergleichst du $\\vec{u}$ mit dem Normalenvektor $\\vec{n}$. Ist $\\vec{n} \\cdot \\vec{u} \\ne 0$, treffen sie sich in einem Punkt. Ist $\\vec{n} \\cdot \\vec{u} = 0$, verläuft die Gerade parallel zur Ebene: Sie liegt **in** der Ebene, wenn ihr Stützpunkt die Ebenengleichung erfüllt, sonst daneben.",
                ),
            },
            {
                type: "text",
                text: L(
                    "Two planes are parallel or identical when their normals are multiples of each other: identical if the whole equations, with $d$, are the same multiple. Otherwise they cut each other in a line with direction $\\vec{n}_1 \\times \\vec{n}_2$.",
                    "Zwei Ebenen sind parallel oder identisch, wenn ihre Normalenvektoren Vielfache voneinander sind: identisch, wenn die ganzen Gleichungen, mit $d$, dasselbe Vielfache sind. Sonst schneiden sie sich in einer Geraden mit der Richtung $\\vec{n}_1 \\times \\vec{n}_2$.",
                ),
            },
        ],
        tasks: [
            gen("two-lines", rng => {
                const kind = rng.pick(["identical", "parallel", "intersecting", "skew"] as const);
                const p = randomVec(rng, 3, 3);
                const u = direction(rng);
                const multiple = kind === "identical" || kind === "parallel";
                const factor = rng.pick([-2, -1, 2]);
                const v = multiple ? times(factor, u) : skewTo(rng, u);
                const s = rng.nonzero(-2, 2);
                const t = rng.nonzero(-2, 2);
                // A point of g, then off it where the lines must not meet.
                let q = add(p, times(s, u));
                if (kind === "parallel") q = add(q, skewTo(rng, u));
                if (kind === "intersecting") q = add(q, times(-t, v));
                if (kind === "skew") {
                    const n = cross(u, v);
                    let off = direction(rng);
                    while (dot(n, off) === 0) off = direction(rng);
                    q = add(add(q, times(-t, v)), off);
                }
                const options = [
                    { key: "identical", label: L("identical", "identisch") },
                    { key: "parallel", label: L("parallel, not identical", "parallel, nicht identisch") },
                    { key: "intersecting", label: L("intersecting in one point", "schneiden sich in einem Punkt") },
                    { key: "skew", label: L("skew", "windschief") },
                ];
                const why = {
                    identical: L(
                        m`$\\vec{v} = ${factor} \\cdot \\vec{u}$, and the start point of $h$ lies on $g$: identical.`,
                        m`$\\vec{v} = ${factor} \\cdot \\vec{u}$, und der Stützpunkt von $h$ liegt auf $g$: identisch.`,
                    ),
                    parallel: L(
                        m`$\\vec{v} = ${factor} \\cdot \\vec{u}$, but the start point of $h$ does not lie on $g$: parallel.`,
                        m`$\\vec{v} = ${factor} \\cdot \\vec{u}$, aber der Stützpunkt von $h$ liegt nicht auf $g$: parallel.`,
                    ),
                    intersecting: L(
                        m`The directions are not multiples. $s = ${s}$, $t = ${t}$ satisfy all three equations: they meet at $(${add(p, times(s, u)).join(" \\mid ")})$.`,
                        m`Die Richtungen sind keine Vielfachen. $s = ${s}$, $t = ${t}$ erfüllen alle drei Gleichungen: Sie schneiden sich in $(${add(p, times(s, u)).join(" \\mid ")})$.`,
                    ),
                    skew: L(
                        "The directions are not multiples, and no $s$ and $t$ satisfy all three equations: skew.",
                        "Die Richtungen sind keine Vielfachen, und keine $s$ und $t$ erfüllen alle drei Gleichungen: windschief.",
                    ),
                };
                return {
                    kind: "choice",
                    prompt: L(
                        m`How do $${lineTex("g", p, "s", u)}$ and $${lineTex("h", q, "t", v)}$ lie to each other?`,
                        m`Wie liegen $${lineTex("g", p, "s", u)}$ und $${lineTex("h", q, "t", v)}$ zueinander?`,
                    ),
                    options: options.map(({ key, label }) =>
                        key === kind ? { label, correct: true as const } : { label },
                    ),
                    hint: L(
                        "Are the direction vectors multiples of each other? Then look for a common point.",
                        "Sind die Richtungsvektoren Vielfache voneinander? Dann suche einen gemeinsamen Punkt.",
                    ),
                    explain: why[kind],
                };
            }),
            gen("line-plane", rng => {
                const kind = rng.pick(["point", "parallel", "inside"] as const);
                const n = direction(rng);
                const p = randomVec(rng, 3, 3);
                let u = direction(rng);
                // A direction across the normal for the two parallel cases, any other one for a single point.
                if (kind === "point") while (dot(n, u) === 0) u = direction(rng);
                else {
                    u = cross(n, skewTo(rng, n));
                    const common = gcdOf(u);
                    u = u.map(x => x / common || 0);
                }
                const d =
                    dot(n, p) + (kind === "parallel" ? rng.nonzero(-6, 6) : kind === "point" ? rng.int(-6, 6) : 0);
                const options = [
                    { key: "point", label: L("they meet in one point", "sie schneiden sich in einem Punkt") },
                    {
                        key: "parallel",
                        label: L("parallel, not in the plane", "parallel, nicht in der Ebene"),
                    },
                    { key: "inside", label: L("the line lies in the plane", "die Gerade liegt in der Ebene") },
                ];
                const nu = dot(n, u);
                const why = {
                    point: L(
                        m`$\\vec{n} \\cdot \\vec{u} = ${dotTex(n, u)} = ${nu} \\ne 0$: one point in common.`,
                        m`$\\vec{n} \\cdot \\vec{u} = ${dotTex(n, u)} = ${nu} \\ne 0$: genau ein gemeinsamer Punkt.`,
                    ),
                    parallel: L(
                        m`$\\vec{n} \\cdot \\vec{u} = 0$, and $\\vec{n} \\cdot \\vec{p} = ${dot(n, p)} \\ne ${d}$: the start point is not in the plane.`,
                        m`$\\vec{n} \\cdot \\vec{u} = 0$, und $\\vec{n} \\cdot \\vec{p} = ${dot(n, p)} \\ne ${d}$: Der Stützpunkt liegt nicht in der Ebene.`,
                    ),
                    inside: L(
                        m`$\\vec{n} \\cdot \\vec{u} = 0$, and $\\vec{n} \\cdot \\vec{p} = ${d}$: the start point is in the plane, so the whole line is.`,
                        m`$\\vec{n} \\cdot \\vec{u} = 0$, und $\\vec{n} \\cdot \\vec{p} = ${d}$: Der Stützpunkt liegt in der Ebene, also die ganze Gerade.`,
                    ),
                };
                return {
                    kind: "choice",
                    prompt: L(
                        m`How do $${lineTex("g", p, "t", u)}$ and $E: ${planeTex(n)} = ${d}$ lie to each other?`,
                        m`Wie liegen $${lineTex("g", p, "t", u)}$ und $E: ${planeTex(n)} = ${d}$ zueinander?`,
                    ),
                    options: options.map(({ key, label }) =>
                        key === kind ? { label, correct: true as const } : { label },
                    ),
                    hint: L("First compute n · u.", "Berechne zuerst n · u."),
                    explain: why[kind],
                };
            }),
            gen("two-planes", rng => {
                const kind = rng.pick(["identical", "parallel", "line"] as const);
                const n = direction(rng);
                const d = rng.int(-6, 6);
                const factor = rng.pick([-2, -1, 2, 3]);
                const m2 = kind === "line" ? skewTo(rng, n) : times(factor, n);
                const d2 =
                    kind === "line" ? rng.int(-6, 6) : factor * d + (kind === "parallel" ? rng.nonzero(-5, 5) : 0);
                const options = [
                    { key: "identical", label: L("identical", "identisch") },
                    { key: "parallel", label: L("parallel, not identical", "parallel, nicht identisch") },
                    { key: "line", label: L("they cut each other in a line", "sie schneiden sich in einer Geraden") },
                ];
                const why = {
                    identical: L(
                        m`The second equation is $${factor}$ times the first, the right side too: the same plane.`,
                        m`Die zweite Gleichung ist das $${factor}$-Fache der ersten, auch rechts: dieselbe Ebene.`,
                    ),
                    parallel: L(
                        m`$\\vec{n}_2 = ${factor} \\cdot \\vec{n}_1$, but $${d2} \\ne ${factor} \\cdot ${paren(d)}$: parallel planes.`,
                        m`$\\vec{n}_2 = ${factor} \\cdot \\vec{n}_1$, aber $${d2} \\ne ${factor} \\cdot ${paren(d)}$: parallele Ebenen.`,
                    ),
                    line: L(
                        "The normal vectors are not multiples of each other, so the planes cut each other in a line.",
                        "Die Normalenvektoren sind keine Vielfachen voneinander, die Ebenen schneiden sich also in einer Geraden.",
                    ),
                };
                return {
                    kind: "choice",
                    prompt: L(
                        m`How do $E_1: ${planeTex(n)} = ${d}$ and $E_2: ${planeTex(m2)} = ${d2}$ lie to each other?`,
                        m`Wie liegen $E_1: ${planeTex(n)} = ${d}$ und $E_2: ${planeTex(m2)} = ${d2}$ zueinander?`,
                    ),
                    options: options.map(({ key, label }) =>
                        key === kind ? { label, correct: true as const } : { label },
                    ),
                    explain: why[kind],
                };
            }),
            gen("meet", rng => {
                const u = direction(rng, 2);
                const v = skewTo(rng, u);
                const meeting = randomVec(rng, 3, 4);
                const s = rng.nonzero(-3, 3);
                const t = rng.nonzero(-3, 3);
                const p = add(meeting, times(-s, u));
                const q = add(meeting, times(-t, v));
                return {
                    kind: "number",
                    prompt: L(
                        m`The lines $${lineTex("g", p, "s", u)}$ and $${lineTex("h", q, "t", v)}$ intersect. In which point?`,
                        m`Die Geraden $${lineTex("g", p, "s", u)}$ und $${lineTex("h", q, "t", v)}$ schneiden sich. In welchem Punkt?`,
                    ),
                    fields: fields(meeting, ["$x_1 =$", "$x_2 =$", "$x_3 =$"]),
                    hint: L(
                        "Set the lines equal and solve two of the three equations for s and t.",
                        "Setze die Geraden gleich und löse zwei der drei Gleichungen nach s und t.",
                    ),
                    explain: L(
                        m`$s = ${s}$ and $t = ${t}$ satisfy all three equations. Put $s$ into $g$: $S(${meeting.join(" \\mid ")})$.`,
                        m`$s = ${s}$ und $t = ${t}$ erfüllen alle drei Gleichungen. Setze $s$ in $g$ ein: $S(${meeting.join(" \\mid ")})$.`,
                    ),
                };
            }),
            gen("make-parallel", rng => {
                const a = rng.nonzero(-4, 4);
                const b = rng.nonzero(-4, 4);
                const n1 = rng.nonzero(-3, 3);
                const n2 = rng.pick([1, -1]);
                const n3 = rng.nonzero(-3, 3);
                const normal = [n1, n2, n3];
                const d = rng.int(-6, 6);
                // n · (a, k, b) = rest + n2 · k = 0, and n2 is 1 or -1, so k is a whole number.
                const rest = n1 * a + n3 * b;
                const k = -rest * n2 || 0;
                return {
                    kind: "number",
                    prompt: L(
                        m`For which $k$ is the line with direction $\\begin{pmatrix} ${a} \\\\ k \\\\ ${b} \\end{pmatrix}$ parallel to $E: ${planeTex(normal)} = ${d}$?`,
                        m`Für welches $k$ ist die Gerade mit der Richtung $\\begin{pmatrix} ${a} \\\\ k \\\\ ${b} \\end{pmatrix}$ parallel zu $E: ${planeTex(normal)} = ${d}$?`,
                    ),
                    fields: [{ label: "$k =$", answer: k, form: "integer" }],
                    hint: L(
                        "Parallel means the direction is orthogonal to the normal.",
                        "Parallel heißt, die Richtung steht senkrecht auf dem Normalenvektor.",
                    ),
                    explain: L(
                        m`$\\vec{n} \\cdot \\vec{u} = 0$: $${lead(n2)}k${rest === 0 ? "" : ` ${signed(rest)}`} = 0$, so $k = ${k}$.`,
                        m`$\\vec{n} \\cdot \\vec{u} = 0$: $${lead(n2)}k${rest === 0 ? "" : ` ${signed(rest)}`} = 0$, also $k = ${k}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "intersection-angles",
        title: L("Angles between lines and planes", "Schnittwinkel von Geraden und Ebenen"),
        summary: L(
            "The angle of two lines, of two planes, and of a line with a plane.",
            "Der Winkel zweier Geraden, zweier Ebenen und einer Geraden mit einer Ebene.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "The angle between two lines or planes is always the **smaller** one, from $0°$ to $90°$. So the dot product stands between bars $|\\ldots|$, which drop a minus sign: $|-6| = 6$.",
                    "Der Winkel zwischen zwei Geraden oder Ebenen ist immer der **kleinere**, von $0°$ bis $90°$. Deshalb steht das Skalarprodukt zwischen Betragsstrichen $|\\ldots|$, die ein Minus wegnehmen: $|-6| = 6$.",
                ),
            },
            {
                type: "math",
                tex: "\\cos\\varphi = \\frac{|\\vec{u} \\cdot \\vec{v}|}{|\\vec{u}| \\cdot |\\vec{v}|}",
                caption: L("Two lines: take their direction vectors.", "Zwei Geraden: mit ihren Richtungsvektoren."),
            },
            {
                type: "math",
                tex: "\\cos\\varphi = \\frac{|\\vec{n}_1 \\cdot \\vec{n}_2|}{|\\vec{n}_1| \\cdot |\\vec{n}_2|}",
                caption: L("Two planes: take their normal vectors.", "Zwei Ebenen: mit ihren Normalenvektoren."),
            },
            {
                type: "math",
                tex: "\\sin\\varphi = \\frac{|\\vec{n} \\cdot \\vec{u}|}{|\\vec{n}| \\cdot |\\vec{u}|}",
                caption: L("A line and a plane: sine, not cosine.", "Gerade und Ebene: Sinus, nicht Kosinus."),
            },
            {
                type: "text",
                text: L(
                    "Why sine? The normal stands at $90°$ to the plane. So the angle between the line and the normal is $90° - \\varphi$, and $\\cos(90° - \\varphi) = \\sin\\varphi$.",
                    "Warum Sinus? Der Normalenvektor steht im Winkel von $90°$ auf der Ebene. Der Winkel zwischen Gerade und Normalenvektor ist also $90° - \\varphi$, und $\\cos(90° - \\varphi) = \\sin\\varphi$.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-1, 7, -1, 5],
                    grid: 0,
                    axes: false,
                    items: [
                        { kind: "segment", from: [0, 0], to: [6, 0], tone: "ink", label: "E" },
                        { kind: "vector", from: [2, 0], to: [2, 4], tone: "lime", label: "n" },
                        { kind: "vector", from: [2, 0], to: [5.5, 3], tone: "cyan", label: "u" },
                        { kind: "text", at: [3.4, 0.45], text: "φ", tone: "gold" },
                    ],
                    alt: L(
                        "A plane seen from the side, its normal n upright, and a line with direction u at the angle φ to the plane.",
                        "Eine Ebene von der Seite, ihr Normalenvektor n senkrecht, und eine Gerade mit Richtung u im Winkel φ zur Ebene.",
                    ),
                },
                caption: L(
                    "$\\varphi$ is measured from the plane, not from the normal.",
                    "$\\varphi$ wird von der Ebene aus gemessen, nicht vom Normalenvektor.",
                ),
            },
            {
                type: "example",
                title: L(
                    "Direction $\\begin{pmatrix} 1 \\\\ 2 \\\\ 2 \\end{pmatrix}$ and the plane $x_3 = 0$",
                    "Richtung $\\begin{pmatrix} 1 \\\\ 2 \\\\ 2 \\end{pmatrix}$ und die Ebene $x_3 = 0$",
                ),
                steps: [
                    L(
                        "Normal: $\\vec{n} = \\begin{pmatrix} 0 \\\\ 0 \\\\ 1 \\end{pmatrix}$, so $\\vec{n} \\cdot \\vec{u} = 2$.",
                        "Normalenvektor: $\\vec{n} = \\begin{pmatrix} 0 \\\\ 0 \\\\ 1 \\end{pmatrix}$, also $\\vec{n} \\cdot \\vec{u} = 2$.",
                    ),
                    L("Lengths: $1$ and $\\sqrt{1 + 4 + 4} = 3$.", "Längen: $1$ und $\\sqrt{1 + 4 + 4} = 3$."),
                    L(
                        "$\\sin\\varphi = \\frac{2}{3}$, so $\\varphi \\approx 41.8°$ (calculator set to DEG).",
                        "$\\sin\\varphi = \\frac{2}{3}$, also $\\varphi \\approx 41.8°$ (Rechner auf DEG).",
                    ),
                ],
            },
        ],
        tasks: [
            gen("lines", rng => {
                const u = direction(rng, 4);
                const v = skewTo(rng, u);
                const angle = between(u, v);
                const p = randomVec(rng, 3, 3);
                // Two lines through one point, so that there is an angle to see.
                return {
                    kind: "number",
                    prompt: L(
                        m`At what angle do $${lineTex("g", p, "s", u)}$ and $${lineTex("h", p, "t", v)}$ intersect? Round to one decimal.`,
                        m`In welchem Winkel schneiden sich $${lineTex("g", p, "s", u)}$ und $${lineTex("h", p, "t", v)}$? Runde auf eine Nachkommastelle.`,
                    ),
                    fields: [angleField(angle)],
                    explain: L(
                        m`$${angleTex("cos", u, v)}$, $\\varphi \\approx ${num(Math.round(angle * 10) / 10)}°$`,
                        m`$${angleTex("cos", u, v)}$, $\\varphi \\approx ${num(Math.round(angle * 10) / 10)}°$`,
                    ),
                };
            }),
            gen("planes", rng => {
                const n = direction(rng);
                const k = skewTo(rng, n);
                const [d, e] = [rng.int(-6, 6), rng.int(-6, 6)];
                const angle = between(n, k);
                return {
                    kind: "number",
                    prompt: L(
                        m`What angle do $E_1: ${planeTex(n)} = ${d}$ and $E_2: ${planeTex(k)} = ${e}$ make? Round to one decimal.`,
                        m`Welchen Winkel bilden $E_1: ${planeTex(n)} = ${d}$ und $E_2: ${planeTex(k)} = ${e}$? Runde auf eine Nachkommastelle.`,
                    ),
                    fields: [angleField(angle)],
                    hint: L(
                        "Read the normal vectors off the equations.",
                        "Lies die Normalenvektoren aus den Gleichungen ab.",
                    ),
                    explain: L(
                        m`Normals $${vecTex(n)}$ and $${vecTex(k)}$: $${angleTex("cos", n, k)}$, $\\varphi \\approx ${num(Math.round(angle * 10) / 10)}°$`,
                        m`Normalenvektoren $${vecTex(n)}$ und $${vecTex(k)}$: $${angleTex("cos", n, k)}$, $\\varphi \\approx ${num(Math.round(angle * 10) / 10)}°$`,
                    ),
                };
            }),
            gen("line-plane", rng => {
                const n = direction(rng);
                let u = direction(rng);
                while (dot(n, u) === 0) u = direction(rng);
                const p = randomVec(rng, 3, 3);
                const d = rng.int(-6, 6);
                const angle = between(n, u, true);
                return {
                    kind: "number",
                    prompt: L(
                        m`At what angle does $${lineTex("g", p, "t", u)}$ meet $E: ${planeTex(n)} = ${d}$? Round to one decimal.`,
                        m`In welchem Winkel schneidet $${lineTex("g", p, "t", u)}$ die Ebene $E: ${planeTex(n)} = ${d}$? Runde auf eine Nachkommastelle.`,
                    ),
                    fields: [angleField(angle)],
                    hint: L(
                        "Direction vector and normal vector, with the sine.",
                        "Richtungsvektor und Normalenvektor, mit dem Sinus.",
                    ),
                    explain: L(
                        m`$${angleTex("sin", n, u)}$, $\\varphi \\approx ${num(Math.round(angle * 10) / 10)}°$`,
                        m`$${angleTex("sin", n, u)}$, $\\varphi \\approx ${num(Math.round(angle * 10) / 10)}°$`,
                    ),
                };
            }),
            gen("ground", rng => {
                const a = [rng.int(-4, 4), rng.int(-4, 4), 0];
                const u = [rng.nonzero(-6, 6), rng.int(-6, 6), rng.int(1, 6)];
                const b = add(a, u);
                const angle = between([0, 0, 1], u, true);
                return {
                    kind: "number",
                    prompt: L(
                        m`A rope runs straight from $A(${a.join(" \\mid ")})$ on the ground to $B(${b.join(" \\mid ")})$. What angle does it make with the ground, the plane $x_3 = 0$? Round to one decimal.`,
                        m`Ein Seil läuft gerade von $A(${a.join(" \\mid ")})$ am Boden nach $B(${b.join(" \\mid ")})$. Welchen Winkel bildet es mit dem Boden, der Ebene $x_3 = 0$? Runde auf eine Nachkommastelle.`,
                    ),
                    fields: [angleField(angle)],
                    explain: L(
                        m`$\\overrightarrow{AB} = ${vecTex(u)}$, normal of the ground $${vecTex([0, 0, 1])}$: $${angleTex("sin", [0, 0, 1], u)}$, $\\varphi \\approx ${num(Math.round(angle * 10) / 10)}°$`,
                        m`$\\overrightarrow{AB} = ${vecTex(u)}$, Normalenvektor des Bodens $${vecTex([0, 0, 1])}$: $${angleTex("sin", [0, 0, 1], u)}$, $\\varphi \\approx ${num(Math.round(angle * 10) / 10)}°$`,
                    ),
                };
            }),
            gen("which-formula", rng => {
                const cases = [
                    {
                        key: "lines",
                        question: L(
                            "Which formula gives the angle between two lines?",
                            "Welche Formel liefert den Winkel zwischen zwei Geraden?",
                        ),
                        explain: L(
                            "Lines are given by their directions, and the cosine gives the angle between these.",
                            "Geraden sind durch ihre Richtungen gegeben, und der Kosinus liefert den Winkel dazwischen.",
                        ),
                    },
                    {
                        key: "planes",
                        question: L(
                            "Which formula gives the angle between two planes?",
                            "Welche Formel liefert den Winkel zwischen zwei Ebenen?",
                        ),
                        explain: L(
                            "Two planes make the same angle as their normal vectors do.",
                            "Zwei Ebenen bilden denselben Winkel wie ihre Normalenvektoren.",
                        ),
                    },
                    {
                        key: "line-plane",
                        question: L(
                            "Which formula gives the angle between a line and a plane?",
                            "Welche Formel liefert den Winkel zwischen einer Geraden und einer Ebene?",
                        ),
                        explain: L(
                            "The normal is at 90° to the plane, so the sine gives the angle to the plane itself.",
                            "Der Normalenvektor steht im Winkel von 90° zur Ebene, deshalb liefert der Sinus den Winkel zur Ebene selbst.",
                        ),
                    },
                ];
                const asked = rng.pick(cases);
                const options = [
                    {
                        key: "lines",
                        label: L("cosine, with two direction vectors", "Kosinus, mit zwei Richtungsvektoren"),
                    },
                    {
                        key: "planes",
                        label: L("cosine, with two normal vectors", "Kosinus, mit zwei Normalenvektoren"),
                    },
                    {
                        key: "line-plane",
                        label: L(
                            "sine, with a normal and a direction vector",
                            "Sinus, mit Normalen- und Richtungsvektor",
                        ),
                    },
                    {
                        key: "sine-lines",
                        label: L("sine, with two direction vectors", "Sinus, mit zwei Richtungsvektoren"),
                    },
                ];
                return {
                    kind: "choice",
                    prompt: asked.question,
                    options: rng
                        .shuffle(options)
                        .map(({ key, label }) => (key === asked.key ? { label, correct: true as const } : { label })),
                    explain: asked.explain,
                };
            }),
        ],
    },
    {
        id: "matrices",
        title: L("Matrices", "Matrizen"),
        summary: L(
            "Tables of numbers: adding, multiplying, transposing.",
            "Zahlentabellen: addieren, multiplizieren, transponieren.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "An $m \\times n$ matrix has $m$ rows and $n$ columns. In the product $AB$, entry $(i, j)$ is row $i$ of $A$ times column $j$ of $B$ (a dot product), so $A$ needs as many columns as $B$ has rows.",
                    "Eine $m \\times n$-Matrix hat $m$ Zeilen und $n$ Spalten. Im Produkt $AB$ ist der Eintrag $(i, j)$ Zeile $i$ von $A$ mal Spalte $j$ von $B$ (ein Skalarprodukt); $A$ braucht also so viele Spalten, wie $B$ Zeilen hat.",
                ),
            },
            {
                type: "text",
                text: L(
                    "Matrices of the same size are added entry by entry. The **transpose** $A^T$ turns the rows of $A$ into columns.",
                    "Matrizen gleicher Größe werden Eintrag für Eintrag addiert. Die **Transponierte** $A^T$ macht aus den Zeilen von $A$ Spalten.",
                ),
            },
            {
                type: "math",
                tex: "\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix} \\begin{pmatrix} 5 & 6 \\\\ 7 & 8 \\end{pmatrix} = \\begin{pmatrix} 19 & 22 \\\\ 43 & 50 \\end{pmatrix}",
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Matrix multiplication is not commutative: usually $AB \\ne BA$.",
                    "Matrizenmultiplikation ist nicht kommutativ: meist ist $AB \\ne BA$.",
                ),
            },
        ],
        tasks: [
            gen("product", rng => {
                const a = randomMat(rng, 2, 2);
                const b = randomMat(rng, 2, 2);
                const c = matMul(a, b);
                return {
                    kind: "number",
                    prompt: L(m`Calculate $${matTex(a)} ${matTex(b)}$.`, m`Berechne $${matTex(a)} ${matTex(b)}$.`),
                    fields: fields(c.flat()),
                    columns: 2,
                    explain: L(
                        m`$${matTex(c)}$; top left: $${paren(a[0]![0]!)} \\cdot ${paren(b[0]![0]!)} + ${paren(a[0]![1]!)} \\cdot ${paren(b[1]![0]!)} = ${c[0]![0]!}$`,
                        m`$${matTex(c)}$; oben links: $${paren(a[0]![0]!)} \\cdot ${paren(b[0]![0]!)} + ${paren(a[0]![1]!)} \\cdot ${paren(b[1]![0]!)} = ${c[0]![0]!}$`,
                    ),
                };
            }),
            gen("matrix-vector", rng => {
                const a = randomMat(rng, 3, 3, 3);
                const v = randomVec(rng, 3, 4);
                const result = a.map(row => dot(row, v));
                return {
                    kind: "number",
                    prompt: L(m`Calculate $${matTex(a)} ${vecTex(v)}$.`, m`Berechne $${matTex(a)} ${vecTex(v)}$.`),
                    fields: fields(result),
                    columns: 1,
                    explain: L(
                        m`Each row times the vector. First row: $${dotTex(a[0]!, v)} = ${result[0]!}$. The other rows work the same way: $${vecTex(result)}$`,
                        m`Jede Zeile mal den Vektor. Erste Zeile: $${dotTex(a[0]!, v)} = ${result[0]!}$. Die anderen Zeilen gehen genauso: $${vecTex(result)}$`,
                    ),
                };
            }),
            gen("size", rng => {
                const rows = rng.int(1, 4);
                const n = rng.int(1, 4);
                const p = rng.int(1, 4);
                return {
                    kind: "number",
                    prompt: L(
                        m`$A$ is a $${rows} \\times ${n}$ matrix, $B$ a $${n} \\times ${p}$ matrix. $AB$ is an $r \\times s$ matrix: what are $r$ and $s$?`,
                        m`$A$ ist eine $${rows} \\times ${n}$-Matrix, $B$ eine $${n} \\times ${p}$-Matrix. $AB$ ist eine $r \\times s$-Matrix: Wie groß sind $r$ und $s$?`,
                    ),
                    fields: [
                        { label: "$r =$", answer: rows, form: "integer" },
                        { label: "$s =$", answer: p, form: "integer" },
                    ],
                    explain: L(
                        m`Rows from $A$, columns from $B$: $${rows} \\times ${p}$.`,
                        m`Zeilen von $A$, Spalten von $B$: $${rows} \\times ${p}$.`,
                    ),
                };
            }),
            gen("transpose", rng => {
                const a = randomMat(rng, 2, 3);
                const t = [0, 1, 2].map(j => a.map(row => row[j]!));
                return {
                    kind: "number",
                    prompt: L(m`Write down $A^T$ for $A = ${matTex(a)}$.`, m`Gib $A^T$ an für $A = ${matTex(a)}$.`),
                    fields: fields(t.flat()),
                    columns: 2,
                    explain: L(m`Rows become columns: $${matTex(t)}$`, m`Zeilen werden Spalten: $${matTex(t)}$`),
                };
            }),
        ],
    },
    {
        id: "gauss",
        title: L("Gaussian elimination", "Gauß-Verfahren"),
        summary: L(
            "Solving linear systems step by step with row operations.",
            "Lineare Gleichungssysteme Schritt für Schritt mit Zeilenumformungen lösen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Write the system as an augmented matrix. Allowed moves: swap rows, multiply a row by a non-zero number, add a multiple of one row to another. Aim for a staircase (row echelon form), then solve from the bottom up.",
                    "Schreibe das System als erweiterte Matrix. Erlaubt: Zeilen tauschen, eine Zeile mit einer Zahl ungleich 0 multiplizieren, ein Vielfaches einer Zeile zu einer anderen addieren. Ziel ist eine Treppe (Zeilenstufenform), dann von unten nach oben auflösen.",
                ),
            },
            {
                type: "math",
                tex: "\\left(\\begin{array}{ccc|c} 1 & 1 & 1 & 6 \\\\ 0 & 1 & 2 & 8 \\\\ 0 & 0 & 1 & 3 \\end{array}\\right) \\Rightarrow z = 3,\\ y = 2,\\ x = 1",
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "A row $0\\ 0\\ 0 \\mid 5$ means no solution; a row of zeros only means a free parameter (infinitely many solutions).",
                    "Eine Zeile $0\\ 0\\ 0 \\mid 5$ heißt: keine Lösung; eine reine Nullzeile heißt: ein freier Parameter (unendlich viele Lösungen).",
                ),
            },
        ],
        tasks: [
            gen("solve-3", rng => {
                for (;;) {
                    const matrix = randomMat(rng, 3, 3, 3);
                    if (det3(matrix) === 0) continue;
                    const x = randomVec(rng, 3, 4);
                    const b = matrix.map(row => dot(row, x));
                    const row = (r: number[], rhs: number) =>
                        `${r
                            .map((c, i) => ({ c, v: ["x", "y", "z"][i]! }))
                            .filter(t => t.c !== 0)
                            .map(
                                (t, i) =>
                                    `${i === 0 ? (t.c < 0 ? "-" : "") : t.c < 0 ? " - " : " + "}${Math.abs(t.c) === 1 ? "" : Math.abs(t.c)}${t.v}`,
                            )
                            .join("")} = ${rhs}`;
                    return {
                        kind: "number",
                        prompt: L(
                            m`Solve: $\\begin{cases} ${matrix.map((r, i) => row(r, b[i]!)).join(" \\\\ ")} \\end{cases}$`,
                            m`Löse: $\\begin{cases} ${matrix.map((r, i) => row(r, b[i]!)).join(" \\\\ ")} \\end{cases}$`,
                        ),
                        fields: fields(x, ["$x =$", "$y =$", "$z =$"]),
                        explain: L(
                            m`$x = ${x[0]!}$, $y = ${x[1]!}$, $z = ${x[2]!}$. Check by putting them into every equation.`,
                            m`$x = ${x[0]!}$, $y = ${x[1]!}$, $z = ${x[2]!}$. Probe: in jede Gleichung einsetzen.`,
                        ),
                    };
                }
            }),
            gen("back-substitution", rng => {
                const x = randomVec(rng, 3, 5);
                const a = rng.int(-3, 3);
                const b = rng.int(-3, 3);
                const c = rng.int(-3, 3);
                return {
                    kind: "number",
                    prompt: L(
                        m`Solve from the bottom up: $\\left(\\begin{array}{ccc|c} 1 & ${a} & ${b} & ${x[0]! + a * x[1]! + b * x[2]!} \\\\ 0 & 1 & ${c} & ${x[1]! + c * x[2]!} \\\\ 0 & 0 & 1 & ${x[2]!} \\end{array}\\right)$`,
                        m`Löse von unten nach oben: $\\left(\\begin{array}{ccc|c} 1 & ${a} & ${b} & ${x[0]! + a * x[1]! + b * x[2]!} \\\\ 0 & 1 & ${c} & ${x[1]! + c * x[2]!} \\\\ 0 & 0 & 1 & ${x[2]!} \\end{array}\\right)$`,
                    ),
                    fields: fields(x, ["$x_1 =$", "$x_2 =$", "$x_3 =$"]),
                    explain: L(
                        m`Last row: $x_3 = ${x[2]!}$. Row 2: $x_2 = ${x[1]! + c * x[2]!} - ${paren(c)} \\cdot ${paren(x[2]!)} = ${x[1]!}$. Row 1: $x_1 = ${x[0]! + a * x[1]! + b * x[2]!} - ${paren(a)} \\cdot ${paren(x[1]!)} - ${paren(b)} \\cdot ${paren(x[2]!)} = ${x[0]!}$`,
                        m`Letzte Zeile: $x_3 = ${x[2]!}$. Zeile 2: $x_2 = ${x[1]! + c * x[2]!} - ${paren(c)} \\cdot ${paren(x[2]!)} = ${x[1]!}$. Zeile 1: $x_1 = ${x[0]! + a * x[1]! + b * x[2]!} - ${paren(a)} \\cdot ${paren(x[1]!)} - ${paren(b)} \\cdot ${paren(x[2]!)} = ${x[0]!}$`,
                    ),
                };
            }),
            gen("solutions", rng => {
                const kind = rng.pick(["none", "one", "many"] as const);
                const last =
                    kind === "one"
                        ? `0 & 0 & ${rng.nonzero(-4, 4)} & ${rng.int(-5, 5)}`
                        : kind === "none"
                          ? `0 & 0 & 0 & ${rng.nonzero(-5, 5)}`
                          : "0 & 0 & 0 & 0";
                const options = [
                    { label: L("exactly one", "genau eine", "number of solutions"), k: "one" },
                    { label: L("none", "keine", "number of solutions"), k: "none" },
                    { label: L("infinitely many", "unendlich viele", "number of solutions"), k: "many" },
                ];
                return {
                    kind: "choice",
                    prompt: L(
                        m`How many solutions does this system have? $\\left(\\begin{array}{ccc|c} 1 & 2 & -1 & 3 \\\\ 0 & 1 & 4 & 2 \\\\ ${last} \\end{array}\\right)$`,
                        m`Wie viele Lösungen hat dieses System? $\\left(\\begin{array}{ccc|c} 1 & 2 & -1 & 3 \\\\ 0 & 1 & 4 & 2 \\\\ ${last} \\end{array}\\right)$`,
                    ),
                    options: options.map(o =>
                        o.k === kind ? { label: o.label, correct: true as const } : { label: o.label },
                    ),
                    explain:
                        kind === "one"
                            ? L("Full staircase: exactly one solution.", "Vollständige Treppe: genau eine Lösung.")
                            : kind === "none"
                              ? L(
                                    "The last row says $0 = c \\ne 0$: a contradiction.",
                                    "Die letzte Zeile sagt $0 = c \\ne 0$: ein Widerspruch.",
                                )
                              : L("A zero row: one variable stays free.", "Eine Nullzeile: Eine Variable bleibt frei."),
                };
            }),
            gen("step", rng => {
                const a = rng.nonzero(-3, 3);
                const r1 = [1, rng.int(-3, 3), rng.int(-3, 3)];
                const r2 = [a, rng.int(-5, 5), rng.int(-5, 5)];
                const factor = -a;
                return {
                    kind: "number",
                    prompt: L(
                        m`By which number must you multiply row 1 $(${r1.join(",\\ ")})$ before you add it to row 2 $(${r2.join(",\\ ")})$, so that the first entry of row 2 becomes 0?`,
                        m`Mit welcher Zahl musst du Zeile 1 $(${r1.join(",\\ ")})$ multiplizieren, bevor du sie zu Zeile 2 $(${r2.join(",\\ ")})$ addierst, damit der erste Eintrag von Zeile 2 zu 0 wird?`,
                    ),
                    fields: [{ answer: factor, form: "integer" }],
                    explain: L(
                        m`Row 2 starts with $${a}$, row 1 with $1$. Adding $${factor}$ times row 1 gives $${a} + ${paren(factor)} \\cdot 1 = 0$.`,
                        m`Zeile 2 beginnt mit $${a}$, Zeile 1 mit $1$. Das $${paren(factor)}$-Fache von Zeile 1 dazu ergibt $${a} + ${paren(factor)} \\cdot 1 = 0$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "determinants",
        title: L("Determinants", "Determinanten"),
        summary: L(
            "One number per square matrix: invertible or not, and the volume factor.",
            "Eine Zahl pro quadratischer Matrix: invertierbar oder nicht, und der Volumenfaktor.",
        ),
        lesson: [
            {
                type: "math",
                tex: [
                    "\\det \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = ad - bc",
                    "\\det(AB) = \\det A \\cdot \\det B",
                ],
            },
            {
                type: "text",
                text: L(
                    "For $3 \\times 3$ use Sarrus' rule or expand along a row. $|\\det A|$ is the factor by which $A$ scales areas (volumes); $\\det A = 0$ means $A$ squashes space flat and is **not invertible**.",
                    "Für $3 \\times 3$ nimmst du die Regel von Sarrus oder entwickelst nach einer Zeile. $|\\det A|$ ist der Faktor, um den $A$ Flächen (Volumen) streckt; $\\det A = 0$ heißt, $A$ drückt den Raum platt und ist **nicht invertierbar**.",
                ),
            },
        ],
        tasks: [
            gen("two", rng => {
                const matrix = randomMat(rng, 2, 2, 9);
                return {
                    kind: "number",
                    prompt: L(m`Calculate $\\det ${matTex(matrix)}$.`, m`Berechne $\\det ${matTex(matrix)}$.`),
                    fields: [{ answer: det2(matrix), form: "integer" }],
                    explain: L(
                        m`$${paren(matrix[0]![0]!)} \\cdot ${paren(matrix[1]![1]!)} - ${paren(matrix[0]![1]!)} \\cdot ${paren(matrix[1]![0]!)} = ${det2(matrix)}$`,
                        m`$${paren(matrix[0]![0]!)} \\cdot ${paren(matrix[1]![1]!)} - ${paren(matrix[0]![1]!)} \\cdot ${paren(matrix[1]![0]!)} = ${det2(matrix)}$`,
                    ),
                };
            }),
            gen("three", rng => {
                const matrix = randomMat(rng, 3, 3, 3);
                // The 2x2 determinants left after crossing out row 1 and one column.
                const minors = [0, 1, 2].map(skip =>
                    det2(
                        [1, 2].map(row =>
                            [0, 1, 2].filter(column => column !== skip).map(column => matrix[row]![column]!),
                        ),
                    ),
                );
                return {
                    kind: "number",
                    prompt: L(m`Calculate $\\det ${matTex(matrix)}$.`, m`Berechne $\\det ${matTex(matrix)}$.`),
                    fields: [{ answer: det3(matrix), form: "integer" }],
                    explain: L(
                        m`Expanding along the first row: $${paren(matrix[0]![0]!)} \\cdot ${paren(minors[0]!)} - ${paren(matrix[0]![1]!)} \\cdot ${paren(minors[1]!)} + ${paren(matrix[0]![2]!)} \\cdot ${paren(minors[2]!)} = ${det3(matrix)}$. Each second factor is the $2 \\times 2$ determinant left when you cross out that entry's row and column.`,
                        m`Entwicklung nach der ersten Zeile: $${paren(matrix[0]![0]!)} \\cdot ${paren(minors[0]!)} - ${paren(matrix[0]![1]!)} \\cdot ${paren(minors[1]!)} + ${paren(matrix[0]![2]!)} \\cdot ${paren(minors[2]!)} = ${det3(matrix)}$. Der zweite Faktor ist jeweils die $2 \\times 2$-Determinante, die übrig bleibt, wenn du Zeile und Spalte des Eintrags streichst.`,
                    ),
                };
            }),
            gen("singular", rng => {
                const a = rng.nonzero(-5, 5);
                const b = rng.nonzero(-5, 5);
                const k = rng.nonzero(-3, 3);
                // det [[a, b], [k a, t]] = a t - b k a = 0  =>  t = k b
                return {
                    kind: "number",
                    prompt: L(
                        m`For which $t$ is $\\begin{pmatrix} ${a} & ${b} \\\\ ${k * a} & t \\end{pmatrix}$ not invertible?`,
                        m`Für welches $t$ ist $\\begin{pmatrix} ${a} & ${b} \\\\ ${k * a} & t \\end{pmatrix}$ nicht invertierbar?`,
                    ),
                    fields: [{ label: "$t =$", answer: k * b, form: "integer" }],
                    explain: L(
                        m`Not invertible means $\\det = 0$: $${lead(a)}t - ${paren(b)} \\cdot ${paren(k * a)} = 0$ gives $t = ${k * b}$. Then one row is a multiple of the other.`,
                        m`Nicht invertierbar heißt $\\det = 0$: $${lead(a)}t - ${paren(b)} \\cdot ${paren(k * a)} = 0$ ergibt $t = ${k * b}$. Dann ist eine Zeile ein Vielfaches der anderen.`,
                    ),
                };
            }),
            gen("product", rng => {
                const a = rng.nonzero(-6, 6);
                const b = rng.nonzero(-6, 6);
                return {
                    kind: "number",
                    prompt: L(
                        m`$\\det A = ${a}$, $\\det B = ${b}$ (both $3 \\times 3$). What is $\\det(2AB)$?`,
                        m`$\\det A = ${a}$, $\\det B = ${b}$ (beide $3 \\times 3$). Was ist $\\det(2AB)$?`,
                    ),
                    fields: [{ answer: 8 * a * b, form: "integer" }],
                    hint: L(
                        "A factor 2 multiplies each of the three rows.",
                        "Ein Faktor 2 multipliziert jede der drei Zeilen.",
                    ),
                    explain: L(
                        m`The factor 2 comes out once per row: $\\det(2AB) = 2^3 \\cdot \\det A \\cdot \\det B = 8 \\cdot ${paren(a)} \\cdot ${paren(b)} = ${8 * a * b}$`,
                        m`Der Faktor 2 kommt einmal pro Zeile heraus: $\\det(2AB) = 2^3 \\cdot \\det A \\cdot \\det B = 8 \\cdot ${paren(a)} \\cdot ${paren(b)} = ${8 * a * b}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "inverse",
        title: L("The inverse matrix", "Die inverse Matrix"),
        summary: L(
            "Undoing a matrix, and solving Ax = b with it.",
            "Eine Matrix rückgängig machen, und damit Ax = b lösen.",
        ),
        lesson: [
            {
                type: "math",
                tex: [
                    "A A^{-1} = A^{-1} A = E",
                    "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}^{-1} = \\frac{1}{ad - bc} \\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}",
                ],
            },
            {
                type: "text",
                text: L(
                    "$E$ is the identity matrix: ones on the diagonal, zeros elsewhere. $A^{-1}$ exists exactly when $\\det A \\ne 0$. For bigger matrices: Gauss-Jordan on $(A \\mid E)$ until the left side is $E$; the right side is then $A^{-1}$. With it, $A\\vec{x} = \\vec{b}$ has the solution $\\vec{x} = A^{-1}\\vec{b}$.",
                    "$E$ ist die Einheitsmatrix: Einsen auf der Diagonale, sonst Nullen. $A^{-1}$ existiert genau dann, wenn $\\det A \\ne 0$. Bei größeren Matrizen: Gauß-Jordan auf $(A \\mid E)$, bis links $E$ steht; rechts steht dann $A^{-1}$. Damit hat $A\\vec{x} = \\vec{b}$ die Lösung $\\vec{x} = A^{-1}\\vec{b}$.",
                ),
            },
        ],
        tasks: [
            gen("two", rng => {
                for (;;) {
                    const matrix = randomMat(rng, 2, 2, 5);
                    const d = det2(matrix);
                    if (Math.abs(d) !== 1 && Math.abs(d) !== 2) continue;
                    const inv = [
                        [matrix[1]![1]! / d, -matrix[0]![1]! / d],
                        [-matrix[1]![0]! / d, matrix[0]![0]! / d],
                    ].map(row => row.map(x => (Object.is(x, -0) ? 0 : x)));
                    const swapped = [
                        [matrix[1]![1]!, -matrix[0]![1]!],
                        [-matrix[1]![0]!, matrix[0]![0]!],
                    ].map(row => row.map(x => (Object.is(x, -0) ? 0 : x)));
                    return {
                        kind: "number",
                        prompt: L(
                            m`Find $A^{-1}$ for $A = ${matTex(matrix)}$.`,
                            m`Bestimme $A^{-1}$ für $A = ${matTex(matrix)}$.`,
                        ),
                        fields: fields(inv.flat()),
                        columns: 2,
                        explain: L(
                            m`$\\det A = ${d}$. Swap the diagonal, flip the signs of the other two entries and divide by the determinant: $A^{-1} = ${d < 0 ? "-" : ""}${Math.abs(d) === 1 ? "" : `\\frac{1}{${Math.abs(d)}}`}${matTex(
                                swapped,
                            )}${d === 1 ? "" : ` = ${matTex(inv)}`}$`,
                            m`$\\det A = ${d}$. Diagonale tauschen, bei den beiden anderen Einträgen das Vorzeichen umdrehen und durch die Determinante teilen: $A^{-1} = ${d < 0 ? "-" : ""}${Math.abs(d) === 1 ? "" : `\\frac{1}{${Math.abs(d)}}`}${matTex(
                                swapped,
                            )}${d === 1 ? "" : ` = ${matTex(inv)}`}$`,
                        ),
                    };
                }
            }),
            gen("solve", rng => {
                const inverse = rng.pick([
                    {
                        a: [
                            [2, 1],
                            [1, 1],
                        ],
                        i: [
                            [1, -1],
                            [-1, 2],
                        ],
                    },
                    {
                        a: [
                            [3, 2],
                            [1, 1],
                        ],
                        i: [
                            [1, -2],
                            [-1, 3],
                        ],
                    },
                    {
                        a: [
                            [1, 2],
                            [0, 1],
                        ],
                        i: [
                            [1, -2],
                            [0, 1],
                        ],
                    },
                    {
                        a: [
                            [2, 3],
                            [1, 2],
                        ],
                        i: [
                            [2, -3],
                            [-1, 2],
                        ],
                    },
                ]);
                const b = randomVec(rng, 2, 6);
                const x = inverse.i.map(row => dot(row, b));
                return {
                    kind: "number",
                    prompt: L(
                        m`$A = ${matTex(inverse.a)}$ has $A^{-1} = ${matTex(inverse.i)}$. Solve $A\\vec{x} = ${vecTex(b)}$.`,
                        m`$A = ${matTex(inverse.a)}$ hat $A^{-1} = ${matTex(inverse.i)}$. Löse $A\\vec{x} = ${vecTex(b)}$.`,
                    ),
                    fields: fields(x, ["$x_1 =$", "$x_2 =$"]),
                    explain: L(
                        m`$\\vec{x} = A^{-1}\\vec{b} = ${vecTex(x)}$`,
                        m`$\\vec{x} = A^{-1}\\vec{b} = ${vecTex(x)}$`,
                    ),
                };
            }),
            gen("exists", rng => {
                const singular = rng.bool();
                const a = rng.nonzero(-4, 4);
                const b = rng.nonzero(-4, 4);
                const k = rng.nonzero(-3, 3);
                const matrix = singular
                    ? [
                          [a, b],
                          [k * a, k * b],
                      ]
                    : [
                          [a, b],
                          [k * a, k * b + rng.nonzero(-2, 2)],
                      ];
                return {
                    kind: "choice",
                    prompt: L(m`Is $${matTex(matrix)}$ invertible?`, m`Ist $${matTex(matrix)}$ invertierbar?`),
                    options: [
                        singular ? { label: L("yes", "ja") } : { label: L("yes", "ja"), correct: true as const },
                        singular ? { label: L("no", "nein"), correct: true as const } : { label: L("no", "nein") },
                    ],
                    explain: singular
                        ? L(
                              "$\\det = 0$ (the rows are multiples): not invertible.",
                              "$\\det = 0$ (die Zeilen sind Vielfache): nicht invertierbar.",
                          )
                        : L(
                              m`$\\det = ${det2(matrix)} \\ne 0$: invertible.`,
                              m`$\\det = ${det2(matrix)} \\ne 0$: invertierbar.`,
                          ),
                };
            }),
            gen("product-inverse", rng => {
                return {
                    kind: "choice",
                    prompt: L(
                        "What is $(AB)^{-1}$ for invertible $A$, $B$?",
                        "Was ist $(AB)^{-1}$ für invertierbare $A$, $B$?",
                    ),
                    options: choices(rng, "$B^{-1}A^{-1}$", [
                        {
                            label: "$A^{-1}B^{-1}$",
                            why: L(
                                "The order reverses: AB applies B first, so B is undone last.",
                                "Die Reihenfolge dreht sich um: AB wendet zuerst B an, also wird B zuletzt rückgängig gemacht.",
                            ),
                        },
                        "$\\frac{1}{AB}$",
                        "$(BA)^{-1}$",
                    ]),
                    explain: L(
                        "$AB \\cdot B^{-1}A^{-1} = A E A^{-1} = E$: the order reverses, like taking off socks and shoes.",
                        "$AB \\cdot B^{-1}A^{-1} = A E A^{-1} = E$: Die Reihenfolge dreht sich um, wie bei Socken und Schuhen.",
                    ),
                };
            }),
        ],
    },
    {
        id: "linear-maps",
        title: L("Linear maps", "Lineare Abbildungen"),
        summary: L(
            "Matrices as transformations: rotations, reflections, stretches.",
            "Matrizen als Abbildungen: Drehungen, Spiegelungen, Streckungen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A matrix moves every point: $\\vec{x} \\mapsto A\\vec{x}$. Its **columns** are the images of the unit vectors $\\vec{e}_1$, $\\vec{e}_2$, so you can read the map off the columns.",
                    "Eine Matrix bewegt jeden Punkt: $\\vec{x} \\mapsto A\\vec{x}$. Ihre **Spalten** sind die Bilder der Einheitsvektoren $\\vec{e}_1$, $\\vec{e}_2$, man kann die Abbildung also an den Spalten ablesen.",
                ),
            },
            {
                type: "table",
                head: [L("Map", "Abbildung", "linear map"), L("Matrix", "Matrix")],
                rows: [
                    [
                        L("rotation by $\\varphi$", "Drehung um $\\varphi$"),
                        "$\\begin{pmatrix} \\cos\\varphi & -\\sin\\varphi \\\\ \\sin\\varphi & \\cos\\varphi \\end{pmatrix}$",
                    ],
                    [
                        L("reflection in the x-axis", "Spiegelung an der x-Achse"),
                        "$\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$",
                    ],
                    [L("stretch by $k$", "Streckung um $k$"), "$\\begin{pmatrix} k & 0 \\\\ 0 & k \\end{pmatrix}$"],
                    [L("shear", "Scherung"), "$\\begin{pmatrix} 1 & s \\\\ 0 & 1 \\end{pmatrix}$"],
                ],
            },
            {
                type: "figure",
                figure: {
                    view: [-3, 3, -2, 3],
                    items: [
                        {
                            kind: "polygon",
                            points: [
                                [0, 0],
                                [1, 0],
                                [1, 1],
                                [0, 1],
                            ],
                            tone: "cyan",
                            fill: true,
                        },
                        {
                            kind: "polygon",
                            points: [
                                [0, 0],
                                [1, 0],
                                [2, 1],
                                [1, 1],
                            ],
                            tone: "lime",
                            fill: true,
                        },
                    ],
                },
                caption: L(
                    "The unit square and its image under the shear with $s = 1$.",
                    "Das Einheitsquadrat und sein Bild unter der Scherung mit $s = 1$.",
                ),
            },
        ],
        tasks: [
            gen("image", rng => {
                const a = randomMat(rng, 2, 2, 2);
                let p: [number, number] = [rng.int(-2, 2), rng.int(-2, 2)];
                // The origin always stays where it is: nothing to work out.
                while (p[0] === 0 && p[1] === 0) p = [rng.int(-2, 2), rng.int(-2, 2)];
                const image: [number, number] = [dot(a[0]!, p), dot(a[1]!, p)];
                return {
                    kind: "points",
                    prompt: L(
                        m`Place the image of $P(${p[0]} \\mid ${p[1]})$ under $A = ${matTex(a)}$.`,
                        m`Setze das Bild von $P(${p[0]} \\mid ${p[1]})$ unter $A = ${matTex(a)}$.`,
                    ),
                    view: [-8, 8, -8, 8],
                    items: [{ kind: "point", at: p, label: "P", tone: "ink" }],
                    answer: [image],
                    explain: L(
                        m`Each row times the point: $${dotTex(a[0]!, p)} = ${image[0]}$ and $${dotTex(a[1]!, p)} = ${image[1]}$. So $A ${vecTex(p)} = ${vecTex(image)}$`,
                        m`Jede Zeile mal den Punkt: $${dotTex(a[0]!, p)} = ${image[0]}$ und $${dotTex(a[1]!, p)} = ${image[1]}$. Also $A ${vecTex(p)} = ${vecTex(image)}$`,
                    ),
                };
            }),
            gen("rotation", rng => {
                const angle = rng.pick([90, 180, 270]);
                const c = Math.round(Math.cos((angle * Math.PI) / 180));
                const s = Math.round(Math.sin((angle * Math.PI) / 180));
                return {
                    kind: "number",
                    prompt: L(
                        m`Write the matrix of the rotation by $${angle}°$ anticlockwise about the origin.`,
                        m`Gib die Matrix der Drehung um $${angle}°$ gegen den Uhrzeigersinn um den Ursprung an.`,
                    ),
                    fields: fields([c, -s, s, c].map(x => (Object.is(x, -0) ? 0 : x))),
                    columns: 2,
                    explain: L(
                        m`$\\cos ${angle}° = ${c}$, $\\sin ${angle}° = ${s}$: $${matTex([
                            [c, -s || 0],
                            [s, c],
                        ])}$`,
                        m`$\\cos ${angle}° = ${c}$, $\\sin ${angle}° = ${s}$: $${matTex([
                            [c, -s || 0],
                            [s, c],
                        ])}$`,
                    ),
                };
            }),
            gen("from-columns", rng => {
                const e1 = [rng.int(-3, 3), rng.int(-3, 3)];
                const e2 = [rng.int(-3, 3), rng.int(-3, 3)];
                return {
                    kind: "number",
                    prompt: L(
                        m`A linear map sends $\\vec{e}_1$ to $${vecTex(e1)}$ and $\\vec{e}_2$ to $${vecTex(e2)}$. What is its matrix?`,
                        m`Eine lineare Abbildung schickt $\\vec{e}_1$ auf $${vecTex(e1)}$ und $\\vec{e}_2$ auf $${vecTex(e2)}$. Wie lautet ihre Matrix?`,
                    ),
                    fields: fields([e1[0]!, e2[0]!, e1[1]!, e2[1]!]),
                    columns: 2,
                    explain: L(
                        m`The images are the columns: $${matTex([
                            [e1[0]!, e2[0]!],
                            [e1[1]!, e2[1]!],
                        ])}$`,
                        m`Die Bilder sind die Spalten: $${matTex([
                            [e1[0]!, e2[0]!],
                            [e1[1]!, e2[1]!],
                        ])}$`,
                    ),
                };
            }),
            gen("area-factor", rng => {
                const matrix = randomMat(rng, 2, 2, 4);
                const d = det2(matrix);
                return {
                    kind: "number",
                    prompt: L(
                        m`A shape of area $3$ is mapped by $${matTex(matrix)}$. What area does the image have?`,
                        m`Eine Figur mit Flächeninhalt $3$ wird mit $${matTex(matrix)}$ abgebildet. Welchen Flächeninhalt hat das Bild?`,
                    ),
                    fields: [{ answer: 3 * Math.abs(d) }],
                    explain: L(
                        m`Areas are multiplied by $|\\det A|$. $\\det A = ${paren(matrix[0]![0]!)} \\cdot ${paren(matrix[1]![1]!)} - ${paren(matrix[0]![1]!)} \\cdot ${paren(matrix[1]![0]!)} = ${d}$, so the image has area $3 \\cdot ${Math.abs(d)} = ${3 * Math.abs(d)}$.`,
                        m`Flächen werden mit $|\\det A|$ multipliziert. $\\det A = ${paren(matrix[0]![0]!)} \\cdot ${paren(matrix[1]![1]!)} - ${paren(matrix[0]![1]!)} \\cdot ${paren(matrix[1]![0]!)} = ${d}$, also hat das Bild den Flächeninhalt $3 \\cdot ${Math.abs(d)} = ${3 * Math.abs(d)}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "eigenvalues",
        title: L("Eigenvalues and eigenvectors", "Eigenwerte und Eigenvektoren"),
        summary: L("Directions a matrix only stretches: Av = λv.", "Richtungen, die eine Matrix nur streckt: Av = λv."),
        lesson: [
            {
                type: "math",
                tex: ["A\\vec{v} = \\lambda\\vec{v}, \\quad \\vec{v} \\ne \\vec{0}", "\\det(A - \\lambda E) = 0"],
            },
            {
                type: "text",
                text: L(
                    "An **eigenvector** stays on its own line under $A$, it is only stretched by the **eigenvalue** $\\lambda$. The eigenvalues are the zeros of the characteristic polynomial $\\det(A - \\lambda E)$. For a $2 \\times 2$ matrix: $\\lambda^2 - (\\operatorname{tr} A)\\lambda + \\det A = 0$, where the trace $\\operatorname{tr} A$ is the sum of the entries on the main diagonal.",
                    "Ein **Eigenvektor** bleibt unter $A$ auf seiner Geraden, er wird nur um den **Eigenwert** $\\lambda$ gestreckt. Die Eigenwerte sind die Nullstellen des charakteristischen Polynoms $\\det(A - \\lambda E)$. Für eine $2 \\times 2$-Matrix: $\\lambda^2 - (\\operatorname{Spur} A)\\lambda + \\det A = 0$, dabei ist $\\operatorname{Spur} A$ die Summe der Einträge auf der Hauptdiagonalen.",
                ),
            },
            {
                type: "example",
                title: L(
                    "$A = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$",
                    "$A = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$",
                ),
                steps: [
                    L(
                        "$\\lambda^2 - 4\\lambda + 3 = 0$, so $\\lambda = 1$ and $\\lambda = 3$",
                        "$\\lambda^2 - 4\\lambda + 3 = 0$, also $\\lambda = 1$ und $\\lambda = 3$",
                    ),
                    L(
                        "$\\lambda = 3$: $\\binom{1}{1}$, $\\lambda = 1$: $\\binom{1}{-1}$",
                        "$\\lambda = 3$: $\\binom{1}{1}$, $\\lambda = 1$: $\\binom{1}{-1}$",
                    ),
                ],
            },
        ],
        tasks: [
            gen("eigenvalues", rng => {
                const l1 = rng.int(-4, 5);
                let l2 = rng.int(-4, 5);
                while (l2 === l1) l2 = rng.int(-4, 5);
                // An upper triangular matrix with eigenvalues l1, l2, conjugated by a shear so all entries
                // are filled and stay whole numbers.
                const p = rng.nonzero(-2, 2);
                const a = [
                    [l1, p * (l2 - l1)],
                    [0, l2],
                ];
                const q = rng.nonzero(-2, 2);
                const t = [
                    [1, 0],
                    [q, 1],
                ];
                const ti = [
                    [1, 0],
                    [-q, 1],
                ];
                const matrix = matMul(matMul(t, a), ti);
                return {
                    kind: "set",
                    prompt: L(
                        m`Find the eigenvalues of $${matTex(matrix)}$.`,
                        m`Bestimme die Eigenwerte von $${matTex(matrix)}$.`,
                    ),
                    answer: [l1, l2],
                    variable: "\\lambda",
                    explain: L(
                        m`$\\det(A - \\lambda E) = 0$ is $\\lambda^2 - (\\text{trace})\\lambda + \\det A = 0$. With trace $${l1 + l2}$ and determinant $${l1 * l2}$: $${poly([1, -(l1 + l2), l1 * l2], "\\lambda")} = 0$, so $\\lambda = ${Math.min(l1, l2)}$ or $\\lambda = ${Math.max(l1, l2)}$`,
                        m`$\\det(A - \\lambda E) = 0$ ist $\\lambda^2 - (\\text{Spur})\\lambda + \\det A = 0$. Mit Spur $${l1 + l2}$ und Determinante $${l1 * l2}$: $${poly([1, -(l1 + l2), l1 * l2], "\\lambda")} = 0$, also $\\lambda = ${Math.min(l1, l2)}$ oder $\\lambda = ${Math.max(l1, l2)}$`,
                    ),
                };
            }),
            gen("triangular", rng => {
                const d = [rng.int(-5, 5), rng.int(-5, 5), rng.int(-5, 5)];
                const unique = [...new Set(d)];
                const matrix = [
                    [d[0]!, rng.int(-4, 4), rng.int(-4, 4)],
                    [0, d[1]!, rng.int(-4, 4)],
                    [0, 0, d[2]!],
                ];
                return {
                    kind: "set",
                    prompt: L(
                        m`What are the eigenvalues of $${matTex(matrix)}$?`,
                        m`Welche Eigenwerte hat $${matTex(matrix)}$?`,
                    ),
                    answer: unique,
                    variable: "\\lambda",
                    explain: L(
                        m`Triangular matrix: the eigenvalues are on the diagonal, here $${[...unique].sort((x, y) => x - y).join(",\\ ")}$.`,
                        m`Dreiecksmatrix: Die Eigenwerte stehen auf der Diagonale, hier $${[...unique].sort((x, y) => x - y).join(";\\ ")}$.`,
                    ),
                };
            }),
            gen("check-vector", rng => {
                const a = rng.int(1, 4);
                const b = rng.int(1, 3);
                const matrix = [
                    [a, b],
                    [b, a],
                ];
                const isEigen = rng.bool();
                const v = isEigen
                    ? rng.pick([
                          [1, 1],
                          [1, -1],
                          [2, 2],
                          [-1, 1],
                      ])
                    : rng.pick([
                          [1, 0],
                          [0, 1],
                          [1, 2],
                          [2, 1],
                      ]);
                const image = matrix.map(row => dot(row, v));
                return {
                    kind: "choice",
                    prompt: L(
                        m`Is $${vecTex(v)}$ an eigenvector of $${matTex(matrix)}$?`,
                        m`Ist $${vecTex(v)}$ ein Eigenvektor von $${matTex(matrix)}$?`,
                    ),
                    options: [
                        isEigen ? { label: L("yes", "ja"), correct: true as const } : { label: L("yes", "ja") },
                        isEigen ? { label: L("no", "nein") } : { label: L("no", "nein"), correct: true as const },
                    ],
                    explain: isEigen
                        ? L(
                              m`$A\\vec{v} = ${vecTex(image)} = ${num(image[0]! / v[0]!)}\\vec{v}$: yes, eigenvalue $${num(image[0]! / v[0]!)}$.`,
                              m`$A\\vec{v} = ${vecTex(image)} = ${num(image[0]! / v[0]!)}\\vec{v}$: ja, Eigenwert $${num(image[0]! / v[0]!)}$.`,
                          )
                        : L(
                              m`$A\\vec{v} = ${vecTex(image)}$ is not a multiple of $\\vec{v}$.`,
                              m`$A\\vec{v} = ${vecTex(image)}$ ist kein Vielfaches von $\\vec{v}$.`,
                          ),
                };
            }),
            gen("trace-det", rng => {
                const l1 = rng.int(-5, 5);
                const l2 = rng.int(-5, 5);
                return {
                    kind: "number",
                    prompt: L(
                        m`A $2 \\times 2$ matrix has the eigenvalues $${l1}$ and $${l2}$. What are its trace and determinant?`,
                        m`Eine $2 \\times 2$-Matrix hat die Eigenwerte $${l1}$ und $${l2}$. Wie groß sind Spur und Determinante?`,
                    ),
                    fields: [
                        { label: "$\\operatorname{tr} A =$", answer: l1 + l2, form: "integer" },
                        { label: "$\\det A =$", answer: l1 * l2, form: "integer" },
                    ],
                    explain: L(
                        m`The trace is the sum of the eigenvalues, the determinant their product: $${l1} + ${paren(l2)} = ${l1 + l2}$ and $${l1} \\cdot ${paren(l2)} = ${l1 * l2}$.`,
                        m`Die Spur ist die Summe der Eigenwerte, die Determinante ihr Produkt: $${l1} + ${paren(l2)} = ${l1 + l2}$ und $${l1} \\cdot ${paren(l2)} = ${l1 * l2}$.`,
                    ),
                };
            }),
        ],
    },
];
