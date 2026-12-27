import type { FigureItem, Guide } from "../types";
import { ask, br, dot, ex, fn, L, no, plus, r, rect, seg, txt, yes } from "./kit";

const area = (
    expr: string,
    from: number,
    to: number,
    tone: "cyan" | "gold" | "lime" | "coral" = "cyan",
): FigureItem => ({
    kind: "area",
    expr,
    from,
    to,
    tone,
});

export const CALCULUS_GUIDE: Record<string, Guide> = {
    "sequences-limits": {
        idea: L(
            "Walk halfway to the wall. Then half of what is left. Then half again. You take infinitely many steps and never touch the wall, yet it is perfectly clear **where you are heading**. That target is a limit. A sequence is just a list of numbers that goes on forever, and the question of analysis is always the same: do the numbers settle towards one value, or do they run away or jump about? Everything later, derivatives and integrals, is built from this one idea.",
            "Geh den halben Weg zur Wand. Dann die Hälfte vom Rest. Dann wieder die Hälfte. Du machst unendlich viele Schritte und berührst die Wand nie, und doch ist völlig klar, **wohin du unterwegs bist**. Dieses Ziel ist ein Grenzwert. Eine Folge ist nur eine Liste von Zahlen, die ewig weitergeht, und die Frage der Analysis ist immer dieselbe: Pendeln sich die Zahlen auf einen Wert ein, oder laufen sie davon oder springen umher? Alles Spätere, Ableitungen und Integrale, ist aus dieser einen Idee gebaut.",
        ),
        examples: [
            ex(
                L("$0.999\\ldots$ as a geometric series", "$0.999\\ldots$ als geometrische Reihe"),
                L("$0.999\\ldots = 0.9 + 0.09 + 0.009 + \\ldots$", "$0.999\\ldots = 0.9 + 0.09 + 0.009 + \\ldots$"),
                L(
                    "A geometric series with first term $a = 0.9$ and factor $q = 0.1$.",
                    "Eine geometrische Reihe mit Anfangsglied $a = 0.9$ und Faktor $q = 0.1$.",
                ),
                L(
                    "$|q| < 1$, so the sum exists: $\\frac{a}{1 - q} = \\frac{0.9}{0.9}$.",
                    "$|q| < 1$, also existiert die Summe: $\\frac{a}{1 - q} = \\frac{0.9}{0.9}$.",
                ),
                L(
                    "$= 1$. Not “almost 1”: the limit is exactly 1.",
                    "$= 1$. Nicht „fast 1“: Der Grenzwert ist genau 1.",
                ),
            ),
        ],
        lab: {
            view: [-1, 13, -10, 12],
            sliders: [{ name: "q", label: L("factor $q$", "Faktor $q$"), min: -1.2, max: 1.2, step: 0.1, value: 0.7 }],
            scene: v => {
                const q = v.q!;
                const items: FigureItem[] = [];
                for (let n = 0; n <= 12; n += 1) {
                    const value = 8 * q ** n;
                    if (Math.abs(value) <= 12) items.push(dot([n, value], "cyan"));
                    if (n > 0 && Math.abs(value) <= 12 && Math.abs(8 * q ** (n - 1)) <= 12)
                        items.push(seg([n - 1, 8 * q ** (n - 1)], [n, value], "ink", true));
                }
                const converges = Math.abs(q) < 1;
                return {
                    items,
                    readouts: [
                        { label: L("sequence", "Folge"), tex: `a_n = 8 \\cdot ${br(q)}^n` },
                        { label: "a₁₂", tex: r(8 * q ** 12, 3), tone: "cyan" },
                        {
                            label: L("sum of all terms", "Summe aller Glieder"),
                            tex: converges ? `\\frac{8}{1 - ${br(q)}} = ${r(8 / (1 - q))}` : "\\text{—}",
                            tone: "gold",
                        },
                    ],
                    note: converges
                        ? q < 0
                            ? L(
                                  "The terms jump from side to side, but the jumps shrink: limit 0.",
                                  "Die Glieder springen hin und her, aber die Sprünge schrumpfen: Grenzwert 0.",
                              )
                            : q === 0
                              ? L("After the first term everything is 0.", "Nach dem ersten Glied ist alles 0.")
                              : L(
                                    "Each term is the same fraction of the one before: limit 0.",
                                    "Jedes Glied ist derselbe Bruchteil des vorigen: Grenzwert 0.",
                                )
                        : Math.abs(q) === 1
                          ? L(
                                "Exactly on the border: the terms neither shrink nor grow. No limit 0, and no finite sum.",
                                "Genau auf der Grenze: Die Glieder schrumpfen nicht und wachsen nicht. Kein Grenzwert 0 und keine endliche Summe.",
                            )
                          : L(
                                "$|q| > 1$: the terms grow in size without bound. The sequence diverges.",
                                "$|q| > 1$: Die Beträge der Glieder wachsen über jede Grenze. Die Folge divergiert.",
                            ),
                };
            },
            caption: L(
                "The first 13 terms of a geometric sequence starting at 8. Move $q$ slowly from $0.7$ to $1.2$ and into the negative numbers. The whole behaviour depends on whether $|q|$ is below 1.",
                "Die ersten 13 Glieder einer geometrischen Folge mit Startwert 8. Schieb $q$ langsam von $0.7$ auf $1.2$ und in die negativen Zahlen. Das ganze Verhalten hängt davon ab, ob $|q|$ unter 1 liegt.",
            ),
        },
        mistakes: [
            L(
                "Off by one in $a_n = a_1 + (n - 1)d$: from the 1st to the $n$-th term there are only $n - 1$ steps.",
                "Um eins daneben bei $a_n = a_1 + (n - 1)d$: Vom 1. zum $n$-ten Glied sind es nur $n - 1$ Schritte.",
            ),
            L(
                "Reading $\\frac{\\infty}{\\infty}$ as 1. Divide by the highest power first: $\\frac{3n^2}{n^2}$ tends to 3, $\\frac{n}{n^2}$ to 0.",
                "$\\frac{\\infty}{\\infty}$ als 1 lesen. Erst durch die höchste Potenz teilen: $\\frac{3n^2}{n^2}$ strebt gegen 3, $\\frac{n}{n^2}$ gegen 0.",
            ),
            L(
                "Using the sum formula $\\frac{a}{1 - q}$ for $|q| \\ge 1$. Then the series has no finite sum at all.",
                "Die Summenformel $\\frac{a}{1 - q}$ für $|q| \\ge 1$ benutzen. Dann hat die Reihe gar keine endliche Summe.",
            ),
        ],
        checks: [
            ask(
                L("$\\lim_{n \\to \\infty} \\frac{2n + 5}{n}$?", "$\\lim_{n \\to \\infty} \\frac{2n + 5}{n}$?"),
                yes(
                    "$2$",
                    L(
                        "$2 + \\frac{5}{n}$, and $\\frac{5}{n} \\to 0$.",
                        "$2 + \\frac{5}{n}$, und $\\frac{5}{n} \\to 0$.",
                    ),
                ),
                no(
                    "$7$",
                    L(
                        "The 5 is divided by an ever larger $n$ and vanishes.",
                        "Die 5 wird durch ein immer größeres $n$ geteilt und verschwindet.",
                    ),
                ),
                no(
                    "$\\infty$",
                    L("Numerator and denominator grow equally fast.", "Zähler und Nenner wachsen gleich schnell."),
                ),
            ),
            ask(
                L("Does $a_n = (-1)^n$ converge?", "Konvergiert $a_n = (-1)^n$?"),
                no(
                    L("Yes, to 0", "Ja, gegen 0"),
                    L(
                        "0 is the middle, but the terms never get near it.",
                        "0 ist die Mitte, aber die Glieder kommen ihr nie nahe.",
                    ),
                ),
                yes(
                    L("No", "Nein"),
                    L(
                        "It jumps between 1 and −1 forever and settles nowhere.",
                        "Sie springt ewig zwischen 1 und −1 und pendelt sich nirgends ein.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Arithmetic: always $+d$. Geometric: always $\\cdot q$.",
                "Arithmetisch: immer $+d$. Geometrisch: immer $\\cdot q$.",
            ),
            L(
                "A limit is the value the terms approach as closely as you like.",
                "Ein Grenzwert ist der Wert, dem die Glieder beliebig nahe kommen.",
            ),
            L(
                "Geometric series: $\\sum a q^k = \\frac{a}{1 - q}$, only for $|q| < 1$.",
                "Geometrische Reihe: $\\sum a q^k = \\frac{a}{1 - q}$, nur für $|q| < 1$.",
            ),
        ],
    },

    "limits-continuity": {
        idea: L(
            "A limit of a function asks a slightly odd question: not “what is $f$ **at** this place?” but “what is $f$ heading for as I come **close** to it?”. Usually both answers agree, and then the function is continuous there: its graph can be drawn without lifting the pen. The interesting places are where they do not agree: a hole in the graph, a jump, or a pole where the values shoot off to infinity.",
            "Der Grenzwert einer Funktion stellt eine etwas seltsame Frage: nicht „Was ist $f$ **an** dieser Stelle?“, sondern „Worauf läuft $f$ zu, wenn ich ihr **nahe** komme?“. Meist stimmen beide Antworten überein, und dann ist die Funktion dort stetig: Ihr Graph lässt sich zeichnen, ohne den Stift abzusetzen. Spannend sind die Stellen, an denen sie nicht übereinstimmen: ein Loch im Graphen, ein Sprung oder eine Polstelle, an der die Werte ins Unendliche schießen.",
        ),
        examples: [
            ex(
                L("$\\lim_{x \\to 3} \\dfrac{x^2 - 9}{x - 3}$", "$\\lim_{x \\to 3} \\dfrac{x^2 - 9}{x - 3}$"),
                L(
                    "Putting in 3 gives $\\frac{0}{0}$: no answer yet, but a hint that a factor cancels.",
                    "Einsetzen von 3 ergibt $\\frac{0}{0}$: noch keine Antwort, aber ein Hinweis, dass sich ein Faktor kürzen lässt.",
                ),
                L(
                    "Factor the numerator: $x^2 - 9 = (x - 3)(x + 3)$.",
                    "Zähler faktorisieren: $x^2 - 9 = (x - 3)(x + 3)$.",
                ),
                L(
                    "For $x \\ne 3$ cancel: $\\frac{(x - 3)(x + 3)}{x - 3} = x + 3$.",
                    "Für $x \\ne 3$ kürzen: $\\frac{(x - 3)(x + 3)}{x - 3} = x + 3$.",
                ),
                L(
                    "Now let $x \\to 3$: the limit is 6. The graph is a line with a hole at $(3 \\mid 6)$.",
                    "Jetzt $x \\to 3$: Der Grenzwert ist 6. Der Graph ist eine Gerade mit einem Loch bei $(3 \\mid 6)$.",
                ),
            ),
        ],
        lab: {
            view: [-3, 6, -2, 8],
            points: [{ name: "P", at: [0, 0], axis: "x", snap: 0.25, label: "x" }],
            scene: (_, p) => {
                const x = p.P![0];
                const hole = x === 2;
                const items: FigureItem[] = [fn("x + 2", "cyan"), dot([2, 4], "coral", undefined, true)];
                if (!hole) items.push(seg([x, 0], [x, x + 2], "gold", true), dot([x, x + 2], "gold"));
                return {
                    items,
                    readouts: [
                        { label: L("function", "Funktion"), tex: "f(x) = \\frac{x^2 - 4}{x - 2}" },
                        {
                            label: L("value", "Wert"),
                            tex: hole
                                ? "f(2) = \\frac{0}{0}"
                                : `f(${r(x)}) = \\frac{${r(x * x - 4, 4)}}{${r(x - 2)}} = ${r(x + 2)}`,
                            tone: hole ? "coral" : "gold",
                        },
                        {
                            label: L("distance to 4", "Abstand zu 4"),
                            tex: hole ? "\\text{—}" : r(Math.abs(x - 2)),
                            tone: "lime",
                        },
                    ],
                    note: hole
                        ? L(
                              "Exactly at 2 there is no value: division by 0. The limit is still 4.",
                              "Genau bei 2 gibt es keinen Wert: Division durch 0. Der Grenzwert ist trotzdem 4.",
                          )
                        : Math.abs(x - 2) <= 0.5
                          ? L(
                                "Close to 2 the values are close to 4, from both sides.",
                                "Nahe bei 2 liegen die Werte nahe bei 4, von beiden Seiten.",
                            )
                          : undefined,
                };
            },
            caption: L(
                "The graph has a hole at $x = 2$. Drag $x$ towards 2 from the left and from the right: the values close in on 4, although the function has no value at 2 itself.",
                "Der Graph hat bei $x = 2$ ein Loch. Zieh $x$ von links und von rechts auf 2 zu: Die Werte nähern sich 4, obwohl die Funktion bei 2 selbst keinen Wert hat.",
            ),
        },
        mistakes: [
            L(
                "Concluding from $\\frac{0}{0}$ that the limit is 0, 1 or does not exist. It only says: simplify first.",
                "Aus $\\frac{0}{0}$ schließen, der Grenzwert sei 0, 1 oder existiere nicht. Es heißt nur: erst vereinfachen.",
            ),
            L(
                "Confusing hole and pole. If the factor cancels completely, it is a hole (finite limit). If the denominator still becomes 0, it is a pole.",
                "Loch und Polstelle verwechseln. Kürzt sich der Faktor vollständig, ist es ein Loch (endlicher Grenzwert). Wird der Nenner weiterhin 0, ist es eine Polstelle.",
            ),
        ],
        checks: [
            ask(
                L(
                    "$\\lim_{x \\to \\infty} \\frac{4x^2 + 1}{2x^2 - x}$?",
                    "$\\lim_{x \\to \\infty} \\frac{4x^2 + 1}{2x^2 - x}$?",
                ),
                yes(
                    "$2$",
                    L(
                        "Same degree: the ratio of the leading coefficients, $\\frac{4}{2}$.",
                        "Gleicher Grad: das Verhältnis der führenden Koeffizienten, $\\frac{4}{2}$.",
                    ),
                ),
                no(
                    "$\\infty$",
                    L(
                        "The denominator grows just as fast as the numerator.",
                        "Der Nenner wächst genauso schnell wie der Zähler.",
                    ),
                ),
                no(
                    "$0$",
                    L(
                        "That happens when the denominator has the higher degree.",
                        "Das passiert, wenn der Nenner den höheren Grad hat.",
                    ),
                ),
            ),
            ask(
                L("$f$ is continuous at $a$ when …", "$f$ ist stetig bei $a$, wenn …"),
                no(
                    L("$f(a)$ exists", "$f(a)$ existiert"),
                    L(
                        "Not enough: the value could sit apart from the rest of the graph.",
                        "Reicht nicht: Der Wert könnte abseits vom Rest des Graphen liegen.",
                    ),
                ),
                no(
                    L("the limit at $a$ exists", "der Grenzwert bei $a$ existiert"),
                    L("Not enough: there could be a hole.", "Reicht nicht: Es könnte ein Loch geben."),
                ),
                yes(
                    L("limit and value agree", "Grenzwert und Wert übereinstimmen"),
                    L("$\\lim_{x \\to a} f(x) = f(a)$.", "$\\lim_{x \\to a} f(x) = f(a)$."),
                ),
            ),
        ],
        recap: [
            L(
                "The limit asks where $f$ is heading, not what $f$ is at the place.",
                "Der Grenzwert fragt, worauf $f$ zuläuft, nicht was $f$ an der Stelle ist.",
            ),
            L(
                "$\\frac{0}{0}$: factor and cancel, then substitute.",
                "$\\frac{0}{0}$: faktorisieren und kürzen, dann einsetzen.",
            ),
            L(
                "Continuous: limit $=$ value. No hole, no jump, no pole.",
                "Stetig: Grenzwert $=$ Wert. Kein Loch, kein Sprung, keine Polstelle.",
            ),
        ],
    },

    "derivative-concept": {
        idea: L(
            "A car's speedometer shows 80 km/h. But speed is distance divided by time, and at a single instant no time passes and no distance is covered. So what does the speedometer mean? It means: over a tiny time span, the average speed is practically 80. The derivative makes this precise. Take the average rate of change over a shorter and shorter interval; the value it settles on is the **rate of change at that instant**. In the picture: the slope of the curve at one point.",
            "Der Tacho zeigt 80 km/h. Aber Geschwindigkeit ist Strecke durch Zeit, und in einem einzigen Augenblick vergeht keine Zeit und wird keine Strecke zurückgelegt. Was meint der Tacho also? Er meint: Über eine winzige Zeitspanne ist die Durchschnittsgeschwindigkeit praktisch 80. Die Ableitung macht das genau. Nimm die mittlere Änderungsrate über ein immer kürzeres Intervall; der Wert, auf den sie sich einpendelt, ist die **Änderungsrate in diesem Augenblick**. Im Bild: die Steigung der Kurve in einem Punkt.",
        ),
        examples: [
            ex(
                L(
                    "$f(x) = x^2$. Find $f'(3)$ with the difference quotient.",
                    "$f(x) = x^2$. Bestimme $f'(3)$ mit dem Differenzenquotienten.",
                ),
                L(
                    "$\\frac{f(3 + h) - f(3)}{h} = \\frac{(3 + h)^2 - 9}{h}$.",
                    "$\\frac{f(3 + h) - f(3)}{h} = \\frac{(3 + h)^2 - 9}{h}$.",
                ),
                L(
                    "Expand: $\\frac{9 + 6h + h^2 - 9}{h} = \\frac{6h + h^2}{h}$.",
                    "Ausmultiplizieren: $\\frac{9 + 6h + h^2 - 9}{h} = \\frac{6h + h^2}{h}$.",
                ),
                L("Cancel $h$ (it is not 0 yet): $6 + h$.", "$h$ kürzen (es ist noch nicht 0): $6 + h$."),
                L("Now $h \\to 0$: $f'(3) = 6$.", "Jetzt $h \\to 0$: $f'(3) = 6$."),
            ),
        ],
        lab: {
            view: [-4, 5, -2, 9],
            sliders: [{ name: "h", label: L("step $h$", "Schritt $h$"), min: 0.25, max: 3, step: 0.25, value: 2 }],
            points: [{ name: "P", at: [1, 0], axis: "x", snap: 0.5, label: "x₀" }],
            scene: (v, p) => {
                const h = v.h!;
                const x0 = p.P![0];
                const f = (x: number) => 0.5 * x * x;
                const secant = (f(x0 + h) - f(x0)) / h;
                return {
                    items: [
                        fn("0.5x^2", "cyan"),
                        fn(`${x0}*(x - (${x0})) + (${f(x0)})`, "lime", true),
                        fn(`${secant}*(x - (${x0})) + (${f(x0)})`, "gold"),
                        seg([x0, f(x0)], [x0 + h, f(x0)], "ink", true),
                        seg([x0 + h, f(x0)], [x0 + h, f(x0 + h)], "ink", true),
                        dot([x0, f(x0)], "lime"),
                        dot([x0 + h, f(x0 + h)], "gold"),
                    ],
                    readouts: [
                        {
                            label: L("secant slope", "Sekantensteigung"),
                            tex: `\\frac{${r(f(x0 + h), 3)} - ${r(f(x0), 3)}}{${r(h)}} = ${r(secant, 3)}`,
                            tone: "gold",
                        },
                        {
                            label: L("tangent slope", "Tangentensteigung"),
                            tex: `f'(${r(x0)}) = ${r(x0)}`,
                            tone: "lime",
                        },
                        { label: L("difference", "Unterschied"), tex: r(secant - x0, 3), tone: "coral" },
                    ],
                    note:
                        h <= 0.25
                            ? L("The secant is almost the tangent now.", "Die Sekante ist jetzt fast die Tangente.")
                            : undefined,
                };
            },
            caption: L(
                "The orange secant passes through two points of the curve whose x-values are $h$ apart. Make $h$ smaller: the second point slides towards the first, and the secant turns into the dashed tangent. Then move $x_0$ and watch how the tangent slope changes along the curve.",
                "Die orangefarbene Sekante geht durch zwei Punkte der Kurve, deren x-Werte den Abstand $h$ haben. Mach $h$ kleiner: Der zweite Punkt rutscht auf den ersten zu, und die Sekante dreht sich in die gestrichelte Tangente. Verschieb dann $x_0$ und beobachte, wie sich die Tangentensteigung entlang der Kurve ändert.",
            ),
        },
        mistakes: [
            L(
                "Setting $h = 0$ straight away. That gives $\\frac{0}{0}$. First simplify until the $h$ in the denominator is gone, then let $h \\to 0$.",
                "Sofort $h = 0$ einsetzen. Das ergibt $\\frac{0}{0}$. Erst vereinfachen, bis das $h$ im Nenner weg ist, dann $h \\to 0$.",
            ),
            L(
                "Confusing $f(x_0)$ and $f'(x_0)$. One is the **height** of the graph, the other its **slope**. A graph can be high up and falling.",
                "$f(x_0)$ und $f'(x_0)$ verwechseln. Das eine ist die **Höhe** des Graphen, das andere seine **Steigung**. Ein Graph kann weit oben liegen und fallen.",
            ),
        ],
        checks: [
            ask(
                L(
                    "$h(t)$ is the height of a rocket in metres after $t$ seconds. What is $h'(5)$?",
                    "$h(t)$ ist die Höhe einer Rakete in Metern nach $t$ Sekunden. Was ist $h'(5)$?",
                ),
                no(L("its height after 5 s", "ihre Höhe nach 5 s"), L("That is $h(5)$.", "Das ist $h(5)$.")),
                yes(
                    L("its speed after 5 s, in m/s", "ihre Geschwindigkeit nach 5 s, in m/s"),
                    L("Change of height per time, at that instant.", "Höhenänderung pro Zeit, in diesem Augenblick."),
                ),
                no(
                    L("its average speed in the first 5 s", "ihre Durchschnittsgeschwindigkeit in den ersten 5 s"),
                    L(
                        "That is the secant slope $\\frac{h(5) - h(0)}{5}$.",
                        "Das ist die Sekantensteigung $\\frac{h(5) - h(0)}{5}$.",
                    ),
                ),
            ),
            ask(
                L(
                    "At the highest point of a smooth hill, $f'$ is …",
                    "Am höchsten Punkt eines glatten Hügels ist $f'$ …",
                ),
                yes("$0$", L("The tangent is horizontal there.", "Die Tangente ist dort waagerecht.")),
                no(
                    L("as large as possible", "so groß wie möglich"),
                    L("$f$ is largest there, not its slope.", "Dort ist $f$ am größten, nicht seine Steigung."),
                ),
                no(
                    L("not defined", "nicht definiert"),
                    L(
                        "On a smooth hill the tangent exists; it is just flat.",
                        "Auf einem glatten Hügel gibt es die Tangente; sie ist nur flach.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Average rate of change: slope of the secant, $\\frac{f(x_0 + h) - f(x_0)}{h}$.",
                "Mittlere Änderungsrate: Steigung der Sekante, $\\frac{f(x_0 + h) - f(x_0)}{h}$.",
            ),
            L(
                "Derivative: its limit for $h \\to 0$, the slope of the tangent.",
                "Ableitung: ihr Grenzwert für $h \\to 0$, die Steigung der Tangente.",
            ),
            L(
                "$f'$ tells how fast $f$ is changing at that moment.",
                "$f'$ sagt, wie schnell sich $f$ in diesem Moment ändert.",
            ),
        ],
    },

    "derivative-rules": {
        idea: L(
            "Nobody computes derivatives with limits in everyday work. The limit was done once for each basic function, and the results are a small set of rules, like the times tables. The most important: for a power, **the exponent comes down in front and is lowered by one**. Constant factors just wait, sums are done term by term. With that you can differentiate every polynomial in seconds. It helps to keep the picture in mind: $f'$ is a new function whose height tells the slope of $f$.",
            "Niemand berechnet Ableitungen im Alltag mit Grenzwerten. Der Grenzwert wurde für jede Grundfunktion einmal ausgerechnet, und die Ergebnisse sind ein kleiner Satz Regeln, wie das Einmaleins. Die wichtigste: Bei einer Potenz **kommt der Exponent nach vorn und wird um eins kleiner**. Konstante Faktoren warten einfach, Summen werden gliedweise abgeleitet. Damit leitest du jedes Polynom in Sekunden ab. Es hilft, das Bild im Kopf zu behalten: $f'$ ist eine neue Funktion, deren Höhe die Steigung von $f$ angibt.",
        ),
        examples: [
            ex(
                L("$f(x) = 4x^3 - \\dfrac{2}{x} + 5\\sqrt{x} - 7$", "$f(x) = 4x^3 - \\dfrac{2}{x} + 5\\sqrt{x} - 7$"),
                L(
                    "Rewrite everything as powers: $4x^3 - 2x^{-1} + 5x^{1/2} - 7$.",
                    "Alles als Potenzen schreiben: $4x^3 - 2x^{-1} + 5x^{1/2} - 7$.",
                ),
                L("$4x^3 \\to 4 \\cdot 3x^2 = 12x^2$.", "$4x^3 \\to 4 \\cdot 3x^2 = 12x^2$."),
                L(
                    "$-2x^{-1} \\to -2 \\cdot (-1)x^{-2} = \\frac{2}{x^2}$.",
                    "$-2x^{-1} \\to -2 \\cdot (-1)x^{-2} = \\frac{2}{x^2}$.",
                ),
                L(
                    "$5x^{1/2} \\to 5 \\cdot \\frac{1}{2}x^{-1/2} = \\frac{5}{2\\sqrt{x}}$. The constant $-7$ gives 0.",
                    "$5x^{1/2} \\to 5 \\cdot \\frac{1}{2}x^{-1/2} = \\frac{5}{2\\sqrt{x}}$. Die Konstante $-7$ ergibt 0.",
                ),
                L(
                    "$f'(x) = 12x^2 + \\frac{2}{x^2} + \\frac{5}{2\\sqrt{x}}$.",
                    "$f'(x) = 12x^2 + \\frac{2}{x^2} + \\frac{5}{2\\sqrt{x}}$.",
                ),
            ),
        ],
        lab: {
            view: [-3, 3, -6, 6],
            sliders: [{ name: "n", label: L("exponent $n$", "Exponent $n$"), min: 1, max: 4, step: 1, value: 3 }],
            points: [{ name: "P", at: [1, 0], axis: "x", snap: 0.25, label: "x₀" }],
            scene: (v, p) => {
                const n = v.n!;
                const x0 = p.P![0];
                const y0 = x0 ** n;
                const slope = n * x0 ** (n - 1);
                const run = 0.9 / Math.hypot(1, slope);
                return {
                    items: [
                        fn(`x^${n}`, "cyan"),
                        fn(`${n}*x^${n - 1}`, "gold", true),
                        seg([x0 - run, y0 - run * slope], [x0 + run, y0 + run * slope], "lime"),
                        dot([x0, y0], "lime"),
                        seg([x0, 0], [x0, slope], "gold"),
                        dot([x0, slope], "gold"),
                    ],
                    readouts: [
                        { label: "f", tex: `f(x) = x^{${n}}`, tone: "cyan" },
                        {
                            label: "f′",
                            tex: n === 1 ? "f'(x) = 1" : `f'(x) = ${n}x^{${n - 1}}`.replace("^{1}", ""),
                            tone: "gold",
                        },
                        {
                            label: L("slope at $x_0$", "Steigung bei $x_0$"),
                            tex: `f'(${r(x0)}) = ${r(slope, 3)}`,
                            tone: "lime",
                        },
                    ],
                    note:
                        slope === 0
                            ? L(
                                  "Slope 0: the tangent is horizontal, and the dashed curve meets the x-axis here.",
                                  "Steigung 0: Die Tangente ist waagerecht, und die gestrichelte Kurve trifft hier die x-Achse.",
                              )
                            : slope < 0
                              ? L(
                                    "$f$ falls here, so $f'$ lies below the x-axis.",
                                    "$f$ fällt hier, also liegt $f'$ unter der x-Achse.",
                                )
                              : L(
                                    "$f$ rises here, so $f'$ lies above the x-axis.",
                                    "$f$ steigt hier, also liegt $f'$ über der x-Achse.",
                                ),
                };
            },
            caption: L(
                "Solid: $f(x) = x^n$. Dashed: its derivative. The short green line is the tangent at $x_0$; its slope is exactly the height of the dashed curve there (orange bar). Step through the exponents.",
                "Durchgezogen: $f(x) = x^n$. Gestrichelt: ihre Ableitung. Die kurze grüne Linie ist die Tangente bei $x_0$; ihre Steigung ist genau die Höhe der gestrichelten Kurve dort (orangefarbener Balken). Geh die Exponenten durch.",
            ),
        },
        mistakes: [
            L(
                "Keeping the constant: the derivative of 7 is 0, not 7. A constant does not change, so its rate of change is zero.",
                "Die Konstante behalten: Die Ableitung von 7 ist 0, nicht 7. Eine Konstante ändert sich nicht, also ist ihre Änderungsrate null.",
            ),
            L(
                "Changing a negative exponent the wrong way: $x^{-2}$ becomes $-2x^{-3}$. “One less” than $-2$ is $-3$, not $-1$.",
                "Einen negativen Exponenten in die falsche Richtung ändern: Aus $x^{-2}$ wird $-2x^{-3}$. „Eins weniger“ als $-2$ ist $-3$, nicht $-1$.",
            ),
            L(
                "Using the power rule on $e^x$ or $2^x$. There $x$ is the exponent, not the base: $(e^x)' = e^x$, not $x e^{x-1}$.",
                "Die Potenzregel auf $e^x$ oder $2^x$ anwenden. Dort ist $x$ der Exponent, nicht die Basis: $(e^x)' = e^x$, nicht $x e^{x-1}$.",
            ),
        ],
        checks: [
            ask(
                L("$f(x) = 5x^4$. $f'(x) = {?}$", "$f(x) = 5x^4$. $f'(x) = {?}$"),
                yes("$20x^3$", L("$5 \\cdot 4 \\cdot x^{4-1}$.", "$5 \\cdot 4 \\cdot x^{4-1}$.")),
                no(
                    "$5x^3$",
                    L("The exponent 4 comes down as a factor too.", "Der Exponent 4 kommt auch als Faktor nach vorn."),
                ),
                no("$20x^4$", L("The exponent drops by one.", "Der Exponent wird um eins kleiner.")),
            ),
            ask(
                L("$f(x) = \\cos x$. $f'(x) = {?}$", "$f(x) = \\cos x$. $f'(x) = {?}$"),
                no(
                    "$\\sin x$",
                    L(
                        "At $x = 0$ the cosine has its peak and then falls: its slope must be negative just after.",
                        "Bei $x = 0$ hat der Kosinus sein Maximum und fällt dann: Kurz danach muss die Steigung negativ sein.",
                    ),
                ),
                yes(
                    "$-\\sin x$",
                    L(
                        "Sine gives cosine, cosine gives **minus** sine.",
                        "Sinus ergibt Kosinus, Kosinus ergibt **minus** Sinus.",
                    ),
                ),
                no("$-\\cos x$", L("That is the second derivative.", "Das ist die zweite Ableitung.")),
            ),
        ],
        recap: [
            L(
                "Power rule: $(x^n)' = n x^{n-1}$, for every exponent.",
                "Potenzregel: $(x^n)' = n x^{n-1}$, für jeden Exponenten.",
            ),
            L(
                "Factors stay, sums are differentiated term by term, constants vanish.",
                "Faktoren bleiben, Summen werden gliedweise abgeleitet, Konstanten verschwinden.",
            ),
            L("Roots and fractions: write them as powers first.", "Wurzeln und Brüche: zuerst als Potenzen schreiben."),
        ],
    },

    "product-quotient-chain": {
        idea: L(
            "The simple rules fail as soon as functions are multiplied or nested, and the natural guess is wrong: the derivative of a product is **not** the product of the derivatives. Think of a rectangle whose two sides both grow. Its area gains a strip along each side: one side's growth times the other side, twice. That is the product rule. The chain rule is about gears: if $g$ turns 3 times as fast as $x$, and $f$ turns 2 times as fast as $g$, then $f$ turns 6 times as fast as $x$. Rates multiply.",
            "Die einfachen Regeln versagen, sobald Funktionen malgenommen oder ineinandergesteckt werden, und die naheliegende Vermutung ist falsch: Die Ableitung eines Produkts ist **nicht** das Produkt der Ableitungen. Denk an ein Rechteck, dessen beide Seiten wachsen. Seine Fläche gewinnt an jeder Seite einen Streifen: Wachstum der einen Seite mal die andere Seite, zweimal. Das ist die Produktregel. Die Kettenregel handelt von Zahnrädern: Dreht sich $g$ 3-mal so schnell wie $x$ und $f$ 2-mal so schnell wie $g$, dann dreht sich $f$ 6-mal so schnell wie $x$. Raten werden malgenommen.",
        ),
        examples: [
            ex(
                L("$f(x) = x^2 \\cdot \\sin x$ (product)", "$f(x) = x^2 \\cdot \\sin x$ (Produkt)"),
                L(
                    "$u = x^2$, $u' = 2x$. $v = \\sin x$, $v' = \\cos x$.",
                    "$u = x^2$, $u' = 2x$. $v = \\sin x$, $v' = \\cos x$.",
                ),
                L("$f' = u'v + uv' = 2x \\sin x + x^2 \\cos x$.", "$f' = u'v + uv' = 2x \\sin x + x^2 \\cos x$."),
            ),
            ex(
                L("$f(x) = \\sqrt{3x^2 + 1}$ (chain)", "$f(x) = \\sqrt{3x^2 + 1}$ (Kette)"),
                L(
                    "Outer: $\\sqrt{u}$ with derivative $\\frac{1}{2\\sqrt{u}}$. Inner: $u = 3x^2 + 1$ with $u' = 6x$.",
                    "Außen: $\\sqrt{u}$ mit Ableitung $\\frac{1}{2\\sqrt{u}}$. Innen: $u = 3x^2 + 1$ mit $u' = 6x$.",
                ),
                L(
                    "Outer derivative, inner left alone, times inner derivative: $\\frac{1}{2\\sqrt{3x^2 + 1}} \\cdot 6x$.",
                    "Äußere Ableitung, innen unverändert, mal innere Ableitung: $\\frac{1}{2\\sqrt{3x^2 + 1}} \\cdot 6x$.",
                ),
                L("$f'(x) = \\frac{3x}{\\sqrt{3x^2 + 1}}$.", "$f'(x) = \\frac{3x}{\\sqrt{3x^2 + 1}}$."),
            ),
        ],
        lab: {
            view: [-1, 11, -1, 9],
            axes: false,
            grid: 1,
            sliders: [
                { name: "u", label: L("side $u$", "Seite $u$"), min: 2, max: 7, step: 1, value: 5 },
                { name: "v", label: L("side $v$", "Seite $v$"), min: 2, max: 5, step: 1, value: 3 },
                {
                    name: "d",
                    label: L("growth of each side", "Zuwachs jeder Seite"),
                    min: 0.25,
                    max: 2,
                    step: 0.25,
                    value: 1.5,
                },
            ],
            scene: w => {
                const [u, v, d] = [w.u!, w.v!, w.d!];
                return {
                    items: [
                        rect(0, 0, u, v, "cyan"),
                        rect(u, 0, u + d, v, "gold"),
                        rect(0, v, u, v + d, "lime"),
                        rect(u, v, u + d, v + d, "coral"),
                        txt([u / 2, v / 2], "u · v", "cyan"),
                        txt([u / 2, -0.5], "u", "ink"),
                        txt([-0.5, v / 2], "v", "ink"),
                    ],
                    readouts: [
                        {
                            label: L("strip right", "Streifen rechts"),
                            tex: `\\Delta u \\cdot v = ${r(d * v)}`,
                            tone: "gold",
                        },
                        {
                            label: L("strip top", "Streifen oben"),
                            tex: `u \\cdot \\Delta v = ${r(d * u)}`,
                            tone: "lime",
                        },
                        {
                            label: L("corner", "Ecke"),
                            tex: `\\Delta u \\cdot \\Delta v = ${r(d * d, 4)}`,
                            tone: "coral",
                        },
                        {
                            label: L("corner's share of the gain", "Anteil der Ecke am Zuwachs"),
                            tex: `${r(((d * d) / (d * v + d * u + d * d)) * 100, 1)}\\,\\%`,
                        },
                    ],
                    note:
                        d <= 0.25
                            ? L(
                                  "For a tiny growth the corner hardly counts: what remains is $u'v + uv'$.",
                                  "Bei winzigem Zuwachs zählt die Ecke kaum noch: Übrig bleibt $u'v + uv'$.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "The area $u \\cdot v$ grows when both sides grow. The gain consists of two strips and a small corner. Make the growth smaller: the corner shrinks much faster than the strips. In the limit only the two strips are left.",
                "Die Fläche $u \\cdot v$ wächst, wenn beide Seiten wachsen. Der Zuwachs besteht aus zwei Streifen und einer kleinen Ecke. Mach den Zuwachs kleiner: Die Ecke schrumpft viel schneller als die Streifen. Im Grenzwert bleiben nur die beiden Streifen.",
            ),
        },
        mistakes: [
            L(
                "Assuming that $(u \\cdot v)' = u' \\cdot v'$. Test: $x \\cdot x = x^2$ has the derivative $2x$, but $1 \\cdot 1 = 1$.",
                "Annehmen, dass $(u \\cdot v)' = u' \\cdot v'$ gilt. Probe: $x \\cdot x = x^2$ hat die Ableitung $2x$, aber $1 \\cdot 1 = 1$.",
            ),
            L(
                "Forgetting the inner derivative: $(\\sin(3x))' = 3\\cos(3x)$, not $\\cos(3x)$.",
                "Die innere Ableitung vergessen: $(\\sin(3x))' = 3\\cos(3x)$, nicht $\\cos(3x)$.",
            ),
            L(
                "Swapping the order in the quotient rule. The numerator starts with the derivative of the **top**: $u'v - uv'$. The minus makes the order matter.",
                "Die Reihenfolge in der Quotientenregel vertauschen. Der Zähler beginnt mit der Ableitung des **Zählers**: $u'v - uv'$. Wegen des Minus zählt die Reihenfolge.",
            ),
        ],
        checks: [
            ask(
                L("Which rule for $f(x) = e^{x^2}$?", "Welche Regel für $f(x) = e^{x^2}$?"),
                yes(
                    L("chain rule", "Kettenregel"),
                    L(
                        "$x^2$ sits inside $e^u$: $f' = e^{x^2} \\cdot 2x$.",
                        "$x^2$ steckt in $e^u$: $f' = e^{x^2} \\cdot 2x$.",
                    ),
                ),
                no(
                    L("product rule", "Produktregel"),
                    L(
                        "Nothing is multiplied here; one function is inside another.",
                        "Hier wird nichts malgenommen; eine Funktion steckt in einer anderen.",
                    ),
                ),
                no(
                    L("power rule", "Potenzregel"),
                    L(
                        "The variable is in the exponent, not in the base.",
                        "Die Variable steht im Exponenten, nicht in der Basis.",
                    ),
                ),
            ),
            ask(
                L("$f(x) = (2x + 1)^5$. $f'(x) = {?}$", "$f(x) = (2x + 1)^5$. $f'(x) = {?}$"),
                no("$5(2x + 1)^4$", L("The inner derivative 2 is missing.", "Die innere Ableitung 2 fehlt.")),
                yes("$10(2x + 1)^4$", L("$5(2x + 1)^4 \\cdot 2$.", "$5(2x + 1)^4 \\cdot 2$.")),
                no(
                    "$5 \\cdot 2^4$",
                    L(
                        "The inner function stays unchanged inside the outer derivative.",
                        "Die innere Funktion bleibt in der äußeren Ableitung unverändert stehen.",
                    ),
                ),
            ),
        ],
        recap: [
            L("Product: $(uv)' = u'v + uv'$.", "Produkt: $(uv)' = u'v + uv'$."),
            L(
                "Quotient: $\\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2}$.",
                "Quotient: $\\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2}$.",
            ),
            L(
                "Chain: outer derivative (inner unchanged) times inner derivative.",
                "Kette: äußere Ableitung (innen unverändert) mal innere Ableitung.",
            ),
        ],
    },

    "tangent-lines": {
        idea: L(
            "Zoom in on any smooth curve far enough and it looks like a straight line. That line is the tangent: the best straight replacement for the curve near one point. Engineers and physicists use it all the time, because lines are easy and curves are hard. To write it down you need only two things, both of which the function gives you: a point, $(x_0 \\mid f(x_0))$, and a slope, $f'(x_0)$.",
            "Zoom nah genug an eine glatte Kurve heran, und sie sieht aus wie eine Gerade. Diese Gerade ist die Tangente: der beste gerade Ersatz für die Kurve in der Nähe eines Punktes. Ingenieure und Physiker benutzen sie ständig, weil Geraden leicht und Kurven schwer sind. Um sie aufzuschreiben, brauchst du nur zwei Dinge, die dir beide die Funktion liefert: einen Punkt, $(x_0 \\mid f(x_0))$, und eine Steigung, $f'(x_0)$.",
        ),
        examples: [
            ex(
                L("Tangent to $f(x) = x^3 - 2x$ at $x_0 = 2$", "Tangente an $f(x) = x^3 - 2x$ bei $x_0 = 2$"),
                L("Point: $f(2) = 8 - 4 = 4$, so $(2 \\mid 4)$.", "Punkt: $f(2) = 8 - 4 = 4$, also $(2 \\mid 4)$."),
                L("Slope: $f'(x) = 3x^2 - 2$, so $f'(2) = 10$.", "Steigung: $f'(x) = 3x^2 - 2$, also $f'(2) = 10$."),
                L("$t(x) = 10(x - 2) + 4 = 10x - 16$.", "$t(x) = 10(x - 2) + 4 = 10x - 16$."),
                L(
                    "Check: $t(2) = 20 - 16 = 4$. The line passes through the point.",
                    "Probe: $t(2) = 20 - 16 = 4$. Die Gerade geht durch den Punkt.",
                ),
            ),
        ],
        lab: {
            view: [-4, 4, -4, 4],
            points: [{ name: "P", at: [2, 0], axis: "x", snap: 0.5, label: "x₀" }],
            scene: (_, p) => {
                const x0 = p.P![0];
                const y0 = x0 ** 3 / 3 - x0;
                const m = x0 * x0 - 1;
                const items: FigureItem[] = [fn("x^3/3 - x", "cyan"), fn(`${m}*(x - (${x0})) + (${y0})`, "gold")];
                items.push(
                    m === 0
                        ? seg([x0, -4], [x0, 4], "coral", true)
                        : fn(`${-1 / m}*(x - (${x0})) + (${y0})`, "coral", true),
                );
                items.push(dot([x0, y0], "gold"));
                return {
                    items,
                    readouts: [
                        { label: L("point", "Punkt"), tex: `(${r(x0)} \\mid ${r(y0)})` },
                        { label: L("slope", "Steigung"), tex: `f'(${r(x0)}) = ${r(m)}`, tone: "gold" },
                        {
                            label: L("tangent", "Tangente"),
                            tex: `t(x) = ${r(m)}(x ${plus(-x0)}) ${plus(y0)}`,
                            tone: "gold",
                        },
                        {
                            label: L("normal slope", "Steigung der Normalen"),
                            tex: m === 0 ? "\\text{—}" : `-\\frac{1}{${br(m)}} = ${r(-1 / m)}`,
                            tone: "coral",
                        },
                    ],
                    note:
                        m === 0
                            ? L(
                                  "Horizontal tangent: the normal is vertical and has no slope.",
                                  "Waagerechte Tangente: Die Normale ist senkrecht und hat keine Steigung.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "Move $x_0$ along the curve $f(x) = \\frac{x^3}{3} - x$. Orange is the tangent, dashed red the normal at right angles to it. Where is the tangent horizontal?",
                "Verschieb $x_0$ entlang der Kurve $f(x) = \\frac{x^3}{3} - x$. Orange ist die Tangente, gestrichelt rot die Normale im rechten Winkel dazu. Wo ist die Tangente waagerecht?",
            ),
        },
        mistakes: [
            L(
                "Using $f'(x)$ as the slope instead of the **number** $f'(x_0)$. A tangent is a line; its slope is a number.",
                "$f'(x)$ als Steigung nehmen statt der **Zahl** $f'(x_0)$. Eine Tangente ist eine Gerade; ihre Steigung ist eine Zahl.",
            ),
            L(
                "Putting $f'(x_0)$ where $f(x_0)$ belongs. The point needs the function value, the slope needs the derivative.",
                "$f'(x_0)$ einsetzen, wo $f(x_0)$ hingehört. Der Punkt braucht den Funktionswert, die Steigung die Ableitung.",
            ),
        ],
        checks: [
            ask(
                L(
                    "$f(1) = 3$ and $f'(1) = -2$. The tangent at $x_0 = 1$ is …",
                    "$f(1) = 3$ und $f'(1) = -2$. Die Tangente bei $x_0 = 1$ ist …",
                ),
                yes(
                    "$t(x) = -2(x - 1) + 3$",
                    L("Slope $-2$ through $(1 \\mid 3)$.", "Steigung $-2$ durch $(1 \\mid 3)$."),
                ),
                no("$t(x) = 3(x - 1) - 2$", L("Value and slope are swapped.", "Wert und Steigung sind vertauscht.")),
                no(
                    "$t(x) = -2x + 3$",
                    L(
                        "That line has the height 1 at $x = 1$, not 3.",
                        "Diese Gerade hat bei $x = 1$ die Höhe 1, nicht 3.",
                    ),
                ),
            ),
            ask(
                L(
                    "The tangent has the slope 4. The normal has the slope …",
                    "Die Tangente hat die Steigung 4. Die Normale hat die Steigung …",
                ),
                no(
                    "$-4$",
                    L(
                        "That mirrors the line but is not perpendicular.",
                        "Das spiegelt die Gerade, steht aber nicht senkrecht.",
                    ),
                ),
                yes(
                    "$-\\frac{1}{4}$",
                    L(
                        "Negative reciprocal: $4 \\cdot (-\\frac{1}{4}) = -1$.",
                        "Negativer Kehrwert: $4 \\cdot (-\\frac{1}{4}) = -1$.",
                    ),
                ),
                no("$\\frac{1}{4}$", L("The sign must change too.", "Auch das Vorzeichen muss wechseln.")),
            ),
        ],
        recap: [
            L("Tangent: $t(x) = f'(x_0)(x - x_0) + f(x_0)$.", "Tangente: $t(x) = f'(x_0)(x - x_0) + f(x_0)$."),
            L("Point from $f$, slope from $f'$.", "Punkt aus $f$, Steigung aus $f'$."),
            L(
                "Normal: same point, slope $-\\frac{1}{f'(x_0)}$.",
                "Normale: derselbe Punkt, Steigung $-\\frac{1}{f'(x_0)}$.",
            ),
        ],
    },

    "curve-sketching": {
        idea: L(
            "You can understand a graph without plotting a single point, just by asking the derivatives. $f'$ tells you where the graph climbs (positive) and where it falls (negative). So a peak is where climbing turns into falling: $f'$ changes from plus to minus and is 0 in between. $f''$ tells you how the slope itself changes, that is, which way the curve bends. This is how you find the best, the worst and the inflection points of anything that can be written as a function.",
            "Einen Graphen kannst du verstehen, ohne einen einzigen Punkt zu zeichnen, nur indem du die Ableitungen befragst. $f'$ sagt dir, wo der Graph steigt (positiv) und wo er fällt (negativ). Ein Gipfel liegt also dort, wo Steigen in Fallen übergeht: $f'$ wechselt von Plus zu Minus und ist dazwischen 0. $f''$ sagt dir, wie sich die Steigung selbst ändert, also in welche Richtung sich die Kurve krümmt. So findest du das Beste, das Schlechteste und die Wendepunkte von allem, was sich als Funktion schreiben lässt.",
        ),
        examples: [
            ex(
                L("Extrema of $f(x) = x^3 - 6x^2 + 9x$", "Extrempunkte von $f(x) = x^3 - 6x^2 + 9x$"),
                L(
                    "$f'(x) = 3x^2 - 12x + 9 = 3(x - 1)(x - 3)$. Zeros: $x = 1$ and $x = 3$.",
                    "$f'(x) = 3x^2 - 12x + 9 = 3(x - 1)(x - 3)$. Nullstellen: $x = 1$ und $x = 3$.",
                ),
                L("$f''(x) = 6x - 12$.", "$f''(x) = 6x - 12$."),
                L("$f''(1) = -6 < 0$: maximum, at $f(1) = 4$.", "$f''(1) = -6 < 0$: Hochpunkt, bei $f(1) = 4$."),
                L("$f''(3) = 6 > 0$: minimum, at $f(3) = 0$.", "$f''(3) = 6 > 0$: Tiefpunkt, bei $f(3) = 0$."),
                L(
                    "Inflection: $f''(x) = 0$ at $x = 2$, between the two.",
                    "Wendestelle: $f''(x) = 0$ bei $x = 2$, zwischen den beiden.",
                ),
            ),
        ],
        lab: {
            view: [-4, 4, -6, 6],
            sliders: [{ name: "c", label: L("parameter $c$", "Parameter $c$"), min: -3, max: 3, step: 1, value: -2 }],
            scene: v => {
                const c = v.c!;
                const f = (x: number) => x ** 3 / 3 + c * x;
                const items: FigureItem[] = [
                    fn(`x^3/3 + (${c})*x`, "cyan"),
                    fn(`x^2 + (${c})`, "gold", true),
                    dot([0, 0], "grape"),
                ];
                if (c < 0) {
                    const e = Math.sqrt(-c);
                    items.push(
                        dot([-e, f(-e)], "lime", L("max", "max", "local maximum, a label in a graph")),
                        dot([e, f(e)], "coral", L("min", "min", "local minimum, a label in a graph")),
                        dot([-e, 0], "gold"),
                        dot([e, 0], "gold"),
                    );
                }
                return {
                    items,
                    readouts: [
                        { label: "f", tex: `f(x) = \\tfrac{1}{3}x^3 ${plus(c)}x`, tone: "cyan" },
                        { label: "f′", tex: `f'(x) = x^2 ${plus(c)}`, tone: "gold" },
                        {
                            label: L("zeros of $f'$", "Nullstellen von $f'$"),
                            tex: c < 0 ? `x = \\pm ${r(Math.sqrt(-c))}` : c === 0 ? "x = 0" : "\\text{—}",
                        },
                    ],
                    note:
                        c < 0
                            ? L(
                                  "$f'$ crosses the axis twice: where it goes from plus to minus there is a maximum, from minus to plus a minimum.",
                                  "$f'$ schneidet die Achse zweimal: Beim Wechsel von Plus zu Minus liegt ein Hochpunkt, von Minus zu Plus ein Tiefpunkt.",
                              )
                            : c === 0
                              ? L(
                                    "$f'(0) = 0$, but $f'$ only touches the axis and does not change sign: no extremum, a saddle point.",
                                    "$f'(0) = 0$, aber $f'$ berührt die Achse nur und wechselt das Vorzeichen nicht: kein Extremum, ein Sattelpunkt.",
                                )
                              : L(
                                    "$f'$ is positive everywhere: the graph only climbs. No extrema.",
                                    "$f'$ ist überall positiv: Der Graph steigt nur. Keine Extrema.",
                                ),
                };
            },
            caption: L(
                "Solid: $f$. Dashed: $f'$. Raise $c$ from $-3$ to $3$: the two extrema move together, merge at $c = 0$ and disappear. The purple point at the origin is the inflection point: $f'' = 0$ there. A zero of $f'$ alone is not enough; the sign must change.",
                "Durchgezogen: $f$. Gestrichelt: $f'$. Erhöhe $c$ von $-3$ auf $3$: Die beiden Extrempunkte rücken zusammen, verschmelzen bei $c = 0$ und verschwinden. Der violette Punkt im Ursprung ist der Wendepunkt: Dort ist $f'' = 0$. Eine Nullstelle von $f'$ allein reicht nicht; das Vorzeichen muss wechseln.",
            ),
        },
        mistakes: [
            L(
                "Treating $f'(x_0) = 0$ as proof of an extremum. $f(x) = x^3$ has $f'(0) = 0$ and no extremum. Check the sign change or $f''$.",
                "$f'(x_0) = 0$ als Beweis für ein Extremum nehmen. $f(x) = x^3$ hat $f'(0) = 0$ und kein Extremum. Prüfe den Vorzeichenwechsel oder $f''$.",
            ),
            L(
                "Mixing up the test: $f'' < 0$ means **maximum** (the curve bends downwards, like a frown), $f'' > 0$ means minimum.",
                "Den Test verwechseln: $f'' < 0$ heißt **Hochpunkt** (die Kurve krümmt sich nach unten, wie ein trauriger Mund), $f'' > 0$ heißt Tiefpunkt.",
            ),
            L(
                "Giving only $x$ for an extreme **point**. Put $x$ into $f$ (not $f'$) for the y-value.",
                "Bei einem Extrem**punkt** nur $x$ angeben. Setze $x$ in $f$ (nicht in $f'$) ein, um den y-Wert zu bekommen.",
            ),
        ],
        checks: [
            ask(
                L(
                    "$f'(2) = 0$ and $f''(2) = 5$. At $x = 2$ there is …",
                    "$f'(2) = 0$ und $f''(2) = 5$. Bei $x = 2$ liegt …",
                ),
                yes(
                    L("a minimum", "ein Tiefpunkt"),
                    L(
                        "Flat and bending upwards: the bottom of a valley.",
                        "Flach und nach oben gekrümmt: der Boden eines Tals.",
                    ),
                ),
                no(L("a maximum", "ein Hochpunkt"), L("That needs $f'' < 0$.", "Dafür braucht es $f'' < 0$.")),
                no(
                    L("an inflection point", "ein Wendepunkt"),
                    L("That needs $f''(2) = 0$.", "Dafür braucht es $f''(2) = 0$."),
                ),
            ),
            ask(
                L(
                    "On an interval $f'(x) < 0$ throughout. Then $f$ is …",
                    "Auf einem Intervall ist durchweg $f'(x) < 0$. Dann ist $f$ dort …",
                ),
                no(
                    L("negative", "negativ"),
                    L(
                        "The slope is negative, the values need not be.",
                        "Die Steigung ist negativ, die Werte müssen es nicht sein.",
                    ),
                ),
                yes(L("falling", "fallend"), L("Negative slope everywhere.", "Überall negative Steigung.")),
                no(
                    L("bending downwards", "rechtsgekrümmt"),
                    L("Curvature is the business of $f''$.", "Die Krümmung ist Sache von $f''$."),
                ),
            ),
        ],
        recap: [
            L("$f' > 0$: rising. $f' < 0$: falling.", "$f' > 0$: steigend. $f' < 0$: fallend."),
            L(
                "Extremum: $f' = 0$ with a sign change ($f'' < 0$ maximum, $f'' > 0$ minimum).",
                "Extremum: $f' = 0$ mit Vorzeichenwechsel ($f'' < 0$ Hochpunkt, $f'' > 0$ Tiefpunkt).",
            ),
            L(
                "Inflection point: $f'' = 0$ with a sign change of $f''$.",
                "Wendepunkt: $f'' = 0$ mit Vorzeichenwechsel von $f''$.",
            ),
        ],
    },

    optimization: {
        idea: L(
            "The largest pen with a given fence, the cheapest tin for a litre of soup, the fastest route: in real problems “the best” is almost always wanted. The method is always the same and it is surprisingly mechanical. Translate the story into **one function of one variable**, then find where its derivative is zero. The hard part is never the differentiation, it is the translation: what should become large or small, and which condition ties the variables together?",
            "Das größte Gehege bei gegebenem Zaun, die billigste Dose für einen Liter Suppe, der schnellste Weg: In echten Problemen ist fast immer „das Beste“ gesucht. Das Verfahren ist immer dasselbe und überraschend mechanisch. Übersetze die Geschichte in **eine Funktion einer Variablen** und finde dann, wo ihre Ableitung null ist. Das Schwere ist nie das Ableiten, sondern das Übersetzen: Was soll groß oder klein werden, und welche Bedingung verknüpft die Variablen?",
        ),
        examples: [
            ex(
                L(
                    "A rectangular field by a river: 60 m of fence for three sides. Largest area?",
                    "Ein rechteckiges Feld am Fluss: 60 m Zaun für drei Seiten. Größte Fläche?",
                ),
                L(
                    "Wanted: $A = x \\cdot y$ as large as possible ($x$: each of the two sides at right angles to the river, $y$: the side along it).",
                    "Gesucht: $A = x \\cdot y$ möglichst groß ($x$: jede der zwei Seiten senkrecht zum Fluss, $y$: die Seite am Fluss entlang).",
                ),
                L("Condition: $2x + y = 60$, so $y = 60 - 2x$.", "Nebenbedingung: $2x + y = 60$, also $y = 60 - 2x$."),
                L(
                    "One variable: $A(x) = x(60 - 2x) = 60x - 2x^2$.",
                    "Eine Variable: $A(x) = x(60 - 2x) = 60x - 2x^2$.",
                ),
                L(
                    "$A'(x) = 60 - 4x = 0$ gives $x = 15$, then $y = 30$.",
                    "$A'(x) = 60 - 4x = 0$ ergibt $x = 15$, dann $y = 30$.",
                ),
                L(
                    "$A = 450$ m². $A'' = -4 < 0$: really a maximum.",
                    "$A = 450$ m². $A'' = -4 < 0$: wirklich ein Maximum.",
                ),
            ),
        ],
        lab: {
            view: [-1, 21, -1, 21],
            axes: false,
            grid: 2,
            sliders: [{ name: "x", label: L("width $x$ in m", "Breite $x$ in m"), min: 1, max: 19, step: 1, value: 4 }],
            scene: v => {
                const x = v.x!;
                const y = 20 - x;
                const A = x * y;
                return {
                    items: [
                        rect(0, 0, x, y, "lime"),
                        txt([x / 2, -0.6], `x = ${x}`, "ink"),
                        txt([x + 1.6, y / 2], `y = ${y}`, "ink"),
                        fn("(20x - x^2)/5", "gold", true, [0, 20]),
                        dot([x, A / 5], "gold", "A"),
                    ],
                    readouts: [
                        { label: L("fence", "Zaun"), tex: `2 \\cdot ${x} + 2 \\cdot ${y} = 40` },
                        { label: L("area", "Fläche"), tex: `A = ${x} \\cdot ${y} = ${A}`, tone: "lime" },
                        {
                            label: L("slope of the area curve", "Steigung der Flächenkurve"),
                            tex: `A'(${x}) = 20 - 2 \\cdot ${x} = ${20 - 2 * x}`,
                            tone: "gold",
                        },
                    ],
                    note:
                        x === 10
                            ? L(
                                  "$A' = 0$: the largest area, and the rectangle is a square.",
                                  "$A' = 0$: die größte Fläche, und das Rechteck ist ein Quadrat.",
                              )
                            : x < 10
                              ? L(
                                    "$A' > 0$: making it wider still gains area.",
                                    "$A' > 0$: Breiter machen bringt noch Fläche.",
                                )
                              : L(
                                    "$A' < 0$: now each extra metre of width costs area.",
                                    "$A' < 0$: Jetzt kostet jeder weitere Meter Breite Fläche.",
                                ),
                };
            },
            caption: L(
                "40 m of fence around a rectangle. The dashed curve shows the area (scaled down to a fifth) for every width; the point marks the current one. Find the width where the curve is at its top.",
                "40 m Zaun um ein Rechteck. Die gestrichelte Kurve zeigt die Fläche (auf ein Fünftel verkleinert) für jede Breite; der Punkt markiert die aktuelle. Finde die Breite, bei der die Kurve ganz oben ist.",
            ),
        },
        mistakes: [
            L(
                "Differentiating while two variables are still in the function. Use the condition first to remove one of them.",
                "Ableiten, solange noch zwei Variablen in der Funktion stehen. Erst mit der Nebenbedingung eine davon beseitigen.",
            ),
            L(
                "Answering with $x$ when the question asks for the area, the volume or the cost. Put $x$ back in.",
                "Mit $x$ antworten, wenn nach der Fläche, dem Volumen oder den Kosten gefragt ist. $x$ wieder einsetzen.",
            ),
            L(
                "Forgetting the edges. On a limited range the best value can lie at an end, where $f'$ is not zero.",
                "Die Ränder vergessen. Auf einem begrenzten Bereich kann der beste Wert am Rand liegen, wo $f'$ nicht null ist.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Two positive numbers add up to 10. Their product is largest for …",
                    "Zwei positive Zahlen ergeben zusammen 10. Ihr Produkt ist am größten für …",
                ),
                yes(
                    "$5$; $5$",
                    L("$P(x) = x(10 - x)$, $P'(x) = 10 - 2x = 0$.", "$P(x) = x(10 - x)$, $P'(x) = 10 - 2x = 0$."),
                ),
                no(
                    "$1$; $9$",
                    L("That gives 9; $5 \\cdot 5 = 25$ is more.", "Das ergibt 9; $5 \\cdot 5 = 25$ ist mehr."),
                ),
                no("$4$; $6$", L("24 is close, but 25 is more.", "24 ist knapp, aber 25 ist mehr.")),
            ),
            ask(
                L(
                    "What is the first step in an optimisation problem?",
                    "Was ist der erste Schritt bei einer Extremwertaufgabe?",
                ),
                no(
                    L("differentiate", "ableiten"),
                    L("There is nothing to differentiate yet.", "Noch gibt es nichts abzuleiten."),
                ),
                yes(
                    L(
                        "write down what is to become largest or smallest",
                        "aufschreiben, was am größten oder kleinsten werden soll",
                    ),
                    L(
                        "Then the condition, then one variable, then the derivative.",
                        "Dann die Nebenbedingung, dann eine Variable, dann die Ableitung.",
                    ),
                ),
                no(
                    L("set the condition to zero", "die Nebenbedingung null setzen"),
                    L(
                        "The condition links the variables; the **target function** is optimised.",
                        "Die Nebenbedingung verknüpft die Variablen; optimiert wird die **Zielfunktion**.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Target function: what is to become largest or smallest.",
                "Zielfunktion: was am größten oder kleinsten werden soll.",
            ),
            L(
                "Use the condition to get a function of one variable.",
                "Mit der Nebenbedingung eine Funktion einer Variablen machen.",
            ),
            L(
                "Derivative zero, check it is the right kind of extremum, check the edges.",
                "Ableitung null setzen, Art des Extremums prüfen, Ränder prüfen.",
            ),
        ],
    },

    antiderivatives: {
        idea: L(
            "Differentiating answers: “I know the position, what is the speed?” Now turn it round: “I know the speed at every moment, where am I?” That is finding an antiderivative, differentiation run backwards. There is one catch: speed alone cannot tell you where you **started**. Two cars with the same speed profile can be 5 km apart the whole time. That unknown starting position is the constant $C$, and it is why there is never just one antiderivative.",
            "Ableiten beantwortet: „Ich kenne den Ort, wie groß ist die Geschwindigkeit?“ Jetzt andersherum: „Ich kenne die Geschwindigkeit zu jedem Zeitpunkt, wo bin ich?“ Das ist die Suche nach einer Stammfunktion, Ableiten rückwärts. Es gibt einen Haken: Die Geschwindigkeit allein verrät nicht, wo du **gestartet** bist. Zwei Autos mit demselben Geschwindigkeitsverlauf können die ganze Zeit 5 km auseinander sein. Diese unbekannte Startposition ist die Konstante $C$, und deshalb gibt es nie nur eine Stammfunktion.",
        ),
        examples: [
            ex(
                L("$f(x) = 6x^2 - 4x + 3$, with $F(1) = 5$", "$f(x) = 6x^2 - 4x + 3$, mit $F(1) = 5$"),
                L(
                    "Term by term, exponent up by one, divide by the new exponent: $6 \\cdot \\frac{x^3}{3} - 4 \\cdot \\frac{x^2}{2} + 3x$.",
                    "Gliedweise, Exponent um eins erhöhen, durch den neuen Exponenten teilen: $6 \\cdot \\frac{x^3}{3} - 4 \\cdot \\frac{x^2}{2} + 3x$.",
                ),
                L("$F(x) = 2x^3 - 2x^2 + 3x + C$.", "$F(x) = 2x^3 - 2x^2 + 3x + C$."),
                L(
                    "Use the point: $F(1) = 2 - 2 + 3 + C = 5$, so $C = 2$.",
                    "Den Punkt nutzen: $F(1) = 2 - 2 + 3 + C = 5$, also $C = 2$.",
                ),
                L(
                    "Check by differentiating: $F'(x) = 6x^2 - 4x + 3$. Correct.",
                    "Probe durch Ableiten: $F'(x) = 6x^2 - 4x + 3$. Stimmt.",
                ),
            ),
        ],
        lab: {
            view: [-4, 4, -5, 7],
            sliders: [{ name: "C", label: L("constant $C$", "Konstante $C$"), min: -3, max: 3, step: 1, value: 0 }],
            points: [{ name: "P", at: [1, 0], axis: "x", snap: 0.5, label: "x₀" }],
            scene: (v, p) => {
                const C = v.C!;
                const x0 = p.P![0];
                const y0 = 0.5 * x0 * x0 + C;
                const run = 1.1 / Math.hypot(1, x0);
                return {
                    items: [
                        fn("x", "gold", true),
                        fn(`0.5x^2 + (${C})`, "cyan"),
                        seg([x0 - run, y0 - run * x0], [x0 + run, y0 + run * x0], "lime"),
                        dot([x0, y0], "lime"),
                        dot([x0, x0], "gold"),
                    ],
                    readouts: [
                        { label: "f", tex: "f(x) = x", tone: "gold" },
                        { label: "F", tex: `F(x) = \\tfrac{1}{2}x^2 ${plus(C)}`, tone: "cyan" },
                        {
                            label: L("slope of $F$ at $x_0$", "Steigung von $F$ bei $x_0$"),
                            tex: `F'(${r(x0)}) = f(${r(x0)}) = ${r(x0)}`,
                            tone: "lime",
                        },
                    ],
                    note: L(
                        "Changing $C$ moves the whole curve up or down, but the slope at every place stays the same.",
                        "$C$ zu ändern verschiebt die ganze Kurve nach oben oder unten, aber die Steigung bleibt an jeder Stelle gleich.",
                    ),
                };
            },
            caption: L(
                "Dashed: $f(x) = x$. Solid: one of its antiderivatives. The green tangent has the slope $f(x_0)$. Change $C$: you get a different antiderivative, and the tangent stays parallel to itself.",
                "Gestrichelt: $f(x) = x$. Durchgezogen: eine ihrer Stammfunktionen. Die grüne Tangente hat die Steigung $f(x_0)$. Ändere $C$: Du bekommst eine andere Stammfunktion, und die Tangente bleibt parallel zu sich selbst.",
            ),
        },
        mistakes: [
            L(
                "Differentiating instead of integrating out of habit: the exponent goes **up**, and you **divide** by the new exponent.",
                "Aus Gewohnheit ableiten statt integrieren: Der Exponent geht **hoch**, und du **teilst** durch den neuen Exponenten.",
            ),
            L(
                "Using the power rule for $\\frac{1}{x}$: it would give $\\frac{x^0}{0}$. The antiderivative is $\\ln|x|$.",
                "Die Potenzregel auf $\\frac{1}{x}$ anwenden: Das ergäbe $\\frac{x^0}{0}$. Die Stammfunktion ist $\\ln|x|$.",
            ),
            L(
                "Sign slip with sine and cosine: $\\int \\sin x\\,dx = -\\cos x + C$. Check by differentiating.",
                "Vorzeichenfehler bei Sinus und Kosinus: $\\int \\sin x\\,dx = -\\cos x + C$. Probe durch Ableiten.",
            ),
        ],
        checks: [
            ask(
                L("An antiderivative of $f(x) = x^3$?", "Eine Stammfunktion von $f(x) = x^3$?"),
                no("$3x^2$", L("That is the derivative.", "Das ist die Ableitung.")),
                yes(
                    "$\\frac{1}{4}x^4$",
                    L(
                        "Differentiate it: $\\frac{1}{4} \\cdot 4x^3 = x^3$.",
                        "Leite sie ab: $\\frac{1}{4} \\cdot 4x^3 = x^3$.",
                    ),
                ),
                no(
                    "$x^4$",
                    L(
                        "Its derivative is $4x^3$: the factor $\\frac{1}{4}$ is missing.",
                        "Ihre Ableitung ist $4x^3$: Der Faktor $\\frac{1}{4}$ fehlt.",
                    ),
                ),
            ),
            ask(
                L(
                    "$F$ and $G$ are both antiderivatives of $f$. Then $F - G$ is …",
                    "$F$ und $G$ sind beide Stammfunktionen von $f$. Dann ist $F - G$ …",
                ),
                yes(
                    L("a constant", "eine Konstante"),
                    L(
                        "Same slope everywhere: the graphs are shifted vertically.",
                        "Überall gleiche Steigung: Die Graphen sind senkrecht verschoben.",
                    ),
                ),
                no("$0$", L("Only if they are the same antiderivative.", "Nur wenn es dieselbe Stammfunktion ist.")),
                no(
                    "$f$",
                    L(
                        "$F' - G' = f - f = 0$, so $F - G$ does not change at all.",
                        "$F' - G' = f - f = 0$, also ändert sich $F - G$ gar nicht.",
                    ),
                ),
            ),
        ],
        recap: [
            L("$F$ is an antiderivative of $f$ when $F' = f$.", "$F$ ist eine Stammfunktion von $f$, wenn $F' = f$."),
            L(
                "$\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C$ for $n \\ne -1$.",
                "$\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C$ für $n \\ne -1$.",
            ),
            L(
                "A point on the graph fixes the constant $C$. Always check by differentiating.",
                "Ein Punkt des Graphen legt die Konstante $C$ fest. Immer durch Ableiten prüfen.",
            ),
        ],
    },

    "definite-integrals": {
        idea: L(
            "A car drives at a constant 60 km/h for 2 hours: 120 km, speed times time, the area of a rectangle under the speed graph. If the speed keeps changing, the idea stays the same: the distance is the **area under the curve**. You could cut it into thin strips and add them up. The great discovery of Newton and Leibniz is that you do not have to: an antiderivative gives the area in one step, $F(b) - F(a)$. Area and slope, two problems that look unrelated, are inverse to each other.",
            "Ein Auto fährt 2 Stunden lang konstant 60 km/h: 120 km, Geschwindigkeit mal Zeit, die Fläche eines Rechtecks unter dem Geschwindigkeitsgraphen. Ändert sich die Geschwindigkeit ständig, bleibt die Idee dieselbe: Die Strecke ist die **Fläche unter der Kurve**. Man könnte sie in dünne Streifen schneiden und aufsummieren. Die große Entdeckung von Newton und Leibniz ist, dass man das nicht muss: Eine Stammfunktion liefert die Fläche in einem Schritt, $F(b) - F(a)$. Fläche und Steigung, zwei Probleme, die nichts miteinander zu tun zu haben scheinen, sind Umkehrungen voneinander.",
        ),
        examples: [
            ex(
                L(
                    "Area between $f(x) = x^2 - 4$ and the x-axis from 0 to 3",
                    "Fläche zwischen $f(x) = x^2 - 4$ und der x-Achse von 0 bis 3",
                ),
                L(
                    "Zero inside the interval: $x = 2$. Below the axis on $[0, 2]$, above on $[2, 3]$. Split there.",
                    "Nullstelle im Intervall: $x = 2$. Auf $[0, 2]$ unter der Achse, auf $[2, 3]$ darüber. Dort teilen.",
                ),
                L("$F(x) = \\frac{x^3}{3} - 4x$.", "$F(x) = \\frac{x^3}{3} - 4x$."),
                L(
                    "$\\int_0^2 = F(2) - F(0) = \\frac{8}{3} - 8 = -\\frac{16}{3}$.",
                    "$\\int_0^2 = F(2) - F(0) = \\frac{8}{3} - 8 = -\\frac{16}{3}$.",
                ),
                L(
                    "$\\int_2^3 = F(3) - F(2) = (9 - 12) - (-\\frac{16}{3}) = \\frac{7}{3}$.",
                    "$\\int_2^3 = F(3) - F(2) = (9 - 12) - (-\\frac{16}{3}) = \\frac{7}{3}$.",
                ),
                L(
                    "Area: $\\frac{16}{3} + \\frac{7}{3} = \\frac{23}{3}$. (The plain integral from 0 to 3 would give only $-3$.)",
                    "Fläche: $\\frac{16}{3} + \\frac{7}{3} = \\frac{23}{3}$. (Das einfache Integral von 0 bis 3 ergäbe nur $-3$.)",
                ),
            ),
        ],
        lab: {
            view: [-5, 5, -4, 6],
            points: [
                { name: "A", at: [-2, 0], axis: "x", snap: 0.5, tone: "cyan", label: "a" },
                { name: "B", at: [3, 0], axis: "x", snap: 0.5, tone: "gold", label: "b" },
            ],
            scene: (_, p) => {
                const a = p.A![0];
                const b = p.B![0];
                const F = (x: number) => x ** 3 / 6 - 2 * x;
                const value = F(b) - F(a);
                const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
                const items: FigureItem[] = [fn("0.5x^2 - 2", "cyan")];
                if (hi > lo) items.push(area("0.5x^2 - 2", lo, hi, "lime"));
                items.push(
                    seg([a, 0], [a, 0.5 * a * a - 2], "ink", true),
                    seg([b, 0], [b, 0.5 * b * b - 2], "ink", true),
                );
                return {
                    items,
                    readouts: [
                        { label: "F", tex: "F(x) = \\tfrac{1}{6}x^3 - 2x" },
                        {
                            label: L("integral", "Integral"),
                            tex: `\\int_{${r(a)}}^{${r(b)}} f = ${r(F(b), 3)} - ${br(F(a), 3)} = ${r(value, 3)}`,
                            tone: "lime",
                        },
                    ],
                    note:
                        a === b
                            ? L(
                                  "No width, no area: the integral is 0.",
                                  "Keine Breite, keine Fläche: Das Integral ist 0.",
                              )
                            : a > b
                              ? L(
                                    "Upper bound left of the lower one: the integral changes its sign.",
                                    "Obere Grenze links von der unteren: Das Integral wechselt sein Vorzeichen.",
                                )
                              : lo >= -2 && hi <= 2
                                ? L(
                                      "The whole area lies below the axis: the integral is negative.",
                                      "Die ganze Fläche liegt unter der Achse: Das Integral ist negativ.",
                                  )
                                : lo < 2 && hi > 2
                                  ? L(
                                        "The parts below the axis are subtracted from the parts above it.",
                                        "Die Teile unter der Achse werden von den Teilen darüber abgezogen.",
                                    )
                                  : undefined,
                };
            },
            caption: L(
                "Drag the bounds $a$ and $b$. The integral counts area above the axis as positive and below as negative. Try $a = -2$, $b = 2$, and then find bounds for which the integral is exactly 0 although there is area.",
                "Zieh die Grenzen $a$ und $b$. Das Integral zählt Fläche über der Achse positiv und darunter negativ. Probier $a = -2$, $b = 2$, und finde dann Grenzen, für die das Integral genau 0 ist, obwohl Fläche da ist.",
            ),
        },
        mistakes: [
            L(
                "Computing $F(a) - F(b)$. It is upper bound first: $F(b) - F(a)$.",
                "$F(a) - F(b)$ rechnen. Zuerst kommt die obere Grenze: $F(b) - F(a)$.",
            ),
            L(
                "Taking the integral for the area when the graph crosses the axis. Positive and negative parts cancel; split at the zeros and add the absolute values.",
                "Das Integral für die Fläche halten, wenn der Graph die Achse kreuzt. Positive und negative Teile heben sich auf; an den Nullstellen teilen und die Beträge addieren.",
            ),
            L(
                "Sign slip when $F(a)$ is negative: $F(b) - (-3)$ is $F(b) + 3$. Use brackets.",
                "Vorzeichenfehler, wenn $F(a)$ negativ ist: $F(b) - (-3)$ ist $F(b) + 3$. Klammern setzen.",
            ),
        ],
        checks: [
            ask(
                L("$\\int_0^3 2x\\,dx = {?}$", "$\\int_0^3 2x\\,dx = {?}$"),
                yes(
                    "$9$",
                    L(
                        "$F(x) = x^2$, so $9 - 0$. Also the area of a triangle: $\\frac{1}{2} \\cdot 3 \\cdot 6$.",
                        "$F(x) = x^2$, also $9 - 0$. Auch die Fläche eines Dreiecks: $\\frac{1}{2} \\cdot 3 \\cdot 6$.",
                    ),
                ),
                no(
                    "$6$",
                    L("That is $f(3)$, the height at the right end.", "Das ist $f(3)$, die Höhe am rechten Rand."),
                ),
                no(
                    "$18$",
                    L(
                        "That would be the rectangle $3 \\cdot 6$; the area is a triangle.",
                        "Das wäre das Rechteck $3 \\cdot 6$; die Fläche ist ein Dreieck.",
                    ),
                ),
            ),
            ask(
                L("$\\int_{-2}^{2} x^3\\,dx = {?}$", "$\\int_{-2}^{2} x^3\\,dx = {?}$"),
                yes(
                    "$0$",
                    L(
                        "Point symmetry: the part below the axis cancels the part above.",
                        "Punktsymmetrie: Der Teil unter der Achse hebt den darüber auf.",
                    ),
                ),
                no(
                    "$8$",
                    L(
                        "That is the area, both parts counted positive.",
                        "Das ist die Fläche, beide Teile positiv gezählt.",
                    ),
                ),
                no(
                    "$16$",
                    L(
                        "$F(2) - F(-2) = 4 - 4$, since $(-2)^4 = 16$ too.",
                        "$F(2) - F(-2) = 4 - 4$, denn auch $(-2)^4 = 16$.",
                    ),
                ),
            ),
        ],
        recap: [
            L("$\\int_a^b f(x)\\,dx = F(b) - F(a)$.", "$\\int_a^b f(x)\\,dx = F(b) - F(a)$."),
            L("Above the axis counts positive, below negative.", "Über der Achse zählt positiv, darunter negativ."),
            L(
                "Real area: split at the zeros and add the absolute values.",
                "Echter Flächeninhalt: an den Nullstellen teilen und die Beträge addieren.",
            ),
        ],
    },

    "integration-techniques": {
        idea: L(
            "Differentiating is a craft: follow the rules and you always get there. Integrating is more of an art, because there is no product or chain rule for it. What you can do is **read the differentiation rules backwards**. Substitution is the chain rule in reverse: if you spot an inner function together with its derivative, the integral collapses to a simple one. Integration by parts is the product rule in reverse: it trades one integral for another that is, with luck, easier.",
            "Ableiten ist ein Handwerk: Folge den Regeln, und du kommst immer an. Integrieren ist eher eine Kunst, denn es gibt dafür keine Produkt- oder Kettenregel. Was du tun kannst: **die Ableitungsregeln rückwärts lesen**. Substitution ist die Kettenregel rückwärts: Entdeckst du eine innere Funktion zusammen mit ihrer Ableitung, fällt das Integral zu einem einfachen zusammen. Partielle Integration ist die Produktregel rückwärts: Sie tauscht ein Integral gegen ein anderes, das mit etwas Glück leichter ist.",
        ),
        examples: [
            ex(
                L("$\\int 2x \\cos(x^2)\\,dx$ (substitution)", "$\\int 2x \\cos(x^2)\\,dx$ (Substitution)"),
                L(
                    "Inner function $u = x^2$, and its derivative $2x$ stands right next to it.",
                    "Innere Funktion $u = x^2$, und ihre Ableitung $2x$ steht direkt daneben.",
                ),
                L(
                    "$du = 2x\\,dx$, so the integral becomes $\\int \\cos u\\,du$.",
                    "$du = 2x\\,dx$, also wird das Integral zu $\\int \\cos u\\,du$.",
                ),
                L("$= \\sin u + C = \\sin(x^2) + C$.", "$= \\sin u + C = \\sin(x^2) + C$."),
                L(
                    "Check with the chain rule: $(\\sin(x^2))' = \\cos(x^2) \\cdot 2x$.",
                    "Probe mit der Kettenregel: $(\\sin(x^2))' = \\cos(x^2) \\cdot 2x$.",
                ),
            ),
            ex(
                L("$\\int x \\cos x\\,dx$ (by parts)", "$\\int x \\cos x\\,dx$ (partiell)"),
                L(
                    "Choose $u = x$ (gets simpler when differentiated) and $v' = \\cos x$.",
                    "Wähle $u = x$ (wird beim Ableiten einfacher) und $v' = \\cos x$.",
                ),
                L("Then $u' = 1$ and $v = \\sin x$.", "Dann ist $u' = 1$ und $v = \\sin x$."),
                L(
                    "$uv - \\int u'v\\,dx = x \\sin x - \\int \\sin x\\,dx$.",
                    "$uv - \\int u'v\\,dx = x \\sin x - \\int \\sin x\\,dx$.",
                ),
                L("$= x \\sin x + \\cos x + C$.", "$= x \\sin x + \\cos x + C$."),
            ),
        ],
        lab: {
            view: [-0.5, 3, -4.5, 4],
            sliders: [
                { name: "b", label: L("upper bound $b$", "obere Grenze $b$"), min: 0, max: 2.5, step: 0.1, value: 1.2 },
            ],
            scene: v => {
                const b = v.b!;
                const value = Math.sin(b * b);
                const items: FigureItem[] = [fn("2x*cos(x^2)", "cyan"), fn("sin(x^2)", "gold", true)];
                if (b > 0) items.push(area("2x*cos(x^2)", 0, b, "lime"));
                items.push(seg([b, 0], [b, value], "gold"), dot([b, value], "gold", "F(b)"));
                return {
                    items,
                    readouts: [
                        { label: L("integrand", "Integrand"), tex: "f(x) = 2x\\cos(x^2)", tone: "cyan" },
                        { label: L("by substitution", "durch Substitution"), tex: "F(x) = \\sin(x^2)", tone: "gold" },
                        {
                            label: L("area up to $b$", "Fläche bis $b$"),
                            tex: `\\int_0^{${r(b)}} f = \\sin(${r(b * b)}) = ${r(value, 3)}`,
                            tone: "lime",
                        },
                    ],
                    note:
                        value < 0
                            ? L(
                                  "More area below the axis than above so far: the total is negative.",
                                  "Bisher mehr Fläche unter der Achse als darüber: Die Bilanz ist negativ.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "The solid curve looks complicated, but substitution gives its antiderivative $\\sin(x^2)$ (dashed). Move $b$: the green area up to $b$ always equals the height of the dashed curve at $b$. Where the solid curve crosses the axis, the dashed one has a peak or a low point.",
                "Die durchgezogene Kurve sieht kompliziert aus, aber Substitution liefert ihre Stammfunktion $\\sin(x^2)$ (gestrichelt). Beweg $b$: Die grüne Fläche bis $b$ ist immer gleich der Höhe der gestrichelten Kurve bei $b$. Wo die durchgezogene Kurve die Achse kreuzt, hat die gestrichelte einen Gipfel oder ein Tal.",
            ),
        },
        mistakes: [
            L(
                "Substituting without the inner derivative being there. $\\int \\cos(x^2)\\,dx$ has no factor $2x$ and cannot be done this way.",
                "Substituieren, ohne dass die innere Ableitung dasteht. $\\int \\cos(x^2)\\,dx$ hat keinen Faktor $2x$ und geht so nicht.",
            ),
            L(
                "Forgetting to adjust a constant factor: for $\\int x e^{x^2}\\,dx$ the derivative of $x^2$ is $2x$, so a factor $\\frac{1}{2}$ appears.",
                "Einen konstanten Faktor nicht ausgleichen: Bei $\\int x e^{x^2}\\,dx$ ist die Ableitung von $x^2$ gleich $2x$, also entsteht ein Faktor $\\frac{1}{2}$.",
            ),
            L(
                "Choosing $u$ and $v'$ the wrong way round in integration by parts. If the new integral is harder than the old one, swap the roles.",
                "Bei der partiellen Integration $u$ und $v'$ falsch herum wählen. Ist das neue Integral schwerer als das alte, tausche die Rollen.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Which substitution fits $\\int 3x^2 (x^3 + 1)^4\\,dx$?",
                    "Welche Substitution passt zu $\\int 3x^2 (x^3 + 1)^4\\,dx$?",
                ),
                yes(
                    "$u = x^3 + 1$",
                    L(
                        "Its derivative $3x^2$ is the other factor: $\\int u^4\\,du$.",
                        "Ihre Ableitung $3x^2$ ist der andere Faktor: $\\int u^4\\,du$.",
                    ),
                ),
                no(
                    "$u = 3x^2$",
                    L(
                        "Then $(x^3 + 1)^4$ would not turn into anything simple.",
                        "Dann würde $(x^3 + 1)^4$ nicht zu etwas Einfachem.",
                    ),
                ),
                no(
                    "$u = x^4$",
                    L("No $x^4$ appears as an inner function.", "Es kommt kein $x^4$ als innere Funktion vor."),
                ),
            ),
            ask(
                L(
                    "For $\\int x e^x\\,dx$ by parts, which is the better choice?",
                    "Was ist bei $\\int x e^x\\,dx$ partiell die bessere Wahl?",
                ),
                yes(
                    "$u = x$, $v' = e^x$",
                    L(
                        "$u' = 1$: the $x$ disappears and $\\int e^x\\,dx$ is left.",
                        "$u' = 1$: Das $x$ verschwindet, und $\\int e^x\\,dx$ bleibt.",
                    ),
                ),
                no(
                    "$u = e^x$, $v' = x$",
                    L(
                        "Then $v = \\frac{x^2}{2}$ and the new integral is worse.",
                        "Dann ist $v = \\frac{x^2}{2}$, und das neue Integral ist schlimmer.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Substitution: inner function $u$ with its derivative next to it, then $\\int f(u)\\,du$.",
                "Substitution: innere Funktion $u$ mit ihrer Ableitung daneben, dann $\\int f(u)\\,du$.",
            ),
            L(
                "By parts: $\\int u v' = uv - \\int u' v$. Choose $u$ so that $u'$ is simpler.",
                "Partiell: $\\int u v' = uv - \\int u' v$. Wähle $u$ so, dass $u'$ einfacher ist.",
            ),
            L("Every result can be checked by differentiating.", "Jedes Ergebnis lässt sich durch Ableiten prüfen."),
        ],
    },
};
