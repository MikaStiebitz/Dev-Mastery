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

/** P(X ≤ k) of a binomial distribution. */
function cumulative(n: number, p: number, k: number): number {
    let sum = 0;
    for (let i = 0; i <= k; i += 1) sum += nCr(n, i) * p ** i * (1 - p) ** (n - i);
    return sum;
}

interface TestSetup {
    n: number;
    p: number;
    /** The significance level in percent. */
    alpha: number;
    /** Left-tailed: the region is {0, …, k}. Right-tailed: {k, …, n}. */
    k: number;
}

/**
 * Binomial tests whose rejection region can be read off a table of four-decimal values: it is not
 * empty, and no value near its edge is so close to α that rounding would decide.
 */
function testSetups(tail: "left" | "right"): TestSetup[] {
    const setups: TestSetup[] = [];
    for (const n of [20, 25, 30, 40, 50])
        for (const p of [0.2, 0.25, 0.3, 0.4, 0.5, 0.6])
            for (const alpha of [1, 5, 10]) {
                const tailOf = (k: number) => (tail === "left" ? cumulative(n, p, k) : 1 - cumulative(n, p, k - 1));
                const inside = Array.from({ length: n + 1 }, (_, k) => k).filter(k => tailOf(k) <= alpha / 100);
                const k = tail === "left" ? inside.at(-1) : inside[0];
                if (k === undefined || k < 2 || k > n - 2) continue;
                const clear = [k - 1, k, k + 1].every(j => Math.abs(tailOf(j) - alpha / 100) > 0.0006);
                if (clear) setups.push({ n, p, alpha, k });
            }
    return setups;
}

const LEFT_TESTS = testSetups("left");
const RIGHT_TESTS = testSetups("right");

/** "$P(X \\le 3) = 0.0160$; …" for the given counts. */
const table = (n: number, p: number, counts: readonly number[]) =>
    counts.map(k => `$P(X \\le ${k}) = ${cumulative(n, p, k).toFixed(4)}$`).join("; ");

/** Claims with a suspicion that has a direction. */
const SUSPICIONS = [
    {
        story: L(
            "A maker says that 3 % of its lamps are faulty. A shop suspects that there are more.",
            "Ein Hersteller sagt, dass 3 % seiner Lampen defekt sind. Ein Geschäft vermutet, dass es mehr sind.",
        ),
        p: 0.03,
        more: true,
    },
    {
        story: L(
            "A medicine is said to help in 70 % of cases. A doctor suspects that it helps less often.",
            "Ein Medikament soll in 70 % der Fälle helfen. Eine Ärztin vermutet, dass es seltener hilft.",
        ),
        p: 0.7,
        more: false,
    },
    {
        story: L(
            "A party got 40 % at the last election. It fears that it has lost support.",
            "Eine Partei hatte bei der letzten Wahl 40 %. Sie befürchtet, an Zustimmung verloren zu haben.",
        ),
        p: 0.4,
        more: false,
    },
    {
        story: L(
            "A firm says that 90 % of its parcels arrive the next day. A customer thinks the share is smaller.",
            "Eine Firma sagt, dass 90 % ihrer Pakete am nächsten Tag ankommen. Ein Kunde hält den Anteil für kleiner.",
        ),
        p: 0.9,
        more: false,
    },
    {
        story: L(
            "80 % of a kind of seed germinate. A gardener hopes that a new method raises this share.",
            "80 % einer Saatgutsorte keimen. Eine Gärtnerin hofft, dass eine neue Methode diesen Anteil erhöht.",
        ),
        p: 0.8,
        more: true,
    },
    {
        story: L(
            "10 % of customers used to buy a warranty. After an advert the shop hopes that more do.",
            "Bisher kauften 10 % der Kunden eine Garantie. Nach einer Werbung hofft das Geschäft, dass es mehr sind.",
        ),
        p: 0.1,
        more: true,
    },
] as const;

/** The quantile of the usual confidence level of 95 %. */
const Z95 = 1.96;

/** The half-width of the 95 % interval around the relative frequency h. */
const margin = (h: number, n: number) => Z95 * Math.sqrt((h * (1 - h)) / n);

/** Whether rounding to three decimals is safe: the value is not close to a half step. */
const clearAtThree = (value: number) => Math.abs(((value * 1000) % 1) - 0.5) > 0.1;

/** Samples whose margin and limits round without doubt, with at least 10 hits and 10 misses. */
const SAMPLES: readonly { n: number; hits: number }[] = [100, 200, 250, 400, 500, 800, 1000, 2000].flatMap(n =>
    [0.15, 0.2, 0.3, 0.35, 0.4, 0.45, 0.55, 0.6, 0.65, 0.7, 0.8].flatMap(h => {
        const e = margin(h, n);
        const hits = Math.round(h * n);
        return [e, h - e, h + e].every(clearAtThree) ? [{ n, hits }] : [];
    }),
);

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
    {
        id: "hypothesis-tests",
        title: L("Testing a hypothesis", "Hypothesen testen"),
        summary: L(
            "Deciding with data whether a claim about a probability still holds.",
            "Mit Daten entscheiden, ob eine Behauptung über eine Wahrscheinlichkeit noch haltbar ist.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A test checks a claim about a probability $p$ with data. The claim is the **null hypothesis** $H_0$, say $p = 0.5$. What is suspected instead is the **alternative** $H_1$: $p < 0.5$ (a **left-tailed** test) or $p > 0.5$ (a **right-tailed** test).",
                    "Ein Test prüft eine Behauptung über eine Wahrscheinlichkeit $p$ mit Daten. Die Behauptung ist die **Nullhypothese** $H_0$, etwa $p = 0.5$. Was man stattdessen vermutet, ist die **Gegenhypothese** $H_1$: $p < 0.5$ (ein **linksseitiger** Test) oder $p > 0.5$ (ein **rechtsseitiger** Test).",
                ),
            },
            {
                type: "text",
                text: L(
                    "You run $n$ trials and count the hits $X$. If $H_0$ is true, $X$ is binomial, so you know which counts are rare. The **rejection region** $K$ holds the counts that speak for $H_1$ and together have a probability of at most $\\alpha$, the **significance level** (often $5\\,\\%$). If the count you observe lies in $K$, you reject $H_0$.",
                    "Du machst $n$ Versuche und zählst die Treffer $X$. Stimmt $H_0$, ist $X$ binomialverteilt, du weißt also, welche Anzahlen selten sind. Der **Ablehnungsbereich** $K$ enthält die Anzahlen, die für $H_1$ sprechen und zusammen höchstens die Wahrscheinlichkeit $\\alpha$ haben, das **Signifikanzniveau** (oft $5\\,\\%$). Liegt die beobachtete Anzahl in $K$, verwirfst du $H_0$.",
                ),
            },
            {
                type: "math",
                tex: [
                    "H_1: p < p_0 \\Rightarrow P(X \\le k) \\le \\alpha, \\quad K = \\{0, \\ldots, k\\}",
                    "H_1: p > p_0 \\Rightarrow P(X \\ge k) \\le \\alpha, \\quad K = \\{k, \\ldots, n\\}",
                    "P(X \\ge k) = 1 - P(X \\le k - 1)",
                ],
                caption: L(
                    "On the left take the largest $k$ that fits, on the right the smallest.",
                    "Links nimmt man das größte $k$, das passt, rechts das kleinste.",
                ),
            },
            {
                type: "example",
                title: L(
                    "$n = 20$, $H_0: p = 0.5$, $H_1: p < 0.5$, $\\alpha = 5\\,\\%$",
                    "$n = 20$, $H_0: p = 0.5$, $H_1: p < 0.5$, $\\alpha = 5\\,\\%$",
                ),
                steps: [
                    L("$P(X \\le 5) = 0.0207$, still at most $0.05$", "$P(X \\le 5) = 0.0207$, noch höchstens $0.05$"),
                    L("$P(X \\le 6) = 0.0577$, already too much", "$P(X \\le 6) = 0.0577$, schon zu viel"),
                    L(
                        "So $K = \\{0, \\ldots, 5\\}$. With $7$ hits you do not reject $H_0$, with $4$ you do.",
                        "Also $K = \\{0, \\ldots, 5\\}$. Bei $7$ Treffern verwirfst du $H_0$ nicht, bei $4$ schon.",
                    ),
                ],
            },
            {
                type: "figure",
                figure: {
                    view: [-1, 21, -0.03, 0.2],
                    grid: 0.05,
                    items: Array.from({ length: 21 }, (_, k) => ({
                        kind: "segment" as const,
                        from: [k, 0] as const,
                        to: [k, nCr(20, k) * 0.5 ** 20] as const,
                        tone: k <= 5 ? ("coral" as const) : ("cyan" as const),
                    })),
                    alt: L(
                        "Bars for n = 20, p = 0.5; the bars from 0 to 5 are marked as the rejection region.",
                        "Balken für n = 20, p = 0,5; die Balken von 0 bis 5 sind als Ablehnungsbereich markiert.",
                    ),
                },
                caption: L(
                    "The coral bars are the rejection region: together about $2.1\\,\\%$.",
                    "Die roten Balken sind der Ablehnungsbereich: zusammen etwa $2.1\\,\\%$.",
                ),
            },
            {
                type: "note",
                tone: "warn",
                text: L(
                    "Not rejecting $H_0$ does not prove it. Two errors are possible: rejecting a true $H_0$ (**type I**, its probability is at most $\\alpha$) and keeping a false $H_0$ (**type II**). A claim like “at most $3\\,\\%$” is tested with the value $p = 0.03$ at its edge.",
                    "$H_0$ nicht zu verwerfen, beweist sie nicht. Zwei Fehler sind möglich: eine wahre $H_0$ verwerfen (**Fehler 1. Art**, seine Wahrscheinlichkeit ist höchstens $\\alpha$) und eine falsche $H_0$ beibehalten (**Fehler 2. Art**). Eine Behauptung wie „höchstens $3\\,\\%$“ testet man mit dem Randwert $p = 0.03$.",
                ),
            },
        ],
        tasks: [
            gen("alternative", rng => {
                const { story, p, more } = rng.pick(SUSPICIONS);
                const smaller = `$H_1: p < ${num(p)}$`;
                const larger = `$H_1: p > ${num(p)}$`;
                const either = `$H_1: p \\ne ${num(p)}$`;
                return {
                    kind: "choice",
                    prompt: L(
                        m`${story} Which alternative is tested against $H_0: p = ${num(p)}$?`,
                        m`${story} Welche Gegenhypothese wird gegen $H_0: p = ${num(p)}$ getestet?`,
                    ),
                    options: rng.shuffle([
                        { label: more ? larger : smaller, correct: true as const },
                        { label: more ? smaller : larger },
                        {
                            label: either,
                            why: L(
                                "That would be a two-sided test. Here the suspicion has one direction.",
                                "Das wäre ein zweiseitiger Test. Hier hat die Vermutung eine Richtung.",
                            ),
                        },
                        {
                            label: `$H_1: p = ${num(p)}$`,
                            why: L(
                                "That is the claim being tested, the null hypothesis.",
                                "Das ist die geprüfte Behauptung, die Nullhypothese.",
                            ),
                        },
                    ]),
                    explain: more
                        ? L(
                              m`The suspicion is “more”, so $H_1: p > ${num(p)}$: a right-tailed test.`,
                              m`Vermutet wird „mehr“, also $H_1: p > ${num(p)}$: ein rechtsseitiger Test.`,
                          )
                        : L(
                              m`The suspicion is “less”, so $H_1: p < ${num(p)}$: a left-tailed test.`,
                              m`Vermutet wird „weniger“, also $H_1: p < ${num(p)}$: ein linksseitiger Test.`,
                          ),
                };
            }),
            gen("left-region", rng => {
                const { n, p, alpha, k } = rng.pick(LEFT_TESTS);
                const values = table(n, p, [k - 1, k, k + 1, k + 2]);
                return {
                    kind: "number",
                    prompt: L(
                        m`$n = ${n}$, $H_0: p = ${num(p)}$, $H_1: p < ${num(p)}$, $\\alpha = ${alpha}\\,\\%$. Under $H_0$: ${values}. The rejection region is $\\{0, \\ldots, k\\}$. What is $k$?`,
                        m`$n = ${n}$, $H_0: p = ${num(p)}$, $H_1: p < ${num(p)}$, $\\alpha = ${alpha}\\,\\%$. Unter $H_0$ gilt: ${values}. Der Ablehnungsbereich ist $\\{0, \\ldots, k\\}$. Wie groß ist $k$?`,
                    ),
                    fields: [{ label: "$k =$", answer: k, form: "integer" }],
                    hint: L(
                        "Find the last count whose value is still at most α.",
                        "Suche die letzte Anzahl, deren Wert noch höchstens α ist.",
                    ),
                    explain: L(
                        m`$P(X \\le ${k}) = ${cumulative(n, p, k).toFixed(4)} \\le ${num(alpha / 100)}$, but $P(X \\le ${k + 1}) = ${cumulative(n, p, k + 1).toFixed(4)}$ is larger. So $K = \\{0, \\ldots, ${k}\\}$.`,
                        m`$P(X \\le ${k}) = ${cumulative(n, p, k).toFixed(4)} \\le ${num(alpha / 100)}$, aber $P(X \\le ${k + 1}) = ${cumulative(n, p, k + 1).toFixed(4)}$ ist größer. Also $K = \\{0, \\ldots, ${k}\\}$.`,
                    ),
                };
            }),
            gen("right-region", rng => {
                const { n, p, alpha, k } = rng.pick(RIGHT_TESTS);
                const values = table(n, p, [k - 3, k - 2, k - 1, k]);
                const tail = (from: number) => (1 - Number(cumulative(n, p, from - 1).toFixed(4))).toFixed(4);
                return {
                    kind: "number",
                    prompt: L(
                        m`$n = ${n}$, $H_0: p = ${num(p)}$, $H_1: p > ${num(p)}$, $\\alpha = ${alpha}\\,\\%$. Under $H_0$: ${values}. The rejection region is $\\{k, \\ldots, ${n}\\}$. What is the smallest possible $k$?`,
                        m`$n = ${n}$, $H_0: p = ${num(p)}$, $H_1: p > ${num(p)}$, $\\alpha = ${alpha}\\,\\%$. Unter $H_0$ gilt: ${values}. Der Ablehnungsbereich ist $\\{k, \\ldots, ${n}\\}$. Was ist das kleinstmögliche $k$?`,
                    ),
                    fields: [{ label: "$k =$", answer: k, form: "integer" }],
                    hint: L("P(X ≥ k) is 1 minus P(X ≤ k − 1).", "P(X ≥ k) ist 1 minus P(X ≤ k − 1)."),
                    explain: L(
                        m`$P(X \\ge ${k}) = 1 - P(X \\le ${k - 1}) = ${tail(k)} \\le ${num(alpha / 100)}$, but $P(X \\ge ${k - 1}) = ${tail(k - 1)}$ is larger. So $k = ${k}$.`,
                        m`$P(X \\ge ${k}) = 1 - P(X \\le ${k - 1}) = ${tail(k)} \\le ${num(alpha / 100)}$, aber $P(X \\ge ${k - 1}) = ${tail(k - 1)}$ ist größer. Also $k = ${k}$.`,
                    ),
                };
            }),
            gen("decide", rng => {
                const left = rng.bool();
                const { n, p, alpha, k } = rng.pick(left ? LEFT_TESTS : RIGHT_TESTS);
                const rejected = rng.bool();
                // Near the edge of the region, on the side the draw asks for.
                const step = rng.int(0, 2);
                const x = left ? (rejected ? k - step : k + 1 + step) : rejected ? k + step : k - 1 - step;
                const region = left ? `\\{0, \\ldots, ${k}\\}` : `\\{${k}, \\ldots, ${n}\\}`;
                const reject = L("reject $H_0$", "$H_0$ verwerfen");
                const keep = L("do not reject $H_0$", "$H_0$ nicht verwerfen");
                return {
                    kind: "choice",
                    prompt: L(
                        m`A test with $n = ${n}$, $H_0: p = ${num(p)}$ and $\\alpha = ${alpha}\\,\\%$ has the rejection region $${region}$. You observe $${x}$ hits. What do you decide?`,
                        m`Ein Test mit $n = ${n}$, $H_0: p = ${num(p)}$ und $\\alpha = ${alpha}\\,\\%$ hat den Ablehnungsbereich $${region}$. Du beobachtest $${x}$ Treffer. Wie entscheidest du?`,
                    ),
                    options: [
                        rejected ? { label: reject, correct: true as const } : { label: reject },
                        rejected ? { label: keep } : { label: keep, correct: true as const },
                    ],
                    explain: rejected
                        ? L(
                              m`$${x}$ lies in $${region}$: so rare under $H_0$ that $H_0$ is rejected.`,
                              m`$${x}$ liegt in $${region}$: unter $H_0$ so selten, dass $H_0$ verworfen wird.`,
                          )
                        : L(
                              m`$${x}$ does not lie in $${region}$, so the data are no reason to reject $H_0$. That does not prove it.`,
                              m`$${x}$ liegt nicht in $${region}$, die Daten geben also keinen Grund, $H_0$ zu verwerfen. Bewiesen ist sie damit nicht.`,
                          ),
                };
            }),
            gen("type-one", rng => {
                const { n, p, k } = rng.pick(RIGHT_TESTS);
                const below = cumulative(n, p, k - 1).toFixed(4);
                const error = round(1 - Number(below), 4);
                return {
                    kind: "number",
                    prompt: L(
                        m`A test with $n = ${n}$ and $H_0: p = ${num(p)}$ rejects for $X \\ge ${k}$. Under $H_0$, $P(X \\le ${k - 1}) = ${below}$. How large is the probability of a type I error?`,
                        m`Ein Test mit $n = ${n}$ und $H_0: p = ${num(p)}$ verwirft bei $X \\ge ${k}$. Unter $H_0$ ist $P(X \\le ${k - 1}) = ${below}$. Wie groß ist die Wahrscheinlichkeit für einen Fehler 1. Art?`,
                    ),
                    fields: [{ answer: error, tol: 0.00006 }],
                    hint: L(
                        "A type I error: H₀ is true, and the count still lands in the rejection region.",
                        "Fehler 1. Art: H₀ stimmt, und die Anzahl landet trotzdem im Ablehnungsbereich.",
                    ),
                    explain: L(
                        m`It is the probability of the rejection region under $H_0$: $P(X \\ge ${k}) = 1 - ${below} = ${error.toFixed(4)}$.`,
                        m`Es ist die Wahrscheinlichkeit des Ablehnungsbereichs unter $H_0$: $P(X \\ge ${k}) = 1 - ${below} = ${error.toFixed(4)}$.`,
                    ),
                };
            }),
            gen("error-kind", rng => {
                const fair = rng.bool();
                const rejected = rng.bool();
                const truth = fair
                    ? L("In truth the die is fair.", "In Wahrheit ist der Würfel fair.")
                    : L("In truth the die shows too many sixes.", "In Wahrheit zeigt der Würfel zu viele Sechsen.");
                const verdict = rejected
                    ? L("The test rejected $H_0$.", "Der Test hat $H_0$ verworfen.")
                    : L("The test did not reject $H_0$.", "Der Test hat $H_0$ nicht verworfen.");
                const kinds = [
                    { label: L("type I error", "Fehler 1. Art"), right: fair && rejected },
                    { label: L("type II error", "Fehler 2. Art"), right: !fair && !rejected },
                    { label: L("no error", "kein Fehler"), right: fair !== rejected },
                ];
                return {
                    kind: "choice",
                    prompt: L(
                        m`$H_0$: the die is fair. ${truth} ${verdict} Which error was made?`,
                        m`$H_0$: Der Würfel ist fair. ${truth} ${verdict} Welcher Fehler wurde gemacht?`,
                    ),
                    options: kinds.map(kind =>
                        kind.right ? { label: kind.label, correct: true as const } : { label: kind.label },
                    ),
                    explain:
                        fair && rejected
                            ? L(
                                  "A true $H_0$ was rejected: that is a type I error.",
                                  "Eine wahre $H_0$ wurde verworfen: Das ist ein Fehler 1. Art.",
                              )
                            : !fair && !rejected
                              ? L(
                                    "A false $H_0$ was kept: that is a type II error.",
                                    "Eine falsche $H_0$ wurde beibehalten: Das ist ein Fehler 2. Art.",
                                )
                              : L(
                                    "The decision matches the truth, so no error was made.",
                                    "Die Entscheidung passt zur Wahrheit, es wurde also kein Fehler gemacht.",
                                ),
                };
            }),
        ],
    },
    {
        id: "confidence-intervals",
        title: L("Confidence intervals", "Konfidenzintervalle"),
        summary: L(
            "From a sample to a range for the unknown probability.",
            "Von der Stichprobe zu einem Bereich für die unbekannte Wahrscheinlichkeit.",
        ),
        lesson: [
            {
                type: "text",
                text: L(
                    "A test asks whether one value of $p$ fits the data. A **confidence interval** asks the other way round: which values of $p$ fit? In a sample of size $n$ with $k$ hits, the **relative frequency** $h = \\frac{k}{n}$ is the best estimate of $p$, but another sample would give another $h$.",
                    "Ein Test fragt, ob ein bestimmter Wert von $p$ zu den Daten passt. Ein **Konfidenzintervall** fragt umgekehrt: Welche Werte von $p$ passen? In einer Stichprobe vom Umfang $n$ mit $k$ Treffern ist die **relative Häufigkeit** $h = \\frac{k}{n}$ die beste Schätzung für $p$, eine andere Stichprobe ergäbe aber ein anderes $h$.",
                ),
            },
            {
                type: "text",
                text: L(
                    "For large $n$ the binomial bars form a bell shape, and about $95\\,\\%$ of all counts lie within $1.96 \\cdot \\sigma$ of $\\mu = np$. Divided by $n$: $h$ usually lies within $1.96 \\cdot \\sqrt{\\frac{p(1-p)}{n}}$ of $p$. Since $p$ is unknown, $h$ takes its place under the root.",
                    "Für große $n$ bilden die Binomialbalken eine Glockenform, und etwa $95\\,\\%$ aller Anzahlen liegen höchstens $1.96 \\cdot \\sigma$ von $\\mu = np$ entfernt. Durch $n$ geteilt: $h$ liegt meist höchstens $1.96 \\cdot \\sqrt{\\frac{p(1-p)}{n}}$ von $p$ entfernt. Weil $p$ unbekannt ist, setzt man unter der Wurzel $h$ ein.",
                ),
            },
            {
                type: "math",
                tex: [
                    "e = z \\cdot \\sqrt{\\frac{h (1 - h)}{n}}",
                    "h - e \\le p \\le h + e",
                    "90\\,\\%: z = 1.645 \\qquad 95\\,\\%: z = 1.96 \\qquad 99\\,\\%: z = 2.576",
                ],
                caption: L(
                    "What is added and subtracted is the margin of error.",
                    "Was addiert und abgezogen wird, ist der Stichprobenfehler.",
                ),
            },
            {
                type: "example",
                title: L(
                    "$400$ people are asked, $160$ say yes ($95\\,\\%$)",
                    "$400$ Personen werden befragt, $160$ sagen Ja ($95\\,\\%$)",
                ),
                steps: [
                    L("$h = \\frac{160}{400} = 0.4$", "$h = \\frac{160}{400} = 0.4$"),
                    L(
                        "Margin: $1.96 \\cdot \\sqrt{\\frac{0.4 \\cdot 0.6}{400}} \\approx 0.048$",
                        "Stichprobenfehler: $1.96 \\cdot \\sqrt{\\frac{0.4 \\cdot 0.6}{400}} \\approx 0.048$",
                    ),
                    L("$0.352 \\le p \\le 0.448$", "$0.352 \\le p \\le 0.448$"),
                ],
            },
            {
                type: "note",
                tone: "tip",
                text: L(
                    "The $95\\,\\%$ describes the method: of many samples, about $95\\,\\%$ of the intervals built this way contain the true $p$. The formula is an approximation that needs at least about $10$ hits and $10$ misses.",
                    "Die $95\\,\\%$ beschreiben das Verfahren: Von vielen Stichproben enthalten etwa $95\\,\\%$ der so gebauten Intervalle das wahre $p$. Die Formel ist eine Näherung, die mindestens etwa $10$ Treffer und $10$ Nieten braucht.",
                ),
            },
            {
                type: "text",
                text: L(
                    "A larger sample gives a narrower interval: four times the sample halves the margin. $h(1-h)$ is never more than $0.25$, so at $95\\,\\%$ the margin is surely at most $e$ when $n \\ge \\left(\\frac{1.96 \\cdot 0.5}{e}\\right)^2$.",
                    "Eine größere Stichprobe ergibt ein schmaleres Intervall: Der vierfache Umfang halbiert den Stichprobenfehler. $h(1-h)$ ist nie größer als $0.25$, bei $95\\,\\%$ ist der Fehler also sicher höchstens $e$, wenn $n \\ge \\left(\\frac{1.96 \\cdot 0.5}{e}\\right)^2$.",
                ),
            },
        ],
        tasks: [
            gen("margin", rng => {
                const { n, hits } = rng.pick(SAMPLES);
                const h = hits / n;
                const e = round(margin(h, n), 3);
                return {
                    kind: "number",
                    prompt: L(
                        m`In a sample of $n = ${n}$ there are $${hits}$ hits. How large is the margin of error at $95\\,\\%$ ($z = 1.96$)? Answer as a decimal, rounded to three places.`,
                        m`In einer Stichprobe mit $n = ${n}$ gibt es $${hits}$ Treffer. Wie groß ist der Stichprobenfehler bei $95\\,\\%$ ($z = 1.96$)? Antworte als Dezimalzahl, auf drei Stellen gerundet.`,
                    ),
                    fields: [{ answer: e, tol: 0.00051 }],
                    hint: L("First h = k/n, then 1.96 · √(h(1 − h)/n).", "Erst h = k/n, dann 1.96 · √(h(1 − h)/n)."),
                    explain: L(
                        m`$h = \\frac{${hits}}{${n}} = ${num(h)}$, $1.96 \\cdot \\sqrt{\\frac{${num(h)} \\cdot ${num(round(1 - h, 2))}}{${n}}} \\approx ${num(e)}$`,
                        m`$h = \\frac{${hits}}{${n}} = ${num(h)}$, $1.96 \\cdot \\sqrt{\\frac{${num(h)} \\cdot ${num(round(1 - h, 2))}}{${n}}} \\approx ${num(e)}$`,
                    ),
                };
            }),
            gen("interval", rng => {
                const { n, hits } = rng.pick(SAMPLES);
                const h = hits / n;
                const e = margin(h, n);
                const [low, high] = [round(h - e, 3), round(h + e, 3)];
                return {
                    kind: "number",
                    prompt: L(
                        m`$${hits}$ of $${n}$ tested people prefer the new design. Give the $95\\,\\%$ confidence interval for $p$ (decimals, three places).`,
                        m`$${hits}$ von $${n}$ Testpersonen bevorzugen das neue Design. Gib das $95\\,\\%$-Konfidenzintervall für $p$ an (Dezimalzahlen, drei Stellen).`,
                    ),
                    fields: [
                        { label: L("lower limit", "untere Grenze"), answer: low, tol: 0.00051 },
                        { label: L("upper limit", "obere Grenze"), answer: high, tol: 0.00051 },
                    ],
                    hint: L("h minus the margin, and h plus the margin.", "h minus den Fehler und h plus den Fehler."),
                    explain: L(
                        m`$h = ${num(h)}$, margin $1.96 \\cdot \\sqrt{\\frac{h(1-h)}{${n}}} \\approx ${num(round(e, 4))}$, so $${num(low)} \\le p \\le ${num(high)}$.`,
                        m`$h = ${num(h)}$, Fehler $1.96 \\cdot \\sqrt{\\frac{h(1-h)}{${n}}} \\approx ${num(round(e, 4))}$, also $${num(low)} \\le p \\le ${num(high)}$.`,
                    ),
                };
            }),
            gen("width", rng => {
                const half = L("half as wide", "halb so breit");
                const double = L("twice as wide", "doppelt so breit");
                const wider = L("wider, but less than twice", "breiter, aber nicht doppelt so breit");
                const narrower = L("narrower, but more than half", "schmaler, aber mehr als halb so breit");
                const change = rng.pick([
                    {
                        question: L(
                            "The sample is made four times as large and $h$ stays the same. What happens to the confidence interval?",
                            "Die Stichprobe wird viermal so groß, $h$ bleibt gleich. Was passiert mit dem Konfidenzintervall?",
                        ),
                        right: half,
                        explain: L(
                            "$n$ stands under the root: $\\sqrt{4} = 2$, so the margin is halved.",
                            "$n$ steht unter der Wurzel: $\\sqrt{4} = 2$, der Fehler halbiert sich also.",
                        ),
                    },
                    {
                        question: L(
                            "The sample is only a quarter as large and $h$ stays the same. What happens to the confidence interval?",
                            "Die Stichprobe ist nur ein Viertel so groß, $h$ bleibt gleich. Was passiert mit dem Konfidenzintervall?",
                        ),
                        right: double,
                        explain: L(
                            "$n$ stands under the root: $\\sqrt{\\frac{1}{4}} = \\frac{1}{2}$ in the denominator, so the margin doubles.",
                            "$n$ steht unter der Wurzel: $\\sqrt{\\frac{1}{4}} = \\frac{1}{2}$ im Nenner, der Fehler verdoppelt sich also.",
                        ),
                    },
                    {
                        question: L(
                            "The level is raised from $95\\,\\%$ to $99\\,\\%$ for the same sample. What happens to the confidence interval?",
                            "Das Niveau steigt bei derselben Stichprobe von $95\\,\\%$ auf $99\\,\\%$. Was passiert mit dem Konfidenzintervall?",
                        ),
                        right: wider,
                        explain: L(
                            "To be surer you need a wider range: $z$ grows from $1.96$ to $2.576$.",
                            "Um sicherer zu sein, braucht man einen breiteren Bereich: $z$ wächst von $1.96$ auf $2.576$.",
                        ),
                    },
                    {
                        question: L(
                            "The level is lowered from $95\\,\\%$ to $90\\,\\%$ for the same sample. What happens to the confidence interval?",
                            "Das Niveau sinkt bei derselben Stichprobe von $95\\,\\%$ auf $90\\,\\%$. Was passiert mit dem Konfidenzintervall?",
                        ),
                        right: narrower,
                        explain: L(
                            "With less certainty the range can be tighter: $z$ falls from $1.96$ to $1.645$.",
                            "Mit weniger Sicherheit darf der Bereich enger sein: $z$ sinkt von $1.96$ auf $1.645$.",
                        ),
                    },
                ]);
                return {
                    kind: "choice",
                    prompt: change.question,
                    options: [half, double, wider, narrower].map(label =>
                        label === change.right ? { label, correct: true as const } : { label },
                    ),
                    explain: change.explain,
                };
            }),
            gen("meaning", rng => {
                const low = rng.int(20, 60);
                const interval = `[${num(low / 100)};\\ ${num((low + 6) / 100)}]`;
                return {
                    kind: "choice",
                    prompt: L(
                        m`A poll gives the $95\\,\\%$ confidence interval $${interval}$ for a party's share. What does the $95\\,\\%$ say?`,
                        m`Eine Umfrage ergibt für den Anteil einer Partei das $95\\,\\%$-Konfidenzintervall $${interval}$. Was sagen die $95\\,\\%$ aus?`,
                    ),
                    options: rng.shuffle([
                        {
                            label: L(
                                "Of many samples, about 95 % of the intervals built this way contain the true share.",
                                "Von vielen Stichproben enthalten etwa 95 % der so gebauten Intervalle den wahren Anteil.",
                            ),
                            correct: true as const,
                        },
                        {
                            label: L(
                                "The true share certainly lies in this interval.",
                                "Der wahre Anteil liegt sicher in diesem Intervall.",
                            ),
                            why: L(
                                "A sample can mislead. About one interval in twenty misses the true value.",
                                "Eine Stichprobe kann täuschen. Etwa jedes zwanzigste Intervall verfehlt den wahren Wert.",
                            ),
                        },
                        {
                            label: L("95 % of all voters choose this party.", "95 % aller Wähler wählen diese Partei."),
                            why: L(
                                "The interval is about the party's share; 95 % is how reliable the method is.",
                                "Das Intervall beschreibt den Anteil der Partei; 95 % ist die Zuverlässigkeit des Verfahrens.",
                            ),
                        },
                        {
                            label: L("95 % of those asked are unsure.", "95 % der Befragten sind unsicher."),
                        },
                    ]),
                    explain: L(
                        "The level belongs to the method: it catches the true value in about 95 of 100 samples.",
                        "Das Niveau gehört zum Verfahren: Es trifft den wahren Wert in etwa 95 von 100 Stichproben.",
                    ),
                };
            }),
            gen("claim", rng => {
                const { n, hits } = rng.pick(SAMPLES);
                const h = hits / n;
                const e = margin(h, n);
                const [low, high] = [round(h - e, 3), round(h + e, 3)];
                const inside = rng.bool();
                // Clearly inside the interval, or clearly outside it.
                const away = inside ? e * rng.pick([0.2, 0.5]) : e * rng.pick([1.6, 2.2]);
                const side = rng.sign();
                // A probability lies between 0 and 1: below a small h the claim goes to the other side.
                const claim = round(
                    h + side * away > 0.01 && h + side * away < 0.99 ? h + side * away : h - side * away,
                    2,
                );
                const fits = claim >= low && claim <= high;
                const yes = L("compatible with the data", "mit den Daten verträglich");
                const no = L("not compatible with the data", "nicht mit den Daten verträglich");
                const interval = `[${num(low)};\\ ${num(high)}]`;
                return {
                    kind: "choice",
                    prompt: L(
                        m`A sample of size $${n}$ gives the $95\\,\\%$ confidence interval $${interval}$. Someone claims $p = ${num(claim)}$. Is that claim …`,
                        m`Eine Stichprobe vom Umfang $${n}$ ergibt das $95\\,\\%$-Konfidenzintervall $${interval}$. Jemand behauptet $p = ${num(claim)}$. Ist die Behauptung …`,
                    ),
                    options: [
                        fits ? { label: yes, correct: true as const } : { label: yes },
                        fits ? { label: no } : { label: no, correct: true as const },
                    ],
                    explain: fits
                        ? L(
                              m`$${num(claim)}$ lies in $${interval}$: the sample gives no reason to doubt it, though it does not prove it.`,
                              m`$${num(claim)}$ liegt in $${interval}$: Die Stichprobe gibt keinen Grund zum Zweifel, beweist es aber auch nicht.`,
                          )
                        : L(
                              m`$${num(claim)}$ lies outside $${interval}$: the data speak against the claim.`,
                              m`$${num(claim)}$ liegt außerhalb von $${interval}$: Die Daten sprechen gegen die Behauptung.`,
                          ),
                };
            }),
            gen("sample-size", rng => {
                const percent = rng.int(1, 8);
                const e = percent / 100;
                // (1.96 · 0.5 / e)² in whole numbers: 9604 / percent², so no float noise pushes it up.
                const needed = Math.ceil(9604 / percent ** 2);
                return {
                    kind: "number",
                    prompt: L(
                        m`How many people must you ask so that the margin of error at $95\\,\\%$ is surely at most $${num(e)}$?`,
                        m`Wie viele Personen musst du befragen, damit der Stichprobenfehler bei $95\\,\\%$ sicher höchstens $${num(e)}$ ist?`,
                    ),
                    fields: [{ label: "$n \\ge$", answer: needed, form: "integer" }],
                    hint: L("Use n ≥ (1.96 · 0.5 / e)² and round up.", "Nutze n ≥ (1.96 · 0.5 / e)² und runde auf."),
                    explain: L(
                        m`$n \\ge \\left(\\frac{1.96 \\cdot 0.5}{${num(e)}}\\right)^2 = ${num(round(9604 / percent ** 2, 2))}$, rounded up: $${needed}$.`,
                        m`$n \\ge \\left(\\frac{1.96 \\cdot 0.5}{${num(e)}}\\right)^2 = ${num(round(9604 / percent ** 2, 2))}$, aufgerundet: $${needed}$.`,
                    ),
                };
            }),
        ],
    },
];
