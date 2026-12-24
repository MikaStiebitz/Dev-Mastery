import { choices, fracInput, fracTex, gen, L, m, num, round } from "./build";
import type { Level } from "./types";

/** Course 7, grade 6–12: statistics and probability. */

function factorial(n: number): number {
    let result = 1;
    for (let i = 2; i <= n; i += 1) result *= i;
    return result;
}
const nCr = (n: number, k: number) => Math.round(factorial(n) / (factorial(k) * factorial(n - k)));

function median(values: readonly number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

const list = (values: readonly number[]) => values.join(";\\ ");

export const STOCHASTICS: readonly Level[] = [
    {
        id: "mean-median",
        title: L("Mean, median, mode", "Mittelwert, Median, Modalwert"),
        summary: L(
            "Three ways to say what is typical in a list of data.",
            "Drei Arten zu sagen, was in einer Datenliste typisch ist.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "The **mean** $\\bar{x}$ is the sum divided by the count. The **median** is the middle value of the sorted list (for an even count, the mean of the two middle ones). The **mode** is the most frequent value.",
                    "Der **Mittelwert** $\\bar{x}$ ist die Summe geteilt durch die Anzahl. Der **Median** ist der mittlere Wert der sortierten Liste (bei gerader Anzahl der Mittelwert der beiden mittleren). Der **Modalwert** ist der häufigste Wert.",
                ),
            },
            {
                type: "example",
                title: L("$2;\\ 3;\\ 3;\\ 5;\\ 12$", "$2;\\ 3;\\ 3;\\ 5;\\ 12$"),
                steps: [
                    L("mean $\\frac{25}{5} = 5$", "Mittelwert $\\frac{25}{5} = 5$"),
                    L("median $3$, mode $3$", "Median $3$, Modalwert $3$"),
                ],
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    'One outlier (12 instead of 5) moves the mean a lot, the median not at all. For incomes and house prices the median is the fairer "typical" value.',
                    "Ein Ausreißer (12 statt 5) verschiebt den Mittelwert stark, den Median gar nicht. Bei Einkommen und Hauspreisen ist der Median der ehrlichere „typische“ Wert.",
                ),
            },
        ],
        tasks: [
            gen("mean", rng => {
                const n = rng.int(4, 7);
                const values = Array.from({ length: n }, () => rng.int(1, 20));
                const remainder = values.reduce((a, b) => a + b, 0) % n;
                values[0] = values[0]! + (remainder === 0 ? 0 : n - remainder);
                const sum = values.reduce((a, b) => a + b, 0);
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate the mean of $${list(values)}$.`,
                        m`Berechne den Mittelwert von $${list(values)}$.`,
                    ),
                    fields: [{ label: "$\\bar{x} =$", answer: sum / n }],
                    explain: L(
                        m`$\\frac{${sum}}{${n}} = ${num(sum / n)}$`,
                        m`$\\frac{${sum}}{${n}} = ${num(sum / n)}$`,
                    ),
                };
            }),
            gen("median", rng => {
                const n = rng.int(5, 8);
                const values = Array.from({ length: n }, () => rng.int(1, 30));
                const middle = median(values);
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the median of $${list(values)}$?`,
                        m`Wie lautet der Median von $${list(values)}$?`,
                    ),
                    fields: [{ answer: middle }],
                    explain: L(
                        m`Sorted: $${list([...values].sort((a, b) => a - b))}$; median $${num(middle)}$.`,
                        m`Sortiert: $${list([...values].sort((a, b) => a - b))}$; Median $${num(middle)}$.`,
                    ),
                };
            }),
            gen("missing", rng => {
                const n = rng.int(3, 5);
                const mean = rng.int(5, 15);
                const draw = () => Array.from({ length: n }, () => rng.int(1, 20));
                const last = (list: number[]) => mean * (n + 1) - list.reduce((a, b) => a + b, 0);
                let values = draw();
                // The missing value is one like the others: 1 to 20.
                while (last(values) < 1 || last(values) > 20) values = draw();
                const missing = last(values);
                return {
                    kind: "number",
                    prompt: L(
                        m`The values $${list(values)}$ and one more have the mean $${mean}$. What is the missing value?`,
                        m`Die Werte $${list(values)}$ und ein weiterer haben den Mittelwert $${mean}$. Wie lautet der fehlende Wert?`,
                    ),
                    fields: [{ answer: missing, form: "integer" }],
                    explain: L(
                        m`The sum must be $${mean} \\cdot ${n + 1} = ${mean * (n + 1)}$, so $${mean * (n + 1)} - ${values.reduce((a, b) => a + b, 0)} = ${missing}$.`,
                        m`Die Summe muss $${mean} \\cdot ${n + 1} = ${mean * (n + 1)}$ sein, also $${mean * (n + 1)} - ${values.reduce((a, b) => a + b, 0)} = ${missing}$.`,
                    ),
                };
            }),
            gen("outlier", rng => {
                const base = rng.int(20, 40);
                const values = [base - 2, base - 1, base, base + 1, base + 2];
                const outlier = base * rng.int(4, 8);
                return {
                    kind: "choice",
                    prompt: L(
                        m`In $${list(values)}$ the last value is replaced by $${outlier}$. What happens?`,
                        m`In $${list(values)}$ wird der letzte Wert durch $${outlier}$ ersetzt. Was passiert?`,
                    ),
                    options: [
                        {
                            label: L(
                                "The mean rises a lot, the median stays.",
                                "Der Mittelwert steigt stark, der Median bleibt.",
                            ),
                            correct: true as const,
                        },
                        { label: L("Both rise a lot.", "Beide steigen stark.") },
                        {
                            label: L(
                                "The median rises a lot, the mean stays.",
                                "Der Median steigt stark, der Mittelwert bleibt.",
                            ),
                        },
                        { label: L("Nothing changes.", "Nichts ändert sich.") },
                    ],
                    explain: L(
                        m`The middle value is still $${base}$; the mean grows to $${num((values.slice(0, 4).reduce((a, b) => a + b, 0) + outlier) / 5)}$.`,
                        m`Der mittlere Wert ist weiter $${base}$; der Mittelwert wächst auf $${num((values.slice(0, 4).reduce((a, b) => a + b, 0) + outlier) / 5)}$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "spread",
        title: L("Spread: range, quartiles, standard deviation", "Streuung: Spannweite, Quartile, Standardabweichung"),
        summary: L("How far the data scatter around the middle.", "Wie weit die Daten um die Mitte streuen."),
        lesson: [
            {
                type: "text",
                text: L(
                    "The **range** is max minus min. The **quartiles** $Q_1$, $Q_3$ cut off the lowest and the highest quarter; the box of a **box plot** runs from $Q_1$ to $Q_3$.",
                    "Die **Spannweite** ist Maximum minus Minimum. Die **Quartile** $Q_1$, $Q_3$ schneiden das unterste und das oberste Viertel ab; die Box eines **Boxplots** reicht von $Q_1$ bis $Q_3$.",
                ),
            },
            {
                type: "math",
                tex: ["s^2 = \\frac{1}{n}\\sum_{i=1}^{n} (x_i - \\bar{x})^2", "s = \\sqrt{s^2}"],
                caption: L(
                    "The variance $s^2$ is the average squared distance from the mean, the standard deviation $s$ is its square root. (Samples often divide by $n - 1$.)",
                    "Die Varianz $s^2$ ist der mittlere quadratische Abstand vom Mittelwert, die Standardabweichung $s$ ist ihre Wurzel. (Bei Stichproben teilt man oft durch $n - 1$.)",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [0, 12, -1, 2],
                    grid: 0,
                    items: [
                        { kind: "segment", from: [1, 0.5], to: [4, 0.5], tone: "ink" },
                        {
                            kind: "polygon",
                            points: [
                                [4, 0],
                                [8, 0],
                                [8, 1],
                                [4, 1],
                            ],
                            tone: "cyan",
                            fill: true,
                        },
                        { kind: "segment", from: [6, 0], to: [6, 1], tone: "coral" },
                        { kind: "segment", from: [8, 0.5], to: [11, 0.5], tone: "ink" },
                        { kind: "text", at: [1, -0.5], text: L("min", "min", "smallest value, below a box plot") },
                        { kind: "text", at: [4, -0.5], text: "Q₁" },
                        { kind: "text", at: [6, -0.5], text: L("Med", "Med", "median, below a box plot") },
                        { kind: "text", at: [8, -0.5], text: "Q₃" },
                        { kind: "text", at: [11, -0.5], text: L("max", "max", "largest value, below a box plot") },
                    ],
                },
            },
        ],
        tasks: [
            gen("range", rng => {
                const values = Array.from({ length: rng.int(5, 8) }, () => rng.int(-5, 40));
                return {
                    kind: "number",
                    prompt: L(
                        m`What is the range of $${list(values)}$?`,
                        m`Wie groß ist die Spannweite von $${list(values)}$?`,
                    ),
                    fields: [{ answer: Math.max(...values) - Math.min(...values), form: "integer" }],
                    explain: L(
                        m`$${Math.max(...values)} - ${Math.min(...values) < 0 ? `(${Math.min(...values)})` : Math.min(...values)} = ${Math.max(...values) - Math.min(...values)}$`,
                        m`$${Math.max(...values)} - ${Math.min(...values) < 0 ? `(${Math.min(...values)})` : Math.min(...values)} = ${Math.max(...values) - Math.min(...values)}$`,
                    ),
                };
            }),
            gen("deviation", rng => {
                const mean = rng.int(3, 10);
                const offsets = rng.pick([
                    [-2, 0, 2],
                    [-1, 1, -3, 3],
                    [-2, -2, 2, 2],
                    [-4, 0, 0, 4],
                    [-1, -1, 1, 1],
                    [-3, 0, 3],
                ]);
                const values = offsets.map(o => mean + o);
                const variance = offsets.reduce((sum, o) => sum + o * o, 0) / offsets.length;
                return {
                    kind: "number",
                    prompt: L(
                        m`Calculate the standard deviation $s$ of $${list(values)}$ (divide by $n$). Round to two decimals.`,
                        m`Berechne die Standardabweichung $s$ von $${list(values)}$ (durch $n$ teilen). Runde auf zwei Nachkommastellen.`,
                    ),
                    fields: [{ label: "$s \\approx$", answer: round(Math.sqrt(variance), 2), tol: 0.0051 }],
                    explain: L(
                        m`Mean $\\bar{x} = ${mean}$. Square each distance from it and average: $s^2 = \\frac{${offsets.map(o => `${o * o}`).join(" + ")}}{${offsets.length}} ${Number.isInteger(variance * 100) ? "=" : "\\approx"} ${num(round(variance, 2))}$. The root of that: $s ${Number.isInteger(Math.sqrt(variance) * 100) ? "=" : "\\approx"} ${num(round(Math.sqrt(variance), 2))}$`,
                        m`Mittelwert $\\bar{x} = ${mean}$. Jeden Abstand davon quadrieren und mitteln: $s^2 = \\frac{${offsets.map(o => `${o * o}`).join(" + ")}}{${offsets.length}} ${Number.isInteger(variance * 100) ? "=" : "\\approx"} ${num(round(variance, 2))}$. Die Wurzel daraus: $s ${Number.isInteger(Math.sqrt(variance) * 100) ? "=" : "\\approx"} ${num(round(Math.sqrt(variance), 2))}$`,
                    ),
                };
            }),
            gen("quartiles", rng => {
                const values = Array.from({ length: 7 }, () => rng.int(1, 50)).sort((a, b) => a - b);
                const q1 = values[1]!;
                const q3 = values[5]!;
                return {
                    kind: "number",
                    prompt: L(
                        m`For the sorted list $${list(values)}$, give $Q_1$ and $Q_3$ (median of the lower and upper half, the middle value left out).`,
                        m`Gib für die sortierte Liste $${list(values)}$ die Quartile $Q_1$ und $Q_3$ an (Median der unteren und oberen Hälfte, ohne den mittleren Wert).`,
                    ),
                    fields: [
                        { label: "$Q_1 =$", answer: q1 },
                        { label: "$Q_3 =$", answer: q3 },
                    ],
                    explain: L(
                        m`Lower half $${list(values.slice(0, 3))}$: $Q_1 = ${q1}$; upper half $${list(values.slice(4))}$: $Q_3 = ${q3}$.`,
                        m`Untere Hälfte $${list(values.slice(0, 3))}$: $Q_1 = ${q1}$; obere Hälfte $${list(values.slice(4))}$: $Q_3 = ${q3}$.`,
                    ),
                };
            }),
            gen("compare", rng => {
                const mean = rng.int(10, 30);
                const narrow = [mean - 1, mean, mean, mean + 1];
                const wide = [mean - 8, mean - 3, mean + 3, mean + 8];
                const first = rng.bool();
                const [a, b] = first ? [narrow, wide] : [wide, narrow];
                return {
                    kind: "choice",
                    prompt: L(
                        m`Class A: $${list(a)}$, class B: $${list(b)}$. Which has the larger standard deviation?`,
                        m`Klasse A: $${list(a)}$, Klasse B: $${list(b)}$. Welche hat die größere Standardabweichung?`,
                    ),
                    options: [
                        first ? { label: "A" } : { label: "A", correct: true as const },
                        first ? { label: "B", correct: true as const } : { label: "B" },
                        {
                            label: L("both the same", "beide gleich"),
                            why: L(
                                "Same mean, but not the same spread.",
                                "Gleicher Mittelwert, aber nicht dieselbe Streuung.",
                            ),
                        },
                    ],
                    explain: L(
                        m`Both have mean $${mean}$, but class ${first ? "B" : "A"} lies further from it.`,
                        m`Beide haben den Mittelwert $${mean}$, aber Klasse ${first ? "B" : "A"} liegt weiter davon entfernt.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "probability-basics",
        title: L("Probability", "Wahrscheinlichkeit"),
        summary: L(
            "Laplace experiments: favourable over possible outcomes.",
            "Laplace-Experimente: günstige durch mögliche Ergebnisse.",
        ),
        lesson: [
            {
                type: "math",
                tex: "P(E) = \\frac{\\text{favourable outcomes}}{\\text{possible outcomes}}",
                caption: L(
                    "When all outcomes are equally likely (a fair die, a well-shuffled deck).",
                    "Wenn alle Ergebnisse gleich wahrscheinlich sind (fairer Würfel, gut gemischte Karten).",
                ),
            },
            {
                type: "text",
                text: L(
                    'Probabilities lie between $0$ (impossible) and $1$ (certain). The **complement** $\\bar{E}$ ("not E") has $P(\\bar{E}) = 1 - P(E)$.',
                    "Wahrscheinlichkeiten liegen zwischen $0$ (unmöglich) und $1$ (sicher). Das **Gegenereignis** $\\bar{E}$ („nicht E“) hat $P(\\bar{E}) = 1 - P(E)$.",
                ),
            },
            {
                type: "example",
                title: L("Rolling a die: an even number", "Würfeln: eine gerade Zahl"),
                steps: [
                    L("favourable: 2, 4, 6", "günstig: 2, 4, 6"),
                    L("$P = \\frac{3}{6} = \\frac{1}{2}$", "$P = \\frac{3}{6} = \\frac{1}{2}$"),
                ],
            },
        ],
        tasks: [
            gen("die", rng => {
                const events = [
                    {
                        question: L(
                            "What is the probability of a number greater than 4?",
                            "Wie groß ist die Wahrscheinlichkeit für eine Zahl größer als 4?",
                        ),
                        n: 2,
                    },
                    {
                        question: L(
                            "What is the probability of a prime number?",
                            "Wie groß ist die Wahrscheinlichkeit für eine Primzahl?",
                        ),
                        n: 3,
                    },
                    {
                        question: L(
                            "What is the probability of at most 2?",
                            "Wie groß ist die Wahrscheinlichkeit für höchstens 2?",
                        ),
                        n: 2,
                    },
                    {
                        question: L(
                            "What is the probability of not rolling a 6?",
                            "Wie groß ist die Wahrscheinlichkeit für keine 6?",
                        ),
                        n: 5,
                    },
                    {
                        question: L(
                            "What is the probability of a multiple of 3?",
                            "Wie groß ist die Wahrscheinlichkeit für ein Vielfaches von 3?",
                        ),
                        n: 2,
                    },
                    {
                        question: L(
                            "What is the probability of an odd number?",
                            "Wie groß ist die Wahrscheinlichkeit für eine ungerade Zahl?",
                        ),
                        n: 3,
                    },
                ];
                const e = rng.pick(events);
                return {
                    kind: "number",
                    prompt: L(
                        m`A fair die is rolled. ${e.question} Enter a fraction.`,
                        m`Ein fairer Würfel wird geworfen. ${e.question} Gib einen Bruch an.`,
                    ),
                    fields: [{ label: "$P =$", answer: fracInput(e.n, 6), form: "fraction" }],
                    explain: L(
                        m`$\\frac{${e.n}}{6} = ${fracTex(e.n, 6)}$`,
                        m`$\\frac{${e.n}}{6} = ${fracTex(e.n, 6)}$`,
                    ),
                };
            }),
            gen("urn", rng => {
                const red = rng.int(1, 9);
                const blue = rng.int(1, 9);
                const green = rng.int(1, 9);
                const total = red + blue + green;
                return {
                    kind: "number",
                    prompt: L(
                        m`A bag holds ${red} red, ${blue} blue and ${green} green marbles. One is drawn at random. What is $P(\\text{not red})$?`,
                        m`In einem Beutel sind ${red} rote, ${blue} blaue und ${green} grüne Kugeln. Eine wird zufällig gezogen. Wie groß ist $P(\\text{nicht rot})$?`,
                    ),
                    fields: [{ label: "$P =$", answer: fracInput(blue + green, total), form: "fraction" }],
                    explain: L(
                        m`$1 - \\frac{${red}}{${total}} = ${fracTex(blue + green, total)}$`,
                        m`$1 - \\frac{${red}}{${total}} = ${fracTex(blue + green, total)}$`,
                    ),
                };
            }),
            gen("two-dice", rng => {
                const sum = rng.int(2, 12);
                const ways = 6 - Math.abs(7 - sum);
                return {
                    kind: "number",
                    prompt: L(
                        m`Two fair dice are rolled. What is the probability that the sum is $${sum}$?`,
                        m`Zwei faire Würfel werden geworfen. Wie groß ist die Wahrscheinlichkeit, dass die Augensumme $${sum}$ ist?`,
                    ),
                    fields: [{ label: "$P =$", answer: fracInput(ways, 36), form: "fraction" }],
                    hint: L("There are 36 equally likely pairs.", "Es gibt 36 gleich wahrscheinliche Paare."),
                    explain:
                        ways === 1
                            ? L(
                                  m`1 of 36 pairs gives ${sum}: $${fracTex(1, 36)}$`,
                                  m`1 von 36 Paaren ergibt ${sum}: $${fracTex(1, 36)}$`,
                              )
                            : L(
                                  m`${ways} of 36 pairs give ${sum}: $${fracTex(ways, 36)}$`,
                                  m`${ways} von 36 Paaren ergeben ${sum}: $${fracTex(ways, 36)}$`,
                              ),
                };
            }),
            gen("valid", rng => {
                const p = rng.int(1, 9) / 10;
                return {
                    kind: "choice",
                    prompt: L(
                        "Which number cannot be a probability?",
                        "Welche Zahl kann keine Wahrscheinlichkeit sein?",
                    ),
                    options: choices(rng, `$${num(1 + p)}$`, [
                        `$${num(p)}$`,
                        "$0$",
                        "$1$",
                        `$${fracTex(rng.int(1, 4), 5)}$`,
                    ]),
                    explain: L(
                        m`Probabilities lie between 0 and 1; $${num(1 + p)} > 1$.`,
                        m`Wahrscheinlichkeiten liegen zwischen 0 und 1; $${num(1 + p)} > 1$.`,
                    ),
                };
            }),
        ],
    },
    {
        id: "tree-diagrams",
        title: L("Tree diagrams", "Baumdiagramme"),
        summary: L(
            "Multi-stage experiments: multiply along a path, add the paths.",
            "Mehrstufige Experimente: entlang eines Pfades multiplizieren, Pfade addieren.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "**Path rule:** the probability of a path is the product of the probabilities along it. **Sum rule:** the probability of an event is the sum of its paths.",
                    "**Pfadregel:** Die Wahrscheinlichkeit eines Pfades ist das Produkt der Wahrscheinlichkeiten entlang des Pfades. **Summenregel:** Die Wahrscheinlichkeit eines Ereignisses ist die Summe seiner Pfade.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [0, 10, 0, 6],
                    grid: 0,
                    axes: false,
                    items: [
                        { kind: "segment", from: [1, 3], to: [4, 4.6], tone: "cyan", label: "0.3" },
                        { kind: "segment", from: [1, 3], to: [4, 1.4], tone: "lime", label: "0.7" },
                        { kind: "segment", from: [4, 4.6], to: [7.5, 5.4], tone: "cyan", label: "0.3" },
                        { kind: "segment", from: [4, 4.6], to: [7.5, 3.8], tone: "lime", label: "0.7" },
                        { kind: "segment", from: [4, 1.4], to: [7.5, 2.2], tone: "cyan", label: "0.3" },
                        { kind: "segment", from: [4, 1.4], to: [7.5, 0.6], tone: "lime", label: "0.7" },
                        { kind: "text", at: [8.6, 5.4], text: "0.09" },
                        { kind: "text", at: [8.6, 3.8], text: "0.21" },
                        { kind: "text", at: [8.6, 2.2], text: "0.21" },
                        { kind: "text", at: [8.6, 0.6], text: "0.49" },
                    ],
                    alt: L(
                        "A two-stage tree: hit with 0.3, miss with 0.7, twice.",
                        "Ein zweistufiger Baum: Treffer mit 0,3, kein Treffer mit 0,7, zweimal.",
                    ),
                },
                caption: L(
                    "Two shots with hit probability 0.3: exactly one hit $= 0.21 + 0.21 = 0.42$.",
                    "Zwei Würfe mit Trefferwahrscheinlichkeit 0,3: genau ein Treffer $= 0.21 + 0.21 = 0.42$.",
                ),
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    '"At least one" is easiest via the complement: $P(\\text{at least one}) = 1 - P(\\text{none})$.',
                    "„Mindestens einer“ geht am leichtesten über das Gegenereignis: $P(\\text{mindestens einer}) = 1 - P(\\text{keiner})$.",
                ),
            },
        ],
        tasks: [
            gen("path", rng => {
                const p = rng.int(1, 9) / 10;
                return {
                    kind: "number",
                    prompt: L(
                        m`A player scores a penalty with probability $${num(p)}$. What is the probability of scoring twice in a row?`,
                        m`Eine Spielerin verwandelt einen Elfmeter mit Wahrscheinlichkeit $${num(p)}$. Wie groß ist die Wahrscheinlichkeit, zweimal hintereinander zu treffen?`,
                    ),
                    fields: [{ label: "$P =$", answer: round(p * p, 4) }],
                    explain: L(
                        m`$${num(p)} \\cdot ${num(p)} = ${num(round(p * p, 4))}$`,
                        m`$${num(p)} \\cdot ${num(p)} = ${num(round(p * p, 4))}$`,
                    ),
                };
            }),
            gen("exactly-one", rng => {
                const p = rng.int(1, 9) / 10;
                const q = round(1 - p, 2);
                return {
                    kind: "number",
                    prompt: L(
                        m`A coin-operated machine works with probability $${num(p)}$ each time. It is used twice. Probability that it works **exactly once**?`,
                        m`Ein Automat funktioniert jedes Mal mit Wahrscheinlichkeit $${num(p)}$. Er wird zweimal benutzt. Wahrscheinlichkeit, dass er **genau einmal** funktioniert?`,
                    ),
                    fields: [{ label: "$P =$", answer: round(2 * p * q, 4) }],
                    explain: L(
                        m`Two paths: $${num(p)} \\cdot ${num(q)} + ${num(q)} \\cdot ${num(p)} = ${num(round(2 * p * q, 4))}$`,
                        m`Zwei Pfade: $${num(p)} \\cdot ${num(q)} + ${num(q)} \\cdot ${num(p)} = ${num(round(2 * p * q, 4))}$`,
                    ),
                };
            }),
            gen("at-least-one", rng => {
                const p = rng.pick([0.1, 0.2, 0.25, 0.3, 0.5]);
                const n = rng.int(2, 5);
                const value = 1 - (1 - p) ** n;
                return {
                    kind: "number",
                    prompt: L(
                        m`Each of ${n} lottery tickets wins with probability $${num(p)}$, independently. What is the probability of at least one win? Round to four decimals.`,
                        m`Jedes von ${n} Losen gewinnt unabhängig mit Wahrscheinlichkeit $${num(p)}$. Wie groß ist die Wahrscheinlichkeit für mindestens einen Gewinn? Runde auf vier Nachkommastellen.`,
                    ),
                    fields: [{ label: "$P \\approx$", answer: round(value, 4), tol: 0.00006 }],
                    explain: L(
                        m`$1 - ${num(1 - p)}^{${n}} \\approx ${num(round(value, 4))}$`,
                        m`$1 - ${num(1 - p)}^{${n}} \\approx ${num(round(value, 4))}$`,
                    ),
                };
            }),
            gen("without-replacement", rng => {
                const red = rng.int(2, 6);
                const blue = rng.int(2, 6);
                const total = red + blue;
                return {
                    kind: "number",
                    prompt: L(
                        m`A bag holds ${red} red and ${blue} blue marbles. Two are drawn **without** putting back. Probability that both are red?`,
                        m`In einem Beutel sind ${red} rote und ${blue} blaue Kugeln. Zwei werden **ohne** Zurücklegen gezogen. Wahrscheinlichkeit, dass beide rot sind?`,
                    ),
                    fields: [
                        { label: "$P =$", answer: fracInput(red * (red - 1), total * (total - 1)), form: "fraction" },
                    ],
                    explain: L(
                        m`$\\frac{${red}}{${total}} \\cdot \\frac{${red - 1}}{${total - 1}} = ${fracTex(red * (red - 1), total * (total - 1))}$`,
                        m`$\\frac{${red}}{${total}} \\cdot \\frac{${red - 1}}{${total - 1}} = ${fracTex(red * (red - 1), total * (total - 1))}$`,
                    ),
                };
            }),
        ],
    },
    {
        id: "combinatorics",
        title: L("Counting: combinatorics", "Abzählen: Kombinatorik"),
        summary: L(
            "Orders, choices with and without order, and the binomial coefficient.",
            "Reihenfolgen, Auswahlen mit und ohne Reihenfolge, und der Binomialkoeffizient.",
        ),
        lesson: [
            {
                type: "table",
                head: [L("Situation", "Situation"), L("Count", "Anzahl", "number of ways")],
                rows: [
                    [L("arrange $n$ objects", "$n$ Objekte anordnen"), "$n!$"],
                    [
                        L("$k$ from $n$, order matters, no repeats", "$k$ aus $n$, mit Reihenfolge, ohne Wiederholung"),
                        "$\\frac{n!}{(n-k)!}$",
                    ],
                    [
                        L("$k$ from $n$, order does not matter", "$k$ aus $n$, ohne Reihenfolge"),
                        "$\\binom{n}{k} = \\frac{n!}{k!(n-k)!}$",
                    ],
                    [L("$k$ times one of $n$, with repeats", "$k$-mal eins von $n$, mit Wiederholung"), "$n^k$"],
                ],
                caption: L(
                    "$n! = 1 \\cdot 2 \\cdot \\ldots \\cdot n$ is read “n factorial”.",
                    "$n! = 1 \\cdot 2 \\cdot \\ldots \\cdot n$ liest man „n Fakultät“.",
                ),
            },
            {
                type: "example",
                title: L("Lotto 6 out of 49", "Lotto 6 aus 49"),
                steps: [
                    L(
                        "Order does not matter: $\\binom{49}{6} = 13\\,983\\,816$",
                        "Reihenfolge egal: $\\binom{49}{6} = 13\\,983\\,816$",
                    ),
                ],
            },
            {
                type: "note",
                tone: "tip",
                text: L("In the calculator: `nCr(49; 6)` and `5!`.", "Im Rechner: `nCr(49; 6)` und `5!`."),
            },
        ],
        tasks: [
            gen("arrange", rng => {
                const n = rng.int(3, 8);
                return {
                    kind: "number",
                    prompt: L(
                        m`In how many orders can ${n} people stand in a queue?`,
                        m`Auf wie viele Arten können sich ${n} Personen in einer Reihe aufstellen?`,
                    ),
                    fields: [{ answer: factorial(n), form: "integer" }],
                    explain: L(m`$${n}! = ${factorial(n)}$`, m`$${n}! = ${factorial(n)}$`),
                };
            }),
            gen("podium", rng => {
                const n = rng.int(5, 12);
                return {
                    kind: "number",
                    prompt: L(
                        m`${n} runners start a race. How many different podiums (gold, silver, bronze) are possible?`,
                        m`${n} Läuferinnen starten in einem Rennen. Wie viele verschiedene Siegertreppchen (Gold, Silber, Bronze) sind möglich?`,
                    ),
                    fields: [{ answer: n * (n - 1) * (n - 2), form: "integer" }],
                    explain: L(
                        m`Order matters: $${n} \\cdot ${n - 1} \\cdot ${n - 2} = ${n * (n - 1) * (n - 2)}$`,
                        m`Reihenfolge zählt: $${n} \\cdot ${n - 1} \\cdot ${n - 2} = ${n * (n - 1) * (n - 2)}$`,
                    ),
                };
            }),
            gen("committee", rng => {
                const n = rng.int(6, 15);
                const k = rng.int(2, 4);
                return {
                    kind: "number",
                    prompt: L(
                        m`A club of ${n} picks ${k} members for a committee. How many committees are possible?`,
                        m`Ein Verein mit ${n} Mitgliedern wählt ${k} davon für einen Ausschuss. Wie viele Ausschüsse sind möglich?`,
                    ),
                    fields: [{ answer: nCr(n, k), form: "integer" }],
                    explain: L(
                        m`Order does not matter: $\\binom{${n}}{${k}} = ${nCr(n, k)}$`,
                        m`Reihenfolge egal: $\\binom{${n}}{${k}} = ${nCr(n, k)}$`,
                    ),
                };
            }),
            gen("pin", rng => {
                const digits = rng.int(3, 6);
                return {
                    kind: "number",
                    prompt: L(
                        m`How many PIN codes with ${digits} digits (0–9, repeats allowed) are there?`,
                        m`Wie viele ${digits}-stellige PINs (Ziffern 0–9, Wiederholung erlaubt) gibt es?`,
                    ),
                    fields: [{ answer: 10 ** digits, form: "integer" }],
                    explain: L(m`$10^{${digits}} = ${10 ** digits}$`, m`$10^{${digits}} = ${10 ** digits}$`),
                };
            }),
            gen("which", rng => {
                const cases = [
                    { what: L("choosing 3 toppings out of 8", "3 von 8 Pizzabelägen auswählen"), a: "c" },
                    {
                        what: L(
                            "giving 3 different prizes to 3 of 8 people",
                            "3 verschiedene Preise an 3 von 8 Personen vergeben",
                        ),
                        a: "p",
                    },
                    {
                        what: L(
                            "rolling a die 3 times and noting the sequence",
                            "3-mal würfeln und die Folge notieren",
                        ),
                        a: "r",
                    },
                ];
                const c = rng.pick(cases);
                const options = [
                    { label: "$\\binom{8}{3}$", k: "c" },
                    { label: "$8 \\cdot 7 \\cdot 6$", k: "p" },
                    { label: "$6^3$", k: "r" },
                ];
                return {
                    kind: "choice",
                    prompt: L(m`Which count fits: ${c.what}?`, m`Welche Anzahl passt: ${c.what}?`),
                    options: options.map(o =>
                        o.k === c.a ? { label: o.label, correct: true as const } : { label: o.label },
                    ),
                    explain:
                        c.a === "c"
                            ? L(
                                  "No order, no repeats: binomial coefficient.",
                                  "Ohne Reihenfolge, ohne Wiederholung: Binomialkoeffizient.",
                              )
                            : c.a === "p"
                              ? L(
                                    "Order matters (different prizes), no repeats.",
                                    "Reihenfolge zählt (verschiedene Preise), ohne Wiederholung.",
                                )
                              : L("With repeats and order: $6^3$.", "Mit Wiederholung und Reihenfolge: $6^3$."),
                };
            }),
        ],
    },
    {
        id: "conditional",
        title: L("Conditional probability", "Bedingte Wahrscheinlichkeit"),
        summary: L(
            "Probabilities under a condition, two-way tables and Bayes.",
            "Wahrscheinlichkeiten unter einer Bedingung, Vierfeldertafeln und Bayes.",
        ),
        lesson: [
            {
                type: "math",
                tex: "P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}",
                caption: L(
                    "The probability of A, given that B happened.",
                    "Die Wahrscheinlichkeit von A, wenn B eingetreten ist.",
                ),
            },
            {
                type: "text",
                text: L(
                    "$A \\cap B$ means that both happen. $A$ and $B$ are **independent** when $P(A \\cap B) = P(A) \\cdot P(B)$: knowing one tells you nothing about the other.",
                    "$A \\cap B$ heißt: Beides tritt ein. $A$ und $B$ sind **unabhängig**, wenn $P(A \\cap B) = P(A) \\cdot P(B)$: Das eine verrät nichts über das andere.",
                ),
            },
            {
                type: "table",
                head: ["", "$B$", "$\\bar{B}$", L("total", "gesamt")],
                rows: [
                    ["$A$", "$0.12$", "$0.18$", "$0.30$"],
                    ["$\\bar{A}$", "$0.28$", "$0.42$", "$0.70$"],
                    [L("total", "gesamt"), "$0.40$", "$0.60$", "$1$"],
                ],
                caption: L(
                    "A two-way table: $P(A \\mid B) = \\frac{0.12}{0.40} = 0.3$.",
                    "Eine Vierfeldertafel: $P(A \\mid B) = \\frac{0.12}{0.40} = 0.3$.",
                ),
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "$P(A \\mid B)$ and $P(B \\mid A)$ are different. A test that is 99 % reliable can still give mostly false alarms when the illness is rare.",
                    "$P(A \\mid B)$ und $P(B \\mid A)$ sind verschieden. Ein zu 99 % zuverlässiger Test kann trotzdem meist Fehlalarme liefern, wenn die Krankheit selten ist.",
                ),
            },
        ],
        tasks: [
            gen("table", rng => {
                const ab = rng.int(5, 30);
                const anb = rng.int(5, 30);
                const nab = rng.int(5, 30);
                const nanb = rng.int(5, 30);
                const b = ab + nab;
                return {
                    kind: "number",
                    prompt: L(
                        m`In a survey, ${ab} people do sport (A) and eat healthily (B), ${anb} do sport but don't eat healthily, ${nab} eat healthily without sport, ${nanb} do neither. What is $P(A \\mid B)$? Give a fraction or round to three decimals.`,
                        m`In einer Umfrage treiben ${ab} Personen Sport (A) und ernähren sich gesund (B), ${anb} treiben Sport ohne gesunde Ernährung, ${nab} ernähren sich gesund ohne Sport, ${nanb} tun keins von beidem. Wie groß ist $P(A \\mid B)$? Gib einen Bruch an oder runde auf drei Nachkommastellen.`,
                    ),
                    fields: [{ label: "$P(A \\mid B) =$", answer: fracInput(ab, b), tol: 0.00051 }],
                    explain: L(
                        m`Among the ${b} who eat healthily, ${ab} do sport: $${fracTex(ab, b)}$`,
                        m`Unter den ${b}, die sich gesund ernähren, treiben ${ab} Sport: $${fracTex(ab, b)}$`,
                    ),
                };
            }),
            gen("formula", rng => {
                const pb = rng.int(2, 8) / 10;
                const pab = round(pb * (rng.int(1, 9) / 10), 2);
                return {
                    kind: "number",
                    prompt: L(
                        m`$P(A \\cap B) = ${num(pab)}$ and $P(B) = ${num(pb)}$. Calculate $P(A \\mid B)$.`,
                        m`$P(A \\cap B) = ${num(pab)}$ und $P(B) = ${num(pb)}$. Berechne $P(A \\mid B)$.`,
                    ),
                    fields: [{ answer: round(pab / pb, 6), tol: 0.0001 }],
                    explain: L(
                        m`$\\frac{${num(pab)}}{${num(pb)}} = ${num(round(pab / pb, 4))}$`,
                        m`$\\frac{${num(pab)}}{${num(pb)}} = ${num(round(pab / pb, 4))}$`,
                    ),
                };
            }),
            gen("bayes", rng => {
                const prevalence = rng.pick([0.01, 0.02, 0.05, 0.1]);
                const sensitivity = rng.pick([0.9, 0.95, 0.99]);
                const falsePositive = rng.pick([0.02, 0.05, 0.1]);
                const positive = prevalence * sensitivity + (1 - prevalence) * falsePositive;
                const value = (prevalence * sensitivity) / positive;
                return {
                    kind: "number",
                    prompt: L(
                        m`${num(prevalence * 100)} % of people have an illness. A test finds it in ${num(sensitivity * 100)} % of the ill, but is also positive for ${num(falsePositive * 100)} % of the healthy. Someone tests positive. How likely is it that they are ill? Round to three decimals.`,
                        m`${num(prevalence * 100)} % der Menschen haben eine Krankheit. Ein Test erkennt sie bei ${num(sensitivity * 100)} % der Kranken, ist aber auch bei ${num(falsePositive * 100)} % der Gesunden positiv. Jemand testet positiv. Wie wahrscheinlich ist die Person krank? Runde auf drei Nachkommastellen.`,
                    ),
                    fields: [{ label: "$P \\approx$", answer: round(value, 3), tol: 0.00051 }],
                    explain: L(
                        m`$\\frac{${num(prevalence)} \\cdot ${num(sensitivity)}}{${num(prevalence)} \\cdot ${num(sensitivity)} + ${num(1 - prevalence)} \\cdot ${num(falsePositive)}} \\approx ${num(round(value, 3))}$`,
                        m`$\\frac{${num(prevalence)} \\cdot ${num(sensitivity)}}{${num(prevalence)} \\cdot ${num(sensitivity)} + ${num(1 - prevalence)} \\cdot ${num(falsePositive)}} \\approx ${num(round(value, 3))}$`,
                    ),
                };
            }),
            gen("independent", rng => {
                const pa = rng.int(2, 8) / 10;
                const pb = rng.int(2, 8) / 10;
                const independent = rng.bool();
                // A dependent pair still needs a possible P(A ∩ B): at most the smaller of the two, at least P(A) + P(B) - 1.
                const possible = [-0.05, -0.02, 0.02, 0.05]
                    .map(shift => round(pa * pb + shift, 2))
                    .filter(value => value > 0 && value <= Math.min(pa, pb) && value >= pa + pb - 1);
                const pab = independent ? round(pa * pb, 2) : rng.pick(possible);
                return {
                    kind: "choice",
                    prompt: L(
                        m`$P(A) = ${num(pa)}$, $P(B) = ${num(pb)}$, $P(A \\cap B) = ${num(pab)}$. Are A and B independent?`,
                        m`$P(A) = ${num(pa)}$, $P(B) = ${num(pb)}$, $P(A \\cap B) = ${num(pab)}$. Sind A und B unabhängig?`,
                    ),
                    options: [
                        independent ? { label: L("yes", "ja"), correct: true as const } : { label: L("yes", "ja") },
                        independent ? { label: L("no", "nein") } : { label: L("no", "nein"), correct: true as const },
                    ],
                    explain: independent
                        ? L(
                              m`Independent means $P(A \\cap B) = P(A) \\cdot P(B)$. Here $${num(pa)} \\cdot ${num(pb)} = ${num(round(pa * pb, 4))}$, exactly $P(A \\cap B)$: independent.`,
                              m`Unabhängig heißt $P(A \\cap B) = P(A) \\cdot P(B)$. Hier ist $${num(pa)} \\cdot ${num(pb)} = ${num(round(pa * pb, 4))}$, genau $P(A \\cap B)$: unabhängig.`,
                          )
                        : L(
                              m`Independent means $P(A \\cap B) = P(A) \\cdot P(B)$. Here $${num(pa)} \\cdot ${num(pb)} = ${num(round(pa * pb, 4))} \\ne ${num(pab)}$: not independent.`,
                              m`Unabhängig heißt $P(A \\cap B) = P(A) \\cdot P(B)$. Hier ist $${num(pa)} \\cdot ${num(pb)} = ${num(round(pa * pb, 4))} \\ne ${num(pab)}$: nicht unabhängig.`,
                          ),
                };
            }),
        ],
    },
    {
        id: "binomial",
        title: L("The binomial distribution", "Die Binomialverteilung"),
        summary: L(
            "n independent trials with the same success probability p.",
            "n unabhängige Versuche mit gleicher Trefferwahrscheinlichkeit p.",
        ),
        lesson: [
            {
                type: "math",
                tex: "P(X = k) = \\binom{n}{k} p^k (1 - p)^{n - k}",
                caption: L(
                    "$\\binom{n}{k}$ counts the paths with exactly $k$ hits, $p^k(1-p)^{n-k}$ is the probability of each.",
                    "$\\binom{n}{k}$ zählt die Pfade mit genau $k$ Treffern, $p^k(1-p)^{n-k}$ ist die Wahrscheinlichkeit jedes Pfades.",
                ),
            },
            {
                type: "text",
                text: L(
                    'Expected value $\\mu = n \\cdot p$, standard deviation $\\sigma = \\sqrt{n p (1 - p)}$. "At most $k$" adds $P(X = 0)$ up to $P(X = k)$.',
                    "Erwartungswert $\\mu = n \\cdot p$, Standardabweichung $\\sigma = \\sqrt{n p (1 - p)}$. „Höchstens $k$“ addiert $P(X = 0)$ bis $P(X = k)$.",
                ),
            },
            {
                type: "figure",
                figure: {
                    view: [-1, 11, -0.05, 0.35],
                    grid: 0.05,
                    items: Array.from({ length: 11 }, (_, k) => ({
                        kind: "segment" as const,
                        from: [k, 0] as const,
                        to: [k, nCr(10, k) * 0.3 ** k * 0.7 ** (10 - k)] as const,
                        tone: "cyan" as const,
                    })),
                    alt: L(
                        "Bars for P(X = k), n = 10, p = 0.3; the highest bar is at k = 3.",
                        "Balken für P(X = k), n = 10, p = 0,3; der höchste Balken steht bei k = 3.",
                    ),
                },
                caption: L(
                    "$n = 10$, $p = 0.3$: the bars peak at $\\mu = 3$.",
                    "$n = 10$, $p = 0.3$: Die Balken sind bei $\\mu = 3$ am höchsten.",
                ),
            },
        ],
        tasks: [
            gen("exactly", rng => {
                const n = rng.int(4, 12);
                const p = rng.pick([0.1, 0.2, 0.25, 0.3, 0.5, 0.6, 0.8]);
                const chance = (hits: number) => nCr(n, hits) * p ** hits * (1 - p) ** (n - hits);
                // Only outcomes that are not vanishingly rare: 0.0002 teaches nothing about rounding.
                const k = rng.pick(
                    Array.from({ length: n + 1 }, (_, hits) => hits).filter(hits => chance(hits) >= 0.01),
                );
                const value = chance(k);
                return {
                    kind: "number",
                    prompt: L(
                        m`$X$ is binomial with $n = ${n}$, $p = ${num(p)}$. Calculate $P(X = ${k})$, rounded to four decimals.`,
                        m`$X$ ist binomialverteilt mit $n = ${n}$, $p = ${num(p)}$. Berechne $P(X = ${k})$, gerundet auf vier Nachkommastellen.`,
                    ),
                    fields: [{ answer: round(value, 4), tol: 0.00006 }],
                    explain: L(
                        m`$P(X = k) = \\binom{n}{k} p^k (1 - p)^{n - k}$: $\\binom{${n}}{${k}} \\cdot ${num(p)}^{${k}} \\cdot ${num(round(1 - p, 2))}^{${n - k}} = ${nCr(n, k)} \\cdot ${num(p)}^{${k}} \\cdot ${num(round(1 - p, 2))}^{${n - k}} \\approx ${num(round(value, 4))}$`,
                        m`$P(X = k) = \\binom{n}{k} p^k (1 - p)^{n - k}$: $\\binom{${n}}{${k}} \\cdot ${num(p)}^{${k}} \\cdot ${num(round(1 - p, 2))}^{${n - k}} = ${nCr(n, k)} \\cdot ${num(p)}^{${k}} \\cdot ${num(round(1 - p, 2))}^{${n - k}} \\approx ${num(round(value, 4))}$`,
                    ),
                };
            }),
            gen("expectation", rng => {
                const n = rng.int(2, 20) * 10;
                const p = rng.pick([0.1, 0.2, 0.25, 0.4, 0.5]);
                return {
                    kind: "number",
                    prompt: L(
                        m`A multiple-choice test has ${n} questions; guessing is right with probability $${num(p)}$. How many right answers do you expect when guessing all of them?`,
                        m`Ein Test hat ${n} Fragen; Raten ist mit Wahrscheinlichkeit $${num(p)}$ richtig. Wie viele richtige Antworten erwartest du, wenn du alle rätst?`,
                    ),
                    fields: [{ label: "$\\mu =$", answer: n * p }],
                    explain: L(
                        m`$\\mu = n p = ${n} \\cdot ${num(p)} = ${num(n * p)}$`,
                        m`$\\mu = n p = ${n} \\cdot ${num(p)} = ${num(n * p)}$`,
                    ),
                };
            }),
            gen("at-most", rng => {
                const n = rng.int(3, 6);
                const p = rng.pick([0.2, 0.3, 0.5]);
                const k = rng.int(0, 2);
                let value = 0;
                for (let i = 0; i <= k; i += 1) value += nCr(n, i) * p ** i * (1 - p) ** (n - i);
                return {
                    kind: "number",
                    prompt: L(
                        m`$X$ is binomial with $n = ${n}$, $p = ${num(p)}$. Calculate $P(X \\le ${k})$, rounded to four decimals.`,
                        m`$X$ ist binomialverteilt mit $n = ${n}$, $p = ${num(p)}$. Berechne $P(X \\le ${k})$, gerundet auf vier Nachkommastellen.`,
                    ),
                    fields: [{ answer: round(value, 4), tol: 0.00006 }],
                    explain: L(
                        m`$${Array.from({ length: k + 1 }, (_, i) => `P(X = ${i})`).join(" + ")} \\approx ${num(round(value, 4))}$`,
                        m`$${Array.from({ length: k + 1 }, (_, i) => `P(X = ${i})`).join(" + ")} \\approx ${num(round(value, 4))}$`,
                    ),
                };
            }),
            gen("conditions", rng => {
                const cases = [
                    {
                        what: L("rolling a die 10 times and counting sixes", "10-mal würfeln und die Sechsen zählen"),
                        ok: true,
                    },
                    {
                        what: L(
                            "drawing 5 cards from a deck without putting back and counting aces",
                            "5 Karten ohne Zurücklegen ziehen und die Asse zählen",
                        ),
                        ok: false,
                        why: L(
                            "Without putting back, the chance of an ace changes with every card drawn: p is not the same each time, so not binomial.",
                            "Ohne Zurücklegen ändert sich die Chance auf ein Ass mit jeder gezogenen Karte: p ist nicht jedes Mal gleich, also nicht binomialverteilt.",
                        ),
                    },
                    { what: L("20 coin flips, counting heads", "20 Münzwürfe, Kopf zählen"), ok: true },
                    {
                        what: L(
                            "rolling a die until the first six and counting the rolls",
                            "würfeln bis zur ersten Sechs und die Würfe zählen",
                        ),
                        ok: false,
                        why: L(
                            "The number of rolls is not fixed in advance; it is what you count. A binomial distribution needs a fixed n.",
                            "Die Anzahl der Würfe steht nicht vorher fest; sie ist das, was gezählt wird. Eine Binomialverteilung braucht ein festes n.",
                        ),
                    },
                ];
                const c = rng.pick(cases);
                return {
                    kind: "choice",
                    prompt: L(m`Is this binomially distributed: ${c.what}?`, m`Ist das binomialverteilt: ${c.what}?`),
                    options: [
                        c.ok ? { label: L("yes", "ja"), correct: true as const } : { label: L("yes", "ja") },
                        c.ok ? { label: L("no", "nein") } : { label: L("no", "nein"), correct: true as const },
                    ],
                    explain:
                        c.why ??
                        L(
                            "Fixed number of independent trials, same p each time: binomial.",
                            "Feste Anzahl unabhängiger Versuche, jedes Mal gleiches p: binomialverteilt.",
                        ),
                };
            }),
        ],
    },
    {
        id: "expected-value",
        title: L("Random variables and expected value", "Zufallsgrößen und Erwartungswert"),
        summary: L(
            "What a game pays on average, and when it is fair.",
            "Was ein Spiel im Schnitt auszahlt, und wann es fair ist.",
        ),
        lesson: [
            { type: "math", tex: "E(X) = \\sum_i x_i \\cdot P(X = x_i)" },
            {
                type: "text",
                text: L(
                    "The **expected value** is the long-run average of a random variable. A game is **fair** when the expected gain (payout minus stake) is $0$.",
                    "Der **Erwartungswert** ist der langfristige Durchschnitt einer Zufallsgröße. Ein Spiel ist **fair**, wenn der erwartete Gewinn (Auszahlung minus Einsatz) $0$ ist.",
                ),
            },
            {
                type: "example",
                title: L(
                    "Stake 2 €: a six pays 9 €, anything else nothing",
                    "Einsatz 2 €: Eine Sechs zahlt 9 € aus, sonst nichts",
                ),
                steps: [
                    L(
                        "$E(\\text{payout}) = 9 \\cdot \\frac{1}{6} = 1.50$ €",
                        "$E(\\text{Auszahlung}) = 9 \\cdot \\frac{1}{6} = 1.50$ €",
                    ),
                    L(
                        "Expected gain $1.50 - 2 = -0.50$ €: unfair to the player.",
                        "Erwarteter Gewinn $1.50 - 2 = -0.50$ €: unfair für den Spieler.",
                    ),
                ],
            },
        ],
        tasks: [
            gen("expected", rng => {
                const values = [rng.int(0, 3), rng.int(4, 8), rng.int(9, 20)];
                const weights = rng.pick([
                    [5, 3, 2],
                    [6, 3, 1],
                    [4, 4, 2],
                    [7, 2, 1],
                ]);
                const e = values.reduce((sum, v, i) => sum + (v * weights[i]!) / 10, 0);
                // Semicolons: "0,5, 0,3, 0,2" cannot be read where a comma is the decimal mark.
                const chances = weights.map(w => num(w / 10)).join(";\\ ");
                return {
                    kind: "number",
                    prompt: L(
                        m`$X$ takes the values $${list(values)}$ with probabilities $${chances}$. Calculate $E(X)$.`,
                        m`$X$ nimmt die Werte $${list(values)}$ mit den Wahrscheinlichkeiten $${chances}$ an. Berechne $E(X)$.`,
                    ),
                    fields: [{ label: "$E(X) =$", answer: round(e, 6) }],
                    explain: L(
                        m`$${values.map((v, i) => `${v} \\cdot ${num(weights[i]! / 10)}`).join(" + ")} = ${num(round(e, 6))}$`,
                        m`$${values.map((v, i) => `${v} \\cdot ${num(weights[i]! / 10)}`).join(" + ")} = ${num(round(e, 6))}$`,
                    ),
                };
            }),
            gen("die-game", rng => {
                const payout = rng.int(3, 12);
                const stake = rng.int(1, 3);
                const gain = payout / 6 - stake;
                return {
                    kind: "number",
                    prompt: L(
                        m`Stake ${stake} €. You roll a die; a six pays ${payout} €, otherwise nothing. What is your expected gain per game? Round to the cent.`,
                        m`Einsatz ${stake} €. Du würfelst; eine Sechs zahlt ${payout} € aus, sonst nichts. Wie hoch ist dein erwarteter Gewinn pro Spiel? Runde auf den Cent.`,
                    ),
                    fields: [{ answer: round(gain, 2), tol: 0.0051, unit: "€" }],
                    explain: L(
                        m`$${payout} \\cdot \\frac{1}{6} - ${stake} \\approx ${num(round(gain, 2))}$ €`,
                        m`$${payout} \\cdot \\frac{1}{6} - ${stake} \\approx ${num(round(gain, 2))}$ €`,
                    ),
                };
            }),
            gen("fair", rng => {
                const stake = rng.int(1, 5);
                const denominator = rng.pick([2, 4, 5, 6, 10]);
                return {
                    kind: "number",
                    prompt: L(
                        m`You win with probability $\\frac{1}{${denominator}}$ and pay ${stake} € stake. What payout for a win makes the game fair?`,
                        m`Du gewinnst mit Wahrscheinlichkeit $\\frac{1}{${denominator}}$ und zahlst ${stake} € Einsatz. Welche Auszahlung beim Gewinn macht das Spiel fair?`,
                    ),
                    fields: [{ answer: stake * denominator, unit: "€" }],
                    explain: L(
                        m`Call the payout $a$: $a \\cdot \\frac{1}{${denominator}} = ${stake}$, so $a = ${stake * denominator}$ €.`,
                        m`Nenne die Auszahlung $a$: $a \\cdot \\frac{1}{${denominator}} = ${stake}$, also $a = ${stake * denominator}$ €.`,
                    ),
                };
            }),
            gen("missing-probability", rng => {
                const a = rng.int(1, 4) / 10;
                const b = rng.int(1, 4) / 10;
                const c = round(1 - a - b, 2);
                return {
                    kind: "number",
                    prompt: L(
                        m`$P(X = 1) = ${num(a)}$, $P(X = 2) = ${num(b)}$, and $X$ only takes the values 1, 2, 3. What is $P(X = 3)$?`,
                        m`$P(X = 1) = ${num(a)}$, $P(X = 2) = ${num(b)}$, und $X$ nimmt nur die Werte 1, 2, 3 an. Wie groß ist $P(X = 3)$?`,
                    ),
                    fields: [{ answer: c }],
                    explain: L(
                        m`All probabilities add up to 1: $1 - ${num(a)} - ${num(b)} = ${num(c)}$`,
                        m`Alle Wahrscheinlichkeiten ergeben zusammen 1: $1 - ${num(a)} - ${num(b)} = ${num(c)}$`,
                    ),
                };
            }),
        ],
    },
];
