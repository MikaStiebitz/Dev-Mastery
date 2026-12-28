import type { FigureItem, Guide, Pt } from "../types";
import { ask, dot, ex, fr, L, no, numberLine, percent, plus, poly, r, rect, seg, txt, yes } from "./kit";

function choose(n: number, k: number): number {
    let result = 1;
    for (let index = 1; index <= k; index += 1) result = (result * (n - k + index)) / index;
    return Math.round(result);
}

function factorial(n: number): number {
    let result = 1;
    for (let index = 2; index <= n; index += 1) result *= index;
    return result;
}

/** The median of a list (the mean of the two middle values for an even count). */
function median(values: readonly number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

function lifted(items: FigureItem[], y: number): FigureItem[] {
    const up = (at: Pt): Pt => [at[0], at[1] + y];
    return items.map(item =>
        item.kind === "segment"
            ? { ...item, from: up(item.from), to: up(item.to) }
            : item.kind === "text"
              ? { ...item, at: up(item.at) }
              : item,
    );
}

export const STOCHASTICS_GUIDE: Record<string, Guide> = {
    "mean-median": {
        idea: L(
            "Ten people sit in a bar, each earning about 3000 € a month. A billionaire walks in. The **average** income in the room is now many millions, yet nobody got richer. The mean is the balance point of the data and is dragged along by every extreme value. The **median** just asks who stands in the middle of the line and does not care how far out the last one is. Which of the two is “typical” depends on the data, and news headlines love to pick the more impressive one.",
            "Zehn Leute sitzen in einer Kneipe, jeder verdient etwa 3000 € im Monat. Ein Milliardär kommt herein. Das **durchschnittliche** Einkommen im Raum liegt jetzt bei vielen Millionen, und doch ist niemand reicher geworden. Der Mittelwert ist der Schwerpunkt der Daten und wird von jedem Extremwert mitgezogen. Der **Median** fragt nur, wer in der Mitte der Reihe steht, und kümmert sich nicht darum, wie weit draußen der Letzte ist. Welcher von beiden „typisch“ ist, hängt von den Daten ab, und Schlagzeilen wählen gern den eindrucksvolleren.",
        ),
        examples: [
            ex(
                L(
                    "Marks: 2, 1, 4, 2, 3, 2. Mean, median, mode?",
                    "Noten: 2, 1, 4, 2, 3, 2. Mittelwert, Median, Modalwert?",
                ),
                L(
                    "Mean: sum $14$, count $6$, so $\\bar{x} = \\frac{14}{6} \\approx 2.33$.",
                    "Mittelwert: Summe $14$, Anzahl $6$, also $\\bar{x} = \\frac{14}{6} \\approx 2.33$.",
                ),
                L(
                    "For the median **sort first**: 1, 2, 2, 2, 3, 4.",
                    "Für den Median **erst sortieren**: 1, 2, 2, 2, 3, 4.",
                ),
                L(
                    "Even count: the middle is between the 3rd and 4th value, $\\frac{2 + 2}{2} = 2$.",
                    "Gerade Anzahl: Die Mitte liegt zwischen dem 3. und 4. Wert, $\\frac{2 + 2}{2} = 2$.",
                ),
                L(
                    "Mode: 2 occurs three times, more often than any other value.",
                    "Modalwert: 2 kommt dreimal vor, öfter als jeder andere Wert.",
                ),
            ),
        ],
        lab: {
            view: [-1, 21, -5, 6],
            axes: false,
            grid: 0,
            points: [
                { name: "A", at: [3, 0], axis: "x", snap: 1, tone: "cyan", label: "" },
                { name: "B", at: [5, 0], axis: "x", snap: 1, tone: "cyan", label: "" },
                { name: "C", at: [6, 0], axis: "x", snap: 1, tone: "cyan", label: "" },
                { name: "D", at: [8, 0], axis: "x", snap: 1, tone: "cyan", label: "" },
                { name: "E", at: [18, 0], axis: "x", snap: 1, tone: "cyan", label: "" },
            ],
            scene: (_, p) => {
                const values = [p.A!, p.B!, p.C!, p.D!, p.E!].map(point => point[0]);
                const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
                const mid = median(values);
                return {
                    items: [
                        ...numberLine(0, 20, 1, 5),
                        poly(
                            [
                                [mean, -0.4],
                                [mean - 0.7, -2.2],
                                [mean + 0.7, -2.2],
                            ],
                            "gold",
                        ),
                        txt([mean, -3.2], "x̄", "gold"),
                        seg([mid, 0.8], [mid, 3.2], "lime"),
                        txt([mid, 4], L("Median", "Median"), "lime"),
                    ],
                    readouts: [
                        {
                            label: L("sorted", "sortiert"),
                            tex: [...values]
                                .sort((a, b) => a - b)
                                .map(value => r(value))
                                .join(";\\ "),
                        },
                        {
                            label: L("mean", "Mittelwert"),
                            tex: `\\bar{x} = \\frac{${r(values.reduce((sum, value) => sum + value, 0))}}{5} = ${r(mean)}`,
                            tone: "gold",
                        },
                        { label: L("median", "Median"), tex: r(mid), tone: "lime" },
                    ],
                    note:
                        Math.abs(mean - mid) >= 2
                            ? L(
                                  "Mean and median are far apart: an outlier is pulling the mean.",
                                  "Mittelwert und Median liegen weit auseinander: Ein Ausreißer zieht am Mittelwert.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "Five data points on a number line. The orange wedge is the mean: the point where the line would balance. Drag the rightmost point far out and back, and watch which of the two measures moves.",
                "Fünf Datenpunkte auf einer Zahlengeraden. Der orangefarbene Keil ist der Mittelwert: die Stelle, an der die Gerade im Gleichgewicht wäre. Zieh den rechten Punkt weit hinaus und zurück und beobachte, welches der beiden Maße sich bewegt.",
            ),
        },
        mistakes: [
            L(
                "Taking the middle of the **unsorted** list as the median. Always sort first.",
                "Die Mitte der **unsortierten** Liste als Median nehmen. Immer erst sortieren.",
            ),
            L(
                "Dividing by the wrong count, for instance leaving out a value of 0. A zero is a value and counts.",
                "Durch die falsche Anzahl teilen, etwa einen Wert 0 weglassen. Eine Null ist ein Wert und zählt mit.",
            ),
            L(
                "Believing the mean must be one of the values. The mean of 1 and 2 is $1.5$; “1.6 children per family” is fine.",
                "Glauben, der Mittelwert müsse einer der Werte sein. Der Mittelwert von 1 und 2 ist $1.5$; „1,6 Kinder pro Familie“ ist in Ordnung.",
            ),
        ],
        checks: [
            ask(
                L("Median of 8, 1, 9, 4?", "Median von 8, 1, 9, 4?"),
                no(
                    "$5$",
                    L(
                        "That is the middle of the unsorted list, between 1 and 9. Sort first.",
                        "Das ist die Mitte der unsortierten Liste, zwischen 1 und 9. Erst sortieren.",
                    ),
                ),
                yes(
                    "$6$",
                    L("Sorted: 1, 4, 8, 9. Between 4 and 8 lies 6.", "Sortiert: 1, 4, 8, 9. Zwischen 4 und 8 liegt 6."),
                ),
                no("$5.5$", L("That is the mean, $\\frac{22}{4}$.", "Das ist der Mittelwert, $\\frac{22}{4}$.")),
            ),
            ask(
                L(
                    "House prices in a street: nine around 300 000 €, one villa at 5 million. Which value describes a typical house?",
                    "Hauspreise in einer Straße: neun um 300 000 €, eine Villa für 5 Millionen. Welcher Wert beschreibt ein typisches Haus?",
                ),
                yes(
                    L("the median", "der Median"),
                    L(
                        "It stays near 300 000 €; the villa does not move it.",
                        "Er bleibt bei etwa 300 000 €; die Villa verschiebt ihn nicht.",
                    ),
                ),
                no(
                    L("the mean", "der Mittelwert"),
                    L(
                        "It is about 770 000 €: more than nine of the ten houses cost.",
                        "Er liegt bei etwa 770 000 €: mehr, als neun der zehn Häuser kosten.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Mean: sum divided by count. Sensitive to outliers.",
                "Mittelwert: Summe geteilt durch Anzahl. Empfindlich gegen Ausreißer.",
            ),
            L(
                "Median: the middle of the **sorted** list. Robust.",
                "Median: die Mitte der **sortierten** Liste. Robust.",
            ),
            L("Mode: the most frequent value.", "Modalwert: der häufigste Wert."),
        ],
    },

    spread: {
        idea: L(
            "Two cities both have an average temperature of 15 °C. In one it is 15 °C all year, in the other it swings between −10 and 40. The mean hides that completely. A second number is needed that says **how far the data scatter** around the middle. The range is the quick answer, the quartiles ignore the extremes, and the standard deviation is the typical distance from the mean, the measure almost all of statistics builds on.",
            "Zwei Städte haben beide eine Durchschnittstemperatur von 15 °C. In der einen sind es das ganze Jahr 15 °C, in der anderen schwankt es zwischen −10 und 40. Der Mittelwert verschweigt das völlig. Es braucht eine zweite Zahl, die sagt, **wie weit die Daten** um die Mitte **streuen**. Die Spannweite ist die schnelle Antwort, die Quartile blenden die Extreme aus, und die Standardabweichung ist der typische Abstand vom Mittelwert, das Maß, auf dem fast die ganze Statistik aufbaut.",
        ),
        examples: [
            ex(
                L("Standard deviation of 2, 4, 4, 6", "Standardabweichung von 2, 4, 4, 6"),
                L("Mean: $\\bar{x} = \\frac{16}{4} = 4$.", "Mittelwert: $\\bar{x} = \\frac{16}{4} = 4$."),
                L(
                    "Deviations from the mean: $-2$, $0$, $0$, $2$.",
                    "Abweichungen vom Mittelwert: $-2$, $0$, $0$, $2$.",
                ),
                L(
                    "Square them (so plus and minus cannot cancel): $4$, $0$, $0$, $4$.",
                    "Quadrieren (damit sich Plus und Minus nicht aufheben): $4$, $0$, $0$, $4$.",
                ),
                L(
                    "Their mean is the variance: $s^2 = \\frac{8}{4} = 2$.",
                    "Deren Mittelwert ist die Varianz: $s^2 = \\frac{8}{4} = 2$.",
                ),
                L("Root: $s = \\sqrt{2} \\approx 1.41$.", "Wurzel: $s = \\sqrt{2} \\approx 1.41$."),
            ),
        ],
        lab: {
            view: [-1, 21, -6, 6],
            axes: false,
            grid: 0,
            sliders: [
                { name: "m", label: L("centre", "Mitte"), min: 6, max: 14, step: 1, value: 10 },
                {
                    name: "d",
                    label: L("step between values", "Abstand der Werte"),
                    min: 0,
                    max: 3,
                    step: 0.5,
                    value: 1.5,
                },
            ],
            scene: v => {
                const [m, d] = [v.m!, v.d!];
                const values = [-2, -1, 0, 1, 2].map(k => m + k * d);
                const s = d * Math.sqrt(2);
                const [q1, q3] = [m - 1.5 * d, m + 1.5 * d];
                return {
                    items: [
                        ...lifted(numberLine(0, 20, 1, 5), 2),
                        ...values.map(value => ({ kind: "point", at: [value, 2], tone: "cyan" }) as FigureItem),
                        rect(q1, -3.5, q3, -1.5, "gold"),
                        seg([values[0]!, -2.5], [q1, -2.5], "gold"),
                        seg([q3, -2.5], [values[4]!, -2.5], "gold"),
                        seg([m, -3.5], [m, -1.5], "ink"),
                        seg([m - s, 3.6], [m + s, 3.6], "coral"),
                        txt([m, 4.6], "x̄ ± s", "coral"),
                    ],
                    readouts: [
                        { label: L("data", "Daten"), tex: values.map(value => r(value)).join(";\\ ") },
                        { label: L("range", "Spannweite", "largest minus smallest value"), tex: r(4 * d) },
                        { label: L("box", "Box", "box plot"), tex: `Q_1 = ${r(q1)},\\ Q_3 = ${r(q3)}`, tone: "gold" },
                        { label: L("standard deviation", "Standardabweichung"), tex: `s = ${r(s)}`, tone: "coral" },
                    ],
                    note:
                        d === 0
                            ? L(
                                  "All values equal: no spread at all, $s = 0$.",
                                  "Alle Werte gleich: gar keine Streuung, $s = 0$.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "Five values, below them their box plot, above them the stretch from $\\bar{x} - s$ to $\\bar{x} + s$. Move the centre: no measure of spread changes. Pull the values apart: all of them grow.",
                "Fünf Werte, darunter ihr Boxplot, darüber die Strecke von $\\bar{x} - s$ bis $\\bar{x} + s$. Verschieb die Mitte: Kein Streumaß ändert sich. Zieh die Werte auseinander: Alle wachsen.",
            ),
        },
        mistakes: [
            L(
                "Averaging the deviations without squaring: they always add up to 0, because plus and minus cancel.",
                "Die Abweichungen ohne Quadrieren mitteln: Sie ergeben zusammen immer 0, weil sich Plus und Minus aufheben.",
            ),
            L(
                "Stopping at the variance. $s^2$ has squared units (cm²); only the root $s$ is in the units of the data.",
                "Bei der Varianz aufhören. $s^2$ hat quadrierte Einheiten (cm²); erst die Wurzel $s$ hat die Einheit der Daten.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Every value of a list is increased by 10. The standard deviation …",
                    "Jeder Wert einer Liste wird um 10 erhöht. Die Standardabweichung …",
                ),
                yes(
                    L("stays the same", "bleibt gleich"),
                    L(
                        "The mean moves along; the distances from it do not change.",
                        "Der Mittelwert wandert mit; die Abstände zu ihm ändern sich nicht.",
                    ),
                ),
                no(L("grows by 10", "wächst um 10"), L("That is what the mean does.", "Das tut der Mittelwert.")),
                no(
                    L("is multiplied by 10", "wird mit 10 malgenommen"),
                    L(
                        "That happens when every value is multiplied by 10.",
                        "Das passiert, wenn jeder Wert mit 10 malgenommen wird.",
                    ),
                ),
            ),
            ask(
                L(
                    "What part of the data lies inside the box of a box plot?",
                    "Welcher Teil der Daten liegt in der Box eines Boxplots?",
                ),
                no(
                    L("a quarter", "ein Viertel"),
                    L(
                        "A quarter lies below $Q_1$ and another above $Q_3$.",
                        "Ein Viertel liegt unter $Q_1$ und ein weiteres über $Q_3$.",
                    ),
                ),
                yes(
                    L("the middle half", "die mittlere Hälfte"),
                    L("From $Q_1$ to $Q_3$: 25 % to 75 %.", "Von $Q_1$ bis $Q_3$: 25 % bis 75 %."),
                ),
                no(
                    L("all of it", "alle"),
                    L(
                        "The whiskers reach to minimum and maximum, the box does not.",
                        "Die Antennen reichen bis Minimum und Maximum, die Box nicht.",
                    ),
                ),
            ),
        ],
        recap: [
            L("Range: maximum minus minimum.", "Spannweite: Maximum minus Minimum."),
            L(
                "The box from $Q_1$ to $Q_3$ holds the middle half of the data.",
                "Die Box von $Q_1$ bis $Q_3$ enthält die mittlere Hälfte der Daten.",
            ),
            L(
                "Standard deviation: root of the mean squared distance from the mean.",
                "Standardabweichung: Wurzel aus dem mittleren quadratischen Abstand vom Mittelwert.",
            ),
        ],
    },

    "probability-basics": {
        idea: L(
            "Nobody can say what the next roll of a die will be. But roll it 6000 times and each number will come up close to 1000 times, very reliably. Chance is unpredictable in the single case and **surprisingly regular in the long run**. A probability is a prediction of that long-run share. When all outcomes are equally likely, you get it by pure counting: how many outcomes are good for me, out of how many in total?",
            "Niemand kann sagen, was der nächste Würfelwurf bringt. Aber wirf 6000-mal, und jede Zahl fällt ziemlich zuverlässig etwa 1000-mal. Der Zufall ist im Einzelfall unberechenbar und **auf lange Sicht erstaunlich regelmäßig**. Eine Wahrscheinlichkeit ist eine Vorhersage dieses Anteils auf lange Sicht. Wenn alle Ergebnisse gleich wahrscheinlich sind, bekommst du sie durch reines Zählen: Wie viele Ergebnisse sind gut für mich, von wie vielen insgesamt?",
        ),
        examples: [
            ex(
                L("Two dice: probability of the sum 8?", "Zwei Würfel: Wahrscheinlichkeit für die Augensumme 8?"),
                L(
                    "Possible outcomes: every pair (first die, second die), so $6 \\cdot 6 = 36$.",
                    "Mögliche Ergebnisse: jedes Paar (erster Würfel, zweiter Würfel), also $6 \\cdot 6 = 36$.",
                ),
                L(
                    "Favourable: (2,6), (3,5), (4,4), (5,3), (6,2). That is 5.",
                    "Günstig: (2,6), (3,5), (4,4), (5,3), (6,2). Das sind 5.",
                ),
                L(
                    "(3,5) and (5,3) are different outcomes, (4,4) exists only once.",
                    "(3,5) und (5,3) sind verschiedene Ergebnisse, (4,4) gibt es nur einmal.",
                ),
                L("$P = \\frac{5}{36} \\approx 13.9\\,\\%$.", "$P = \\frac{5}{36} \\approx 13.9\\,\\%$."),
            ),
        ],
        lab: {
            view: [-1, 11, -1, 5],
            axes: false,
            grid: 0,
            sliders: [
                { name: "a", label: L("red balls", "rote Kugeln"), min: 0, max: 10, step: 1, value: 3 },
                { name: "b", label: L("blue balls", "blaue Kugeln"), min: 1, max: 10, step: 1, value: 5 },
            ],
            scene: v => {
                const [a, b] = [v.a!, v.b!];
                const items: FigureItem[] = [];
                for (let index = 0; index < a + b; index += 1) {
                    items.push(dot([index % 10, 3 - Math.floor(index / 10) * 2], index < a ? "coral" : "grape"));
                }
                return {
                    items,
                    readouts: [
                        {
                            label: L("red", "rot"),
                            tex: `P = \\frac{${a}}{${a + b}} = ${r((a / (a + b)) * 100, 1)}\\,\\%`,
                            tone: "coral",
                        },
                        {
                            label: L("not red", "nicht rot"),
                            tex: `1 - \\frac{${a}}{${a + b}} = ${fr(b, a + b)}`,
                            tone: "grape",
                        },
                    ],
                    note:
                        a === 0
                            ? L(
                                  "No red ball: probability 0, an impossible event.",
                                  "Keine rote Kugel: Wahrscheinlichkeit 0, ein unmögliches Ereignis.",
                              )
                            : a === b
                              ? L(
                                    "As many red as blue: fifty-fifty.",
                                    "Gleich viele rote wie blaue: fünfzig zu fünfzig.",
                                )
                              : undefined,
                };
            },
            caption: L(
                "A bag of balls, one is drawn blindly. Favourable are the red ones, possible are all. Note that adding blue balls lowers the chance of red although the number of red balls stays the same.",
                "Ein Beutel mit Kugeln, eine wird blind gezogen. Günstig sind die roten, möglich sind alle. Beachte: Mehr blaue Kugeln senken die Chance auf Rot, obwohl die Zahl der roten gleich bleibt.",
            ),
        },
        sim: {
            kind: "die",
            caption: L(
                "Roll a fair die. After 10 rolls the bars are uneven, after 1000 each is close to the dashed line at $\\frac{1}{6}$. That is the law of large numbers.",
                "Wirf einen fairen Würfel. Nach 10 Würfen sind die Balken ungleich, nach 1000 liegt jeder nah an der gestrichelten Linie bei $\\frac{1}{6}$. Das ist das Gesetz der großen Zahlen.",
            ),
        },
        mistakes: [
            L(
                "Counting outcomes that are not equally likely. The sums of two dice (2 to 12) are 11 results, but not equally likely: use the 36 pairs.",
                "Ergebnisse zählen, die nicht gleich wahrscheinlich sind. Die Augensummen zweier Würfel (2 bis 12) sind 11 Ergebnisse, aber nicht gleich wahrscheinlich: Nimm die 36 Paare.",
            ),
            L(
                "The gambler's fallacy: after five times red, black is not “due”. The wheel has no memory; the probability stays the same every time.",
                "Der Spielerfehlschluss: Nach fünfmal Rot ist Schwarz nicht „fällig“. Das Rad hat kein Gedächtnis; die Wahrscheinlichkeit bleibt jedes Mal gleich.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A fair die: probability of a number smaller than 3?",
                    "Ein fairer Würfel: Wahrscheinlichkeit für eine Zahl kleiner als 3?",
                ),
                yes("$\\frac{1}{3}$", L("Favourable: 1 and 2. $\\frac{2}{6}$.", "Günstig: 1 und 2. $\\frac{2}{6}$.")),
                no(
                    "$\\frac{1}{2}$",
                    L("“Smaller than 3” does not include 3.", "„Kleiner als 3“ schließt die 3 nicht ein."),
                ),
                no(
                    "$\\frac{1}{6}$",
                    L("Two numbers are favourable, not one.", "Zwei Zahlen sind günstig, nicht eine."),
                ),
            ),
            ask(
                L(
                    "The chance of rain is 30 %. The chance of no rain is …",
                    "Die Regenwahrscheinlichkeit ist 30 %. Die Wahrscheinlichkeit für keinen Regen ist …",
                ),
                yes(percent(70), L("Complement: $1 - 0.3$.", "Gegenereignis: $1 - 0.3$.")),
                no(
                    percent(30),
                    L(
                        "Event and complement together must give 100 %.",
                        "Ereignis und Gegenereignis ergeben zusammen 100 %.",
                    ),
                ),
                no(percent(-30), L("Probabilities are never negative.", "Wahrscheinlichkeiten sind nie negativ.")),
            ),
        ],
        recap: [
            L(
                "Equally likely outcomes: $P = \\frac{\\text{favourable}}{\\text{possible}}$.",
                "Gleich wahrscheinliche Ergebnisse: $P = \\frac{\\text{günstige}}{\\text{mögliche}}$.",
            ),
            L("Always between 0 and 1. Complement: $1 - P$.", "Immer zwischen 0 und 1. Gegenereignis: $1 - P$."),
            L(
                "In the long run the relative frequency settles near the probability.",
                "Auf lange Sicht pendelt sich die relative Häufigkeit bei der Wahrscheinlichkeit ein.",
            ),
        ],
    },

    "tree-diagrams": {
        idea: L(
            "Many chance experiments have several steps: two penalty kicks, three draws from a bag, rain today and tomorrow. A tree diagram is a map of everything that can happen, one branching per step. Each route from the root to a leaf is one complete story. Along a route you **multiply**, because only a share of a share gets that far. Different routes are different stories that cannot happen together, so you **add** them.",
            "Viele Zufallsexperimente haben mehrere Stufen: zwei Elfmeter, drei Züge aus einem Beutel, Regen heute und morgen. Ein Baumdiagramm ist eine Landkarte von allem, was passieren kann, eine Verzweigung pro Stufe. Jeder Weg von der Wurzel zu einem Blatt ist eine vollständige Geschichte. Entlang eines Weges wird **malgenommen**, weil nur ein Anteil eines Anteils so weit kommt. Verschiedene Wege sind verschiedene Geschichten, die nicht zugleich passieren können, also werden sie **addiert**.",
        ),
        examples: [
            ex(
                L(
                    "3 red and 2 blue balls, two drawn without replacement. $P$(two different colours)?",
                    "3 rote und 2 blaue Kugeln, zwei werden ohne Zurücklegen gezogen. $P$(zwei verschiedene Farben)?",
                ),
                L(
                    "First draw: red $\\frac{3}{5}$, blue $\\frac{2}{5}$.",
                    "Erster Zug: rot $\\frac{3}{5}$, blau $\\frac{2}{5}$.",
                ),
                L(
                    "The second draw depends on the first, only 4 balls are left. After red: blue $\\frac{2}{4}$. After blue: red $\\frac{3}{4}$.",
                    "Der zweite Zug hängt vom ersten ab, es sind nur noch 4 Kugeln da. Nach Rot: blau $\\frac{2}{4}$. Nach Blau: rot $\\frac{3}{4}$.",
                ),
                L(
                    "Path red-blue: $\\frac{3}{5} \\cdot \\frac{2}{4} = \\frac{6}{20}$. Path blue-red: $\\frac{2}{5} \\cdot \\frac{3}{4} = \\frac{6}{20}$.",
                    "Pfad Rot-Blau: $\\frac{3}{5} \\cdot \\frac{2}{4} = \\frac{6}{20}$. Pfad Blau-Rot: $\\frac{2}{5} \\cdot \\frac{3}{4} = \\frac{6}{20}$.",
                ),
                L(
                    "Add both paths: $\\frac{12}{20} = \\frac{3}{5}$.",
                    "Beide Pfade addieren: $\\frac{12}{20} = \\frac{3}{5}$.",
                ),
            ),
        ],
        lab: {
            view: [-1, 13, -5.5, 5.5],
            axes: false,
            grid: 0,
            sliders: [
                {
                    name: "p",
                    label: L("hit probability $p$", "Trefferwahrscheinlichkeit $p$"),
                    min: 0.1,
                    max: 0.9,
                    step: 0.1,
                    value: 0.3,
                },
            ],
            scene: v => {
                const p = v.p!;
                const q = 1 - p;
                const leaf = (
                    y: number,
                    label: string,
                    value: number,
                    tone: "lime" | "gold" | "coral",
                ): FigureItem[] => [dot([8, y], tone), txt([10.4, y], `${label}  ${r(value, 3)}`, tone)];
                return {
                    items: [
                        seg([0, 0], [4, 2.5], "lime"),
                        seg([0, 0], [4, -2.5], "coral"),
                        seg([4, 2.5], [8, 4], "lime"),
                        seg([4, 2.5], [8, 1], "coral"),
                        seg([4, -2.5], [8, -1], "lime"),
                        seg([4, -2.5], [8, -4], "coral"),
                        dot([0, 0], "ink"),
                        dot([4, 2.5], "lime", "✓"),
                        dot([4, -2.5], "coral", "✗"),
                        txt([1.6, 1.9], r(p), "lime"),
                        txt([1.6, -1.9], r(q), "coral"),
                        txt([5.8, 4], r(p), "lime"),
                        txt([5.8, 1.1], r(q), "coral"),
                        txt([5.8, -1.1], r(p), "lime"),
                        txt([5.8, -4], r(q), "coral"),
                        ...leaf(4, "✓✓", p * p, "lime"),
                        ...leaf(1, "✓✗", p * q, "gold"),
                        ...leaf(-1, "✗✓", q * p, "gold"),
                        ...leaf(-4, "✗✗", q * q, "coral"),
                    ],
                    readouts: [
                        {
                            label: L("two hits", "zwei Treffer"),
                            tex: `${r(p)} \\cdot ${r(p)} = ${r(p * p, 3)}`,
                            tone: "lime",
                        },
                        {
                            label: L("exactly one", "genau einer", "number of hits"),
                            tex: `2 \\cdot ${r(p)} \\cdot ${r(q)} = ${r(2 * p * q, 3)}`,
                            tone: "gold",
                        },
                        {
                            label: L("at least one", "mindestens einer", "number of hits"),
                            tex: `1 - ${r(q)}^2 = ${r(1 - q * q, 3)}`,
                        },
                    ],
                };
            },
            caption: L(
                "Two shots, each a hit (✓) with probability $p$ or a miss (✗). Each leaf shows the product along its path; the four leaves always add up to 1. “Exactly one hit” consists of the two orange paths.",
                "Zwei Schüsse, jeder ein Treffer (✓) mit Wahrscheinlichkeit $p$ oder daneben (✗). Jedes Blatt zeigt das Produkt entlang seines Pfades; die vier Blätter ergeben zusammen immer 1. „Genau ein Treffer“ besteht aus den zwei orangefarbenen Pfaden.",
            ),
        },
        sim: {
            kind: "two-dice",
            caption: L(
                "Two dice, a two-step experiment with 36 paths. The sum 7 is reached by six paths, the sum 2 by only one. Run it often and compare the bars with the dashed predictions.",
                "Zwei Würfel, ein zweistufiges Experiment mit 36 Pfaden. Zur Augensumme 7 führen sechs Pfade, zur 2 nur einer. Lass es oft laufen und vergleiche die Balken mit den gestrichelten Vorhersagen.",
            ),
        },
        mistakes: [
            L(
                "Adding along a path. “First **and** then” means multiply; the result must get smaller, not larger.",
                "Entlang eines Pfades addieren. „Erst **und** dann“ heißt malnehmen; das Ergebnis muss kleiner werden, nicht größer.",
            ),
            L(
                "Forgetting a path: “exactly one hit” is hit-miss **and** miss-hit.",
                "Einen Pfad vergessen: „Genau ein Treffer“ ist Treffer-Niete **und** Niete-Treffer.",
            ),
            L(
                "Without replacement, keeping the same probabilities on the second step. The bag has changed: one ball fewer.",
                "Ohne Zurücklegen auf der zweiten Stufe dieselben Wahrscheinlichkeiten behalten. Der Beutel hat sich geändert: eine Kugel weniger.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A coin is tossed 3 times. $P$(at least one head)?",
                    "Eine Münze wird 3-mal geworfen. $P$(mindestens einmal Kopf)?",
                ),
                yes(
                    "$\\frac{7}{8}$",
                    L(
                        "$1 - P(\\text{no head}) = 1 - (\\frac{1}{2})^3$.",
                        "$1 - P(\\text{kein Kopf}) = 1 - (\\frac{1}{2})^3$.",
                    ),
                ),
                no(
                    "$\\frac{3}{2}$",
                    L(
                        "$3 \\cdot \\frac{1}{2}$ is larger than 1: impossible.",
                        "$3 \\cdot \\frac{1}{2}$ ist größer als 1: unmöglich.",
                    ),
                ),
                no(
                    "$\\frac{1}{8}$",
                    L(
                        "That is the probability of no head at all.",
                        "Das ist die Wahrscheinlichkeit für gar keinen Kopf.",
                    ),
                ),
            ),
            ask(
                L(
                    "The branches leaving one node always add up to …",
                    "Die Äste, die von einem Knoten ausgehen, ergeben zusammen immer …",
                ),
                yes("$1$", L("Something must happen at each step.", "Auf jeder Stufe muss irgendetwas passieren.")),
                no("$0.5$", L("Only one branch of a fair coin is $0.5$.", "Nur ein Ast einer fairen Münze ist $0.5$.")),
                no(
                    L("it depends", "kommt darauf an"),
                    L(
                        "It is always 1. That is a quick check of your tree.",
                        "Es ist immer 1. Das ist eine schnelle Probe für deinen Baum.",
                    ),
                ),
            ),
        ],
        recap: [
            L("Along a path: multiply.", "Entlang eines Pfades: malnehmen."),
            L("Several paths for one event: add.", "Mehrere Pfade für ein Ereignis: addieren."),
            L(
                '"At least one" is easiest via the complement: $P(\\text{at least one}) = 1 - P(\\text{none})$.',
                "„Mindestens einer“ geht am leichtesten über das Gegenereignis: $P(\\text{mindestens einer}) = 1 - P(\\text{keiner})$.",
            ),
        ],
    },

    combinatorics: {
        idea: L(
            "How many PINs are there, how many seating plans, how many lottery tickets? Nobody wants to list them all. Counting cleverly means asking two questions. First: how many choices do I have at each step? Multiply them. Second: **does the order matter?** A podium (gold, silver, bronze) is a different result when two runners swap; a committee is not. If order does not matter, you have counted every group several times and divide that out.",
            "Wie viele PINs gibt es, wie viele Sitzordnungen, wie viele Lottoscheine? Niemand will sie alle aufschreiben. Geschickt zählen heißt zwei Fragen stellen. Erstens: Wie viele Möglichkeiten habe ich bei jedem Schritt? Nimm sie mal. Zweitens: **Kommt es auf die Reihenfolge an?** Ein Siegertreppchen (Gold, Silber, Bronze) ist ein anderes Ergebnis, wenn zwei Läufer tauschen; ein Ausschuss nicht. Wenn die Reihenfolge egal ist, hast du jede Gruppe mehrfach gezählt und teilst das wieder heraus.",
        ),
        examples: [
            ex(
                L(
                    "From 10 players: a captain and a deputy, or just a team of 2?",
                    "Aus 10 Spielern: Kapitän und Vertreter, oder nur ein Zweierteam?",
                ),
                L(
                    "Captain and deputy: 10 choices, then 9. Order matters: $10 \\cdot 9 = 90$.",
                    "Kapitän und Vertreter: 10 Möglichkeiten, dann 9. Reihenfolge zählt: $10 \\cdot 9 = 90$.",
                ),
                L(
                    "Team of 2: Anna-Ben and Ben-Anna are the same team. Every team was counted $2! = 2$ times.",
                    "Zweierteam: Anna-Ben und Ben-Anna sind dasselbe Team. Jedes Team wurde $2! = 2$-mal gezählt.",
                ),
                L("$\\binom{10}{2} = \\frac{10 \\cdot 9}{2} = 45$.", "$\\binom{10}{2} = \\frac{10 \\cdot 9}{2} = 45$."),
            ),
        ],
        lab: {
            view: [-1, 10, -2, 4],
            axes: false,
            grid: 0,
            sliders: [
                {
                    name: "n",
                    label: L("things to choose from, $n$", "Dinge zur Auswahl, $n$"),
                    min: 2,
                    max: 9,
                    step: 1,
                    value: 5,
                },
                {
                    name: "k",
                    label: L("how many are chosen, $k$", "wie viele gewählt werden, $k$"),
                    min: 1,
                    max: 9,
                    step: 1,
                    value: 2,
                },
            ],
            scene: v => {
                const n = v.n!;
                const k = Math.min(v.k!, n);
                const items: FigureItem[] = [];
                for (let index = 0; index < n; index += 1) {
                    items.push(
                        dot(
                            [index, 2],
                            index < k ? "gold" : "ink",
                            index < k ? String(index + 1) : undefined,
                            index >= k,
                        ),
                    );
                }
                const ordered = factorial(n) / factorial(n - k);
                const chain = Array.from({ length: k }, (_, index) => n - index).join(" \\cdot ");
                return {
                    items,
                    readouts: [
                        { label: L("order matters", "Reihenfolge zählt"), tex: `${chain} = ${ordered}`, tone: "gold" },
                        { label: L("orders per group", "Reihenfolgen pro Gruppe"), tex: `${k}! = ${factorial(k)}` },
                        {
                            label: L("order ignored", "Reihenfolge egal"),
                            tex: `\\binom{${n}}{${k}} = \\frac{${ordered}}{${factorial(k)}} = ${choose(n, k)}`,
                            tone: "lime",
                        },
                    ],
                    note:
                        v.k! > n
                            ? L(
                                  "You cannot choose more than there are: $k$ is capped at $n$.",
                                  "Mehr wählen, als da ist, geht nicht: $k$ wird bei $n$ gekappt.",
                              )
                            : k === n
                              ? L(
                                    "All are chosen: only one group, but $n!$ different orders.",
                                    "Alle werden gewählt: nur eine Gruppe, aber $n!$ verschiedene Reihenfolgen.",
                                )
                              : undefined,
                };
            },
            caption: L(
                "Choose $k$ out of $n$ things. With order: one fewer choice at each step. Without order: divide by the number of ways the chosen $k$ can be arranged. Compare $k = 2$ with $k = n - 2$.",
                "Wähle $k$ aus $n$ Dingen. Mit Reihenfolge: bei jedem Schritt eine Möglichkeit weniger. Ohne Reihenfolge: durch die Anzahl der Anordnungen der gewählten $k$ teilen. Vergleiche $k = 2$ mit $k = n - 2$.",
            ),
        },
        mistakes: [
            L(
                "Adding instead of multiplying: 3 shirts and 4 trousers make $3 \\cdot 4 = 12$ outfits, not 7.",
                "Addieren statt malnehmen: 3 Hemden und 4 Hosen ergeben $3 \\cdot 4 = 12$ Kombinationen, nicht 7.",
            ),
            L(
                "Not asking whether order matters. A PIN 1-2-3 differs from 3-2-1 (order matters); a hand of cards does not change when you sort it.",
                "Nicht fragen, ob die Reihenfolge zählt. Die PIN 1-2-3 ist anders als 3-2-1 (Reihenfolge zählt); ein Kartenblatt ändert sich nicht, wenn du es sortierst.",
            ),
            L(
                "Forgetting whether repetition is allowed: a four-digit PIN may use a digit twice ($10^4$), a podium cannot hold the same runner twice ($10 \\cdot 9 \\cdot 8$).",
                "Vergessen, ob Wiederholung erlaubt ist: Eine vierstellige PIN darf eine Ziffer zweimal haben ($10^4$), auf einem Treppchen steht kein Läufer zweimal ($10 \\cdot 9 \\cdot 8$).",
            ),
        ],
        checks: [
            ask(
                L(
                    "In how many ways can 4 books be arranged on a shelf?",
                    "Auf wie viele Arten lassen sich 4 Bücher im Regal anordnen?",
                ),
                no(
                    "$16$",
                    L(
                        "$4 \\cdot 4$ would allow the same book twice.",
                        "$4 \\cdot 4$ würde dasselbe Buch zweimal erlauben.",
                    ),
                ),
                yes("$24$", L("$4! = 4 \\cdot 3 \\cdot 2 \\cdot 1$.", "$4! = 4 \\cdot 3 \\cdot 2 \\cdot 1$.")),
                no(
                    "$10$",
                    L(
                        "$4 + 3 + 2 + 1$: the steps are multiplied, not added.",
                        "$4 + 3 + 2 + 1$: Die Schritte werden malgenommen, nicht addiert.",
                    ),
                ),
            ),
            ask(
                L(
                    "5 friends shake hands, everyone with everyone. How many handshakes?",
                    "5 Freunde geben sich die Hand, jeder jedem. Wie viele Händedrücke?",
                ),
                yes(
                    "$10$",
                    L(
                        "Pairs without order: $\\binom{5}{2} = \\frac{5 \\cdot 4}{2}$.",
                        "Paare ohne Reihenfolge: $\\binom{5}{2} = \\frac{5 \\cdot 4}{2}$.",
                    ),
                ),
                no(
                    "$20$",
                    L("$5 \\cdot 4$ counts each handshake twice.", "$5 \\cdot 4$ zählt jeden Händedruck doppelt."),
                ),
                no("$25$", L("Nobody shakes their own hand.", "Niemand gibt sich selbst die Hand.")),
            ),
        ],
        recap: [
            L(
                "Choices at successive steps are multiplied.",
                "Möglichkeiten aufeinanderfolgender Schritte werden malgenommen.",
            ),
            L("All orders of $n$ things: $n!$.", "Alle Reihenfolgen von $n$ Dingen: $n!$."),
            L(
                "$k$ out of $n$ without order: $\\binom{n}{k}$, with order: $n \\cdot (n-1) \\cdots$ ($k$ factors).",
                "$k$ aus $n$ ohne Reihenfolge: $\\binom{n}{k}$, mit Reihenfolge: $n \\cdot (n-1) \\cdots$ ($k$ Faktoren).",
            ),
        ],
    },

    conditional: {
        idea: L(
            "New information changes probabilities. The chance that a random person is over 1.90 m is small; if you learn the person plays professional basketball, it is large. A conditional probability means: **look only at the cases where the condition holds**, and ask for the share among those. The classic trap is reading it backwards. Almost all basketball pros are tall, but that does not mean almost all tall people are basketball pros.",
            "Neue Information ändert Wahrscheinlichkeiten. Die Chance, dass ein zufälliger Mensch über 1,90 m groß ist, ist klein; erfährst du, dass er Basketballprofi ist, ist sie groß. Eine bedingte Wahrscheinlichkeit heißt: **Schau nur auf die Fälle, in denen die Bedingung gilt**, und frag nach dem Anteil unter diesen. Die klassische Falle ist, sie rückwärts zu lesen. Fast alle Basketballprofis sind groß, aber deshalb sind nicht fast alle großen Menschen Basketballprofis.",
        ),
        examples: [
            ex(
                L(
                    "1 % are ill. The test finds 90 % of the ill and wrongly flags 10 % of the healthy. You test positive: how likely are you ill?",
                    "1 % sind krank. Der Test erkennt 90 % der Kranken und schlägt bei 10 % der Gesunden fälschlich an. Du bist positiv: Wie wahrscheinlich bist du krank?",
                ),
                L("Imagine 1000 people: 10 ill, 990 healthy.", "Stell dir 1000 Menschen vor: 10 krank, 990 gesund."),
                L("Ill and positive: 90 % of 10 = 9.", "Krank und positiv: 90 % von 10 = 9."),
                L(
                    "Healthy and positive: 10 % of 990 = 99 false alarms.",
                    "Gesund und positiv: 10 % von 990 = 99 Fehlalarme.",
                ),
                L(
                    "Positive in total: 108. Of these, ill: $\\frac{9}{108} \\approx 8.3\\,\\%$.",
                    "Positiv insgesamt: 108. Davon krank: $\\frac{9}{108} \\approx 8.3\\,\\%$.",
                ),
            ),
        ],
        lab: {
            view: [-1, 11, -1.5, 11],
            axes: false,
            grid: 0,
            sliders: [
                {
                    name: "k",
                    label: L("share that is ill, in %", "Anteil der Kranken in %"),
                    min: 1,
                    max: 50,
                    step: 1,
                    value: 5,
                },
                {
                    name: "f",
                    label: L("false alarms among the healthy, in %", "Fehlalarme unter Gesunden in %"),
                    min: 1,
                    max: 30,
                    step: 1,
                    value: 10,
                },
            ],
            scene: v => {
                const [k, f] = [v.k! / 100, v.f! / 100];
                const hit = 0.9;
                const truePos = k * hit;
                const falsePos = (1 - k) * f;
                const answer = truePos / (truePos + falsePos);
                return {
                    items: [
                        rect(0, 0, 10, 10, "ink", false),
                        rect(0, 0, 10 * k, 10 * hit, "coral"),
                        rect(10 * k, 0, 10, 10 * f, "gold"),
                        seg([10 * k, 0], [10 * k, 10], "ink"),
                        txt([5 * k, -0.7], percent(v.k!), "coral"),
                        txt([5 + 5 * k, -0.7], percent(100 - v.k!), "ink"),
                    ],
                    readouts: [
                        {
                            label: L("ill and positive", "krank und positiv"),
                            tex: `${r(k)} \\cdot 0.9 = ${r(truePos, 4)}`,
                            tone: "coral",
                        },
                        {
                            label: L("healthy and positive", "gesund und positiv"),
                            tex: `${r(1 - k)} \\cdot ${r(f)} = ${r(falsePos, 4)}`,
                            tone: "gold",
                        },
                        {
                            label: L("ill, given positive", "krank, wenn positiv"),
                            tex: `\\frac{${r(truePos, 4)}}{${r(truePos + falsePos, 4)}} = ${r(answer * 100, 1)}\\,\\%`,
                            tone: "lime",
                        },
                    ],
                    note:
                        answer < 0.5
                            ? L(
                                  "Most positives are false alarms: the orange area is larger than the red one.",
                                  "Die meisten Positiven sind Fehlalarme: Die orangefarbene Fläche ist größer als die rote.",
                              )
                            : L(
                                  "Now most positives are really ill.",
                                  "Jetzt sind die meisten Positiven wirklich krank.",
                              ),
                };
            },
            caption: L(
                "The square is everyone: the left strip is ill, the rest healthy. Coloured are all who test positive: red rightly (the test finds 90 % of the ill), orange wrongly. Given a positive test, you are somewhere in the coloured area. How much of it is red?",
                "Das Quadrat sind alle: der linke Streifen ist krank, der Rest gesund. Farbig sind alle mit positivem Test: rot zu Recht (der Test findet 90 % der Kranken), orange zu Unrecht. Bei positivem Test bist du irgendwo in der farbigen Fläche. Wie viel davon ist rot?",
            ),
        },
        mistakes: [
            L(
                "Confusing $P(A \\mid B)$ with $P(B \\mid A)$: “90 % of the ill test positive” is not “90 % of the positives are ill”.",
                "$P(A \\mid B)$ mit $P(B \\mid A)$ verwechseln: „90 % der Kranken sind positiv“ ist nicht „90 % der Positiven sind krank“.",
            ),
            L(
                "Dividing by the total instead of by the condition. For $P(A \\mid B)$ the denominator is $P(B)$: only the cases with $B$ count.",
                "Durch die Gesamtheit statt durch die Bedingung teilen. Bei $P(A \\mid B)$ steht $P(B)$ im Nenner: Nur die Fälle mit $B$ zählen.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Of 100 pupils 40 play football, 10 of these also play tennis. $P(\\text{tennis} \\mid \\text{football})$?",
                    "Von 100 Schülern spielen 40 Fußball, 10 davon auch Tennis. $P(\\text{Tennis} \\mid \\text{Fußball})$?",
                ),
                yes(
                    "$\\frac{1}{4}$",
                    L(
                        "Only the 40 footballers count: $\\frac{10}{40}$.",
                        "Nur die 40 Fußballer zählen: $\\frac{10}{40}$.",
                    ),
                ),
                no(
                    "$\\frac{1}{10}$",
                    L(
                        "That is $P(\\text{both})$, out of all 100.",
                        "Das ist $P(\\text{beides})$, bezogen auf alle 100.",
                    ),
                ),
                no("$\\frac{2}{5}$", L("That is $P(\\text{football})$.", "Das ist $P(\\text{Fußball})$.")),
            ),
            ask(
                L("$A$ and $B$ are independent when …", "$A$ und $B$ sind unabhängig, wenn …"),
                no(
                    L("they cannot happen together", "sie nicht zugleich eintreten können"),
                    L(
                        "Then they are strongly dependent: if one happens, the other is excluded.",
                        "Dann sind sie stark abhängig: Tritt eines ein, ist das andere ausgeschlossen.",
                    ),
                ),
                yes(
                    "$P(A \\cap B) = P(A) \\cdot P(B)$",
                    L(
                        "Knowing $B$ then does not change the chance of $A$.",
                        "Dann ändert das Wissen um $B$ die Chance von $A$ nicht.",
                    ),
                ),
                no(
                    "$P(A) = P(B)$",
                    L(
                        "Equal probabilities say nothing about dependence.",
                        "Gleiche Wahrscheinlichkeiten sagen nichts über Abhängigkeit.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "$P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}$: the share of $A$ among the cases with $B$.",
                "$P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}$: der Anteil von $A$ unter den Fällen mit $B$.",
            ),
            L(
                "$P(A \\mid B)$ and $P(B \\mid A)$ are different questions.",
                "$P(A \\mid B)$ und $P(B \\mid A)$ sind verschiedene Fragen.",
            ),
            L(
                "Imagine 1000 people and count: that makes Bayes easy.",
                "Stell dir 1000 Menschen vor und zähle: So wird Bayes leicht.",
            ),
        ],
    },

    binomial: {
        idea: L(
            "Ten free throws, twenty multiple-choice questions answered by guessing, a hundred parts from a machine of which some are faulty: always the same experiment repeated, each time **hit or miss with the same probability**, and you count the hits. The binomial distribution answers “how likely are exactly $k$ hits?”. It is the tree diagram, tidied up: every path with $k$ hits has the same probability, and the binomial coefficient counts how many such paths there are.",
            "Zehn Freiwürfe, zwanzig geratene Multiple-Choice-Fragen, hundert Teile einer Maschine, von denen manche defekt sind: immer dasselbe Experiment wiederholt, jedes Mal **Treffer oder Niete mit derselben Wahrscheinlichkeit**, und du zählst die Treffer. Die Binomialverteilung beantwortet „Wie wahrscheinlich sind genau $k$ Treffer?“. Sie ist das aufgeräumte Baumdiagramm: Jeder Pfad mit $k$ Treffern hat dieselbe Wahrscheinlichkeit, und der Binomialkoeffizient zählt, wie viele solche Pfade es gibt.",
        ),
        examples: [
            ex(
                L(
                    "5 throws, hit probability $0.8$. $P$(exactly 4 hits)?",
                    "5 Würfe, Trefferwahrscheinlichkeit $0.8$. $P$(genau 4 Treffer)?",
                ),
                L(
                    "One path, e.g. four hits and then a miss: $0.8^4 \\cdot 0.2^1 = 0.08192$.",
                    "Ein Pfad, z. B. vier Treffer und dann eine Niete: $0.8^4 \\cdot 0.2^1 = 0.08192$.",
                ),
                L(
                    "The miss can be in any of 5 places: $\\binom{5}{4} = 5$ paths.",
                    "Die Niete kann an jeder von 5 Stellen stehen: $\\binom{5}{4} = 5$ Pfade.",
                ),
                L("$P(X = 4) = 5 \\cdot 0.08192 = 0.4096$.", "$P(X = 4) = 5 \\cdot 0.08192 = 0.4096$."),
                L(
                    "Expected: $\\mu = 5 \\cdot 0.8 = 4$ hits, so this is the most likely count.",
                    "Erwartet: $\\mu = 5 \\cdot 0.8 = 4$ Treffer, das ist also die wahrscheinlichste Anzahl.",
                ),
            ),
        ],
        lab: {
            view: [-1, 13, -12, 100],
            axes: false,
            grid: 0,
            sliders: [
                { name: "n", label: L("trials $n$", "Versuche $n$"), min: 1, max: 12, step: 1, value: 10 },
                {
                    name: "p",
                    label: L("hit probability $p$", "Trefferwahrscheinlichkeit $p$"),
                    min: 0.1,
                    max: 0.9,
                    step: 0.1,
                    value: 0.3,
                },
            ],
            scene: v => {
                const [n, p] = [v.n!, v.p!];
                const mu = n * p;
                const items: FigureItem[] = [seg([-0.6, 0], [12.6, 0], "ink")];
                let best = 0;
                for (let k = 0; k <= n; k += 1) {
                    const value = choose(n, k) * p ** k * (1 - p) ** (n - k);
                    if (value > choose(n, best) * p ** best * (1 - p) ** (n - best)) best = k;
                    items.push(rect(k - 0.4, 0, k + 0.4, value * 100, "cyan"), txt([k, -6], String(k), "ink"));
                }
                items.push(seg([mu, 0], [mu, 95], "coral", true, "μ"));
                const top = choose(n, best) * p ** best * (1 - p) ** (n - best);
                return {
                    items,
                    readouts: [
                        {
                            label: L("expected value", "Erwartungswert"),
                            tex: `\\mu = ${n} \\cdot ${r(p)} = ${r(mu)}`,
                            tone: "coral",
                        },
                        {
                            label: L("standard deviation", "Standardabweichung"),
                            tex: `\\sigma = ${r(Math.sqrt(n * p * (1 - p)))}`,
                        },
                        {
                            label: L("most likely", "am wahrscheinlichsten"),
                            tex: `P(X = ${best}) = ${r(top * 100, 1)}\\,\\%`,
                            tone: "cyan",
                        },
                    ],
                    note:
                        p === 0.5
                            ? L("With $p = 0.5$ the bars are symmetric.", "Mit $p = 0.5$ sind die Balken symmetrisch.")
                            : undefined,
                };
            },
            caption: L(
                "Each bar is the probability of exactly $k$ hits (in percent). The highest bars stand near $\\mu = n \\cdot p$. Raise $p$ and the hill moves to the right; raise $n$ and it gets wider and flatter.",
                "Jeder Balken ist die Wahrscheinlichkeit für genau $k$ Treffer (in Prozent). Die höchsten Balken stehen bei $\\mu = n \\cdot p$. Erhöhe $p$, und der Hügel wandert nach rechts; erhöhe $n$, und er wird breiter und flacher.",
            ),
        },
        sim: {
            kind: "coin",
            caption: L(
                "The simplest binomial experiment: one coin, $p = 0.5$. Toss it 10 times and you will usually not see exactly 5 heads; toss it 1000 times and the share is very close to one half.",
                "Das einfachste Binomialexperiment: eine Münze, $p = 0.5$. Wirf sie 10-mal, und du siehst meistens nicht genau 5-mal Kopf; wirf sie 1000-mal, und der Anteil liegt sehr nah an einer Hälfte.",
            ),
        },
        mistakes: [
            L(
                "Forgetting the binomial coefficient: $p^k (1-p)^{n-k}$ is only **one** path. There are $\\binom{n}{k}$ of them.",
                "Den Binomialkoeffizienten vergessen: $p^k (1-p)^{n-k}$ ist nur **ein** Pfad. Davon gibt es $\\binom{n}{k}$.",
            ),
            L(
                "Mixing up “exactly”, “at most” and “at least”. “At most 2” is $P(0) + P(1) + P(2)$; “at least 1” is $1 - P(0)$.",
                "„Genau“, „höchstens“ und „mindestens“ verwechseln. „Höchstens 2“ ist $P(0) + P(1) + P(2)$; „mindestens 1“ ist $1 - P(0)$.",
            ),
            L(
                "Using it for draws without replacement. There $p$ changes from draw to draw, so it is not binomial.",
                "Sie beim Ziehen ohne Zurücklegen benutzen. Dort ändert sich $p$ von Zug zu Zug, also ist es nicht binomial.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A die is rolled 60 times. How many sixes do you expect?",
                    "Ein Würfel wird 60-mal geworfen. Wie viele Sechsen erwartest du?",
                ),
                yes(
                    "$10$",
                    L("$\\mu = n \\cdot p = 60 \\cdot \\frac{1}{6}$.", "$\\mu = n \\cdot p = 60 \\cdot \\frac{1}{6}$."),
                ),
                no(
                    "$6$",
                    L(
                        "6 is the number of faces, not the expected count.",
                        "6 ist die Zahl der Seiten, nicht die erwartete Anzahl.",
                    ),
                ),
                no("$30$", L("That would be $p = \\frac{1}{2}$.", "Das wäre $p = \\frac{1}{2}$.")),
            ),
            ask(
                L("$n = 3$, $p = 0.5$. $P(X = 1)$?", "$n = 3$, $p = 0.5$. $P(X = 1)$?"),
                no(
                    "$\\frac{1}{8}$",
                    L(
                        "That is one path. There are 3 places for the single hit.",
                        "Das ist ein Pfad. Für den einen Treffer gibt es 3 Stellen.",
                    ),
                ),
                yes(
                    "$\\frac{3}{8}$",
                    L(
                        "$\\binom{3}{1} \\cdot 0.5^3 = 3 \\cdot \\frac{1}{8}$.",
                        "$\\binom{3}{1} \\cdot 0.5^3 = 3 \\cdot \\frac{1}{8}$.",
                    ),
                ),
                no(
                    "$\\frac{1}{3}$",
                    L(
                        "The four counts 0 to 3 are not equally likely.",
                        "Die vier Anzahlen 0 bis 3 sind nicht gleich wahrscheinlich.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Binomial: $n$ independent trials, each a hit with the same $p$.",
                "Binomial: $n$ unabhängige Versuche, jeder ein Treffer mit demselben $p$.",
            ),
            L(
                "$P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}$: number of paths times one path.",
                "$P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}$: Anzahl der Pfade mal ein Pfad.",
            ),
            L("Expected hits: $\\mu = n \\cdot p$.", "Erwartete Treffer: $\\mu = n \\cdot p$."),
        ],
    },

    "expected-value": {
        idea: L(
            "Should you buy the lottery ticket, take the insurance, accept the bet? One game tells you nothing: you win or you lose. But imagine playing a thousand times and ask what you get **per game on average**. That number is the expected value. It is a weighted mean: every possible payout counts as much as it is likely. Casinos and insurers live on it: each single game is open, but over thousands of games the expected value wins.",
            "Sollst du das Los kaufen, die Versicherung abschließen, die Wette annehmen? Ein einzelnes Spiel sagt dir nichts: Du gewinnst oder verlierst. Aber stell dir vor, du spielst tausendmal, und frag, was du **im Schnitt pro Spiel** bekommst. Diese Zahl ist der Erwartungswert. Er ist ein gewichteter Mittelwert: Jede mögliche Auszahlung zählt so stark, wie sie wahrscheinlich ist. Casinos und Versicherungen leben davon: Jedes einzelne Spiel ist offen, aber über Tausende Spiele setzt sich der Erwartungswert durch.",
        ),
        examples: [
            ex(
                L(
                    "A raffle: 100 tickets at 2 €. One wins 50 €, ten win 5 € each. Worth it?",
                    "Eine Tombola: 100 Lose zu 2 €. Eines gewinnt 50 €, zehn gewinnen je 5 €. Lohnt es sich?",
                ),
                L(
                    "Payouts and probabilities: 50 € with $\\frac{1}{100}$, 5 € with $\\frac{10}{100}$, 0 € with $\\frac{89}{100}$.",
                    "Auszahlungen und Wahrscheinlichkeiten: 50 € mit $\\frac{1}{100}$, 5 € mit $\\frac{10}{100}$, 0 € mit $\\frac{89}{100}$.",
                ),
                L(
                    "$E = 50 \\cdot 0.01 + 5 \\cdot 0.1 + 0 \\cdot 0.89 = 0.5 + 0.5 = 1$ €.",
                    "$E = 50 \\cdot 0.01 + 5 \\cdot 0.1 + 0 \\cdot 0.89 = 0.5 + 0.5 = 1$ €.",
                ),
                L(
                    "Minus the stake: $1 - 2 = -1$ €. On average you lose 1 € per ticket.",
                    "Minus Einsatz: $1 - 2 = -1$ €. Im Schnitt verlierst du 1 € pro Los.",
                ),
            ),
        ],
        lab: {
            view: [-1, 11, -6, 12],
            axes: false,
            grid: 0,
            sliders: [
                {
                    name: "k",
                    label: L("winning faces of the die", "Gewinnseiten des Würfels"),
                    min: 1,
                    max: 5,
                    step: 1,
                    value: 1,
                },
                { name: "a", label: L("payout in €", "Auszahlung in €"), min: 1, max: 12, step: 1, value: 9 },
                { name: "s", label: L("stake in €", "Einsatz in €"), min: 1, max: 5, step: 1, value: 2 },
            ],
            scene: v => {
                const [k, a, s] = [v.k!, v.a!, v.s!];
                const p = k / 6;
                const win = a - s;
                const expected = a * p - s;
                return {
                    items: [
                        seg([0, 0], [10, 0], "ink"),
                        rect(0, 0, 10 * p, win, win >= 0 ? "lime" : "coral"),
                        rect(10 * p, 0, 10, -s, "coral"),
                        txt(
                            [5 * p, win >= 0 ? win + 0.8 : win - 0.8],
                            plus(win).replace(" ", ""),
                            win >= 0 ? "lime" : "coral",
                        ),
                        txt([5 + 5 * p, -s - 0.8], `-${s}`, "coral"),
                        seg([0, expected], [10, expected], "gold", true, "E"),
                    ],
                    readouts: [
                        {
                            label: L("win", "Gewinn", "money in a game"),
                            tex: `P = ${fr(k, 6)},\\ ${plus(win)}\\,\\text{€}`,
                            tone: "lime",
                        },
                        {
                            label: L("loss", "Verlust", "money in a game"),
                            tex: `P = ${fr(6 - k, 6)},\\ -${s}\\,\\text{€}`,
                            tone: "coral",
                        },
                        {
                            label: L("per game on average", "im Schnitt pro Spiel"),
                            tex: `${a} \\cdot ${fr(k, 6)} - ${s} = ${r(expected)}\\,\\text{€}`,
                            tone: "gold",
                        },
                    ],
                    note:
                        Math.abs(expected) < 1e-9
                            ? L(
                                  "A fair game: in the long run nobody wins.",
                                  "Ein faires Spiel: Auf lange Sicht gewinnt niemand.",
                              )
                            : expected > 0
                              ? L(
                                    "Good for the player. No casino would offer this.",
                                    "Gut für den Spieler. Kein Casino würde das anbieten.",
                                )
                              : L(
                                    "Good for the bank: on average the player loses money with each game.",
                                    "Gut für die Bank: Im Schnitt verliert der Spieler bei jedem Spiel Geld.",
                                ),
                };
            },
            caption: L(
                "You pay the stake and roll a die; on a winning face you get the payout. The width of each block is its probability, its height the profit or loss. The dashed line $E$ is the average. Find a payout that makes the game fair.",
                "Du zahlst den Einsatz und würfelst; bei einer Gewinnseite bekommst du die Auszahlung. Die Breite jedes Blocks ist seine Wahrscheinlichkeit, die Höhe der Gewinn oder Verlust. Die gestrichelte Linie $E$ ist der Durchschnitt. Finde eine Auszahlung, die das Spiel fair macht.",
            ),
        },
        mistakes: [
            L(
                "Taking the plain mean of the payouts. 0 € and 1 000 000 € do not average to 500 000 € if the million has a probability of one in a million.",
                "Den einfachen Mittelwert der Auszahlungen nehmen. 0 € und 1 000 000 € ergeben im Schnitt nicht 500 000 €, wenn die Million eine Wahrscheinlichkeit von eins zu einer Million hat.",
            ),
            L(
                "Forgetting the stake. Expected payout and expected **profit** differ by exactly the stake.",
                "Den Einsatz vergessen. Erwartete Auszahlung und erwarteter **Gewinn** unterscheiden sich genau um den Einsatz.",
            ),
            L(
                "Expecting the expected value in a single game. With a die it is $3.5$, a number the die never shows.",
                "Den Erwartungswert im einzelnen Spiel erwarten. Beim Würfel ist er $3.5$, eine Zahl, die der Würfel nie zeigt.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A game pays out 10 € with probability $0.2$, otherwise nothing. Which stake makes the game fair?",
                    "Bei einem Spiel bekommst du mit Wahrscheinlichkeit $0.2$ eine Auszahlung von 10 €, sonst nichts. Welcher Einsatz macht das Spiel fair?",
                ),
                yes(
                    "2 €",
                    L("Expected payout: $10 \\cdot 0.2 = 2$ €.", "Erwartete Auszahlung: $10 \\cdot 0.2 = 2$ €."),
                ),
                no(
                    "5 €",
                    L(
                        "That is the plain mean of 0 and 10. The win is much rarer than the loss.",
                        "Das ist der einfache Mittelwert von 0 und 10. Der Gewinn ist viel seltener als der Verlust.",
                    ),
                ),
                no(
                    "10 €",
                    L(
                        "Then you could at best get your money back.",
                        "Dann könntest du bestenfalls dein Geld zurückbekommen.",
                    ),
                ),
            ),
            ask(
                L("The expected value of one roll of a die is …", "Der Erwartungswert eines Würfelwurfs ist …"),
                no(
                    "$3$",
                    L("The middle of 1 to 6 lies between 3 and 4.", "Die Mitte von 1 bis 6 liegt zwischen 3 und 4."),
                ),
                yes(
                    "$3.5$",
                    L(
                        "$\\frac{1 + 2 + 3 + 4 + 5 + 6}{6} = \\frac{21}{6}$.",
                        "$\\frac{1 + 2 + 3 + 4 + 5 + 6}{6} = \\frac{21}{6}$.",
                    ),
                ),
                no(
                    "$6$",
                    L(
                        "That is the largest value, not the average.",
                        "Das ist der größte Wert, nicht der Durchschnitt.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "$E(X) = \\sum x_i \\cdot P(X = x_i)$: each value times its probability, then add.",
                "$E(X) = \\sum x_i \\cdot P(X = x_i)$: jeder Wert mal seine Wahrscheinlichkeit, dann addieren.",
            ),
            L(
                "It is the long-run average, not a prediction for one game.",
                "Er ist der Durchschnitt auf lange Sicht, keine Vorhersage für ein Spiel.",
            ),
            L("Fair game: expected payout equals the stake.", "Faires Spiel: erwartete Auszahlung gleich Einsatz."),
        ],
    },
    "hypothesis-tests": {
        idea: L(
            "A friend claims their coin is fair. It shows heads 9 times in 10. Could be luck, but you start to doubt. A hypothesis test turns that doubt into a rule, fixed **before** you look at the data: these counts are so unlikely for a fair coin that I will not believe the claim if one of them appears. Such a rule can still be wrong, and the test says how often: that is the price you choose in advance.",
            "Eine Freundin behauptet, ihre Münze sei fair. Sie zeigt 9-mal von 10 Kopf. Das kann Zufall sein, aber du beginnst zu zweifeln. Ein Hypothesentest macht aus dem Zweifel eine Regel, die feststeht, **bevor** du die Daten ansiehst: Diese Anzahlen sind bei einer fairen Münze so unwahrscheinlich, dass ich die Behauptung nicht glaube, wenn eine davon auftritt. Auch eine solche Regel kann irren, und der Test sagt, wie oft: Diesen Preis legst du vorher fest.",
        ),
        examples: [
            ex(
                L(
                    "Coin, 10 tosses, suspicion: too many heads, $\\alpha = 5\\,\\%$",
                    "Münze, 10 Würfe, Verdacht: zu oft Kopf, $\\alpha = 5\\,\\%$",
                ),
                L("$H_0: p = 0.5$, $H_1: p > 0.5$.", "$H_0: p = 0.5$, $H_1: p > 0.5$."),
                L(
                    "$P(X \\ge 9) = \\frac{10 + 1}{1024} \\approx 0.0107$.",
                    "$P(X \\ge 9) = \\frac{10 + 1}{1024} \\approx 0.0107$.",
                ),
                L(
                    "$P(X \\ge 8) = \\frac{45 + 10 + 1}{1024} \\approx 0.0547$, more than $0.05$.",
                    "$P(X \\ge 8) = \\frac{45 + 10 + 1}{1024} \\approx 0.0547$, mehr als $0.05$.",
                ),
                L(
                    "So $K = \\{9, 10\\}$. With 9 heads the claim is rejected, with 8 it is not.",
                    "Also $K = \\{9, 10\\}$. Bei 9-mal Kopf wird die Behauptung verworfen, bei 8-mal nicht.",
                ),
            ),
        ],
        lab: {
            view: [-1, 21, -8, 60],
            axes: false,
            grid: 0,
            sliders: [
                { name: "n", label: L("trials $n$", "Versuche $n$"), min: 5, max: 20, step: 1, value: 20 },
                {
                    name: "p",
                    label: L("claimed $p_0$", "behauptetes $p_0$"),
                    min: 0.1,
                    max: 0.9,
                    step: 0.1,
                    value: 0.5,
                },
                {
                    name: "a",
                    label: L("level $\\alpha$ in %", "Niveau $\\alpha$ in %"),
                    min: 1,
                    max: 20,
                    step: 1,
                    value: 5,
                },
            ],
            scene: v => {
                const [n, p, alpha] = [v.n!, v.p!, v.a! / 100];
                const items: FigureItem[] = [seg([-0.6, 0], [20.6, 0], "ink")];
                let sum = 0;
                let edge = -1;
                let region = 0;
                const values = Array.from({ length: n + 1 }, (_, k) => choose(n, k) * p ** k * (1 - p) ** (n - k));
                // No y axis: the tallest bar fills the chart, so the shape stays readable for every n and p.
                const tallest = Math.max(...values);
                for (const [k, value] of values.entries()) {
                    sum += value;
                    const inside = sum <= alpha;
                    if (inside) {
                        edge = k;
                        region = sum;
                    }
                    items.push(rect(k - 0.4, 0, k + 0.4, (value / tallest) * 55, inside ? "coral" : "cyan"));
                    if (k % 5 === 0) items.push(txt([k, -5], String(k), "ink"));
                }
                return {
                    items,
                    readouts: [
                        {
                            label: L("rejection region", "Ablehnungsbereich"),
                            tex: edge < 0 ? "K = \\varnothing" : `K = \\{0, \\ldots, ${edge}\\}`,
                            tone: "coral",
                        },
                        {
                            label: L("probability of a type I error", "Wahrscheinlichkeit eines Fehlers 1. Art"),
                            tex: r(region, 4),
                        },
                    ],
                    note:
                        edge < 0
                            ? L(
                                  "No count is rare enough: with these settings the test can never reject.",
                                  "Keine Anzahl ist selten genug: Mit diesen Einstellungen kann der Test nie verwerfen.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "A left-tailed test. The coral bars form the rejection region. Raise $\\alpha$ and it grows, with a larger risk of rejecting a true claim. Raise $n$ and the test can tell more.",
                "Ein linksseitiger Test. Die roten Balken bilden den Ablehnungsbereich. Erhöhe $\\alpha$, und er wächst, mit größerem Risiko, eine wahre Behauptung zu verwerfen. Erhöhe $n$, und der Test kann mehr unterscheiden.",
            ),
        },
        mistakes: [
            L(
                "Taking $P(X = k)$ instead of $P(X \\le k)$. The region is judged by the probability of **all** its counts together.",
                "$P(X = k)$ statt $P(X \\le k)$ nehmen. Entscheidend ist die Wahrscheinlichkeit **aller** Anzahlen im Bereich zusammen.",
            ),
            L(
                "Reading “not rejected” as “proven true”. The data were merely not surprising enough.",
                "„Nicht verworfen“ als „bewiesen“ lesen. Die Daten waren nur nicht überraschend genug.",
            ),
            L(
                "Choosing the direction or $\\alpha$ after seeing the result. Both belong to the rule and are fixed first.",
                "Die Richtung oder $\\alpha$ erst nach dem Ergebnis wählen. Beides gehört zur Regel und steht vorher fest.",
            ),
        ],
        checks: [
            ask(
                L(
                    "A test at $\\alpha = 5\\,\\%$ has $K = \\{0, \\ldots, 3\\}$. You observe 2 hits.",
                    "Ein Test mit $\\alpha = 5\\,\\%$ hat $K = \\{0, \\ldots, 3\\}$. Du beobachtest 2 Treffer.",
                ),
                yes(L("reject $H_0$", "$H_0$ verwerfen"), L("$2$ lies in $K$.", "$2$ liegt in $K$.")),
                no(
                    L("do not reject $H_0$", "$H_0$ nicht verwerfen"),
                    L("$2$ is one of $0, 1, 2, 3$.", "$2$ gehört zu $0, 1, 2, 3$."),
                ),
            ),
            ask(
                L(
                    "What happens to the rejection region when $\\alpha$ drops from $5\\,\\%$ to $1\\,\\%$?",
                    "Was passiert mit dem Ablehnungsbereich, wenn $\\alpha$ von $5\\,\\%$ auf $1\\,\\%$ sinkt?",
                ),
                yes(
                    L("it gets smaller or stays the same", "er wird kleiner oder bleibt gleich"),
                    L(
                        "Less risk allowed, so fewer counts fit.",
                        "Weniger Risiko ist erlaubt, also passen weniger Anzahlen hinein.",
                    ),
                ),
                no(
                    L("it gets larger", "er wird größer"),
                    L(
                        "A larger region would be rejected wrongly more often.",
                        "Ein größerer Bereich würde öfter zu Unrecht verwerfen.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "$H_0$ is tested; $H_1$ says in which direction you doubt it.",
                "Getestet wird $H_0$; $H_1$ sagt, in welche Richtung du zweifelst.",
            ),
            L(
                "Rejection region: the extreme counts with probability at most $\\alpha$.",
                "Ablehnungsbereich: die äußersten Anzahlen mit höchstens der Wahrscheinlichkeit $\\alpha$.",
            ),
            L(
                "Type I: a true $H_0$ rejected. Type II: a false $H_0$ kept.",
                "1. Art: wahre $H_0$ verworfen. 2. Art: falsche $H_0$ beibehalten.",
            ),
        ],
    },

    "confidence-intervals": {
        idea: L(
            "A poll asks 1000 people and finds 32 % for a party. Ask another 1000 and you might get 30 % or 34 %. So one number alone promises too much. An honest answer gives a range: “between about 29 % and 35 %”. A confidence interval is that range, built from the sample by a rule that catches the true value most of the time. More people asked means a narrower range.",
            "Eine Umfrage befragt 1000 Menschen und findet 32 % für eine Partei. Befragt man andere 1000, kommen vielleicht 30 % oder 34 % heraus. Eine einzelne Zahl verspricht also zu viel. Eine ehrliche Antwort gibt einen Bereich an: „etwa zwischen 29 % und 35 %“. Ein Konfidenzintervall ist dieser Bereich, aus der Stichprobe nach einer Regel gebaut, die den wahren Wert meistens trifft. Mehr Befragte bedeuten einen schmaleren Bereich.",
        ),
        examples: [
            ex(
                L("$1000$ asked, $320$ for the party, $95\\,\\%$", "$1000$ Befragte, $320$ für die Partei, $95\\,\\%$"),
                L("$h = 0.32$.", "$h = 0.32$."),
                L(
                    "Under the root: $\\frac{0.32 \\cdot 0.68}{1000} = 0.0002176$.",
                    "Unter der Wurzel: $\\frac{0.32 \\cdot 0.68}{1000} = 0.0002176$.",
                ),
                L(
                    "Margin: $1.96 \\cdot \\sqrt{0.0002176} \\approx 0.029$.",
                    "Stichprobenfehler: $1.96 \\cdot \\sqrt{0.0002176} \\approx 0.029$.",
                ),
                L("Interval: $0.291 \\le p \\le 0.349$.", "Intervall: $0.291 \\le p \\le 0.349$."),
            ),
        ],
        lab: {
            view: [-0.5, 10.5, -1.5, 1.5],
            axes: false,
            grid: 0,
            sliders: [
                {
                    name: "n",
                    label: L("sample size $n$", "Stichprobenumfang $n$"),
                    min: 50,
                    max: 2000,
                    step: 50,
                    value: 200,
                },
                {
                    name: "h",
                    label: L("relative frequency $h$", "relative Häufigkeit $h$"),
                    min: 0.1,
                    max: 0.9,
                    step: 0.05,
                    value: 0.4,
                },
            ],
            scene: v => {
                const [n, h] = [v.n!, v.h!];
                const margin = 1.96 * Math.sqrt((h * (1 - h)) / n);
                // The line runs from 0 to 1, drawn ten units long.
                const items: FigureItem[] = [seg([0, 0], [10, 0], "ink")];
                for (let tick = 0; tick <= 10; tick += 1) items.push(seg([tick, -0.1], [tick, 0.1], "ink"));
                for (let tick = 0; tick <= 10; tick += 2) items.push(txt([tick, -0.5], r(tick / 10), "ink"));
                items.push(rect(10 * (h - margin), 0.2, 10 * (h + margin), 0.6, "cyan"), dot([10 * h, 0.4], "gold"));
                return {
                    items,
                    readouts: [
                        { label: L("margin of error", "Stichprobenfehler"), tex: r(margin, 3), tone: "cyan" },
                        {
                            label: L("interval", "Intervall"),
                            tex: `${r(h - margin, 3)} \\le p \\le ${r(h + margin, 3)}`,
                        },
                    ],
                };
            },
            caption: L(
                "The bar is the $95\\,\\%$ interval around $h$ on a line from $0$ to $1$. Make the sample four times as large and the bar gets half as long.",
                "Der Balken ist das $95\\,\\%$-Intervall um $h$ auf einer Strecke von $0$ bis $1$. Mach die Stichprobe viermal so groß, und der Balken wird halb so lang.",
            ),
        },
        mistakes: [
            L(
                "Using the number of hits for $h$. $h$ is the share $\\frac{k}{n}$, between $0$ and $1$.",
                "Die Anzahl der Treffer als $h$ einsetzen. $h$ ist der Anteil $\\frac{k}{n}$, zwischen $0$ und $1$.",
            ),
            L(
                "Forgetting the root, or dividing by $n$ outside it.",
                "Die Wurzel vergessen oder erst außerhalb durch $n$ teilen.",
            ),
            L(
                "Saying “$p$ lies in this interval with $95\\,\\%$ probability”. $p$ is fixed; the interval is what changes from sample to sample.",
                "Sagen „$p$ liegt mit $95\\,\\%$ Wahrscheinlichkeit in diesem Intervall“. $p$ steht fest; das Intervall ändert sich von Stichprobe zu Stichprobe.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Which sample gives the narrowest $95\\,\\%$ interval, with the same $h$?",
                    "Welche Stichprobe ergibt bei gleichem $h$ das schmalste $95\\,\\%$-Intervall?",
                ),
                yes(
                    "$n = 4000$",
                    L(
                        "The larger the sample, the smaller the margin.",
                        "Je größer die Stichprobe, desto kleiner der Fehler.",
                    ),
                ),
                no(
                    "$n = 40$",
                    L("Few answers leave much room for chance.", "Wenige Antworten lassen dem Zufall viel Raum."),
                ),
                no(
                    "$n = 400$",
                    L("Better than 40, but 4000 is better still.", "Besser als 40, aber 4000 ist noch besser."),
                ),
            ),
            ask(
                L(
                    "$h = 0.5$, $n = 100$. How large is $\\sqrt{\\frac{h(1-h)}{n}}$?",
                    "$h = 0.5$, $n = 100$. Wie groß ist $\\sqrt{\\frac{h(1-h)}{n}}$?",
                ),
                yes("$0.05$", L("$\\sqrt{0.0025} = 0.05$.", "$\\sqrt{0.0025} = 0.05$.")),
                no("$0.0025$", L("The root is still to be taken.", "Die Wurzel fehlt noch.")),
                no("$0.5$", L("Divide by $n$ under the root.", "Unter der Wurzel durch $n$ teilen.")),
            ),
        ],
        recap: [
            L(
                "Interval: $h \\pm z \\cdot \\sqrt{\\frac{h(1-h)}{n}}$, with $z = 1.96$ for $95\\,\\%$.",
                "Intervall: $h \\pm z \\cdot \\sqrt{\\frac{h(1-h)}{n}}$, mit $z = 1.96$ für $95\\,\\%$.",
            ),
            L(
                "Higher level: wider. Larger sample: narrower.",
                "Höheres Niveau: breiter. Größere Stichprobe: schmaler.",
            ),
            L(
                "The level says how often the method catches the true value.",
                "Das Niveau sagt, wie oft das Verfahren den wahren Wert trifft.",
            ),
        ],
    },
};
