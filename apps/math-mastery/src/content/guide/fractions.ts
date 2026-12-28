import type { FigureItem, Guide } from "../types";
import { ask, bar, dot, ex, fr, gcd, L, no, numberLine, percent, r, rect, seg, txt, yes } from "./kit";

export const FRACTIONS_GUIDE: Record<string, Guide> = {
    "fraction-basics": {
        idea: L(
            "Half a pizza, a quarter of an hour, three quarters of the way: fractions describe **parts of a whole**. The bottom number says into how many equal pieces the whole is cut, so it names the pieces (“fourths”). The top number counts how many of them you have. A fraction is not two numbers, it is one number, with a place on the number line.",
            "Eine halbe Pizza, eine Viertelstunde, drei Viertel des Weges: Brüche beschreiben **Teile eines Ganzen**. Die untere Zahl sagt, in wie viele gleiche Stücke das Ganze geschnitten wird, sie gibt den Stücken ihren Namen („Viertel“). Die obere Zahl zählt, wie viele davon du hast. Ein Bruch ist nicht zwei Zahlen, sondern eine Zahl, mit einem Platz auf der Zahlengeraden.",
        ),
        examples: [
            ex(
                L("$\\frac{2}{5}$ of $35$ €", "$\\frac{2}{5}$ von $35$ €"),
                L(
                    "The denominator 5 says: cut into 5 equal parts. $35 : 5 = 7$, so one fifth is $7$ €.",
                    "Der Nenner 5 sagt: in 5 gleiche Teile teilen. $35 : 5 = 7$, ein Fünftel sind also $7$ €.",
                ),
                L(
                    "The numerator 2 says: take 2 of them. $7 \\cdot 2 = 14$.",
                    "Der Zähler 2 sagt: nimm 2 davon. $7 \\cdot 2 = 14$.",
                ),
                L("$\\frac{2}{5}$ of $35$ € are $14$ €.", "$\\frac{2}{5}$ von $35$ € sind $14$ €."),
            ),
        ],
        lab: {
            view: [0, 12, -8, 3],
            axes: false,
            grid: 0,
            sliders: [
                {
                    name: "z",
                    label: L("numerator (pieces taken)", "Zähler (genommene Stücke)"),
                    min: 0,
                    max: 12,
                    step: 1,
                    value: 3,
                },
                {
                    name: "n",
                    label: L("denominator (pieces per whole)", "Nenner (Stücke pro Ganzes)"),
                    min: 1,
                    max: 12,
                    step: 1,
                    value: 4,
                },
            ],
            scene: v => {
                const z = v.z!;
                const n = v.n!;
                const wholes = Math.max(1, Math.ceil(z / n));
                const items: FigureItem[] = [];
                for (let whole = 0; whole < Math.min(wholes, 3); whole += 1) {
                    items.push(...bar(1, 11, 0.5 - whole * 2.6, 1.8, n, Math.max(0, Math.min(n, z - whole * n))));
                }
                const full = Math.floor(z / n);
                const rest = z % n;
                return {
                    items,
                    readouts: [
                        { label: L("fraction", "Bruch"), tex: `\\frac{${z}}{${n}}` },
                        { label: L("as a decimal", "als Dezimalzahl"), tex: r(z / n, 3) },
                        ...(z > n && rest
                            ? [{ label: L("mixed number", "gemischte Zahl"), tex: `${full}\\tfrac{${rest}}{${n}}` }]
                            : []),
                    ],
                    note:
                        z === n
                            ? L(
                                  "Numerator equals denominator: exactly one whole.",
                                  "Zähler gleich Nenner: genau ein Ganzes.",
                              )
                            : z > n
                              ? L(
                                    "More pieces than one whole has: the fraction is larger than 1.",
                                    "Mehr Stücke, als ein Ganzes hat: Der Bruch ist größer als 1.",
                                )
                              : undefined,
                };
            },
            caption: L(
                "Set the denominator first and watch the pieces shrink as it grows. Then take pieces with the numerator. What happens when the numerator passes the denominator?",
                "Stell zuerst den Nenner ein und sieh, wie die Stücke kleiner werden, wenn er wächst. Nimm dann Stücke mit dem Zähler. Was passiert, wenn der Zähler den Nenner überholt?",
            ),
        },
        mistakes: [
            L(
                "“Bigger denominator, bigger fraction”: it is the other way round. $\\frac{1}{5}$ is smaller than $\\frac{1}{2}$, because sharing among 5 gives smaller pieces than sharing between 2.",
                "„Größerer Nenner, größerer Bruch“: Es ist umgekehrt. $\\frac{1}{5}$ ist kleiner als $\\frac{1}{2}$, denn durch 5 geteilt gibt kleinere Stücke als durch 2.",
            ),
            L(
                "Cutting into unequal pieces. A fraction only makes sense when all pieces are the same size.",
                "In ungleiche Stücke teilen. Ein Bruch ergibt nur Sinn, wenn alle Stücke gleich groß sind.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Which is larger: $\\frac{3}{8}$ or $\\frac{3}{5}$?",
                    "Was ist größer: $\\frac{3}{8}$ oder $\\frac{3}{5}$?",
                ),
                no(
                    "$\\frac{3}{8}$",
                    L(
                        "Eighths are smaller pieces than fifths, and both take three of them.",
                        "Achtel sind kleinere Stücke als Fünftel, und beide nehmen drei davon.",
                    ),
                ),
                yes(
                    "$\\frac{3}{5}$",
                    L(
                        "Three larger pieces are more than three smaller ones.",
                        "Drei größere Stücke sind mehr als drei kleinere.",
                    ),
                ),
            ),
            ask(
                L("What are $\\frac{3}{4}$ of $60$ minutes?", "Wie viel sind $\\frac{3}{4}$ von $60$ Minuten?"),
                no(
                    L("15 minutes", "15 Minuten"),
                    L("That is one quarter. Take three of them.", "Das ist ein Viertel. Nimm drei davon."),
                ),
                yes(
                    L("45 minutes", "45 Minuten"),
                    L("$60 : 4 = 15$, and $15 \\cdot 3 = 45$.", "$60 : 4 = 15$, und $15 \\cdot 3 = 45$."),
                ),
                no(
                    L("80 minutes", "80 Minuten"),
                    L(
                        "That would be $60 : 3 \\cdot 4$. Divide by the denominator, multiply by the numerator.",
                        "Das wäre $60 : 3 \\cdot 4$. Durch den Nenner teilen, mit dem Zähler malnehmen.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Denominator: into how many equal parts. Numerator: how many of them.",
                "Nenner: in wie viele gleiche Teile. Zähler: wie viele davon.",
            ),
            L(
                "A fraction of an amount: divide by the denominator, multiply by the numerator.",
                "Bruchteil einer Größe: durch den Nenner teilen, mit dem Zähler malnehmen.",
            ),
            L(
                "A fraction is a division: $\\frac{3}{4} = 3 : 4$.",
                "Ein Bruch ist eine Division: $\\frac{3}{4} = 3 : 4$.",
            ),
        ],
    },

    "simplify-fractions": {
        idea: L(
            "Cut a pizza into 4 slices and eat 2, or cut it into 8 and eat 4: you ate the same amount. $\\frac{2}{4}$ and $\\frac{4}{8}$ are two names for one number. Expanding means cutting every piece into smaller ones, simplifying means gluing pieces back together. Nothing is added or taken away, which is why you always do the same to the top and the bottom.",
            "Schneide eine Pizza in 4 Stücke und iss 2, oder schneide sie in 8 und iss 4: Du hast gleich viel gegessen. $\\frac{2}{4}$ und $\\frac{4}{8}$ sind zwei Namen für dieselbe Zahl. Erweitern heißt jedes Stück feiner schneiden, Kürzen heißt Stücke wieder zusammenkleben. Nichts kommt dazu oder weg, deshalb machst du oben und unten immer dasselbe.",
        ),
        examples: [
            ex(
                L("Simplify $\\frac{36}{48}$ completely", "Kürze $\\frac{36}{48}$ vollständig"),
                L(
                    "Both are even: divide by 2. $\\frac{36}{48} = \\frac{18}{24}$.",
                    "Beide sind gerade: durch 2 teilen. $\\frac{36}{48} = \\frac{18}{24}$.",
                ),
                L(
                    "Still even: $\\frac{18}{24} = \\frac{9}{12}$.",
                    "Immer noch gerade: $\\frac{18}{24} = \\frac{9}{12}$.",
                ),
                L(
                    "Both are divisible by 3: $\\frac{9}{12} = \\frac{3}{4}$. Now only 1 divides both.",
                    "Beide sind durch 3 teilbar: $\\frac{9}{12} = \\frac{3}{4}$. Jetzt teilt nur noch die 1 beide.",
                ),
                L(
                    "Shortcut: $\\gcd(36, 48) = 12$, so one division by 12 gets there at once.",
                    "Abkürzung: $\\gcd(36, 48) = 12$, eine Division durch 12 führt sofort ans Ziel.",
                ),
            ),
        ],
        lab: {
            view: [0, 12, -5, 3],
            axes: false,
            grid: 0,
            sliders: [
                { name: "z", label: L("numerator", "Zähler"), min: 1, max: 5, step: 1, value: 2 },
                { name: "n", label: L("denominator", "Nenner"), min: 2, max: 6, step: 1, value: 3 },
                { name: "k", label: L("expand by", "erweitern mit"), min: 1, max: 6, step: 1, value: 1 },
            ],
            scene: v => {
                const n = v.n!;
                const z = Math.min(v.z!, n);
                const k = v.k!;
                return {
                    items: [...bar(1, 11, 0.5, 1.8, n, z, "cyan"), ...bar(1, 11, -3, 1.8, n * k, z * k, "lime")],
                    readouts: [
                        { label: L("top", "oben", "upper bar in the figure"), tex: `\\frac{${z}}{${n}}`, tone: "cyan" },
                        {
                            label: L("bottom", "unten", "lower bar in the figure"),
                            tex: `\\frac{${z} \\cdot ${k}}{${n} \\cdot ${k}} = \\frac{${z * k}}{${n * k}}`,
                            tone: "lime",
                        },
                        { label: L("value", "Wert"), tex: r(z / n, 3) },
                    ],
                    note: L(
                        "The coloured length never changes: only the cuts do.",
                        "Die gefärbte Länge ändert sich nie: nur die Schnitte.",
                    ),
                };
            },
            caption: L(
                "The lower bar is the upper one, expanded. Move “expand by”: every piece is cut into that many smaller ones. Read it from bottom to top and you are simplifying.",
                "Der untere Balken ist der obere, erweitert. Bewege „erweitern mit“: Jedes Stück wird in so viele kleinere geschnitten. Von unten nach oben gelesen kürzt du.",
            ),
        },
        mistakes: [
            L(
                "Adding or subtracting the same number: $\\frac{2}{3}$ is not $\\frac{2 + 1}{3 + 1} = \\frac{3}{4}$. Only multiplying or dividing both keeps the value.",
                "Dieselbe Zahl addieren oder abziehen: $\\frac{2}{3}$ ist nicht $\\frac{2 + 1}{3 + 1} = \\frac{3}{4}$. Nur Malnehmen oder Teilen von beiden erhält den Wert.",
            ),
            L(
                "Stopping early: $\\frac{6}{12} = \\frac{3}{6}$ is simplified, but not completely. $\\frac{3}{6} = \\frac{1}{2}$.",
                "Zu früh aufhören: $\\frac{6}{12} = \\frac{3}{6}$ ist gekürzt, aber nicht vollständig. $\\frac{3}{6} = \\frac{1}{2}$.",
            ),
        ],
        checks: [
            ask(
                L("Which fraction equals $\\frac{2}{3}$?", "Welcher Bruch ist gleich $\\frac{2}{3}$?"),
                no(
                    "$\\frac{4}{9}$",
                    L(
                        "Top times 2, bottom times 3: not the same factor.",
                        "Oben mal 2, unten mal 3: nicht derselbe Faktor.",
                    ),
                ),
                yes("$\\frac{10}{15}$", L("Both multiplied by 5.", "Beide mit 5 malgenommen.")),
                no(
                    "$\\frac{3}{4}$",
                    L(
                        "That adds 1 to both, which changes the value.",
                        "Da wurde zu beiden 1 addiert, das ändert den Wert.",
                    ),
                ),
            ),
            ask(
                L("$\\frac{15}{35}$ simplified completely is …", "$\\frac{15}{35}$ vollständig gekürzt ist …"),
                yes("$\\frac{3}{7}$", L("Both divided by their gcd 5.", "Beide durch ihren ggT 5 geteilt.")),
                no("$\\frac{5}{7}$", L("$15 : 5 = 3$, not 5.", "$15 : 5 = 3$, nicht 5.")),
                no(
                    "$\\frac{1}{2}$",
                    L(
                        "$\\frac{15}{35}$ is less than a half: $2 \\cdot 15 = 30 < 35$.",
                        "$\\frac{15}{35}$ ist weniger als die Hälfte: $2 \\cdot 15 = 30 < 35$.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Expanding: multiply numerator and denominator by the same number.",
                "Erweitern: Zähler und Nenner mit derselben Zahl malnehmen.",
            ),
            L(
                "Simplifying: divide both by a common divisor. Dividing by the gcd finishes in one step.",
                "Kürzen: beide durch einen gemeinsamen Teiler teilen. Mit dem ggT bist du in einem Schritt fertig.",
            ),
            L("The value never changes, only the name.", "Der Wert ändert sich nie, nur der Name."),
        ],
    },

    "add-fractions": {
        idea: L(
            "You cannot add 2 apples and 3 pears and call it 5 of anything. It is the same with fractions: thirds and quarters are pieces of different size. First both must be cut into pieces of the **same** size, a common denominator. After that, adding is just counting pieces.",
            "2 Äpfel und 3 Birnen kann man nicht zu 5 von irgendetwas addieren. Bei Brüchen ist es genauso: Drittel und Viertel sind verschieden große Stücke. Erst müssen beide in **gleich** große Stücke geschnitten werden, einen gemeinsamen Nenner. Danach ist Addieren nur noch Stücke zählen.",
        ),
        examples: [
            ex(
                L("$\\frac{5}{6} - \\frac{3}{8}$", "$\\frac{5}{6} - \\frac{3}{8}$"),
                L("Common denominator: the lcm of 6 and 8 is $24$.", "Hauptnenner: Das kgV von 6 und 8 ist $24$."),
                L(
                    "Expand: $\\frac{5}{6} = \\frac{20}{24}$ (times 4) and $\\frac{3}{8} = \\frac{9}{24}$ (times 3).",
                    "Erweitern: $\\frac{5}{6} = \\frac{20}{24}$ (mal 4) und $\\frac{3}{8} = \\frac{9}{24}$ (mal 3).",
                ),
                L(
                    "Subtract the numerators, keep the denominator: $\\frac{20 - 9}{24} = \\frac{11}{24}$.",
                    "Zähler abziehen, Nenner behalten: $\\frac{20 - 9}{24} = \\frac{11}{24}$.",
                ),
                L(
                    "11 and 24 have no common divisor except 1: the result is fully simplified.",
                    "11 und 24 haben außer 1 keinen gemeinsamen Teiler: Das Ergebnis ist vollständig gekürzt.",
                ),
            ),
        ],
        lab: {
            view: [0, 12, -9, 3],
            axes: false,
            grid: 0,
            sliders: [
                {
                    name: "b",
                    label: L("first fraction: 1 over", "erster Bruch: 1 durch"),
                    min: 2,
                    max: 6,
                    step: 1,
                    value: 2,
                },
                {
                    name: "d",
                    label: L("second fraction: 1 over", "zweiter Bruch: 1 durch"),
                    min: 2,
                    max: 6,
                    step: 1,
                    value: 3,
                },
            ],
            scene: v => {
                const b = v.b!;
                const d = v.d!;
                const lcm = (b * d) / gcd(b, d);
                const [p, q] = [lcm / b, lcm / d];
                return {
                    items: [
                        ...bar(1, 11, 0.8, 1.5, b, 1, "cyan"),
                        ...bar(1, 11, -1.6, 1.5, d, 1, "gold"),
                        ...bar(1, 11, -4.6, 1.5, lcm, p, "cyan"),
                        ...bar(1 + (10 * p) / lcm, 11, -4.6, 1.5, lcm - p, q, "gold"),
                    ],
                    readouts: [
                        { label: L("common denominator", "Hauptnenner"), tex: String(lcm) },
                        {
                            label: L("expanded", "erweitert", "fraction with a larger denominator"),
                            tex: `\\frac{${p}}{${lcm}} + \\frac{${q}}{${lcm}}`,
                        },
                        {
                            label: L("sum", "Summe"),
                            tex: `\\frac{1}{${b}} + \\frac{1}{${d}} = ${fr(p + q, lcm)}`,
                            tone: "lime",
                        },
                    ],
                };
            },
            caption: L(
                "The top two bars are the fractions. In the bottom bar both are cut into the same small pieces and laid end to end. How many small pieces does each fraction become?",
                "Die oberen zwei Balken sind die Brüche. Im unteren Balken sind beide in gleiche kleine Stücke geschnitten und aneinandergelegt. Zu wie vielen kleinen Stücken wird jeder Bruch?",
            ),
        },
        mistakes: [
            L(
                "Adding top and bottom: $\\frac{1}{2} + \\frac{1}{3}$ is not $\\frac{2}{5}$. $\\frac{2}{5}$ is even smaller than $\\frac{1}{2}$ alone, so it cannot be the sum.",
                "Oben und unten addieren: $\\frac{1}{2} + \\frac{1}{3}$ ist nicht $\\frac{2}{5}$. $\\frac{2}{5}$ ist sogar kleiner als $\\frac{1}{2}$ allein, kann also nicht die Summe sein.",
            ),
            L(
                "Expanding only the denominator: when $\\frac{3}{4}$ becomes twelfths, the numerator must be multiplied by 3 as well: $\\frac{9}{12}$, not $\\frac{3}{12}$.",
                "Nur den Nenner erweitern: Wird $\\frac{3}{4}$ zu Zwölfteln, muss auch der Zähler mit 3 malgenommen werden: $\\frac{9}{12}$, nicht $\\frac{3}{12}$.",
            ),
        ],
        checks: [
            ask(
                L(
                    "What is a good common denominator for $\\frac{1}{4} + \\frac{1}{6}$?",
                    "Was ist ein guter Hauptnenner für $\\frac{1}{4} + \\frac{1}{6}$?",
                ),
                no(
                    "$10$",
                    L(
                        "10 is $4 + 6$. It is in neither times table.",
                        "10 ist $4 + 6$. Es steht in keiner der beiden Reihen.",
                    ),
                ),
                yes(
                    "$12$",
                    L(
                        "The lcm of 4 and 6: the smallest number both divide.",
                        "Das kgV von 4 und 6: die kleinste Zahl, die beide teilen.",
                    ),
                ),
                no(
                    "$2$",
                    L(
                        "2 is the gcd. The denominator has to be a multiple of both.",
                        "2 ist der ggT. Der Nenner muss ein Vielfaches von beiden sein.",
                    ),
                ),
            ),
            ask(
                L("$\\frac{3}{10} + \\frac{2}{5} = {?}$", "$\\frac{3}{10} + \\frac{2}{5} = {?}$"),
                no(
                    "$\\frac{5}{15}$",
                    L(
                        "Top plus top and bottom plus bottom is not how fractions add.",
                        "Oben plus oben und unten plus unten ist keine Bruchaddition.",
                    ),
                ),
                yes(
                    "$\\frac{7}{10}$",
                    L(
                        "$\\frac{2}{5} = \\frac{4}{10}$, and $3 + 4 = 7$ tenths.",
                        "$\\frac{2}{5} = \\frac{4}{10}$, und $3 + 4 = 7$ Zehntel.",
                    ),
                ),
                no(
                    "$\\frac{5}{10}$",
                    L(
                        "$\\frac{2}{5}$ must be expanded first: it is $\\frac{4}{10}$.",
                        "$\\frac{2}{5}$ muss erst erweitert werden: Es sind $\\frac{4}{10}$.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Same denominators: add the numerators, keep the denominator.",
                "Gleiche Nenner: Zähler addieren, Nenner behalten.",
            ),
            L(
                "Different denominators: expand both to the lcm first.",
                "Verschiedene Nenner: zuerst beide auf das kgV erweitern.",
            ),
            L("Denominators are never added. Simplify at the end.", "Nenner werden nie addiert. Am Ende kürzen."),
        ],
    },

    "multiply-fractions": {
        idea: L(
            "“Half of three quarters”: the word **of** is a multiplication. Multiplying by a fraction takes a part of something, so the result can be smaller than what you started with. Dividing asks the opposite question, “how often does it fit?”: $3 : \\frac{1}{2}$ asks how many halves fit into 3, and that is 6. That is why dividing by a fraction can make a number larger.",
            "„Die Hälfte von drei Vierteln“: Das Wort **von** ist eine Multiplikation. Mit einem Bruch malnehmen nimmt einen Teil von etwas, das Ergebnis kann also kleiner sein als der Anfang. Dividieren stellt die umgekehrte Frage, „wie oft passt es hinein?“: $3 : \\frac{1}{2}$ fragt, wie viele Halbe in 3 passen, und das sind 6. Deshalb kann Teilen durch einen Bruch eine Zahl größer machen.",
        ),
        examples: [
            ex(
                L("$\\frac{6}{7} \\cdot \\frac{14}{15}$", "$\\frac{6}{7} \\cdot \\frac{14}{15}$"),
                L(
                    "Simplify crosswise before multiplying: 6 and 15 share the 3, 14 and 7 share the 7.",
                    "Vor dem Malnehmen über Kreuz kürzen: 6 und 15 haben die 3 gemeinsam, 14 und 7 die 7.",
                ),
                L(
                    "$\\frac{6}{7} \\cdot \\frac{14}{15} = \\frac{2}{1} \\cdot \\frac{2}{5}$.",
                    "$\\frac{6}{7} \\cdot \\frac{14}{15} = \\frac{2}{1} \\cdot \\frac{2}{5}$.",
                ),
                L(
                    "Top times top, bottom times bottom: $\\frac{4}{5}$.",
                    "Oben mal oben, unten mal unten: $\\frac{4}{5}$.",
                ),
            ),
            ex(
                L("$\\frac{3}{4} : \\frac{9}{8}$", "$\\frac{3}{4} : \\frac{9}{8}$"),
                L(
                    "Dividing is multiplying by the reciprocal: $\\frac{3}{4} \\cdot \\frac{8}{9}$.",
                    "Teilen heißt mit dem Kehrwert malnehmen: $\\frac{3}{4} \\cdot \\frac{8}{9}$.",
                ),
                L(
                    "Simplify crosswise: 3 with 9, 8 with 4: $\\frac{1}{1} \\cdot \\frac{2}{3}$.",
                    "Über Kreuz kürzen: 3 mit 9, 8 mit 4: $\\frac{1}{1} \\cdot \\frac{2}{3}$.",
                ),
                L("Result: $\\frac{2}{3}$.", "Ergebnis: $\\frac{2}{3}$."),
            ),
        ],
        lab: {
            view: [-1, 11, -1, 11],
            axes: false,
            grid: 0,
            sliders: [
                { name: "a", label: L("width: numerator", "Breite: Zähler"), min: 1, max: 6, step: 1, value: 2 },
                { name: "b", label: L("width: denominator", "Breite: Nenner"), min: 2, max: 6, step: 1, value: 3 },
                { name: "c", label: L("height: numerator", "Höhe: Zähler"), min: 1, max: 6, step: 1, value: 1 },
                { name: "d", label: L("height: denominator", "Höhe: Nenner"), min: 2, max: 6, step: 1, value: 2 },
            ],
            scene: v => {
                const b = v.b!;
                const d = v.d!;
                const a = Math.min(v.a!, b);
                const c = Math.min(v.c!, d);
                const items: FigureItem[] = [rect(0, 0, (10 * a) / b, (10 * c) / d, "lime")];
                for (let i = 0; i <= b; i += 1) items.push(seg([(10 * i) / b, 0], [(10 * i) / b, 10], "ink"));
                for (let j = 0; j <= d; j += 1) items.push(seg([0, (10 * j) / d], [10, (10 * j) / d], "ink"));
                return {
                    items,
                    readouts: [
                        {
                            label: L("product", "Produkt"),
                            tex: `\\frac{${a}}{${b}} \\cdot \\frac{${c}}{${d}} = \\frac{${a * c}}{${b * d}}`,
                            tone: "lime",
                        },
                        { label: L("simplified", "gekürzt"), tex: fr(a * c, b * d) },
                        { label: L("small boxes", "Kästchen"), tex: `${a * c} \\text{ / } ${b * d}` },
                    ],
                };
            },
            caption: L(
                "The big square is one whole. It is cut into columns (first denominator) and rows (second denominator). The green part is the product: count its boxes and all boxes.",
                "Das große Quadrat ist ein Ganzes. Es ist in Spalten (erster Nenner) und Zeilen (zweiter Nenner) geschnitten. Der grüne Teil ist das Produkt: Zähle seine Kästchen und alle Kästchen.",
            ),
        },
        mistakes: [
            L(
                "Looking for a common denominator when multiplying. That is only needed for plus and minus. For times: top times top, bottom times bottom.",
                "Beim Malnehmen einen Hauptnenner suchen. Den braucht man nur bei plus und minus. Bei mal: oben mal oben, unten mal unten.",
            ),
            L(
                "Flipping the wrong fraction when dividing: only the **second** one (the divisor) is turned over. $\\frac{2}{3} : \\frac{4}{5} = \\frac{2}{3} \\cdot \\frac{5}{4}$.",
                "Beim Teilen den falschen Bruch umdrehen: Nur der **zweite** (der Teiler) wird umgedreht. $\\frac{2}{3} : \\frac{4}{5} = \\frac{2}{3} \\cdot \\frac{5}{4}$.",
            ),
        ],
        checks: [
            ask(
                L("$\\frac{2}{3} \\cdot \\frac{3}{4} = {?}$", "$\\frac{2}{3} \\cdot \\frac{3}{4} = {?}$"),
                yes(
                    "$\\frac{1}{2}$",
                    L(
                        "$\\frac{6}{12}$, simplified. Or cancel the 3s first.",
                        "$\\frac{6}{12}$, gekürzt. Oder gleich die 3 kürzen.",
                    ),
                ),
                no(
                    "$\\frac{5}{7}$",
                    L(
                        "That adds tops and bottoms. Multiply them instead.",
                        "Das addiert oben und unten. Hier wird malgenommen.",
                    ),
                ),
                no(
                    "$\\frac{8}{9}$",
                    L(
                        "That is the division $\\frac{2}{3} : \\frac{3}{4}$.",
                        "Das ist die Division $\\frac{2}{3} : \\frac{3}{4}$.",
                    ),
                ),
            ),
            ask(
                L("$4 : \\frac{1}{3}$ is …", "$4 : \\frac{1}{3}$ ist …"),
                no(
                    "$\\frac{4}{3}$",
                    L(
                        "That is $4 \\cdot \\frac{1}{3}$. How many thirds fit into 4 wholes?",
                        "Das ist $4 \\cdot \\frac{1}{3}$. Wie viele Drittel passen in 4 Ganze?",
                    ),
                ),
                yes(
                    "$12$",
                    L(
                        "Three thirds per whole, four wholes: $4 \\cdot 3 = 12$.",
                        "Drei Drittel pro Ganzes, vier Ganze: $4 \\cdot 3 = 12$.",
                    ),
                ),
                no(
                    "$\\frac{1}{12}$",
                    L(
                        "The result must be larger than 4: a third fits in many times.",
                        "Das Ergebnis muss größer als 4 sein: Ein Drittel passt oft hinein.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Multiply: numerator times numerator, denominator times denominator.",
                "Multiplizieren: Zähler mal Zähler, Nenner mal Nenner.",
            ),
            L(
                "Divide: multiply by the reciprocal of the second fraction.",
                "Dividieren: mit dem Kehrwert des zweiten Bruchs malnehmen.",
            ),
            L(
                "Simplify crosswise before you multiply: the numbers stay small.",
                "Vor dem Malnehmen über Kreuz kürzen: Die Zahlen bleiben klein.",
            ),
        ],
    },

    decimals: {
        idea: L(
            "$0.75$ and $\\frac{3}{4}$ are the same number in two spellings. Decimals simply continue the place value system to the right of the point: tenths, hundredths, thousandths. They are easy to compare and to put into a calculator; fractions are exact and easy to multiply. Being able to switch between the two is the actual skill.",
            "$0.75$ und $\\frac{3}{4}$ sind dieselbe Zahl in zwei Schreibweisen. Dezimalzahlen setzen das Stellenwertsystem einfach rechts vom Komma fort: Zehntel, Hundertstel, Tausendstel. Sie lassen sich leicht vergleichen und in den Taschenrechner tippen; Brüche sind exakt und leicht malzunehmen. Zwischen beiden wechseln zu können ist die eigentliche Fähigkeit.",
        ),
        examples: [
            ex(
                L("$\\frac{7}{20}$ as a decimal", "$\\frac{7}{20}$ als Dezimalzahl"),
                L(
                    "Look for a denominator of 10, 100 or 1000: $20 \\cdot 5 = 100$.",
                    "Suche einen Nenner 10, 100 oder 1000: $20 \\cdot 5 = 100$.",
                ),
                L(
                    "Expand by 5: $\\frac{7}{20} = \\frac{35}{100}$.",
                    "Mit 5 erweitern: $\\frac{7}{20} = \\frac{35}{100}$.",
                ),
                L("35 hundredths: $0.35$.", "35 Hundertstel: $0.35$."),
            ),
            ex(
                L("$0.6 \\cdot 0.15$", "$0.6 \\cdot 0.15$"),
                L("Calculate without the points: $6 \\cdot 15 = 90$.", "Ohne Komma rechnen: $6 \\cdot 15 = 90$."),
                L(
                    "Count the decimal places of both factors: $1 + 2 = 3$.",
                    "Nachkommastellen beider Faktoren zählen: $1 + 2 = 3$.",
                ),
                L(
                    "Give the result three decimal places: $0.090 = 0.09$.",
                    "Dem Ergebnis drei Nachkommastellen geben: $0.090 = 0.09$.",
                ),
            ),
        ],
        lab: {
            view: [0, 2, -0.45, 0.45],
            axes: false,
            grid: 0,
            points: [{ name: "P", at: [0.75, 0], axis: "x", snap: 0.05, label: "" }],
            scene: (_, p) => {
                const value = p.P![0];
                const twentieths = Math.round(value * 20);
                return {
                    items: [
                        ...numberLine(0, 2, 0.1, 5),
                        rect(0, -0.05, value, 0.05, "cyan"),
                        txt([value, 0.24], r(value), "gold"),
                    ],
                    readouts: [
                        { label: L("decimal", "Dezimalzahl"), tex: r(value), tone: "gold" },
                        {
                            label: L("fraction", "Bruch"),
                            tex: `\\frac{${Math.round(value * 100)}}{100} = ${fr(twentieths, 20)}`,
                        },
                        { label: L("percent", "Prozent"), tex: `${Math.round(value * 100)}\\,\\%` },
                    ],
                };
            },
            caption: L(
                "Drag the point. Each small tick is one tenth. The same position has three names: a decimal, a fraction and a percentage.",
                "Zieh den Punkt. Jeder kleine Strich ist ein Zehntel. Dieselbe Stelle hat drei Namen: eine Dezimalzahl, einen Bruch und eine Prozentzahl.",
            ),
        },
        mistakes: [
            L(
                "“More digits, larger number”: $0.35$ is smaller than $0.4$. Fill up with zeros to compare: $0.35 < 0.40$.",
                "„Mehr Ziffern, größere Zahl“: $0.35$ ist kleiner als $0.4$. Zum Vergleichen mit Nullen auffüllen: $0.35 < 0.40$.",
            ),
            L(
                "Reading $0.5$ as $\\frac{1}{5}$. The first place after the point is tenths: $0.5 = \\frac{5}{10} = \\frac{1}{2}$, and $\\frac{1}{5} = 0.2$.",
                "$0.5$ als $\\frac{1}{5}$ lesen. Die erste Stelle nach dem Komma sind Zehntel: $0.5 = \\frac{5}{10} = \\frac{1}{2}$, und $\\frac{1}{5} = 0.2$.",
            ),
        ],
        checks: [
            ask(
                L("Which is the largest?", "Welche Zahl ist am größten?"),
                no(
                    "$0.309$",
                    L(
                        "Compare place by place: 3 tenths, then 0 hundredths.",
                        "Stelle für Stelle vergleichen: 3 Zehntel, dann 0 Hundertstel.",
                    ),
                ),
                yes(
                    "$0.32$",
                    L(
                        "3 tenths like the others, but 2 hundredths beat 0 and 1.",
                        "3 Zehntel wie die anderen, aber 2 Hundertstel schlagen 0 und 1.",
                    ),
                ),
                no("$0.3199$", L("Many digits, but only 1 hundredth.", "Viele Ziffern, aber nur 1 Hundertstel.")),
            ),
            ask(
                L("$0.125$ as a fraction is …", "$0.125$ als Bruch ist …"),
                no(
                    "$\\frac{1}{125}$",
                    L(
                        "The digits go on top: $\\frac{125}{1000}$.",
                        "Die Ziffern gehören nach oben: $\\frac{125}{1000}$.",
                    ),
                ),
                yes(
                    "$\\frac{1}{8}$",
                    L("$\\frac{125}{1000}$, simplified by 125.", "$\\frac{125}{1000}$, mit 125 gekürzt."),
                ),
                no(
                    "$\\frac{1}{4}$",
                    L("$\\frac{1}{4} = 0.25$, twice as much.", "$\\frac{1}{4} = 0.25$, doppelt so viel."),
                ),
            ),
        ],
        recap: [
            L(
                "After the point: tenths, hundredths, thousandths.",
                "Nach dem Komma: Zehntel, Hundertstel, Tausendstel.",
            ),
            L(
                "Fraction to decimal: divide, or expand to a denominator of 10, 100, 1000.",
                "Bruch zu Dezimalzahl: dividieren, oder auf den Nenner 10, 100, 1000 erweitern.",
            ),
            L(
                "Multiplying decimals: multiply without points, then count the decimal places of both factors.",
                "Dezimalzahlen malnehmen: ohne Komma rechnen, dann die Nachkommastellen beider Faktoren zählen.",
            ),
        ],
    },

    "decimal-addition": {
        idea: L(
            "A receipt lists $2.35$, $0.80$ and $12.00$ €, all neatly under each other, the points in one line. That is the whole trick. Adding decimals is the same column addition you know from whole numbers, as long as every digit stands in the column of its own place: euros under euros, cents under cents. Ten in one column make one in the column to its left, on both sides of the point alike.",
            "Ein Kassenzettel listet $2.35$, $0.80$ und $12.00$ € sauber untereinander auf, die Kommas in einer Linie. Das ist der ganze Trick. Dezimalzahlen addieren ist dieselbe schriftliche Addition wie bei ganzen Zahlen, solange jede Ziffer in der Spalte ihrer Stelle steht: Euro unter Euro, Cent unter Cent. Zehn in einer Spalte ergeben eins in der Spalte links daneben, vor wie nach dem Komma.",
        ),
        examples: [
            ex(
                L("$12.6 + 3.75$", "$12.6 + 3.75$"),
                L("Fill the empty place: $12.60 + 3.75$.", "Leere Stelle füllen: $12.60 + 3.75$."),
                L("Hundredths: $0 + 5 = 5$.", "Hundertstel: $0 + 5 = 5$."),
                L(
                    "Tenths: $6 + 7 = 13$, write $3$ and carry $1$.",
                    "Zehntel: $6 + 7 = 13$, $3$ hinschreiben und $1$ übertragen.",
                ),
                L("Ones and tens: $12 + 3 + 1 = 16$.", "Einer und Zehner: $12 + 3 + 1 = 16$."),
                L("Result: $16.35$.", "Ergebnis: $16.35$."),
            ),
        ],
        lab: {
            view: [-0.5, 10.5, -1.5, 1.5],
            axes: false,
            grid: 0,
            sliders: [
                { name: "a", label: L("first number", "erste Zahl"), min: 0.1, max: 5, step: 0.1, value: 3.7 },
                { name: "b", label: L("second number", "zweite Zahl"), min: 0.05, max: 5, step: 0.05, value: 0.85 },
            ],
            scene: v => {
                const [a, b] = [v.a!, v.b!];
                const sum = a + b;
                return {
                    items: [...numberLine(0, 10, 1), rect(0, 0.3, a, 0.6, "cyan"), rect(a, 0.3, sum, 0.6, "gold")],
                    readouts: [
                        { label: L("first number", "erste Zahl"), tex: a.toFixed(2), tone: "cyan" },
                        { label: L("second number", "zweite Zahl"), tex: b.toFixed(2), tone: "gold" },
                        { label: L("sum", "Summe"), tex: `${a.toFixed(2)} + ${b.toFixed(2)} = ${sum.toFixed(2)}` },
                    ],
                };
            },
            caption: L(
                "The two bars are laid end to end; where the second one ends is the sum. The readouts write every number with two places, so the points line up.",
                "Die beiden Balken liegen hintereinander; wo der zweite endet, liegt die Summe. Die Anzeigen schreiben jede Zahl mit zwei Stellen, so steht Komma unter Komma.",
            ),
        },
        mistakes: [
            L(
                "Writing the numbers flush right, as with whole numbers: then tenths stand under hundredths. Line up the points.",
                "Die Zahlen wie ganze Zahlen rechtsbündig schreiben: Dann stehen Zehntel unter Hundertsteln. Komma muss unter Komma.",
            ),
            L(
                "Adding before and after the point separately: $2.7 + 1.5$ is not $3.12$. $12$ tenths are $1.2$, so the sum is $4.2$.",
                "Vor und nach dem Komma getrennt addieren: $2.7 + 1.5$ ist nicht $3.12$. $12$ Zehntel sind $1.2$, die Summe ist also $4.2$.",
            ),
            L(
                "Subtracting without filling up: in $4.5 - 1.25$ the $5$ hundredths are taken from a zero: $4.50 - 1.25 = 3.25$.",
                "Abziehen ohne aufzufüllen: Bei $4.5 - 1.25$ werden die $5$ Hundertstel von einer Null abgezogen: $4.50 - 1.25 = 3.25$.",
            ),
        ],
        checks: [
            ask(
                L("$0.6 + 0.47 = {?}$", "$0.6 + 0.47 = {?}$"),
                yes("$1.07$", L("$0.60 + 0.47$: $107$ hundredths.", "$0.60 + 0.47$: $107$ Hundertstel.")),
                no(
                    "$0.53$",
                    L(
                        "That adds $6$ to the hundredths. $0.6$ is $60$ hundredths.",
                        "Hier wurden $6$ Hundertstel addiert. $0.6$ sind $60$ Hundertstel.",
                    ),
                ),
                no("$0.113$", L("The sum is larger than $1$.", "Die Summe ist größer als $1$.")),
            ),
            ask(
                L("$7 - 0.25 = {?}$", "$7 - 0.25 = {?}$"),
                yes("$6.75$", L("$7.00 - 0.25$.", "$7.00 - 0.25$.")),
                no(
                    "$7.25$",
                    L(
                        "The hundredths must be taken away, not written behind.",
                        "Die Hundertstel müssen abgezogen, nicht angehängt werden.",
                    ),
                ),
                no(
                    "$4.5$",
                    L(
                        "That takes $25$ tenths, not $25$ hundredths.",
                        "Hier wurden $25$ Zehntel statt $25$ Hundertstel abgezogen.",
                    ),
                ),
            ),
        ],
        recap: [
            L("Points under points; an empty place is a zero.", "Komma unter Komma; eine leere Stelle ist eine Null."),
            L(
                "Calculate from the right, carrying and borrowing as with whole numbers.",
                "Von rechts rechnen, mit Übertrag und Entbündeln wie bei ganzen Zahlen.",
            ),
            L("The point of the result stands under the others.", "Das Komma im Ergebnis steht unter den anderen."),
        ],
    },

    percent: {
        idea: L(
            "“30 % off”, “battery at 80 %”, “19 % VAT”: percent is the everyday language for parts. It is nothing new, just fractions with the fixed denominator 100, so that different parts can be compared at a glance. The only real question in every percent problem is: **percent of what?** That “what” is the base, and it is always $100\\,\\%$.",
            "„30 % Rabatt“, „Akku bei 80 %“, „19 % Mehrwertsteuer“: Prozent ist die Alltagssprache für Anteile. Es ist nichts Neues, nur Brüche mit dem festen Nenner 100, damit sich verschiedene Anteile auf einen Blick vergleichen lassen. Die einzige echte Frage bei jeder Prozentaufgabe lautet: **Prozent wovon?** Dieses „Wovon“ ist der Grundwert, und er ist immer $100\\,\\%$.",
        ),
        examples: [
            ex(
                L("$15\\,\\%$ of $240$ €", "$15\\,\\%$ von $240$ €"),
                L("Go via $1\\,\\%$: $240 : 100 = 2.40$ €.", "Geh über $1\\,\\%$: $240 : 100 = 2.40$ €."),
                L("Times 15: $2.40 \\cdot 15 = 36$ €.", "Mal 15: $2.40 \\cdot 15 = 36$ €."),
                L(
                    "In your head: $10\\,\\%$ are $24$ €, $5\\,\\%$ are half of that, $12$ €. Together $36$ €.",
                    "Im Kopf: $10\\,\\%$ sind $24$ €, $5\\,\\%$ die Hälfte davon, $12$ €. Zusammen $36$ €.",
                ),
            ),
            ex(
                L("$12$ is $40\\,\\%$ of which number?", "$12$ sind $40\\,\\%$ von welcher Zahl?"),
                L(
                    "$40\\,\\%$ are $12$, so $10\\,\\%$ are $12 : 4 = 3$.",
                    "$40\\,\\%$ sind $12$, also sind $10\\,\\%$ gleich $12 : 4 = 3$.",
                ),
                L("$100\\,\\%$ are ten times that: $30$.", "$100\\,\\%$ sind das Zehnfache: $30$."),
                L(
                    "Check: $40\\,\\%$ of $30$ is $0.4 \\cdot 30 = 12$.",
                    "Probe: $40\\,\\%$ von $30$ sind $0.4 \\cdot 30 = 12$.",
                ),
            ),
        ],
        lab: {
            view: [0, 12, -3, 3],
            axes: false,
            grid: 0,
            sliders: [
                {
                    name: "G",
                    label: L("base $G$", "Grundwert $G$", "percentages"),
                    min: 20,
                    max: 400,
                    step: 20,
                    value: 80,
                },
                {
                    name: "p",
                    label: L("rate $p$ in %", "Prozentsatz $p$ in %", "percentages"),
                    min: 0,
                    max: 100,
                    step: 5,
                    value: 25,
                },
            ],
            scene: v => {
                const G = v.G!;
                const p = v.p!;
                const W = (G * p) / 100;
                return {
                    items: [
                        rect(1, -0.9, 11, 0.9, "ink", false),
                        rect(1, -0.9, 1 + p / 10, 0.9, "cyan"),
                        ...[0, 25, 50, 75, 100].flatMap(mark => [
                            seg([1 + mark / 10, -1.2], [1 + mark / 10, -0.9], "ink"),
                            txt([1 + mark / 10, -2], percent(mark), "ink"),
                        ]),
                        txt([1 + p / 20, 1.6], r(W), "cyan"),
                        txt([11, 1.6], r(G), "ink"),
                    ],
                    readouts: [
                        {
                            label: L("part $W$", "Prozentwert $W$", "percentages"),
                            tex: `${r(G)} \\cdot \\frac{${p}}{100} = ${r(W)}`,
                            tone: "cyan",
                        },
                        { label: L("as a factor", "als Faktor"), tex: r(p / 100) },
                    ],
                };
            },
            caption: L(
                "The whole bar is the base, $100\\,\\%$. The coloured bit is the part. Change the base: the percentage stays, the part changes.",
                "Der ganze Balken ist der Grundwert, $100\\,\\%$. Der gefärbte Teil ist der Prozentwert. Ändere den Grundwert: Der Prozentsatz bleibt, der Prozentwert ändert sich.",
            ),
        },
        mistakes: [
            L(
                "Mixing up base and part: “12 of 48 students” has the base 48 (the whole group), so $p = \\frac{12}{48} = 25\\,\\%$, not $\\frac{48}{12}$.",
                "Grundwert und Prozentwert vertauschen: „12 von 48 Schülern“ hat den Grundwert 48 (die ganze Gruppe), also $p = \\frac{12}{48} = 25\\,\\%$, nicht $\\frac{48}{12}$.",
            ),
            L(
                "Forgetting to divide by 100: $5\\,\\%$ of $80$ is $80 \\cdot 0.05 = 4$, not $80 \\cdot 5 = 400$.",
                "Das Teilen durch 100 vergessen: $5\\,\\%$ von $80$ sind $80 \\cdot 0.05 = 4$, nicht $80 \\cdot 5 = 400$.",
            ),
        ],
        checks: [
            ask(
                L("$20\\,\\%$ of $150$ is …", "$20\\,\\%$ von $150$ sind …"),
                no("$20$", L("That would be 20 % of 100.", "Das wären 20 % von 100.")),
                yes(
                    "$30$",
                    L(
                        "$10\\,\\%$ are 15, so $20\\,\\%$ are 30.",
                        "$10\\,\\%$ sind 15, also sind $20\\,\\%$ gleich 30.",
                    ),
                ),
                no(
                    "$3\\,000$",
                    L("Divide by 100 as well: $150 \\cdot 20 : 100$.", "Auch durch 100 teilen: $150 \\cdot 20 : 100$."),
                ),
            ),
            ask(
                L(
                    "9 of 36 cars are red. What percentage is that?",
                    "9 von 36 Autos sind rot. Wie viel Prozent sind das?",
                ),
                yes(
                    "$25\\,\\%$",
                    L("$\\frac{9}{36} = \\frac{1}{4} = 25\\,\\%$.", "$\\frac{9}{36} = \\frac{1}{4} = 25\\,\\%$."),
                ),
                no(
                    "$9\\,\\%$",
                    L(
                        "9 would be the percentage only if there were 100 cars.",
                        "9 wäre nur bei 100 Autos der Prozentsatz.",
                    ),
                ),
                no(
                    "$400\\,\\%$",
                    L("Part over base, not the other way round.", "Prozentwert durch Grundwert, nicht umgekehrt."),
                ),
            ),
        ],
        recap: [
            L(
                "Percent means hundredths: $p\\,\\% = \\frac{p}{100}$.",
                "Prozent heißt Hundertstel: $p\\,\\% = \\frac{p}{100}$.",
            ),
            L(
                "The base is $100\\,\\%$. Ask first: percent of what?",
                "Der Grundwert ist $100\\,\\%$. Frag zuerst: Prozent wovon?",
            ),
            L(
                "$W = G \\cdot \\frac{p}{100}$. Going via $1\\,\\%$ or $10\\,\\%$ always works.",
                "$W = G \\cdot \\frac{p}{100}$. Der Weg über $1\\,\\%$ oder $10\\,\\%$ geht immer.",
            ),
        ],
    },

    "percent-change": {
        idea: L(
            "A price rises by 20 %. You could work out 20 % and add it, two steps. Or you notice: the new price is $100\\,\\% + 20\\,\\% = 120\\,\\%$ of the old one, so it is the old price times $1.2$. One multiplication instead of two steps, and it makes hard questions easy: several changes in a row, or going backwards from the new price to the old.",
            "Ein Preis steigt um 20 %. Du könntest 20 % ausrechnen und addieren, zwei Schritte. Oder du merkst: Der neue Preis ist $100\\,\\% + 20\\,\\% = 120\\,\\%$ des alten, also der alte Preis mal $1.2$. Eine Multiplikation statt zwei Schritten, und sie macht schwere Fragen leicht: mehrere Änderungen hintereinander, oder rückwärts vom neuen Preis zum alten.",
        ),
        examples: [
            ex(
                L(
                    "$250$ € rent rises by $4\\,\\%$, then by $5\\,\\%$",
                    "$250$ € Miete steigen um $4\\,\\%$, dann um $5\\,\\%$",
                ),
                L("Factors: $q_1 = 1.04$ and $q_2 = 1.05$.", "Faktoren: $q_1 = 1.04$ und $q_2 = 1.05$."),
                L(
                    "Multiply them in a row: $250 \\cdot 1.04 \\cdot 1.05 = 273$ €.",
                    "Hintereinander malnehmen: $250 \\cdot 1.04 \\cdot 1.05 = 273$ €.",
                ),
                L(
                    "Together that is $1.04 \\cdot 1.05 = 1.092$: a rise of $9.2\\,\\%$, a little more than $4 + 5$.",
                    "Zusammen ist das $1.04 \\cdot 1.05 = 1.092$: ein Anstieg um $9.2\\,\\%$, etwas mehr als $4 + 5$.",
                ),
            ),
            ex(
                L("After a 20 % discount it costs $60$ €. Before?", "Nach 20 % Rabatt kostet es $60$ €. Vorher?"),
                L(
                    "Discount factor: $q = 1 - 0.2 = 0.8$. So $\\text{old price} \\cdot 0.8 = 60$.",
                    "Rabattfaktor: $q = 1 - 0.2 = 0.8$. Also $\\text{alter Preis} \\cdot 0.8 = 60$.",
                ),
                L("Go back by dividing: $60 : 0.8 = 75$ €.", "Zurück geht es mit Division: $60 : 0.8 = 75$ €."),
                L(
                    "Not $60 \\cdot 1.2 = 72$: the 20 % were taken from the old price, not from 60.",
                    "Nicht $60 \\cdot 1.2 = 72$: Die 20 % wurden vom alten Preis genommen, nicht von 60.",
                ),
            ),
        ],
        lab: {
            view: [0, 12, 0, 200],
            axes: false,
            grid: 0,
            sliders: [
                {
                    name: "a",
                    label: L("first change in %", "erste Änderung in %"),
                    min: -50,
                    max: 50,
                    step: 5,
                    value: 20,
                },
                {
                    name: "b",
                    label: L("second change in %", "zweite Änderung in %"),
                    min: -50,
                    max: 50,
                    step: 5,
                    value: -20,
                },
            ],
            scene: v => {
                const q1 = 1 + v.a! / 100;
                const q2 = 1 + v.b! / 100;
                const mid = 100 * q1;
                const end = mid * q2;
                return {
                    items: [
                        rect(1.5, 0, 3.5, 100, "ink"),
                        rect(5, 0, 7, mid, "cyan"),
                        rect(8.5, 0, 10.5, end, end < 100 ? "coral" : "lime"),
                        seg([1, 100], [11, 100], "ink", true),
                        txt([2.5, 108], "100", "ink"),
                        txt([6, mid + 8], r(mid), "cyan"),
                        txt([9.5, end + 8], r(end), end < 100 ? "coral" : "lime"),
                    ],
                    readouts: [
                        { label: L("factors", "Faktoren"), tex: `${r(q1)} \\cdot ${r(q2)} = ${r(q1 * q2, 4)}` },
                        {
                            label: L("total change", "Änderung insgesamt"),
                            tex: `${q1 * q2 >= 1 ? "+" : ""}${r((q1 * q2 - 1) * 100)}\\,\\%`,
                            tone: q1 * q2 < 1 ? "coral" : "lime",
                        },
                    ],
                    note:
                        v.a === -v.b! && v.a !== 0
                            ? L(
                                  "Up and down by the same percentage does not return to 100: the second change refers to a different base.",
                                  "Gleich viel Prozent rauf und runter führt nicht zurück zur 100: Die zweite Änderung bezieht sich auf einen anderen Grundwert.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "A price of 100 changes twice. Try +20 % and then −20 %. Does it come back to 100? The dashed line is the starting price.",
                "Ein Preis von 100 ändert sich zweimal. Probier +20 % und danach −20 %. Kommt er zurück auf 100? Die gestrichelte Linie ist der Anfangspreis.",
            ),
        },
        mistakes: [
            L(
                "Adding percentages of different bases: $+10\\,\\%$ and then $+10\\,\\%$ is $1.1 \\cdot 1.1 = 1.21$, so $+21\\,\\%$, not $+20\\,\\%$.",
                "Prozentsätze mit verschiedenen Grundwerten addieren: $+10\\,\\%$ und dann $+10\\,\\%$ ist $1.1 \\cdot 1.1 = 1.21$, also $+21\\,\\%$, nicht $+20\\,\\%$.",
            ),
            L(
                "Undoing a rise by subtracting the same percentage. To get from the gross price back to the net price, divide by the factor: $119 : 1.19 = 100$.",
                "Eine Erhöhung rückgängig machen, indem man denselben Prozentsatz abzieht. Vom Bruttopreis zurück zum Nettopreis teilst du durch den Faktor: $119 : 1.19 = 100$.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Which factor belongs to a decrease of $35\\,\\%$?",
                    "Welcher Faktor gehört zu einer Abnahme um $35\\,\\%$?",
                ),
                no(
                    "$0.35$",
                    L(
                        "That would leave only 35 %. After the decrease 65 % remain.",
                        "Dann blieben nur 35 % übrig. Nach der Abnahme bleiben 65 %.",
                    ),
                ),
                yes("$0.65$", L("$1 - 0.35$: 65 % remain.", "$1 - 0.35$: 65 % bleiben übrig.")),
                no("$1.35$", L("That is an increase of 35 %.", "Das ist eine Zunahme um 35 %.")),
            ),
            ask(
                L(
                    "A shirt costs 50 €, first $+10\\,\\%$, later $-10\\,\\%$. The final price is …",
                    "Ein Hemd kostet 50 €, erst $+10\\,\\%$, später $-10\\,\\%$. Der Endpreis ist …",
                ),
                no(
                    "$50$ €",
                    L(
                        "The $-10\\,\\%$ are taken from 55 €: that is $5.50$ €, more than the 5 € added.",
                        "Die $-10\\,\\%$ werden von 55 € genommen: Das sind $5.50$ €, mehr als die 5 € Aufschlag.",
                    ),
                ),
                yes("$49.50$ €", L("$50 \\cdot 1.1 \\cdot 0.9 = 49.5$.", "$50 \\cdot 1.1 \\cdot 0.9 = 49.5$.")),
                no(
                    "$50.50$ €",
                    L(
                        "The decrease is the larger amount, so the price ends below 50 €.",
                        "Die Abnahme ist der größere Betrag, der Preis landet also unter 50 €.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Increase by $p\\,\\%$: times $1 + \\frac{p}{100}$. Decrease: times $1 - \\frac{p}{100}$.",
                "Zunahme um $p\\,\\%$: mal $1 + \\frac{p}{100}$. Abnahme: mal $1 - \\frac{p}{100}$.",
            ),
            L("Several changes: multiply the factors.", "Mehrere Änderungen: die Faktoren malnehmen."),
            L("Backwards: divide by the factor.", "Rückwärts: durch den Faktor teilen."),
        ],
    },

    ratios: {
        idea: L(
            "Twice as much petrol costs twice as much. Twice as many helpers need half the time. These are the two basic ways quantities depend on each other: **proportional** (both grow together, their quotient stays the same) and **inversely proportional** (one grows, the other shrinks, their product stays the same). The rule of three is the tool for both, and it always passes through “one”.",
            "Doppelt so viel Benzin kostet doppelt so viel. Doppelt so viele Helfer brauchen halb so lange. Das sind die zwei Grundarten, wie Größen zusammenhängen: **proportional** (beide wachsen gemeinsam, ihr Quotient bleibt gleich) und **antiproportional** (eine wächst, die andere schrumpft, ihr Produkt bleibt gleich). Der Dreisatz ist das Werkzeug für beide, und er führt immer über die „Eins“.",
        ),
        examples: [
            ex(
                L(
                    "6 pumps empty a pool in 10 hours. How long do 4 pumps need?",
                    "6 Pumpen leeren ein Becken in 10 Stunden. Wie lange brauchen 4 Pumpen?",
                ),
                L(
                    "Fewer pumps need longer: inversely proportional.",
                    "Weniger Pumpen brauchen länger: antiproportional.",
                ),
                L(
                    "One pump alone needs 6 times as long: $10 \\cdot 6 = 60$ hours.",
                    "Eine Pumpe allein braucht 6-mal so lange: $10 \\cdot 6 = 60$ Stunden.",
                ),
                L(
                    "4 pumps share that work: $60 : 4 = 15$ hours.",
                    "4 Pumpen teilen sich diese Arbeit: $60 : 4 = 15$ Stunden.",
                ),
                L(
                    "Check with the product: $6 \\cdot 10 = 60 = 4 \\cdot 15$.",
                    "Probe mit dem Produkt: $6 \\cdot 10 = 60 = 4 \\cdot 15$.",
                ),
            ),
        ],
        lab: {
            view: [0, 12, 0, 36],
            points: [{ name: "P", at: [4, 0], axis: "x", snap: 1, label: "" }],
            sliders: [
                {
                    name: "m",
                    label: L("price for 1 kg in €", "Preis für 1 kg in €"),
                    min: 0.5,
                    max: 4,
                    step: 0.5,
                    value: 2.5,
                },
            ],
            scene: (v, p) => {
                const m = v.m!;
                const x = p.P![0];
                return {
                    items: [
                        { kind: "fn", expr: `${m}*x`, tone: "cyan", domain: [0, 12] },
                        seg([x, 0], [x, m * x], "gold", true),
                        seg([0, m * x], [x, m * x], "gold", true),
                        dot([x, m * x], "gold"),
                        dot([1, m], "lime", "1 kg"),
                    ],
                    readouts: [
                        { label: L("amount", "Menge"), tex: `${r(x)}\\text{ kg}` },
                        {
                            label: L("price", "Preis"),
                            tex: `${r(x)} \\cdot ${r(m)} = ${r(m * x)}\\text{ €}`,
                            tone: "gold",
                        },
                        {
                            label: L("price : amount", "Preis : Menge"),
                            tex: x === 0 ? "\\text{—}" : r(m),
                            tone: "lime",
                        },
                    ],
                };
            },
            caption: L(
                "Drag the point along the bottom to choose an amount. The line gives the price. Whatever you choose, price divided by amount stays the same: that is what proportional means.",
                "Zieh den Punkt unten entlang und wähle eine Menge. Die Gerade liefert den Preis. Egal was du wählst, Preis durch Menge bleibt gleich: Das bedeutet proportional.",
            ),
        },
        mistakes: [
            L(
                "Treating everything as proportional: 4 painters do not need twice as long as 2. Ask first: if one quantity doubles, does the other double or halve?",
                "Alles für proportional halten: 4 Maler brauchen nicht doppelt so lange wie 2. Frag zuerst: Wenn sich eine Größe verdoppelt, verdoppelt oder halbiert sich die andere?",
            ),
            L(
                "Sharing in the ratio $1 : 5$ by dividing by 5. There are $1 + 5 = 6$ parts in total, so one part of 90 € is $15$ €.",
                "Im Verhältnis $1 : 5$ teilen und durch 5 teilen. Insgesamt sind es $1 + 5 = 6$ Teile, ein Teil von 90 € sind also $15$ €.",
            ),
        ],
        checks: [
            ask(
                L("5 notebooks cost 7 €. What do 15 cost?", "5 Hefte kosten 7 €. Was kosten 15?"),
                yes("$21$ €", L("Three times as many, three times the price.", "Dreimal so viele, dreifacher Preis.")),
                no(
                    "$17$ €",
                    L(
                        "Ten more notebooks do not cost ten more euros. Multiply, do not add.",
                        "Zehn Hefte mehr kosten nicht zehn Euro mehr. Malnehmen, nicht addieren.",
                    ),
                ),
                no(
                    "$2.33$ €",
                    L(
                        "More notebooks cannot cost less: this is proportional.",
                        "Mehr Hefte können nicht weniger kosten: Das ist proportional.",
                    ),
                ),
            ),
            ask(
                L("Which pair is inversely proportional?", "Welches Paar ist antiproportional?"),
                no(
                    L("Litres of juice and the price", "Liter Saft und der Preis"),
                    L(
                        "Twice the juice costs twice as much: proportional.",
                        "Doppelt so viel Saft kostet doppelt so viel: proportional.",
                    ),
                ),
                yes(
                    L("Speed and the time for a fixed distance", "Geschwindigkeit und Fahrzeit für eine feste Strecke"),
                    L(
                        "Twice as fast, half the time. Speed times time is the distance.",
                        "Doppelt so schnell, halbe Zeit. Geschwindigkeit mal Zeit ist die Strecke.",
                    ),
                ),
                no(
                    L("Age and height", "Alter und Körpergröße"),
                    L(
                        "Neither: there is no fixed rule between them.",
                        "Keines von beiden: Es gibt keine feste Regel zwischen ihnen.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Proportional: double one, double the other. The quotient stays the same.",
                "Proportional: das Doppelte ergibt das Doppelte. Der Quotient bleibt gleich.",
            ),
            L(
                "Inversely proportional: double one, half the other. The product stays the same.",
                "Antiproportional: das Doppelte ergibt die Hälfte. Das Produkt bleibt gleich.",
            ),
            L(
                "Rule of three: first the value for one unit, then for the amount asked.",
                "Dreisatz: erst der Wert für eine Einheit, dann für die gefragte Menge.",
            ),
        ],
    },
};
