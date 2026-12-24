import {
    choices,
    fracInput,
    fracTex,
    gen,
    L,
    m,
    num,
    paren,
    poly,
    polyAt,
    polyDiff,
    polyMul,
    round,
    same,
    signed,
} from "./build";
import type { Level } from "./types";

/** Course 8, upper school (Oberstufe): limits, derivatives, curve sketching, integrals. */

/** An antiderivative's coefficients (constant 0), highest power first. */
function polyIntegrate(coefficients: readonly number[]): number[] {
    const degree = coefficients.length - 1;
    return [...coefficients.map((c, i) => c / (degree - i + 1)), 0];
}

/** A random polynomial of a degree, leading coefficient non-zero. */
function randomPoly(
    rng: { int(a: number, b: number): number; nonzero(a: number, b: number): number },
    degree: number,
    range = 5,
): number[] {
    return [rng.nonzero(-range, range), ...Array.from({ length: degree }, () => rng.int(-range, range))];
}

/** A polynomial for typing, with fractions as a/b (from exact thirds, quarters...). */
function polyInput(coefficients: readonly number[]): string {
    const degree = coefficients.length - 1;
    const parts: string[] = [];
    coefficients.forEach((c, i) => {
        if (Math.abs(c) < 1e-12) return;
        const power = degree - i;
        const value = Number.isInteger(c) ? String(c) : `(${fractionOf(c)})`;
        parts.push(`${value}${power === 0 ? "" : power === 1 ? "*x" : `*x^${power}`}`);
    });
    return parts.length === 0 ? "0" : parts.join(" + ");
}

/** A decimal that is a fraction with a small denominator, as "p/q". */
function fractionOf(value: number): string {
    for (let q = 1; q <= 24; q += 1) {
        const p = Math.round(value * q);
        if (Math.abs(p / q - value) < 1e-9) return fracInput(p, q);
    }
    return String(value);
}

/** A fraction answer; when its decimals never end (thirds, sixths ...), a rounded one counts too. */
function exactOrRounded(answer: string) {
    const q = Number(answer.split("/")[1] ?? 1);
    const rounds = 1000 % q !== 0;
    return {
        field: { answer, ...(rounds && { tol: 0.00051 }) },
        note: rounds
            ? L(
                  " Give a fraction or round to three decimals.",
                  " Gib einen Bruch an oder runde auf drei Nachkommastellen.",
              )
            : same(""),
    };
}

/** LaTeX for a polynomial whose coefficients may be fractions. */
function polyTex(coefficients: readonly number[], variable = "x"): string {
    const degree = coefficients.length - 1;
    const parts: string[] = [];
    coefficients.forEach((c, i) => {
        if (Math.abs(c) < 1e-12) return;
        const power = degree - i;
        const magnitude = Math.abs(c);
        const [p, q] = fractionOf(magnitude).split("/").map(Number) as [number, number | undefined];
        const coefficient = q ? `\\frac{${p}}{${q}}` : magnitude === 1 && power > 0 ? "" : num(magnitude);
        const body = `${coefficient}${power === 0 ? "" : power === 1 ? variable : `${variable}^{${power}}`}`;
        parts.push(parts.length === 0 ? (c < 0 ? `-${body}` : body) : c < 0 ? `- ${body}` : `+ ${body}`);
    });
    return parts.length === 0 ? "0" : parts.join(" ");
}

/** A coefficient in front of a term: 1 and -1 show only their sign. */
const lead = (value: number): string => (value === 1 ? "" : value === -1 ? "-" : num(value));

/** The same for a later term: "+ ", "- ", "+ 3", "- 3". */
const more = (value: number): string => (Math.abs(value) === 1 ? (value < 0 ? "- " : "+ ") : signed(value));

/** LaTeX for a value that is a fraction with a small denominator. */
function fractionTex(value: number): string {
    const [p, q] = fractionOf(value).split("/").map(Number) as [number, number | undefined];
    return q ? fracTex(p, q) : num(p);
}

export const CALCULUS: readonly Level[] = [
    {
        id: "sequences-limits",
        title: L("Sequences and limits", "Folgen und Grenzwerte"),
        summary: L(
            "Arithmetic and geometric sequences, and where a sequence is heading.",
            "Arithmetische und geometrische Folgen, und wohin eine Folge strebt.",
        ),
        lesson: [
            {
                type: "table",
                head: [L("Sequence", "Folge"), L("Term number $n$", "Glied Nummer $n$")],
                rows: [
                    [L("arithmetic: always add $d$", "arithmetisch: immer $d$ dazu"), "$a_n = a_1 + (n - 1)d$"],
                    [L("geometric: always times $q$", "geometrisch: immer mal $q$"), "$a_n = a_1 \\cdot q^{n-1}$"],
                ],
            },
            {
                type: "text",
                text: L(
                    "A sequence **converges** to the limit $a$ when its terms get arbitrarily close to $a$ and stay there: $\\lim_{n \\to \\infty} \\frac{1}{n} = 0$. A geometric sequence converges to 0 when $|q| < 1$.",
                    "Eine Folge **konvergiert** gegen den Grenzwert $a$, wenn ihre Glieder $a$ beliebig nahe kommen und dort bleiben: $\\lim_{n \\to \\infty} \\frac{1}{n} = 0$. Eine geometrische Folge konvergiert gegen 0, wenn $|q| < 1$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "A **series** adds up the terms of a sequence, and $\\sum_{k=0}^{\\infty}$ means: add them all, for $k = 0, 1, 2, \\ldots$ For $|q| < 1$ the geometric series has a finite sum: $\\sum_{k=0}^{\\infty} a \\cdot q^k = \\frac{a}{1 - q}$.",
                    "Eine **Reihe** summiert die Glieder einer Folge, und $\\sum_{k=0}^{\\infty}$ heißt: alle addieren, für $k = 0, 1, 2, \\ldots$ Für $|q| < 1$ hat die geometrische Reihe eine endliche Summe: $\\sum_{k=0}^{\\infty} a \\cdot q^k = \\frac{a}{1 - q}$.",
                ),
            },
            {
                type: "example",
                title: L(
                    "$\\lim_{n \\to \\infty} \\frac{3n^2 + 1}{n^2 - 5}$",
                    "$\\lim_{n \\to \\infty} \\frac{3n^2 + 1}{n^2 - 5}$",
                ),
                steps: [
                    L(
                        "Divide by the highest power $n^2$: $\\frac{3 + 1/n^2}{1 - 5/n^2}$",
                        "Durch die höchste Potenz $n^2$ teilen: $\\frac{3 + 1/n^2}{1 - 5/n^2}$",
                    ),
                    L("$\\to \\frac{3}{1} = 3$", "$\\to \\frac{3}{1} = 3$"),
                ],
            },
        ],
        tasks: [
            gen("arithmetic", rng => {
                const a1 = rng.int(-10, 10);
                const d = rng.nonzero(-6, 6);
                const n = rng.int(10, 60);
                return {
                    kind: "number",
                    prompt: L(
                        m`An arithmetic sequence starts $${a1}, ${a1 + d}, ${a1 + 2 * d}, \\ldots$ What is $a_{${n}}$?`,
                        m`Eine arithmetische Folge beginnt mit $${a1}, ${a1 + d}, ${a1 + 2 * d}, \\ldots$ Wie lautet $a_{${n}}$?`,
                    ),
                    fields: [{ label: `$a_{${n}} =$`, answer: a1 + (n - 1) * d, form: "integer" }],
                    explain: L(
                        m`$d = ${d}$, $a_{${n}} = ${a1} + ${n - 1} \\cdot ${paren(d)} = ${a1 + (n - 1) * d}$`,
                        m`$d = ${d}$, $a_{${n}} = ${a1} + ${n - 1} \\cdot ${paren(d)} = ${a1 + (n - 1) * d}$`,
                    ),
                };
            }),
            gen("geometric", rng => {
                const q = rng.pick([2, 3, -2, 0.5]);
                // A halving sequence starts at a multiple of 256, so the term asked for is still a whole number.
                const a1 = q === 0.5 ? rng.pick([256, 512, 768, 1024, -512]) : rng.pick([1, 2, 3, 5, -2]);
                const n = rng.int(5, 9);
                return {
                    kind: "number",
                    prompt: L(
                        m`A geometric sequence starts $${num(a1)}, ${num(a1 * q)}, ${num(a1 * q * q)}, \\ldots$ What is $a_{${n}}$?`,
                        m`Eine geometrische Folge beginnt mit $${num(a1)}, ${num(a1 * q)}, ${num(a1 * q * q)}, \\ldots$ Wie lautet $a_{${n}}$?`,
                    ),
                    fields: [{ label: `$a_{${n}} =$`, answer: a1 * q ** (n - 1) }],
                    explain: L(
                        m`Each term is the one before times $q = ${num(q)}$. From $a_1$ to $a_{${n}}$ that happens ${n - 1} times: $a_{${n}} = ${num(a1)} \\cdot ${paren(q)}^{${n - 1}} = ${num(a1 * q ** (n - 1))}$`,
                        m`Jedes Glied ist das vorige mal $q = ${num(q)}$. Von $a_1$ bis $a_{${n}}$ passiert das ${n - 1}-mal: $a_{${n}} = ${num(a1)} \\cdot ${paren(q)}^{${n - 1}} = ${num(a1 * q ** (n - 1))}$`,
                    ),
                };
            }),
            gen("rational-limit", rng => {
                const a = rng.nonzero(-6, 6);
                const b = rng.int(1, 5);
                const c = rng.int(-9, 9);
                const d = rng.int(-9, 9);
                const value = exactOrRounded(fracInput(a, b));
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\lim_{n \\to \\infty} \\frac{${poly([a, c, 1], "n")}}{${poly([b, 0, d], "n")}}$.${value.note}`,
                        m`Berechne $\\lim_{n \\to \\infty} \\frac{${poly([a, c, 1], "n")}}{${poly([b, 0, d], "n")}}$.${value.note}`,
                    ),
                    fields: [value.field],
                    explain: L(
                        m`Same degree: the ratio of the leading coefficients, $${fracTex(a, b)}$.`,
                        m`Gleicher Grad: das Verhältnis der Leitkoeffizienten, $${fracTex(a, b)}$.`,
                    ),
                };
            }),
            gen("converges", rng => {
                const cases = [
                    {
                        tex: "\\left(\\frac{2}{3}\\right)^n",
                        ok: true,
                        why: L(
                            "Each term is $\\frac{2}{3}$ of the one before, so the terms shrink towards $0$.",
                            "Jedes Glied ist $\\frac{2}{3}$ des vorigen, also schrumpfen die Glieder gegen $0$.",
                        ),
                    },
                    {
                        tex: "\\left(\\frac{3}{2}\\right)^n",
                        ok: false,
                        why: L(
                            "Each term is $1.5$ times the one before: the terms grow beyond every bound.",
                            "Jedes Glied ist das $1.5$-Fache des vorigen: Die Glieder wachsen über jede Grenze.",
                        ),
                    },
                    {
                        tex: "\\frac{n + 1}{n}",
                        ok: true,
                        why: L(
                            "$\\frac{n + 1}{n} = 1 + \\frac{1}{n}$, and $\\frac{1}{n}$ goes to $0$: the limit is $1$.",
                            "$\\frac{n + 1}{n} = 1 + \\frac{1}{n}$, und $\\frac{1}{n}$ geht gegen $0$: Der Grenzwert ist $1$.",
                        ),
                    },
                    {
                        tex: "(-1)^n",
                        ok: false,
                        why: L(
                            "It jumps between $-1$ and $1$ forever and never settles on one value.",
                            "Sie springt für immer zwischen $-1$ und $1$ und legt sich nie auf einen Wert fest.",
                        ),
                    },
                    {
                        tex: "\\frac{(-1)^n}{n}",
                        ok: true,
                        why: L(
                            "The sign keeps flipping, but the size $\\frac{1}{n}$ shrinks: the limit is $0$.",
                            "Das Vorzeichen wechselt ständig, aber der Betrag $\\frac{1}{n}$ schrumpft: Der Grenzwert ist $0$.",
                        ),
                    },
                    {
                        tex: "\\sqrt{n}",
                        ok: false,
                        why: L(
                            "$\\sqrt{n}$ grows slowly, but it passes every bound: $\\sqrt{n} > 1000$ as soon as $n > 1\\,000\\,000$.",
                            "$\\sqrt{n}$ wächst langsam, übersteigt aber jede Grenze: $\\sqrt{n} > 1000$, sobald $n > 1\\,000\\,000$.",
                        ),
                    },
                    {
                        tex: "\\left(1 + \\frac{1}{n}\\right)^n",
                        ok: true,
                        why: L(
                            "This sequence rises more and more slowly and stays below $3$. Its limit is Euler's number $e \\approx 2.718$.",
                            "Diese Folge steigt immer langsamer und bleibt unter $3$. Ihr Grenzwert ist die Eulersche Zahl $e \\approx 2.718$.",
                        ),
                    },
                ];
                const c = rng.pick(cases);
                return {
                    kind: "choice",
                    prompt: L(m`Does $a_n = ${c.tex}$ converge?`, m`Konvergiert $a_n = ${c.tex}$?`),
                    options: [
                        c.ok ? { label: L("yes", "ja"), correct: true as const } : { label: L("yes", "ja") },
                        c.ok ? { label: L("no", "nein") } : { label: L("no", "nein"), correct: true as const },
                    ],
                    explain: c.why,
                };
            }),
            gen("geometric-series", rng => {
                const a = rng.int(2, 9);
                const q = rng.pick([0.5, 0.25, 0.2, 0.1, -0.5, 0.75]);
                const value = exactOrRounded(fractionOf(a / (1 - q)));
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\sum_{k=0}^{\\infty} ${a} \\cdot ${paren(q)}^k$.${value.note}`,
                        m`Berechne $\\sum_{k=0}^{\\infty} ${a} \\cdot ${paren(q)}^k$.${value.note}`,
                    ),
                    fields: [value.field],
                    explain: L(
                        m`$|q| < 1$, so the series has the sum $\\frac{a}{1 - q} = \\frac{${a}}{1 - ${paren(q)}} = \\frac{${a}}{${num(round(1 - q, 2))}} = ${fractionTex(a / (1 - q))}$`,
                        m`$|q| < 1$, also hat die Reihe die Summe $\\frac{a}{1 - q} = \\frac{${a}}{1 - ${paren(q)}} = \\frac{${a}}{${num(round(1 - q, 2))}} = ${fractionTex(a / (1 - q))}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "limits-continuity",
        title: L("Limits of functions and continuity", "Grenzwerte von Funktionen und Stetigkeit"),
        summary: L(
            "What f(x) approaches, gaps, poles and continuous functions.",
            "Wogegen f(x) strebt, Lücken, Polstellen und stetige Funktionen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "$\\lim_{x \\to a} f(x) = L$ means: $f(x)$ gets as close to $L$ as you like when $x$ gets close enough to $a$, no matter whether $f(a)$ exists. $f$ is **continuous** at $a$ when $\\lim_{x \\to a} f(x) = f(a)$: you can draw the graph without lifting the pen.",
                    "$\\lim_{x \\to a} f(x) = L$ heißt: $f(x)$ kommt $L$ beliebig nahe, wenn $x$ gegen $a$ geht, egal ob $f(a)$ existiert. $f$ ist **stetig** bei $a$, wenn $\\lim_{x \\to a} f(x) = f(a)$: Man kann den Graphen ohne Absetzen zeichnen.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-3, 5, -3, 6],
                    items: [
                        { kind: "fn", expr: "x + 2", tone: "cyan" },
                        { kind: "point", at: [2, 4], tone: "cyan", hollow: true },
                        { kind: "fn", expr: "1/(x - 4)", tone: "coral", domain: [3.05, 5] },
                        { kind: "vline", x: 4, tone: "coral", dashed: true },
                    ],
                },
                caption: L(
                    "Yellow: $\\frac{x^2 - 4}{x - 2}$ has a removable gap at 2 (limit 4). Red: a pole at 4.",
                    "Gelb: $\\frac{x^2 - 4}{x - 2}$ hat bei 2 eine hebbare Lücke (Grenzwert 4). Rot: eine Polstelle bei 4.",
                ),
            },
        ],
        tasks: [
            gen("removable", rng => {
                const a = rng.nonzero(-6, 6);
                const b = rng.nonzero(-6, 6);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\lim_{x \\to ${a}} \\frac{${poly(polyMul([1, -a], [1, b]))}}{${poly([1, -a])}}$.`,
                        m`Berechne $\\lim_{x \\to ${a}} \\frac{${poly(polyMul([1, -a], [1, b]))}}{${poly([1, -a])}}$.`,
                    ),
                    fields: [{ answer: a + b, form: "integer" }],
                    hint: L("Factor the numerator.", "Faktorisiere den Zähler."),
                    explain: L(
                        m`Putting in $${a}$ gives $\\frac{0}{0}$, so factor and cancel: $\\frac{(${poly([1, -a])})(${poly([1, b])})}{${poly([1, -a])}} = ${poly([1, b])}$ for $x \\ne ${a}$. For $x \\to ${a}$ that goes to $${a} ${signed(b)} = ${a + b}$.`,
                        m`Einsetzen von $${a}$ ergibt $\\frac{0}{0}$, also faktorisieren und kürzen: $\\frac{(${poly([1, -a])})(${poly([1, b])})}{${poly([1, -a])}} = ${poly([1, b])}$ für $x \\ne ${a}$. Für $x \\to ${a}$ geht das gegen $${a} ${signed(b)} = ${a + b}$.`,
                    ),
                };
            }),
            gen("infinity", rng => {
                const top = rng.int(1, 3);
                const bottom = rng.int(1, 3);
                const a = rng.nonzero(-5, 5);
                const b = rng.int(1, 6);
                const result = top < bottom ? "0" : top === bottom ? fracInput(a, b) : null;
                const power = (n: number) => (n === 1 ? "x" : `x^{${n}}`);
                const options = [
                    { label: "$0$", k: "0" },
                    { label: `$${fracTex(a, b)}$`, k: fracInput(a, b) },
                    { label: "$\\pm\\infty$", k: "inf" },
                ];
                return {
                    kind: "choice",
                    prompt: L(
                        m`What is $\\lim_{x \\to \\infty} \\frac{${lead(a)}${power(top)} + 1}{${lead(b)}${power(bottom)} - 2}$?`,
                        m`Was ist $\\lim_{x \\to \\infty} \\frac{${lead(a)}${power(top)} + 1}{${lead(b)}${power(bottom)} - 2}$?`,
                    ),
                    options: options.map(o =>
                        o.k === (result ?? "inf") ? { label: o.label, correct: true as const } : { label: o.label },
                    ),
                    explain: L(
                        top < bottom
                            ? "The denominator has the higher power of $x$ and grows faster, so the fraction goes to $0$."
                            : top === bottom
                              ? m`Top and bottom have the same highest power, so only the numbers in front of it count: $${fracTex(a, b)}$.`
                              : "The numerator has the higher power of $x$ and grows faster: the fraction passes every bound, there is no finite limit.",
                        top < bottom
                            ? "Der Nenner hat die höhere Potenz von $x$ und wächst schneller, also geht der Bruch gegen $0$."
                            : top === bottom
                              ? m`Zähler und Nenner haben dieselbe höchste Potenz, also zählen nur die Zahlen davor: $${fracTex(a, b)}$.`
                              : "Der Zähler hat die höhere Potenz von $x$ und wächst schneller: Der Bruch übersteigt jede Grenze, es gibt keinen endlichen Grenzwert.",
                    ),
                };
            }),
            gen("pole", rng => {
                const p = rng.nonzero(-5, 5);
                const c = rng.nonzero(-5, 5);
                return {
                    kind: "points",
                    prompt: L(
                        m`Where does $f(x) = \\frac{${c}}{${poly([1, -p])}}$ have its pole? Place a point on the x-axis there.`,
                        m`Wo hat $f(x) = \\frac{${c}}{${poly([1, -p])}}$ ihre Polstelle? Setze dort einen Punkt auf die x-Achse.`,
                    ),
                    view: [-6, 6, -6, 6],
                    items: [{ kind: "fn", expr: `${c}/(x - ${p})`, tone: "cyan" }],
                    answer: [[p, 0]],
                    explain: L(
                        m`The denominator is 0 at $x = ${p}$, the numerator is not.`,
                        m`Der Nenner ist bei $x = ${p}$ null, der Zähler nicht.`,
                    ),
                };
            }),
            gen("continuous", rng => {
                const a = rng.int(-3, 3);
                const right = a * a;
                return {
                    kind: "number",
                    prompt: L(
                        m`$f(x) = x^2$ for $x \\le ${a}$ and $f(x) = x + c$ for $x > ${a}$. Which $c$ makes $f$ continuous?`,
                        m`$f(x) = x^2$ für $x \\le ${a}$ und $f(x) = x + c$ für $x > ${a}$. Welches $c$ macht $f$ stetig?`,
                    ),
                    fields: [{ label: "$c =$", answer: right - a, form: "integer" }],
                    explain: L(
                        m`Both pieces must meet at $x = ${a}$: $${paren(a)}^2 = ${a} + c$, so $c = ${right - a}$.`,
                        m`Beide Teile müssen sich bei $x = ${a}$ treffen: $${paren(a)}^2 = ${a} + c$, also $c = ${right - a}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "derivative-concept",
        title: L("The derivative", "Die Ableitung"),
        summary: L(
            "From the slope of a secant to the slope of the tangent.",
            "Von der Sekantensteigung zur Tangentensteigung.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "The **average rate of change** between $x_0$ and $x_0 + h$ is the slope of the secant. Let $h \\to 0$ and you get the slope of the tangent, the **derivative**:",
                    "Die **mittlere Änderungsrate** zwischen $x_0$ und $x_0 + h$ ist die Steigung der Sekante. Lässt man $h \\to 0$ gehen, erhält man die Steigung der Tangente, die **Ableitung**:",
                ),
            },
            { type: "math", tex: "f'(x_0) = \\lim_{h \\to 0} \\frac{f(x_0 + h) - f(x_0)}{h}" },
            {
                type: "explore",
                expr: "((1 + h)^2 - 1)/h*(x - 1) + 1",
                sliders: [{ name: "h", min: 0.1, max: 3, step: 0.1, value: 2 }],
                view: [-2, 5, -2, 10],
                items: [
                    { kind: "fn", expr: "x^2", tone: "cyan" },
                    { kind: "point", at: [1, 1], tone: "coral" },
                ],
                caption: L(
                    "The secant of $x^2$ through $x = 1$ and $x = 1 + h$. Shrink $h$: the slope goes to $f'(1) = 2$.",
                    "Die Sekante von $x^2$ durch $x = 1$ und $x = 1 + h$. Mach $h$ kleiner: Die Steigung geht gegen $f'(1) = 2$.",
                ),
            },
        ],
        tasks: [
            gen("secant", rng => {
                const coefficients = randomPoly(rng, 2, 4);
                const x0 = rng.int(-3, 2);
                const x1 = x0 + rng.int(1, 3);
                const f = (x: number) => polyAt(coefficients, x);
                return {
                    kind: "number",
                    prompt: L(
                        m`$f(x) = ${poly(coefficients)}$. Calculate the average rate of change between $x = ${x0}$ and $x = ${x1}$.`,
                        m`$f(x) = ${poly(coefficients)}$. Berechne die mittlere Änderungsrate zwischen $x = ${x0}$ und $x = ${x1}$.`,
                    ),
                    fields: [{ answer: fracInput(f(x1) - f(x0), x1 - x0) }],
                    explain: L(
                        m`$\\frac{f(${x1}) - f(${x0})}{${x1} - ${paren(x0)}} = \\frac{${f(x1)} - ${paren(f(x0))}}{${x1 - x0}} = ${fracTex(f(x1) - f(x0), x1 - x0)}$`,
                        m`$\\frac{f(${x1}) - f(${x0})}{${x1} - ${paren(x0)}} = \\frac{${f(x1)} - ${paren(f(x0))}}{${x1 - x0}} = ${fracTex(f(x1) - f(x0), x1 - x0)}$`,
                    ),
                };
            }),
            gen("read-tangent", rng => {
                const slope = rng.nonzero(-3, 3);
                const x0 = rng.int(-2, 2);
                const y0 = rng.int(-2, 2);
                const curve = `${y0} + ${slope}*(x - ${x0}) + 0.5*(x - ${x0})^2`;
                return {
                    kind: "number",
                    prompt: L(
                        m`The dashed line is the tangent to $f$ at $x_0 = ${x0}$. Read $f'(${x0})$ off it.`,
                        m`Die gestrichelte Gerade ist die Tangente an $f$ bei $x_0 = ${x0}$. Lies $f'(${x0})$ daran ab.`,
                    ),
                    figure: {
                        view: [-5, 5, -5, 6],
                        items: [
                            { kind: "fn", expr: curve, tone: "cyan", label: "f" },
                            { kind: "fn", expr: `${y0} + ${slope}*(x - ${x0})`, tone: "coral", dashed: true },
                            { kind: "point", at: [x0, y0], tone: "coral" },
                        ],
                    },
                    fields: [{ label: `$f'(${x0}) =$`, answer: slope, form: "integer" }],
                    explain:
                        slope > 0
                            ? L(
                                  m`The tangent rises by $${slope}$ per step to the right, and its slope is the derivative: $f'(${x0}) = ${slope}$.`,
                                  m`Die Tangente steigt pro Schritt nach rechts um $${slope}$, und ihre Steigung ist die Ableitung: $f'(${x0}) = ${slope}$.`,
                              )
                            : L(
                                  m`The tangent falls by $${-slope}$ per step to the right, and its slope is the derivative: $f'(${x0}) = ${slope}$.`,
                                  m`Die Tangente fällt pro Schritt nach rechts um $${-slope}$, und ihre Steigung ist die Ableitung: $f'(${x0}) = ${slope}$.`,
                              ),
                };
            }),
            gen("limit", rng => {
                const a = rng.nonzero(-4, 4);
                const x0 = rng.int(-3, 3);
                return {
                    kind: "number",
                    prompt: L(
                        m`Use the difference quotient: $f(x) = ${lead(a)}x^2$. Calculate $f'(${x0}) = \\lim_{h \\to 0} \\frac{f(${x0} + h) - f(${x0})}{h}$.`,
                        m`Mit dem Differenzenquotienten: $f(x) = ${lead(a)}x^2$. Berechne $f'(${x0}) = \\lim_{h \\to 0} \\frac{f(${x0} + h) - f(${x0})}{h}$.`,
                    ),
                    fields: [{ answer: 2 * a * x0, form: "integer" }],
                    explain: L(
                        x0 === 0
                            ? m`$\\frac{${lead(a)}h^2 - 0}{h} = ${lead(a)}h$, and that goes to $0$ for $h \\to 0$.`
                            : m`$\\frac{${lead(a)}(${x0} + h)^2 ${signed(-a * x0 * x0)}}{h} = \\frac{${2 * a * x0}h ${more(a)}h^2}{h} = ${2 * a * x0} ${more(a)}h$, and that goes to $${2 * a * x0}$ for $h \\to 0$.`,
                        x0 === 0
                            ? m`$\\frac{${lead(a)}h^2 - 0}{h} = ${lead(a)}h$, und das geht für $h \\to 0$ gegen $0$.`
                            : m`$\\frac{${lead(a)}(${x0} + h)^2 ${signed(-a * x0 * x0)}}{h} = \\frac{${2 * a * x0}h ${more(a)}h^2}{h} = ${2 * a * x0} ${more(a)}h$, und das geht für $h \\to 0$ gegen $${2 * a * x0}$.`,
                    ),
                };
            }),
            gen("meaning", rng => {
                const v = rng.int(2, 30);
                const t = rng.int(2, 10);
                return {
                    kind: "choice",
                    prompt: L(
                        m`$s(t)$ is the distance in metres after $t$ seconds, and $s'(${t}) = ${v}$. What does that mean?`,
                        m`$s(t)$ ist die Strecke in Metern nach $t$ Sekunden, und $s'(${t}) = ${v}$. Was bedeutet das?`,
                    ),
                    options: choices(
                        rng,
                        L(
                            m`At second ${t} the speed is ${v} m/s.`,
                            m`In Sekunde ${t} beträgt die Geschwindigkeit ${v} m/s.`,
                        ),
                        [
                            L(
                                m`After ${t} seconds, ${v} m were covered.`,
                                m`Nach ${t} Sekunden wurden ${v} m zurückgelegt.`,
                            ),
                            L(
                                m`The average speed up to second ${t} is ${v} m/s.`,
                                m`Die Durchschnittsgeschwindigkeit bis Sekunde ${t} beträgt ${v} m/s.`,
                            ),
                            L(
                                m`After ${v} seconds, ${t} m were covered.`,
                                m`Nach ${v} Sekunden wurden ${t} m zurückgelegt.`,
                            ),
                        ],
                    ),
                    explain: L(
                        "The derivative is the momentary rate of change: here the speed at that instant.",
                        "Die Ableitung ist die momentane Änderungsrate: hier die Geschwindigkeit in diesem Moment.",
                    ),
                };
            }),
        ],
    },
    {
        id: "derivative-rules",
        title: L("Derivative rules", "Ableitungsregeln"),
        summary: L(
            "Power, factor and sum rule, and the derivatives of sin, cos, e^x, ln x.",
            "Potenz-, Faktor- und Summenregel, und die Ableitungen von sin, cos, e^x, ln x.",
        ),
        lesson: [
            {
                type: "math",
                tex: [
                    "(x^n)' = n x^{n-1} \\qquad (c \\cdot f)' = c \\cdot f' \\qquad (f + g)' = f' + g'",
                    "(\\sin x)' = \\cos x \\qquad (\\cos x)' = -\\sin x \\qquad (e^x)' = e^x \\qquad (\\ln x)' = \\frac{1}{x}",
                ],
            },
            {
                type: "text",
                text: L(
                    "The power rule also works for negative and fractional exponents: $\\left(\\frac{1}{x}\\right)' = (x^{-1})' = -x^{-2}$, $(\\sqrt{x})' = (x^{1/2})' = \\frac{1}{2\\sqrt{x}}$.",
                    "Die Potenzregel gilt auch für negative und gebrochene Exponenten: $\\left(\\frac{1}{x}\\right)' = (x^{-1})' = -x^{-2}$, $(\\sqrt{x})' = (x^{1/2})' = \\frac{1}{2\\sqrt{x}}$.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "Type the derivative as a formula, like `6x^2 - 4` or `cos(x) + 2e^x`. The check compares values, so any correct form counts.",
                    "Tippe die Ableitung als Formel, etwa `6x^2 - 4` oder `cos(x) + 2e^x`. Die Prüfung vergleicht Werte, jede richtige Form zählt.",
                ),
            },
        ],
        tasks: [
            gen("polynomial", rng => {
                const f = randomPoly(rng, rng.int(2, 4), 6);
                return {
                    kind: "expr",
                    prompt: L(m`Differentiate $f(x) = ${poly(f)}$.`, m`Leite ab: $f(x) = ${poly(f)}$.`),
                    answer: poly(polyDiff(f), "x", true),
                    label: "f'(x) =",
                    explain: L(m`$f'(x) = ${poly(polyDiff(f))}$`, m`$f'(x) = ${poly(polyDiff(f))}$`),
                };
            }),
            gen("powers", rng => {
                const a = rng.nonzero(-5, 5);
                const n = rng.int(2, 4);
                const b = rng.nonzero(-4, 4);
                // b/(2√x), with the 2 cancelled when b is even.
                const rootPart = `${b < 0 ? "-" : ""}\\frac{${Math.abs(b) % 2 === 0 ? Math.abs(b) / 2 : Math.abs(b)}}{${Math.abs(b) % 2 === 0 ? "" : "2"}\\sqrt{x}}`;
                return {
                    kind: "expr",
                    prompt: L(
                        m`Differentiate $f(x) = ${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{x^{${n}}} ${more(b)}\\sqrt{x}$.`,
                        m`Leite ab: $f(x) = ${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{x^{${n}}} ${more(b)}\\sqrt{x}$.`,
                    ),
                    answer: `${-a * n}*x^(${-n - 1}) + ${b}/(2*sqrt(x))`,
                    domain: { x: [0.5, 4] },
                    label: "f'(x) =",
                    explain: L(
                        m`Write both as powers: $${lead(a)}x^{-${n}}$ gives $${-a * n}x^{${-n - 1}}$, and $${lead(b)}\\sqrt{x} = ${lead(b)}x^{1/2}$ gives $${rootPart}$.`,
                        m`Schreibe beides als Potenz: $${lead(a)}x^{-${n}}$ ergibt $${-a * n}x^{${-n - 1}}$, und $${lead(b)}\\sqrt{x} = ${lead(b)}x^{1/2}$ ergibt $${rootPart}$.`,
                    ),
                };
            }),
            gen("transcendental", rng => {
                const [a, b, c] = [rng.nonzero(-4, 4), rng.nonzero(-4, 4), rng.nonzero(-4, 4)];
                return {
                    kind: "expr",
                    prompt: L(
                        m`Differentiate $f(x) = ${lead(a)}\\sin x ${more(b)}e^x ${more(c)}\\ln x$.`,
                        m`Leite ab: $f(x) = ${lead(a)}\\sin x ${more(b)}e^x ${more(c)}\\ln x$.`,
                    ),
                    answer: `${a}*cos(x) + ${b}*e^x + ${c}/x`,
                    domain: { x: [0.3, 4] },
                    label: "f'(x) =",
                    explain: L(
                        m`$\\sin x$ becomes $\\cos x$, $e^x$ stays $e^x$, and $\\ln x$ becomes $\\frac{1}{x}$: $f'(x) = ${lead(a)}\\cos x ${more(b)}e^x ${c < 0 ? "-" : "+"} \\frac{${Math.abs(c)}}{x}$`,
                        m`Aus $\\sin x$ wird $\\cos x$, $e^x$ bleibt $e^x$, und aus $\\ln x$ wird $\\frac{1}{x}$: $f'(x) = ${lead(a)}\\cos x ${more(b)}e^x ${c < 0 ? "-" : "+"} \\frac{${Math.abs(c)}}{x}$`,
                    ),
                };
            }),
            gen("value", rng => {
                const f = randomPoly(rng, 3, 4);
                const x0 = rng.int(-3, 3);
                const slope = polyAt(polyDiff(f), x0);
                return {
                    kind: "number",
                    prompt: L(
                        m`$f(x) = ${poly(f)}$. Calculate $f'(${x0})$.`,
                        m`$f(x) = ${poly(f)}$. Berechne $f'(${x0})$.`,
                    ),
                    fields: [{ label: `$f'(${x0}) =$`, answer: slope, form: "integer" }],
                    explain: L(
                        m`$f'(x) = ${poly(polyDiff(f))}$, $f'(${x0}) = ${slope}$`,
                        m`$f'(x) = ${poly(polyDiff(f))}$, $f'(${x0}) = ${slope}$`,
                    ),
                };
            }),
            gen("second", rng => {
                const f = randomPoly(rng, 4, 4);
                const second = polyDiff(polyDiff(f));
                return {
                    kind: "expr",
                    prompt: L(
                        m`Find the second derivative of $f(x) = ${poly(f)}$.`,
                        m`Bestimme die zweite Ableitung von $f(x) = ${poly(f)}$.`,
                    ),
                    answer: poly(second, "x", true),
                    label: "f''(x) =",
                    explain: L(
                        m`$f'(x) = ${poly(polyDiff(f))}$, $f''(x) = ${poly(second)}$`,
                        m`$f'(x) = ${poly(polyDiff(f))}$, $f''(x) = ${poly(second)}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "product-quotient-chain",
        title: L("Product, quotient and chain rule", "Produkt-, Quotienten- und Kettenregel"),
        summary: L(
            "Derivatives of products, fractions and nested functions.",
            "Ableitungen von Produkten, Brüchen und verketteten Funktionen.",
        ),
        lesson: [
            {
                type: "math",
                tex: [
                    "(u \\cdot v)' = u'v + uv'",
                    "\\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2}",
                    "\\big(f(g(x))\\big)' = f'(g(x)) \\cdot g'(x)",
                ],
            },
            {
                type: "example",
                title: L("$f(x) = e^{3x^2}$", "$f(x) = e^{3x^2}$"),
                steps: [
                    L("outer $e^u$, inner $u = 3x^2$, $u' = 6x$", "außen $e^u$, innen $u = 3x^2$, $u' = 6x$"),
                    L("$f'(x) = e^{3x^2} \\cdot 6x$", "$f'(x) = e^{3x^2} \\cdot 6x$"),
                ],
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "Chain rule in words: outer derivative (inside left alone) times inner derivative.",
                    "Kettenregel in Worten: äußere Ableitung (innen unverändert) mal innere Ableitung.",
                ),
            },
        ],
        tasks: [
            gen("product", rng => {
                const n = rng.int(1, 3);
                const kind = rng.pick(["sin", "e", "ln"] as const);
                // x^n and its derivative, for typing and as LaTeX, without "x^1" or "1x^0".
                const u = n === 1 ? "x" : `x^${n}`;
                const du = n === 1 ? "" : n === 2 ? "2*x*" : `${n}*x^${n - 1}*`;
                const uTex = n === 1 ? "x" : `x^{${n}}`;
                const duTex = n === 1 ? "" : n === 2 ? "2x" : `${n}x^{${n - 1}}`;
                const lower = n === 1 ? "1" : n === 2 ? "x" : `x^${n - 1}`;
                const lowerTex = n === 1 ? "1" : n === 2 ? "x" : `x^{${n - 1}}`;
                const answers = {
                    sin: {
                        f: `${uTex}\\sin x`,
                        d: `${du}sin(x) + ${u}*cos(x)`,
                        v: "\\sin x",
                        dv: "\\cos x",
                        result: `${duTex}\\sin x + ${uTex}\\cos x`,
                    },
                    e: {
                        f: `${uTex}e^x`,
                        d: `${du}e^x + ${u}*e^x`,
                        v: "e^x",
                        dv: "e^x",
                        result: `${duTex}e^x + ${uTex}e^x`,
                    },
                    ln: {
                        f: `${uTex}\\ln x`,
                        d: `${du}ln(x) + ${lower}`,
                        v: "\\ln x",
                        dv: "\\frac{1}{x}",
                        result: `${duTex}\\ln x + ${lowerTex}`,
                    },
                };
                return {
                    kind: "expr",
                    prompt: L(m`Differentiate $f(x) = ${answers[kind].f}$.`, m`Leite ab: $f(x) = ${answers[kind].f}$.`),
                    answer: answers[kind].d,
                    domain: { x: [0.3, 3] },
                    label: "f'(x) =",
                    explain: L(
                        m`Product rule $u'v + uv'$ with $u = ${uTex}$, $u' = ${duTex || "1"}$, $v = ${answers[kind].v}$, $v' = ${answers[kind].dv}$: $f'(x) = ${answers[kind].result}$`,
                        m`Produktregel $u'v + uv'$ mit $u = ${uTex}$, $u' = ${duTex || "1"}$, $v = ${answers[kind].v}$, $v' = ${answers[kind].dv}$: $f'(x) = ${answers[kind].result}$`,
                    ),
                };
            }),
            gen("chain-power", rng => {
                const a = rng.nonzero(-4, 4);
                const b = rng.int(-5, 5);
                const n = rng.int(2, 6);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Differentiate $f(x) = (${poly([a, b])})^{${n}}$.`,
                        m`Leite ab: $f(x) = (${poly([a, b])})^{${n}}$.`,
                    ),
                    answer: `${n * a}*(${poly([a, b], "x", true)})${n === 2 ? "" : `^${n - 1}`}`,
                    label: "f'(x) =",
                    explain: L(
                        m`Outer derivative times inner derivative: $${n}(${poly([a, b])})${n === 2 ? "" : `^{${n - 1}}`} \\cdot ${paren(a)} = ${n * a}(${poly([a, b])})${n === 2 ? "" : `^{${n - 1}}`}$`,
                        m`Äußere Ableitung mal innere Ableitung: $${n}(${poly([a, b])})${n === 2 ? "" : `^{${n - 1}}`} \\cdot ${paren(a)} = ${n * a}(${poly([a, b])})${n === 2 ? "" : `^{${n - 1}}`}$`,
                    ),
                };
            }),
            gen("chain-function", rng => {
                // Not 1 or -1: sin(1x) is no chain-rule task.
                const k = rng.pick([-4, -3, -2, 2, 3, 4]);
                const kind = rng.pick(["exp", "sin", "cos", "ln"] as const);
                const map = {
                    exp: {
                        f: `e^{${k}x^2}`,
                        d: `${2 * k}*x*e^(${k}*x^2)`,
                        steps: L(
                            m`The outer $e^u$ stays $e^u$; the inner $u = ${k}x^2$ has $u' = ${2 * k}x$. $f'(x) = ${2 * k}x \\cdot e^{${k}x^2}$`,
                            m`Das äußere $e^u$ bleibt $e^u$; das innere $u = ${k}x^2$ hat $u' = ${2 * k}x$. $f'(x) = ${2 * k}x \\cdot e^{${k}x^2}$`,
                        ),
                    },
                    sin: {
                        f: `\\sin(${k}x)`,
                        d: `${k}*cos(${k}*x)`,
                        steps: L(
                            m`The outer $\\sin u$ becomes $\\cos u$; the inner $u = ${k}x$ has $u' = ${k}$. $f'(x) = ${k}\\cos(${k}x)$`,
                            m`Aus dem äußeren $\\sin u$ wird $\\cos u$; das innere $u = ${k}x$ hat $u' = ${k}$. $f'(x) = ${k}\\cos(${k}x)$`,
                        ),
                    },
                    cos: {
                        f: `\\cos(x^2 ${signed(k)})`,
                        d: `-2*x*sin(x^2 + ${k})`,
                        steps: L(
                            m`The outer $\\cos u$ becomes $-\\sin u$; the inner $u = x^2 ${signed(k)}$ has $u' = 2x$. $f'(x) = -2x\\sin(x^2 ${signed(k)})$`,
                            m`Aus dem äußeren $\\cos u$ wird $-\\sin u$; das innere $u = x^2 ${signed(k)}$ hat $u' = 2x$. $f'(x) = -2x\\sin(x^2 ${signed(k)})$`,
                        ),
                    },
                    ln: {
                        f: `\\ln(x^2 + ${Math.abs(k)})`,
                        d: `2*x/(x^2 + ${Math.abs(k)})`,
                        steps: L(
                            m`The outer $\\ln u$ becomes $\\frac{1}{u}$; the inner $u = x^2 + ${Math.abs(k)}$ has $u' = 2x$. $f'(x) = \\frac{2x}{x^2 + ${Math.abs(k)}}$`,
                            m`Aus dem äußeren $\\ln u$ wird $\\frac{1}{u}$; das innere $u = x^2 + ${Math.abs(k)}$ hat $u' = 2x$. $f'(x) = \\frac{2x}{x^2 + ${Math.abs(k)}}$`,
                        ),
                    },
                };
                return {
                    kind: "expr",
                    prompt: L(m`Differentiate $f(x) = ${map[kind].f}$.`, m`Leite ab: $f(x) = ${map[kind].f}$.`),
                    answer: map[kind].d,
                    domain: { x: [-2, 2] },
                    label: "f'(x) =",
                    explain: L(
                        m`Outer derivative times inner derivative. ${map[kind].steps}`,
                        m`Äußere Ableitung mal innere Ableitung. ${map[kind].steps}`,
                    ),
                };
            }),
            gen("quotient", rng => {
                const a = rng.nonzero(-4, 4);
                const b = rng.int(1, 6);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Differentiate $f(x) = \\frac{${lead(a)}x}{x^2 + ${b}}$.`,
                        m`Leite ab: $f(x) = \\frac{${lead(a)}x}{x^2 + ${b}}$.`,
                    ),
                    answer: `${a === 1 ? "" : a === -1 ? "-" : `${a}*`}(${b} - x^2)/(x^2 + ${b})^2`,
                    label: "f'(x) =",
                    explain: L(
                        m`Quotient rule $\\frac{u'v - uv'}{v^2}$ with $u = ${lead(a)}x$, $v = x^2 + ${b}$: $\\frac{${lead(a)}(x^2 + ${b}) - ${a < 0 ? `(${lead(a)}x)` : `${lead(a)}x`} \\cdot 2x}{(x^2 + ${b})^2} = \\frac{${a === 1 ? `${b} - x^2` : `${lead(a)}(${b} - x^2)`}}{(x^2 + ${b})^2}$`,
                        m`Quotientenregel $\\frac{u'v - uv'}{v^2}$ mit $u = ${lead(a)}x$, $v = x^2 + ${b}$: $\\frac{${lead(a)}(x^2 + ${b}) - ${a < 0 ? `(${lead(a)}x)` : `${lead(a)}x`} \\cdot 2x}{(x^2 + ${b})^2} = \\frac{${a === 1 ? `${b} - x^2` : `${lead(a)}(${b} - x^2)`}}{(x^2 + ${b})^2}$`,
                    ),
                };
            }),
            gen("which-rule", rng => {
                const cases = [
                    { tex: "\\sin(x^3)", r: "chain" },
                    { tex: "x^2 \\cos x", r: "product" },
                    { tex: "\\frac{x + 1}{x - 1}", r: "quotient" },
                    { tex: "e^{-x}", r: "chain" },
                    { tex: "x e^x", r: "product" },
                ];
                const c = rng.pick(cases);
                const labels = [
                    { label: L("chain rule", "Kettenregel"), r: "chain" },
                    { label: L("product rule", "Produktregel"), r: "product" },
                    { label: L("quotient rule", "Quotientenregel"), r: "quotient" },
                ];
                return {
                    kind: "choice",
                    prompt: L(m`Which rule do you need for $${c.tex}$?`, m`Welche Regel brauchst du für $${c.tex}$?`),
                    options: labels.map(l =>
                        l.r === c.r ? { label: l.label, correct: true as const } : { label: l.label },
                    ),
                    explain:
                        c.r === "chain"
                            ? L("A function inside a function.", "Eine Funktion in einer Funktion.")
                            : c.r === "product"
                              ? L("Two functions multiplied.", "Zwei Funktionen multipliziert.")
                              : L("One function divided by another.", "Eine Funktion durch eine andere geteilt."),
                };
            }),
        ],
    },
    {
        id: "tangent-lines",
        title: L("Tangents and normals", "Tangenten und Normalen"),
        summary: L(
            "The line that touches a graph, and the line perpendicular to it.",
            "Die Gerade, die den Graphen berührt, und die Senkrechte dazu.",
        ),
        lesson: [
            { type: "math", tex: ["t(x) = f'(x_0)(x - x_0) + f(x_0)", "n(x) = -\\frac{1}{f'(x_0)}(x - x_0) + f(x_0)"] },
            {
                type: "explore",
                expr: "2*a*(x - a) + a^2",
                sliders: [{ name: "a", min: -3, max: 3, step: 0.5, value: 1 }],
                view: [-5, 5, -3, 9],
                items: [{ kind: "fn", expr: "x^2", tone: "cyan" }],
                caption: L(
                    "The tangent to $x^2$ at $x_0 = a$: slope $2a$.",
                    "Die Tangente an $x^2$ bei $x_0 = a$: Steigung $2a$.",
                ),
            },
        ],
        tasks: [
            gen("tangent", rng => {
                const f = randomPoly(rng, 2, 3);
                const x0 = rng.int(-2, 2);
                const slope = polyAt(polyDiff(f), x0);
                const y0 = polyAt(f, x0);
                const b = y0 - slope * x0;
                // f'(x0)(x - x0) + f(x0) with the numbers in, without "1(x + 0) + 0".
                const through = [
                    slope === 0 ? "0" : `${lead(slope)}${x0 === 0 ? "x" : `(x ${signed(-x0)})`}`,
                    y0 === 0 ? "" : signed(y0),
                ]
                    .filter(Boolean)
                    .join(" ");
                return {
                    kind: "expr",
                    prompt: L(
                        m`Find the tangent to $f(x) = ${poly(f)}$ at $x_0 = ${x0}$.`,
                        m`Bestimme die Tangente an $f(x) = ${poly(f)}$ bei $x_0 = ${x0}$.`,
                    ),
                    answer: `${slope}*x + ${b}`,
                    label: "t(x) =",
                    explain: L(
                        m`$f(${x0}) = ${y0}$ and $f'(${x0}) = ${slope}$. The tangent has slope $${slope}$ and passes through $(${x0} \\mid ${y0})$: $t(x) = ${through} = ${poly([slope, b])}$`,
                        m`$f(${x0}) = ${y0}$ und $f'(${x0}) = ${slope}$. Die Tangente hat die Steigung $${slope}$ und geht durch $(${x0} \\mid ${y0})$: $t(x) = ${through} = ${poly([slope, b])}$`,
                    ),
                };
            }),
            gen("normal-slope", rng => {
                const f = randomPoly(rng, 2, 4);
                let x0 = rng.int(-2, 2);
                while (polyAt(polyDiff(f), x0) === 0) x0 += 1;
                const slope = polyAt(polyDiff(f), x0);
                const value = exactOrRounded(fracInput(-1, slope));
                return {
                    kind: "number",
                    prompt: L(
                        m`What slope does the normal to $f(x) = ${poly(f)}$ have at $x_0 = ${x0}$?${value.note}`,
                        m`Welche Steigung hat die Normale an $f(x) = ${poly(f)}$ bei $x_0 = ${x0}$?${value.note}`,
                    ),
                    fields: [{ label: "$m_n =$", ...value.field }],
                    explain: L(
                        m`The tangent has slope $f'(${x0}) = ${slope}$. The normal is perpendicular to it: $m_n = -\\frac{1}{f'(${x0})} = ${fracTex(-1, slope)}$`,
                        m`Die Tangente hat die Steigung $f'(${x0}) = ${slope}$. Die Normale steht senkrecht dazu: $m_n = -\\frac{1}{f'(${x0})} = ${fracTex(-1, slope)}$`,
                    ),
                };
            }),
            gen("horizontal", rng => {
                const h = rng.int(-4, 4);
                const a = rng.nonzero(-3, 3);
                const f = [a, -2 * a * h, rng.int(-5, 5)];
                return {
                    kind: "set",
                    prompt: L(
                        m`Where does $f(x) = ${poly(f)}$ have a horizontal tangent?`,
                        m`Wo hat $f(x) = ${poly(f)}$ eine waagrechte Tangente?`,
                    ),
                    answer: [h],
                    variable: "x",
                    explain: L(
                        m`$f'(x) = ${poly(polyDiff(f))} = 0$ at $x = ${h}$.`,
                        m`$f'(x) = ${poly(polyDiff(f))} = 0$ bei $x = ${h}$.`,
                    ),
                };
            }),
            gen("given-slope", rng => {
                const a = rng.int(1, 3);
                const x0 = rng.int(-3, 3);
                const slope = 2 * a * x0 + rng.int(-2, 2);
                const b = slope - 2 * a * x0;
                return {
                    kind: "set",
                    prompt: L(
                        m`At which point does $f(x) = ${poly([a, b, 1])}$ have the slope $${slope}$? Enter the x-value.`,
                        m`An welcher Stelle hat $f(x) = ${poly([a, b, 1])}$ die Steigung $${slope}$? Gib den x-Wert an.`,
                    ),
                    answer: [x0],
                    variable: "x",
                    explain: L(
                        m`$f'(x) = ${poly([2 * a, b])} = ${slope}$ gives $x = ${x0}$.`,
                        m`$f'(x) = ${poly([2 * a, b])} = ${slope}$ ergibt $x = ${x0}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "curve-sketching",
        title: L("Curve sketching", "Kurvendiskussion"),
        summary: L(
            "Extrema, inflection points and monotonicity from the derivatives.",
            "Extrem- und Wendepunkte und Monotonie aus den Ableitungen.",
        ),
        lesson: [
            {
                type: "table",
                head: [L("Condition", "Bedingung"), L("Meaning", "Bedeutung")],
                rows: [
                    ["$f'(x_0) = 0,\\ f''(x_0) < 0$", L("local maximum", "Hochpunkt")],
                    ["$f'(x_0) = 0,\\ f''(x_0) > 0$", L("local minimum", "Tiefpunkt")],
                    ["$f''(x_0) = 0,\\ f'''(x_0) \\ne 0$", L("inflection point", "Wendepunkt")],
                    ["$f' > 0$", L("increasing", "steigend")],
                    ["$f'' > 0$", L("bending upwards (convex)", "linksgekrümmt")],
                ],
            },
            {
                type: "figure",
                figure: {
                    view: [-3, 4, -4, 5],
                    items: [
                        { kind: "fn", expr: "x^3 - 3x", tone: "cyan", label: "f" },
                        { kind: "fn", expr: "3x^2 - 3", tone: "lime", dashed: true, label: "f'" },
                        {
                            kind: "point",
                            at: [-1, 2],
                            tone: "coral",
                            label: L("max", "max", "local maximum, a label in a graph"),
                        },
                        { kind: "point", at: [1, -2], tone: "coral" },
                        {
                            kind: "text",
                            at: [1, -2.6],
                            text: L("min", "min", "local minimum, a label in a graph"),
                            tone: "coral",
                        },
                        { kind: "point", at: [0, 0], tone: "gold", label: "f'' = 0" },
                    ],
                },
                caption: L(
                    "$f(x) = x^3 - 3x$: where $f'$ crosses zero, $f$ has its extrema.",
                    "$f(x) = x^3 - 3x$: Wo $f'$ die Null kreuzt, hat $f$ seine Extrema.",
                ),
            },
        ],
        tasks: [
            gen("extrema", rng => {
                const p = rng.int(-3, 1);
                const q = p + rng.int(1, 3);
                const k = rng.pick([1, -1, 2]);
                const derivative = polyMul([3 * k, -3 * k * p], [1, -q]);
                const f = [...polyIntegrate(derivative).slice(0, 3), rng.int(-3, 3)];
                const reach = Math.ceil(Math.max(Math.abs(polyAt(f, p)), Math.abs(polyAt(f, q))) + 2);
                return {
                    kind: "points",
                    prompt: L(
                        m`Place both extreme points of $f(x) = ${polyTex(f)}$.`,
                        m`Setze beide Extrempunkte von $f(x) = ${polyTex(f)}$.`,
                    ),
                    view: [-6, 6, -reach, reach],
                    snap: 0.5,
                    items: [{ kind: "fn", expr: polyInput(f), tone: "cyan" }],
                    answer: [
                        [p, polyAt(f, p)],
                        [q, polyAt(f, q)],
                    ],
                    explain: L(
                        m`$f'(x) = ${poly(derivative)} = 0$ at $x = ${p}$ and $x = ${q}$; $f(${p}) = ${num(polyAt(f, p))}$, $f(${q}) = ${num(polyAt(f, q))}$.`,
                        m`$f'(x) = ${poly(derivative)} = 0$ bei $x = ${p}$ und $x = ${q}$; $f(${p}) = ${num(polyAt(f, p))}$, $f(${q}) = ${num(polyAt(f, q))}$.`,
                    ),
                };
            }),
            gen("kind", rng => {
                const h = rng.int(-4, 4);
                const a = rng.nonzero(-3, 3);
                const f = [a, -2 * a * h, rng.int(-5, 5)];
                return {
                    kind: "choice",
                    prompt: L(
                        m`$f(x) = ${poly(f)}$ has $f'(${h}) = 0$. What is there?`,
                        m`$f(x) = ${poly(f)}$ hat $f'(${h}) = 0$. Was liegt dort vor?`,
                    ),
                    options: [
                        a < 0
                            ? { label: L("a maximum", "ein Hochpunkt"), correct: true as const }
                            : { label: L("a maximum", "ein Hochpunkt") },
                        a > 0
                            ? { label: L("a minimum", "ein Tiefpunkt"), correct: true as const }
                            : { label: L("a minimum", "ein Tiefpunkt") },
                        { label: L("a saddle point", "ein Sattelpunkt") },
                    ],
                    explain:
                        a < 0
                            ? L(m`$f''(x) = ${2 * a} < 0$: maximum.`, m`$f''(x) = ${2 * a} < 0$: Hochpunkt.`)
                            : L(m`$f''(x) = ${2 * a} > 0$: minimum.`, m`$f''(x) = ${2 * a} > 0$: Tiefpunkt.`),
                };
            }),
            gen("inflection", rng => {
                const w = rng.int(-3, 3);
                const a = rng.nonzero(-2, 2);
                const f = [a, -3 * a * w, rng.int(-4, 4), rng.int(-5, 5)];
                return {
                    kind: "set",
                    prompt: L(
                        m`Find the inflection point of $f(x) = ${poly(f)}$ (its x-value).`,
                        m`Bestimme die Wendestelle von $f(x) = ${poly(f)}$.`,
                    ),
                    answer: [w],
                    variable: "x",
                    explain: L(
                        m`$f''(x) = ${poly(polyDiff(polyDiff(f)))} = 0$ at $x = ${w}$, and $f''' = ${6 * a} \\ne 0$.`,
                        m`$f''(x) = ${poly(polyDiff(polyDiff(f)))} = 0$ bei $x = ${w}$, und $f''' = ${6 * a} \\ne 0$.`,
                    ),
                };
            }),
            gen("from-derivative", rng => {
                const r = rng.int(-3, 3);
                const up = rng.bool();
                const derivative = up ? `x - ${r}` : `${r} - x`;
                return {
                    kind: "choice",
                    prompt: L(
                        m`The graph shows $f'$. What does $f$ have at $x = ${r}$?`,
                        m`Der Graph zeigt $f'$. Was hat $f$ bei $x = ${r}$?`,
                    ),
                    figure: {
                        view: [-5, 5, -4, 4],
                        items: [{ kind: "fn", expr: derivative, tone: "lime", label: "f'" }],
                    },
                    options: [
                        up
                            ? { label: L("a minimum", "einen Tiefpunkt"), correct: true as const }
                            : { label: L("a minimum", "einen Tiefpunkt") },
                        up
                            ? { label: L("a maximum", "einen Hochpunkt") }
                            : { label: L("a maximum", "einen Hochpunkt"), correct: true as const },
                        { label: L("an inflection point", "einen Wendepunkt") },
                    ],
                    explain: up
                        ? L(
                              "$f'$ changes from negative to positive: $f$ first falls, then rises.",
                              "$f'$ wechselt von negativ zu positiv: $f$ fällt erst, dann steigt sie.",
                          )
                        : L(
                              "$f'$ changes from positive to negative: $f$ first rises, then falls.",
                              "$f'$ wechselt von positiv zu negativ: $f$ steigt erst, dann fällt sie.",
                          ),
                };
            }),
        ],
    },
    {
        id: "optimization",
        title: L("Optimisation problems", "Extremwertaufgaben"),
        summary: L(
            "The best box, the largest field: a function, its derivative, its zero.",
            "Die beste Schachtel, das größte Feld: eine Funktion, ihre Ableitung, ihre Nullstelle.",
        ),
        calculator: true,
        lesson: [
            {
                type: "text",
                text: L(
                    "Recipe: (1) name what to maximise, (2) write it as a function of **one** variable using the side condition, (3) set the derivative to zero, (4) check the edges of the domain.",
                    "Rezept: (1) benennen, was maximal werden soll, (2) mit der Nebenbedingung als Funktion **einer** Variablen schreiben, (3) die Ableitung null setzen, (4) die Ränder des Definitionsbereichs prüfen.",
                ),
            },
            {
                type: "example",
                title: L(
                    "A fence of 40 m around a rectangle: largest area?",
                    "40 m Zaun um ein Rechteck: größte Fläche?",
                ),
                steps: [
                    L(
                        "$A = x \\cdot y$, side condition $2x + 2y = 40$, so $y = 20 - x$",
                        "$A = x \\cdot y$, Nebenbedingung $2x + 2y = 40$, also $y = 20 - x$",
                    ),
                    L("$A(x) = 20x - x^2$, $A'(x) = 20 - 2x = 0$", "$A(x) = 20x - x^2$, $A'(x) = 20 - 2x = 0$"),
                    L("$x = 10$: a square, $A = 100$ m²", "$x = 10$: ein Quadrat, $A = 100$ m²"),
                ],
            },
            {
                type: "figure",
                figure: {
                    view: [-2, 22, -10, 110],
                    items: [
                        { kind: "fn", expr: "x*(20 - x)", tone: "cyan" },
                        {
                            kind: "point",
                            at: [10, 100],
                            tone: "coral",
                            label: L("max", "max", "local maximum, a label in a graph"),
                        },
                    ],
                },
                caption: L("The area as a function of one side.", "Die Fläche als Funktion einer Seite."),
            },
        ],
        tasks: [
            gen("fence", rng => {
                const length = rng.int(10, 60) * 2;
                const side = length / 4;
                return {
                    kind: "number",
                    prompt: L(
                        m`${length} m of fence enclose a rectangle. What is the largest possible area?`,
                        m`${length} m Zaun umschließen ein Rechteck. Wie groß ist die größtmögliche Fläche?`,
                    ),
                    fields: [{ answer: side * side, unit: "m²" }],
                    explain: L(
                        m`A square with side $${num(side)}$ m: $${num(side * side)}$ m²`,
                        m`Ein Quadrat mit der Seite $${num(side)}$ m: $${num(side * side)}$ m²`,
                    ),
                };
            }),
            gen("wall", rng => {
                const length = rng.int(10, 50) * 4;
                const x = length / 4;
                return {
                    kind: "number",
                    prompt: L(
                        m`A rectangular field lies along a wall; ${length} m of fence cover the other three sides. What is the largest area?`,
                        m`Ein rechteckiges Feld liegt an einer Mauer; ${length} m Zaun bilden die anderen drei Seiten. Wie groß ist die größte Fläche?`,
                    ),
                    fields: [{ answer: x * (length - 2 * x), unit: "m²" }],
                    explain: L(
                        m`$A(x) = x(${length} - 2x)$, $A'(x) = ${length} - 4x = 0$, $x = ${x}$: $A = ${x * (length - 2 * x)}$ m²`,
                        m`$A(x) = x(${length} - 2x)$, $A'(x) = ${length} - 4x = 0$, $x = ${x}$: $A = ${x * (length - 2 * x)}$ m²`,
                    ),
                };
            }),
            gen("box", rng => {
                const a = rng.int(4, 15) * 2;
                const x = a / 6;
                const volume = x * (a - 2 * x) ** 2;
                return {
                    kind: "number",
                    prompt: L(
                        m`From a square sheet of side $${a}$ cm, equal squares are cut from the corners and the sides folded up into an open box. What cut length $x$ gives the largest volume? Round to two decimals.`,
                        m`Aus einem quadratischen Blech mit Seite $${a}$ cm werden an den Ecken gleiche Quadrate ausgeschnitten und die Seiten zu einer offenen Schachtel hochgebogen. Bei welcher Schnittlänge $x$ wird das Volumen am größten? Runde auf zwei Nachkommastellen.`,
                    ),
                    fields: [{ label: "$x \\approx$", answer: round(x, 2), tol: 0.0051, unit: "cm" }],
                    explain: L(
                        m`$V(x) = x(${a} - 2x)^2$, $V'(x) = 0$ gives $x = \\frac{${a}}{6} \\approx ${num(round(x, 2))}$ cm ($V \\approx ${num(round(volume, 1))}$ cm³).`,
                        m`$V(x) = x(${a} - 2x)^2$, $V'(x) = 0$ ergibt $x = \\frac{${a}}{6} \\approx ${num(round(x, 2))}$ cm ($V \\approx ${num(round(volume, 1))}$ cm³).`,
                    ),
                };
            }),
            gen("product", rng => {
                const sum = rng.int(4, 40) * 2;
                return {
                    kind: "number",
                    prompt: L(
                        m`Two numbers add up to $${sum}$. How large can their product be at most?`,
                        m`Zwei Zahlen ergeben zusammen $${sum}$. Wie groß kann ihr Produkt höchstens sein?`,
                    ),
                    fields: [{ answer: (sum / 2) ** 2, form: "integer" }],
                    explain: L(
                        m`$P(x) = x(${sum} - x)$, maximal at $x = ${sum / 2}$: $${(sum / 2) ** 2}$`,
                        m`$P(x) = x(${sum} - x)$, maximal bei $x = ${sum / 2}$: $${(sum / 2) ** 2}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "antiderivatives",
        title: L("Antiderivatives", "Stammfunktionen"),
        summary: L("Differentiating backwards, and the constant C.", "Rückwärts ableiten, und die Konstante C."),
        lesson: [
            {
                type: "text",
                text: L(
                    "$F$ is an **antiderivative** of $f$ when $F' = f$. Antiderivatives differ by a constant: if $F$ is one, so is $F + C$.",
                    "$F$ ist eine **Stammfunktion** von $f$, wenn $F' = f$. Stammfunktionen unterscheiden sich um eine Konstante: Ist $F$ eine, dann auch $F + C$.",
                ),
            },
            {
                type: "math",
                tex: [
                    "\\int x^n \\, dx = \\frac{x^{n+1}}{n + 1} + C \\quad (n \\ne -1)",
                    "\\int \\frac{1}{x} \\, dx = \\ln|x| + C \\qquad \\int e^x \\, dx = e^x + C",
                    "\\int \\sin x \\, dx = -\\cos x + C \\qquad \\int \\cos x \\, dx = \\sin x + C",
                ],
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "You may leave out `+ C` or write it: the check accepts any antiderivative.",
                    "Du kannst `+ C` weglassen oder schreiben: Die Prüfung nimmt jede Stammfunktion an.",
                ),
            },
        ],
        tasks: [
            gen("polynomial", rng => {
                const f = randomPoly(rng, rng.int(1, 3), 6);
                const F = polyIntegrate(f);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Find an antiderivative of $f(x) = ${poly(f)}$.`,
                        m`Bestimme eine Stammfunktion von $f(x) = ${poly(f)}$.`,
                    ),
                    answer: polyInput(F),
                    upToConstant: true,
                    label: "F(x) =",
                    explain: L(m`$F(x) = ${polyTex(F)} + C$`, m`$F(x) = ${polyTex(F)} + C$`),
                };
            }),
            gen("mixed", rng => {
                const [a, b, c] = [rng.nonzero(-5, 5), rng.nonzero(-5, 5), rng.nonzero(-5, 5)];
                return {
                    kind: "expr",
                    prompt: L(
                        m`Find an antiderivative of $f(x) = ${lead(a)}\\cos x ${more(b)}e^x ${c < 0 ? "-" : "+"} \\frac{${Math.abs(c)}}{x}$ (for $x > 0$).`,
                        m`Bestimme eine Stammfunktion von $f(x) = ${lead(a)}\\cos x ${more(b)}e^x ${c < 0 ? "-" : "+"} \\frac{${Math.abs(c)}}{x}$ (für $x > 0$).`,
                    ),
                    answer: `${a}*sin(x) + ${b}*e^x + ${c}*ln(x)`,
                    domain: { x: [0.3, 4] },
                    upToConstant: true,
                    label: "F(x) =",
                    explain: L(
                        m`Backwards: $\\cos x$ comes from $\\sin x$, $e^x$ from $e^x$, and $\\frac{1}{x}$ from $\\ln x$. $F(x) = ${lead(a)}\\sin x ${more(b)}e^x ${more(c)}\\ln x + C$`,
                        m`Rückwärts: $\\cos x$ kommt von $\\sin x$, $e^x$ von $e^x$ und $\\frac{1}{x}$ von $\\ln x$. $F(x) = ${lead(a)}\\sin x ${more(b)}e^x ${more(c)}\\ln x + C$`,
                    ),
                };
            }),
            gen("through-point", rng => {
                const a = rng.nonzero(-3, 3);
                const b = rng.int(-4, 4);
                const x0 = rng.int(-2, 2);
                const y0 = rng.int(-5, 5);
                const c = y0 - (a * x0 * x0 + b * x0);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Find the antiderivative $F$ of $f(x) = ${poly([2 * a, b])}$ whose graph passes through $P(${x0} \\mid ${y0})$.`,
                        m`Bestimme die Stammfunktion $F$ von $f(x) = ${poly([2 * a, b])}$, deren Graph durch $P(${x0} \\mid ${y0})$ geht.`,
                    ),
                    answer: poly([a, b, c], "x", true),
                    label: "F(x) =",
                    explain: L(
                        m`$F(x) = ${poly([a, b, 0])} + C$; $F(${x0}) = ${y0}$ gives $C = ${c}$.`,
                        m`$F(x) = ${poly([a, b, 0])} + C$; $F(${x0}) = ${y0}$ ergibt $C = ${c}$.`,
                    ),
                };
            }),
            gen("check", rng => {
                const n = rng.int(2, 5);
                return {
                    kind: "choice",
                    prompt: L(
                        m`Which is an antiderivative of $f(x) = x^{${n}}$?`,
                        m`Welche ist eine Stammfunktion von $f(x) = x^{${n}}$?`,
                    ),
                    options: choices(rng, `$\\frac{x^{${n + 1}}}{${n + 1}} + 7$`, [
                        {
                            label: `$${n}x${n === 2 ? "" : `^{${n - 1}}`}$`,
                            why: L(
                                "That is the derivative, not the antiderivative.",
                                "Das ist die Ableitung, nicht die Stammfunktion.",
                            ),
                        },
                        `$\\frac{x^{${n + 1}}}{${n}}$`,
                        `$x^{${n + 1}}$`,
                    ]),
                    explain: L(
                        m`Differentiate it: $\\left(\\frac{x^{${n + 1}}}{${n + 1}} + 7\\right)' = x^{${n}}$. The constant does not matter.`,
                        m`Ableiten zur Probe: $\\left(\\frac{x^{${n + 1}}}{${n + 1}} + 7\\right)' = x^{${n}}$. Die Konstante spielt keine Rolle.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "definite-integrals",
        title: L("Definite integrals and areas", "Bestimmte Integrale und Flächen"),
        summary: L(
            "The fundamental theorem, signed areas and areas between curves.",
            "Der Hauptsatz, orientierte Flächen und Flächen zwischen Kurven.",
        ),
        lesson: [
            {
                type: "math",
                tex: "\\int_a^b f(x)\\,dx = F(b) - F(a)",
                caption: L(
                    "The fundamental theorem of calculus.",
                    "Der Hauptsatz der Differential- und Integralrechnung.",
                ),
            },
            {
                type: "text",
                text: L(
                    "The integral counts area above the x-axis positive and below it negative. For the actual area, split at the zeros and add the absolute values. The area between $f$ and $g$ is $\\int_a^b |f(x) - g(x)|\\,dx$.",
                    "Das Integral zählt Fläche über der x-Achse positiv und darunter negativ. Für den echten Flächeninhalt teilst du an den Nullstellen und addierst die Beträge. Die Fläche zwischen $f$ und $g$ ist $\\int_a^b |f(x) - g(x)|\\,dx$.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-1, 4, -1, 5],
                    items: [
                        { kind: "area", expr: "x^2", from: 0, to: 2, tone: "cyan" },
                        { kind: "fn", expr: "x^2", tone: "cyan" },
                    ],
                },
                caption: L("$\\int_0^2 x^2\\,dx = \\frac{8}{3}$", "$\\int_0^2 x^2\\,dx = \\frac{8}{3}$"),
            },
        ],
        tasks: [
            gen("polynomial", rng => {
                const f = randomPoly(rng, 2, 4);
                const a = rng.int(-2, 1);
                const b = a + rng.int(1, 3);
                const F = polyIntegrate(f);
                const value = polyAt(F, b) - polyAt(F, a);
                const answer = exactOrRounded(fractionOf(value));
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\int_{${a}}^{${b}} (${poly(f)})\\,dx$.${answer.note}`,
                        m`Berechne $\\int_{${a}}^{${b}} (${poly(f)})\\,dx$.${answer.note}`,
                    ),
                    fields: [answer.field],
                    explain: L(
                        m`$F(x) = ${polyTex(F)}$, $F(${b}) - F(${a}) = ${fracTex(Math.round(value * 6), 6)}$`,
                        m`$F(x) = ${polyTex(F)}$, $F(${b}) - F(${a}) = ${fracTex(Math.round(value * 6), 6)}$`,
                    ),
                };
            }),
            gen("area-split", rng => {
                const r = rng.int(1, 3);
                const value = (2 * r ** 3) / 3 + (2 * r ** 3) / 3;
                const answer = exactOrRounded(fractionOf(value));
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the area between $f(x) = x^2 - ${r * r}$ and the x-axis, between its two zeros?${answer.note}`,
                        m`Wie groß ist die Fläche zwischen $f(x) = x^2 - ${r * r}$ und der x-Achse zwischen den beiden Nullstellen?${answer.note}`,
                    ),
                    figure: {
                        view: [-r - 2, r + 2, -r * r - 1, 4],
                        items: [
                            { kind: "area", expr: `x^2 - ${r * r}`, from: -r, to: r, tone: "coral" },
                            { kind: "fn", expr: `x^2 - ${r * r}`, tone: "cyan" },
                        ],
                    },
                    fields: [answer.field],
                    explain: L(
                        m`Zeros $\\pm ${r}$; $\\left|\\int_{-${r}}^{${r}} (x^2 - ${r * r})\\,dx\\right| = ${fracTex(4 * r ** 3, 3)}$`,
                        m`Nullstellen $\\pm ${r}$; $\\left|\\int_{-${r}}^{${r}} (x^2 - ${r * r})\\,dx\\right| = ${fracTex(4 * r ** 3, 3)}$`,
                    ),
                };
            }),
            gen("between", rng => {
                const a = rng.int(1, 4);
                const answer = exactOrRounded(fractionOf(a ** 3 / 6));
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate the area enclosed by $f(x) = ${lead(a)}x$ and $g(x) = x^2$.${answer.note}`,
                        m`Berechne die Fläche, die $f(x) = ${lead(a)}x$ und $g(x) = x^2$ einschließen.${answer.note}`,
                    ),
                    figure: {
                        view: [-1, a + 1, -1, a * a + 1],
                        items: [
                            { kind: "area", expr: `${a}*x`, lower: "x^2", from: 0, to: a, tone: "lime" },
                            { kind: "fn", expr: `${a}*x`, tone: "cyan" },
                            { kind: "fn", expr: "x^2", tone: "coral" },
                        ],
                    },
                    fields: [answer.field],
                    explain: L(
                        m`They meet where $${lead(a)}x = x^2$, at $0$ and $${a}$. In between the line is on top: $\\int_0^{${a}} (${lead(a)}x - x^2)\\,dx = \\left[${polyTex([-1 / 3, a / 2, 0, 0])}\\right]_0^{${a}} = ${fracTex(a ** 3, 6)}$`,
                        m`Sie schneiden sich, wo $${lead(a)}x = x^2$ gilt, bei $0$ und $${a}$. Dazwischen liegt die Gerade oben: $\\int_0^{${a}} (${lead(a)}x - x^2)\\,dx = \\left[${polyTex([-1 / 3, a / 2, 0, 0])}\\right]_0^{${a}} = ${fracTex(a ** 3, 6)}$`,
                    ),
                };
            }),
            gen("exp", rng => {
                const b = rng.int(1, 3);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\int_0^{${b}} e^x\\,dx$ exactly (with e).`,
                        m`Berechne $\\int_0^{${b}} e^x\\,dx$ exakt (mit e).`,
                    ),
                    fields: [{ answer: `e^${b} - 1`, form: "exact" }],
                    explain: L(m`$e^{${b}} - e^0 = e^{${b}} - 1$`, m`$e^{${b}} - e^0 = e^{${b}} - 1$`),
                };
            }),
            gen("sign", rng => {
                const a = rng.int(1, 3);
                return {
                    kind: "choice",
                    prompt: L(m`What is $\\int_{-${a}}^{${a}} x^3\\,dx$?`, m`Was ist $\\int_{-${a}}^{${a}} x^3\\,dx$?`),
                    options: choices(rng, "$0$", [
                        `$${fracTex(a ** 4, 2)}$`,
                        `$${fracTex(a ** 4, 4)}$`,
                        `$-${fracTex(a ** 4, 2)}$`,
                    ]),
                    explain: L(
                        "$x^3$ is odd: the area below the axis cancels the area above it.",
                        "$x^3$ ist punktsymmetrisch: Die Fläche unter der Achse hebt die darüber auf.",
                    ),
                };
            }),
        ],
    },
    {
        id: "integration-techniques",
        title: L("Integration by substitution and by parts", "Substitution und partielle Integration"),
        summary: L(
            "The chain rule and the product rule, read backwards.",
            "Kettenregel und Produktregel, rückwärts gelesen.",
        ),
        lesson: [
            {
                type: "math",
                tex: ["\\int f(g(x))\\,g'(x)\\,dx = F(g(x)) + C", "\\int u\\,v'\\,dx = u\\,v - \\int u'\\,v\\,dx"],
            },
            {
                type: "example",
                title: L("$\\int x e^{x^2}\\,dx$", "$\\int x e^{x^2}\\,dx$"),
                steps: [
                    L("$u = x^2$, $du = 2x\\,dx$", "$u = x^2$, $du = 2x\\,dx$"),
                    L(
                        "$\\int \\frac{1}{2}e^u\\,du = \\frac{1}{2}e^{x^2} + C$",
                        "$\\int \\frac{1}{2}e^u\\,du = \\frac{1}{2}e^{x^2} + C$",
                    ),
                ],
            },
            {
                type: "example",
                title: L("$\\int x e^x\\,dx$", "$\\int x e^x\\,dx$"),
                steps: [
                    L("$u = x$, $v' = e^x$", "$u = x$, $v' = e^x$"),
                    L("$x e^x - \\int e^x\\,dx = (x - 1)e^x + C$", "$x e^x - \\int e^x\\,dx = (x - 1)e^x + C$"),
                ],
            },
        ],
        tasks: [
            gen("linear-inner", rng => {
                // Not 1 or -1: then there is nothing to divide by.
                const a = rng.pick([-4, -3, -2, 2, 3, 4]);
                const b = rng.int(-5, 5);
                const kind = rng.pick(["exp", "cos", "power"] as const);
                const inner = poly([a, b], "x", true);
                const sign = a < 0 ? "-" : "";
                const map = {
                    exp: {
                        f: `e^{${poly([a, b])}}`,
                        F: `${sign}e^(${inner})/${Math.abs(a)}`,
                        tex: `${sign}\\frac{e^{${poly([a, b])}}}{${Math.abs(a)}}`,
                    },
                    cos: {
                        f: `\\cos(${poly([a, b])})`,
                        F: `${sign}sin(${inner})/${Math.abs(a)}`,
                        tex: `${sign}\\frac{\\sin(${poly([a, b])})}{${Math.abs(a)}}`,
                    },
                    power: {
                        f: `(${poly([a, b])})^3`,
                        F: `${sign}(${inner})^4/${4 * Math.abs(a)}`,
                        tex: `${sign}\\frac{(${poly([a, b])})^4}{${4 * Math.abs(a)}}`,
                    },
                };
                return {
                    kind: "expr",
                    prompt: L(
                        m`Find an antiderivative of $${map[kind].f}$.`,
                        m`Bestimme eine Stammfunktion von $${map[kind].f}$.`,
                    ),
                    answer: map[kind].F,
                    upToConstant: true,
                    domain: { x: [-1, 1] },
                    label: "F(x) =",
                    explain: L(
                        m`Linear inside: integrate the outside and divide by the inner slope $${a}$. $F(x) = ${map[kind].tex}$. Differentiate it to check.`,
                        m`Lineare innere Funktion: außen integrieren und durch die innere Steigung $${a}$ teilen. $F(x) = ${map[kind].tex}$. Leite zur Probe ab.`,
                    ),
                };
            }),
            gen("substitution", rng => {
                const k = rng.int(1, 4);
                const kind = rng.pick(["exp", "sin", "log"] as const);
                const kx2 = `${lead(k)}x^2`;
                const map = {
                    exp: {
                        f: `x e^{${kx2}}`,
                        F: k === 1 ? "e^(x^2)/2" : `e^(${k}*x^2)/${2 * k}`,
                        work: `u = x^2$, $x\\,dx = \\frac{1}{2}\\,du$: $\\frac{1}{2}\\int e^{${lead(k)}u}\\,du = \\frac{e^{${kx2}}}{${2 * k}}`,
                    },
                    sin: {
                        f: `x \\sin(${kx2})`,
                        F: k === 1 ? "-cos(x^2)/2" : `-cos(${k}*x^2)/${2 * k}`,
                        work: `u = x^2$, $x\\,dx = \\frac{1}{2}\\,du$: $\\frac{1}{2}\\int \\sin(${lead(k)}u)\\,du = -\\frac{\\cos(${kx2})}{${2 * k}}`,
                    },
                    log: {
                        f: `\\frac{2x}{x^2 + ${k}}`,
                        F: `ln(x^2 + ${k})`,
                        work: `u = x^2 + ${k}$, $2x\\,dx = du$: $\\int \\frac{1}{u}\\,du = \\ln u = \\ln(x^2 + ${k})`,
                    },
                };
                return {
                    kind: "expr",
                    prompt: L(
                        m`Find an antiderivative of $${map[kind].f}$.`,
                        m`Bestimme eine Stammfunktion von $${map[kind].f}$.`,
                    ),
                    answer: map[kind].F,
                    upToConstant: true,
                    domain: { x: [-1.5, 1.5] },
                    label: "F(x) =",
                    hint: L(
                        m`Substitute $u = x^2${kind === "log" ? ` + ${k}` : ""}$.`,
                        m`Substituiere $u = x^2${kind === "log" ? ` + ${k}` : ""}$.`,
                    ),
                    explain: L(
                        m`The inner derivative $2x$ is (almost) a factor, so substitute the inside. $${map[kind].work}$`,
                        m`Die innere Ableitung $2x$ steht (fast) als Faktor da, also das Innere substituieren. $${map[kind].work}$`,
                    ),
                };
            }),
            gen("parts", rng => {
                const kind = rng.pick(["exp", "sin", "cos", "ln"] as const);
                const map = {
                    exp: {
                        f: "x e^x",
                        F: "(x - 1)*e^x",
                        work: "u = x$, $v' = e^x$, $v = e^x$: $x e^x - \\int e^x\\,dx = x e^x - e^x = (x - 1)e^x",
                    },
                    sin: {
                        f: "x \\sin x",
                        F: "sin(x) - x*cos(x)",
                        work: "u = x$, $v' = \\sin x$, $v = -\\cos x$: $-x\\cos x + \\int \\cos x\\,dx = \\sin x - x\\cos x",
                    },
                    cos: {
                        f: "x \\cos x",
                        F: "x*sin(x) + cos(x)",
                        work: "u = x$, $v' = \\cos x$, $v = \\sin x$: $x\\sin x - \\int \\sin x\\,dx = x\\sin x + \\cos x",
                    },
                    ln: {
                        f: "\\ln x",
                        F: "x*ln(x) - x",
                        work: "u = \\ln x$, $v' = 1$, $v = x$: $x\\ln x - \\int \\frac{1}{x} \\cdot x\\,dx = x\\ln x - x",
                    },
                };
                return {
                    kind: "expr",
                    prompt: L(
                        m`Integrate by parts: find an antiderivative of $${map[kind].f}$.`,
                        m`Partiell integrieren: Bestimme eine Stammfunktion von $${map[kind].f}$.`,
                    ),
                    answer: map[kind].F,
                    upToConstant: true,
                    domain: { x: [0.3, 3] },
                    label: "F(x) =",
                    hint:
                        kind === "ln"
                            ? L(
                                  "Write $\\ln x = 1 \\cdot \\ln x$ with $u = \\ln x$, $v' = 1$.",
                                  "Schreibe $\\ln x = 1 \\cdot \\ln x$ mit $u = \\ln x$, $v' = 1$.",
                              )
                            : L(
                                  "Choose $u = x$: it gets simpler when differentiated.",
                                  "Wähle $u = x$: Es wird beim Ableiten einfacher.",
                              ),
                    explain: L(
                        m`$\\int u v'\\,dx = u v - \\int u' v\\,dx$ with $${map[kind].work}$. Differentiate your answer to check.`,
                        m`$\\int u v'\\,dx = u v - \\int u' v\\,dx$ mit $${map[kind].work}$. Leite deine Antwort zur Probe ab.`,
                    ),
                };
            }),
            gen("definite-sub", rng => {
                const k = rng.int(2, 3);
                const answer = exactOrRounded(fractionOf((k * (2 ** (k + 1) - 1)) / (k + 1)));
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\int_0^{1} ${2 * k}x(x^2 + 1)^{${k}}\\,dx$.${answer.note}`,
                        m`Berechne $\\int_0^{1} ${2 * k}x(x^2 + 1)^{${k}}\\,dx$.${answer.note}`,
                    ),
                    fields: [answer.field],
                    explain: L(
                        m`$u = x^2 + 1$, $du = 2x\\,dx$. The limits change with it: $x = 0$ gives $u = 1$, $x = 1$ gives $u = 2$. $\\int_1^2 ${k}u^{${k}}\\,du = \\frac{${k}}{${k + 1}}(2^{${k + 1}} - 1) = ${fracTex(k * (2 ** (k + 1) - 1), k + 1)}$`,
                        m`$u = x^2 + 1$, $du = 2x\\,dx$. Die Grenzen ändern sich mit: $x = 0$ ergibt $u = 1$, $x = 1$ ergibt $u = 2$. $\\int_1^2 ${k}u^{${k}}\\,du = \\frac{${k}}{${k + 1}}(2^{${k + 1}} - 1) = ${fracTex(k * (2 ** (k + 1) - 1), k + 1)}$`,
                    ),
                };
            }),
        ],
    },
];
