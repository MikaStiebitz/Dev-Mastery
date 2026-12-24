import { choices, fracInput, fracTex, gen, L, m, num, paren, poly, polyMul, same, signed } from "./build";
import type { Level } from "./types";

/** Course 4, grade 7–10: terms, equations, systems, quadratics, powers and roots, formulas. */

/** "3x", "-x", "x" for a coefficient and a variable, as LaTeX. */
function mono(coefficient: number, variable: string): string {
    if (coefficient === 1) return variable;
    if (coefficient === -1) return `-${variable}`;
    return `${num(coefficient)}${variable}`;
}

/** "+ 3x", "- x" for the middle of a sum. */
function signedMono(coefficient: number, variable: string): string {
    return coefficient < 0 ? `- ${mono(-coefficient, variable)}` : `+ ${mono(coefficient, variable)}`;
}

/** "x + 3", "x - 3", "x" */
function shift(variable: string, value: number): string {
    return value === 0 ? variable : `${variable} ${signed(value)}`;
}

/** " + 3", " - 3", and nothing for 0: the end of a sum that may have no constant. */
function plus(value: number): string {
    return value === 0 ? "" : ` ${signed(value)}`;
}

/** 45 678 with a thin space between groups of three. */
function grouped(value: number): string {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
}

export const ALGEBRA: readonly Level[] = [
    {
        id: "variables-terms",
        title: L("Variables and terms", "Variablen und Terme"),
        summary: L(
            "Letters for numbers: evaluating and simplifying expressions.",
            "Buchstaben für Zahlen: Terme auswerten und zusammenfassen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A **variable** stands for a number that can change. An **expression** like $3x + 2$ becomes a number as soon as you put in a value: for $x = 4$, $3 \\cdot 4 + 2 = 14$.",
                    "Eine **Variable** steht für eine Zahl, die sich ändern kann. Ein **Term** wie $3x + 2$ wird zur Zahl, sobald du einen Wert einsetzt: Für $x = 4$ ist $3 \\cdot 4 + 2 = 14$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "**Like terms** have the same variable part and can be added: $3x + 5x = 8x$, but $3x + 5x^2$ stays as it is. Constants are collected separately.",
                    "**Gleichartige Terme** haben denselben Variablenteil und lassen sich addieren: $3x + 5x = 8x$, aber $3x + 5x^2$ bleibt stehen. Zahlen fasst du getrennt zusammen.",
                ),
            },
            { type: "math", tex: "4a + 3b - a + 2b - 5 = 3a + 5b - 5" },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "In the answer field, `3x` and `3*x` both mean $3 \\cdot x$, and `x^2` is $x^2$.",
                    "Im Antwortfeld bedeuten `3x` und `3*x` beide $3 \\cdot x$, und `x^2` ist $x^2$.",
                ),
            },
        ],
        tasks: [
            gen("evaluate", rng => {
                const a = rng.nonzero(-6, 6);
                const b = rng.int(-9, 9);
                const x = rng.nonzero(-5, 5);
                return {
                    kind: "number",
                    prompt: L(
                        m`Evaluate $${poly([a, b])}$ for $x = ${x}$.`,
                        m`Berechne $${poly([a, b])}$ für $x = ${x}$.`,
                    ),
                    fields: [{ answer: a * x + b, form: "integer" }],
                    explain: L(
                        m`Put $${x}$ in for $x$: $${num(a)} \\cdot ${paren(x)}${plus(b)} = ${a * x + b}$`,
                        m`Setze $${x}$ für $x$ ein: $${num(a)} \\cdot ${paren(x)}${plus(b)} = ${a * x + b}$`,
                    ),
                };
            }),
            gen("collect", rng => {
                const [a, b, d] = [rng.nonzero(-7, 9), rng.nonzero(-6, 6), rng.nonzero(-6, 6)];
                let c = rng.nonzero(-7, 7);
                while (c === -a) c = rng.nonzero(-7, 7);
                const sx = a + c;
                const sc = b + d;
                return {
                    kind: "expr",
                    prompt: L(
                        m`Simplify $${mono(a, "x")} ${signed(b)} ${signedMono(c, "x")} ${signed(d)}$.`,
                        m`Fasse zusammen: $${mono(a, "x")} ${signed(b)} ${signedMono(c, "x")} ${signed(d)}$.`,
                    ),
                    answer: poly([sx, sc], "x", true),
                    shape: "collected",
                    explain: L(
                        m`$x$-terms: $${a} ${signed(c)} = ${sx}$, numbers: $${b} ${signed(d)} = ${sc}$, so $${poly([sx, sc])}$.`,
                        m`$x$-Terme: $${a} ${signed(c)} = ${sx}$, Zahlen: $${b} ${signed(d)} = ${sc}$, also $${poly([sx, sc])}$.`,
                    ),
                };
            }),
            gen("two-variables", rng => {
                const [a, b] = [rng.nonzero(-5, 8), rng.nonzero(-5, 8)];
                let [c, d] = [rng.nonzero(-5, 5), rng.nonzero(-5, 5)];
                while (c === -a) c = rng.nonzero(-5, 5);
                while (d === -b) d = rng.nonzero(-5, 5);
                const result = `${mono(a + c, "a")} ${signedMono(b + d, "b")}`;
                return {
                    kind: "expr",
                    prompt: L(
                        m`Simplify $${mono(a, "a")} ${signedMono(b, "b")} ${signedMono(c, "a")} ${signedMono(d, "b")}$.`,
                        m`Fasse zusammen: $${mono(a, "a")} ${signedMono(b, "b")} ${signedMono(c, "a")} ${signedMono(d, "b")}$.`,
                    ),
                    answer: `${a + c}*a + ${b + d}*b`,
                    vars: ["a", "b"],
                    shape: "collected",
                    explain: L(
                        m`$(${a} ${signed(c)})a + (${b} ${signed(d)})b = ${result}$`,
                        m`$(${a} ${signed(c)})a + (${b} ${signed(d)})b = ${result}$`,
                    ),
                };
            }),
            gen("like-terms", rng => {
                const c = rng.int(2, 9);
                return {
                    kind: "choice",
                    prompt: L(m`Which term is like $${c}x^2$?`, m`Welcher Term ist gleichartig zu $${c}x^2$?`),
                    options: choices(rng, `$-${rng.int(2, 9)}x^2$`, [
                        {
                            label: `$${c}x$`,
                            why: L("$x$ and $x^2$ are different powers.", "$x$ und $x^2$ sind verschiedene Potenzen."),
                        },
                        `$${c}x^3$`,
                        `$${c}y^2$`,
                    ]),
                    explain: L(
                        "Like terms have exactly the same variable part, here $x^2$; the number in front does not matter.",
                        "Gleichartig heißt: genau derselbe Variablenteil, hier $x^2$; die Zahl davor spielt keine Rolle.",
                    ),
                };
            }),
            gen("word", rng => {
                const price = rng.int(2, 9);
                const fee = rng.int(3, 15);
                return {
                    kind: "expr",
                    prompt: L(
                        m`A bike rental charges ${fee} € plus ${price} € per hour. Write the cost for $h$ hours as an expression.`,
                        m`Ein Fahrradverleih verlangt ${fee} € Grundgebühr plus ${price} € pro Stunde. Schreibe die Kosten für $h$ Stunden als Term.`,
                    ),
                    answer: `${price}*h + ${fee}`,
                    vars: ["h"],
                    domain: { h: [0, 10] },
                    explain: same(`$${price}h + ${fee}$`),
                };
            }),
        ],
    },
    {
        id: "expand",
        title: L("Brackets: expanding and factoring out", "Klammern: ausmultiplizieren und ausklammern"),
        summary: L("The distributive law in both directions.", "Das Distributivgesetz in beide Richtungen."),
        lesson: [
            { type: "math", tex: ["a(b + c) = ab + ac", "(a + b)(c + d) = ac + ad + bc + bd"] },
            {
                type: "text",
                text: L(
                    "**Expanding** multiplies every term in the bracket. Mind the sign: $-3(x - 2) = -3x + 6$. Two brackets: every term with every term.",
                    "**Ausmultiplizieren** heißt jeden Term in der Klammer malnehmen. Achte aufs Vorzeichen: $-3(x - 2) = -3x + 6$. Zwei Klammern: jeder Term mit jedem.",
                ),
            },
            {
                type: "text",
                text: L(
                    "**Factoring out** goes backwards: find the common factor and write it in front. $6x^2 + 9x = 3x(2x + 3)$.",
                    "**Ausklammern** geht rückwärts: den gemeinsamen Faktor finden und vor die Klammer schreiben. $6x^2 + 9x = 3x(2x + 3)$.",
                ),
            },
        ],
        tasks: [
            gen("single", rng => {
                const k = rng.nonzero(-6, 6);
                const a = rng.nonzero(-5, 5);
                const b = rng.nonzero(-9, 9);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Expand $${num(k)}(${mono(a, "x")} ${signed(b)})$.`,
                        m`Multipliziere aus: $${num(k)}(${mono(a, "x")} ${signed(b)})$.`,
                    ),
                    answer: poly([k * a, k * b], "x", true),
                    shape: "expanded",
                    explain: L(
                        m`$${num(k)} \\cdot ${a < 0 ? `(${mono(a, "x")})` : mono(a, "x")} + ${paren(k)} \\cdot ${paren(b)} = ${poly([k * a, k * b])}$`,
                        m`$${num(k)} \\cdot ${a < 0 ? `(${mono(a, "x")})` : mono(a, "x")} + ${paren(k)} \\cdot ${paren(b)} = ${poly([k * a, k * b])}$`,
                    ),
                };
            }),
            gen("double", rng => {
                const [a, b, c, d] = [rng.nonzero(-3, 4), rng.nonzero(-6, 6), rng.nonzero(-3, 4), rng.nonzero(-6, 6)];
                const product = polyMul([a, b], [c, d]);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Expand and simplify $(${mono(a, "x")} ${signed(b)})(${mono(c, "x")} ${signed(d)})$.`,
                        m`Multipliziere aus und fasse zusammen: $(${mono(a, "x")} ${signed(b)})(${mono(c, "x")} ${signed(d)})$.`,
                    ),
                    answer: poly(product, "x", true),
                    shape: "collected",
                    explain: L(
                        m`$${mono(a * c, "x^2")} ${signedMono(a * d, "x")} ${signedMono(b * c, "x")} ${signed(b * d)} = ${poly(product)}$`,
                        m`$${mono(a * c, "x^2")} ${signedMono(a * d, "x")} ${signedMono(b * c, "x")} ${signed(b * d)} = ${poly(product)}$`,
                    ),
                };
            }),
            gen("factor-out", rng => {
                const k = rng.int(2, 6);
                const a = rng.nonzero(-5, 5);
                const b = rng.nonzero(-7, 7);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Factor out $${k}x$: $${poly([k * a, k * b, 0])}$.`,
                        m`Klammere $${k}x$ aus: $${poly([k * a, k * b, 0])}$.`,
                    ),
                    answer: `${k}*x*(${poly([a, b], "x", true)})`,
                    shape: "factored",
                    explain: L(
                        m`$${poly([k * a, k * b, 0])} = ${k}x(${poly([a, b])})$`,
                        m`$${poly([k * a, k * b, 0])} = ${k}x(${poly([a, b])})$`,
                    ),
                };
            }),
            gen("sign-trap", rng => {
                const k = rng.int(2, 7);
                const b = rng.int(2, 9);
                return {
                    kind: "choice",
                    prompt: L(m`What is $-${k}(x - ${b})$?`, m`Was ist $-${k}(x - ${b})$?`),
                    options: choices(rng, `$-${k}x + ${k * b}$`, [
                        {
                            label: `$-${k}x - ${k * b}$`,
                            why: L(
                                "Minus times minus is plus: $-k \\cdot (-b) = +kb$.",
                                "Minus mal Minus ist Plus: $-k \\cdot (-b) = +kb$.",
                            ),
                        },
                        `$-${k}x - ${b}$`,
                        `$${k}x + ${k * b}$`,
                    ]),
                    explain: L(
                        m`$-${k} \\cdot x + (-${k}) \\cdot (-${b}) = -${k}x + ${k * b}$`,
                        m`$-${k} \\cdot x + (-${k}) \\cdot (-${b}) = -${k}x + ${k * b}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "binomials",
        title: L("Binomial formulas", "Binomische Formeln"),
        summary: L(
            "Three shortcuts for squares of sums and their use for factoring.",
            "Drei Abkürzungen für Quadrate von Summen und ihr Nutzen beim Faktorisieren.",
        ),
        lesson: [
            {
                type: "math",
                tex: ["(a + b)^2 = a^2 + 2ab + b^2", "(a - b)^2 = a^2 - 2ab + b^2", "(a + b)(a - b) = a^2 - b^2"],
            },
            {
                type: "figure",
                figure: {
                    view: [0, 6, 0, 6],
                    items: [
                        {
                            kind: "polygon",
                            points: [
                                [0, 0],
                                [4, 0],
                                [4, 4],
                                [0, 4],
                            ],
                            tone: "cyan",
                            fill: true,
                        },
                        {
                            kind: "polygon",
                            points: [
                                [4, 0],
                                [5.5, 0],
                                [5.5, 4],
                                [4, 4],
                            ],
                            tone: "lime",
                            fill: true,
                        },
                        {
                            kind: "polygon",
                            points: [
                                [0, 4],
                                [4, 4],
                                [4, 5.5],
                                [0, 5.5],
                            ],
                            tone: "lime",
                            fill: true,
                        },
                        {
                            kind: "polygon",
                            points: [
                                [4, 4],
                                [5.5, 4],
                                [5.5, 5.5],
                                [4, 5.5],
                            ],
                            tone: "coral",
                            fill: true,
                        },
                        { kind: "text", at: [2, 2], text: "a²" },
                        { kind: "text", at: [4.75, 2], text: "ab" },
                        { kind: "text", at: [2, 4.75], text: "ab" },
                        { kind: "text", at: [4.75, 4.75], text: "b²" },
                    ],
                    alt: L(
                        "A square of side a + b split into a², two rectangles ab and b².",
                        "Ein Quadrat mit Seite a + b, zerlegt in a², zwei Rechtecke ab und b².",
                    ),
                },
                caption: L(
                    "Why $2ab$: the square of side $a + b$ contains two rectangles $ab$.",
                    "Warum $2ab$: Das Quadrat mit Seite $a + b$ enthält zwei Rechtecke $ab$.",
                ),
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "$(a + b)^2$ is **not** $a^2 + b^2$. Try $a = b = 1$: $4 \\ne 2$.",
                    "$(a + b)^2$ ist **nicht** $a^2 + b^2$. Probiere $a = b = 1$: $4 \\ne 2$.",
                ),
            },
        ],
        tasks: [
            gen("square", rng => {
                const a = rng.int(1, 4);
                const b = rng.nonzero(-9, 9);
                const product = polyMul([a, b], [a, b]);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Expand $(${mono(a, "x")} ${signed(b)})^2$.`,
                        m`Multipliziere aus: $(${mono(a, "x")} ${signed(b)})^2$.`,
                    ),
                    answer: poly(product, "x", true),
                    shape: "collected",
                    explain: L(
                        m`$${b > 0 ? "(a+b)^2" : "(a-b)^2"}$ with $a = ${mono(a, "x")}$, $b = ${Math.abs(b)}$: $${poly(product)}$`,
                        m`$${b > 0 ? "(a+b)^2" : "(a-b)^2"}$ mit $a = ${mono(a, "x")}$, $b = ${Math.abs(b)}$: $${poly(product)}$`,
                    ),
                };
            }),
            gen("difference", rng => {
                const a = rng.int(1, 5);
                const b = rng.int(1, 9);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Expand $(${mono(a, "x")} + ${b})(${mono(a, "x")} - ${b})$.`,
                        m`Multipliziere aus: $(${mono(a, "x")} + ${b})(${mono(a, "x")} - ${b})$.`,
                    ),
                    answer: poly([a * a, 0, -b * b], "x", true),
                    shape: "collected",
                    explain: L(
                        m`Third formula: $${poly([a * a, 0, -b * b])}$`,
                        m`Dritte binomische Formel: $${poly([a * a, 0, -b * b])}$`,
                    ),
                };
            }),
            gen("factor", rng => {
                const b = rng.nonzero(-9, 9);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Factor $${poly([1, 2 * b, b * b])}$ with a binomial formula.`,
                        m`Faktorisiere $${poly([1, 2 * b, b * b])}$ mit einer binomischen Formel.`,
                    ),
                    answer: `(x ${b < 0 ? "-" : "+"} ${Math.abs(b)})^2`,
                    shape: "factored",
                    explain: L(
                        m`$${b * b} = ${Math.abs(b)}^2$ and $${2 * Math.abs(b)}x = 2 \\cdot x \\cdot ${Math.abs(b)}$: $(${shift("x", b)})^2$`,
                        m`$${b * b} = ${Math.abs(b)}^2$ und $${2 * Math.abs(b)}x = 2 \\cdot x \\cdot ${Math.abs(b)}$: $(${shift("x", b)})^2$`,
                    ),
                };
            }),
            gen("factor-difference", rng => {
                const a = rng.int(1, 4);
                const b = rng.int(1, 9);
                return {
                    kind: "expr",
                    prompt: L(m`Factor $${poly([a * a, 0, -b * b])}$.`, m`Faktorisiere $${poly([a * a, 0, -b * b])}$.`),
                    answer: `(${a}*x + ${b})*(${a}*x - ${b})`,
                    shape: "factored",
                    explain: L(
                        m`$a^2 - b^2 = (a + b)(a - b)$: $(${mono(a, "x")} + ${b})(${mono(a, "x")} - ${b})$`,
                        m`$a^2 - b^2 = (a + b)(a - b)$: $(${mono(a, "x")} + ${b})(${mono(a, "x")} - ${b})$`,
                    ),
                };
            }),
            gen("mental", rng => {
                const base = rng.pick([20, 30, 40, 50, 60, 70, 80, 90, 100]);
                const d = rng.int(1, 3);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $${base + d} \\cdot ${base - d}$ in your head with the third binomial formula.`,
                        m`Rechne $${base + d} \\cdot ${base - d}$ im Kopf mit der dritten binomischen Formel.`,
                    ),
                    fields: [{ answer: base * base - d * d, form: "literal" }],
                    explain: L(
                        m`$(${base} + ${d})(${base} - ${d}) = ${base * base} - ${d * d} = ${base * base - d * d}$`,
                        m`$(${base} + ${d})(${base} - ${d}) = ${base * base} - ${d * d} = ${base * base - d * d}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "linear-equations",
        title: L("Linear equations", "Lineare Gleichungen"),
        summary: L(
            "Do the same on both sides until x stands alone.",
            "Auf beiden Seiten dasselbe tun, bis x allein steht.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "An equation is a balance. Whatever you do to one side, do to the other: add, subtract, multiply or divide (not by 0). Goal: $x$ alone on one side.",
                    "Eine Gleichung ist eine Waage. Was du auf einer Seite tust, tust du auch auf der anderen: addieren, subtrahieren, multiplizieren oder teilen (nicht durch 0). Ziel: $x$ allein auf einer Seite.",
                ),
            },
            {
                type: "example",
                title: L("$5x - 7 = 2x + 8$", "$5x - 7 = 2x + 8$"),
                steps: [
                    L("$-2x$: $3x - 7 = 8$", "$-2x$: $3x - 7 = 8$"),
                    L("$+7$: $3x = 15$", "$+7$: $3x = 15$"),
                    L("$:3$: $x = 5$", "$:3$: $x = 5$"),
                    L(
                        "Check: $5 \\cdot 5 - 7 = 18 = 2 \\cdot 5 + 8$ ✓",
                        "Probe: $5 \\cdot 5 - 7 = 18 = 2 \\cdot 5 + 8$ ✓",
                    ),
                ],
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "An equation can have no solution ($0 = 5$) or every number as a solution ($0 = 0$).",
                    "Eine Gleichung kann keine Lösung haben ($0 = 5$) oder jede Zahl als Lösung ($0 = 0$).",
                ),
            },
        ],
        tasks: [
            gen("one-step", rng => {
                const a = rng.nonzero(-9, 9);
                const x = rng.int(-10, 10);
                const b = rng.int(-12, 12);
                return {
                    kind: "set",
                    prompt: L(m`Solve $${poly([a, b])} = ${a * x + b}$.`, m`Löse $${poly([a, b])} = ${a * x + b}$.`),
                    answer: [x],
                    variable: "x",
                    explain: L(
                        m`$${mono(a, "x")} = ${a * x}$, so $x = ${x}$.`,
                        m`$${mono(a, "x")} = ${a * x}$, also $x = ${x}$.`,
                    ),
                };
            }),
            gen("both-sides", rng => {
                const x = rng.int(-8, 8);
                const a = rng.nonzero(-6, 9);
                let c = rng.nonzero(-6, 6);
                while (c === a) c = rng.nonzero(-6, 6);
                const b = rng.int(-15, 15);
                const d = a * x + b - c * x;
                return {
                    kind: "set",
                    prompt: L(
                        m`Solve $${poly([a, b])} = ${poly([c, d])}$.`,
                        m`Löse $${poly([a, b])} = ${poly([c, d])}$.`,
                    ),
                    answer: [x],
                    variable: "x",
                    explain: L(
                        m`All $x$ to the left, all numbers to the right: $${mono(a - c, "x")} = ${d - b}$, so $x = ${x}$.`,
                        m`Alle $x$ nach links, alle Zahlen nach rechts: $${mono(a - c, "x")} = ${d - b}$, also $x = ${x}$.`,
                    ),
                };
            }),
            gen("brackets", rng => {
                const k = rng.int(2, 6);
                const x = rng.int(-6, 9);
                const b = rng.nonzero(-5, 5);
                const c = rng.int(-10, 10);
                const right = k * (x + b) + c;
                return {
                    kind: "set",
                    prompt: L(
                        m`Solve $${k}(${shift("x", b)})${plus(c)} = ${right}$.`,
                        m`Löse $${k}(${shift("x", b)})${plus(c)} = ${right}$.`,
                    ),
                    answer: [x],
                    variable: "x",
                    explain: L(
                        m`Expand first: $${poly([k, k * b + c])} = ${right}$, so $${k}x = ${k * x}$ and $x = ${x}$.`,
                        m`Erst ausmultiplizieren: $${poly([k, k * b + c])} = ${right}$, also $${k}x = ${k * x}$ und $x = ${x}$.`,
                    ),
                };
            }),
            gen("fraction-solution", rng => {
                const a = rng.int(2, 9);
                let r = rng.int(-20, 20);
                while (r % a === 0) r = rng.int(-20, 20);
                const b = rng.int(-9, 9);
                return {
                    kind: "set",
                    prompt: L(
                        m`Solve $${poly([a, b])} = ${r + b}$. Give the solution as a fraction.`,
                        m`Löse $${poly([a, b])} = ${r + b}$. Gib die Lösung als Bruch an.`,
                    ),
                    answer: [fracInput(r, a)],
                    variable: "x",
                    form: "fraction",
                    explain: L(m`$${a}x = ${r}$, $x = ${fracTex(r, a)}$`, m`$${a}x = ${r}$, $x = ${fracTex(r, a)}$`),
                };
            }),
            gen("special", rng => {
                const a = rng.int(2, 6);
                const b = rng.int(-9, 9);
                const none = rng.bool();
                const x0 = rng.int(-6, 6);
                const c = none ? a : a + rng.pick([-1, 1, 2, 3]);
                const d = none ? b + rng.nonzero(-5, 5) : a * x0 + b - c * x0;
                return {
                    kind: "set",
                    prompt: L(
                        m`Solve $${a}(x + 1)${plus(b - a)} = ${poly([c, d])}$. If there is no solution, tick “no solution”.`,
                        m`Löse $${a}(x + 1)${plus(b - a)} = ${poly([c, d])}$. Gibt es keine Lösung, kreuze „keine Lösung“ an.`,
                    ),
                    answer: none ? [] : [x0],
                    variable: "x",
                    explain: none
                        ? L(
                              m`Left side: $${poly([a, b])}$. Both sides have $${a}x$; what is left, $${b} = ${d}$, is false: no solution.`,
                              m`Linke Seite: $${poly([a, b])}$. Beide Seiten haben $${a}x$; übrig bleibt $${b} = ${d}$, und das ist falsch: keine Lösung.`,
                          )
                        : L(
                              m`Left side: $${poly([a, b])}$, so $${mono(a - c, "x")} = ${d - b}$ and $x = ${x0}$.`,
                              m`Linke Seite: $${poly([a, b])}$, also $${mono(a - c, "x")} = ${d - b}$ und $x = ${x0}$.`,
                          ),
                };
            }),
        ],
    },
    {
        id: "inequalities",
        title: L("Inequalities", "Ungleichungen"),
        summary: L(
            "Like equations, with one twist: multiplying by a negative number flips the sign.",
            "Wie Gleichungen, mit einer Besonderheit: Mal eine negative Zahl dreht das Zeichen um.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "An inequality like $2x + 3 < 11$ has many solutions: all $x < 4$. Solve it like an equation, but when you **multiply or divide by a negative number**, turn the sign around.",
                    "Eine Ungleichung wie $2x + 3 < 11$ hat viele Lösungen: alle $x < 4$. Löse sie wie eine Gleichung, aber wenn du **mit einer negativen Zahl malnimmst oder durch sie teilst**, dreh das Zeichen um.",
                ),
            },
            { type: "math", tex: "-3x \\ge 12 \\;\\Big|\\; :(-3) \\quad\\Rightarrow\\quad x \\le -4" },
            {
                type: "figure",
                figure: {
                    view: [-8, 4, -1, 1],
                    grid: 0,
                    items: [
                        { kind: "segment", from: [-8, 0], to: [-4, 0], tone: "lime" },
                        { kind: "point", at: [-4, 0], tone: "lime", label: "-4" },
                    ],
                },
                caption: L(
                    "$x \\le -4$ on the number line: a filled dot, because $-4$ belongs to it.",
                    "$x \\le -4$ auf der Zahlengeraden: ein voller Punkt, weil $-4$ dazugehört.",
                ),
            },
        ],
        tasks: [
            gen("positive", rng => {
                const a = rng.int(2, 7);
                const x = rng.int(-6, 8);
                const b = rng.int(-10, 10);
                const sign = rng.pick(["<", ">", "\\le", "\\ge"]);
                const flip: Record<string, string> = { "<": ">", ">": "<", "\\le": "\\ge", "\\ge": "\\le" };
                return {
                    kind: "choice",
                    prompt: L(
                        m`Solve $${poly([a, b])} ${sign} ${a * x + b}$.`,
                        m`Löse $${poly([a, b])} ${sign} ${a * x + b}$.`,
                    ),
                    options: choices(rng, `$x ${sign} ${x}$`, [
                        `$x ${flip[sign]} ${x}$`,
                        `$x ${sign} ${x + 1}$`,
                        `$x ${sign} ${-x === x ? x - 2 : -x}$`,
                    ]),
                    explain: L(
                        m`$${a}x ${sign} ${a * x}$, divide by $${a} > 0$: $x ${sign} ${x}$.`,
                        m`$${a}x ${sign} ${a * x}$, durch $${a} > 0$ teilen: $x ${sign} ${x}$.`,
                    ),
                };
            }),
            gen("negative", rng => {
                const a = rng.int(2, 6);
                const x = rng.int(-6, 6);
                const b = rng.nonzero(-10, 10);
                const sign = rng.pick(["<", ">"]);
                const flipped = sign === "<" ? ">" : "<";
                return {
                    kind: "choice",
                    prompt: L(
                        m`Solve $${b} - ${a}x ${sign} ${b - a * x}$.`,
                        m`Löse $${b} - ${a}x ${sign} ${b - a * x}$.`,
                    ),
                    options: choices(rng, `$x ${flipped} ${x}$`, [
                        {
                            label: `$x ${sign} ${x}$`,
                            why: L(
                                "Dividing by a negative number flips the inequality sign.",
                                "Beim Teilen durch eine negative Zahl dreht sich das Zeichen um.",
                            ),
                        },
                        `$x ${flipped} ${-x === x ? x + 3 : -x}$`,
                        `$x ${sign} ${-x === x ? x + 3 : -x}$`,
                    ]),
                    explain: L(
                        m`$-${a}x ${sign} ${-a * x}$, divide by $-${a}$ and flip: $x ${flipped} ${x}$.`,
                        m`$-${a}x ${sign} ${-a * x}$, durch $-${a}$ teilen und umdrehen: $x ${flipped} ${x}$.`,
                    ),
                };
            }),
            gen("largest-integer", rng => {
                const a = rng.int(2, 7);
                const r = rng.int(-20, 30);
                const b = rng.int(-9, 9);
                const largest = Math.ceil(r / a) - 1;
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the largest integer $x$ with $${poly([a, b])} < ${r + b}$?`,
                        m`Welches ist die größte ganze Zahl $x$ mit $${poly([a, b])} < ${r + b}$?`,
                    ),
                    fields: [{ label: "$x =$", answer: largest, form: "integer" }],
                    explain: L(
                        m`$x < ${fracTex(r, a)}${Number.isInteger(r / a) ? "" : ` \\approx ${num(Math.round((r / a) * 100) / 100)}`}$, so the largest integer is $${largest}$.`,
                        m`$x < ${fracTex(r, a)}${Number.isInteger(r / a) ? "" : ` \\approx ${num(Math.round((r / a) * 100) / 100)}`}$, also ist die größte ganze Zahl $${largest}$.`,
                    ),
                };
            }),
            gen("check", rng => {
                const x = rng.int(-5, 5);
                const a = rng.nonzero(-4, 4);
                const b = rng.int(-6, 6);
                const value = a * x + b;
                const holds = value > 0;
                return {
                    kind: "choice",
                    prompt: L(
                        m`Is $x = ${x}$ a solution of $${poly([a, b])} > 0$?`,
                        m`Ist $x = ${x}$ eine Lösung von $${poly([a, b])} > 0$?`,
                    ),
                    options: [
                        holds ? { label: L("yes", "ja"), correct: true as const } : { label: L("yes", "ja") },
                        holds ? { label: L("no", "nein") } : { label: L("no", "nein"), correct: true as const },
                    ],
                    explain: holds
                        ? L(
                              m`$${num(a)} \\cdot ${paren(x)}${plus(b)} = ${value}$, which is greater than 0.`,
                              m`$${num(a)} \\cdot ${paren(x)}${plus(b)} = ${value}$, das ist größer als 0.`,
                          )
                        : L(
                              m`$${num(a)} \\cdot ${paren(x)}${plus(b)} = ${value}$, which is not greater than 0.`,
                              m`$${num(a)} \\cdot ${paren(x)}${plus(b)} = ${value}$, das ist nicht größer als 0.`,
                          ),
                };
            }),
        ],
    },
    {
        id: "linear-systems",
        title: L("Systems of linear equations", "Lineare Gleichungssysteme"),
        summary: L(
            "Two equations, two unknowns: substitution, elimination and the intersection of lines.",
            "Zwei Gleichungen, zwei Unbekannte: Einsetzen, Addieren und der Schnittpunkt zweier Geraden.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Each linear equation in $x$ and $y$ is a line. The solution of the system is the point on **both** lines: their intersection.",
                    "Jede lineare Gleichung in $x$ und $y$ ist eine Gerade. Die Lösung des Systems ist der Punkt auf **beiden** Geraden: ihr Schnittpunkt.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-2, 6, -2, 6],
                    items: [
                        { kind: "fn", expr: "x + 1", tone: "cyan", label: "y = x + 1" },
                        { kind: "fn", expr: "-2x + 7", tone: "lime", label: "y = -2x + 7" },
                        { kind: "point", at: [2, 3], tone: "coral", label: "S(2|3)" },
                    ],
                },
            },
            {
                type: "example",
                title: L("Elimination: $x + y = 5$ and $x - y = 1$", "Additionsverfahren: $x + y = 5$ und $x - y = 1$"),
                steps: [
                    L("Add both: $2x = 6$, so $x = 3$.", "Beide addieren: $2x = 6$, also $x = 3$."),
                    L("Into the first: $3 + y = 5$, $y = 2$.", "In die erste: $3 + y = 5$, $y = 2$."),
                ],
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "Parallel lines never meet (no solution); identical lines meet everywhere (infinitely many).",
                    "Parallele Geraden schneiden sich nie (keine Lösung); identische Geraden überall (unendlich viele).",
                ),
            },
        ],
        tasks: [
            gen("elimination", rng => {
                const x = rng.int(-6, 6);
                const y = rng.int(-6, 6);
                const [a, b, c, d] = [rng.nonzero(-4, 4), rng.nonzero(-4, 4), rng.nonzero(-4, 4), rng.nonzero(-4, 4)];
                const det = a * d - b * c;
                const [cc, dd] = det === 0 ? [c, d + (d > 0 ? 1 : -1)] : [c, d];
                return {
                    kind: "number",
                    prompt: L(
                        m`Solve the system: $\\begin{cases} ${mono(a, "x")} ${signedMono(b, "y")} = ${a * x + b * y} \\\\ ${mono(cc, "x")} ${signedMono(dd, "y")} = ${cc * x + dd * y} \\end{cases}$`,
                        m`Löse das Gleichungssystem: $\\begin{cases} ${mono(a, "x")} ${signedMono(b, "y")} = ${a * x + b * y} \\\\ ${mono(cc, "x")} ${signedMono(dd, "y")} = ${cc * x + dd * y} \\end{cases}$`,
                    ),
                    fields: [
                        { label: "$x =$", answer: x },
                        { label: "$y =$", answer: y },
                    ],
                    explain: L(
                        m`$x = ${x}$, $y = ${y}$. Check: $${num(a)} \\cdot ${paren(x)} + ${paren(b)} \\cdot ${paren(y)} = ${a * x + b * y}$ ✓`,
                        m`$x = ${x}$, $y = ${y}$. Probe: $${num(a)} \\cdot ${paren(x)} + ${paren(b)} \\cdot ${paren(y)} = ${a * x + b * y}$ ✓`,
                    ),
                };
            }),
            gen("substitution", rng => {
                const x = rng.int(-5, 5);
                const slope = rng.nonzero(-3, 3);
                const n = rng.int(-5, 5);
                const y = slope * x + n;
                const a = rng.nonzero(-3, 4);
                const b = rng.nonzero(-3, 3);
                // The second equation must still fix x once y is put in, and must keep its x.
                const aa = a + b * slope !== 0 ? a : a + 1 !== 0 ? a + 1 : a - 1;
                return {
                    kind: "number",
                    prompt: L(
                        m`Solve: $y = ${poly([slope, n])}$ and $${mono(aa, "x")} ${signedMono(b, "y")} = ${aa * x + b * y}$.`,
                        m`Löse: $y = ${poly([slope, n])}$ und $${mono(aa, "x")} ${signedMono(b, "y")} = ${aa * x + b * y}$.`,
                    ),
                    fields: [
                        { label: "$x =$", answer: x },
                        { label: "$y =$", answer: y },
                    ],
                    hint: L("Put the first equation into the second.", "Setze die erste Gleichung in die zweite ein."),
                    explain: L(
                        m`$${mono(aa, "x")} ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}(${poly([slope, n])}) = ${aa * x + b * y}$ gives $x = ${x}$, then $y = ${poly(
                            [slope, n],
                        )
                            .replace("x", ` \\cdot ${paren(x)}`)
                            .replace(/^(-?) \\cdot /, "$1")} = ${y}$.`,
                        m`$${mono(aa, "x")} ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}(${poly([slope, n])}) = ${aa * x + b * y}$ ergibt $x = ${x}$, dann $y = ${poly(
                            [slope, n],
                        )
                            .replace("x", ` \\cdot ${paren(x)}`)
                            .replace(/^(-?) \\cdot /, "$1")} = ${y}$.`,
                    ),
                };
            }),
            gen("intersection", rng => {
                const x = rng.int(-3, 3);
                const y = rng.int(-3, 3);
                const m1 = rng.pick([-2, -1, 1, 2, 0.5]);
                let m2 = rng.pick([-2, -1, 1, 2, -0.5]);
                while (m2 === m1) m2 = rng.pick([-2, -1, 1, 2, -0.5]);
                const n1 = y - m1 * x;
                const n2 = y - m2 * x;
                return {
                    kind: "points",
                    prompt: L(
                        m`Where do the lines $y = ${poly([m1, n1])}$ and $y = ${poly([m2, n2])}$ meet? Place the intersection point.`,
                        m`Wo schneiden sich die Geraden $y = ${poly([m1, n1])}$ und $y = ${poly([m2, n2])}$? Setze den Schnittpunkt.`,
                    ),
                    view: [-5, 5, -5, 5],
                    items: [
                        { kind: "fn", expr: `${m1}*x + ${n1}`, tone: "cyan" },
                        { kind: "fn", expr: `${m2}*x + ${n2}`, tone: "lime" },
                    ],
                    answer: [[x, y]],
                    explain: L(
                        m`$${poly([m1, n1])} = ${poly([m2, n2])}$ gives $x = ${x}$, $y = ${y}$.`,
                        m`$${poly([m1, n1])} = ${poly([m2, n2])}$ ergibt $x = ${x}$, $y = ${y}$.`,
                    ),
                };
            }),
            gen("word", rng => {
                const adult = rng.int(6, 14);
                const child = rng.int(2, adult - 2);
                const a = rng.int(2, 9);
                const c = rng.int(2, 9);
                return {
                    kind: "number",
                    prompt: L(
                        m`${a + c} people visit a museum and pay ${a * adult + c * child} € in total. A ticket costs ${adult} € for adults and ${child} € for children. How many adults ($x$) and children ($y$) are there?`,
                        m`${a + c} Personen besuchen ein Museum und zahlen zusammen ${a * adult + c * child} €. Eine Karte kostet ${adult} € für Erwachsene und ${child} € für Kinder. Wie viele Erwachsene ($x$) und Kinder ($y$) sind es?`,
                    ),
                    fields: [
                        { label: "$x =$", answer: a, form: "integer" },
                        { label: "$y =$", answer: c, form: "integer" },
                    ],
                    hint: L(
                        m`$x + y = ${a + c}$ and $${adult}x + ${child}y = ${a * adult + c * child}$`,
                        m`$x + y = ${a + c}$ und $${adult}x + ${child}y = ${a * adult + c * child}$`,
                    ),
                    explain: L(
                        m`From $x + y = ${a + c}$: $y = ${a + c} - x$. Put into the second equation: $${adult}x + ${child}(${a + c} - x) = ${a * adult + c * child}$, so $${adult - child}x = ${a * (adult - child)}$. That gives $x = ${a}$ adults and $y = ${c}$ children.`,
                        m`Aus $x + y = ${a + c}$ folgt $y = ${a + c} - x$. In die zweite Gleichung eingesetzt: $${adult}x + ${child}(${a + c} - x) = ${a * adult + c * child}$, also $${adult - child}x = ${a * (adult - child)}$. Das ergibt $x = ${a}$ Erwachsene und $y = ${c}$ Kinder.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "quadratic-equations",
        title: L("Quadratic equations", "Quadratische Gleichungen"),
        summary: L(
            "Factoring, the pq formula and the quadratic formula; zero, one or two solutions.",
            "Faktorisieren, pq-Formel und Mitternachtsformel; null, eine oder zwei Lösungen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A product is zero when one factor is zero: $(x - 2)(x + 5) = 0$ gives $x = 2$ or $x = -5$. For $x^2 + px + q = 0$ use the **pq formula**, for $ax^2 + bx + c = 0$ the **quadratic formula**:",
                    "Ein Produkt ist null, wenn ein Faktor null ist: $(x - 2)(x + 5) = 0$ ergibt $x = 2$ oder $x = -5$. Für $x^2 + px + q = 0$ nimmst du die **pq-Formel**, für $ax^2 + bx + c = 0$ die **Mitternachtsformel**:",
                ),
            },
            {
                type: "math",
                tex: [
                    "x_{1,2} = -\\frac{p}{2} \\pm \\sqrt{\\left(\\frac{p}{2}\\right)^2 - q}",
                    "x_{1,2} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}",
                ],
            },
            {
                type: "text",
                text: L(
                    "The **discriminant** $D = b^2 - 4ac$ decides: $D > 0$ two solutions, $D = 0$ one, $D < 0$ none.",
                    "Die **Diskriminante** $D = b^2 - 4ac$ entscheidet: $D > 0$ zwei Lösungen, $D = 0$ eine, $D < 0$ keine.",
                ),
            },
            {
                type: "explore",
                expr: "x^2 + p*x + q",
                sliders: [
                    { name: "p", min: -6, max: 6, step: 1, value: -2 },
                    { name: "q", min: -6, max: 6, step: 1, value: -3 },
                ],
                view: [-7, 7, -8, 8],
                caption: L(
                    "The solutions are where the parabola crosses the x-axis. Push q up until it only touches, then lifts off.",
                    "Die Lösungen sind die Stellen, an denen die Parabel die x-Achse schneidet. Schieb q hoch, bis sie nur berührt und dann abhebt.",
                ),
            },
        ],
        tasks: [
            gen("product", rng => {
                const a = rng.int(-9, 9);
                let b = rng.int(-9, 9);
                while (b === a) b = rng.int(-9, 9);
                const product =
                    a === 0
                        ? `x(${shift("x", -b)})`
                        : b === 0
                          ? `x(${shift("x", -a)})`
                          : `(${shift("x", -a)})(${shift("x", -b)})`;
                return {
                    kind: "set",
                    prompt: L(m`Solve $${product} = 0$.`, m`Löse $${product} = 0$.`),
                    answer: [a, b],
                    variable: "x",
                    explain: L(
                        m`A factor is zero: $x = ${a}$ or $x = ${b}$.`,
                        m`Ein Faktor ist null: $x = ${a}$ oder $x = ${b}$.`,
                    ),
                };
            }),
            gen("pq", rng => {
                const a = rng.int(-8, 8);
                let b = rng.int(-8, 8);
                while (b === a) b = rng.int(-8, 8);
                const p = -(a + b);
                const q = a * b;
                return {
                    kind: "set",
                    prompt: L(m`Solve $${poly([1, p, q])} = 0$.`, m`Löse $${poly([1, p, q])} = 0$.`),
                    answer: [a, b],
                    variable: "x",
                    explain: L(
                        m`$p = ${p}$, $q = ${q}$: $x = -\\frac{p}{2} \\pm \\sqrt{\\left(\\frac{p}{2}\\right)^2 - q} = ${num(-p / 2)} \\pm \\sqrt{${num((p / 2) ** 2)}${plus(-q)}} = ${num(-p / 2)} \\pm ${num(Math.abs(a - b) / 2)}$, so $x = ${Math.max(a, b)}$ or $x = ${Math.min(a, b)}$.`,
                        m`$p = ${p}$, $q = ${q}$: $x = -\\frac{p}{2} \\pm \\sqrt{\\left(\\frac{p}{2}\\right)^2 - q} = ${num(-p / 2)} \\pm \\sqrt{${num((p / 2) ** 2)}${plus(-q)}} = ${num(-p / 2)} \\pm ${num(Math.abs(a - b) / 2)}$, also $x = ${Math.max(a, b)}$ oder $x = ${Math.min(a, b)}$.`,
                    ),
                };
            }),
            gen("abc-irrational", rng => {
                for (;;) {
                    const a = rng.pick([1, 2, 3, -1, -2]);
                    const b = rng.int(-8, 8);
                    const c = rng.int(-8, 8);
                    const d = b * b - 4 * a * c;
                    const root = Math.sqrt(d);
                    if (d <= 0 || Number.isInteger(root)) continue;
                    const x1 = `(${-b} + sqrt(${d}))/(${2 * a})`;
                    const x2 = `(${-b} - sqrt(${d}))/(${2 * a})`;
                    return {
                        kind: "set",
                        prompt: L(
                            m`Solve $${poly([a, b, c])} = 0$ exactly (with roots, like (1+sqrt(5))/2).`,
                            m`Löse $${poly([a, b, c])} = 0$ exakt (mit Wurzeln, etwa (1+sqrt(5))/2).`,
                        ),
                        answer: [x1, x2],
                        variable: "x",
                        explain: L(
                            m`$D = ${paren(b)}^2 - 4 \\cdot ${paren(a)} \\cdot ${paren(c)} = ${d}$, $x_{1,2} = \\frac{${-b} \\pm \\sqrt{${d}}}{${2 * a}}$`,
                            m`$D = ${paren(b)}^2 - 4 \\cdot ${paren(a)} \\cdot ${paren(c)} = ${d}$, $x_{1,2} = \\frac{${-b} \\pm \\sqrt{${d}}}{${2 * a}}$`,
                        ),
                    };
                }
            }),
            gen("count", rng => {
                const kind = rng.pick([0, 1, 2]);
                const a = rng.pick([1, 2, -1]);
                const h = rng.int(-4, 4);
                const k = kind === 1 ? 0 : (kind === 2 ? -1 : 1) * a * rng.int(1, 9);
                const coefficients = [a, -2 * a * h, a * h * h + k];
                const d = coefficients[1]! ** 2 - 4 * coefficients[0]! * coefficients[2]!;
                const labels = [
                    L("none", "keine", "number of solutions"),
                    L("exactly one", "genau eine", "number of solutions"),
                    L("two", "zwei", "number of solutions"),
                ];
                return {
                    kind: "choice",
                    prompt: L(
                        m`How many solutions does $${poly(coefficients)} = 0$ have?`,
                        m`Wie viele Lösungen hat $${poly(coefficients)} = 0$?`,
                    ),
                    options: labels.map((label, index) =>
                        index === kind ? { label, correct: true as const } : { label },
                    ),
                    explain:
                        d > 0
                            ? L(
                                  m`Discriminant $D = b^2 - 4ac = ${d} > 0$: two solutions.`,
                                  m`Diskriminante $D = b^2 - 4ac = ${d} > 0$: zwei Lösungen.`,
                              )
                            : d === 0
                              ? L(
                                    "Discriminant $D = b^2 - 4ac = 0$: exactly one solution.",
                                    "Diskriminante $D = b^2 - 4ac = 0$: genau eine Lösung.",
                                )
                              : L(
                                    m`Discriminant $D = b^2 - 4ac = ${d} < 0$: no solution.`,
                                    m`Diskriminante $D = b^2 - 4ac = ${d} < 0$: keine Lösung.`,
                                ),
                };
            }),
            gen("pure", rng => {
                const r = rng.int(1, 12);
                const a = rng.int(1, 4);
                return {
                    kind: "set",
                    prompt: L(
                        m`Solve $${mono(a, "x^2")} = ${a * r * r}$.`,
                        m`Löse $${mono(a, "x^2")} = ${a * r * r}$.`,
                    ),
                    answer: [r, -r],
                    variable: "x",
                    explain: L(
                        m`$x^2 = ${r * r}$, so $x = ${r}$ or $x = -${r}$. Don't forget the negative root.`,
                        m`$x^2 = ${r * r}$, also $x = ${r}$ oder $x = -${r}$. Die negative Lösung nicht vergessen.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "powers-roots",
        title: L("Power and root laws", "Potenz- und Wurzelgesetze"),
        summary: L(
            "Same base, same exponent, negative and fractional exponents, scientific notation.",
            "Gleiche Basis, gleicher Exponent, negative und gebrochene Exponenten, wissenschaftliche Schreibweise.",
        ),
        lesson: [
            {
                type: "math",
                tex: [
                    "a^m \\cdot a^n = a^{m+n} \\qquad \\frac{a^m}{a^n} = a^{m-n} \\qquad (a^m)^n = a^{mn}",
                    "a^{-n} = \\frac{1}{a^n} \\qquad a^0 = 1 \\qquad a^{\\frac{1}{n}} = \\sqrt[n]{a}",
                    "\\sqrt{a \\cdot b} = \\sqrt{a} \\cdot \\sqrt{b}",
                ],
            },
            {
                type: "text",
                text: L(
                    "Partial roots: pull out the largest square factor. $\\sqrt{72} = \\sqrt{36 \\cdot 2} = 6\\sqrt{2}$.",
                    "Teilweise Wurzelziehen: den größten Quadratfaktor herausziehen. $\\sqrt{72} = \\sqrt{36 \\cdot 2} = 6\\sqrt{2}$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "**Scientific notation** writes a number as $a \\cdot 10^n$ with $1 \\le a < 10$: $0.00042 = 4.2 \\cdot 10^{-4}$. Type it as `4.2*10^-4` or `4.2e-4`.",
                    "Die **wissenschaftliche Schreibweise** schreibt eine Zahl als $a \\cdot 10^n$ mit $1 \\le a < 10$: $0.00042 = 4.2 \\cdot 10^{-4}$. Tippe das als `4.2*10^-4` oder `4.2e-4`.",
                ),
            },
        ],
        tasks: [
            gen("product", rng => {
                const power = rng.int(2, 9);
                const n = rng.nonzero(-4, 9, [1]);
                const k = rng.int(2, 5);
                const total = power + n - k;
                return {
                    kind: "number",
                    prompt: L(
                        m`Simplify $\\frac{x^{${power}} \\cdot x^{${n}}}{x^{${k}}} = x^{?}$. Enter the exponent.`,
                        m`Vereinfache $\\frac{x^{${power}} \\cdot x^{${n}}}{x^{${k}}} = x^{?}$. Gib den Exponenten an.`,
                    ),
                    fields: [{ label: "$? =$", answer: total, form: "integer" }],
                    explain: L(
                        m`Multiplying adds the exponents, dividing subtracts them: $${power} + ${paren(n)} - ${k} = ${total}$`,
                        m`Beim Multiplizieren werden die Exponenten addiert, beim Dividieren subtrahiert: $${power} + ${paren(n)} - ${k} = ${total}$`,
                    ),
                };
            }),
            gen("power-of-power", rng => {
                const a = rng.int(2, 4);
                const inner = rng.int(2, 4);
                const n = rng.int(2, 3);
                return {
                    kind: "expr",
                    prompt: L(m`Simplify $(${a}x^{${inner}})^{${n}}$.`, m`Vereinfache $(${a}x^{${inner}})^{${n}}$.`),
                    answer: `${a ** n}*x^${inner * n}`,
                    shape: "collected",
                    explain: L(
                        m`$${a}^{${n}} \\cdot x^{${inner} \\cdot ${n}} = ${a ** n}x^{${inner * n}}$`,
                        m`$${a}^{${n}} \\cdot x^{${inner} \\cdot ${n}} = ${a ** n}x^{${inner * n}}$`,
                    ),
                };
            }),
            gen("partial-root", rng => {
                const outer = rng.int(2, 9);
                const inner = rng.pick([2, 3, 5, 6, 7]);
                return {
                    kind: "number",
                    prompt: L(
                        m`Simplify $\\sqrt{${outer * outer * inner}}$ to the form $a\\sqrt{b}$. Type it like 3sqrt(2).`,
                        m`Vereinfache $\\sqrt{${outer * outer * inner}}$ zur Form $a\\sqrt{b}$. Tippe es wie 3sqrt(2).`,
                    ),
                    fields: [{ answer: `${outer}*sqrt(${inner})`, form: "exact", simplest: true }],
                    explain: L(
                        m`$\\sqrt{${outer * outer} \\cdot ${inner}} = ${outer}\\sqrt{${inner}}$`,
                        m`$\\sqrt{${outer * outer} \\cdot ${inner}} = ${outer}\\sqrt{${inner}}$`,
                    ),
                };
            }),
            gen("negative-exponent", rng => {
                const base = rng.int(2, 5);
                const n = rng.int(1, 3);
                return {
                    kind: "number",
                    prompt: L(
                        m`What is $${base}^{-${n}}$? Enter a fraction.`,
                        m`Was ist $${base}^{-${n}}$? Gib einen Bruch an.`,
                    ),
                    fields: [{ answer: `1/${base ** n}`, form: "fraction" }],
                    explain: L(
                        m`$${base}^{-${n}} = \\frac{1}{${base}${n === 1 ? "" : `^{${n}}`}}${n === 1 ? "" : ` = \\frac{1}{${base ** n}}`}$`,
                        m`$${base}^{-${n}} = \\frac{1}{${base}${n === 1 ? "" : `^{${n}}`}}${n === 1 ? "" : ` = \\frac{1}{${base ** n}}`}$`,
                    ),
                };
            }),
            gen("fractional-exponent", rng => {
                const root = rng.int(2, 5);
                const n = rng.pick([2, 3]);
                const drawn = rng.pick([1, 2]);
                // Not 2/2: that exponent is just 1.
                const top = drawn === n ? 3 : drawn;
                const base = root ** n;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $${base}^{\\frac{${top}}{${n}}}$.`,
                        m`Berechne $${base}^{\\frac{${top}}{${n}}}$.`,
                    ),
                    fields: [{ answer: root ** top, form: "integer" }],
                    explain:
                        top === 1
                            ? L(
                                  m`The denominator is the root: $\\sqrt${n === 2 ? "" : `[${n}]`}{${base}} = ${root}$.`,
                                  m`Der Nenner ist die Wurzel: $\\sqrt${n === 2 ? "" : `[${n}]`}{${base}} = ${root}$.`,
                              )
                            : L(
                                  m`The denominator is the root: $\\sqrt${n === 2 ? "" : `[${n}]`}{${base}} = ${root}$; the numerator is the power: $${root}^{${top}} = ${root ** top}$.`,
                                  m`Der Nenner ist die Wurzel: $\\sqrt${n === 2 ? "" : `[${n}]`}{${base}} = ${root}$; der Zähler ist die Potenz: $${root}^{${top}} = ${root ** top}$.`,
                              ),
                };
            }),
            gen("scientific", rng => {
                const mantissa = rng.int(11, 99) / 10;
                const exponent = rng.pick([-6, -5, -4, -3, 4, 5, 6, 7]);
                const value = mantissa * 10 ** exponent;
                const plain = exponent < 0 ? value.toFixed(-exponent + 1) : String(Math.round(value));
                return {
                    kind: "number",
                    prompt: L(
                        m`Write $${exponent > 0 ? grouped(Math.round(value)) : plain}$ in scientific notation. Enter the exponent $n$ in $${num(mantissa)} \\cdot 10^n$.`,
                        m`Schreibe $${exponent > 0 ? grouped(Math.round(value)) : plain}$ in wissenschaftlicher Schreibweise. Gib den Exponenten $n$ in $${num(mantissa)} \\cdot 10^n$ an.`,
                    ),
                    fields: [{ label: "$n =$", answer: exponent, form: "integer" }],
                    explain:
                        exponent > 0
                            ? L(
                                  m`The decimal point moves ${exponent} places left: $${num(mantissa)} \\cdot 10^{${exponent}}$.`,
                                  m`Das Komma wandert ${exponent} Stellen nach links: $${num(mantissa)} \\cdot 10^{${exponent}}$.`,
                              )
                            : L(
                                  m`The decimal point moves ${-exponent} places right: $${num(mantissa)} \\cdot 10^{${exponent}}$.`,
                                  m`Das Komma wandert ${-exponent} Stellen nach rechts: $${num(mantissa)} \\cdot 10^{${exponent}}$.`,
                              ),
                };
            }),
        ],
    },
    {
        id: "rearranging",
        title: L("Rearranging formulas", "Formeln umstellen"),
        summary: L(
            "Solve a formula for another letter: the same moves as with equations.",
            "Eine Formel nach einem anderen Buchstaben auflösen: dieselben Schritte wie bei Gleichungen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A formula is an equation with several letters. To solve it for one letter, treat the others like numbers and undo the operations in reverse order.",
                    "Eine Formel ist eine Gleichung mit mehreren Buchstaben. Um sie nach einem Buchstaben aufzulösen, behandelst du die anderen wie Zahlen und machst die Rechnungen in umgekehrter Reihenfolge rückgängig.",
                ),
            },
            {
                type: "example",
                title: L("Solve $A = \\frac{1}{2} g h$ for $h$", "Löse $A = \\frac{1}{2} g h$ nach $h$ auf"),
                steps: [
                    L("$\\cdot 2$: $2A = g h$", "$\\cdot 2$: $2A = g h$"),
                    L("$: g$: $h = \\frac{2A}{g}$", "$: g$: $h = \\frac{2A}{g}$"),
                ],
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "Type fractions with brackets: `2*A/g` or `(a+b)/2`. The check tries your formula with many numbers.",
                    "Tippe Brüche mit Klammern: `2*A/g` oder `(a+b)/2`. Die Prüfung testet deine Formel mit vielen Zahlen.",
                ),
            },
        ],
        tasks: [
            gen("triangle", () => ({
                kind: "expr",
                prompt: L("Solve $A = \\frac{1}{2} g h$ for $g$.", "Löse $A = \\frac{1}{2} g h$ nach $g$ auf."),
                answer: "2*A/h",
                vars: ["A", "h"],
                domain: { A: [1, 20], h: [1, 10] },
                label: "g =",
                explain: L("$g = \\frac{2A}{h}$", "$g = \\frac{2A}{h}$"),
            })),
            gen("speed", rng => {
                const target = rng.pick(["t", "s"] as const);
                return target === "t"
                    ? {
                          kind: "expr",
                          prompt: L("Solve $v = \\frac{s}{t}$ for $t$.", "Löse $v = \\frac{s}{t}$ nach $t$ auf."),
                          answer: "s/v",
                          vars: ["s", "v"],
                          domain: { s: [1, 100], v: [1, 30] },
                          label: "t =",
                          explain: L(
                              "$\\cdot t$: $vt = s$, $: v$: $t = \\frac{s}{v}$",
                              "$\\cdot t$: $vt = s$, $: v$: $t = \\frac{s}{v}$",
                          ),
                      }
                    : {
                          kind: "expr",
                          prompt: L("Solve $v = \\frac{s}{t}$ for $s$.", "Löse $v = \\frac{s}{t}$ nach $s$ auf."),
                          answer: "v*t",
                          vars: ["v", "t"],
                          domain: { v: [1, 30], t: [1, 10] },
                          label: "s =",
                          explain: L("$s = v \\cdot t$", "$s = v \\cdot t$"),
                      };
            }),
            gen("trapezoid", () => ({
                kind: "expr",
                prompt: L(
                    "Solve $A = \\frac{a + c}{2} \\cdot h$ for $a$.",
                    "Löse $A = \\frac{a + c}{2} \\cdot h$ nach $a$ auf.",
                ),
                answer: "2*A/h - c",
                vars: ["A", "c", "h"],
                domain: { A: [1, 50], c: [1, 10], h: [1, 10] },
                label: "a =",
                explain: L(
                    "$\\frac{2A}{h} = a + c$, so $a = \\frac{2A}{h} - c$.",
                    "$\\frac{2A}{h} = a + c$, also $a = \\frac{2A}{h} - c$.",
                ),
            })),
            gen("circle", () => ({
                kind: "expr",
                prompt: L(
                    "Solve $A = \\pi r^2$ for $r$ (with $r > 0$).",
                    "Löse $A = \\pi r^2$ nach $r$ auf (mit $r > 0$).",
                ),
                answer: "sqrt(A/pi)",
                vars: ["A"],
                domain: { A: [1, 100] },
                label: "r =",
                explain: L(
                    "$r^2 = \\frac{A}{\\pi}$, $r = \\sqrt{\\frac{A}{\\pi}}$",
                    "$r^2 = \\frac{A}{\\pi}$, $r = \\sqrt{\\frac{A}{\\pi}}$",
                ),
            })),
            gen("linear", rng => {
                const pick = rng.pick(["m", "b"] as const);
                return pick === "b"
                    ? {
                          kind: "expr",
                          prompt: L("Solve $y = mx + b$ for $b$.", "Löse $y = mx + b$ nach $b$ auf."),
                          answer: "y - m*x",
                          vars: ["y", "m", "x"],
                          label: "b =",
                          explain: L("$b = y - mx$", "$b = y - mx$"),
                      }
                    : {
                          kind: "expr",
                          prompt: L(
                              "Solve $y = mx + b$ for $m$ (with $x \\ne 0$).",
                              "Löse $y = mx + b$ nach $m$ auf (mit $x \\ne 0$).",
                          ),
                          answer: "(y - b)/x",
                          vars: ["y", "b", "x"],
                          domain: { y: [-5, 5], b: [-5, 5], x: [0.5, 5] },
                          label: "m =",
                          explain: L("$mx = y - b$, $m = \\frac{y - b}{x}$", "$mx = y - b$, $m = \\frac{y - b}{x}$"),
                      };
            }),
        ],
    },
];
