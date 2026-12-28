import { choices, gen, L, m, num, paren, same } from "./build";
import type { Level } from "./types";

/** Course 1, grade 5–6: whole numbers, the order of operations, divisibility, primes, integers, powers. */

const PLACES = [
    { name: L("ones", "Einer", "place value"), power: 0 },
    { name: L("tens", "Zehner", "place value"), power: 1 },
    { name: L("hundreds", "Hunderter", "place value"), power: 2 },
    { name: L("thousands", "Tausender", "place value"), power: 3 },
    { name: L("ten thousands", "Zehntausender", "place value"), power: 4 },
] as const;

/** Writes 45 678 with a thin space between groups of three, as print does. */
function grouped(value: number): string {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
}

function isPrime(n: number): boolean {
    if (n < 2) return false;
    for (let d = 2; d * d <= n; d += 1) if (n % d === 0) return false;
    return true;
}

function gcd(a: number, b: number): number {
    return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

const digitSum = (n: number) =>
    String(n)
        .split("")
        .reduce((sum, digit) => sum + Number(digit), 0);

export const NUMBERS: readonly Level[] = [
    {
        id: "place-value",
        title: L("Place value and rounding", "Stellenwerte und Runden"),
        summary: L(
            "Read big numbers digit by digit and round them sensibly.",
            "Große Zahlen Stelle für Stelle lesen und sinnvoll runden.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "Our numbers use **place value**: the same digit is worth more the further left it stands. In $4\\,725$ the $7$ is worth $700$, because it stands in the hundreds place.",
                    "Unsere Zahlen sind ein **Stellenwertsystem**: Dieselbe Ziffer ist mehr wert, je weiter links sie steht. In $4\\,725$ ist die $7$ genau $700$ wert, weil sie an der Hunderterstelle steht.",
                ),
            },
            {
                type: "table",
                ltr: true,
                head: [
                    L("Ten thousands", "Zehntausender"),
                    L("Thousands", "Tausender"),
                    L("Hundreds", "Hunderter"),
                    L("Tens", "Zehner"),
                    L("Ones", "Einer"),
                ],
                rows: [["$0$", "$4$", "$7$", "$2$", "$5$"]],
                caption: L(
                    "$4\\,725 = 4 \\cdot 1000 + 7 \\cdot 100 + 2 \\cdot 10 + 5$",
                    "$4\\,725 = 4 \\cdot 1000 + 7 \\cdot 100 + 2 \\cdot 10 + 5$",
                ),
            },
            {
                type: "text",
                text: L(
                    "To **round** to a place, look at the digit just to its right: $0$–$4$ rounds down, $5$–$9$ rounds up. Everything after the rounding place becomes zero.",
                    "Beim **Runden** auf eine Stelle schaust du auf die Ziffer direkt rechts daneben: $0$–$4$ wird abgerundet, $5$–$9$ aufgerundet. Alles hinter der Rundungsstelle wird null.",
                ),
            },
            {
                type: "example",
                title: L("Round $4\\,725$ to the nearest hundred", "Runde $4\\,725$ auf Hunderter"),
                steps: [
                    L(
                        "The hundreds digit is $7$; the digit to its right is $2$.",
                        "Die Hunderterziffer ist $7$, rechts daneben steht $2$.",
                    ),
                    L("$2$ is less than $5$: round down.", "$2$ ist kleiner als $5$: abrunden."),
                    L("$4\\,725 \\approx 4\\,700$", "$4\\,725 \\approx 4\\,700$"),
                ],
            },
        ],
        tasks: [
            gen("digit", rng => {
                const n = rng.int(10000, 99999);
                const place = rng.pick(PLACES);
                const digit = Math.floor(n / 10 ** place.power) % 10;
                return {
                    kind: "number",
                    prompt: L(
                        m`Which digit is in the **${place.name}** place of $${grouped(n)}$?`,
                        m`Welche Ziffer steht in $${grouped(n)}$ an der **${place.name}**stelle?`,
                    ),
                    fields: [{ answer: digit, form: "integer" }],
                    hint: L(
                        "Count from the right: ones, tens, hundreds, thousands …",
                        "Zähle von rechts: Einer, Zehner, Hunderter, Tausender …",
                    ),
                    explain: L(
                        m`$${grouped(n)}$: the ${place.name} digit is $${digit}$.`,
                        m`$${grouped(n)}$: An der ${place.name}stelle steht $${digit}$.`,
                    ),
                };
            }),
            gen("value", rng => {
                const n = rng.int(10000, 99999);
                const place = rng.pick(PLACES.slice(1));
                const digit = Math.floor(n / 10 ** place.power) % 10 || 1;
                const value = digit * 10 ** place.power;
                const fixed = n - (Math.floor(n / 10 ** place.power) % 10) * 10 ** place.power + value;
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the digit $${digit}$ in the ${place.name} place of $${grouped(fixed)}$ worth?`,
                        m`Wie viel ist die Ziffer $${digit}$ an der ${place.name}stelle von $${grouped(fixed)}$ wert?`,
                    ),
                    fields: [{ answer: value, form: "integer" }],
                    explain: L(
                        m`$${digit} \\cdot ${grouped(10 ** place.power)} = ${grouped(value)}$`,
                        m`$${digit} \\cdot ${grouped(10 ** place.power)} = ${grouped(value)}$`,
                    ),
                };
            }),
            gen("round", rng => {
                const n = rng.int(1000, 99999);
                const place = rng.pick(PLACES.slice(1, 4));
                const unit = 10 ** place.power;
                const rounded = Math.round(n / unit) * unit;
                const next = Math.floor(n / 10 ** (place.power - 1)) % 10;
                return {
                    kind: "number",
                    prompt:
                        place.power === 1
                            ? L(m`Round $${grouped(n)}$ to the nearest ten.`, m`Runde $${grouped(n)}$ auf Zehner.`)
                            : place.power === 2
                              ? L(
                                    m`Round $${grouped(n)}$ to the nearest hundred.`,
                                    m`Runde $${grouped(n)}$ auf Hunderter.`,
                                )
                              : L(
                                    m`Round $${grouped(n)}$ to the nearest thousand.`,
                                    m`Runde $${grouped(n)}$ auf Tausender.`,
                                ),
                    fields: [{ answer: rounded, form: "integer" }],
                    hint: L(
                        "Look at the digit just right of the rounding place.",
                        "Schau auf die Ziffer direkt rechts von der Rundungsstelle.",
                    ),
                    explain:
                        next >= 5
                            ? L(
                                  m`The digit to the right is $${next}$, so round up: $${grouped(n)} \\approx ${grouped(rounded)}$.`,
                                  m`Rechts daneben steht $${next}$, also wird aufgerundet: $${grouped(n)} \\approx ${grouped(rounded)}$.`,
                              )
                            : L(
                                  m`The digit to the right is $${next}$, so round down: $${grouped(n)} \\approx ${grouped(rounded)}$.`,
                                  m`Rechts daneben steht $${next}$, also wird abgerundet: $${grouped(n)} \\approx ${grouped(rounded)}$.`,
                              ),
                };
            }),
            gen("largest", rng => {
                const base = rng.int(1000, 9000);
                const digits = String(base).split("");
                const swapped = Number([digits[0], digits[2], digits[1], digits[3]].join(""));
                const candidates = [
                    ...new Set([base, swapped, base + 90, base - 9, Number(String(base).split("").reverse().join(""))]),
                ].filter(value => value >= 1000 && value <= 9999);
                const max = Math.max(...candidates);
                return {
                    kind: "choice",
                    prompt: L("Which number is the largest?", "Welche Zahl ist am größten?"),
                    options: choices(
                        rng,
                        `$${grouped(max)}$`,
                        candidates.filter(value => value !== max).map(value => `$${grouped(value)}$`),
                    ),
                    explain: L(
                        "Compare from the left: the first place where the digits differ decides.",
                        "Vergleiche von links: Die erste Stelle, an der sich die Ziffern unterscheiden, entscheidet.",
                    ),
                };
            }),
        ],
    },
    {
        id: "order-of-operations",
        title: L("Order of operations", "Punkt vor Strich"),
        summary: L(
            "Brackets first, then multiplication and division, then addition and subtraction.",
            "Klammern zuerst, dann Punkt- vor Strichrechnung.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A calculation with several operations is always worked out in the same order, so everyone gets the same result:",
                    "Eine Rechnung mit mehreren Rechenarten wird immer in derselben Reihenfolge gerechnet, damit alle dasselbe Ergebnis bekommen:",
                ),
            },
            {
                type: "table",
                head: [L("Step", "Schritt"), L("What", "Was")],
                rows: [
                    ["$1$", L("Brackets $(\\,)$", "Klammern $(\\,)$")],
                    ["$2$", L("Powers, like $3^2 = 3 \\cdot 3$", "Potenzen, etwa $3^2 = 3 \\cdot 3$")],
                    ["$3$", L("$\\cdot$ and $:$, left to right", "$\\cdot$ und $:$, von links nach rechts")],
                    ["$4$", L("$+$ and $-$, left to right", "$+$ und $-$, von links nach rechts")],
                ],
                caption: L(
                    "Multiplication and division before addition and subtraction.",
                    "Punktrechnung ($\\cdot$, $:$) vor Strichrechnung ($+$, $-$).",
                ),
            },
            {
                type: "example",
                title: L("$3 + 4 \\cdot (6 - 1)$", "$3 + 4 \\cdot (6 - 1)$"),
                steps: [
                    L("Brackets: $6 - 1 = 5$", "Klammer: $6 - 1 = 5$"),
                    L("Multiply: $4 \\cdot 5 = 20$", "Punkt: $4 \\cdot 5 = 20$"),
                    L("Add: $3 + 20 = 23$", "Strich: $3 + 20 = 23$"),
                ],
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Operations of the same rank go from left to right: $20 - 5 - 3 = 12$, not $18$.",
                    "Gleichrangiges wird von links nach rechts gerechnet: $20 - 5 - 3 = 12$, nicht $18$.",
                ),
            },
        ],
        tasks: [
            gen("dot-first", rng => {
                const a = rng.int(2, 30);
                const b = rng.int(2, 12);
                const c = rng.int(2, 12);
                const result = a + b * c;
                return {
                    kind: "number",
                    prompt: L(m`Calculate $${a} + ${b} \\cdot ${c}$.`, m`Berechne $${a} + ${b} \\cdot ${c}$.`),
                    fields: [{ answer: result, form: "integer" }],
                    explain: L(
                        m`Multiply first: $${b} \\cdot ${c} = ${b * c}$, then $${a} + ${b * c} = ${result}$.`,
                        m`Punkt vor Strich: $${b} \\cdot ${c} = ${b * c}$, dann $${a} + ${b * c} = ${result}$.`,
                    ),
                };
            }),
            gen("brackets", rng => {
                const a = rng.int(2, 15);
                const b = rng.int(2, 15);
                const c = rng.int(2, 9);
                const d = rng.int(1, 20);
                const result = (a + b) * c - d;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $(${a} + ${b}) \\cdot ${c} - ${d}$.`,
                        m`Berechne $(${a} + ${b}) \\cdot ${c} - ${d}$.`,
                    ),
                    fields: [{ answer: result, form: "integer" }],
                    explain: L(
                        m`$(${a} + ${b}) \\cdot ${c} - ${d} = ${a + b} \\cdot ${c} - ${d} = ${(a + b) * c} - ${d} = ${result}$`,
                        m`$(${a} + ${b}) \\cdot ${c} - ${d} = ${a + b} \\cdot ${c} - ${d} = ${(a + b) * c} - ${d} = ${result}$`,
                    ),
                };
            }),
            gen("mixed", rng => {
                const d = rng.int(2, 9);
                const q = rng.int(2, 12);
                const c = d * q;
                const a = rng.int(3, 12);
                const b = rng.int(3, 12);
                const result = a * b - c / d;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $${a} \\cdot ${b} - ${c} : ${d}$.`,
                        m`Berechne $${a} \\cdot ${b} - ${c} : ${d}$.`,
                    ),
                    fields: [{ answer: result, form: "integer" }],
                    explain: L(
                        m`$${a} \\cdot ${b} = ${a * b}$ and $${c} : ${d} = ${q}$, so $${a * b} - ${q} = ${result}$.`,
                        m`$${a} \\cdot ${b} = ${a * b}$ und $${c} : ${d} = ${q}$, also $${a * b} - ${q} = ${result}$.`,
                    ),
                };
            }),
            gen("left-to-right", rng => {
                const a = rng.int(30, 90);
                const b = rng.int(2, 15);
                const c = rng.int(2, 15);
                const result = a - b - c;
                return {
                    kind: "choice",
                    prompt: L(m`What is $${a} - ${b} - ${c}$?`, m`Was ergibt $${a} - ${b} - ${c}$?`),
                    options: choices(rng, `$${result}$`, [
                        {
                            label: `$${a - (b - c)}$`,
                            why: L(
                                m`That calculates $${b} - ${c}$ first. Operations of the same rank go left to right.`,
                                m`Da wurde $${b} - ${c}$ zuerst gerechnet. Gleichrangiges geht von links nach rechts.`,
                            ),
                        },
                        `$${a - b + c}$`,
                        `$${result + 1}$`,
                        `$${result - 2}$`,
                    ]),
                    explain: L(
                        m`Left to right: $${a} - ${b} = ${a - b}$, then $${a - b} - ${c} = ${result}$.`,
                        m`Von links nach rechts: $${a} - ${b} = ${a - b}$, dann $${a - b} - ${c} = ${result}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "powers-squares",
        title: L("Powers and square numbers", "Potenzen und Quadratzahlen"),
        summary: L(
            "Repeated multiplication, square numbers, square roots and powers of ten.",
            "Wiederholtes Malnehmen, Quadratzahlen, Quadratwurzeln und Zehnerpotenzen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A **power** is short for repeated multiplication: $2^5 = 2 \\cdot 2 \\cdot 2 \\cdot 2 \\cdot 2 = 32$. The base $2$ is multiplied, the exponent $5$ says how often.",
                    "Eine **Potenz** ist eine Abkürzung für wiederholtes Malnehmen: $2^5 = 2 \\cdot 2 \\cdot 2 \\cdot 2 \\cdot 2 = 32$. Die Basis $2$ wird multipliziert, der Exponent $5$ sagt, wie oft.",
                ),
            },
            {
                type: "text",
                text: L(
                    "**Square numbers** $1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144$ are worth knowing by heart. The **square root** goes back: $\\sqrt{49} = 7$, because $7^2 = 49$.",
                    "**Quadratzahlen** $1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144$ solltest du auswendig kennen. Die **Quadratwurzel** geht zurück: $\\sqrt{49} = 7$, denn $7^2 = 49$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "In $4.2$ the point separates the ones from the tenths: $4$ ones and $2$ tenths (more in the course on fractions). Multiplying by $10$ moves the point one place to the right, $4.2 \\cdot 10 = 42$, and each further $10$ one place more.",
                    "In $4.2$ trennt das Komma die Einer von den Zehnteln: $4$ Einer und $2$ Zehntel (mehr im Bruchrechnen-Kurs). Mal $10$ verschiebt das Komma um eine Stelle nach rechts, $4.2 \\cdot 10 = 42$, und jede weitere $10$ um noch eine.",
                ),
            },
            {
                type: "math",
                tex: ["10^3 = 1\\,000, \\quad 10^6 = 1\\,000\\,000", "4.2 \\cdot 10^5 = 420\\,000"],
                caption: L(
                    "Powers of ten write big numbers compactly.",
                    "Zehnerpotenzen schreiben große Zahlen kompakt.",
                ),
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "$2^5$ is not $2 \\cdot 5$! The exponent counts factors, it is not a factor itself.",
                    "$2^5$ ist nicht $2 \\cdot 5$! Der Exponent zählt die Faktoren, er ist selbst keiner.",
                ),
            },
        ],
        tasks: [
            gen("power", rng => {
                const base = rng.int(2, 6);
                const exponent = rng.int(2, base <= 3 ? 6 : 4);
                const value = base ** exponent;
                return {
                    kind: "number",
                    prompt: L(m`Calculate $${base}^{${exponent}}$.`, m`Berechne $${base}^{${exponent}}$.`),
                    fields: [{ answer: value, form: "integer" }],
                    explain: L(
                        m`$${Array(exponent).fill(base).join(" \\cdot ")} = ${value}$`,
                        m`$${Array(exponent).fill(base).join(" \\cdot ")} = ${value}$`,
                    ),
                };
            }),
            gen("root", rng => {
                const r = rng.int(4, 15);
                return {
                    kind: "number",
                    prompt: L(m`What is $\\sqrt{${r * r}}$?`, m`Was ist $\\sqrt{${r * r}}$?`),
                    fields: [{ answer: r, form: "integer" }],
                    explain: L(
                        m`$${r}^2 = ${r * r}$, so $\\sqrt{${r * r}} = ${r}$.`,
                        m`$${r}^2 = ${r * r}$, also $\\sqrt{${r * r}} = ${r}$.`,
                    ),
                };
            }),
            gen("ten-power", rng => {
                const mantissa = rng.int(11, 99) / 10;
                const exponent = rng.int(3, 6);
                const value = Math.round(mantissa * 10 ** exponent);
                return {
                    kind: "number",
                    prompt: L(
                        m`Write $${num(mantissa)} \\cdot 10^{${exponent}}$ as an ordinary number.`,
                        m`Schreibe $${num(mantissa)} \\cdot 10^{${exponent}}$ als gewöhnliche Zahl.`,
                    ),
                    fields: [{ answer: value, form: "integer" }],
                    hint: L(
                        "Multiplying by 10 moves the decimal point one place to the right.",
                        "Mal 10 verschiebt das Komma um eine Stelle nach rechts.",
                    ),
                    explain: L(
                        m`Move the decimal point ${exponent} places right: $${grouped(value)}$.`,
                        m`Komma um ${exponent} Stellen nach rechts: $${grouped(value)}$.`,
                    ),
                };
            }),
            gen("compare", rng => {
                const pairs: [number, number][] = [
                    [2, 5],
                    [3, 4],
                    [2, 6],
                    [3, 5],
                    [2, 7],
                ];
                const [a, b] = rng.pick(pairs);
                const left = a ** b;
                const right = b ** a;
                const bigger = left > right ? `$${a}^{${b}}$` : `$${b}^{${a}}$`;
                return {
                    kind: "choice",
                    prompt: L(
                        m`Which is larger: $${a}^{${b}}$ or $${b}^{${a}}$?`,
                        m`Was ist größer: $${a}^{${b}}$ oder $${b}^{${a}}$?`,
                    ),
                    options: rng.shuffle([
                        { label: `$${a}^{${b}}$`, ...(left > right ? { correct: true as const } : {}) },
                        { label: `$${b}^{${a}}$`, ...(right > left ? { correct: true as const } : {}) },
                    ]),
                    explain: L(
                        m`$${a}^{${b}} = ${left}$ and $${b}^{${a}} = ${right}$, so ${bigger} is larger.`,
                        m`$${a}^{${b}} = ${left}$ und $${b}^{${a}} = ${right}$, also ist ${bigger} größer.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "divisibility",
        title: L("Divisibility rules", "Teilbarkeitsregeln"),
        summary: L(
            "See at a glance whether a number divides by 2, 3, 4, 5, 9 or 10.",
            "Auf einen Blick sehen, ob eine Zahl durch 2, 3, 4, 5, 9 oder 10 teilbar ist.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A number is **divisible** by another when the division leaves no remainder. For small divisors there are quick rules:",
                    "Eine Zahl ist **teilbar** durch eine andere, wenn bei der Division kein Rest bleibt. Für kleine Teiler gibt es schnelle Regeln:",
                ),
            },
            {
                type: "table",
                head: [L("Divisible by", "Teilbar durch"), L("Rule", "Regel")],
                rows: [
                    ["$2$", L("last digit even (0, 2, 4, 6, 8)", "letzte Ziffer gerade (0, 2, 4, 6, 8)")],
                    ["$3$", L("digit sum divisible by 3", "Quersumme durch 3 teilbar")],
                    [
                        "$4$",
                        L(
                            "last two digits form a number divisible by 4",
                            "letzte zwei Ziffern bilden eine durch 4 teilbare Zahl",
                        ),
                    ],
                    ["$5$", L("last digit 0 or 5", "letzte Ziffer 0 oder 5")],
                    ["$9$", L("digit sum divisible by 9", "Quersumme durch 9 teilbar")],
                    ["$10$", L("last digit 0", "letzte Ziffer 0")],
                ],
            },
            {
                type: "example",
                title: L("Is $7\\,452$ divisible by 3? By 9?", "Ist $7\\,452$ durch 3 teilbar? Durch 9?"),
                steps: [
                    L("Digit sum: $7 + 4 + 5 + 2 = 18$", "Quersumme: $7 + 4 + 5 + 2 = 18$"),
                    L(
                        "$18$ is divisible by 3 and by 9, so $7\\,452$ is too.",
                        "$18$ ist durch 3 und durch 9 teilbar, also auch $7\\,452$.",
                    ),
                ],
            },
        ],
        tasks: [
            gen("by-three", rng => {
                const right = rng.int(34, 333) * 3;
                const wrong = new Set<number>();
                while (wrong.size < 3) {
                    const candidate = rng.int(100, 999);
                    if (candidate % 3 !== 0) wrong.add(candidate);
                }
                return {
                    kind: "choice",
                    prompt: L("Which number is divisible by 3?", "Welche Zahl ist durch 3 teilbar?"),
                    options: choices(
                        rng,
                        `$${right}$`,
                        [...wrong].map(value => `$${value}$`),
                    ),
                    hint: L("Add up the digits.", "Bilde die Quersumme."),
                    explain: L(
                        m`The digit sum of $${right}$ is $${digitSum(right)}$, which is divisible by 3.`,
                        m`Die Quersumme von $${right}$ ist $${digitSum(right)}$, und die ist durch 3 teilbar.`,
                    ),
                };
            }),
            gen("digit-sum", rng => {
                const n = rng.int(1000, 99999);
                return {
                    kind: "number",
                    prompt: L(m`What is the digit sum of $${n}$?`, m`Wie groß ist die Quersumme von $${n}$?`),
                    fields: [{ answer: digitSum(n), form: "integer" }],
                    explain: L(
                        m`$${String(n).split("").join(" + ")} = ${digitSum(n)}$`,
                        m`$${String(n).split("").join(" + ")} = ${digitSum(n)}$`,
                    ),
                };
            }),
            gen("remainder", rng => {
                const d = rng.int(3, 9);
                const n = rng.int(20, 120);
                const r = n % d;
                return {
                    kind: "number",
                    prompt: L(m`What is the remainder of $${n} : ${d}$?`, m`Welcher Rest bleibt bei $${n} : ${d}$?`),
                    fields: [{ answer: r, form: "integer" }],
                    explain: L(
                        m`$${n} = ${Math.floor(n / d)} \\cdot ${d} + ${r}$, so the remainder is $${r}$.`,
                        m`$${n} = ${Math.floor(n / d)} \\cdot ${d} + ${r}$, der Rest ist also $${r}$.`,
                    ),
                };
            }),
            gen("by-four", rng => {
                const right = rng.int(26, 249) * 4;
                const wrong = new Set<number>();
                while (wrong.size < 3) {
                    const candidate = rng.int(50, 499) * 2;
                    if (candidate % 4 !== 0) wrong.add(candidate);
                }
                return {
                    kind: "choice",
                    prompt: L("Which number is divisible by 4?", "Welche Zahl ist durch 4 teilbar?"),
                    options: choices(
                        rng,
                        `$${right}$`,
                        [...wrong].map(value => `$${value}$`),
                    ),
                    hint: L("Only the last two digits matter.", "Nur die letzten zwei Ziffern zählen."),
                    explain: L(
                        m`The last two digits of $${right}$ form $${right % 100}$, which is divisible by 4.`,
                        m`Die letzten zwei Ziffern von $${right}$ bilden $${right % 100}$, und das ist durch 4 teilbar.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "primes",
        title: L("Prime numbers and prime factors", "Primzahlen und Primfaktoren"),
        summary: L(
            "The atoms of multiplication: every whole number above 1 is a product of primes in exactly one way.",
            "Die Atome der Multiplikation: Jede ganze Zahl über 1 ist auf genau eine Art ein Produkt von Primzahlen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A **prime number** has exactly two divisors: 1 and itself. The first primes are $2, 3, 5, 7, 11, 13, 17, 19, 23, 29$. $1$ is not a prime (it has only one divisor).",
                    "Eine **Primzahl** hat genau zwei Teiler: 1 und sich selbst. Die ersten Primzahlen sind $2, 3, 5, 7, 11, 13, 17, 19, 23, 29$. $1$ ist keine Primzahl (sie hat nur einen Teiler).",
                ),
            },
            {
                type: "text",
                text: L(
                    "Every whole number above 1 can be written as a product of primes, its **prime factorisation**. Divide by the smallest prime that fits, again and again:",
                    "Jede ganze Zahl über 1 lässt sich als Produkt von Primzahlen schreiben, ihre **Primfaktorzerlegung**. Teile immer wieder durch die kleinste passende Primzahl:",
                ),
            },
            {
                type: "math",
                tex: [
                    "360 = 2 \\cdot 180 = 2 \\cdot 2 \\cdot 90 = 2 \\cdot 2 \\cdot 2 \\cdot 45",
                    "= 2^3 \\cdot 3 \\cdot 15 = 2^3 \\cdot 3^2 \\cdot 5",
                ],
            },
            {
                type: "text",
                text: L(
                    "$2^3$ is short for $2 \\cdot 2 \\cdot 2$: the small raised number says how often the factor appears, so $3^1 = 3$, and $3^0 = 1$ means it does not appear at all.",
                    "$2^3$ ist die Kurzform für $2 \\cdot 2 \\cdot 2$: Die kleine hochgestellte Zahl sagt, wie oft der Faktor vorkommt, also $3^1 = 3$, und $3^0 = 1$ heißt, er kommt gar nicht vor.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "To test whether $n$ is prime, you only need to try primes up to $\\sqrt{n}$, the number that times itself gives $n$. For $97$: $2, 3, 5, 7$ do not divide it, and $11 \\cdot 11 > 97$, so $97$ is prime.",
                    "Um zu prüfen, ob $n$ prim ist, reichen Primzahlen bis $\\sqrt{n}$, der Zahl, die mit sich selbst malgenommen $n$ ergibt. Bei $97$: $2, 3, 5, 7$ teilen nicht, und $11 \\cdot 11 > 97$, also ist $97$ prim.",
                ),
            },
        ],
        tasks: [
            gen("which-prime", rng => {
                const primes = [31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113];
                const tricky = [33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93, 99, 111, 117, 119, 121, 133];
                const right = rng.pick(primes);
                return {
                    kind: "choice",
                    prompt: L("Which of these numbers is prime?", "Welche dieser Zahlen ist eine Primzahl?"),
                    options: choices(
                        rng,
                        `$${right}$`,
                        rng.shuffle(tricky).map(value => {
                            let divisor = 2;
                            while (value % divisor !== 0) divisor += 1;
                            return {
                                label: `$${value}$`,
                                why: L(
                                    m`$${value} = ${divisor} \\cdot ${value / divisor}$`,
                                    m`$${value} = ${divisor} \\cdot ${value / divisor}$`,
                                ),
                            };
                        }),
                    ),
                    explain: L(
                        m`$${right}$ has no divisor between 2 and $\\sqrt{${right}}$, so it is prime.`,
                        m`$${right}$ hat keinen Teiler zwischen 2 und $\\sqrt{${right}}$, also ist sie prim.`,
                    ),
                };
            }),
            gen("factorise", rng => {
                const a = rng.int(1, 4);
                const b = rng.int(0, 3);
                const c = rng.int(0, 2);
                const n = 2 ** a * 3 ** b * 5 ** c;
                // 60 = 2 · 2 · 3 · 5: the prime factors one by one, then counted.
                const factors = [...Array<number>(a).fill(2), ...Array<number>(b).fill(3), ...Array<number>(c).fill(5)];
                const counted = `$${n} = ${factors.join(" \\cdot ")} = 2^{${a}} \\cdot 3^{${b}} \\cdot 5^{${c}}$`;
                return {
                    kind: "number",
                    prompt: L(
                        m`Write $${n}$ as $2^a \\cdot 3^b \\cdot 5^c$. Enter the exponents (0 if a prime does not occur).`,
                        m`Schreibe $${n}$ als $2^a \\cdot 3^b \\cdot 5^c$. Gib die Exponenten an (0, wenn eine Primzahl nicht vorkommt).`,
                    ),
                    fields: [
                        { label: "$a =$", answer: a, form: "integer" },
                        { label: "$b =$", answer: b, form: "integer" },
                        { label: "$c =$", answer: c, form: "integer" },
                    ],
                    hint: L(
                        "Divide by 2 as long as you can, then by 3, then by 5.",
                        "Teile so lange durch 2 wie möglich, dann durch 3, dann durch 5.",
                    ),
                    explain:
                        b === 0 && c === 0
                            ? L(
                                  m`${counted}. $3$ and $5$ do not occur, so their exponents are $0$: $3^0 = 5^0 = 1$.`,
                                  m`${counted}. $3$ und $5$ kommen nicht vor, also sind ihre Exponenten $0$: $3^0 = 5^0 = 1$.`,
                              )
                            : b === 0 || c === 0
                              ? L(
                                    m`${counted}. $${b === 0 ? 3 : 5}$ does not occur, so its exponent is $0$: $${b === 0 ? 3 : 5}^0 = 1$.`,
                                    m`${counted}. $${b === 0 ? 3 : 5}$ kommt nicht vor, also ist ihr Exponent $0$: $${b === 0 ? 3 : 5}^0 = 1$.`,
                                )
                              : same(counted),
                };
            }),
            gen("count", rng => {
                const from = rng.int(1, 6) * 10;
                const to = from + 20;
                const list: number[] = [];
                for (let k = from; k <= to; k += 1) if (isPrime(k)) list.push(k);
                return {
                    kind: "number",
                    prompt: L(
                        m`How many primes are there between $${from}$ and $${to}$?`,
                        m`Wie viele Primzahlen liegen zwischen $${from}$ und $${to}$?`,
                    ),
                    fields: [{ answer: list.length, form: "integer" }],
                    explain: L(
                        m`They are $${list.join(", ")}$: ${list.length} primes.`,
                        m`Es sind $${list.join(", ")}$: ${list.length} Primzahlen.`,
                    ),
                };
            }),
            gen("smallest-factor", rng => {
                const p = rng.pick([3, 5, 7, 11, 13]);
                const q = rng.pick([7, 11, 13, 17, 19, 23].filter(value => value >= p));
                const n = p * q;
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the smallest prime factor of $${n}$?`,
                        m`Was ist der kleinste Primfaktor von $${n}$?`,
                    ),
                    fields: [{ answer: p, form: "integer" }],
                    explain: L(
                        m`$${n} = ${p} \\cdot ${q}$; no smaller prime divides it.`,
                        m`$${n} = ${p} \\cdot ${q}$; keine kleinere Primzahl teilt die Zahl.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "gcd-lcm",
        title: L("GCD and LCM", "ggT und kgV"),
        summary: L(
            "Greatest common divisor and least common multiple, and where you need them.",
            "Größter gemeinsamer Teiler und kleinstes gemeinsames Vielfaches, und wofür man sie braucht.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "The **greatest common divisor** $\\gcd(a, b)$ is the largest number that divides both. The **least common multiple** $\\operatorname{lcm}(a, b)$ is the smallest number that both divide.",
                    "Der **größte gemeinsame Teiler** $\\gcd(a, b)$ ist die größte Zahl, die beide teilt. Das **kleinste gemeinsame Vielfache** $\\operatorname{lcm}(a, b)$ ist die kleinste Zahl, die von beiden geteilt wird.",
                ),
            },
            {
                type: "text",
                text: L(
                    "With prime factors: the gcd takes each common prime with the **smaller** exponent, the lcm takes every prime with the **larger** exponent.",
                    "Mit Primfaktoren: Der ggT nimmt jede gemeinsame Primzahl mit dem **kleineren** Exponenten, das kgV jede vorkommende Primzahl mit dem **größeren**.",
                ),
            },
            {
                type: "math",
                tex: [
                    "24 = 2^3 \\cdot 3, \\quad 36 = 2^2 \\cdot 3^2",
                    "\\gcd = 2^2 \\cdot 3 = 12, \\quad \\operatorname{lcm} = 2^3 \\cdot 3^2 = 72",
                ],
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "Handy check: $\\gcd(a,b) \\cdot \\operatorname{lcm}(a,b) = a \\cdot b$. Here $12 \\cdot 72 = 864 = 24 \\cdot 36$.",
                    "Praktische Probe: $\\gcd(a,b) \\cdot \\operatorname{lcm}(a,b) = a \\cdot b$. Hier $12 \\cdot 72 = 864 = 24 \\cdot 36$.",
                ),
            },
        ],
        tasks: [
            gen("gcd", rng => {
                const g = rng.int(2, 12);
                let x = rng.int(2, 9);
                let y = rng.int(2, 9);
                while (gcd(x, y) !== 1 || x === y) {
                    x = rng.int(2, 9);
                    y = rng.int(2, 9);
                }
                return {
                    kind: "number",
                    prompt: L(m`Find $\\gcd(${g * x}, ${g * y})$.`, m`Bestimme $\\gcd(${g * x}, ${g * y})$.`),
                    fields: [{ answer: g, form: "integer" }],
                    explain: L(
                        m`$${g * x} = ${g} \\cdot ${x}$ and $${g * y} = ${g} \\cdot ${y}$; $${x}$ and $${y}$ have no common factor except 1, so the gcd is $${g}$.`,
                        m`$${g * x} = ${g} \\cdot ${x}$ und $${g * y} = ${g} \\cdot ${y}$; $${x}$ und $${y}$ haben außer 1 keinen gemeinsamen Teiler, also ist der ggT $${g}$.`,
                    ),
                };
            }),
            gen("lcm", rng => {
                const a = rng.int(3, 15);
                let b = rng.int(3, 15);
                while (b === a) b = rng.int(3, 15);
                const g = gcd(a, b);
                const l = (a * b) / g;
                return {
                    kind: "number",
                    prompt: L(
                        m`Find $\\operatorname{lcm}(${a}, ${b})$.`,
                        m`Bestimme $\\operatorname{lcm}(${a}, ${b})$.`,
                    ),
                    fields: [{ answer: l, form: "integer" }],
                    explain:
                        g === 1
                            ? L(
                                  m`$${a}$ and $${b}$ have no common factor except 1, so the lcm is their product: $${a} \\cdot ${b} = ${l}$.`,
                                  m`$${a}$ und $${b}$ haben außer 1 keinen gemeinsamen Teiler, also ist das kgV ihr Produkt: $${a} \\cdot ${b} = ${l}$.`,
                              )
                            : L(
                                  m`$\\operatorname{lcm}(${a}, ${b}) = \\frac{${a} \\cdot ${b}}{\\gcd(${a}, ${b})} = \\frac{${a * b}}{${g}} = ${l}$`,
                                  m`$\\operatorname{lcm}(${a}, ${b}) = \\frac{${a} \\cdot ${b}}{\\gcd(${a}, ${b})} = \\frac{${a * b}}{${g}} = ${l}$`,
                              ),
                };
            }),
            gen("buses", rng => {
                const a = rng.pick([6, 8, 10, 12, 15]);
                let b = rng.pick([9, 12, 14, 16, 18, 20]);
                while (b === a) b = rng.pick([9, 14, 16, 18, 20]);
                const l = (a * b) / gcd(a, b);
                return {
                    kind: "number",
                    prompt: L(
                        m`Bus A leaves every ${a} minutes, bus B every ${b} minutes. Both leave together at 8:00. After how many minutes do they next leave together?`,
                        m`Bus A fährt alle ${a} Minuten, Bus B alle ${b} Minuten. Um 8:00 fahren beide gleichzeitig. Nach wie vielen Minuten fahren sie das nächste Mal gemeinsam?`,
                    ),
                    fields: [{ answer: l, form: "integer", unit: "min" }],
                    hint: L(
                        "You need a common multiple, the smallest one.",
                        "Gesucht ist ein gemeinsames Vielfaches, das kleinste.",
                    ),
                    explain: L(
                        m`$\\operatorname{lcm}(${a}, ${b}) = ${l}$ minutes.`,
                        m`$\\operatorname{lcm}(${a}, ${b}) = ${l}$ Minuten.`,
                    ),
                };
            }),
            gen("product", rng => {
                const g = rng.int(2, 6);
                const x = rng.pick([2, 3, 5, 7]);
                const y = rng.pick([3, 4, 5, 7, 9].filter(value => gcd(value, x) === 1));
                const a = g * x;
                const b = g * y;
                const l = (a * b) / g;
                return {
                    kind: "number",
                    prompt: L(
                        m`$\\gcd(${a}, ${b}) = ${g}$. What is $\\operatorname{lcm}(${a}, ${b})$?`,
                        m`$\\gcd(${a}, ${b}) = ${g}$. Wie groß ist $\\operatorname{lcm}(${a}, ${b})$?`,
                    ),
                    fields: [{ answer: l, form: "integer" }],
                    hint: L("gcd · lcm = a · b", "ggT · kgV = a · b"),
                    explain: L(
                        m`$\\operatorname{lcm} = \\frac{${a} \\cdot ${b}}{${g}} = ${l}$`,
                        m`$\\operatorname{lcm} = \\frac{${a} \\cdot ${b}}{${g}} = ${l}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "negative-numbers",
        title: L("Negative numbers", "Negative Zahlen"),
        summary: L(
            "Below zero: the number line, adding and subtracting with signs.",
            "Unter null: die Zahlengerade, Plus und Minus mit Vorzeichen.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "The **integers** continue the number line to the left of 0: $\\dots, -3, -2, -1, 0, 1, 2, 3, \\dots$ The further left, the smaller: $-7 < -2$.",
                    "Die **ganzen Zahlen** setzen die Zahlengerade links von 0 fort: $\\dots, -3, -2, -1, 0, 1, 2, 3, \\dots$ Je weiter links, desto kleiner: $-7 < -2$.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-8, 8, -1.5, 1.5],
                    grid: 1,
                    items: [
                        { kind: "point", at: [-5, 0], tone: "coral", label: "−5" },
                        { kind: "point", at: [3, 0], tone: "lime", label: "3" },
                        { kind: "vector", from: [-5, 0.8], to: [3, 0.8], tone: "gold", label: "+8" },
                    ],
                    alt: L(
                        "Number line from -8 to 8 with -5 and 3 marked; an arrow of length 8 goes from -5 to 3.",
                        "Zahlengerade von -8 bis 8, markiert -5 und 3; ein Pfeil der Länge 8 geht von -5 nach 3.",
                    ),
                },
                caption: L(
                    "Adding a positive number moves right: $-5 + 8 = 3$.",
                    "Eine positive Zahl addieren heißt nach rechts gehen: $-5 + 8 = 3$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "**Subtracting a negative number is adding:** $4 - (-3) = 4 + 3 = 7$. Adding a negative number is subtracting: $4 + (-3) = 1$.",
                    "**Eine negative Zahl subtrahieren heißt addieren:** $4 - (-3) = 4 + 3 = 7$. Eine negative Zahl addieren heißt subtrahieren: $4 + (-3) = 1$.",
                ),
            },
        ],
        tasks: [
            gen("add", rng => {
                // At least one of the two is negative: that is what this level practises.
                let a = rng.nonzero(-20, 20);
                const b = rng.nonzero(-20, 20);
                if (a > 0 && b > 0) a = -a;
                return {
                    kind: "number",
                    prompt: L(m`Calculate $${a} + ${paren(b)}$.`, m`Berechne $${a} + ${paren(b)}$.`),
                    fields: [{ answer: a + b, form: "integer" }],
                    explain: L(m`$${a} + ${paren(b)} = ${a + b}$`, m`$${a} + ${paren(b)} = ${a + b}$`),
                };
            }),
            gen("subtract", rng => {
                const a = rng.nonzero(-15, 15);
                const b = rng.nonzero(-15, -1);
                return {
                    kind: "number",
                    prompt: L(m`Calculate $${a} - ${paren(b)}$.`, m`Berechne $${a} - ${paren(b)}$.`),
                    fields: [{ answer: a - b, form: "integer" }],
                    hint: L("Minus a negative number is plus.", "Minus eine negative Zahl ist plus."),
                    explain: L(
                        m`$${a} - ${paren(b)} = ${a} + ${-b} = ${a - b}$`,
                        m`$${a} - ${paren(b)} = ${a} + ${-b} = ${a - b}$`,
                    ),
                };
            }),
            gen("smallest", rng => {
                const values = rng.shuffle([-12, -9, -7, -4, -3, -1, 0, 2, 5]).slice(0, 4);
                const min = Math.min(...values);
                return {
                    kind: "choice",
                    prompt: L("Which number is the smallest?", "Welche Zahl ist am kleinsten?"),
                    options: choices(
                        rng,
                        `$${min}$`,
                        values.filter(value => value !== min).map(value => `$${value}$`),
                    ),
                    explain: L(
                        m`On the number line $${min}$ lies furthest left.`,
                        m`Auf der Zahlengeraden liegt $${min}$ am weitesten links.`,
                    ),
                };
            }),
            gen("temperature", rng => {
                const start = rng.int(-8, 6);
                const drop = rng.int(5, 15);
                return {
                    kind: "number",
                    prompt: L(
                        m`In the evening it is ${start} °C. By night the temperature falls by ${drop} degrees. How cold is it at night?`,
                        m`Abends hat es ${start} °C. Bis zur Nacht sinkt die Temperatur um ${drop} Grad. Wie kalt ist es nachts?`,
                    ),
                    fields: [{ answer: start - drop, form: "integer", unit: "°C" }],
                    explain: L(
                        m`$${start} - ${drop} = ${start - drop}$ °C`,
                        m`$${start} - ${drop} = ${start - drop}$ °C`,
                    ),
                };
            }),
        ],
    },
    {
        id: "integer-multiplication",
        title: L("Multiplying with signs", "Malnehmen mit Vorzeichen"),
        summary: L("Minus times minus is plus, and why.", "Minus mal minus ergibt plus, und warum."),
        lesson: [
            {
                type: "text",
                text: L(
                    "When you multiply or divide, work out the number without signs, then the sign: **equal signs give plus, different signs give minus**.",
                    "Beim Multiplizieren und Dividieren rechnest du zuerst ohne Vorzeichen, dann bestimmst du das Vorzeichen: **gleiche Vorzeichen ergeben plus, verschiedene minus**.",
                ),
            },
            {
                type: "table",
                head: ["$\\cdot$", "$+$", "$-$"],
                rows: [
                    ["$+$", "$+$", "$-$"],
                    ["$-$", "$-$", "$+$"],
                ],
            },
            {
                type: "text",
                text: L(
                    "Why $(-1) \\cdot (-1) = 1$? Look at the pattern $3 \\cdot (-1) = -3$, $2 \\cdot (-1) = -2$, $1 \\cdot (-1) = -1$, $0 \\cdot (-1) = 0$: each step adds 1, so the next one is $(-1) \\cdot (-1) = 1$.",
                    "Warum $(-1) \\cdot (-1) = 1$? Sieh dir das Muster an: $3 \\cdot (-1) = -3$, $2 \\cdot (-1) = -2$, $1 \\cdot (-1) = -1$, $0 \\cdot (-1) = 0$. Jeder Schritt addiert 1, also kommt als Nächstes $(-1) \\cdot (-1) = 1$.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "A product with an **even** number of minus signs is positive, with an **odd** number negative.",
                    "Ein Produkt mit einer **geraden** Anzahl Minuszeichen ist positiv, mit einer **ungeraden** negativ.",
                ),
            },
            {
                type: "text",
                text: L(
                    "Squaring a negative number: $(-3)^2 = (-3) \\cdot (-3) = 9$. Without the brackets only the $3$ is squared and the minus stays in front: $-3^2 = -9$. The power binds tighter than the minus sign.",
                    "Eine negative Zahl quadrieren: $(-3)^2 = (-3) \\cdot (-3) = 9$. Ohne Klammer wird nur die $3$ quadriert, und das Minus bleibt davor: $-3^2 = -9$. Die Potenz bindet stärker als das Minus.",
                ),
            },
        ],
        tasks: [
            gen("multiply", rng => {
                const a = rng.nonzero(-12, 12);
                const b = rng.nonzero(-12, -1);
                return {
                    kind: "number",
                    prompt: L(m`Calculate $${a} \\cdot ${paren(b)}$.`, m`Berechne $${a} \\cdot ${paren(b)}$.`),
                    fields: [{ answer: a * b, form: "integer" }],
                    explain:
                        a < 0
                            ? L(
                                  m`$${Math.abs(a)} \\cdot ${Math.abs(b)} = ${Math.abs(a * b)}$, signs equal: $${a * b}$.`,
                                  m`$${Math.abs(a)} \\cdot ${Math.abs(b)} = ${Math.abs(a * b)}$, Vorzeichen gleich: $${a * b}$.`,
                              )
                            : L(
                                  m`$${Math.abs(a)} \\cdot ${Math.abs(b)} = ${Math.abs(a * b)}$, signs different: $${a * b}$.`,
                                  m`$${Math.abs(a)} \\cdot ${Math.abs(b)} = ${Math.abs(a * b)}$, Vorzeichen verschieden: $${a * b}$.`,
                              ),
                };
            }),
            gen("divide", rng => {
                const q = rng.nonzero(-12, 12);
                const d = rng.nonzero(-9, 9, [1, -1]);
                return {
                    kind: "number",
                    prompt: L(m`Calculate $${q * d} : ${paren(d)}$.`, m`Berechne $${q * d} : ${paren(d)}$.`),
                    fields: [{ answer: q, form: "integer" }],
                    explain: L(
                        m`$${q * d} : ${paren(d)} = ${q}$, because $${paren(q)} \\cdot ${paren(d)} = ${q * d}$.`,
                        m`$${q * d} : ${paren(d)} = ${q}$, denn $${paren(q)} \\cdot ${paren(d)} = ${q * d}$.`,
                    ),
                };
            }),
            gen("sign", rng => {
                const count = rng.int(3, 6);
                const factors = Array.from({ length: count }, () => rng.nonzero(-5, 5));
                const negatives = factors.filter(value => value < 0).length;
                const positive = negatives % 2 === 0;
                return {
                    kind: "choice",
                    prompt: L(
                        m`Is $${factors.map(paren).join(" \\cdot ")}$ positive or negative?`,
                        m`Ist $${factors.map(paren).join(" \\cdot ")}$ positiv oder negativ?`,
                    ),
                    options: [
                        positive
                            ? { label: L("positive", "positiv"), correct: true }
                            : { label: L("positive", "positiv") },
                        positive
                            ? { label: L("negative", "negativ") }
                            : { label: L("negative", "negativ"), correct: true },
                    ],
                    explain: positive
                        ? L(
                              m`${negatives} minus signs: even, so positive.`,
                              m`${negatives} Minuszeichen: gerade, also positiv.`,
                          )
                        : negatives === 1
                          ? L("1 minus sign: odd, so negative.", "1 Minuszeichen: ungerade, also negativ.")
                          : L(
                                m`${negatives} minus signs: odd, so negative.`,
                                m`${negatives} Minuszeichen: ungerade, also negativ.`,
                            ),
                };
            }),
            gen("mixed", rng => {
                const a = rng.nonzero(-9, 9);
                const b = rng.int(2, 9);
                const c = rng.nonzero(-20, 20);
                const result = a * -b + c;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate $${a} \\cdot (-${b}) + ${paren(c)}$.`,
                        m`Berechne $${a} \\cdot (-${b}) + ${paren(c)}$.`,
                    ),
                    fields: [{ answer: result, form: "integer" }],
                    explain: L(
                        m`$${a} \\cdot (-${b}) = ${-a * b}$, then $${-a * b} + ${paren(c)} = ${result}$.`,
                        m`$${a} \\cdot (-${b}) = ${-a * b}$, dann $${-a * b} + ${paren(c)} = ${result}$.`,
                    ),
                };
            }),
            gen("square-minus", rng => {
                const a = rng.int(2, 9);
                const b = rng.int(2, 9);
                const result = b * b - a * a;
                return {
                    kind: "number",
                    prompt: L(m`Calculate $-${a}^2 + (-${b})^2$.`, m`Berechne $-${a}^2 + (-${b})^2$.`),
                    fields: [{ answer: result, form: "integer" }],
                    hint: L(
                        "Without brackets the minus is not squared: $-3^2 = -(3^2)$.",
                        "Ohne Klammer wird das Minus nicht mitquadriert: $-3^2 = -(3^2)$.",
                    ),
                    explain: L(
                        m`$-${a}^2 = -${a * a}$ (the power comes first), $(-${b})^2 = ${b * b}$, together $-${a * a} + ${b * b} = ${result}$.`,
                        m`$-${a}^2 = -${a * a}$ (die Potenz kommt zuerst), $(-${b})^2 = ${b * b}$, zusammen $-${a * a} + ${b * b} = ${result}$.`,
                    ),
                };
            }),
        ],
    },
];
