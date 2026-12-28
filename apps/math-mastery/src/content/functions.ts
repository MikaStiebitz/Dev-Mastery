import { choices, fracInput, fracTex, gen, L, m, num, paren, poly, round, same, signed } from "./build";
import type { Level } from "./types";

/** Course 5, grade 8–11: functions and their graphs. */

/** "(x - 2)^2", "(x + 1)^2", "x^2" in LaTeX */
function shifted(h: number, power = "^2"): string {
    return h === 0 ? `x${power}` : `(x ${signed(-h)})${power}`;
}

/** "x^{3}", and plain "x" for the first power. */
function power(exponent: number): string {
    return exponent === 1 ? "x" : `x^{${exponent}}`;
}

/** A vertex form a(x - h)^2 + k in LaTeX. */
function vertexForm(a: number, h: number, k: number): string {
    const lead = a === 1 ? "" : a === -1 ? "-" : num(a);
    return `${lead}${shifted(h)}${k === 0 ? "" : ` ${signed(k)}`}`;
}

export const FUNCTIONS: readonly Level[] = [
    {
        id: "function-concept",
        title: L("What a function is", "Was eine Funktion ist"),
        summary: L(
            "Every x gets exactly one y: tables, graphs and the notation f(x).",
            "Jedes x bekommt genau ein y: Wertetabellen, Graphen und die Schreibweise f(x).",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A **function** assigns to every input $x$ from its domain (the allowed inputs) **exactly one** output $f(x)$. Its **graph** is the set of all points $(x \\mid f(x))$.",
                    "Eine **Funktion** ordnet jedem Eingabewert $x$ aus ihrer Definitionsmenge (den erlaubten Eingaben) **genau einen** Wert $f(x)$ zu. Ihr **Graph** ist die Menge aller Punkte $(x \\mid f(x))$.",
                ),
            },
            {
                type: "table",
                head: ["$x$", "$-2$", "$-1$", "$0$", "$1$", "$2$"],
                rows: [["$f(x) = x^2 - 1$", "$3$", "$0$", "$-1$", "$0$", "$3$"]],
                caption: L("A table of values for $f(x) = x^2 - 1$.", "Eine Wertetabelle für $f(x) = x^2 - 1$."),
            },
            {
                type: "figure",
                figure: {
                    view: [-3, 3, -2, 4],
                    items: [
                        { kind: "fn", expr: "x^2 - 1", tone: "cyan" },
                        { kind: "point", at: [-2, 3] },
                        { kind: "point", at: [-1, 0] },
                        { kind: "point", at: [0, -1] },
                        { kind: "point", at: [1, 0] },
                        { kind: "point", at: [2, 3] },
                    ],
                },
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "Vertical line test: a curve is the graph of a function when no vertical line cuts it twice. A circle is not.",
                    "Senkrechtentest: Eine Kurve ist der Graph einer Funktion, wenn keine senkrechte Gerade sie zweimal schneidet. Ein Kreis ist es nicht.",
                ),
            },
        ],
        tasks: [
            gen("evaluate", rng => {
                const [a, b, c] = [rng.nonzero(-3, 3), rng.int(-5, 5), rng.int(-6, 6)];
                const x = rng.int(-4, 4);
                // The term with x put in, without the parts that are not there (0 · x) or need no factor (1 · x²).
                const square = `${a === 1 ? "" : a === -1 ? "-" : `${num(a)} \\cdot `}${paren(x)}^2`;
                const linear =
                    b === 0
                        ? ""
                        : ` ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : `${Math.abs(b)} \\cdot `}${paren(x)}`;
                const inserted = `${square}${linear}${c === 0 ? "" : ` ${signed(c)}`}`;
                return {
                    kind: "number",
                    prompt: L(
                        m`$f(x) = ${poly([a, b, c])}$. Calculate $f(${x})$.`,
                        m`$f(x) = ${poly([a, b, c])}$. Berechne $f(${x})$.`,
                    ),
                    fields: [{ label: `$f(${x}) =$`, answer: a * x * x + b * x + c, form: "integer" }],
                    explain: L(
                        m`Put $${x}$ in for every $x$: $f(${x}) = ${inserted} = ${a * x * x + b * x + c}$`,
                        m`Setze $${x}$ für jedes $x$ ein: $f(${x}) = ${inserted} = ${a * x * x + b * x + c}$`,
                    ),
                };
            }),
            gen("read", rng => {
                const h = rng.int(-2, 2);
                const k = rng.int(-3, 1);
                const x = rng.int(h - 2, h + 2);
                const y = (x - h) ** 2 + k;
                return {
                    kind: "number",
                    prompt: L(m`Read $f(${x})$ off the graph.`, m`Lies $f(${x})$ am Graphen ab.`),
                    figure: {
                        view: [-5, 5, -4, 6],
                        items: [{ kind: "fn", expr: `(x - ${h})^2 + ${k}`, tone: "lime", label: "f" }],
                    },
                    fields: [{ label: `$f(${x}) =$`, answer: y, form: "integer" }],
                    explain: L(
                        m`Go to $x = ${x}$, then up or down to the graph: $f(${x}) = ${y}$.`,
                        m`Geh zu $x = ${x}$, dann senkrecht zum Graphen: $f(${x}) = ${y}$.`,
                    ),
                };
            }),
            gen("on-graph", rng => {
                const slope = rng.nonzero(-3, 3);
                const b = rng.int(-4, 4);
                // The example's second point has to lie inside the plane.
                const x1 = Math.abs(slope + b) <= 6 ? 1 : -1;
                return {
                    kind: "points",
                    prompt: L(
                        m`Place two points of the graph of $f(x) = ${poly([slope, b])}$.`,
                        m`Setze zwei Punkte des Graphen von $f(x) = ${poly([slope, b])}$.`,
                    ),
                    view: [-6, 6, -6, 6],
                    onGraph: `${slope}*x + ${b}`,
                    count: 2,
                    explain: L(
                        m`For example $(0 \\mid ${b})$ and $(${x1} \\mid ${slope * x1 + b})$.`,
                        m`Zum Beispiel $(0 \\mid ${b})$ und $(${x1} \\mid ${slope * x1 + b})$.`,
                    ),
                };
            }),
            gen("is-function", rng => {
                const cases = [
                    {
                        question: L(
                            "Is the circle $x^2 + y^2 = 4$ the graph of a function $y = f(x)$?",
                            "Ist der Kreis $x^2 + y^2 = 4$ der Graph einer Funktion $y = f(x)$?",
                        ),
                        ok: false,
                    },
                    {
                        question: L(
                            "Is the parabola $y = x^2$ the graph of a function $y = f(x)$?",
                            "Ist die Parabel $y = x^2$ der Graph einer Funktion $y = f(x)$?",
                        ),
                        ok: true,
                    },
                    {
                        question: L(
                            "Is the vertical line $x = 3$ the graph of a function $y = f(x)$?",
                            "Ist die senkrechte Gerade $x = 3$ der Graph einer Funktion $y = f(x)$?",
                        ),
                        ok: false,
                    },
                    {
                        question: L(
                            "Is the horizontal line $y = 3$ the graph of a function $y = f(x)$?",
                            "Ist die waagrechte Gerade $y = 3$ der Graph einer Funktion $y = f(x)$?",
                        ),
                        ok: true,
                    },
                    {
                        question: L(
                            "Is the sideways parabola $x = y^2$ the graph of a function $y = f(x)$?",
                            "Ist die liegende Parabel $x = y^2$ der Graph einer Funktion $y = f(x)$?",
                        ),
                        ok: false,
                    },
                    {
                        question: L(
                            "Is the curve $y = 2^x$ the graph of a function $y = f(x)$?",
                            "Ist die Kurve $y = 2^x$ der Graph einer Funktion $y = f(x)$?",
                        ),
                        ok: true,
                    },
                ];
                const c = rng.pick(cases);
                return {
                    kind: "choice",
                    prompt: c.question,
                    options: [
                        c.ok ? { label: L("yes", "ja"), correct: true as const } : { label: L("yes", "ja") },
                        c.ok ? { label: L("no", "nein") } : { label: L("no", "nein"), correct: true as const },
                    ],
                    explain: c.ok
                        ? L(
                              "Every vertical line meets it at most once: a function.",
                              "Jede senkrechte Gerade trifft sie höchstens einmal: eine Funktion.",
                          )
                        : L(
                              "Some vertical line meets it twice (or infinitely often): one x would get several y.",
                              "Eine senkrechte Gerade trifft sie zweimal (oder unendlich oft): Ein x hätte mehrere y.",
                          ),
                };
            }),
        ],
    },
    {
        id: "linear-functions",
        title: L("Linear functions", "Lineare Funktionen"),
        summary: L(
            "y = mx + b: slope and y-intercept, read and drawn.",
            "y = mx + b: Steigung und y-Achsenabschnitt, abgelesen und gezeichnet.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "The graph of $f(x) = mx + b$ is a line. $b$ is where it crosses the y-axis, $m$ is the **slope**: one step right, $m$ steps up (negative: down).",
                    "Der Graph von $f(x) = mx + b$ ist eine Gerade. $b$ ist der Schnittpunkt mit der y-Achse, $m$ die **Steigung**: einen Schritt nach rechts, $m$ Schritte nach oben (negativ: nach unten).",
                ),
            },
            {
                type: "explore",
                expr: "m*x + b",
                sliders: [
                    { name: "m", min: -3, max: 3, step: 0.5, value: 1 },
                    { name: "b", min: -4, max: 4, step: 1, value: 0 },
                ],
                view: [-6, 6, -6, 6],
                caption: L(
                    "Move m to tilt the line, b to lift it.",
                    "Verschieb m, um die Gerade zu kippen, b, um sie anzuheben.",
                ),
            },
            {
                type: "math",
                tex: "m = \\frac{\\Delta y}{\\Delta x} = \\frac{y_2 - y_1}{x_2 - x_1}",
                caption: L(
                    "The slope triangle: rise over run.",
                    "Das Steigungsdreieck: Höhenunterschied durch Seitenunterschied.",
                ),
            },
        ],
        tasks: [
            gen("match", rng => {
                const slope = rng.pick([-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5]);
                const b = rng.int(-4, 4);
                return {
                    kind: "graph",
                    prompt: L(
                        m`Set the sliders so the line is $f(x) = ${poly([slope, b])}$.`,
                        m`Stelle die Regler so ein, dass die Gerade $f(x) = ${poly([slope, b])}$ entsteht.`,
                    ),
                    expr: "m*x + b",
                    sliders: [
                        { name: "m", min: -3, max: 3, step: 0.5, value: 0 },
                        { name: "b", min: -5, max: 5, step: 1, value: b === 0 ? 1 : 0 },
                    ],
                    target: { m: slope, b },
                    view: [-6, 6, -6, 6],
                    explain: L(m`$m = ${num(slope)}$, $b = ${b}$.`, m`$m = ${num(slope)}$, $b = ${b}$.`),
                };
            }),
            gen("read-slope", rng => {
                const slope = rng.pick([-3, -2, -1, -0.5, 0.5, 1, 2, 3]);
                const b = rng.int(-3, 3);
                // Half a unit is read off over two steps, so the rise is a whole number.
                const run = Math.abs(slope) < 1 ? 2 : 1;
                const rise = Math.abs(slope) * run;
                return {
                    kind: "number",
                    prompt: L(
                        "Read the slope $m$ and the y-intercept $b$ off the graph.",
                        "Lies die Steigung $m$ und den y-Achsenabschnitt $b$ am Graphen ab.",
                    ),
                    figure: {
                        view: [-6, 6, -6, 6],
                        items: [
                            { kind: "fn", expr: `${slope}*x + ${b}`, tone: "cyan" },
                            { kind: "point", at: [0, b], tone: "coral" },
                        ],
                    },
                    fields: [
                        { label: "$m =$", answer: slope },
                        { label: "$b =$", answer: b, form: "integer" },
                    ],
                    explain:
                        slope > 0
                            ? L(
                                  m`It crosses the y-axis at $${b}$, so $b = ${b}$. From there: ${run} to the right, ${rise} up, so $m = ${num(slope)}$ and $f(x) = ${poly([slope, b])}$.`,
                                  m`Sie schneidet die y-Achse bei $${b}$, also $b = ${b}$. Von dort: ${run} nach rechts, ${rise} nach oben, also $m = ${num(slope)}$ und $f(x) = ${poly([slope, b])}$.`,
                              )
                            : L(
                                  m`It crosses the y-axis at $${b}$, so $b = ${b}$. From there: ${run} to the right, ${rise} down, so $m = ${num(slope)}$ and $f(x) = ${poly([slope, b])}$.`,
                                  m`Sie schneidet die y-Achse bei $${b}$, also $b = ${b}$. Von dort: ${run} nach rechts, ${rise} nach unten, also $m = ${num(slope)}$ und $f(x) = ${poly([slope, b])}$.`,
                              ),
                };
            }),
            gen("zero", rng => {
                const slope = rng.nonzero(-4, 4);
                const x0 = rng.int(-5, 5);
                const b = -slope * x0;
                return {
                    kind: "set",
                    prompt: L(
                        m`Where does $f(x) = ${poly([slope, b])}$ cross the x-axis?`,
                        m`Wo schneidet $f(x) = ${poly([slope, b])}$ die x-Achse?`,
                    ),
                    answer: [x0],
                    variable: "x",
                    explain: L(
                        m`$${poly([slope, b])} = 0 \\Rightarrow x = ${x0}$`,
                        m`$${poly([slope, b])} = 0 \\Rightarrow x = ${x0}$`,
                    ),
                };
            }),
            gen("rising", rng => {
                const slope = rng.nonzero(-5, 5) / 2;
                const b = rng.int(-5, 5);
                return {
                    kind: "choice",
                    prompt: L(
                        m`How does the graph of $f(x) = ${poly([slope, b])}$ run?`,
                        m`Wie verläuft der Graph von $f(x) = ${poly([slope, b])}$?`,
                    ),
                    options: [
                        slope > 0
                            ? { label: L("rising", "steigend"), correct: true as const }
                            : { label: L("rising", "steigend") },
                        slope < 0
                            ? { label: L("falling", "fallend"), correct: true as const }
                            : { label: L("falling", "fallend") },
                        { label: L("parallel to the x-axis", "parallel zur x-Achse") },
                    ],
                    explain:
                        slope > 0
                            ? L(m`$m = ${num(slope)} > 0$: rising.`, m`$m = ${num(slope)} > 0$: steigend.`)
                            : L(m`$m = ${num(slope)} < 0$: falling.`, m`$m = ${num(slope)} < 0$: fallend.`),
                };
            }),
        ],
    },
    {
        id: "line-through-points",
        title: L("Lines through points", "Geraden durch Punkte"),
        summary: L(
            "The equation of a line from two points, parallels and perpendiculars.",
            "Die Geradengleichung aus zwei Punkten, Parallelen und Senkrechte.",
        ),
        lesson: [
            {
                type: "example",
                title: L(
                    "Line through $P(1 \\mid 2)$ and $Q(3 \\mid 8)$",
                    "Gerade durch $P(1 \\mid 2)$ und $Q(3 \\mid 8)$",
                ),
                steps: [
                    L("$m = \\frac{8 - 2}{3 - 1} = 3$", "$m = \\frac{8 - 2}{3 - 1} = 3$"),
                    L(
                        "Put in P: $2 = 3 \\cdot 1 + b$, so $b = -1$",
                        "P einsetzen: $2 = 3 \\cdot 1 + b$, also $b = -1$",
                    ),
                    L("$f(x) = 3x - 1$", "$f(x) = 3x - 1$"),
                ],
            },
            {
                type: "text",
                text: L(
                    "**Parallel** lines have the same slope. Two lines are **perpendicular** when $m_1 \\cdot m_2 = -1$, so $m_2 = -\\frac{1}{m_1}$.",
                    "**Parallele** Geraden haben dieselbe Steigung. Zwei Geraden stehen **senkrecht** aufeinander, wenn $m_1 \\cdot m_2 = -1$, also $m_2 = -\\frac{1}{m_1}$.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-4, 4, -3, 4],
                    items: [
                        { kind: "fn", expr: "2x + 1", tone: "cyan", label: "m = 2" },
                        { kind: "fn", expr: "-0.5x + 1", tone: "lime", label: "m = -1/2" },
                    ],
                },
            },
        ],
        tasks: [
            gen("through-two", rng => {
                const x1 = rng.int(-4, 2);
                const x2 = x1 + rng.int(1, 4);
                const slope = rng.nonzero(-3, 3);
                const b = rng.int(-5, 5);
                const y1 = slope * x1 + b;
                const y2 = slope * x2 + b;
                return {
                    kind: "expr",
                    prompt: L(
                        m`Find the line through $P(${x1} \\mid ${y1})$ and $Q(${x2} \\mid ${y2})$.`,
                        m`Bestimme die Gerade durch $P(${x1} \\mid ${y1})$ und $Q(${x2} \\mid ${y2})$.`,
                    ),
                    answer: poly([slope, b], "x", true),
                    label: "f(x) =",
                    explain: L(
                        m`$m = \\frac{${y2} - ${paren(y1)}}{${x2} - ${paren(x1)}} = ${slope}$, $b = ${y1} - ${paren(slope)} \\cdot ${paren(x1)} = ${b}$: $f(x) = ${poly([slope, b])}$`,
                        m`$m = \\frac{${y2} - ${paren(y1)}}{${x2} - ${paren(x1)}} = ${slope}$, $b = ${y1} - ${paren(slope)} \\cdot ${paren(x1)} = ${b}$: $f(x) = ${poly([slope, b])}$`,
                    ),
                };
            }),
            gen("slope", rng => {
                const x1 = rng.int(-5, 3);
                const x2 = x1 + rng.int(1, 5);
                const y1 = rng.int(-6, 6);
                const y2 = rng.int(-6, 6);
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the slope of the line through $A(${x1} \\mid ${y1})$ and $B(${x2} \\mid ${y2})$?`,
                        m`Welche Steigung hat die Gerade durch $A(${x1} \\mid ${y1})$ und $B(${x2} \\mid ${y2})$?`,
                    ),
                    fields: [{ label: "$m =$", answer: fracInput(y2 - y1, x2 - x1) }],
                    explain: L(
                        m`$m = \\frac{${y2} - ${paren(y1)}}{${x2} - ${paren(x1)}} = ${fracTex(y2 - y1, x2 - x1)}$`,
                        m`$m = \\frac{${y2} - ${paren(y1)}}{${x2} - ${paren(x1)}} = ${fracTex(y2 - y1, x2 - x1)}$`,
                    ),
                };
            }),
            gen("perpendicular", rng => {
                const slope = rng.pick([-4, -3, -2, -1, 2, 3, 4, 0.5, -0.5]);
                return {
                    kind: "number",
                    prompt: L(
                        m`A line has slope $${num(slope)}$. What slope does a perpendicular line have?`,
                        m`Eine Gerade hat die Steigung $${num(slope)}$. Welche Steigung hat eine Senkrechte dazu?`,
                    ),
                    // -1/m as a fraction: 1/3 must not become 0.3333333333.
                    fields: [{ label: "$m_2 =$", answer: fracInput(-2, Math.round(2 * slope)) }],
                    hint: L(
                        "Perpendicular lines: $m_1 \\cdot m_2 = -1$. A fraction like -1/3 is fine.",
                        "Senkrechte Geraden: $m_1 \\cdot m_2 = -1$. Ein Bruch wie -1/3 ist in Ordnung.",
                    ),
                    explain: L(
                        m`$m_1 \\cdot m_2 = -1$, so $m_2 = -\\frac{1}{${num(slope)}}${slope > 1 ? "" : ` = ${fracTex(-2, Math.round(2 * slope))}`}$`,
                        m`$m_1 \\cdot m_2 = -1$, also $m_2 = -\\frac{1}{${num(slope)}}${slope > 1 ? "" : ` = ${fracTex(-2, Math.round(2 * slope))}`}$`,
                    ),
                };
            }),
            gen("parallel-through", rng => {
                const slope = rng.nonzero(-3, 3);
                const px = rng.int(-3, 3);
                const py = rng.int(-4, 4);
                const b = py - slope * px;
                // The given line: the same in both languages, and never the answer itself.
                let given = rng.int(1, 13);
                if (given === b) given += 1;
                return {
                    kind: "expr",
                    prompt: L(
                        m`Find the line parallel to $y = ${poly([slope, given])}$ through $P(${px} \\mid ${py})$.`,
                        m`Bestimme die Parallele zu $y = ${poly([slope, given])}$ durch $P(${px} \\mid ${py})$.`,
                    ),
                    answer: poly([slope, b], "x", true),
                    label: "y =",
                    explain: L(
                        m`Parallel means the same slope $m = ${slope}$. Put in $P$: $${py} = ${slope} \\cdot ${paren(px)} + b$ gives $b = ${b}$, so $y = ${poly([slope, b])}$.`,
                        m`Parallel heißt gleiche Steigung $m = ${slope}$. $P$ einsetzen: $${py} = ${slope} \\cdot ${paren(px)} + b$ ergibt $b = ${b}$, also $y = ${poly([slope, b])}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "quadratic-functions",
        title: L("Quadratic functions", "Quadratische Funktionen"),
        summary: L(
            "Parabolas: vertex form, stretching, opening up or down.",
            "Parabeln: Scheitelpunktform, Streckung, nach oben oder unten geöffnet.",
        ),
        lesson: [
            { type: "math", tex: "f(x) = a(x - d)^2 + e \\qquad S(d \\mid e)" },
            {
                type: "text",
                text: L(
                    "In **vertex form** you read the vertex $S(d \\mid e)$ directly. $a > 0$ opens up, $a < 0$ down; $|a| > 1$ makes it narrower, $|a| < 1$ wider.",
                    "In der **Scheitelpunktform** liest du den Scheitel $S(d \\mid e)$ direkt ab. $a > 0$ öffnet nach oben, $a < 0$ nach unten; $|a| > 1$ macht sie schmaler, $|a| < 1$ breiter.",
                ),
            },
            {
                type: "explore",
                expr: "a*(x - d)^2 + e",
                sliders: [
                    { name: "a", min: -2, max: 2, step: 0.5, value: 1 },
                    { name: "d", min: -4, max: 4, step: 1, value: 0 },
                    { name: "e", min: -4, max: 4, step: 1, value: 0 },
                ],
                view: [-6, 6, -6, 6],
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "The sign inside the bracket flips: $(x - 2)^2$ moves the parabola to the **right**, to $d = 2$.",
                    "Das Vorzeichen in der Klammer dreht sich um: $(x - 2)^2$ verschiebt die Parabel nach **rechts**, zu $d = 2$.",
                ),
            },
        ],
        tasks: [
            gen("match", rng => {
                const a = rng.pick([-2, -1, -0.5, 0.5, 2]);
                const d = rng.int(-3, 3);
                const e = rng.int(-3, 3);
                return {
                    kind: "graph",
                    prompt: L(
                        m`Shape the parabola $f(x) = ${vertexForm(a, d, e)}$.`,
                        m`Forme die Parabel $f(x) = ${vertexForm(a, d, e)}$.`,
                    ),
                    expr: "a*(x - d)^2 + e",
                    sliders: [
                        { name: "a", min: -2, max: 2, step: 0.5, value: 1 },
                        { name: "d", min: -4, max: 4, step: 1, value: 0 },
                        { name: "e", min: -4, max: 4, step: 1, value: 0 },
                    ],
                    target: { a, d, e },
                    view: [-6, 6, -6, 6],
                    showTarget: true,
                    explain: L(
                        m`$a = ${num(a)}$, vertex $S(${d} \\mid ${e})$.`,
                        m`$a = ${num(a)}$, Scheitel $S(${d} \\mid ${e})$.`,
                    ),
                };
            }),
            gen("vertex", rng => {
                const a = rng.pick([-3, -2, -1, 1, 2, 3]);
                const d = rng.int(-5, 5);
                const e = rng.int(-6, 6);
                return {
                    kind: "points",
                    prompt: L(
                        m`Place the vertex of $f(x) = ${vertexForm(a, d, e)}$.`,
                        m`Setze den Scheitelpunkt von $f(x) = ${vertexForm(a, d, e)}$.`,
                    ),
                    view: [-7, 7, -7, 7],
                    answer: [[d, e]],
                    explain:
                        d === 0
                            ? L(
                                  m`$S(0 \\mid ${e})$: nothing is added to $x$ before squaring, so $d = 0$.`,
                                  m`$S(0 \\mid ${e})$: Vor dem Quadrieren kommt nichts zu $x$ dazu, also ist $d = 0$.`,
                              )
                            : L(
                                  m`$S(${d} \\mid ${e})$: the bracket vanishes at $x = ${d}$.`,
                                  m`$S(${d} \\mid ${e})$: Die Klammer wird bei $x = ${d}$ null.`,
                              ),
                };
            }),
            gen("complete-square", rng => {
                const d = rng.nonzero(-5, 5);
                const e = rng.int(-6, 6);
                const coefficients = [1, -2 * d, d * d + e];
                return {
                    kind: "number",
                    prompt: L(
                        m`Bring $f(x) = ${poly(coefficients)}$ into vertex form. What is the vertex?`,
                        m`Bringe $f(x) = ${poly(coefficients)}$ in Scheitelpunktform. Wie heißt der Scheitel?`,
                    ),
                    fields: [
                        { label: "$d =$", answer: d, form: "integer" },
                        { label: "$e =$", answer: e, form: "integer" },
                    ],
                    hint: L(m`Half of the x-coefficient is $${-d}$.`, m`Die Hälfte des x-Koeffizienten ist $${-d}$.`),
                    explain: L(
                        m`$${poly(coefficients)} = ${shifted(d)} - ${d * d}${d * d + e === 0 ? "" : ` ${signed(d * d + e)}`} = ${vertexForm(1, d, e)}$, so the vertex is $S(${d} \\mid ${e})$.`,
                        m`$${poly(coefficients)} = ${shifted(d)} - ${d * d}${d * d + e === 0 ? "" : ` ${signed(d * d + e)}`} = ${vertexForm(1, d, e)}$, der Scheitel ist also $S(${d} \\mid ${e})$.`,
                    ),
                };
            }),
            gen("opening", rng => {
                const a = rng.pick([-3, -1, -0.5, 0.25, 0.5, 2, 4]);
                const width = Math.abs(a) > 1 ? "> 1" : Math.abs(a) < 1 ? "< 1" : "= 1";
                const options = [
                    { label: L("opens up, narrower than $x^2$", "nach oben geöffnet, schmaler als $x^2$"), ok: a > 1 },
                    {
                        label: L("opens up, wider than $x^2$", "nach oben geöffnet, breiter als $x^2$"),
                        ok: a > 0 && a < 1,
                    },
                    {
                        label: L("opens down, narrower than $x^2$", "nach unten geöffnet, schmaler als $x^2$"),
                        ok: a < -1,
                    },
                    {
                        label: L("opens down, wider than $x^2$", "nach unten geöffnet, breiter als $x^2$"),
                        ok: a < 0 && a > -1,
                    },
                    {
                        label: L("opens down, as wide as $x^2$", "nach unten geöffnet, so breit wie $x^2$"),
                        ok: a === -1,
                    },
                ];
                return {
                    kind: "choice",
                    prompt: L(
                        m`Describe the parabola $f(x) = ${a === -1 ? "-" : num(a)}x^2$.`,
                        m`Beschreibe die Parabel $f(x) = ${a === -1 ? "-" : num(a)}x^2$.`,
                    ),
                    options: options.map(o => (o.ok ? { label: o.label, correct: true as const } : { label: o.label })),
                    explain:
                        a > 0
                            ? L(
                                  m`$a = ${num(a)}$: positive, opens up; $|a| ${width}$.`,
                                  m`$a = ${num(a)}$: positiv, nach oben; $|a| ${width}$.`,
                              )
                            : L(
                                  m`$a = ${num(a)}$: negative, opens down; $|a| ${width}$.`,
                                  m`$a = ${num(a)}$: negativ, nach unten; $|a| ${width}$.`,
                              ),
                };
            }),
        ],
    },
    {
        id: "zeros",
        title: L("Zeros and intersections", "Nullstellen und Schnittpunkte"),
        summary: L(
            "Where a graph meets the x-axis, and where two graphs meet.",
            "Wo ein Graph die x-Achse trifft, und wo sich zwei Graphen treffen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A **zero** of $f$ is an $x$ with $f(x) = 0$: there the graph meets the x-axis. To find it, solve $f(x) = 0$. Two graphs $f$ and $g$ meet where $f(x) = g(x)$.",
                    "Eine **Nullstelle** von $f$ ist ein $x$ mit $f(x) = 0$: Dort trifft der Graph die x-Achse. Du findest sie, indem du $f(x) = 0$ löst. Zwei Graphen $f$ und $g$ schneiden sich, wo $f(x) = g(x)$.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-4, 5, -5, 5],
                    items: [
                        { kind: "fn", expr: "x^2 - x - 2", tone: "cyan", label: "f" },
                        { kind: "point", at: [-1, 0], tone: "coral", label: "-1" },
                        { kind: "point", at: [2, 0], tone: "coral", label: "2" },
                    ],
                },
                caption: L(
                    "$x^2 - x - 2 = (x + 1)(x - 2)$ has the zeros $-1$ and $2$.",
                    "$x^2 - x - 2 = (x + 1)(x - 2)$ hat die Nullstellen $-1$ und $2$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "For a polynomial in factored form you read the zeros off directly. A factor $x^2$ or $(x - a)^2$ gives a zero where the graph only **touches** the axis.",
                    "Bei einem Polynom in Produktform liest du die Nullstellen direkt ab. Ein Faktor $x^2$ oder $(x - a)^2$ gibt eine Nullstelle, an der der Graph die Achse nur **berührt**.",
                ),
            },
            {
                type: "text",
                text: L(
                    "**Substitution**: if only $x^4$, $x^2$ and a number appear, put $u = x^2$. Solve the quadratic equation in $u$, then go back with $x = \\pm\\sqrt{u}$ for every $u \\ge 0$.",
                    "**Substitution**: Kommen nur $x^4$, $x^2$ und eine Zahl vor, setze $u = x^2$. Löse die quadratische Gleichung in $u$ und geh dann zurück mit $x = \\pm\\sqrt{u}$ für jedes $u \\ge 0$.",
                ),
            },
        ],
        tasks: [
            gen("place-zeros", rng => {
                const a = rng.int(-6, 4);
                const b = Math.min(6, a + rng.int(1, 5));
                // (x - a)(x - b), with a zero at 0 written as a plain x in front.
                const factored =
                    a === 0
                        ? `x(x ${signed(-b)})`
                        : b === 0
                          ? `x(x ${signed(-a)})`
                          : `(x ${signed(-a)})(x ${signed(-b)})`;
                return {
                    kind: "points",
                    prompt: L(
                        m`Place the zeros of $f(x) = ${poly([1, -(a + b), a * b])}$ on the x-axis.`,
                        m`Setze die Nullstellen von $f(x) = ${poly([1, -(a + b), a * b])}$ auf die x-Achse.`,
                    ),
                    view: [-7, 7, -6, 6],
                    answer: [
                        [a, 0],
                        [b, 0],
                    ],
                    explain: L(
                        m`Factor it: $f(x) = ${factored}$. A product is zero when one factor is zero: zeros $${a}$ and $${b}$.`,
                        m`Faktorisiere: $f(x) = ${factored}$. Ein Produkt ist null, wenn ein Faktor null ist: Nullstellen $${a}$ und $${b}$.`,
                    ),
                };
            }),
            gen("factored", rng => {
                const roots = [rng.int(-6, 6), rng.int(-6, 6), rng.int(-6, 6)];
                const unique = [...new Set(roots)];
                const k = rng.pick([1, 2, -1, 3]);
                // Equal factors are written as a power: x²(x + 5), not xx(x + 5).
                const factors = unique
                    .map(r => {
                        const times = roots.filter(other => other === r).length;
                        return `${r === 0 ? "x" : `(x ${signed(-r)})`}${times > 1 ? `^${times}` : ""}`;
                    })
                    .sort((a, b) => Number(b.startsWith("x")) - Number(a.startsWith("x")))
                    .join("");
                return {
                    kind: "set",
                    prompt: L(
                        m`Find all zeros of $f(x) = ${k === 1 ? "" : k === -1 ? "-" : k}${factors}$.`,
                        m`Bestimme alle Nullstellen von $f(x) = ${k === 1 ? "" : k === -1 ? "-" : k}${factors}$.`,
                    ),
                    answer: unique,
                    variable: "x",
                    explain: L(
                        m`A product is 0 when a factor is 0: $x \\in \\{${unique.join("; ")}\\}$.`,
                        m`Ein Produkt ist 0, wenn ein Faktor 0 ist: $x \\in \\{${unique.join("; ")}\\}$.`,
                    ),
                };
            }),
            gen("intersection", rng => {
                const a = rng.int(-3, 1);
                const b = a + rng.int(1, 4);
                const slope = rng.int(-2, 2);
                const n = rng.int(-3, 3);
                const p = -(a + b) + slope;
                const q = a * b + n;
                return {
                    kind: "set",
                    prompt: L(
                        m`Where do $f(x) = ${poly([1, p, q])}$ and $g(x) = ${poly([slope, n])}$ meet? Enter the x-values.`,
                        m`Wo schneiden sich $f(x) = ${poly([1, p, q])}$ und $g(x) = ${poly([slope, n])}$? Gib die x-Werte an.`,
                    ),
                    answer: [a, b],
                    variable: "x",
                    explain: L(
                        m`$f(x) - g(x) = ${poly([1, -(a + b), a * b])} = 0$ gives $x = ${a}$ and $x = ${b}$.`,
                        m`$f(x) - g(x) = ${poly([1, -(a + b), a * b])} = 0$ ergibt $x = ${a}$ und $x = ${b}$.`,
                    ),
                };
            }),
            gen("substitution", rng => {
                const u1 = rng.int(1, 4);
                let u2 = rng.int(1, 5);
                while (u2 === u1) u2 = rng.int(1, 5);
                const s1 = u1 * u1;
                const s2 = u2 * u2;
                return {
                    kind: "set",
                    prompt: L(
                        m`Solve $${poly([1, 0, -(s1 + s2), 0, s1 * s2])} = 0$.`,
                        m`Löse $${poly([1, 0, -(s1 + s2), 0, s1 * s2])} = 0$.`,
                    ),
                    answer: [u1, -u1, u2, -u2],
                    variable: "x",
                    hint: L("Substitute $u = x^2$.", "Substituiere $u = x^2$."),
                    explain: L(
                        m`$u^2 - ${s1 + s2}u + ${s1 * s2} = 0$ gives $u = ${s1}$ or $u = ${s2}$, so $x = \\pm ${u1}$ and $x = \\pm ${u2}$.`,
                        m`$u^2 - ${s1 + s2}u + ${s1 * s2} = 0$ ergibt $u = ${s1}$ oder $u = ${s2}$, also $x = \\pm ${u1}$ und $x = \\pm ${u2}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "power-functions",
        title: L("Power functions and polynomials", "Potenzfunktionen und Polynome"),
        summary: L(
            "x^n for even and odd n, and how polynomials behave at the edges.",
            "x^n für gerade und ungerade n, und wie sich Polynome am Rand verhalten.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "For **even** $n$, $x^n$ is symmetric to the y-axis (like $x^2$); for **odd** $n$ it is symmetric to the origin (like $x^3$). Negative exponents give hyperbolas: $x^{-1} = \\frac{1}{x}$.",
                    "Für **gerades** $n$ ist $x^n$ symmetrisch zur y-Achse (wie $x^2$), für **ungerades** $n$ punktsymmetrisch zum Ursprung (wie $x^3$). Negative Exponenten ergeben Hyperbeln: $x^{-1} = \\frac{1}{x}$.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-3, 3, -3, 3],
                    items: [
                        { kind: "fn", expr: "x^2", tone: "cyan", label: "x²" },
                        { kind: "fn", expr: "x^3", tone: "lime", label: "x³" },
                        { kind: "fn", expr: "1/x", tone: "coral", label: "1/x" },
                    ],
                },
            },
            {
                type: "text",
                text: L(
                    "A polynomial behaves at the edges like its highest term: $-2x^3 + 5x^2 + 1$ goes to $-\\infty$ for $x \\to \\infty$ and to $+\\infty$ for $x \\to -\\infty$.",
                    "Ein Polynom verhält sich am Rand wie sein höchster Term: $-2x^3 + 5x^2 + 1$ geht für $x \\to \\infty$ gegen $-\\infty$ und für $x \\to -\\infty$ gegen $+\\infty$.",
                ),
            },
        ],
        tasks: [
            gen("symmetry", rng => {
                const n = rng.int(2, 7);
                const even = n % 2 === 0;
                return {
                    kind: "choice",
                    prompt: L(
                        m`How is the graph of $f(x) = x^{${n}}$ symmetric?`,
                        m`Welche Symmetrie hat der Graph von $f(x) = x^{${n}}$?`,
                    ),
                    options: [
                        even
                            ? { label: L("to the y-axis", "zur y-Achse"), correct: true as const }
                            : { label: L("to the y-axis", "zur y-Achse") },
                        even
                            ? { label: L("to the origin", "zum Ursprung") }
                            : { label: L("to the origin", "zum Ursprung"), correct: true as const },
                        { label: L("none", "keine", "symmetry of a graph") },
                    ],
                    explain: even
                        ? L(m`$${n}$ is even: $f(-x) = f(x)$.`, m`$${n}$ ist gerade: $f(-x) = f(x)$.`)
                        : L(m`$${n}$ is odd: $f(-x) = -f(x)$.`, m`$${n}$ ist ungerade: $f(-x) = -f(x)$.`),
                };
            }),
            gen("end-behaviour", rng => {
                const n = rng.int(2, 5);
                const a = rng.nonzero(-4, 4);
                const right = a > 0 ? "+" : "-";
                const left = n % 2 === 0 ? right : right === "+" ? "-" : "+";
                const label = (l: string, r: string) =>
                    `$x \\to -\\infty: ${l}\\infty, \\quad x \\to +\\infty: ${r}\\infty$`;
                const lead = `${a === 1 ? "" : a === -1 ? "-" : num(a)}x^{${n}}`;
                const rest = `+ ${rng.int(2, 9)}x - ${rng.int(1, 9)}`;
                const factor =
                    a > 0
                        ? L(
                              "Positive factor: to the right it goes to $+\\infty$.",
                              "Positiver Faktor: Nach rechts geht es gegen $+\\infty$.",
                          )
                        : L(
                              "Negative factor: to the right it goes to $-\\infty$.",
                              "Negativer Faktor: Nach rechts geht es gegen $-\\infty$.",
                          );
                const power =
                    n % 2 === 0
                        ? L("Even power: the left side does the same.", "Gerade Potenz: Links passiert dasselbe.")
                        : L(
                              "Odd power: the left side does the opposite.",
                              "Ungerade Potenz: Links passiert das Gegenteil.",
                          );
                return {
                    kind: "choice",
                    prompt: L(
                        m`How does $f(x) = ${lead} ${rest}$ behave for $x \\to -\\infty$ and for $x \\to +\\infty$?`,
                        m`Wie verhält sich $f(x) = ${lead} ${rest}$ für $x \\to -\\infty$ und für $x \\to +\\infty$?`,
                    ),
                    options: choices(rng, label(left, right), [
                        label("+", "+"),
                        label("-", "-"),
                        label("+", "-"),
                        label("-", "+"),
                    ]),
                    explain: L(
                        m`The highest term $${lead}$ decides. ${factor} ${power}`,
                        m`Der höchste Term $${lead}$ entscheidet. ${factor} ${power}`,
                    ),
                };
            }),
            gen("degree", rng => {
                const a = rng.int(1, 3);
                const b = rng.int(1, 3);
                const k = rng.nonzero(-3, 3);
                return {
                    kind: "number",
                    prompt: L(
                        m`What degree does the polynomial $${k === 1 ? "" : k === -1 ? "-" : k}${power(a)}(${power(b)} + 1)(x - 2)$ have?`,
                        m`Welchen Grad hat das Polynom $${k === 1 ? "" : k === -1 ? "-" : k}${power(a)}(${power(b)} + 1)(x - 2)$?`,
                    ),
                    fields: [{ answer: a + b + 1, form: "integer" }],
                    explain: L(
                        m`Multiply the highest power of each factor: $${power(a)} \\cdot ${power(b)} \\cdot x = x^{${a + b + 1}}$. The exponents add up.`,
                        m`Multipliziere die höchste Potenz jedes Faktors: $${power(a)} \\cdot ${power(b)} \\cdot x = x^{${a + b + 1}}$. Die Exponenten addieren sich.`,
                    ),
                };
            }),
            gen("through-point", rng => {
                const n = rng.int(2, 4);
                const x = rng.pick([2, -2, 1, -1, 3]);
                const a = rng.nonzero(-3, 3);
                return {
                    kind: "number",
                    prompt: L(
                        m`The graph of $f(x) = a \\cdot x^{${n}}$ passes through $P(${x} \\mid ${a * x ** n})$. What is $a$?`,
                        m`Der Graph von $f(x) = a \\cdot x^{${n}}$ geht durch $P(${x} \\mid ${a * x ** n})$. Wie groß ist $a$?`,
                    ),
                    fields: [{ label: "$a =$", answer: a }],
                    explain: L(
                        m`Put in the point: $${a * x ** n} = a \\cdot ${paren(x)}^{${n}} = a \\cdot ${paren(x ** n)}$, so $a = ${a}$.`,
                        m`Punkt einsetzen: $${a * x ** n} = a \\cdot ${paren(x)}^{${n}} = a \\cdot ${paren(x ** n)}$, also $a = ${a}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "exponential",
        title: L("Exponential growth and decay", "Exponentielles Wachstum und Zerfall"),
        summary: L(
            "The same factor in every step: interest, populations, half-lives.",
            "Derselbe Faktor in jedem Schritt: Zinsen, Bevölkerung, Halbwertszeiten.",
        ),
        lesson: [
            { type: "math", tex: "f(t) = a \\cdot b^t" },
            {
                type: "text",
                text: L(
                    "$a$ is the start value, $b$ the **growth factor** per step: $b > 1$ growth, $0 < b < 1$ decay. Growth by $p\\,\\%$ means $b = 1 + \\frac{p}{100}$.",
                    "$a$ ist der Anfangswert, $b$ der **Wachstumsfaktor** pro Schritt: $b > 1$ Wachstum, $0 < b < 1$ Zerfall. Wachstum um $p\\,\\%$ heißt $b = 1 + \\frac{p}{100}$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "The **half-life** is the time in which a decaying quantity halves. After $n$ half-lives, $a \\cdot \\left(\\frac{1}{2}\\right)^n$ is left.",
                    "Die **Halbwertszeit** ist die Zeit, in der sich eine zerfallende Menge halbiert. Nach $n$ Halbwertszeiten ist $a \\cdot \\left(\\frac{1}{2}\\right)^n$ übrig.",
                ),
            },
            {
                type: "explore",
                expr: "a*b^x",
                sliders: [
                    { name: "a", min: 0.5, max: 4, step: 0.5, value: 1 },
                    { name: "b", min: 0.25, max: 3, step: 0.25, value: 2 },
                ],
                view: [-4, 4, -1, 8],
                caption: L(
                    "For b < 1 the curve falls; it never reaches the x-axis.",
                    "Für b < 1 fällt die Kurve; die x-Achse erreicht sie nie.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "Linear growth adds the same amount, exponential growth multiplies by the same factor. In the long run the exponential always wins.",
                    "Lineares Wachstum addiert immer dasselbe, exponentielles multipliziert mit demselben Faktor. Auf lange Sicht gewinnt immer das exponentielle.",
                ),
            },
        ],
        tasks: [
            gen("interest", rng => {
                const capital = rng.int(5, 50) * 100;
                const p = rng.pick([1, 1.5, 2, 2.5, 3, 4, 5]);
                const years = rng.int(2, 12);
                const value = capital * (1 + p / 100) ** years;
                return {
                    kind: "number",
                    prompt: L(
                        m`${capital} € earn $${num(p)}$ % compound interest per year. How much is it after ${years} years? (to the cent)`,
                        m`${capital} € werden mit $${num(p)}$ % pro Jahr verzinst (mit Zinseszins). Wie viel ist es nach ${years} Jahren? (auf den Cent)`,
                    ),
                    fields: [{ answer: round(value, 2), tol: 0.011, unit: "€" }],
                    explain: L(
                        m`$${capital} \\cdot ${num(1 + p / 100)}^{${years}} \\approx ${num(round(value, 2))}$ €`,
                        m`$${capital} \\cdot ${num(1 + p / 100)}^{${years}} \\approx ${num(round(value, 2))}$ €`,
                    ),
                };
            }),
            gen("half-life", rng => {
                const start = rng.pick([80, 160, 320, 640, 1000]);
                const half = rng.int(2, 10);
                const k = rng.int(1, 4);
                return {
                    kind: "number",
                    prompt: L(
                        m`A substance has a half-life of ${half} days. Of ${start} mg, how much is left after ${half * k} days?`,
                        m`Ein Stoff hat eine Halbwertszeit von ${half} Tagen. Wie viel ist von ${start} mg nach ${half * k} Tagen übrig?`,
                    ),
                    fields: [{ answer: start / 2 ** k, unit: "mg" }],
                    explain:
                        k === 1
                            ? L(
                                  m`${half} days are one half-life: $${start} \\cdot \\frac{1}{2} = ${num(start / 2)}$ mg`,
                                  m`${half} Tage sind eine Halbwertszeit: $${start} \\cdot \\frac{1}{2} = ${num(start / 2)}$ mg`,
                              )
                            : L(
                                  m`${half * k} days are ${k} half-lives: $${start} \\cdot \\left(\\frac{1}{2}\\right)^{${k}} = ${num(start / 2 ** k)}$ mg`,
                                  m`${half * k} Tage sind ${k} Halbwertszeiten: $${start} \\cdot \\left(\\frac{1}{2}\\right)^{${k}} = ${num(start / 2 ** k)}$ mg`,
                              ),
                };
            }),
            gen("match", rng => {
                const a = rng.pick([1, 2, 3]);
                const b = rng.pick([0.5, 1.5, 2, 3]);
                return {
                    kind: "graph",
                    prompt: L(
                        m`Shape $f(x) = ${a === 1 ? "" : `${a} \\cdot `}${num(b)}^x$.`,
                        m`Forme $f(x) = ${a === 1 ? "" : `${a} \\cdot `}${num(b)}^x$.`,
                    ),
                    expr: "a*b^x",
                    sliders: [
                        { name: "a", min: 0.5, max: 4, step: 0.5, value: 4 },
                        { name: "b", min: 0.25, max: 3, step: 0.25, value: 1 },
                    ],
                    target: { a, b },
                    view: [-4, 4, -1, 8],
                    explain: L(
                        m`Start value $f(0) = ${a}$, factor $${num(b)}$ per step.`,
                        m`Anfangswert $f(0) = ${a}$, Faktor $${num(b)}$ pro Schritt.`,
                    ),
                };
            }),
            gen("factor", rng => {
                const a = rng.pick([2, 3, 5, 10]);
                const b = rng.pick([2, 3, 0.5, 1.5]);
                return {
                    kind: "number",
                    prompt: L(
                        m`An exponential function has $f(0) = ${a}$ and $f(1) = ${num(a * b)}$. What is its growth factor?`,
                        m`Eine Exponentialfunktion hat $f(0) = ${a}$ und $f(1) = ${num(a * b)}$. Wie groß ist ihr Wachstumsfaktor?`,
                    ),
                    fields: [{ label: "$b =$", answer: b }],
                    explain: L(
                        m`$b = \\frac{f(1)}{f(0)} = \\frac{${num(a * b)}}{${a}} = ${num(b)}$`,
                        m`$b = \\frac{f(1)}{f(0)} = \\frac{${num(a * b)}}{${a}} = ${num(b)}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "logarithms",
        title: L("Logarithms", "Logarithmen"),
        summary: L(
            "The exponent you are looking for: log rules and exponential equations.",
            "Der gesuchte Exponent: Logarithmusgesetze und Exponentialgleichungen.",
        ),
        lesson: [
            { type: "math", tex: "\\log_b(y) = x \\iff b^x = y" },
            {
                type: "text",
                text: L(
                    "The logarithm answers: **to which power must I raise $b$ to get $y$?** $\\log_2(8) = 3$ because $2^3 = 8$. $\\lg$ is base 10, $\\ln$ base $e \\approx 2.718$.",
                    "Der Logarithmus beantwortet: **Mit welcher Hochzahl muss ich $b$ potenzieren, um $y$ zu bekommen?** $\\log_2(8) = 3$, weil $2^3 = 8$. $\\lg$ ist Basis 10, $\\ln$ Basis $e \\approx 2.718$.",
                ),
            },
            {
                type: "math",
                tex: [
                    "\\log(uv) = \\log u + \\log v \\qquad \\log\\frac{u}{v} = \\log u - \\log v",
                    "\\log(u^r) = r \\log u \\qquad \\log_b y = \\frac{\\ln y}{\\ln b}",
                ],
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "Exponential equation $3^x = 20$: take logs, $x = \\frac{\\ln 20}{\\ln 3} \\approx 2.73$. In the calculator: `ln(20)/ln(3)` or `log(3; 20)`.",
                    "Exponentialgleichung $3^x = 20$: logarithmieren, $x = \\frac{\\ln 20}{\\ln 3} \\approx 2.73$. Im Rechner: `ln(20)/ln(3)` oder `log(3; 20)`.",
                ),
            },
        ],
        tasks: [
            gen("exact", rng => {
                const b = rng.pick([2, 3, 5, 10]);
                const x = rng.int(-2, b === 2 ? 7 : 4);
                const y = b ** x;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\log_{${b}}\\left(${y < 1 ? fracTex(1, b ** -x) : y}\\right)$ without a calculator.`,
                        m`Berechne $\\log_{${b}}\\left(${y < 1 ? fracTex(1, b ** -x) : y}\\right)$ ohne Taschenrechner.`,
                    ),
                    fields: [{ answer: x, form: "integer" }],
                    explain: L(
                        m`$${b}^{${x}} = ${y < 1 ? fracTex(1, b ** -x) : y}$`,
                        m`$${b}^{${x}} = ${y < 1 ? fracTex(1, b ** -x) : y}$`,
                    ),
                };
            }),
            gen("equation", rng => {
                const b = rng.pick([2, 3, 1.5, 1.05, 4]);
                const y = rng.int(5, 200);
                const x = Math.log(y) / Math.log(b);
                return {
                    kind: "number",
                    prompt: L(
                        m`Solve $${num(b)}^x = ${y}$. Round to two decimals.`,
                        m`Löse $${num(b)}^x = ${y}$. Runde auf zwei Nachkommastellen.`,
                    ),
                    fields: [{ label: "$x \\approx$", answer: round(x, 2), tol: 0.0051 }],
                    explain: L(
                        m`$x = \\frac{\\ln ${y}}{\\ln ${num(b)}} \\approx ${num(round(x, 2))}$`,
                        m`$x = \\frac{\\ln ${y}}{\\ln ${num(b)}} \\approx ${num(round(x, 2))}$`,
                    ),
                };
            }),
            gen("rules", rng => {
                const a = rng.int(2, 9);
                const c = rng.int(2, 5);
                return {
                    kind: "choice",
                    prompt: L(
                        m`Which is equal to $\\log(${a}x^{${c}})$ (for $x > 0$)?`,
                        m`Was ist gleich $\\log(${a}x^{${c}})$ (für $x > 0$)?`,
                    ),
                    options: choices(rng, `$\\log ${a} + ${c}\\log x$`, [
                        {
                            label: `$${c}\\log(${a}x)$`,
                            why: L(
                                "The exponent belongs only to $x$, not to the whole product.",
                                "Der Exponent gehört nur zu $x$, nicht zum ganzen Produkt.",
                            ),
                        },
                        `$\\log ${a} \\cdot ${c}\\log x$`,
                        `$${a}\\log x^{${c}}$`,
                    ]),
                    explain: L(
                        m`$\\log(${a}x^{${c}}) = \\log ${a} + \\log x^{${c}} = \\log ${a} + ${c}\\log x$`,
                        m`$\\log(${a}x^{${c}}) = \\log ${a} + \\log x^{${c}} = \\log ${a} + ${c}\\log x$`,
                    ),
                };
            }),
            gen("doubling", rng => {
                const p = rng.pick([2, 3, 4, 5, 6, 7, 8, 10]);
                const t = Math.log(2) / Math.log(1 + p / 100);
                return {
                    kind: "number",
                    prompt: L(
                        m`Money grows by ${p} % per year. After how many years has it doubled? Round to one decimal.`,
                        m`Geld wächst um ${p} % pro Jahr. Nach wie vielen Jahren hat es sich verdoppelt? Runde auf eine Nachkommastelle.`,
                    ),
                    fields: [{ label: "$t \\approx$", answer: round(t, 1), tol: 0.051 }],
                    explain: L(
                        m`$${num(1 + p / 100)}^t = 2$, $t = \\frac{\\ln 2}{\\ln ${num(1 + p / 100)}} \\approx ${num(round(t, 1))}$`,
                        m`$${num(1 + p / 100)}^t = 2$, $t = \\frac{\\ln 2}{\\ln ${num(1 + p / 100)}} \\approx ${num(round(t, 1))}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "transformations",
        title: L("Shifting and stretching graphs", "Graphen verschieben und strecken"),
        summary: L(
            "a·f(b(x − c)) + d: what each number does to the graph.",
            "a·f(b(x − c)) + d: was jede Zahl mit dem Graphen macht.",
        ),
        lesson: [
            {
                type: "table",
                head: [L("Change", "Änderung"), L("Effect on the graph", "Wirkung auf den Graphen")],
                rows: [
                    ["$f(x) + d$", L("up by $d$", "um $d$ nach oben")],
                    ["$f(x - c)$", L("right by $c$", "um $c$ nach rechts")],
                    [
                        "$a \\cdot f(x)$",
                        L(
                            "stretched vertically by $a$ (flipped if $a < 0$)",
                            "senkrecht um $a$ gestreckt (gespiegelt, falls $a < 0$)",
                        ),
                    ],
                    [
                        "$f(b \\cdot x)$",
                        L(
                            "squeezed horizontally by the factor $b$ (stretched if $0 < b < 1$)",
                            "waagrecht mit dem Faktor $b$ gestaucht (gestreckt, falls $0 < b < 1$)",
                        ),
                    ],
                    ["$f(-x)$", L("mirrored in the y-axis", "an der y-Achse gespiegelt")],
                ],
            },
            {
                type: "text",
                text: L(
                    "Some things repeat: the tide, or the height of a seat on a Ferris wheel. The basic curve for this is the **sine**, $\\sin(x)$. For these rules its shape is all you need: it starts at $0$, rises to $1$, falls through $0$ to $-1$ and is back at $0$ after $2\\pi \\approx 6.28$. Then everything starts again. Where the sine comes from is taught in the geometry course.",
                    "Manches wiederholt sich: Ebbe und Flut oder die Höhe einer Gondel am Riesenrad. Die Grundkurve dafür ist der **Sinus**, $\\sin(x)$. Für diese Regeln genügt seine Form: Er startet bei $0$, steigt auf $1$, fällt über $0$ auf $-1$ und ist nach $2\\pi \\approx 6.28$ wieder bei $0$. Dann beginnt alles von vorn. Woher der Sinus kommt, lernst du im Geometriekurs.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-1, 7, -2, 2],
                    items: [
                        { kind: "fn", expr: "sin(x)", tone: "cyan" },
                        { kind: "point", at: [0, 0], tone: "gold" },
                        { kind: "point", at: [Math.PI / 2, 1], tone: "gold" },
                        { kind: "point", at: [Math.PI, 0], tone: "gold" },
                        { kind: "point", at: [(3 * Math.PI) / 2, -1], tone: "gold" },
                        { kind: "point", at: [2 * Math.PI, 0], tone: "gold" },
                    ],
                    alt: L(
                        "One round of the sine curve: up to 1, down to -1 and back to 0.",
                        "Eine Runde der Sinuskurve: hinauf zu 1, hinab zu -1 und zurück zu 0.",
                    ),
                },
                caption: L("$y = \\sin(x)$, one full round.", "$y = \\sin(x)$, eine volle Runde."),
            },
            {
                type: "text",
                text: L(
                    "The **middle line** of the sine is $y = 0$, and it swings $1$ above and below it: its **amplitude**. In $a \\cdot \\sin(x) + d$ the middle line moves to $y = d$ and the amplitude becomes $|a|$. So $2 \\cdot \\sin(x) + 1$ swings between $-1$ and $3$. A negative $a$ makes the wave go down first.",
                    "Die **Mittellinie** des Sinus ist $y = 0$, und er schlägt um $1$ darüber und darunter aus: seine **Amplitude**. Bei $a \\cdot \\sin(x) + d$ wandert die Mittellinie zu $y = d$, und die Amplitude wird $|a|$. So schwingt $2 \\cdot \\sin(x) + 1$ zwischen $-1$ und $3$. Bei negativem $a$ geht die Welle zuerst nach unten.",
                ),
            },
            {
                type: "explore",
                expr: "a*sin(b*(x - c)) + d",
                sliders: [
                    { name: "a", min: -3, max: 3, step: 0.5, value: 1 },
                    { name: "b", min: 0.5, max: 3, step: 0.5, value: 1 },
                    { name: "c", min: -3, max: 3, step: 0.5, value: 0 },
                    { name: "d", min: -3, max: 3, step: 0.5, value: 0 },
                ],
                view: [-7, 7, -5, 5],
                caption: L(
                    "The same rules work for every function; here for the sine.",
                    "Dieselben Regeln gelten für jede Funktion; hier für den Sinus.",
                ),
            },
        ],
        tasks: [
            gen("shift", rng => {
                const c = rng.nonzero(-3, 3);
                const d = rng.nonzero(-3, 3);
                return {
                    kind: "graph",
                    prompt: L(
                        m`Shift the standard parabola $y = x^2$ so that it becomes $f(x) = ${shifted(c)} ${signed(d)}$.`,
                        m`Verschiebe die Normalparabel $y = x^2$ so, dass $f(x) = ${shifted(c)} ${signed(d)}$ entsteht.`,
                    ),
                    expr: "(x - c)^2 + d",
                    sliders: [
                        { name: "c", min: -4, max: 4, step: 1, value: 0 },
                        { name: "d", min: -4, max: 4, step: 1, value: 0 },
                    ],
                    target: { c, d },
                    view: [-6, 6, -5, 7],
                    explain:
                        c > 0
                            ? d > 0
                                ? L(m`${c} to the right, ${d} up.`, m`${c} nach rechts, ${d} nach oben.`)
                                : L(m`${c} to the right, ${-d} down.`, m`${c} nach rechts, ${-d} nach unten.`)
                            : d > 0
                              ? L(m`${-c} to the left, ${d} up.`, m`${-c} nach links, ${d} nach oben.`)
                              : L(m`${-c} to the left, ${-d} down.`, m`${-c} nach links, ${-d} nach unten.`),
                };
            }),
            gen("describe", rng => {
                const c = rng.nonzero(-4, 4);
                const by = Math.abs(c);
                const right = L(m`shifted ${by} to the right`, m`um ${by} nach rechts verschoben`);
                const left = L(m`shifted ${by} to the left`, m`um ${by} nach links verschoben`);
                const moved = `x ${signed(-c)}`;
                const [base, inner] = rng.pick([
                    ["\\sqrt{x}", `\\sqrt{${moved}}`],
                    ["x^3", `(${moved})^3`],
                    ["2^x", `2^{${moved}}`],
                    ["\\frac{1}{x}", `\\frac{1}{${moved}}`],
                ] as const);
                return {
                    kind: "choice",
                    prompt: L(
                        m`How does the graph of $g(x) = ${inner}$ come from $f(x) = ${base}$?`,
                        m`Wie entsteht der Graph von $g(x) = ${inner}$ aus $f(x) = ${base}$?`,
                    ),
                    options: choices(rng, c > 0 ? right : left, [
                        {
                            label: c > 0 ? left : right,
                            why: L(
                                "Inside the function the sign flips: $x - c$ moves right.",
                                "Innen dreht sich das Vorzeichen: $x - c$ verschiebt nach rechts.",
                            ),
                        },
                        c > 0
                            ? L(m`shifted ${by} down`, m`um ${by} nach unten verschoben`)
                            : L(m`shifted ${by} up`, m`um ${by} nach oben verschoben`),
                        L(m`stretched by ${by}`, m`um ${by} gestreckt`),
                    ]),
                    explain:
                        c > 0
                            ? L(
                                  m`$x$ was replaced by $${moved}$: shifted ${by} to the right.`,
                                  m`$x$ wurde durch $${moved}$ ersetzt: um ${by} nach rechts verschoben.`,
                              )
                            : L(
                                  m`$x$ was replaced by $${moved}$: shifted ${by} to the left.`,
                                  m`$x$ wurde durch $${moved}$ ersetzt: um ${by} nach links verschoben.`,
                              ),
                };
            }),
            gen("write", rng => {
                const a = rng.pick([-2, -1, 2, 3, 0.5]);
                const d = rng.int(-4, 4);
                const lead = a === -1 ? "-" : num(a);
                const stretch =
                    a === -1
                        ? L(
                              "The graph of $f(x) = x^3$ is mirrored in the x-axis.",
                              "Der Graph von $f(x) = x^3$ wird an der x-Achse gespiegelt.",
                          )
                        : a < 0
                          ? L(
                                m`The graph of $f(x) = x^3$ is stretched vertically by the factor $${num(a)}$ (and so mirrored).`,
                                m`Der Graph von $f(x) = x^3$ wird senkrecht mit dem Faktor $${num(a)}$ gestreckt (und damit gespiegelt).`,
                            )
                          : L(
                                m`The graph of $f(x) = x^3$ is stretched vertically by the factor $${num(a)}$.`,
                                m`Der Graph von $f(x) = x^3$ wird senkrecht mit dem Faktor $${num(a)}$ gestreckt.`,
                            );
                const move =
                    d === 0
                        ? same("")
                        : d > 0
                          ? L(m` Then it is shifted ${d} up.`, m` Dann wird er um ${d} nach oben verschoben.`)
                          : L(m` Then it is shifted ${-d} down.`, m` Dann wird er um ${-d} nach unten verschoben.`);
                return {
                    kind: "expr",
                    prompt: L(
                        m`${stretch}${move} Write the new function.`,
                        m`${stretch}${move} Schreibe die neue Funktion.`,
                    ),
                    answer: `${a}*x^3 + ${d}`,
                    label: "g(x) =",
                    explain: L(
                        m`The factor goes in front of $x^3$, the shift up or down is added at the end: $g(x) = ${lead}x^3${d === 0 ? "" : ` ${signed(d)}`}$`,
                        m`Der Faktor kommt vor $x^3$, die Verschiebung nach oben oder unten wird hinten addiert: $g(x) = ${lead}x^3${d === 0 ? "" : ` ${signed(d)}`}$`,
                    ),
                };
            }),
            gen("sine", rng => {
                const a = rng.pick([0.5, 1.5, 2, 3, -1, -2]);
                const d = rng.pick([-2, -1, 1, 2]);
                return {
                    kind: "graph",
                    prompt: L(
                        m`Shape $f(x) = ${a === -1 ? "-" : num(a)}\\sin(x) ${signed(d)}$.`,
                        m`Forme $f(x) = ${a === -1 ? "-" : num(a)}\\sin(x) ${signed(d)}$.`,
                    ),
                    expr: "a*sin(x) + d",
                    sliders: [
                        { name: "a", min: -3, max: 3, step: 0.5, value: 1 },
                        { name: "d", min: -3, max: 3, step: 0.5, value: 0 },
                    ],
                    target: { a, d },
                    view: [-7, 7, -5, 5],
                    showTarget: true,
                    hint: L(
                        "d is the middle line of the wave; a is how far it swings from there.",
                        "d ist die Mittellinie der Welle; a ist, wie weit sie davon ausschlägt.",
                    ),
                    explain:
                        a < 0
                            ? L(
                                  m`Amplitude $|a| = ${num(-a)}$, mirrored, middle line $y = ${d}$.`,
                                  m`Amplitude $|a| = ${num(-a)}$, gespiegelt, Mittellinie $y = ${d}$.`,
                              )
                            : L(
                                  m`Amplitude $|a| = ${num(a)}$, middle line $y = ${d}$.`,
                                  m`Amplitude $|a| = ${num(a)}$, Mittellinie $y = ${d}$.`,
                              ),
                };
            }),
        ],
    },
];
