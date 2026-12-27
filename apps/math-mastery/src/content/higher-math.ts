import { choices, fracInput, fracTex, gen, L, m, num, paren, poly, round, same, signed } from "./build";
import type { Level, Localized } from "./types";

/** Course 10, first university year: logic, proofs, complex numbers, series, multivariable calculus, ODEs. */

function factorial(n: number): number {
    let result = 1;
    for (let i = 2; i <= n; i += 1) result *= i;
    return result;
}

const setTex = (values: readonly number[]) =>
    values.length === 0 ? "\\emptyset" : `\\{${[...values].sort((a, b) => a - b).join(", ")}\\}`;

/** a + bi in LaTeX. */
function complexTex(re: number, im: number): string {
    if (im === 0) return num(re);
    const imaginary = `${Math.abs(im) === 1 ? "" : num(Math.abs(im))}i`;
    if (re === 0) return `${im < 0 ? "-" : ""}${imaginary}`;
    return `${num(re)} ${im < 0 ? "-" : "+"} ${imaginary}`;
}

/** A coefficient in front of a term: 1 and -1 show only their sign. */
const lead = (value: number): string => (value === 1 ? "" : value === -1 ? "-" : num(value));

/** The same for a later term: "+ ", "- ", "+ 3", "- 3". */
const more = (value: number): string => (Math.abs(value) === 1 ? (value < 0 ? "- " : "+ ") : signed(value));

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

/** Signed terms joined into one sum: no "+ -" and no leading "+". */
function sum(terms: readonly { negative: boolean; body: string }[], space = " "): string {
    return terms
        .map((term, i) =>
            i === 0 ? `${term.negative ? "-" : ""}${term.body}` : `${term.negative ? "-" : "+"}${space}${term.body}`,
        )
        .join(" ");
}

/** The letters of a truth table, as the textbooks of each language write them. */
const T: Localized = { en: "t", de: "w", es: "v", fa: "د", hi: "T", "pt-BR": "v", tr: "d" };
const F: Localized = { en: "f", de: "f", es: "f", fa: "ن", hi: "F", "pt-BR": "f", tr: "y" };

export const HIGHER_MATH: readonly Level[] = [
    {
        id: "logic-sets",
        title: L("Logic and sets", "Logik und Mengen"),
        summary: L(
            "Statements, connectives, quantifiers and set operations.",
            "Aussagen, Junktoren, Quantoren und Mengenoperationen.",
        ),
        lesson: [
            {
                type: "table",
                head: ["$A$", "$B$", "$A \\land B$", "$A \\lor B$", "$A \\Rightarrow B$", "$A \\Leftrightarrow B$"],
                rows: ["tttttt", "tfftff", "ftfttf", "fffftt"].map(row => [...row].map(cell => (cell === "t" ? T : F))),
                caption: L(
                    m`Truth table (${T} = true, ${F} = false). An implication is only false when a true premise leads to a false conclusion.`,
                    m`Wahrheitstafel (${T} = wahr, ${F} = falsch). Eine Implikation ist nur falsch, wenn aus Wahrem Falsches folgt.`,
                ),
            },
            {
                type: "text",
                text: L(
                    "Read $\\neg A$ as “not A”, $A \\land B$ as “A and B”, $A \\lor B$ as “A or B (or both)”, $A \\Rightarrow B$ as “if A then B” and $A \\Leftrightarrow B$ as “A exactly when B”.",
                    "$\\neg A$ heißt „nicht A“, $A \\land B$ „A und B“, $A \\lor B$ „A oder B (oder beides)“, $A \\Rightarrow B$ „wenn A, dann B“ und $A \\Leftrightarrow B$ „A genau dann, wenn B“.",
                ),
            },
            {
                type: "math",
                tex: [
                    "A \\cap B = \\{x \\mid x \\in A \\land x \\in B\\} \\qquad A \\cup B = \\{x \\mid x \\in A \\lor x \\in B\\}",
                    "A \\setminus B = \\{x \\in A \\mid x \\notin B\\} \\qquad \\neg(A \\land B) \\iff \\neg A \\lor \\neg B",
                ],
            },
            {
                type: "text",
                text: L(
                    "$x \\in A$ means that $x$ is an element of $A$, and $|A|$ is the number of elements. Counting both sets counts the common part twice: $|A \\cup B| = |A| + |B| - |A \\cap B|$.",
                    "$x \\in A$ heißt, dass $x$ ein Element von $A$ ist, und $|A|$ ist die Anzahl der Elemente. Zählt man beide Mengen, zählt man den gemeinsamen Teil doppelt: $|A \\cup B| = |A| + |B| - |A \\cap B|$.",
                ),
            },
            {
                type: "text",
                text: L(
                    'Quantifiers: $\\forall$ "for all", $\\exists$ "there is". Negating swaps them: $\\neg(\\forall x: P(x)) \\iff \\exists x: \\neg P(x)$.',
                    "Quantoren: $\\forall$ „für alle“, $\\exists$ „es gibt“. Beim Verneinen tauschen sie: $\\neg(\\forall x: P(x)) \\iff \\exists x: \\neg P(x)$.",
                ),
            },
        ],
        tasks: [
            gen("intersection", rng => {
                const draw = () => [...new Set(Array.from({ length: 5 }, () => rng.int(1, 12)))];
                const op = rng.pick(["cap", "setminus"] as const);
                const combine = (a: number[], b: number[]) => a.filter(x => b.includes(x) === (op === "cap"));
                let [a, b] = [draw(), draw()];
                while (combine(a, b).length === 0) [a, b] = [draw(), draw()];
                const result = combine(a, b);
                return {
                    kind: "set",
                    prompt: L(
                        m`$A = ${setTex(a)}$, $B = ${setTex(b)}$. List the elements of $A ${op === "cap" ? "\\cap" : "\\setminus"} B$.`,
                        m`$A = ${setTex(a)}$, $B = ${setTex(b)}$. Gib die Elemente von $A ${op === "cap" ? "\\cap" : "\\setminus"} B$ an.`,
                    ),
                    answer: result,
                    variable: `A ${op === "cap" ? "\\cap" : "\\setminus"} B`,
                    explain:
                        op === "cap"
                            ? L(
                                  m`Everything that is in both sets: $A \\cap B = ${setTex(result)}$`,
                                  m`Alles, was in beiden Mengen liegt: $A \\cap B = ${setTex(result)}$`,
                              )
                            : L(
                                  m`Everything in $A$ that is not in $B$: $A \\setminus B = ${setTex(result)}$`,
                                  m`Alles aus $A$, was nicht in $B$ liegt: $A \\setminus B = ${setTex(result)}$`,
                              ),
                };
            }),
            gen("implication", rng => {
                const a = rng.bool();
                const b = rng.bool();
                const value = !a || b;
                const isTrue = L("true", "wahr", "truth value of a statement");
                const isFalse = L("false", "falsch", "truth value of a statement");
                return {
                    kind: "choice",
                    prompt: a
                        ? b
                            ? L(
                                  "$A$ is true, $B$ is true. What is $A \\Rightarrow B$?",
                                  "$A$ ist wahr, $B$ ist wahr. Was ist $A \\Rightarrow B$?",
                              )
                            : L(
                                  "$A$ is true, $B$ is false. What is $A \\Rightarrow B$?",
                                  "$A$ ist wahr, $B$ ist falsch. Was ist $A \\Rightarrow B$?",
                              )
                        : b
                          ? L(
                                "$A$ is false, $B$ is true. What is $A \\Rightarrow B$?",
                                "$A$ ist falsch, $B$ ist wahr. Was ist $A \\Rightarrow B$?",
                            )
                          : L(
                                "$A$ is false, $B$ is false. What is $A \\Rightarrow B$?",
                                "$A$ ist falsch, $B$ ist falsch. Was ist $A \\Rightarrow B$?",
                            ),
                    options: [
                        value ? { label: isTrue, correct: true as const } : { label: isTrue },
                        value ? { label: isFalse } : { label: isFalse, correct: true as const },
                    ],
                    explain: value
                        ? L(
                              "An implication is only false when the premise is true and the conclusion false.",
                              "Eine Implikation ist nur falsch, wenn die Voraussetzung wahr und die Folgerung falsch ist.",
                          )
                        : L(
                              "True premise, false conclusion: the implication is false.",
                              "Wahre Voraussetzung, falsche Folgerung: Die Implikation ist falsch.",
                          ),
                };
            }),
            gen("negation", rng => {
                const cases = [
                    {
                        s: "\\forall x \\in \\mathbb{R}: x^2 \\ge 0",
                        n: "\\exists x \\in \\mathbb{R}: x^2 < 0",
                        w: ["\\forall x \\in \\mathbb{R}: x^2 < 0", "\\exists x \\in \\mathbb{R}: x^2 \\ge 0"],
                    },
                    {
                        s: "\\exists n \\in \\mathbb{N}: n > 100",
                        n: "\\forall n \\in \\mathbb{N}: n \\le 100",
                        w: ["\\forall n \\in \\mathbb{N}: n < 100", "\\exists n \\in \\mathbb{N}: n \\le 100"],
                    },
                    {
                        s: "\\forall \\varepsilon > 0\\ \\exists N: |a_N| < \\varepsilon",
                        n: "\\exists \\varepsilon > 0\\ \\forall N: |a_N| \\ge \\varepsilon",
                        w: [
                            "\\forall \\varepsilon > 0\\ \\exists N: |a_N| \\ge \\varepsilon",
                            "\\exists \\varepsilon > 0\\ \\exists N: |a_N| \\ge \\varepsilon",
                        ],
                    },
                ];
                const c = rng.pick(cases);
                return {
                    kind: "choice",
                    prompt: L(
                        m`Which is the negation of $${c.s}$?`,
                        m`Welche Aussage ist die Verneinung von $${c.s}$?`,
                    ),
                    options: choices(
                        rng,
                        `$${c.n}$`,
                        c.w.map(w => `$${w}$`),
                    ),
                    explain: L(
                        "Swap every quantifier and negate the condition at the end.",
                        "Jeden Quantor tauschen und die Bedingung am Ende verneinen.",
                    ),
                };
            }),
            gen("union-count", rng => {
                const a = rng.int(10, 40);
                const b = rng.int(10, 40);
                const both = rng.int(1, Math.min(a, b) - 1);
                return {
                    kind: "number",
                    prompt: L(
                        m`$|A| = ${a}$, $|B| = ${b}$, $|A \\cap B| = ${both}$. How many elements does $A \\cup B$ have?`,
                        m`$|A| = ${a}$, $|B| = ${b}$, $|A \\cap B| = ${both}$. Wie viele Elemente hat $A \\cup B$?`,
                    ),
                    fields: [{ answer: a + b - both, form: "integer" }],
                    explain: L(
                        m`Inclusion-exclusion: $${a} + ${b} - ${both} = ${a + b - both}$`,
                        m`Inklusion-Exklusion: $${a} + ${b} - ${both} = ${a + b - both}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "proofs-induction",
        title: L("Proofs and induction", "Beweise und vollständige Induktion"),
        summary: L(
            "Direct proof, contradiction, and induction over the natural numbers.",
            "Direkter Beweis, Widerspruch und Induktion über die natürlichen Zahlen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "**Induction** proves a statement $A(n)$ for all $n \\ge n_0$ in two steps: the **base case** $A(n_0)$, and the **step** $A(n) \\Rightarrow A(n + 1)$. Like dominoes: the first falls, and each one knocks over the next.",
                    "Die **vollständige Induktion** beweist eine Aussage $A(n)$ für alle $n \\ge n_0$ in zwei Schritten: den **Induktionsanfang** $A(n_0)$ und den **Induktionsschritt** $A(n) \\Rightarrow A(n + 1)$. Wie Dominosteine: Der erste fällt, und jeder stößt den nächsten um.",
                ),
            },
            {
                type: "text",
                text: L(
                    "The sum sign is short for a long sum: $\\sum_{k=1}^{n} k = 1 + 2 + \\ldots + n$. A **direct proof** starts from what is given and argues step by step to the claim.",
                    "Das Summenzeichen kürzt eine lange Summe ab: $\\sum_{k=1}^{n} k = 1 + 2 + \\ldots + n$. Ein **direkter Beweis** geht vom Gegebenen aus und folgert Schritt für Schritt die Behauptung.",
                ),
            },
            {
                type: "example",
                title: L("$1 + 2 + \\ldots + n = \\frac{n(n + 1)}{2}$", "$1 + 2 + \\ldots + n = \\frac{n(n + 1)}{2}$"),
                steps: [
                    L(
                        "Base: $n = 1$: $1 = \\frac{1 \\cdot 2}{2}$ ✓",
                        "Anfang: $n = 1$: $1 = \\frac{1 \\cdot 2}{2}$ ✓",
                        "proof by induction",
                    ),
                    L(
                        "Step: $\\frac{n(n + 1)}{2} + (n + 1) = \\frac{(n + 1)(n + 2)}{2}$ ✓",
                        "Schritt: $\\frac{n(n + 1)}{2} + (n + 1) = \\frac{(n + 1)(n + 2)}{2}$ ✓",
                        "proof by induction",
                    ),
                ],
            },
            {
                type: "text",
                text: L(
                    "**Proof by contradiction**: assume the opposite and derive something false. Classic: $\\sqrt{2}$ is irrational, there are infinitely many primes.",
                    "**Widerspruchsbeweis**: das Gegenteil annehmen und etwas Falsches folgern. Klassiker: $\\sqrt{2}$ ist irrational, es gibt unendlich viele Primzahlen.",
                ),
            },
        ],
        tasks: [
            gen("gauss-sum", rng => {
                const n = rng.int(10, 200);
                return {
                    kind: "number",
                    prompt: L(m`Calculate $\\sum_{k=1}^{${n}} k$.`, m`Berechne $\\sum_{k=1}^{${n}} k$.`),
                    fields: [{ answer: (n * (n + 1)) / 2, form: "integer" }],
                    explain: L(
                        m`$\\frac{${n} \\cdot ${n + 1}}{2} = ${(n * (n + 1)) / 2}$`,
                        m`$\\frac{${n} \\cdot ${n + 1}}{2} = ${(n * (n + 1)) / 2}$`,
                    ),
                };
            }),
            gen("odd-sum", rng => {
                const n = rng.int(5, 50);
                return {
                    kind: "number",
                    prompt: L(
                        m`The sum of the first $n$ odd numbers is $n^2$ (provable by induction). What is $1 + 3 + 5 + \\ldots + ${2 * n - 1}$?`,
                        m`Die Summe der ersten $n$ ungeraden Zahlen ist $n^2$ (per Induktion beweisbar). Was ist $1 + 3 + 5 + \\ldots + ${2 * n - 1}$?`,
                    ),
                    fields: [{ answer: n * n, form: "integer" }],
                    explain: L(
                        m`Up to $${2 * n - 1}$ there are $${n}$ odd numbers: $${n}^2 = ${n * n}$`,
                        m`$${2 * n - 1}$ ist die ${n}. ungerade Zahl: $${n}^2 = ${n * n}$`,
                    ),
                };
            }),
            gen("step", rng => {
                const c = rng.pick([
                    {
                        claim: "\\sum_{k=1}^{n} 2^{k-1} = 2^n - 1",
                        right: "2^n - 1 + 2^n = 2^{n+1} - 1",
                        wrong: [
                            "2^n - 1 + 2^{n+1} = 2^{n+2} - 1",
                            "2^n - 1 + 1 = 2^n",
                            "(2^n - 1) \\cdot 2 = 2^{n+1} - 1",
                        ],
                    },
                    {
                        claim: "\\sum_{k=1}^{n} k^2 = \\frac{n(n+1)(2n+1)}{6}",
                        right: "\\frac{n(n+1)(2n+1)}{6} + (n+1)^2 = \\frac{(n+1)(n+2)(2n+3)}{6}",
                        wrong: [
                            "\\frac{n(n+1)(2n+1)}{6} + n^2 = \\frac{(n+1)(n+2)(2n+3)}{6}",
                            "\\frac{n(n+1)(2n+1)}{6} \\cdot (n+1) = \\frac{(n+1)(n+2)(2n+3)}{6}",
                        ],
                    },
                ]);
                return {
                    kind: "choice",
                    prompt: L(
                        m`Which line is the induction step for $${c.claim}$?`,
                        m`Welche Zeile ist der Induktionsschritt für $${c.claim}$?`,
                    ),
                    options: choices(
                        rng,
                        `$${c.right}$`,
                        c.wrong.map(w => `$${w}$`),
                    ),
                    explain: L(
                        "Take the formula for $n$ and add the next term, the one for $k = n + 1$.",
                        "Nimm die Formel für $n$ und addiere den nächsten Summanden, den für $k = n + 1$.",
                    ),
                };
            }),
            gen("method", rng => {
                const cases = [
                    { claim: L("$\\sqrt{2}$ is irrational", "$\\sqrt{2}$ ist irrational"), m: "c" },
                    {
                        claim: L(
                            "$(1 + x)^n \\ge 1 + nx$ for $x \\ge -1$ and every $n \\in \\mathbb{N}$ (Bernoulli)",
                            "$(1 + x)^n \\ge 1 + nx$ für $x \\ge -1$ und jedes $n \\in \\mathbb{N}$ (Bernoulli)",
                        ),
                        m: "i",
                    },
                    {
                        claim: L("the sum of two even numbers is even", "die Summe zweier gerader Zahlen ist gerade"),
                        m: "d",
                    },
                    { claim: L("there are infinitely many primes", "es gibt unendlich viele Primzahlen"), m: "c" },
                ];
                const c = rng.pick(cases);
                const methods = [
                    { label: L("direct proof", "direkter Beweis"), m: "d" },
                    { label: L("proof by contradiction", "Widerspruchsbeweis"), m: "c" },
                    { label: L("induction", "vollständige Induktion"), m: "i" },
                ];
                return {
                    kind: "choice",
                    prompt: L(
                        m`Which method is the classic choice to prove: ${c.claim}?`,
                        m`Welche Methode nimmt man klassisch, um zu beweisen: ${c.claim}?`,
                    ),
                    options: methods.map(x =>
                        x.m === c.m ? { label: x.label, correct: true as const } : { label: x.label },
                    ),
                    explain:
                        c.m === "c"
                            ? L(
                                  "Assume the opposite (a fraction p/q, finitely many primes) and reach a contradiction.",
                                  "Nimm das Gegenteil an (ein Bruch p/q, endlich viele Primzahlen) und führe es zum Widerspruch.",
                              )
                            : c.m === "i"
                              ? L(
                                    "A statement for all natural n: induction.",
                                    "Eine Aussage für alle natürlichen n: Induktion.",
                                )
                              : L("Write $2a + 2b = 2(a + b)$: done.", "Schreibe $2a + 2b = 2(a + b)$: fertig."),
                };
            }),
        ],
    },
    {
        id: "complex-numbers",
        title: L("Complex numbers", "Komplexe Zahlen"),
        summary: L(
            "i² = −1: arithmetic, the complex plane, polar form.",
            "i² = −1: Rechnen, die Gaußsche Zahlenebene, Polarform.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "With $i^2 = -1$, every quadratic equation has solutions. A complex number $z = a + bi$ is a point $(a \\mid b)$ in the plane: real part right, imaginary part up.",
                    "Mit $i^2 = -1$ hat jede quadratische Gleichung Lösungen. Eine komplexe Zahl $z = a + bi$ ist ein Punkt $(a \\mid b)$ in der Ebene: Realteil nach rechts, Imaginärteil nach oben.",
                ),
            },
            {
                type: "math",
                tex: [
                    "(a + bi)(c + di) = (ac - bd) + (ad + bc)i",
                    "|z| = \\sqrt{a^2 + b^2} \\qquad \\bar{z} = a - bi \\qquad z = r e^{i\\varphi}",
                ],
            },
            {
                type: "text",
                text: L(
                    "$\\bar{z}$ is the **conjugate** of $z$, and $|z|$ is its **modulus**, the distance from $0$. To divide, multiply top and bottom by the conjugate of the denominator.",
                    "$\\bar{z}$ ist die **Konjugierte** von $z$, und $|z|$ ist der **Betrag**, der Abstand von $0$. Zum Dividieren erweiterst du mit dem konjugierten Nenner.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-2, 5, -2, 4],
                    items: [
                        { kind: "vector", to: [3, 2], tone: "cyan", label: "3 + 2i" },
                        { kind: "vector", to: [3, -1], tone: "lime", label: "3 - i" },
                    ],
                },
                caption: L(
                    "In polar form, multiplying multiplies the lengths and adds the angles.",
                    "In Polarform werden beim Multiplizieren die Längen multipliziert und die Winkel addiert.",
                ),
            },
        ],
        tasks: [
            gen("multiply", rng => {
                const [a, b, c, d] = [rng.int(-5, 5), rng.nonzero(-5, 5), rng.int(-5, 5), rng.nonzero(-5, 5)];
                const re = a * c - b * d;
                const im = a * d + b * c;
                // Every product that is not zero, as in "6 + 4i - 3i - 2i^2".
                const expanded = sum(
                    [
                        { value: a * c, unit: "" },
                        { value: a * d, unit: "i" },
                        { value: b * c, unit: "i" },
                        { value: b * d, unit: "i^2" },
                    ]
                        .filter(part => part.value !== 0)
                        .map(part => ({
                            negative: part.value < 0,
                            body: `${Math.abs(part.value) === 1 && part.unit ? "" : Math.abs(part.value)}${part.unit}`,
                        })),
                );
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $(${complexTex(a, b)})(${complexTex(c, d)})$.`,
                        m`Berechne $(${complexTex(a, b)})(${complexTex(c, d)})$.`,
                    ),
                    fields: [
                        { label: "$\\operatorname{Re} =$", answer: re, form: "integer" },
                        { label: "$\\operatorname{Im} =$", answer: im, form: "integer" },
                    ],
                    explain: L(
                        m`Multiply out: $${expanded} = ${complexTex(re, im)}$, because $i^2 = -1$.`,
                        m`Ausmultiplizieren: $${expanded} = ${complexTex(re, im)}$, denn $i^2 = -1$.`,
                    ),
                };
            }),
            gen("modulus", rng => {
                const [a, b] = rng.pick([
                    [3, 4],
                    [5, 12],
                    [6, 8],
                    [8, 15],
                    [1, 1],
                    [2, 3],
                ]);
                const sa = rng.pick([1, -1]);
                const sb = rng.pick([1, -1]);
                return {
                    kind: "number",
                    prompt: L(
                        m`What is $|${complexTex(sa * a!, sb * b!)}|$? Exactly.`,
                        m`Was ist $|${complexTex(sa * a!, sb * b!)}|$? Exakt.`,
                    ),
                    fields: [{ answer: `sqrt(${a! * a! + b! * b!})`, form: "exact" }],
                    explain: L(
                        m`$|a + bi| = \\sqrt{a^2 + b^2}$: $\\sqrt{${a! * a!} + ${b! * b!}} = \\sqrt{${a! * a! + b! * b!}}${Number.isInteger(Math.hypot(a!, b!)) ? ` = ${Math.hypot(a!, b!)}` : ""}$`,
                        m`$|a + bi| = \\sqrt{a^2 + b^2}$: $\\sqrt{${a! * a!} + ${b! * b!}} = \\sqrt{${a! * a! + b! * b!}}${Number.isInteger(Math.hypot(a!, b!)) ? ` = ${Math.hypot(a!, b!)}` : ""}$`,
                    ),
                };
            }),
            gen("divide", rng => {
                const [c, d] = rng.pick([
                    [1, 1],
                    [1, -1],
                    [2, 1],
                    [1, 2],
                    [3, 4],
                ]);
                let [x, y] = [rng.int(-4, 4), rng.int(-4, 4)];
                while (x === 0 && y === 0) [x, y] = [rng.int(-4, 4), rng.int(-4, 4)];
                const size = c! * c! + d! * d!;
                // (a + bi) = (x + yi)(c + di), so the quotient is x + yi
                const a = x * c! - y * d!;
                const b = x * d! + y * c!;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\frac{${complexTex(a, b)}}{${complexTex(c!, d!)}}$.`,
                        m`Berechne $\\frac{${complexTex(a, b)}}{${complexTex(c!, d!)}}$.`,
                    ),
                    fields: [
                        { label: "$\\operatorname{Re} =$", answer: x },
                        { label: "$\\operatorname{Im} =$", answer: y },
                    ],
                    hint: L(
                        "Multiply top and bottom by the conjugate of the denominator.",
                        "Erweitere mit dem konjugierten Nenner.",
                    ),
                    explain: L(
                        m`Multiply top and bottom by $${complexTex(c!, -d!)}$. The bottom becomes $${c! * c!} + ${d! * d!} = ${size}$, the top $${complexTex(x * size, y * size)}$: $\\frac{${complexTex(x * size, y * size)}}{${size}} = ${complexTex(x, y)}$`,
                        m`Erweitere mit $${complexTex(c!, -d!)}$. Der Nenner wird $${c! * c!} + ${d! * d!} = ${size}$, der Zähler $${complexTex(x * size, y * size)}$: $\\frac{${complexTex(x * size, y * size)}}{${size}} = ${complexTex(x, y)}$`,
                    ),
                };
            }),
            gen("place", rng => {
                const a = rng.int(-4, 4);
                const b = rng.nonzero(-4, 4);
                const conjugate = rng.bool();
                return {
                    kind: "points",
                    prompt: conjugate
                        ? L(
                              m`Place the conjugate $\\bar{z}$ of $z = ${complexTex(a, b)}$ in the complex plane.`,
                              m`Setze die Konjugierte $\\bar{z}$ von $z = ${complexTex(a, b)}$ in die Gaußsche Zahlenebene.`,
                          )
                        : L(
                              m`Place $z = ${complexTex(a, b)}$ in the complex plane.`,
                              m`Setze $z = ${complexTex(a, b)}$ in die Gaußsche Zahlenebene.`,
                          ),
                    view: [-5, 5, -5, 5],
                    answer: [[a, conjugate ? -b : b]],
                    explain: conjugate
                        ? L(
                              m`$\\bar{z} = ${complexTex(a, -b)}$: real part $${a}$ on the horizontal axis, imaginary part $${-b}$ on the vertical axis.`,
                              m`$\\bar{z} = ${complexTex(a, -b)}$: Realteil $${a}$ auf der waagerechten Achse, Imaginärteil $${-b}$ auf der senkrechten Achse.`,
                          )
                        : L(
                              m`Real part $${a}$ on the horizontal axis, imaginary part $${b}$ on the vertical axis.`,
                              m`Realteil $${a}$ auf der waagerechten Achse, Imaginärteil $${b}$ auf der senkrechten Achse.`,
                          ),
                };
            }),
            gen("quadratic", rng => {
                const p = rng.int(-4, 4);
                const q = rng.int(1, 5);
                // x^2 - 2p x + (p^2 + q^2) = 0 → x = p ± qi
                return {
                    kind: "number",
                    prompt: L(
                        m`Solve $${poly([1, -2 * p, p * p + q * q])} = 0$ in $\\mathbb{C}$. Give the solution with positive imaginary part.`,
                        m`Löse $${poly([1, -2 * p, p * p + q * q])} = 0$ in $\\mathbb{C}$. Gib die Lösung mit positivem Imaginärteil an.`,
                    ),
                    fields: [
                        { label: "$\\operatorname{Re} =$", answer: p, form: "integer" },
                        { label: "$\\operatorname{Im} =$", answer: q, form: "integer" },
                    ],
                    explain: L(
                        m`pq formula: $x = ${p} \\pm \\sqrt{${p * p} - ${p * p + q * q}} = ${p} \\pm \\sqrt{${-q * q}} = ${p} \\pm ${q === 1 ? "" : q}i$, because $\\sqrt{-1} = i$.`,
                        m`pq-Formel: $x = ${p} \\pm \\sqrt{${p * p} - ${p * p + q * q}} = ${p} \\pm \\sqrt{${-q * q}} = ${p} \\pm ${q === 1 ? "" : q}i$, denn $\\sqrt{-1} = i$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "series",
        title: L("Infinite series", "Unendliche Reihen"),
        summary: L(
            "When an infinite sum has a value: convergence tests.",
            "Wann eine unendliche Summe einen Wert hat: Konvergenzkriterien.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A series $\\sum a_k$ converges when its partial sums (the sums of the first $n$ terms) do. Necessary: $a_k \\to 0$. Not sufficient: the harmonic series $\\sum \\frac{1}{k}$ diverges, although $\\frac{1}{k} \\to 0$.",
                    "Eine Reihe $\\sum a_k$ konvergiert, wenn ihre Partialsummen (die Summen der ersten $n$ Glieder) konvergieren. Notwendig: $a_k \\to 0$. Nicht hinreichend: Die harmonische Reihe $\\sum \\frac{1}{k}$ divergiert, obwohl $\\frac{1}{k} \\to 0$.",
                ),
            },
            {
                type: "table",
                head: [L("Test", "Kriterium", "test for convergence"), L("Rule", "Regel")],
                rows: [
                    [
                        L("geometric", "geometrisch"),
                        L(
                            "$\\sum q^k$ converges exactly when $|q| < 1$",
                            "$\\sum q^k$ konvergiert genau dann, wenn $|q| < 1$",
                        ),
                    ],
                    [
                        L("ratio test", "Quotientenkriterium"),
                        L(
                            "$\\lim \\left|\\frac{a_{k+1}}{a_k}\\right| < 1$: converges, $> 1$: diverges",
                            "$\\lim \\left|\\frac{a_{k+1}}{a_k}\\right| < 1$: konvergiert, $> 1$: divergiert",
                        ),
                    ],
                    [
                        L("p-series", "p-Reihe"),
                        L(
                            "$\\sum \\frac{1}{k^p}$ converges exactly when $p > 1$",
                            "$\\sum \\frac{1}{k^p}$ konvergiert genau dann, wenn $p > 1$",
                        ),
                    ],
                    [
                        L("Leibniz", "Leibniz"),
                        L(
                            "alternating and $|a_k| \\downarrow 0$: converges",
                            "alternierend und $|a_k| \\downarrow 0$: konvergiert",
                        ),
                    ],
                ],
            },
            {
                type: "math",
                tex: "\\sum_{k=0}^{\\infty} q^k = \\frac{1}{1 - q} \\quad (|q| < 1)",
                caption: L(
                    "For $|q| < 1$ the sum of every geometric series is its first term divided by $1 - q$.",
                    "Für $|q| < 1$ ist die Summe jeder geometrischen Reihe ihr erstes Glied geteilt durch $1 - q$.",
                ),
            },
            {
                type: "math",
                tex: "\\sum_{k=1}^{\\infty} \\frac{1}{k(k+1)} = \\sum_{k=1}^{\\infty} \\left(\\frac{1}{k} - \\frac{1}{k+1}\\right) = 1",
                caption: L(
                    "A telescoping sum: almost everything cancels.",
                    "Eine Teleskopsumme: Fast alles hebt sich weg.",
                ),
            },
        ],
        tasks: [
            gen("converges", rng => {
                const cases = [
                    {
                        tex: "\\sum \\frac{1}{k^2}",
                        ok: true,
                        why: L(
                            "A p-series $\\sum \\frac{1}{k^p}$ with $p = 2 > 1$: it converges.",
                            "Eine p-Reihe $\\sum \\frac{1}{k^p}$ mit $p = 2 > 1$: Sie konvergiert.",
                        ),
                    },
                    {
                        tex: "\\sum \\frac{1}{\\sqrt{k}}",
                        ok: false,
                        why: L(
                            "A p-series with $p = \\frac{1}{2} \\le 1$: it diverges, although its terms go to 0.",
                            "Eine p-Reihe mit $p = \\frac{1}{2} \\le 1$: Sie divergiert, obwohl ihre Glieder gegen 0 gehen.",
                        ),
                    },
                    {
                        tex: "\\sum \\frac{(-1)^k}{k}",
                        ok: true,
                        why: L(
                            "The signs alternate and $\\frac{1}{k}$ falls to 0: it converges by the Leibniz criterion.",
                            "Die Vorzeichen wechseln und $\\frac{1}{k}$ fällt gegen 0: Sie konvergiert nach dem Leibniz-Kriterium.",
                        ),
                    },
                    {
                        tex: "\\sum \\frac{2^k}{k!}",
                        ok: true,
                        why: L(
                            "Ratio test: $\\frac{a_{k+1}}{a_k} = \\frac{2}{k + 1} \\to 0 < 1$, so it converges.",
                            "Quotientenkriterium: $\\frac{a_{k+1}}{a_k} = \\frac{2}{k + 1} \\to 0 < 1$, also konvergiert sie.",
                        ),
                    },
                    {
                        tex: "\\sum \\frac{k}{k + 1}",
                        ok: false,
                        why: L(
                            "The terms go to 1, not to 0. A series can only converge when its terms go to 0.",
                            "Die Glieder gehen gegen 1, nicht gegen 0. Eine Reihe kann nur konvergieren, wenn ihre Glieder gegen 0 gehen.",
                        ),
                    },
                    {
                        tex: "\\sum \\left(\\frac{4}{3}\\right)^k",
                        ok: false,
                        why: L(
                            "Geometric with $q = \\frac{4}{3} \\ge 1$: the terms even grow, so it diverges.",
                            "Geometrisch mit $q = \\frac{4}{3} \\ge 1$: Die Glieder wachsen sogar, also divergiert sie.",
                        ),
                    },
                    {
                        tex: "\\sum \\frac{1}{k}",
                        ok: false,
                        why: L(
                            "The harmonic series, a p-series with $p = 1$: it diverges, although its terms go to 0.",
                            "Die harmonische Reihe, eine p-Reihe mit $p = 1$: Sie divergiert, obwohl ihre Glieder gegen 0 gehen.",
                        ),
                    },
                    {
                        tex: "\\sum \\frac{k}{2^k}",
                        ok: true,
                        why: L(
                            "Ratio test: $\\frac{a_{k+1}}{a_k} = \\frac{k + 1}{2k} \\to \\frac{1}{2} < 1$, so it converges.",
                            "Quotientenkriterium: $\\frac{a_{k+1}}{a_k} = \\frac{k + 1}{2k} \\to \\frac{1}{2} < 1$, also konvergiert sie.",
                        ),
                    },
                ];
                const c = rng.pick(cases);
                return {
                    kind: "choice",
                    prompt: L(m`Does $${c.tex}$ converge?`, m`Konvergiert $${c.tex}$?`),
                    options: [
                        c.ok
                            ? { label: L("converges", "konvergiert"), correct: true as const }
                            : { label: L("converges", "konvergiert") },
                        c.ok
                            ? { label: L("diverges", "divergiert") }
                            : { label: L("diverges", "divergiert"), correct: true as const },
                    ],
                    explain: c.why,
                };
            }),
            gen("geometric", rng => {
                const [p, q] = rng.pick([
                    [1, 2],
                    [1, 3],
                    [2, 3],
                    [1, 4],
                    [3, 4],
                    [-1, 2],
                    [-1, 3],
                ] as [number, number][]);
                const start = rng.int(0, 2);
                const value = exactOrRounded(fracInput(p ** start * q, q ** start * (q - p)));
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\sum_{k=${start}}^{\\infty} \\left(${fracTex(p, q)}\\right)^k$.${value.note}`,
                        m`Berechne $\\sum_{k=${start}}^{\\infty} \\left(${fracTex(p, q)}\\right)^k$.${value.note}`,
                    ),
                    fields: [value.field],
                    explain: L(
                        m`The sum is the first term divided by $1 - q$. First term: $\\left(${fracTex(p, q)}\\right)^{${start}} = ${fracTex(p ** start, q ** start)}$. And $1 - ${p < 0 ? `\\left(${fracTex(p, q)}\\right)` : fracTex(p, q)} = ${fracTex(q - p, q)}$. Together: $${fracTex(p ** start * q, q ** start * (q - p))}$`,
                        m`Die Summe ist das erste Glied geteilt durch $1 - q$. Erstes Glied: $\\left(${fracTex(p, q)}\\right)^{${start}} = ${fracTex(p ** start, q ** start)}$. Und $1 - ${p < 0 ? `\\left(${fracTex(p, q)}\\right)` : fracTex(p, q)} = ${fracTex(q - p, q)}$. Zusammen: $${fracTex(p ** start * q, q ** start * (q - p))}$`,
                    ),
                };
            }),
            gen("telescoping", rng => {
                const n = rng.int(5, 99);
                const value = exactOrRounded(fracInput(n, n + 1));
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate the partial sum $\\sum_{k=1}^{${n}} \\frac{1}{k(k+1)}$.${value.note}`,
                        m`Berechne die Partialsumme $\\sum_{k=1}^{${n}} \\frac{1}{k(k+1)}$.${value.note}`,
                    ),
                    fields: [value.field],
                    explain: L(
                        m`Telescoping: $1 - \\frac{1}{${n + 1}} = ${fracTex(n, n + 1)}$`,
                        m`Teleskopsumme: $1 - \\frac{1}{${n + 1}} = ${fracTex(n, n + 1)}$`,
                    ),
                };
            }),
            gen("ratio", rng => {
                const c = rng.int(2, 9);
                return {
                    kind: "number",
                    prompt: L(
                        m`For $a_k = \\frac{${c}^k}{k!}$, calculate $\\lim_{k \\to \\infty} \\frac{a_{k+1}}{a_k}$.`,
                        m`Berechne für $a_k = \\frac{${c}^k}{k!}$ den Grenzwert $\\lim_{k \\to \\infty} \\frac{a_{k+1}}{a_k}$.`,
                    ),
                    fields: [{ answer: 0, form: "integer" }],
                    explain: L(
                        m`$\\frac{a_{k+1}}{a_k} = \\frac{${c}}{k + 1} \\to 0 < 1$: the series converges (to $e^{${c}}$).`,
                        m`$\\frac{a_{k+1}}{a_k} = \\frac{${c}}{k + 1} \\to 0 < 1$: Die Reihe konvergiert (gegen $e^{${c}}$).`,
                    ),
                };
            }),
        ],
    },
    {
        id: "taylor",
        title: L("Taylor polynomials", "Taylorpolynome"),
        summary: L(
            "Approximating functions by polynomials built from derivatives.",
            "Funktionen durch Polynome aus Ableitungen annähern.",
        ),
        lesson: [
            {
                type: "math",
                tex: "T_n(x) = \\sum_{k=0}^{n} \\frac{f^{(k)}(a)}{k!}(x - a)^k",
                caption: L(
                    "$f^{(k)}$ is the $k$-th derivative and $k! = 1 \\cdot 2 \\cdot \\ldots \\cdot k$, with $0! = 1$.",
                    "$f^{(k)}$ ist die $k$-te Ableitung und $k! = 1 \\cdot 2 \\cdot \\ldots \\cdot k$, mit $0! = 1$.",
                ),
            },
            {
                type: "math",
                tex: [
                    "e^x = 1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + \\ldots",
                    "\\sin x = x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\ldots \\qquad \\cos x = 1 - \\frac{x^2}{2!} + \\frac{x^4}{4!} - \\ldots",
                ],
            },
            {
                type: "explore",
                expr: "x - x^3/6 + n*x^5/120",
                sliders: [{ name: "n", min: 0, max: 1, step: 1, value: 0 }],
                view: [-5, 5, -3, 3],
                items: [{ kind: "fn", expr: "sin(x)", tone: "lime", dashed: true }],
                caption: L(
                    "$\\sin x$ (dashed) and its Taylor polynomial of degree 3; switch n to 1 for degree 5.",
                    "$\\sin x$ (gestrichelt) und sein Taylorpolynom vom Grad 3; stell n auf 1 für Grad 5.",
                ),
            },
        ],
        tasks: [
            gen("exp", rng => {
                const n = rng.int(2, 4);
                const k = rng.pick([1, 2, -1]);
                // 1 + kx + k²x²/2! + ..., for typing and as LaTeX, without "1*x^0/1".
                const powers = Array.from({ length: n + 1 }, (_, i) => i);
                const typed = sum(
                    powers.map(i => ({
                        negative: k ** i < 0,
                        body:
                            i === 0
                                ? "1"
                                : `${Math.abs(k ** i) === 1 ? "" : `${Math.abs(k ** i)}*`}x${i === 1 ? "" : `^${i}/${factorial(i)}`}`,
                    })),
                );
                const shown = sum(
                    powers.map(i => ({
                        negative: k ** i < 0,
                        body:
                            i === 0
                                ? "1"
                                : i === 1
                                  ? `${Math.abs(k) === 1 ? "" : Math.abs(k)}x`
                                  : Math.abs(k) === 1
                                    ? `\\frac{x^{${i}}}{${i}!}`
                                    : `\\frac{${Math.abs(k)}^{${i}}}{${i}!}x^{${i}}`,
                    })),
                );
                return {
                    kind: "expr",
                    prompt: L(
                        m`Write the Taylor polynomial of degree ${n} of $e^{${k === 1 ? "" : k === -1 ? "-" : k}x}$ at $a = 0$.`,
                        m`Gib das Taylorpolynom vom Grad ${n} von $e^{${k === 1 ? "" : k === -1 ? "-" : k}x}$ bei $a = 0$ an.`,
                    ),
                    answer: typed,
                    label: `$T_${n}(x) =$`,
                    explain:
                        k === 1
                            ? L(
                                  m`Every derivative of $e^x$ is $e^x$ again, so $f^{(i)}(0) = 1$. Divide by $i!$: $T_${n}(x) = ${shown}$`,
                                  m`Jede Ableitung von $e^x$ ist wieder $e^x$, also $f^{(i)}(0) = 1$. Durch $i!$ teilen: $T_${n}(x) = ${shown}$`,
                              )
                            : L(
                                  m`Each derivative brings out a factor $${k}$, so $f^{(i)}(0) = ${paren(k)}^i$. Divide by $i!$: $T_${n}(x) = ${shown}$`,
                                  m`Jede Ableitung bringt einen Faktor $${k}$, also $f^{(i)}(0) = ${paren(k)}^i$. Durch $i!$ teilen: $T_${n}(x) = ${shown}$`,
                              ),
                };
            }),
            gen("coefficient", rng => {
                const fn = rng.pick([
                    { tex: "\\cos x", k: 4, c: "1/24" },
                    { tex: "\\sin x", k: 3, c: "-1/6" },
                    { tex: "e^x", k: 3, c: "1/6" },
                    { tex: "\\ln(1 + x)", k: 2, c: "-1/2" },
                    { tex: "\\frac{1}{1 - x}", k: 5, c: "1" },
                ]);
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the coefficient of $x^{${fn.k}}$ in the Taylor series of $${fn.tex}$ at 0? Enter a fraction or a whole number.`,
                        m`Wie lautet der Koeffizient von $x^{${fn.k}}$ in der Taylorreihe von $${fn.tex}$ bei 0? Gib einen Bruch oder eine ganze Zahl an.`,
                    ),
                    fields: [{ answer: fn.c, form: "fraction" }],
                    explain: L(
                        m`$\\frac{f^{(${fn.k})}(0)}{${fn.k}!} = ${fn.c.includes("/") ? fracTex(Number(fn.c.split("/")[0]), Number(fn.c.split("/")[1])) : fn.c}$`,
                        m`$\\frac{f^{(${fn.k})}(0)}{${fn.k}!} = ${fn.c.includes("/") ? fracTex(Number(fn.c.split("/")[0]), Number(fn.c.split("/")[1])) : fn.c}$`,
                    ),
                };
            }),
            gen("approximate", rng => {
                const x = rng.pick([0.1, 0.2, 0.3, 0.5]);
                const value = 1 + x + (x * x) / 2;
                return {
                    kind: "number",
                    prompt: L(
                        m`Approximate $e^{${num(x)}}$ with the Taylor polynomial of degree 2 at 0.`,
                        m`Nähere $e^{${num(x)}}$ mit dem Taylorpolynom vom Grad 2 bei 0 an.`,
                    ),
                    fields: [{ answer: round(value, 6), tol: 0.00001 }],
                    explain: L(
                        m`$1 + ${num(x)} + \\frac{${num(x)}^2}{2} = ${num(round(value, 6))}$ (exact: $${num(round(Math.exp(x), 5))}$)`,
                        m`$1 + ${num(x)} + \\frac{${num(x)}^2}{2} = ${num(round(value, 6))}$ (genau: $${num(round(Math.exp(x), 5))}$)`,
                    ),
                };
            }),
            gen("polynomial", rng => {
                const a = rng.int(-2, 2);
                const c = [rng.int(-3, 3), rng.int(-3, 3), rng.nonzero(-3, 3)];
                // f(x) = c0 + c1 (x - a) + c2 (x - a)^2, given its values f(a), f'(a), f''(a)
                const shift = a === 0 ? "x" : `(x ${signed(-a)})`;
                const terms = (times: string, square: (base: string) => string) =>
                    sum(
                        [
                            { value: c[0]!, body: "" },
                            { value: c[1]!, body: shift },
                            { value: c[2]!, body: square(shift) },
                        ]
                            .filter(term => term.value !== 0)
                            .map(term => ({
                                negative: term.value < 0,
                                body:
                                    term.body === ""
                                        ? `${Math.abs(term.value)}`
                                        : `${Math.abs(term.value) === 1 ? "" : `${Math.abs(term.value)}${times}`}${term.body}`,
                            })),
                    );
                const typed = terms("*", base => `${base}^2`);
                const shown = terms("", base => `${base}^2`);
                return {
                    kind: "expr",
                    prompt: L(
                        m`$f(${a}) = ${c[0]!}$, $f'(${a}) = ${c[1]!}$, $f''(${a}) = ${2 * c[2]!}$. Write the Taylor polynomial of degree 2 at $a = ${a}$.`,
                        m`$f(${a}) = ${c[0]!}$, $f'(${a}) = ${c[1]!}$, $f''(${a}) = ${2 * c[2]!}$. Gib das Taylorpolynom vom Grad 2 bei $a = ${a}$ an.`,
                    ),
                    answer: typed,
                    label: "$T_2(x) =$",
                    explain: L(
                        m`$T_2(x) = f(a) + f'(a)(x - a) + \\frac{f''(a)}{2}(x - a)^2$. With $\\frac{f''(a)}{2} = ${c[2]!}$: $T_2(x) = ${shown}$`,
                        m`$T_2(x) = f(a) + f'(a)(x - a) + \\frac{f''(a)}{2}(x - a)^2$. Mit $\\frac{f''(a)}{2} = ${c[2]!}$: $T_2(x) = ${shown}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "partial-derivatives",
        title: L("Partial derivatives and gradients", "Partielle Ableitungen und Gradient"),
        summary: L(
            "Functions of several variables: derivative in each direction.",
            "Funktionen mehrerer Variablen: Ableitung in jede Richtung.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "For $f(x, y)$, the **partial derivative** $f_x$ differentiates by $x$ and treats $y$ as a constant. The **gradient** $\\nabla f = (f_x, f_y)$ points in the direction of steepest ascent.",
                    "Für $f(x, y)$ leitet die **partielle Ableitung** $f_x$ nach $x$ ab und behandelt $y$ als Konstante. Der **Gradient** $\\nabla f = (f_x, f_y)$ zeigt in Richtung des steilsten Anstiegs.",
                ),
            },
            {
                type: "example",
                title: L("$f(x, y) = x^2 y + 3y^2$", "$f(x, y) = x^2 y + 3y^2$"),
                steps: [L("$f_x = 2xy$", "$f_x = 2xy$"), L("$f_y = x^2 + 6y$", "$f_y = x^2 + 6y$")],
            },
            {
                type: "text",
                text: L(
                    "Critical points: $\\nabla f = \\vec{0}$. The **Hessian** $H = \\begin{pmatrix} f_{xx} & f_{xy} \\\\ f_{yx} & f_{yy} \\end{pmatrix}$ of second derivatives decides: $\\det H > 0$ and $f_{xx} > 0$ minimum, $f_{xx} < 0$ maximum; $\\det H < 0$ saddle.",
                    "Kritische Punkte: $\\nabla f = \\vec{0}$. Die **Hesse-Matrix** $H = \\begin{pmatrix} f_{xx} & f_{xy} \\\\ f_{yx} & f_{yy} \\end{pmatrix}$ der zweiten Ableitungen entscheidet: $\\det H > 0$ und $f_{xx} > 0$ Minimum, $f_{xx} < 0$ Maximum; $\\det H < 0$ Sattelpunkt.",
                ),
            },
        ],
        tasks: [
            gen("fx", rng => {
                const [a, b, c] = [rng.nonzero(-4, 4), rng.nonzero(-4, 4), rng.nonzero(-4, 4)];
                const n = rng.int(2, 3);
                return {
                    kind: "expr",
                    prompt: L(
                        m`$f(x, y) = ${lead(a)}x^{${n}}y ${more(b)}xy^2 ${more(c)}y^3$. Find $f_x$.`,
                        m`$f(x, y) = ${lead(a)}x^{${n}}y ${more(b)}xy^2 ${more(c)}y^3$. Bestimme $f_x$.`,
                    ),
                    answer: `${a * n}*x${n === 2 ? "" : `^${n - 1}`}*y ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : `${Math.abs(b)}*`}y^2`,
                    vars: ["x", "y"],
                    label: "$f_x =$",
                    explain: L(
                        m`Treat $y$ like a number and differentiate in $x$: $f_x = ${a * n}x${n - 1 === 1 ? "" : `^{${n - 1}}`}y ${more(b)}y^2$. The $y^3$ term has no $x$, so it drops out.`,
                        m`Behandle $y$ wie eine Zahl und leite nach $x$ ab: $f_x = ${a * n}x${n - 1 === 1 ? "" : `^{${n - 1}}`}y ${more(b)}y^2$. Der $y^3$-Term enthält kein $x$ und fällt weg.`,
                    ),
                };
            }),
            gen("fy", rng => {
                const [a, b] = [rng.nonzero(-4, 4), rng.nonzero(-4, 4)];
                return {
                    kind: "expr",
                    prompt: L(
                        m`$f(x, y) = ${lead(a)}e^{xy} ${more(b)}x\\sin y$. Find $f_y$.`,
                        m`$f(x, y) = ${lead(a)}e^{xy} ${more(b)}x\\sin y$. Bestimme $f_y$.`,
                    ),
                    answer: `${a === 1 ? "" : a === -1 ? "-" : `${a}*`}x*e^(x*y) ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : `${Math.abs(b)}*`}x*cos(y)`,
                    vars: ["x", "y"],
                    domain: { x: [-1.5, 1.5], y: [-1.5, 1.5] },
                    label: "$f_y =$",
                    explain: L(
                        m`Treat $x$ like a number. The chain rule gives $e^{xy}$ the inner derivative $x$, and $\\sin y$ becomes $\\cos y$: $f_y = ${lead(a)}x e^{xy} ${more(b)}x\\cos y$`,
                        m`Behandle $x$ wie eine Zahl. Die Kettenregel gibt $e^{xy}$ die innere Ableitung $x$, und aus $\\sin y$ wird $\\cos y$: $f_y = ${lead(a)}x e^{xy} ${more(b)}x\\cos y$`,
                    ),
                };
            }),
            gen("gradient", rng => {
                const [a, b, c] = [rng.nonzero(-3, 3), rng.nonzero(-3, 3), rng.nonzero(-3, 3)];
                let [x, y] = [rng.int(-2, 2), rng.int(-2, 2)];
                // At the origin the gradient of this function is always zero.
                while (x === 0 && y === 0) [x, y] = [rng.int(-2, 2), rng.int(-2, 2)];
                return {
                    kind: "number",
                    prompt: L(
                        m`$f(x, y) = ${lead(a)}x^2 ${more(b)}xy ${more(c)}y^2$. Calculate $\\nabla f(${x}, ${y})$.`,
                        m`$f(x, y) = ${lead(a)}x^2 ${more(b)}xy ${more(c)}y^2$. Berechne $\\nabla f(${x}, ${y})$.`,
                    ),
                    fields: [
                        { label: "$f_x =$", answer: 2 * a * x + b * y, form: "integer" },
                        { label: "$f_y =$", answer: b * x + 2 * c * y, form: "integer" },
                    ],
                    explain: L(
                        m`$f_x = ${2 * a}x ${more(b)}y$ and $f_y = ${lead(b)}x ${signed(2 * c)}y$. Put in $x = ${x}$, $y = ${y}$: $f_x = ${2 * a * x + b * y}$, $f_y = ${b * x + 2 * c * y}$`,
                        m`$f_x = ${2 * a}x ${more(b)}y$ und $f_y = ${lead(b)}x ${signed(2 * c)}y$. Setze $x = ${x}$, $y = ${y}$ ein: $f_x = ${2 * a * x + b * y}$, $f_y = ${b * x + 2 * c * y}$`,
                    ),
                };
            }),
            gen("critical", rng => {
                const [p, q] = [rng.int(-3, 3), rng.int(-3, 3)];
                const kind = rng.pick(["min", "max", "saddle"] as const);
                const [sx, sy] = kind === "min" ? [1, 1] : kind === "max" ? [-1, -1] : [1, -1];
                const term = (v: string, c: number) => (c === 0 ? `${v}^2` : `(${v} ${signed(-c)})^2`);
                const options = [
                    { label: L("minimum", "Minimum"), k: "min" },
                    { label: L("maximum", "Maximum"), k: "max" },
                    { label: L("saddle point", "Sattelpunkt"), k: "saddle" },
                ];
                return {
                    kind: "choice",
                    prompt: L(
                        m`$f(x, y) = ${sx < 0 ? "-" : ""}${term("x", p)} ${sy < 0 ? "-" : "+"} ${term("y", q)}$ has a critical point at $(${p}, ${q})$. What kind?`,
                        m`$f(x, y) = ${sx < 0 ? "-" : ""}${term("x", p)} ${sy < 0 ? "-" : "+"} ${term("y", q)}$ hat bei $(${p}, ${q})$ einen kritischen Punkt. Welcher Art?`,
                    ),
                    options: options.map(o =>
                        o.k === kind ? { label: o.label, correct: true as const } : { label: o.label },
                    ),
                    explain:
                        kind === "saddle"
                            ? L(
                                  "$H = \\begin{pmatrix} 2 & 0 \\\\ 0 & -2 \\end{pmatrix}$, $\\det H = -4 < 0$: saddle point.",
                                  "$H = \\begin{pmatrix} 2 & 0 \\\\ 0 & -2 \\end{pmatrix}$, $\\det H = -4 < 0$: Sattelpunkt.",
                              )
                            : kind === "min"
                              ? L(
                                    "$H = \\begin{pmatrix} 2 & 0 \\\\ 0 & 2 \\end{pmatrix}$, $\\det H = 4 > 0$ and $f_{xx} = 2 > 0$: minimum.",
                                    "$H = \\begin{pmatrix} 2 & 0 \\\\ 0 & 2 \\end{pmatrix}$, $\\det H = 4 > 0$ und $f_{xx} = 2 > 0$: Minimum.",
                                )
                              : L(
                                    "$H = \\begin{pmatrix} -2 & 0 \\\\ 0 & -2 \\end{pmatrix}$, $\\det H = 4 > 0$ and $f_{xx} = -2 < 0$: maximum.",
                                    "$H = \\begin{pmatrix} -2 & 0 \\\\ 0 & -2 \\end{pmatrix}$, $\\det H = 4 > 0$ und $f_{xx} = -2 < 0$: Maximum.",
                                ),
                };
            }),
        ],
    },
    {
        id: "multiple-integrals",
        title: L("Double integrals", "Doppelintegrale"),
        summary: L(
            "Volumes under surfaces: integrate one variable after the other.",
            "Volumen unter Flächen: eine Variable nach der anderen integrieren.",
        ),
        lesson: [
            {
                type: "math",
                tex: "\\iint_{[a,b] \\times [c,d]} f(x, y)\\,d(x, y) = \\int_c^d \\left( \\int_a^b f(x, y)\\,dx \\right) dy",
                caption: L(
                    "Fubini: over a rectangle the order does not matter.",
                    "Fubini: Über einem Rechteck spielt die Reihenfolge keine Rolle.",
                ),
            },
            {
                type: "text",
                text: L(
                    "Inner integral first, treating the other variable as a constant. For a product $f(x)g(y)$ the double integral is the product of two single integrals. In polar coordinates, $dx\\,dy = r\\,dr\\,d\\varphi$.",
                    "Zuerst das innere Integral, die andere Variable bleibt konstant. Bei einem Produkt $f(x)g(y)$ ist das Doppelintegral das Produkt zweier einfacher Integrale. In Polarkoordinaten gilt $dx\\,dy = r\\,dr\\,d\\varphi$.",
                ),
            },
        ],
        tasks: [
            gen("rectangle", rng => {
                const a = rng.int(1, 3);
                const b = rng.int(1, 3);
                const p = rng.int(1, 3);
                const q = rng.int(0, 2);
                // ∫0^a ∫0^b (p x + q y) dy dx = p a²b/2 + q a b²/2
                const value = (p * a * a * b) / 2 + (q * a * b * b) / 2;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\int_0^{${a}} \\int_0^{${b}} ${q === 0 ? `${p === 1 ? "" : p}x` : `(${p === 1 ? "" : p}x + ${q === 1 ? "" : q}y)`}\\,dy\\,dx$.`,
                        m`Berechne $\\int_0^{${a}} \\int_0^{${b}} ${q === 0 ? `${p === 1 ? "" : p}x` : `(${p === 1 ? "" : p}x + ${q === 1 ? "" : q}y)`}\\,dy\\,dx$.`,
                    ),
                    fields: [{ answer: fracInput(Math.round(value * 2), 2) }],
                    explain: L(
                        m`Inner: $${p === 1 ? "" : p}x \\cdot ${b}${q === 0 ? "" : ` + ${q === 1 ? "" : q}\\frac{${b * b}}{2}`}$, then over $x$: $${fracTex(Math.round(value * 2), 2)}$`,
                        m`Innen: $${p === 1 ? "" : p}x \\cdot ${b}${q === 0 ? "" : ` + ${q === 1 ? "" : q}\\frac{${b * b}}{2}`}$, dann über $x$: $${fracTex(Math.round(value * 2), 2)}$`,
                    ),
                };
            }),
            gen("product", rng => {
                const a = rng.int(1, 3);
                const b = rng.int(1, 3);
                const value = exactOrRounded(fracInput(a * a * b * b * b, 6));
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\int_0^{${a}} \\int_0^{${b}} x y^2\\,dy\\,dx$.${value.note}`,
                        m`Berechne $\\int_0^{${a}} \\int_0^{${b}} x y^2\\,dy\\,dx$.${value.note}`,
                    ),
                    fields: [value.field],
                    explain: L(
                        m`$\\int_0^{${a}} x\\,dx \\cdot \\int_0^{${b}} y^2\\,dy = ${fracTex(a * a, 2)} \\cdot ${fracTex(b ** 3, 3)} = ${fracTex(a * a * b ** 3, 6)}$`,
                        m`$\\int_0^{${a}} x\\,dx \\cdot \\int_0^{${b}} y^2\\,dy = ${fracTex(a * a, 2)} \\cdot ${fracTex(b ** 3, 3)} = ${fracTex(a * a * b ** 3, 6)}$`,
                    ),
                };
            }),
            gen("area", rng => {
                const r = rng.int(1, 6);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate the area of the disc of radius $${r}$ with polar coordinates: $\\int_0^{2\\pi} \\int_0^{${r}} r\\,dr\\,d\\varphi$. Exactly.`,
                        m`Berechne den Flächeninhalt der Kreisscheibe mit Radius $${r}$ in Polarkoordinaten: $\\int_0^{2\\pi} \\int_0^{${r}} r\\,dr\\,d\\varphi$. Exakt.`,
                    ),
                    fields: [{ answer: `${r * r}*pi`, form: "exact" }],
                    explain: L(
                        m`Inner integral: $\\int_0^{${r}} r\\,dr = \\frac{${r * r}}{2}$. Outer: $\\int_0^{2\\pi} \\frac{${r * r}}{2}\\,d\\varphi = 2\\pi \\cdot \\frac{${r * r}}{2} = ${r === 1 ? "" : r * r}\\pi$, the familiar $\\pi r^2$.`,
                        m`Inneres Integral: $\\int_0^{${r}} r\\,dr = \\frac{${r * r}}{2}$. Äußeres: $\\int_0^{2\\pi} \\frac{${r * r}}{2}\\,d\\varphi = 2\\pi \\cdot \\frac{${r * r}}{2} = ${r === 1 ? "" : r * r}\\pi$, das bekannte $\\pi r^2$.`,
                    ),
                };
            }),
            gen("triangle", rng => {
                const a = rng.int(1, 4);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\int_0^{${a}} \\int_0^{x} 1\\,dy\\,dx$ (the area of a triangle).`,
                        m`Berechne $\\int_0^{${a}} \\int_0^{x} 1\\,dy\\,dx$ (der Flächeninhalt eines Dreiecks).`,
                    ),
                    fields: [{ answer: fracInput(a * a, 2) }],
                    explain: L(
                        m`Inner: $x$; outer: $\\int_0^{${a}} x\\,dx = ${fracTex(a * a, 2)}$`,
                        m`Innen: $x$; außen: $\\int_0^{${a}} x\\,dx = ${fracTex(a * a, 2)}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "differential-equations",
        title: L("Differential equations", "Differentialgleichungen"),
        summary: L(
            "Equations for functions: growth, decay, separation of variables.",
            "Gleichungen für Funktionen: Wachstum, Zerfall, Trennung der Variablen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A differential equation links a function with its derivatives. $y' = k y$ says: the growth is proportional to the size. Its solutions are $y = C e^{kx}$; an **initial value** $y(0) = y_0$ fixes $C = y_0$.",
                    "Eine Differentialgleichung verknüpft eine Funktion mit ihren Ableitungen. $y' = k y$ heißt: Das Wachstum ist proportional zur Größe. Ihre Lösungen sind $y = C e^{kx}$; ein **Anfangswert** $y(0) = y_0$ legt $C = y_0$ fest.",
                ),
            },
            {
                type: "text",
                text: L(
                    "**Separation of variables** for $y' = g(x) h(y)$: $\\int \\frac{dy}{h(y)} = \\int g(x)\\,dx$. The linear equation $y'' + \\omega^2 y = 0$ has the oscillations $y = A\\cos(\\omega x) + B\\sin(\\omega x)$ as solutions.",
                    "**Trennung der Variablen** für $y' = g(x) h(y)$: $\\int \\frac{dy}{h(y)} = \\int g(x)\\,dx$. Die lineare Gleichung $y'' + \\omega^2 y = 0$ hat die Schwingungen $y = A\\cos(\\omega x) + B\\sin(\\omega x)$ als Lösungen.",
                ),
            },
            {
                type: "text",
                text: L(
                    "**Euler's method** approximates a solution in small steps of length $h$: take the slope the equation gives at the current point and follow it, $y_{n+1} = y_n + h \\cdot y'_n$.",
                    "Das **Euler-Verfahren** nähert eine Lösung in kleinen Schritten der Länge $h$ an: Man nimmt die Steigung, die die Gleichung am aktuellen Punkt vorgibt, und folgt ihr, $y_{n+1} = y_n + h \\cdot y'_n$.",
                ),
            },
            {
                type: "explore",
                expr: "y0*e^(k*x)",
                sliders: [
                    { name: "k", min: -2, max: 2, step: 0.25, value: 0.5 },
                    { name: "y0", min: 0.5, max: 4, step: 0.5, value: 1 },
                ],
                view: [-3, 4, -1, 8],
                caption: L("Solutions of $y' = ky$ with $y(0) = y_0$.", "Lösungen von $y' = ky$ mit $y(0) = y_0$."),
            },
        ],
        tasks: [
            gen("growth", rng => {
                const k = rng.nonzero(-3, 3);
                const y0 = rng.int(1, 9);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Solve $y' = ${lead(k)}y$ with $y(0) = ${y0}$.`,
                        m`Löse $y' = ${lead(k)}y$ mit $y(0) = ${y0}$.`,
                    ),
                    answer: `${y0 === 1 ? "" : `${y0}*`}e^(${k === 1 ? "" : k === -1 ? "-" : `${k}*`}x)`,
                    domain: { x: [-1, 1] },
                    label: "y(x) =",
                    explain: L(
                        m`$y' = ky$ has the solutions $y = Ce^{kx}$, here $y = Ce^{${lead(k)}x}$. The start value fixes $C$: $y(0) = C = ${y0}$, so $y = ${lead(y0)}e^{${lead(k)}x}$`,
                        m`$y' = ky$ hat die Lösungen $y = Ce^{kx}$, hier $y = Ce^{${lead(k)}x}$. Der Startwert legt $C$ fest: $y(0) = C = ${y0}$, also $y = ${lead(y0)}e^{${lead(k)}x}$`,
                    ),
                };
            }),
            gen("check", rng => {
                const w = rng.int(1, 4);
                const wx = `${lead(w)}x`;
                const c = rng.pick([
                    { tex: `\\sin(${wx})`, ok: true, twice: `-${lead(w * w)}\\sin(${wx})`, rest: "" },
                    {
                        tex: `${lead(w)}\\cos(${wx})`,
                        ok: true,
                        twice: `-${w ** 3 === 1 ? "" : w ** 3}\\cos(${wx})`,
                        rest: "",
                    },
                    { tex: `e^{${wx}}`, ok: false, twice: `${lead(w * w)}e^{${wx}}`, rest: `${2 * w * w}e^{${wx}}` },
                    {
                        tex: `\\sin(${w + 1}x)`,
                        ok: false,
                        twice: `-${(w + 1) ** 2}\\sin(${w + 1}x)`,
                        rest: `-${2 * w + 1}\\sin(${w + 1}x)`,
                    },
                ]);
                return {
                    kind: "choice",
                    prompt: L(
                        m`Does $y = ${c.tex}$ solve $y'' + ${lead(w * w)}y = 0$?`,
                        m`Löst $y = ${c.tex}$ die Gleichung $y'' + ${lead(w * w)}y = 0$?`,
                    ),
                    options: [
                        c.ok ? { label: L("yes", "ja"), correct: true as const } : { label: L("yes", "ja") },
                        c.ok ? { label: L("no", "nein") } : { label: L("no", "nein"), correct: true as const },
                    ],
                    explain: c.ok
                        ? L(
                              m`Differentiate twice: $y'' = ${c.twice} = -${lead(w * w)}y$. So $y'' + ${lead(w * w)}y = 0$: it is a solution.`,
                              m`Zweimal ableiten: $y'' = ${c.twice} = -${lead(w * w)}y$. Also ist $y'' + ${lead(w * w)}y = 0$: Es ist eine Lösung.`,
                          )
                        : L(
                              m`Differentiate twice: $y'' = ${c.twice}$. Then $y'' + ${lead(w * w)}y = ${c.rest}$, and that is not 0 for every $x$.`,
                              m`Zweimal ableiten: $y'' = ${c.twice}$. Dann ist $y'' + ${lead(w * w)}y = ${c.rest}$, und das ist nicht für jedes $x$ gleich 0.`,
                          ),
                };
            }),
            gen("separation", rng => {
                const a = rng.int(1, 3);
                const y0 = rng.int(1, 5);
                return {
                    kind: "expr",
                    prompt: L(
                        m`Solve $y' = ${2 * a}x y$ with $y(0) = ${y0}$ by separating the variables.`,
                        m`Löse $y' = ${2 * a}x y$ mit $y(0) = ${y0}$ durch Trennung der Variablen.`,
                    ),
                    answer: `${y0 === 1 ? "" : `${y0}*`}e^(${a === 1 ? "" : `${a}*`}x^2)`,
                    domain: { x: [-1, 1] },
                    label: "y(x) =",
                    explain: L(
                        m`Separate: $\\frac{dy}{y} = ${2 * a}x\\,dx$. Integrate both sides: $\\ln|y| = ${lead(a)}x^2 + c$, so $y = Ce^{${lead(a)}x^2}$. With $y(0) = C = ${y0}$: $y = ${lead(y0)}e^{${lead(a)}x^2}$.`,
                        m`Trennen: $\\frac{dy}{y} = ${2 * a}x\\,dx$. Beide Seiten integrieren: $\\ln|y| = ${lead(a)}x^2 + c$, also $y = Ce^{${lead(a)}x^2}$. Mit $y(0) = C = ${y0}$: $y = ${lead(y0)}e^{${lead(a)}x^2}$.`,
                    ),
                };
            }),
            gen("euler", rng => {
                const h = rng.pick([0.1, 0.2, 0.5]);
                const y0 = rng.int(1, 4);
                const k = rng.int(1, 3);
                const y1 = y0 + h * k * y0;
                const y2 = y1 + h * k * y1;
                return {
                    kind: "number",
                    prompt: L(
                        m`Euler's method for $y' = ${k === 1 ? "" : k}y$, $y(0) = ${y0}$, step $h = ${num(h)}$: what is $y_2$ (the estimate for $y(${num(2 * h)})$)?`,
                        m`Euler-Verfahren für $y' = ${k === 1 ? "" : k}y$, $y(0) = ${y0}$, Schrittweite $h = ${num(h)}$: Wie groß ist $y_2$ (der Schätzwert für $y(${num(2 * h)})$)?`,
                    ),
                    fields: [{ label: "$y_2 =$", answer: round(y2, 6), tol: 0.0001 }],
                    explain: L(
                        m`Each step adds $h$ times the slope: $y_{n+1} = y_n + h \\cdot ${lead(k)}y_n$. $y_1 = ${y0} + ${num(h)} \\cdot ${k * y0} = ${num(round(y1, 6))}$, then $y_2 = ${num(round(y1, 6))} + ${num(h)} \\cdot ${num(round(k * y1, 6))} = ${num(round(y2, 6))}$`,
                        m`Jeder Schritt addiert $h$ mal die Steigung: $y_{n+1} = y_n + h \\cdot ${lead(k)}y_n$. $y_1 = ${y0} + ${num(h)} \\cdot ${k * y0} = ${num(round(y1, 6))}$, dann $y_2 = ${num(round(y1, 6))} + ${num(h)} \\cdot ${num(round(k * y1, 6))} = ${num(round(y2, 6))}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "distributions",
        title: L("Continuous distributions", "Stetige Verteilungen"),
        summary: L(
            "Density functions, the normal and the exponential distribution.",
            "Dichtefunktionen, Normal- und Exponentialverteilung.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A continuous random variable has a **density** $f \\ge 0$ with total area $1$; probabilities are areas: $P(a \\le X \\le b) = \\int_a^b f(x)\\,dx$. Expected value: $E(X) = \\int x f(x)\\,dx$.",
                    "Eine stetige Zufallsgröße hat eine **Dichte** $f \\ge 0$ mit Gesamtfläche $1$; Wahrscheinlichkeiten sind Flächen: $P(a \\le X \\le b) = \\int_a^b f(x)\\,dx$. Erwartungswert: $E(X) = \\int x f(x)\\,dx$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "The **z-score** $z = \\frac{x - \\mu}{\\sigma}$ says how many standard deviations $x$ lies above (or, if negative, below) the mean.",
                    "Der **z-Wert** $z = \\frac{x - \\mu}{\\sigma}$ sagt, um wie viele Standardabweichungen $x$ über (bei negativem Wert: unter) dem Mittelwert liegt.",
                ),
            },
            {
                type: "explore",
                expr: "1/(s*sqrt(2*pi))*e^(-(x - m)^2/(2*s^2))",
                sliders: [
                    { name: "m", min: -2, max: 2, step: 0.5, value: 0 },
                    { name: "s", min: 0.5, max: 2, step: 0.25, value: 1 },
                ],
                view: [-5, 5, -0.1, 0.9],
                caption: L(
                    "The normal distribution $N(\\mu, \\sigma)$: about 68 % within $\\mu \\pm \\sigma$, 95 % within $\\mu \\pm 2\\sigma$, 99.7 % within $\\mu \\pm 3\\sigma$.",
                    "Die Normalverteilung $N(\\mu, \\sigma)$: etwa 68 % in $\\mu \\pm \\sigma$, 95 % in $\\mu \\pm 2\\sigma$, 99,7 % in $\\mu \\pm 3\\sigma$.",
                ),
            },
            {
                type: "math",
                tex: "\\text{Exponential: } f(x) = \\lambda e^{-\\lambda x},\\quad P(X > t) = e^{-\\lambda t},\\quad E(X) = \\frac{1}{\\lambda}",
            },
        ],
        tasks: [
            gen("rule", rng => {
                const mu = rng.int(50, 120);
                const sigma = rng.int(2, 15);
                const k = rng.pick([1, 2]);
                return {
                    kind: "number",
                    prompt: L(
                        m`Measurements are normally distributed with $\\mu = ${mu}$ and $\\sigma = ${sigma}$. About what percentage lies between $${mu - k * sigma}$ and $${mu + k * sigma}$?`,
                        m`Messwerte sind normalverteilt mit $\\mu = ${mu}$ und $\\sigma = ${sigma}$. Etwa wie viel Prozent liegen zwischen $${mu - k * sigma}$ und $${mu + k * sigma}$?`,
                    ),
                    fields: [{ answer: k === 1 ? 68 : 95, tol: 1, unit: "%" }],
                    explain: L(
                        m`That is $\\mu \\pm ${k}\\sigma$: about ${k === 1 ? 68 : 95} %.`,
                        m`Das ist $\\mu \\pm ${k}\\sigma$: etwa ${k === 1 ? 68 : 95} %.`,
                    ),
                };
            }),
            gen("z-score", rng => {
                const mu = rng.int(50, 120);
                const sigma = rng.int(2, 15);
                const z = rng.pick([-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5]);
                const x = mu + z * sigma;
                return {
                    kind: "number",
                    prompt: L(
                        m`$\\mu = ${mu}$, $\\sigma = ${sigma}$. What is the z-score of $x = ${num(x)}$?`,
                        m`$\\mu = ${mu}$, $\\sigma = ${sigma}$. Wie lautet der z-Wert von $x = ${num(x)}$?`,
                    ),
                    fields: [{ label: "$z =$", answer: z }],
                    explain: L(
                        m`$z = \\frac{${num(x)} - ${mu}}{${sigma}} = ${num(z)}$`,
                        m`$z = \\frac{${num(x)} - ${mu}}{${sigma}} = ${num(z)}$`,
                    ),
                };
            }),
            gen("exponential", rng => {
                const mean = rng.pick([2, 4, 5, 10]);
                const t = rng.int(1, 10);
                const value = Math.exp(-t / mean);
                return {
                    kind: "number",
                    prompt: L(
                        m`The lifetime $X$ of a device in years is exponentially distributed with mean $${mean}$. What is $P(X > ${t})$? Round to four decimals.`,
                        m`Die Lebensdauer $X$ eines Geräts in Jahren ist exponentialverteilt mit dem Mittelwert $${mean}$. Wie groß ist $P(X > ${t})$? Runde auf vier Nachkommastellen.`,
                    ),
                    fields: [{ answer: round(value, 4), tol: 0.00006 }],
                    explain: L(
                        m`$\\lambda = \\frac{1}{${mean}}$, $P(X > ${t}) = e^{-${t}/${mean}} \\approx ${num(round(value, 4))}$`,
                        m`$\\lambda = \\frac{1}{${mean}}$, $P(X > ${t}) = e^{-${t}/${mean}} \\approx ${num(round(value, 4))}$`,
                    ),
                };
            }),
            gen("density", rng => {
                const b = rng.int(2, 6);
                return {
                    kind: "number",
                    prompt: L(
                        m`$f(x) = c \\cdot x$ on $[0, ${b}]$ (and 0 elsewhere) is a density. What is $c$? Enter a fraction.`,
                        m`$f(x) = c \\cdot x$ auf $[0, ${b}]$ (sonst 0) ist eine Dichte. Wie groß ist $c$? Gib einen Bruch an.`,
                    ),
                    fields: [{ label: "$c =$", answer: fracInput(2, b * b), form: "fraction" }],
                    explain: L(
                        m`$\\int_0^{${b}} cx\\,dx = c \\cdot \\frac{${b * b}}{2} = 1$, so $c = ${fracTex(2, b * b)}$.`,
                        m`$\\int_0^{${b}} cx\\,dx = c \\cdot \\frac{${b * b}}{2} = 1$, also $c = ${fracTex(2, b * b)}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "newton-method",
        title: L("Numerics: Newton's method", "Numerik: Newton-Verfahren"),
        summary: L(
            "Finding zeros by following tangents, and how fast it converges.",
            "Nullstellen finden, indem man Tangenten folgt, und wie schnell das geht.",
        ),
        calculator: true,
        lesson: [
            { type: "math", tex: "x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}" },
            {
                type: "text",
                text: L(
                    "Start near a zero, follow the tangent down to the x-axis, repeat. Close to a simple zero the number of correct digits roughly **doubles** each step. It fails when $f'(x_n) = 0$ or the start is too far away.",
                    "Starte in der Nähe einer Nullstelle, folge der Tangente bis zur x-Achse, wiederhole. Nahe einer einfachen Nullstelle verdoppelt sich die Zahl der richtigen Stellen pro Schritt ungefähr. Es scheitert, wenn $f'(x_n) = 0$ oder der Start zu weit weg ist.",
                ),
            },
            {
                type: "text",
                text: L(
                    "**Bisection** is slower but safe: if a continuous $f$ has different signs at $a$ and $b$, a zero lies in between. Evaluate at the midpoint and keep the half where the sign still changes.",
                    "Die **Bisektion** ist langsamer, aber sicher: Hat ein stetiges $f$ bei $a$ und $b$ verschiedene Vorzeichen, liegt dazwischen eine Nullstelle. Werte in der Mitte aus und behalte die Hälfte, in der das Vorzeichen noch wechselt.",
                ),
            },
            {
                type: "explore",
                expr: "(a^2 - 2) + 2*a*(x - a)",
                sliders: [{ name: "a", min: 1, max: 3, step: 0.25, value: 2 }],
                view: [-1, 4, -3, 8],
                items: [
                    { kind: "fn", expr: "x^2 - 2", tone: "cyan" },
                    { kind: "point", at: [1.4142, 0], tone: "coral", label: "√2" },
                ],
                caption: L(
                    "The tangent to $x^2 - 2$ at $x_n = a$ meets the axis at the next estimate.",
                    "Die Tangente an $x^2 - 2$ bei $x_n = a$ trifft die Achse beim nächsten Schätzwert.",
                ),
            },
        ],
        tasks: [
            gen("one-step", rng => {
                const c = rng.pick([2, 3, 5, 7, 10]);
                const x0 = rng.int(1, 4);
                const x1 = x0 - (x0 * x0 - c) / (2 * x0);
                const value = exactOrRounded(fracInput(x0 * x0 + c, 2 * x0));
                return {
                    kind: "number",
                    prompt: L(
                        m`One Newton step for $f(x) = x^2 - ${c}$ from $x_0 = ${x0}$: what is $x_1$?${value.note}`,
                        m`Ein Newton-Schritt für $f(x) = x^2 - ${c}$ ab $x_0 = ${x0}$: Wie groß ist $x_1$?${value.note}`,
                    ),
                    fields: [{ label: "$x_1 =$", ...value.field }],
                    explain: L(
                        m`$${x0} - \\frac{${x0 * x0 - c}}{${2 * x0}} = ${fracTex(x0 * x0 + c, 2 * x0)} \\approx ${num(round(x1, 4))}$`,
                        m`$${x0} - \\frac{${x0 * x0 - c}}{${2 * x0}} = ${fracTex(x0 * x0 + c, 2 * x0)} \\approx ${num(round(x1, 4))}$`,
                    ),
                };
            }),
            gen("cubic", rng => {
                const c = rng.int(2, 9);
                let x = 2;
                for (let i = 0; i < 30; i += 1) x -= (x ** 3 - c) / (3 * x * x);
                return {
                    kind: "number",
                    prompt: L(
                        m`Use Newton's method (or the calculator) to find the zero of $x^3 - ${c}$, to four decimals.`,
                        m`Bestimme mit dem Newton-Verfahren (oder dem Rechner) die Nullstelle von $x^3 - ${c}$ auf vier Nachkommastellen.`,
                    ),
                    fields: [{ label: "$x \\approx$", answer: round(x, 4), tol: 0.00006 }],
                    explain: L(
                        m`$x_{n+1} = x_n - \\frac{x_n^3 - ${c}}{3x_n^2}$ converges to $\\sqrt[3]{${c}} \\approx ${num(round(x, 4))}$.`,
                        m`$x_{n+1} = x_n - \\frac{x_n^3 - ${c}}{3x_n^2}$ konvergiert gegen $\\sqrt[3]{${c}} \\approx ${num(round(x, 4))}$.`,
                    ),
                };
            }),
            gen("fails", rng => {
                const a = rng.int(-3, 3);
                return {
                    kind: "choice",
                    prompt: L(
                        m`Why does Newton's method fail for $f(x) = ${a === 0 ? "x^2" : `(x ${signed(-a)})^2`} + 1$ started at $x_0 = ${a}$?`,
                        m`Warum scheitert das Newton-Verfahren für $f(x) = ${a === 0 ? "x^2" : `(x ${signed(-a)})^2`} + 1$ mit Start $x_0 = ${a}$?`,
                    ),
                    options: choices(
                        rng,
                        L("$f'(x_0) = 0$: the tangent is horizontal.", "$f'(x_0) = 0$: Die Tangente ist waagrecht."),
                        [
                            L("The start is already a zero of $f$.", "Der Start ist schon eine Nullstelle von $f$."),
                            L("$f$ is not continuous.", "$f$ ist nicht stetig."),
                            L("The method needs $f(x_0) < 0$.", "Das Verfahren braucht $f(x_0) < 0$."),
                        ],
                    ),
                    explain: L(
                        m`$f'(${a}) = 0$, so the formula divides by zero (and $f$ has no real zero anyway).`,
                        m`$f'(${a}) = 0$, die Formel teilt also durch null (und $f$ hat ohnehin keine reelle Nullstelle).`,
                    ),
                };
            }),
            gen("bisection", rng => {
                const a = rng.int(-4, 2);
                const b = a + rng.pick([2, 4]);
                const middle = (a + b) / 2;
                return {
                    kind: "number",
                    prompt: L(
                        m`Bisection: $f(${a})$ and $f(${b})$ have different signs. Where do you evaluate next?`,
                        m`Bisektion: $f(${a})$ und $f(${b})$ haben verschiedene Vorzeichen. Wo wertest du als Nächstes aus?`,
                    ),
                    fields: [{ label: "$x =$", answer: middle }],
                    explain: L(
                        m`In the middle: $\\frac{${a} + ${paren(b)}}{2} = ${num(middle)}$.`,
                        m`In der Mitte: $\\frac{${a} + ${paren(b)}}{2} = ${num(middle)}$.`,
                    ),
                };
            }),
        ],
    },
];
