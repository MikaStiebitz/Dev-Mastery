import { choices, fracInput, fracSteps, fracTex, gen, L, m, num, reduce, round } from "./build";
import type { Level } from "./types";

/** Course 2, grade 6–7: fractions, decimals, percentages, ratios. */

function gcd(a: number, b: number): number {
    return b === 0 ? Math.abs(a) : gcd(b, a % b);
}
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);

/** A proper fraction p/q, already reduced, with q in [2, max]. */
function properFraction(rng: { int(a: number, b: number): number }, max = 12): [number, number] {
    for (;;) {
        const q = rng.int(2, max);
        const p = rng.int(1, q - 1);
        if (gcd(p, q) === 1) return [p, q];
    }
}

export const FRACTIONS: readonly Level[] = [
    {
        id: "fraction-basics",
        title: L("What a fraction is", "Was ein Bruch ist"),
        summary: L(
            "Parts of a whole, parts of a quantity, and fractions on the number line.",
            "Teile eines Ganzen, Anteile von Größen und Brüche auf der Zahlengeraden.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A fraction $\\frac{3}{4}$ means: split the whole into **4** equal parts (the **denominator**) and take **3** of them (the **numerator**).",
                    "Ein Bruch $\\frac{3}{4}$ bedeutet: Teile das Ganze in **4** gleiche Teile (der **Nenner**) und nimm **3** davon (der **Zähler**).",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [0, 8, 0, 2],
                    grid: 0,
                    axes: false,
                    items: [
                        {
                            kind: "polygon",
                            points: [
                                [0.2, 0.3],
                                [2.1, 0.3],
                                [2.1, 1.7],
                                [0.2, 1.7],
                            ],
                            tone: "cyan",
                            fill: true,
                        },
                        {
                            kind: "polygon",
                            points: [
                                [2.1, 0.3],
                                [4, 0.3],
                                [4, 1.7],
                                [2.1, 1.7],
                            ],
                            tone: "cyan",
                            fill: true,
                        },
                        {
                            kind: "polygon",
                            points: [
                                [4, 0.3],
                                [5.9, 0.3],
                                [5.9, 1.7],
                                [4, 1.7],
                            ],
                            tone: "cyan",
                            fill: true,
                        },
                        {
                            kind: "polygon",
                            points: [
                                [5.9, 0.3],
                                [7.8, 0.3],
                                [7.8, 1.7],
                                [5.9, 1.7],
                            ],
                            tone: "ink",
                        },
                    ],
                    alt: L(
                        "A bar split into four equal parts, three of them coloured.",
                        "Ein Balken in vier gleiche Teile geteilt, drei davon gefärbt.",
                    ),
                },
                caption: L("Three of four parts: $\\frac{3}{4}$", "Drei von vier Teilen: $\\frac{3}{4}$"),
            },
            {
                type: "text",
                text: L(
                    "A fraction **of** a quantity: divide by the denominator, multiply by the numerator. $\\frac{3}{4}$ of $20$ is $20 : 4 \\cdot 3 = 15$.",
                    "Ein Bruchteil **von** einer Größe: durch den Nenner teilen, mit dem Zähler malnehmen. $\\frac{3}{4}$ von $20$ sind $20 : 4 \\cdot 3 = 15$.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "A fraction is also a division: $\\frac{3}{4} = 3 : 4 = 0.75$.",
                    "Ein Bruch ist auch eine Division: $\\frac{3}{4} = 3 : 4 = 0.75$.",
                ),
            },
        ],
        tasks: [
            gen("of-quantity", rng => {
                const [p, q] = properFraction(rng, 10);
                const whole = q * rng.int(2, 12);
                return {
                    kind: "number",
                    prompt: L(
                        m`What is $\\frac{${p}}{${q}}$ of $${whole}$?`,
                        m`Wie viel sind $\\frac{${p}}{${q}}$ von $${whole}$?`,
                    ),
                    fields: [{ answer: (whole / q) * p, form: "integer" }],
                    explain: L(
                        m`$${whole} : ${q} = ${whole / q}$, times $${p}$ gives $${(whole / q) * p}$.`,
                        m`$${whole} : ${q} = ${whole / q}$, mal $${p}$ ergibt $${(whole / q) * p}$.`,
                    ),
                };
            }),
            gen("shaded", rng => {
                const q = rng.int(3, 8);
                const p = rng.int(1, q - 1);
                const width = 8 / q;
                const items = Array.from({ length: q }, (_, i) => ({
                    kind: "polygon" as const,
                    points: [
                        [i * width, 0.3],
                        [(i + 1) * width, 0.3],
                        [(i + 1) * width, 1.7],
                        [i * width, 1.7],
                    ] as [number, number][],
                    tone: i < p ? ("lime" as const) : ("ink" as const),
                    fill: i < p,
                }));
                return {
                    kind: "number",
                    prompt: L(
                        "Which fraction of the bar is coloured? Enter it as a fraction like 7/9.",
                        "Welcher Anteil des Balkens ist gefärbt? Gib ihn als Bruch an, etwa 7/9.",
                    ),
                    figure: {
                        view: [0, 8, 0, 2],
                        grid: 0,
                        axes: false,
                        items,
                        alt: L(m`A bar in ${q} parts, ${p} coloured.`, m`Ein Balken in ${q} Teilen, ${p} gefärbt.`),
                    },
                    fields: [{ answer: `${p}/${q}`, form: "literal" }],
                    explain: L(
                        m`${p} of ${q} equal parts: $\\frac{${p}}{${q}}$.`,
                        m`${p} von ${q} gleichen Teilen: $\\frac{${p}}{${q}}$.`,
                    ),
                };
            }),
            gen("compare", rng => {
                let [a, b] = properFraction(rng, 9);
                let [c, d] = properFraction(rng, 9);
                while (a * d === c * b) [c, d] = properFraction(rng, 9);
                const bigger = a * d > c * b ? `$\\frac{${a}}{${b}}$` : `$\\frac{${c}}{${d}}$`;
                const smaller = a * d > c * b ? `$\\frac{${c}}{${d}}$` : `$\\frac{${a}}{${b}}$`;
                const common = lcm(b, d);
                return {
                    kind: "choice",
                    prompt: L(
                        m`Which is larger: $\\frac{${a}}{${b}}$ or $\\frac{${c}}{${d}}$?`,
                        m`Was ist größer: $\\frac{${a}}{${b}}$ oder $\\frac{${c}}{${d}}$?`,
                    ),
                    options: rng.shuffle([{ label: bigger, correct: true as const }, { label: smaller }]),
                    hint: L("Bring both to the same denominator.", "Bring beide auf denselben Nenner."),
                    explain: L(
                        m`With denominator $${common}$: $\\frac{${(a * common) / b}}{${common}}$ and $\\frac{${(c * common) / d}}{${common}}$, so ${bigger} is larger.`,
                        m`Mit Nenner $${common}$: $\\frac{${(a * common) / b}}{${common}}$ und $\\frac{${(c * common) / d}}{${common}}$, also ist ${bigger} größer.`,
                    ),
                };
            }),
            gen("number-line", rng => {
                const q = rng.pick([2, 4, 5]);
                const p = rng.int(1, 2 * q - 1);
                return {
                    kind: "points",
                    prompt: L(
                        m`Mark $\\frac{${p}}{${q}}$ on the number line (the x-axis).`,
                        m`Markiere $\\frac{${p}}{${q}}$ auf der Zahlengeraden (der x-Achse).`,
                    ),
                    view: [0, 2, -0.6, 0.6],
                    snap: q === 5 ? 0.2 : 0.25,
                    answer: [[p / q, 0]],
                    explain:
                        p === 1
                            ? L(
                                  m`$\\frac{1}{${q}} = ${num(1 / q)}$: one step of $\\frac{1}{${q}}$ from 0.`,
                                  m`$\\frac{1}{${q}} = ${num(1 / q)}$: ein Schritt zu $\\frac{1}{${q}}$ ab 0.`,
                              )
                            : L(
                                  m`$\\frac{${p}}{${q}} = ${num(p / q)}$: ${p} steps of $\\frac{1}{${q}}$ from 0.`,
                                  m`$\\frac{${p}}{${q}} = ${num(p / q)}$: ${p} Schritte zu $\\frac{1}{${q}}$ ab 0.`,
                              ),
                };
            }),
        ],
    },
    {
        id: "simplify-fractions",
        title: L("Expanding and reducing", "Erweitern und Kürzen"),
        summary: L(
            "Same value, other numbers: multiply or divide top and bottom by the same number.",
            "Gleicher Wert, andere Zahlen: Zähler und Nenner mit derselben Zahl malnehmen oder teilen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "**Expanding** multiplies numerator and denominator by the same number, **reducing** divides both by a common divisor. The value stays the same:",
                    "**Erweitern** heißt Zähler und Nenner mit derselben Zahl malnehmen, **Kürzen** heißt beide durch einen gemeinsamen Teiler teilen. Der Wert bleibt gleich:",
                ),
            },
            {
                type: "math",
                tex: "\\frac{2}{3} = \\frac{2 \\cdot 4}{3 \\cdot 4} = \\frac{8}{12} \\qquad \\frac{18}{24} = \\frac{18 : 6}{24 : 6} = \\frac{3}{4}",
            },
            {
                type: "text",
                text: L(
                    "A fraction is **fully reduced** when numerator and denominator share no divisor except 1. Divide by their gcd and you get there in one step.",
                    "Ein Bruch ist **vollständig gekürzt**, wenn Zähler und Nenner keinen gemeinsamen Teiler außer 1 haben. Teilst du durch den ggT, bist du in einem Schritt da.",
                ),
            },
            {
                type: "text",
                text: L(
                    "A **mixed number** like $2\\frac{3}{4}$ means $2 + \\frac{3}{4}$. As an **improper fraction** (numerator at least as big as the denominator) it is $\\frac{2 \\cdot 4 + 3}{4} = \\frac{11}{4}$.",
                    "Eine **gemischte Zahl** wie $2\\frac{3}{4}$ bedeutet $2 + \\frac{3}{4}$. Als **unechter Bruch** (Zähler mindestens so groß wie der Nenner) ist das $\\frac{2 \\cdot 4 + 3}{4} = \\frac{11}{4}$.",
                ),
            },
        ],
        tasks: [
            gen("reduce", rng => {
                const [p, q] = properFraction(rng, 12);
                const k = rng.int(2, 9);
                return {
                    kind: "number",
                    prompt: L(
                        m`Reduce $\\frac{${p * k}}{${q * k}}$ fully.`,
                        m`Kürze $\\frac{${p * k}}{${q * k}}$ vollständig.`,
                    ),
                    fields: [{ answer: `${p}/${q}`, form: "fraction" }],
                    explain: L(
                        m`$\\gcd(${p * k}, ${q * k}) = ${k}$: $\\frac{${p * k} : ${k}}{${q * k} : ${k}} = \\frac{${p}}{${q}}$`,
                        m`$\\gcd(${p * k}, ${q * k}) = ${k}$: $\\frac{${p * k} : ${k}}{${q * k} : ${k}} = \\frac{${p}}{${q}}$`,
                    ),
                };
            }),
            gen("expand", rng => {
                const [p, q] = properFraction(rng, 9);
                const k = rng.int(2, 8);
                return {
                    kind: "number",
                    prompt: L(
                        m`Expand $\\frac{${p}}{${q}}$ to the denominator $${q * k}$. What is the new numerator?`,
                        m`Erweitere $\\frac{${p}}{${q}}$ auf den Nenner $${q * k}$. Wie heißt der neue Zähler?`,
                    ),
                    fields: [{ answer: p * k, form: "integer" }],
                    explain: L(
                        m`$${q * k} : ${q} = ${k}$, so $\\frac{${p} \\cdot ${k}}{${q} \\cdot ${k}} = \\frac{${p * k}}{${q * k}}$.`,
                        m`$${q * k} : ${q} = ${k}$, also $\\frac{${p} \\cdot ${k}}{${q} \\cdot ${k}} = \\frac{${p * k}}{${q * k}}$.`,
                    ),
                };
            }),
            gen("equal", rng => {
                const [p, q] = properFraction(rng, 7);
                const k = rng.int(2, 6);
                // The third wrong option must not have the same value as the first (8/9 and 16/18).
                const clash = (p + k) * q * k === (p * k + 1) * (q + k);
                const wrong = [
                    `$\\frac{${p + k}}{${q + k}}$`,
                    `$\\frac{${p * k}}{${q * k + 1}}$`,
                    `$\\frac{${clash ? p * k - 1 : p * k + 1}}{${q * k}}$`,
                ];
                return {
                    kind: "choice",
                    prompt: L(
                        m`Which fraction has the same value as $\\frac{${p}}{${q}}$?`,
                        m`Welcher Bruch hat denselben Wert wie $\\frac{${p}}{${q}}$?`,
                    ),
                    options: choices(rng, `$\\frac{${p * k}}{${q * k}}$`, [
                        {
                            label: wrong[0]!,
                            why: L(
                                "Adding the same number to top and bottom changes the value.",
                                "Dieselbe Zahl zu Zähler und Nenner addieren ändert den Wert.",
                            ),
                        },
                        wrong[1]!,
                        wrong[2]!,
                    ]),
                    explain: L(
                        m`Expanded by $${k}$: $\\frac{${p * k}}{${q * k}}$.`,
                        m`Mit $${k}$ erweitert: $\\frac{${p * k}}{${q * k}}$.`,
                    ),
                };
            }),
            gen("mixed", rng => {
                const q = rng.int(2, 9);
                const whole = rng.int(1, 5);
                const p = rng.int(1, q - 1);
                const top = whole * q + p;
                const [a, b] = reduce(top, q);
                return {
                    kind: "number",
                    prompt: L(
                        m`Write $${whole}\\frac{${p}}{${q}}$ as an improper fraction (fully reduced).`,
                        m`Schreibe $${whole}\\frac{${p}}{${q}}$ als unechten Bruch (vollständig gekürzt).`,
                    ),
                    fields: [{ answer: fracInput(a, b), form: "fraction", noMixed: true }],
                    explain: L(
                        m`$${whole}\\frac{${p}}{${q}} = \\frac{${whole} \\cdot ${q} + ${p}}{${q}} = ${fracSteps(top, q)}$`,
                        m`$${whole}\\frac{${p}}{${q}} = \\frac{${whole} \\cdot ${q} + ${p}}{${q}} = ${fracSteps(top, q)}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "add-fractions",
        title: L("Adding and subtracting fractions", "Brüche addieren und subtrahieren"),
        summary: L(
            "Common denominator first, then add the numerators.",
            "Erst den gemeinsamen Nenner, dann die Zähler addieren.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "You can only add parts of the same size. With equal denominators, add the numerators and keep the denominator: $\\frac{2}{7} + \\frac{3}{7} = \\frac{5}{7}$.",
                    "Addieren kannst du nur gleich große Teile. Bei gleichen Nennern addierst du die Zähler und behältst den Nenner: $\\frac{2}{7} + \\frac{3}{7} = \\frac{5}{7}$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "With different denominators, expand both to a **common denominator**, best the lcm of the denominators:",
                    "Bei verschiedenen Nennern erweiterst du beide auf einen **Hauptnenner**, am besten das kgV der Nenner:",
                ),
            },
            { type: "math", tex: "\\frac{3}{4} + \\frac{1}{6} = \\frac{9}{12} + \\frac{2}{12} = \\frac{11}{12}" },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Never add denominators: $\\frac{1}{2} + \\frac{1}{2}$ is $1$, not $\\frac{2}{4}$.",
                    "Nenner werden nie addiert: $\\frac{1}{2} + \\frac{1}{2}$ ist $1$, nicht $\\frac{2}{4}$.",
                ),
            },
        ],
        tasks: [
            gen("same-denominator", rng => {
                const q = rng.int(5, 15);
                const a = rng.int(1, q - 2);
                const b = rng.int(1, q - a - 1);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\frac{${a}}{${q}} + \\frac{${b}}{${q}}$ (fully reduced).`,
                        m`Berechne $\\frac{${a}}{${q}} + \\frac{${b}}{${q}}$ (vollständig gekürzt).`,
                    ),
                    fields: [{ answer: fracInput(a + b, q), form: "fraction" }],
                    explain: L(
                        m`Same denominator, so add the numerators: $\\frac{${a} + ${b}}{${q}} = ${fracSteps(a + b, q)}$`,
                        m`Gleicher Nenner, also die Zähler addieren: $\\frac{${a} + ${b}}{${q}} = ${fracSteps(a + b, q)}$`,
                    ),
                };
            }),
            gen("add", rng => {
                const [a, b] = properFraction(rng, 8);
                let [c, d] = properFraction(rng, 8);
                while (d === b) [c, d] = properFraction(rng, 8);
                const common = lcm(b, d);
                const top = (a * common) / b + (c * common) / d;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\frac{${a}}{${b}} + \\frac{${c}}{${d}}$ (fully reduced).`,
                        m`Berechne $\\frac{${a}}{${b}} + \\frac{${c}}{${d}}$ (vollständig gekürzt).`,
                    ),
                    fields: [{ answer: fracInput(top, common), form: "fraction" }],
                    hint: L(m`A common denominator is $${common}$.`, m`Ein Hauptnenner ist $${common}$.`),
                    explain: L(
                        m`$\\frac{${(a * common) / b}}{${common}} + \\frac{${(c * common) / d}}{${common}} = ${fracSteps(top, common)}$`,
                        m`$\\frac{${(a * common) / b}}{${common}} + \\frac{${(c * common) / d}}{${common}} = ${fracSteps(top, common)}$`,
                    ),
                };
            }),
            gen("subtract", rng => {
                let [a, b] = properFraction(rng, 9);
                let [c, d] = properFraction(rng, 9);
                while (d === b || a * d <= c * b) {
                    [a, b] = properFraction(rng, 9);
                    [c, d] = properFraction(rng, 9);
                }
                const common = lcm(b, d);
                const top = (a * common) / b - (c * common) / d;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\frac{${a}}{${b}} - \\frac{${c}}{${d}}$ (fully reduced).`,
                        m`Berechne $\\frac{${a}}{${b}} - \\frac{${c}}{${d}}$ (vollständig gekürzt).`,
                    ),
                    fields: [{ answer: fracInput(top, common), form: "fraction" }],
                    explain: L(
                        m`$\\frac{${(a * common) / b}}{${common}} - \\frac{${(c * common) / d}}{${common}} = ${fracSteps(top, common)}$`,
                        m`$\\frac{${(a * common) / b}}{${common}} - \\frac{${(c * common) / d}}{${common}} = ${fracSteps(top, common)}$`,
                    ),
                };
            }),
            gen("mistake", rng => {
                const [a, b] = properFraction(rng, 6);
                let [c, d] = properFraction(rng, 6);
                while (d === b) [c, d] = properFraction(rng, 6);
                const common = lcm(b, d);
                const top = (a * common) / b + (c * common) / d;
                return {
                    kind: "choice",
                    prompt: L(
                        m`What is $\\frac{${a}}{${b}} + \\frac{${c}}{${d}}$?`,
                        m`Was ist $\\frac{${a}}{${b}} + \\frac{${c}}{${d}}$?`,
                    ),
                    options: choices(rng, `$${fracTex(top, common)}$`, [
                        {
                            label: `$${fracTex(a + c, b + d)}$`,
                            why: L(
                                "Numerators and denominators were added separately. Denominators are never added.",
                                "Zähler und Nenner wurden einzeln addiert. Nenner werden nie addiert.",
                            ),
                        },
                        `$${fracTex(a + c, common)}$`,
                        `$${fracTex(a * c, b * d)}$`,
                    ]),
                    explain: L(
                        m`Common denominator $${common}$: $${fracSteps(top, common)}$.`,
                        m`Hauptnenner $${common}$: $${fracSteps(top, common)}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "multiply-fractions",
        title: L("Multiplying and dividing fractions", "Brüche multiplizieren und dividieren"),
        summary: L(
            "Top times top, bottom times bottom. Dividing is multiplying by the reciprocal.",
            "Zähler mal Zähler, Nenner mal Nenner. Teilen heißt mit dem Kehrwert malnehmen.",
        ),
        lesson: [
            {
                type: "math",
                tex: [
                    "\\frac{a}{b} \\cdot \\frac{c}{d} = \\frac{a \\cdot c}{b \\cdot d}",
                    "\\frac{a}{b} : \\frac{c}{d} = \\frac{a}{b} \\cdot \\frac{d}{c}",
                ],
            },
            {
                type: "text",
                text: L(
                    "Multiplying needs no common denominator. Reduce crosswise **before** multiplying to keep the numbers small: $\\frac{4}{9} \\cdot \\frac{3}{8} = \\frac{1}{3} \\cdot \\frac{1}{2} = \\frac{1}{6}$.",
                    "Beim Multiplizieren braucht es keinen Hauptnenner. Kürze **vor** dem Malnehmen über Kreuz, dann bleiben die Zahlen klein: $\\frac{4}{9} \\cdot \\frac{3}{8} = \\frac{1}{3} \\cdot \\frac{1}{2} = \\frac{1}{6}$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "The **reciprocal** swaps numerator and denominator: the reciprocal of $\\frac{2}{5}$ is $\\frac{5}{2}$. Dividing by a fraction is multiplying by its reciprocal.",
                    "Der **Kehrwert** vertauscht Zähler und Nenner: Der Kehrwert von $\\frac{2}{5}$ ist $\\frac{5}{2}$. Durch einen Bruch teilen heißt mit seinem Kehrwert malnehmen.",
                ),
            },
        ],
        tasks: [
            gen("multiply", rng => {
                const [a, b] = properFraction(rng, 9);
                const [c, d] = properFraction(rng, 9);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\frac{${a}}{${b}} \\cdot \\frac{${c}}{${d}}$ (fully reduced).`,
                        m`Berechne $\\frac{${a}}{${b}} \\cdot \\frac{${c}}{${d}}$ (vollständig gekürzt).`,
                    ),
                    fields: [{ answer: fracInput(a * c, b * d), form: "fraction" }],
                    explain: L(
                        m`$\\frac{${a} \\cdot ${c}}{${b} \\cdot ${d}} = ${fracSteps(a * c, b * d)}$`,
                        m`$\\frac{${a} \\cdot ${c}}{${b} \\cdot ${d}} = ${fracSteps(a * c, b * d)}$`,
                    ),
                };
            }),
            gen("divide", rng => {
                const [a, b] = properFraction(rng, 9);
                const [c, d] = properFraction(rng, 9);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $\\frac{${a}}{${b}} : \\frac{${c}}{${d}}$ (fully reduced).`,
                        m`Berechne $\\frac{${a}}{${b}} : \\frac{${c}}{${d}}$ (vollständig gekürzt).`,
                    ),
                    fields: [{ answer: fracInput(a * d, b * c), form: "fraction" }],
                    hint: L(
                        "Multiply by the reciprocal of the second fraction.",
                        "Multipliziere mit dem Kehrwert des zweiten Bruchs.",
                    ),
                    explain: L(
                        m`$\\frac{${a}}{${b}} \\cdot \\frac{${d}}{${c}} = ${fracSteps(a * d, b * c)}$`,
                        m`$\\frac{${a}}{${b}} \\cdot \\frac{${d}}{${c}} = ${fracSteps(a * d, b * c)}$`,
                    ),
                };
            }),
            gen("whole", rng => {
                const [a, b] = properFraction(rng, 9);
                const n = rng.int(2, 12);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $${n} \\cdot \\frac{${a}}{${b}}$ (fully reduced).`,
                        m`Berechne $${n} \\cdot \\frac{${a}}{${b}}$ (vollständig gekürzt).`,
                    ),
                    fields: [{ answer: fracInput(n * a, b), form: "fraction" }],
                    explain: L(
                        m`$\\frac{${n} \\cdot ${a}}{${b}} = ${fracTex(n * a, b)}$`,
                        m`$\\frac{${n} \\cdot ${a}}{${b}} = ${fracTex(n * a, b)}$`,
                    ),
                };
            }),
            gen("reciprocal", rng => {
                const [a, b] = properFraction(rng, 12);
                return {
                    kind: "choice",
                    prompt: L(
                        m`What is the reciprocal of $\\frac{${a}}{${b}}$?`,
                        m`Was ist der Kehrwert von $\\frac{${a}}{${b}}$?`,
                    ),
                    options: choices(rng, `$${fracTex(b, a)}$`, [
                        `$-\\frac{${a}}{${b}}$`,
                        `$\\frac{${a + b}}{${b}}$`,
                        `$${fracTex(b - a, b)}$`,
                    ]),
                    explain: L(
                        m`Swap numerator and denominator: $${fracTex(b, a)}$. Check: $\\frac{${a}}{${b}} \\cdot ${fracTex(b, a)} = 1$.`,
                        m`Zähler und Nenner tauschen: $${fracTex(b, a)}$. Probe: $\\frac{${a}}{${b}} \\cdot ${fracTex(b, a)} = 1$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "decimals",
        title: L("Decimals", "Dezimalzahlen"),
        summary: L(
            "From fraction to decimal and back, and calculating with decimals.",
            "Vom Bruch zur Dezimalzahl und zurück, und Rechnen mit Dezimalzahlen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "The digits after the decimal point are tenths, hundredths, thousandths: $0.375 = \\frac{375}{1000} = \\frac{3}{8}$.",
                    "Die Stellen nach dem Komma sind Zehntel, Hundertstel, Tausendstel: $0.375 = \\frac{375}{1000} = \\frac{3}{8}$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "Fraction to decimal: divide numerator by denominator. If the fully reduced denominator has only the prime factors 2 and 5, the decimal terminates; otherwise it repeats: $\\frac{1}{3} = 0.\\overline{3}$.",
                    "Bruch zur Dezimalzahl: Zähler durch Nenner teilen. Hat der vollständig gekürzte Nenner nur die Primfaktoren 2 und 5, bricht die Dezimalzahl ab, sonst ist sie periodisch: $\\frac{1}{3} = 0.\\overline{3}$.",
                ),
            },
            {
                type: "table",
                head: [
                    "$\\frac{1}{2}$",
                    "$\\frac{1}{4}$",
                    "$\\frac{3}{4}$",
                    "$\\frac{1}{5}$",
                    "$\\frac{1}{8}$",
                    "$\\frac{1}{10}$",
                ],
                rows: [["$0.5$", "$0.25$", "$0.75$", "$0.2$", "$0.125$", "$0.1$"]],
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "Multiplying decimals: multiply as whole numbers, then count the decimal places of both factors. $0.3 \\cdot 0.04 = 0.012$ (1 + 2 = 3 places).",
                    "Dezimalzahlen multiplizieren: wie ganze Zahlen rechnen, dann die Nachkommastellen beider Faktoren zählen. $0.3 \\cdot 0.04 = 0.012$ (1 + 2 = 3 Stellen).",
                ),
            },
        ],
        tasks: [
            gen("to-decimal", rng => {
                const q = rng.pick([2, 4, 5, 8, 10, 20, 25]);
                const p = rng.int(1, q - 1);
                return {
                    kind: "number",
                    prompt: L(
                        m`Write $\\frac{${p}}{${q}}$ as a decimal.`,
                        m`Schreibe $\\frac{${p}}{${q}}$ als Dezimalzahl.`,
                    ),
                    fields: [{ answer: p / q, form: "decimal" }],
                    explain: L(m`$${p} : ${q} = ${num(p / q)}$`, m`$${p} : ${q} = ${num(p / q)}$`),
                };
            }),
            gen("to-fraction", rng => {
                const value = rng.pick([0.2, 0.4, 0.6, 0.8, 0.25, 0.75, 0.125, 0.375, 0.625, 0.05, 0.35, 0.45, 0.15]);
                const thousand = Math.round(value * 1000);
                // The denominator the decimal shows: tenths, hundredths or thousandths.
                const power = thousand % 100 === 0 ? 10 : thousand % 10 === 0 ? 100 : 1000;
                const shown = (thousand * power) / 1000;
                return {
                    kind: "number",
                    prompt: L(
                        m`Write $${num(value)}$ as a fully reduced fraction.`,
                        m`Schreibe $${num(value)}$ als vollständig gekürzten Bruch.`,
                    ),
                    fields: [{ answer: fracInput(thousand, 1000), form: "fraction" }],
                    explain: L(
                        m`$${num(value)} = \\frac{${shown}}{${power}} = ${fracTex(thousand, 1000)}$`,
                        m`$${num(value)} = \\frac{${shown}}{${power}} = ${fracTex(thousand, 1000)}$`,
                    ),
                };
            }),
            gen("multiply", rng => {
                const a = rng.int(2, 9) / 10;
                const b = rng.int(2, 99) / 100;
                return {
                    kind: "number",
                    prompt: L(m`Calculate $${num(a)} \\cdot ${num(b)}$.`, m`Berechne $${num(a)} \\cdot ${num(b)}$.`),
                    fields: [{ answer: round(a * b, 6) }],
                    explain: L(
                        m`$${Math.round(a * 10)} \\cdot ${Math.round(b * 100)} = ${Math.round(a * 10) * Math.round(b * 100)}$, 3 decimal places: $${num(round(a * b, 6))}$.`,
                        m`$${Math.round(a * 10)} \\cdot ${Math.round(b * 100)} = ${Math.round(a * 10) * Math.round(b * 100)}$, 3 Nachkommastellen: $${num(round(a * b, 6))}$.`,
                    ),
                };
            }),
            gen("order", rng => {
                const values = rng.shuffle([0.5, 0.45, 0.405, 0.54, 0.054, 0.4, 0.55]).slice(0, 4);
                const max = Math.max(...values);
                return {
                    kind: "choice",
                    prompt: L("Which decimal is the largest?", "Welche Dezimalzahl ist am größten?"),
                    options: choices(
                        rng,
                        `$${num(max)}$`,
                        values.filter(v => v !== max).map(v => `$${num(v)}$`),
                    ),
                    explain: L(
                        "Compare place by place after the decimal point: tenths first, then hundredths.",
                        "Vergleiche Stelle für Stelle nach dem Komma: erst die Zehntel, dann die Hundertstel.",
                    ),
                };
            }),
        ],
    },
    {
        id: "decimal-addition",
        title: L("Adding and subtracting decimals", "Dezimalzahlen addieren und subtrahieren"),
        summary: L(
            "Line up the decimal points, fill empty places with zeros, then calculate as usual.",
            "Komma unter Komma, leere Stellen mit Nullen füllen, dann wie gewohnt rechnen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "To add or subtract decimals, write them under each other so that the **decimal points line up**: ones under ones, tenths under tenths, hundredths under hundredths. Then calculate column by column from the right, as with whole numbers.",
                    "Zum Addieren und Subtrahieren schreibst du Dezimalzahlen so untereinander, dass **Komma unter Komma** steht: Einer unter Einer, Zehntel unter Zehntel, Hundertstel unter Hundertstel. Dann rechnest du Spalte für Spalte von rechts, wie bei ganzen Zahlen.",
                ),
            },
            {
                type: "table",
                ltr: true,
                head: ["", L("ones", "Einer", "place value"), L("tenths", "Zehntel"), L("hundredths", "Hundertstel")],
                rows: [
                    ["", "$3$", "$7$", "$0$"],
                    ["$+$", "$0$", "$8$", "$5$"],
                    ["$=$", "$4$", "$5$", "$5$"],
                ],
                caption: L("$3.7 + 0.85 = 4.55$", "$3.7 + 0.85 = 4.55$"),
            },
            {
                type: "text",
                text: L(
                    "An empty place counts as zero: $3.7 = 3.70$. Zeros at the end, after the point, do not change the value. A whole number has its point at the end: $5 = 5.00$. A column that reaches $10$ carries into the next place to the left: $7$ tenths and $8$ tenths are $15$ tenths, which is $1$ one and $5$ tenths.",
                    "Eine leere Stelle zählt als Null: $3.7 = 3.70$. Nullen am Ende, nach dem Komma, ändern den Wert nicht. Eine ganze Zahl hat ihr Komma am Ende: $5 = 5.00$. Erreicht eine Spalte $10$, gibt es einen Übertrag in die Stelle links daneben: $7$ Zehntel und $8$ Zehntel sind $15$ Zehntel, also $1$ Einer und $5$ Zehntel.",
                ),
            },
            {
                type: "example",
                title: L("$5 - 1.37$", "$5 - 1.37$"),
                steps: [
                    L("Write $5$ as $5.00$.", "Schreibe $5$ als $5.00$."),
                    L(
                        "$5.00$ is $4$ ones, $9$ tenths and $10$ hundredths.",
                        "$5.00$ sind $4$ Einer, $9$ Zehntel und $10$ Hundertstel.",
                    ),
                    L(
                        "Take away column by column: $10 - 7 = 3$, $9 - 3 = 6$, $4 - 1 = 3$.",
                        "Spalte für Spalte abziehen: $10 - 7 = 3$, $9 - 3 = 6$, $4 - 1 = 3$.",
                    ),
                    L("$5 - 1.37 = 3.63$. Check: $3.63 + 1.37 = 5$.", "$5 - 1.37 = 3.63$. Probe: $3.63 + 1.37 = 5$."),
                ],
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Line up the points, not the last digits: $3.7 + 0.85$ is $4.55$, not $1.22$.",
                    "Komma unter Komma, nicht die letzten Ziffern untereinander: $3.7 + 0.85$ ist $4.55$, nicht $1.22$.",
                ),
            },
        ],
        tasks: [
            gen("add", rng => {
                // In hundredths, so that no float noise creeps in.
                const a = rng.int(11, 99) * 10;
                const b = rng.int(10, 99) * 10 + rng.int(1, 9);
                const sum = (a + b) / 100;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $${num(a / 100)} + ${num(b / 100)}$.`,
                        m`Berechne $${num(a / 100)} + ${num(b / 100)}$.`,
                    ),
                    fields: [{ answer: sum }],
                    hint: L("Line up the decimal points.", "Schreibe Komma unter Komma."),
                    explain: L(
                        m`$${(a / 100).toFixed(2)} + ${(b / 100).toFixed(2)} = ${sum.toFixed(2)}$`,
                        m`$${(a / 100).toFixed(2)} + ${(b / 100).toFixed(2)} = ${sum.toFixed(2)}$`,
                    ),
                };
            }),
            gen("subtract", rng => {
                const whole = rng.int(3, 20);
                const a = rng.bool() ? whole * 100 : whole * 100 + rng.int(1, 9) * 10;
                const b = rng.int(1, whole - 1) * 100 + rng.int(1, 9) * 10 + rng.int(1, 9);
                const difference = (a - b) / 100;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $${num(a / 100)} - ${num(b / 100)}$.`,
                        m`Berechne $${num(a / 100)} - ${num(b / 100)}$.`,
                    ),
                    fields: [{ answer: difference }],
                    hint: L("Fill the empty places with zeros first.", "Fülle zuerst die leeren Stellen mit Nullen."),
                    explain: L(
                        m`$${(a / 100).toFixed(2)} - ${(b / 100).toFixed(2)} = ${difference.toFixed(2)}$`,
                        m`$${(a / 100).toFixed(2)} - ${(b / 100).toFixed(2)} = ${difference.toFixed(2)}$`,
                    ),
                };
            }),
            gen("change", rng => {
                const note = rng.pick([10, 20]);
                const first = rng.int(21, 95) * 5;
                const second = rng.int(21, 95) * 5;
                const change = (note * 100 - first - second) / 100;
                const euros = (cents: number) => (cents / 100).toFixed(2);
                return {
                    kind: "number",
                    prompt: L(
                        m`You buy a book for $${euros(first)}$ € and a pen for $${euros(second)}$ €. You pay with a $${note}$ € note. How much change do you get?`,
                        m`Du kaufst ein Buch für $${euros(first)}$ € und einen Stift für $${euros(second)}$ €. Du zahlst mit einem $${note}$-€-Schein. Wie viel Wechselgeld bekommst du?`,
                    ),
                    fields: [{ answer: change, unit: "€" }],
                    explain: L(
                        m`Together $${euros(first)} + ${euros(second)} = ${euros(first + second)}$ €. Change: $${note}.00 - ${euros(first + second)} = ${change.toFixed(2)}$ €.`,
                        m`Zusammen $${euros(first)} + ${euros(second)} = ${euros(first + second)}$ €. Wechselgeld: $${note}.00 - ${euros(first + second)} = ${change.toFixed(2)}$ €.`,
                    ),
                };
            }),
            gen("missing", rng => {
                const a = rng.int(11, 89) * 10;
                const b = rng.int(10, 79) * 10 + rng.int(1, 9);
                const total = a + b;
                return {
                    kind: "number",
                    prompt: L(
                        m`Which number has to be added to $${num(a / 100)}$ to get $${num(total / 100)}$?`,
                        m`Welche Zahl muss man zu $${num(a / 100)}$ addieren, um $${num(total / 100)}$ zu erhalten?`,
                    ),
                    fields: [{ answer: b / 100 }],
                    hint: L("Subtract.", "Subtrahiere."),
                    explain: L(
                        m`$${(total / 100).toFixed(2)} - ${(a / 100).toFixed(2)} = ${(b / 100).toFixed(2)}$`,
                        m`$${(total / 100).toFixed(2)} - ${(a / 100).toFixed(2)} = ${(b / 100).toFixed(2)}$`,
                    ),
                };
            }),
            gen("line-up", rng => {
                // a has one place after the point, b two: lining up the last digits gives a wrong sum.
                const a = rng.int(2, 8) * 10 + rng.int(1, 9);
                const b = rng.int(1, 8) * 10 + rng.int(1, 9);
                const right = (a * 10 + b) / 100;
                const wrong = (a + b) / 100;
                return {
                    kind: "choice",
                    prompt: L(
                        m`What is $${num(a / 10)} + ${num(b / 100)}$?`,
                        m`Was ergibt $${num(a / 10)} + ${num(b / 100)}$?`,
                    ),
                    options: choices(rng, `$${num(right)}$`, [
                        {
                            label: `$${num(wrong)}$`,
                            why: L(
                                "The last digits were written under each other. Line up the decimal points.",
                                "Die letzten Ziffern wurden untereinander geschrieben. Komma muss unter Komma stehen.",
                            ),
                        },
                        `$${num((a + b) / 10)}$`,
                        `$${num((a * 10 - b) / 100)}$`,
                        `$${num((a * 10 + b + 10) / 100)}$`,
                    ]),
                    explain: L(
                        m`$${(a / 10).toFixed(2)} + ${(b / 100).toFixed(2)} = ${right.toFixed(2)}$`,
                        m`$${(a / 10).toFixed(2)} + ${(b / 100).toFixed(2)} = ${right.toFixed(2)}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "percent",
        title: L("Percentages", "Prozentrechnung"),
        summary: L(
            "Base, part and rate: one formula, three questions.",
            "Grundwert, Prozentwert und Prozentsatz: eine Formel, drei Fragen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Per cent means hundredths: $p\\,\\% = \\frac{p}{100}$. Three quantities belong together: the **base** $G$, the **rate** $p\\,\\%$ and the **part** $W$.",
                    "Prozent heißt Hundertstel: $p\\,\\% = \\frac{p}{100}$. Drei Größen gehören zusammen: der **Grundwert** $G$, der **Prozentsatz** $p\\,\\%$ und der **Prozentwert** $W$.",
                ),
            },
            {
                type: "math",
                tex: ["W = G \\cdot \\frac{p}{100}", "G = \\frac{W \\cdot 100}{p} \\qquad p = \\frac{W}{G} \\cdot 100"],
            },
            {
                type: "example",
                title: L(
                    "18 of 24 pupils ride a bike. What percentage is that?",
                    "18 von 24 Schülern fahren Rad. Wie viel Prozent sind das?",
                ),
                steps: [
                    L("$\\frac{18}{24} = 0.75$", "$\\frac{18}{24} = 0.75$"),
                    L("$0.75 = 75\\,\\%$", "$0.75 = 75\\,\\%$"),
                ],
            },
        ],
        tasks: [
            gen("part", rng => {
                const p = rng.pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80]);
                const g = rng.int(2, 40) * 20;
                return {
                    kind: "number",
                    prompt: L(m`How much is $${p}\\,\\%$ of $${g}$?`, m`Wie viel sind $${p}\\,\\%$ von $${g}$?`),
                    fields: [{ answer: (g * p) / 100 }],
                    explain: L(
                        m`$${g} \\cdot \\frac{${p}}{100} = ${num((g * p) / 100)}$`,
                        m`$${g} \\cdot \\frac{${p}}{100} = ${num((g * p) / 100)}$`,
                    ),
                };
            }),
            gen("rate", rng => {
                const drawn = rng.pick([20, 25, 40, 50, 80, 200]);
                // Only percentages that give a whole number of pupils.
                const p = rng.pick([5, 10, 15, 20, 30, 35, 45, 60, 70, 85].filter(rate => (drawn * rate) % 100 === 0));
                // The sentence speaks of several pupils: 2 of 40 instead of 1 of 20.
                const g = drawn * p === 100 ? drawn * 2 : drawn;
                const w = (g * p) / 100;
                return {
                    kind: "number",
                    prompt: L(
                        m`${num(w)} of ${g} pupils have a pet. What percentage is that?`,
                        m`${num(w)} von ${g} Schülerinnen und Schülern haben ein Haustier. Wie viel Prozent sind das?`,
                    ),
                    fields: [{ answer: p, unit: "%" }],
                    explain: L(
                        m`$\\frac{${num(w)}}{${g}} \\cdot 100 = ${p}\\,\\%$`,
                        m`$\\frac{${num(w)}}{${g}} \\cdot 100 = ${p}\\,\\%$`,
                    ),
                };
            }),
            gen("base", rng => {
                const p = rng.pick([10, 20, 25, 40, 50]);
                const g = rng.int(3, 30) * 10;
                const w = (g * p) / 100;
                return {
                    kind: "number",
                    prompt: L(
                        m`$${p}\\,\\%$ of a number is $${num(w)}$. What is the number?`,
                        m`$${p}\\,\\%$ einer Zahl sind $${num(w)}$. Wie heißt die Zahl?`,
                    ),
                    fields: [{ answer: g }],
                    explain: L(
                        m`$G = \\frac{${num(w)} \\cdot 100}{${p}} = ${g}$`,
                        m`$G = \\frac{${num(w)} \\cdot 100}{${p}} = ${g}$`,
                    ),
                };
            }),
            gen("fraction-percent", rng => {
                const [p, q] = rng.pick([
                    [1, 2],
                    [1, 4],
                    [3, 4],
                    [1, 5],
                    [2, 5],
                    [3, 5],
                    [1, 10],
                    [7, 10],
                    [1, 20],
                    [1, 8],
                ] as [number, number][]);
                return {
                    kind: "choice",
                    prompt: L(
                        m`Which percentage equals $\\frac{${p}}{${q}}$?`,
                        m`Welcher Prozentsatz entspricht $\\frac{${p}}{${q}}$?`,
                    ),
                    options: choices(rng, `$${num((100 * p) / q)}\\,\\%$`, [
                        {
                            label: `$${p}${q}\\,\\%$`,
                            why: L(
                                "Writing numerator and denominator next to each other is not a percentage. Divide first.",
                                "Zähler und Nenner hintereinanderschreiben ergibt keinen Prozentsatz. Teile zuerst.",
                            ),
                        },
                        {
                            label: `$${num((10 * p) / q)}\\,\\%$`,
                            why: L(
                                "Percent means hundredths: multiply the decimal by 100, not by 10.",
                                "Prozent heißt Hundertstel: Die Dezimalzahl wird mit 100 multipliziert, nicht mit 10.",
                            ),
                        },
                        `$${q * 10}\\,\\%$`,
                        `$${num((100 * p) / q + 5)}\\,\\%$`,
                    ]),
                    explain: L(
                        m`$\\frac{${p}}{${q}} = ${num(p / q)} = ${num((100 * p) / q)}\\,\\%$`,
                        m`$\\frac{${p}}{${q}} = ${num(p / q)} = ${num((100 * p) / q)}\\,\\%$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "percent-change",
        title: L("Increase, discount, VAT", "Zunahme, Rabatt, Mehrwertsteuer"),
        summary: L(
            "Growth factors: plus 19 % is times 1.19, minus 30 % is times 0.7.",
            "Wachstumsfaktoren: plus 19 % heißt mal 1,19, minus 30 % heißt mal 0,7.",
        ),
        calculator: true,
        lesson: [
            {
                type: "text",
                text: L(
                    "A change by $p\\,\\%$ is one multiplication with the **growth factor** $q$: increase $q = 1 + \\frac{p}{100}$, decrease $q = 1 - \\frac{p}{100}$.",
                    "Eine Änderung um $p\\,\\%$ ist eine einzige Multiplikation mit dem **Wachstumsfaktor** $q$: Zunahme $q = 1 + \\frac{p}{100}$, Abnahme $q = 1 - \\frac{p}{100}$.",
                ),
            },
            {
                type: "example",
                title: L("A jacket costs 80 €, discount 25 %", "Eine Jacke kostet 80 €, 25 % Rabatt"),
                steps: [
                    L("$q = 1 - 0.25 = 0.75$", "$q = 1 - 0.25 = 0.75$"),
                    L("$80 \\cdot 0.75 = 60$ €", "$80 \\cdot 0.75 = 60$ €"),
                ],
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "+20 % and then −20 % is not the old price: $1.2 \\cdot 0.8 = 0.96$, 4 % less. And to go back from a price with VAT, divide: $119 : 1.19 = 100$.",
                    "+20 % und danach −20 % ist nicht der alte Preis: $1.2 \\cdot 0.8 = 0.96$, also 4 % weniger. Und vom Preis mit Mehrwertsteuer zurück rechnest du mit Division: $119 : 1.19 = 100$.",
                ),
            },
        ],
        tasks: [
            gen("discount", rng => {
                const price = rng.int(4, 40) * 5;
                const p = rng.pick([10, 15, 20, 25, 30, 40]);
                return {
                    kind: "number",
                    prompt: L(
                        m`A pair of shoes costs ${price} €. In the sale there is ${p} % off. What is the new price?`,
                        m`Ein Paar Schuhe kostet ${price} €. Im Schlussverkauf gibt es ${p} % Rabatt. Wie hoch ist der neue Preis?`,
                    ),
                    fields: [{ answer: round(price * (1 - p / 100), 2), tol: 0.005, unit: "€" }],
                    explain: L(
                        m`$${price} \\cdot ${num(1 - p / 100)} = ${num(round(price * (1 - p / 100), 2))}$ €`,
                        m`$${price} \\cdot ${num(1 - p / 100)} = ${num(round(price * (1 - p / 100), 2))}$ €`,
                    ),
                };
            }),
            gen("vat", rng => {
                const net = rng.int(10, 200);
                return {
                    kind: "number",
                    prompt: L(
                        m`A net price is ${net} €. What does it cost with 19 % VAT? (to the cent)`,
                        m`Ein Nettopreis beträgt ${net} €. Was kostet es mit 19 % Mehrwertsteuer? (auf den Cent)`,
                    ),
                    fields: [{ answer: round(net * 1.19, 2), tol: 0.005, unit: "€" }],
                    explain: L(
                        m`$${net} \\cdot 1.19 = ${num(round(net * 1.19, 2))}$ €`,
                        m`$${net} \\cdot 1.19 = ${num(round(net * 1.19, 2))}$ €`,
                    ),
                };
            }),
            gen("back", rng => {
                const net = rng.int(10, 120);
                const gross = round(net * 1.19, 2);
                return {
                    kind: "number",
                    prompt: L(
                        m`A price including 19 % VAT is $${num(gross)}$ €. What was the net price?`,
                        m`Ein Preis einschließlich 19 % Mehrwertsteuer beträgt $${num(gross)}$ €. Wie hoch war der Nettopreis?`,
                    ),
                    fields: [{ answer: net, tol: 0.01, unit: "€" }],
                    hint: L("Undo the multiplication by 1.19.", "Mache die Multiplikation mit 1,19 rückgängig."),
                    explain: L(m`$${num(gross)} : 1.19 = ${net}$ €`, m`$${num(gross)} : 1.19 = ${net}$ €`),
                };
            }),
            gen("factor", rng => {
                const p = rng.pick([3, 5, 8, 12, 15, 20, 35]);
                const up = rng.bool();
                const q = up ? 1 + p / 100 : 1 - p / 100;
                return {
                    kind: "number",
                    prompt: up
                        ? L(
                              m`What is the growth factor for an increase of ${p} %?`,
                              m`Wie heißt der Wachstumsfaktor für eine Zunahme um ${p} %?`,
                          )
                        : L(
                              m`What is the growth factor for a decrease of ${p} %?`,
                              m`Wie heißt der Wachstumsfaktor für eine Abnahme um ${p} %?`,
                          ),
                    fields: [{ label: "$q =$", answer: round(q, 4) }],
                    explain: L(
                        m`$q = 1 ${up ? "+" : "-"} ${num(p / 100)} = ${num(q)}$`,
                        m`$q = 1 ${up ? "+" : "-"} ${num(p / 100)} = ${num(q)}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "ratios",
        title: L("Ratios and the rule of three", "Verhältnisse und Dreisatz"),
        summary: L(
            "Proportional and inversely proportional quantities.",
            "Proportionale und antiproportionale Zuordnungen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Two quantities are **proportional** when doubling one doubles the other (price and amount). The rule of three goes via the value for **one** unit.",
                    "Zwei Größen sind **proportional**, wenn das Doppelte der einen das Doppelte der anderen ergibt (Preis und Menge). Der Dreisatz geht über den Wert für **eine** Einheit.",
                ),
            },
            {
                type: "example",
                title: L(
                    "3 kg of apples cost 7.50 €. What do 5 kg cost?",
                    "3 kg Äpfel kosten 7,50 €. Was kosten 5 kg?",
                ),
                steps: [
                    L("1 kg: $7.50 : 3 = 2.50$ €", "1 kg: $7.50 : 3 = 2.50$ €"),
                    L("5 kg: $2.50 \\cdot 5 = 12.50$ €", "5 kg: $2.50 \\cdot 5 = 12.50$ €"),
                ],
            },
            {
                type: "text",
                text: L(
                    "**Inversely proportional**: doubling one halves the other (workers and time). Then the product stays constant: 4 workers × 6 days = 3 workers × 8 days.",
                    "**Antiproportional**: Das Doppelte der einen ergibt die Hälfte der anderen (Arbeiter und Zeit). Dann bleibt das Produkt gleich: 4 Arbeiter × 6 Tage = 3 Arbeiter × 8 Tage.",
                ),
            },
            {
                type: "text",
                text: L(
                    "Sharing in the **ratio** $2 : 3$ means: one gets 2 parts, the other 3 parts, 5 parts in all. Of 40 €, one part is $40 : 5 = 8$ €, so they get 16 € and 24 €.",
                    "Im **Verhältnis** $2 : 3$ teilen heißt: Eine Person bekommt 2 Teile, die andere 3 Teile, zusammen 5 Teile. Von 40 € ist ein Teil $40 : 5 = 8$ €, also 16 € und 24 €.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [0, 8, 0, 20],
                    grid: 2,
                    items: [
                        { kind: "fn", expr: "2.5x", tone: "cyan", domain: [0, 8] },
                        { kind: "fn", expr: "24/x", tone: "lime", domain: [1.2, 8] },
                    ],
                },
                caption: L(
                    "Proportional: a line through the origin (yellow). Inversely proportional: a hyperbola (green).",
                    "Proportional: eine Gerade durch den Ursprung (gelb). Antiproportional: eine Hyperbel (grün).",
                ),
            },
        ],
        tasks: [
            gen("proportional", rng => {
                const unit = rng.int(2, 9) * 0.5;
                const a = rng.int(2, 6);
                let b = rng.int(3, 12);
                while (b === a) b = rng.int(3, 12);
                return {
                    kind: "number",
                    prompt: L(
                        m`${a} notebooks cost $${num(unit * a)}$ €. How much do ${b} notebooks cost?`,
                        m`${a} Hefte kosten $${num(unit * a)}$ €. Wie viel kosten ${b} Hefte?`,
                    ),
                    fields: [{ answer: unit * b, tol: 0.005, unit: "€" }],
                    explain: L(
                        m`One notebook: $${num(unit * a)} : ${a} = ${num(unit)}$ €; ${b} notebooks: $${num(unit)} \\cdot ${b} = ${num(unit * b)}$ €.`,
                        m`Ein Heft: $${num(unit * a)} : ${a} = ${num(unit)}$ €; ${b} Hefte: $${num(unit)} \\cdot ${b} = ${num(unit * b)}$ €.`,
                    ),
                };
            }),
            gen("inverse", rng => {
                const total = rng.pick([12, 24, 36, 48, 60]);
                const workers = [2, 3, 4, 6].filter(w => total % w === 0);
                const a = rng.pick(workers);
                let b = rng.pick(workers);
                while (b === a) b = rng.pick(workers);
                return {
                    kind: "number",
                    prompt: L(
                        m`${a} painters need ${total / a} days for a house. How many days do ${b} painters need (same speed)?`,
                        m`${a} Maler brauchen ${total / a} Tage für ein Haus. Wie viele Tage brauchen ${b} Maler (gleich schnell)?`,
                    ),
                    fields: [{ answer: total / b }],
                    explain: L(
                        m`The work is $${a} \\cdot ${total / a} = ${total}$ painter-days; $${total} : ${b} = ${total / b}$ days.`,
                        m`Die Arbeit sind $${a} \\cdot ${total / a} = ${total}$ Malertage; $${total} : ${b} = ${total / b}$ Tage.`,
                    ),
                };
            }),
            gen("which", rng => {
                const cases = [
                    {
                        what: L("number of tickets and total price", "Anzahl Eintrittskarten und Gesamtpreis"),
                        kind: "p",
                    },
                    {
                        what: L(
                            "speed and travel time for a fixed distance",
                            "Geschwindigkeit und Fahrzeit für eine feste Strecke",
                        ),
                        kind: "i",
                    },
                    {
                        what: L(
                            "litres of fuel and distance driven (constant consumption)",
                            "Liter Benzin und gefahrene Strecke (gleicher Verbrauch)",
                        ),
                        kind: "p",
                    },
                    {
                        what: L(
                            "number of people and share of a fixed prize",
                            "Anzahl Personen und Anteil an einem festen Gewinn",
                        ),
                        kind: "i",
                    },
                    { what: L("age and height of a child", "Alter und Größe eines Kindes"), kind: "n" },
                ];
                const c = rng.pick(cases);
                const labels = [
                    { label: L("proportional", "proportional"), k: "p" },
                    { label: L("inversely proportional", "antiproportional"), k: "i" },
                    {
                        label: L("neither", "keins von beiden", "neither proportional nor inversely proportional"),
                        k: "n",
                    },
                ];
                return {
                    kind: "choice",
                    prompt: L(m`How are these related: ${c.what}?`, m`Wie hängen diese Größen zusammen: ${c.what}?`),
                    options: labels.map(l =>
                        l.k === c.kind ? { label: l.label, correct: true as const } : { label: l.label },
                    ),
                    explain:
                        c.kind === "p"
                            ? L(
                                  "Double the one, double the other: proportional.",
                                  "Doppelt so viel von der einen, doppelt so viel von der anderen: proportional.",
                              )
                            : c.kind === "i"
                              ? L(
                                    "Double the one, half the other: inversely proportional.",
                                    "Doppelt so viel von der einen, halb so viel von der anderen: antiproportional.",
                                )
                              : L(
                                    "Neither rule holds: a child twice as old is not twice as tall.",
                                    "Keine Regel gilt: Ein doppelt so altes Kind ist nicht doppelt so groß.",
                                ),
                };
            }),
            gen("share", rng => {
                const a = rng.int(1, 5);
                let b = rng.int(1, 5);
                while (b === a) b = rng.int(1, 5);
                const parts = a + b;
                const total = parts * rng.int(3, 20);
                return {
                    kind: "number",
                    prompt: L(
                        m`Share ${total} € in the ratio ${a} : ${b}. How much does the first person get?`,
                        m`Teile ${total} € im Verhältnis ${a} : ${b}. Wie viel bekommt die erste Person?`,
                    ),
                    fields: [{ answer: (total / parts) * a, unit: "€" }],
                    explain: L(
                        m`${parts} parts, one part is $${total} : ${parts} = ${total / parts}$ €; $${a} \\cdot ${total / parts} = ${(total / parts) * a}$ €.`,
                        m`${parts} Teile, ein Teil sind $${total} : ${parts} = ${total / parts}$ €; $${a} \\cdot ${total / parts} = ${(total / parts) * a}$ €.`,
                    ),
                };
            }),
        ],
    },
];
