import type { FigureItem, Guide, Pt } from "../types";
import { arrow, ask, br, circle, dot, ex, fn, L, m, no, plus, r, rect, seg, txt, yes } from "./kit";

const O: Pt = [0, 0];

/** The error function (Abramowitz and Stegun 7.1.26, error below 1.5e-7). */
function erf(x: number): number {
    const sign = x < 0 ? -1 : 1;
    const t = 1 / (1 + 0.3275911 * Math.abs(x));
    const y =
        1 -
        ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
            t *
            Math.exp(-x * x);
    return sign * y;
}

/** P(X ≤ x) for the standard normal distribution. */
const phi = (x: number) => 0.5 * (1 + erf(x / Math.SQRT2));

function factorial(n: number): number {
    let result = 1;
    for (let index = 2; index <= n; index += 1) result *= index;
    return result;
}

export const HIGHER_MATH_GUIDE: Record<string, Guide> = {
    "logic-sets": {
        idea: L(
            "University mathematics is written in a language of its own, and its grammar is logic. It makes everyday words precise. “Or” always includes “both”. “If it rains, the street is wet” says nothing about dry days, so it is not broken by a wet street without rain. And sets are simply collections you can combine: what is in both (intersection), what is in at least one (union), what is in one but not the other. Once this language is familiar, definitions and proofs stop looking like secret code.",
            "Die Mathematik an der Uni ist in einer eigenen Sprache geschrieben, und ihre Grammatik ist die Logik. Sie macht Alltagswörter genau. „Oder“ schließt „beides“ immer ein. „Wenn es regnet, ist die Straße nass“ sagt nichts über trockene Tage, wird also durch eine nasse Straße ohne Regen nicht verletzt. Und Mengen sind einfach Sammlungen, die sich kombinieren lassen: was in beiden ist (Schnitt), was in mindestens einer ist (Vereinigung), was in einer, aber nicht in der anderen ist. Sobald diese Sprache vertraut ist, sehen Definitionen und Beweise nicht mehr aus wie Geheimschrift.",
        ),
        examples: [
            ex(
                L(
                    "Negate: “Every student has passed some exam.”",
                    "Verneine: „Jeder Student hat irgendeine Prüfung bestanden.“",
                ),
                L(
                    "$B(s, p)$ stands for “student $s$ has passed exam $p$”. Then the sentence is $\\forall s\\ \\exists p:\\ B(s, p)$.",
                    "$B(s, p)$ steht für „Student $s$ hat Prüfung $p$ bestanden“. Dann lautet der Satz $\\forall s\\ \\exists p:\\ B(s, p)$.",
                ),
                L(
                    "Negating flips every quantifier and negates the statement at the end: $\\exists s\\ \\forall p:\\ \\neg B(s, p)$.",
                    "Verneinen dreht jeden Quantor um und verneint die Aussage am Ende: $\\exists s\\ \\forall p:\\ \\neg B(s, p)$.",
                ),
                L(
                    "In words: “There is a student who has failed every exam.”",
                    "In Worten: „Es gibt einen Studenten, der keine einzige Prüfung bestanden hat.“",
                ),
                L(
                    "Not: “No student has passed an exam.” That claims far too much.",
                    "Nicht: „Kein Student hat eine Prüfung bestanden.“ Das behauptet viel zu viel.",
                ),
            ),
        ],
        lab: {
            view: [-7, 7, -5, 5],
            axes: false,
            grid: 0,
            sliders: [
                {
                    name: "m",
                    label: L("$A$: multiples of …", "$A$: Vielfache von …"),
                    min: 2,
                    max: 4,
                    step: 1,
                    value: 2,
                },
                {
                    name: "n",
                    label: L("$B$: multiples of …", "$B$: Vielfache von …"),
                    min: 2,
                    max: 6,
                    step: 1,
                    value: 3,
                },
            ],
            scene: v => {
                const [m, n] = [v.m!, v.n!];
                const numbers = Array.from({ length: 12 }, (_, index) => index + 1);
                const inA = numbers.filter(k => k % m === 0);
                const inB = numbers.filter(k => k % n === 0);
                const both = inA.filter(k => inB.includes(k));
                const onlyA = inA.filter(k => !both.includes(k));
                const onlyB = inB.filter(k => !both.includes(k));
                const outside = numbers.filter(k => !inA.includes(k) && !inB.includes(k));
                const column = (
                    list: number[],
                    x: number,
                    tone: "cyan" | "gold" | "lime" | "ink",
                    perRow = 2,
                ): FigureItem[] =>
                    list.map((k, index) =>
                        txt(
                            [
                                x + (index % perRow) * 0.9 - ((perRow - 1) * 0.9) / 2,
                                1.6 - Math.floor(index / perRow) * 0.9,
                            ],
                            String(k),
                            tone,
                        ),
                    );
                return {
                    items: [
                        circle([-1.8, 0], 3.2, "cyan"),
                        circle([1.8, 0], 3.2, "gold"),
                        txt([-3.6, 3.7], "A", "cyan"),
                        txt([3.6, 3.7], "B", "gold"),
                        ...column(onlyA, -3.1, "cyan"),
                        ...column(both, 0, "lime", 1),
                        ...column(onlyB, 3.1, "gold"),
                        ...outside.map((k, index) => txt([-6 + index * 1.2, -4.3], String(k), "ink")),
                    ],
                    readouts: [
                        {
                            label: L("intersection", "Schnitt"),
                            tex: `A \\cap B = \\{${both.join(";\\ ")}\\}`,
                            tone: "lime",
                        },
                        {
                            label: L("union", "Vereinigung"),
                            tex: `|A \\cup B| = ${inA.length} + ${inB.length} - ${both.length} = ${inA.length + inB.length - both.length}`,
                        },
                        {
                            label: L("difference", "Differenz", "difference of two sets"),
                            tex: `A \\setminus B = \\{${onlyA.join(";\\ ")}\\}`,
                            tone: "cyan",
                        },
                    ],
                    note:
                        m === n
                            ? L(
                                  "$A = B$: intersection and union are the same set.",
                                  "$A = B$: Schnitt und Vereinigung sind dieselbe Menge.",
                              )
                            : n % m === 0
                              ? L(
                                    "Every element of $B$ is also in $A$: $B \\subseteq A$.",
                                    "Jedes Element von $B$ liegt auch in $A$: $B \\subseteq A$.",
                                )
                              : undefined,
                };
            },
            caption: L(
                "The numbers 1 to 12, sorted into two sets. In the middle is the intersection, the numbers that belong to both. When counting the union, the middle would be counted twice, so it is subtracted once.",
                "Die Zahlen 1 bis 12, in zwei Mengen sortiert. In der Mitte liegt der Schnitt, die Zahlen, die zu beiden gehören. Beim Zählen der Vereinigung würde die Mitte doppelt gezählt, also wird sie einmal abgezogen.",
            ),
        },
        mistakes: [
            L(
                "Reading “or” as “either … or”. In mathematics $A \\lor B$ is also true when both are true.",
                "„Oder“ als „entweder … oder“ lesen. In der Mathematik ist $A \\lor B$ auch wahr, wenn beide wahr sind.",
            ),
            L(
                "Reversing an implication. From $A \\Rightarrow B$ you may not conclude $B \\Rightarrow A$; what does follow is $\\neg B \\Rightarrow \\neg A$.",
                "Eine Implikation umdrehen. Aus $A \\Rightarrow B$ folgt nicht $B \\Rightarrow A$; was folgt, ist $\\neg B \\Rightarrow \\neg A$.",
            ),
            L(
                "Negating “all” with “none”. The negation of “all are …” is “**at least one** is not …”.",
                "„Alle“ mit „keiner“ verneinen. Die Verneinung von „alle sind …“ ist „**mindestens einer** ist nicht …“.",
            ),
        ],
        checks: [
            ask(
                L("$A$ is false. Then $A \\Rightarrow B$ is …", "$A$ ist falsch. Dann ist $A \\Rightarrow B$ …"),
                yes(
                    L("true, whatever $B$ is", "wahr, egal was $B$ ist"),
                    L(
                        "A promise about a case that does not occur is not broken.",
                        "Ein Versprechen über einen Fall, der nicht eintritt, wird nicht gebrochen.",
                    ),
                ),
                no(
                    L("false", "falsch", "truth value of a statement"),
                    L(
                        "It is only false when $A$ is true and $B$ is false.",
                        "Sie ist nur falsch, wenn $A$ wahr und $B$ falsch ist.",
                    ),
                ),
                no(
                    L("it depends on $B$", "das hängt von $B$ ab"),
                    L(
                        "With a false premise the implication is true in both cases.",
                        "Bei falscher Voraussetzung ist die Implikation in beiden Fällen wahr.",
                    ),
                ),
            ),
            ask(
                L("$\\neg(A \\lor B)$ is the same as …", "$\\neg(A \\lor B)$ ist dasselbe wie …"),
                no("$\\neg A \\lor \\neg B$", L("That is $\\neg(A \\land B)$.", "Das ist $\\neg(A \\land B)$.")),
                yes(
                    "$\\neg A \\land \\neg B$",
                    L(
                        "“Neither of the two”: De Morgan turns or into and.",
                        "„Keins von beiden“: De Morgan macht aus Oder ein Und.",
                    ),
                ),
                no(
                    "$A \\land B$",
                    L("The negation signs do not simply disappear.", "Die Verneinungen verschwinden nicht einfach."),
                ),
            ),
        ],
        recap: [
            L(
                "$A \\Rightarrow B$ is false only for $A$ true and $B$ false.",
                "$A \\Rightarrow B$ ist nur falsch für $A$ wahr und $B$ falsch.",
            ),
            L(
                "Negating swaps $\\forall$ and $\\exists$, and swaps and/or (De Morgan).",
                "Verneinen tauscht $\\forall$ und $\\exists$ sowie Und/Oder (De Morgan).",
            ),
            L("$|A \\cup B| = |A| + |B| - |A \\cap B|$.", "$|A \\cup B| = |A| + |B| - |A \\cap B|$."),
        ],
    },

    "proofs-induction": {
        idea: L(
            "You can check a formula for $n = 1, 2, 3$ and a thousand more cases, and still not know whether it holds for all numbers. A proof closes that gap for good. Induction is the trick for statements about all natural numbers: show that the first case holds, and show that **each case pulls the next one along**. Like a row of dominoes, you never need to watch them all fall; it is enough to know the first one falls and each one knocks over its neighbour.",
            "Du kannst eine Formel für $n = 1, 2, 3$ und tausend weitere Fälle prüfen und weißt trotzdem nicht, ob sie für alle Zahlen gilt. Ein Beweis schließt diese Lücke endgültig. Induktion ist der Trick für Aussagen über alle natürlichen Zahlen: Zeige, dass der erste Fall gilt, und zeige, dass **jeder Fall den nächsten mitzieht**. Wie bei einer Reihe Dominosteine musst du nie alle fallen sehen; es genügt zu wissen, dass der erste fällt und jeder seinen Nachbarn umstößt.",
        ),
        examples: [
            ex(
                L(
                    "Claim: $1 + 3 + 5 + \\ldots + (2n - 1) = n^2$",
                    "Behauptung: $1 + 3 + 5 + \\ldots + (2n - 1) = n^2$",
                ),
                L(
                    "Base case $n = 1$: left $1$, right $1^2 = 1$. True.",
                    "Induktionsanfang $n = 1$: links $1$, rechts $1^2 = 1$. Stimmt.",
                ),
                L(
                    "Assumption: for some $n$ the sum up to $2n - 1$ equals $n^2$.",
                    "Induktionsannahme: Für ein $n$ ist die Summe bis $2n - 1$ gleich $n^2$.",
                ),
                L(
                    "Step: add the next odd number $2n + 1$ on both sides: $n^2 + (2n + 1)$.",
                    "Induktionsschritt: auf beiden Seiten die nächste ungerade Zahl $2n + 1$ addieren: $n^2 + (2n + 1)$.",
                ),
                L(
                    "$n^2 + 2n + 1 = (n + 1)^2$. That is exactly the claim for $n + 1$.",
                    "$n^2 + 2n + 1 = (n + 1)^2$. Das ist genau die Behauptung für $n + 1$.",
                ),
            ),
        ],
        lab: {
            view: [-1, 11, -1, 10],
            axes: false,
            grid: 1,
            sliders: [{ name: "n", label: "$n$", min: 1, max: 8, step: 1, value: 4 }],
            scene: v => {
                const n = v.n!;
                const items: FigureItem[] = [];
                for (let row = 0; row < n; row += 1) {
                    items.push(rect(0, row, row + 1, row + 1, "cyan"));
                    items.push(rect(row + 1, row, n + 1, row + 1, "gold"));
                }
                return {
                    items,
                    readouts: [
                        {
                            label: L("yellow staircase", "gelbe Treppe"),
                            tex: `1 + 2 + \\ldots + ${n} = ${(n * (n + 1)) / 2}`,
                            tone: "cyan",
                        },
                        { label: L("rectangle", "Rechteck"), tex: `${n} \\cdot ${n + 1} = ${n * (n + 1)}` },
                        {
                            label: L("formula", "Formel"),
                            tex: `\\frac{${n} \\cdot ${n + 1}}{2} = ${(n * (n + 1)) / 2}`,
                            tone: "lime",
                        },
                    ],
                    note: L(
                        m`From $n$ to $n + 1$: a new row with ${n + 1} yellow cells is added. That is the induction step.`,
                        m`Von $n$ zu $n + 1$: Eine neue Zeile mit ${n + 1} gelben Kästchen kommt dazu. Das ist der Induktionsschritt.`,
                    ),
                };
            },
            caption: L(
                "The yellow staircase has $1 + 2 + \\ldots + n$ cells. The same staircase in orange, turned upside down, completes it to a rectangle of $n$ by $n + 1$ cells. So the staircase is half of it. Raise $n$ and see that the picture always works.",
                "Die gelbe Treppe hat $1 + 2 + \\ldots + n$ Kästchen. Dieselbe Treppe in Orange, auf den Kopf gestellt, ergänzt sie zu einem Rechteck aus $n$ mal $n + 1$ Kästchen. Die Treppe ist also die Hälfte davon. Erhöhe $n$ und sieh, dass das Bild immer aufgeht.",
            ),
        },
        mistakes: [
            L(
                "Skipping the base case. Without a first domino nothing falls: “$n = n + 1$” would pass the induction step.",
                "Den Induktionsanfang weglassen. Ohne ersten Dominostein fällt nichts: „$n = n + 1$“ würde den Induktionsschritt bestehen.",
            ),
            L(
                "Assuming what is to be proved. In the step you may use the claim for $n$, not for $n + 1$.",
                "Voraussetzen, was zu beweisen ist. Im Schritt darfst du die Behauptung für $n$ benutzen, nicht für $n + 1$.",
            ),
            L(
                "Taking examples for a proof. Checked cases prove nothing about the infinitely many unchecked ones; a single counterexample, however, disproves a claim.",
                "Beispiele für einen Beweis halten. Geprüfte Fälle beweisen nichts über die unendlich vielen ungeprüften; ein einziges Gegenbeispiel widerlegt eine Behauptung dagegen.",
            ),
        ],
        checks: [
            ask(
                L("$1 + 2 + \\ldots + 100 = {?}$", "$1 + 2 + \\ldots + 100 = {?}$"),
                yes("$5050$", L("$\\frac{100 \\cdot 101}{2}$.", "$\\frac{100 \\cdot 101}{2}$.")),
                no(
                    "$5000$",
                    L(
                        "$\\frac{100 \\cdot 100}{2}$: the second factor is $n + 1$.",
                        "$\\frac{100 \\cdot 100}{2}$: Der zweite Faktor ist $n + 1$.",
                    ),
                ),
                no(
                    "$10\\,100$",
                    L("That is the whole rectangle; halve it.", "Das ist das ganze Rechteck; noch halbieren."),
                ),
            ),
            ask(
                L("In a proof by contradiction you start by …", "Ein Widerspruchsbeweis beginnt damit, …"),
                yes(
                    L("assuming the opposite of the claim", "das Gegenteil der Behauptung anzunehmen"),
                    L(
                        "Then you derive something impossible, so the assumption was wrong.",
                        "Dann leitest du etwas Unmögliches her, also war die Annahme falsch.",
                    ),
                ),
                no(
                    L("checking the first case", "den ersten Fall zu prüfen"),
                    L("That is the start of an induction.", "Das ist der Anfang einer Induktion."),
                ),
                no(
                    L("assuming the claim", "die Behauptung anzunehmen"),
                    L(
                        "That would prove nothing: you would go in a circle.",
                        "Das würde nichts beweisen: Du drehst dich im Kreis.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Induction: base case, then the step from $n$ to $n + 1$.",
                "Induktion: Induktionsanfang, dann der Schritt von $n$ auf $n + 1$.",
            ),
            L(
                "In the step you use the claim for $n$ as the assumption.",
                "Im Schritt benutzt du die Behauptung für $n$ als Annahme.",
            ),
            L(
                "Contradiction: assume the opposite and derive something false.",
                "Widerspruch: das Gegenteil annehmen und etwas Falsches herleiten.",
            ),
        ],
    },

    "complex-numbers": {
        idea: L(
            "For centuries $x^2 = -1$ simply had “no solution”. Then mathematicians tried something bold: give the missing number a name, $i$, and calculate with it as usual. It worked, and the real surprise came later: these numbers are not mysterious at all, they are **points in a plane**. Adding is shifting. And multiplying is turning and stretching: multiplying by $i$ turns everything by 90°. Two quarter turns make a half turn, which is why $i \\cdot i = -1$.",
            "Jahrhundertelang hatte $x^2 = -1$ einfach „keine Lösung“. Dann versuchten Mathematiker etwas Kühnes: der fehlenden Zahl einen Namen geben, $i$, und mit ihr rechnen wie gewohnt. Es funktionierte, und die eigentliche Überraschung kam später: Diese Zahlen sind gar nicht geheimnisvoll, sie sind **Punkte in einer Ebene**. Addieren ist Verschieben. Und Multiplizieren ist Drehen und Strecken: Mal $i$ dreht alles um 90°. Zwei Vierteldrehungen ergeben eine halbe Drehung, deshalb ist $i \\cdot i = -1$.",
        ),
        examples: [
            ex(
                L("$\\dfrac{3 + 2i}{1 - i}$", "$\\dfrac{3 + 2i}{1 - i}$"),
                L(
                    "Multiply top and bottom by the conjugate of the denominator, $1 + i$.",
                    "Zähler und Nenner mit dem Konjugierten des Nenners erweitern, $1 + i$.",
                ),
                L(
                    "Bottom: $(1 - i)(1 + i) = 1 - i^2 = 2$. Real, as intended.",
                    "Nenner: $(1 - i)(1 + i) = 1 - i^2 = 2$. Reell, wie beabsichtigt.",
                ),
                L(
                    "Top: $(3 + 2i)(1 + i) = 3 + 3i + 2i + 2i^2 = 1 + 5i$.",
                    "Zähler: $(3 + 2i)(1 + i) = 3 + 3i + 2i + 2i^2 = 1 + 5i$.",
                ),
                L("Result: $\\frac{1 + 5i}{2} = 0.5 + 2.5i$.", "Ergebnis: $\\frac{1 + 5i}{2} = 0.5 + 2.5i$."),
            ),
        ],
        lab: {
            view: [-8, 8, -8, 8],
            points: [
                { name: "Z", at: [2, 1], snap: 0.5, tone: "cyan", label: "z" },
                { name: "W", at: [1, 2], snap: 0.5, tone: "gold", label: "w" },
            ],
            scene: (_, p) => {
                const [z, w] = [p.Z!, p.W!];
                const product: Pt = [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]];
                const angle = (pt: Pt) =>
                    pt[0] === 0 && pt[1] === 0 ? 0 : ((Math.atan2(pt[1], pt[0]) * 180) / Math.PI + 360) % 360;
                const complex = (pt: Pt) => `${r(pt[0])} ${plus(pt[1])}i`;
                return {
                    items: [
                        circle(O, 1, "ink"),
                        arrow(O, z, "cyan"),
                        arrow(O, w, "gold"),
                        arrow(O, product, "lime", "z·w"),
                    ],
                    readouts: [
                        {
                            label: L("product", "Produkt"),
                            tex: `(${complex(z)})(${complex(w)}) = ${complex(product)}`,
                            tone: "lime",
                        },
                        {
                            label: L("lengths", "Längen"),
                            tex: `${r(Math.hypot(...z))} \\cdot ${r(Math.hypot(...w))} = ${r(Math.hypot(...product))}`,
                        },
                        {
                            label: L("angles", "Winkel"),
                            tex: `${r(angle(z), 1)}° + ${r(angle(w), 1)}° = ${r(angle(z) + angle(w), 1)}°`,
                        },
                    ],
                    note:
                        w[0] === 0 && w[1] === 1
                            ? L(
                                  "$w = i$: the product is $z$ turned by exactly 90°.",
                                  "$w = i$: Das Produkt ist $z$, um genau 90° gedreht.",
                              )
                            : Math.abs(Math.hypot(...w) - 1) < 1e-9
                              ? L(
                                    "$w$ lies on the unit circle: pure rotation, no stretching.",
                                    "$w$ liegt auf dem Einheitskreis: reine Drehung, keine Streckung.",
                                )
                              : undefined,
                };
            },
            caption: L(
                "Drag $z$ and $w$ in the complex plane. Their product has the lengths multiplied and the angles added. Put $w$ on $i$ (one step up from the origin) and see what multiplying by $i$ does.",
                "Zieh $z$ und $w$ in der Gaußschen Zahlenebene. Bei ihrem Produkt werden die Längen multipliziert und die Winkel addiert. Setz $w$ auf $i$ (einen Schritt über dem Ursprung) und sieh, was Malnehmen mit $i$ bewirkt.",
            ),
        },
        mistakes: [
            L(
                "Forgetting that $i^2 = -1$: in $(2 + 3i)(1 + i)$ the term $3i \\cdot i$ is $-3$, a real number.",
                "Vergessen, dass $i^2 = -1$: In $(2 + 3i)(1 + i)$ ist der Term $3i \\cdot i$ gleich $-3$, eine reelle Zahl.",
            ),
            L(
                "Including $i$ in the modulus: $|3 + 4i| = \\sqrt{3^2 + 4^2} = 5$, not $\\sqrt{9 + 16i^2}$.",
                "Das $i$ in den Betrag mitnehmen: $|3 + 4i| = \\sqrt{3^2 + 4^2} = 5$, nicht $\\sqrt{9 + 16i^2}$.",
            ),
            L(
                "Dividing term by term. To divide, multiply top and bottom by the conjugate of the denominator.",
                "Gliedweise dividieren. Zum Teilen Zähler und Nenner mit dem Konjugierten des Nenners erweitern.",
            ),
        ],
        checks: [
            ask(
                L("$i^4 = {?}$", "$i^4 = {?}$"),
                yes(
                    "$1$",
                    L(
                        "$(i^2)^2 = (-1)^2$. Four quarter turns are a full turn.",
                        "$(i^2)^2 = (-1)^2$. Vier Vierteldrehungen sind eine volle Drehung.",
                    ),
                ),
                no("$-1$", L("That is $i^2$.", "Das ist $i^2$.")),
                no(
                    "$4i$",
                    L(
                        "That would be $4 \\cdot i$; a power multiplies $i$ by itself.",
                        "Das wäre $4 \\cdot i$; eine Potenz nimmt $i$ mit sich selbst mal.",
                    ),
                ),
            ),
            ask(
                L("Solutions of $x^2 + 9 = 0$ in $\\mathbb{C}$?", "Lösungen von $x^2 + 9 = 0$ in $\\mathbb{C}$?"),
                no(L("none", "keine"), L("That is true in $\\mathbb{R}$ only.", "Das gilt nur in $\\mathbb{R}$.")),
                yes("$3i$; $-3i$", L("$(\\pm 3i)^2 = 9i^2 = -9$.", "$(\\pm 3i)^2 = 9i^2 = -9$.")),
                no("$3$; $-3$", L("Those solve $x^2 - 9 = 0$.", "Die lösen $x^2 - 9 = 0$.")),
            ),
        ],
        recap: [
            L(
                "$z = a + bi$ is the point $(a \\mid b)$; $i^2 = -1$.",
                "$z = a + bi$ ist der Punkt $(a \\mid b)$; $i^2 = -1$.",
            ),
            L("Multiplying: lengths multiply, angles add.", "Multiplizieren: Längen multiplizieren, Winkel addieren."),
            L(
                "Dividing: multiply top and bottom by the conjugate of the denominator.",
                "Dividieren: Zähler und Nenner mit dem Konjugierten des Nenners erweitern.",
            ),
        ],
    },

    series: {
        idea: L(
            "Can you add up infinitely many numbers and get something finite? Sometimes yes: $\\frac{1}{2} + \\frac{1}{4} + \\frac{1}{8} + \\ldots$ never exceeds 1. Sometimes no, and in a treacherous way: $1 + \\frac{1}{2} + \\frac{1}{3} + \\frac{1}{4} + \\ldots$ has terms that shrink to nothing, and still the sum grows beyond every bound, just extremely slowly. So shrinking terms are necessary but not enough. What counts is **how fast** they shrink, and the convergence tests are tools to measure exactly that.",
            "Kann man unendlich viele Zahlen addieren und etwas Endliches bekommen? Manchmal ja: $\\frac{1}{2} + \\frac{1}{4} + \\frac{1}{8} + \\ldots$ übersteigt nie die 1. Manchmal nein, und zwar auf tückische Weise: $1 + \\frac{1}{2} + \\frac{1}{3} + \\frac{1}{4} + \\ldots$ hat Glieder, die gegen nichts schrumpfen, und trotzdem wächst die Summe über jede Grenze, nur extrem langsam. Schrumpfende Glieder sind also nötig, aber nicht genug. Es kommt darauf an, **wie schnell** sie schrumpfen, und die Konvergenzkriterien sind Werkzeuge, um genau das zu messen.",
        ),
        examples: [
            ex(
                L(
                    "Does $\\sum \\dfrac{k}{3^k}$ converge? (ratio test)",
                    "Konvergiert $\\sum \\dfrac{k}{3^k}$? (Quotientenkriterium)",
                ),
                L(
                    "Ratio of neighbours: $\\frac{a_{k+1}}{a_k} = \\frac{k + 1}{3^{k+1}} \\cdot \\frac{3^k}{k}$.",
                    "Quotient der Nachbarn: $\\frac{a_{k+1}}{a_k} = \\frac{k + 1}{3^{k+1}} \\cdot \\frac{3^k}{k}$.",
                ),
                L(
                    "Simplify: $\\frac{k + 1}{3k} = \\frac{1}{3} \\cdot \\left(1 + \\frac{1}{k}\\right)$.",
                    "Vereinfachen: $\\frac{k + 1}{3k} = \\frac{1}{3} \\cdot \\left(1 + \\frac{1}{k}\\right)$.",
                ),
                L(
                    "For $k \\to \\infty$ this tends to $\\frac{1}{3}$.",
                    "Für $k \\to \\infty$ strebt das gegen $\\frac{1}{3}$.",
                ),
                L(
                    "$\\frac{1}{3} < 1$: the series converges. In the long run it behaves like a geometric series with $q = \\frac{1}{3}$.",
                    "$\\frac{1}{3} < 1$: Die Reihe konvergiert. Auf lange Sicht verhält sie sich wie eine geometrische Reihe mit $q = \\frac{1}{3}$.",
                ),
            ),
        ],
        lab: {
            view: [-1, 41, -0.4, 5],
            grid: 1,
            sliders: [
                {
                    name: "n",
                    label: L("number of terms $n$", "Anzahl der Glieder $n$"),
                    min: 1,
                    max: 40,
                    step: 1,
                    value: 10,
                },
            ],
            scene: v => {
                const n = v.n!;
                const items: FigureItem[] = [fn("1.6449", "gold", true)];
                let [harmonic, squares] = [0, 0];
                for (let k = 1; k <= n; k += 1) {
                    harmonic += 1 / k;
                    squares += 1 / (k * k);
                    items.push(dot([k, harmonic], "coral"), dot([k, squares], "gold"));
                }
                return {
                    items,
                    readouts: [
                        {
                            label: L("harmonic series", "harmonische Reihe"),
                            tex: `\\sum_{k=1}^{${n}} \\frac{1}{k} = ${r(harmonic, 3)}`,
                            tone: "coral",
                        },
                        {
                            label: L("squares", "Quadrate"),
                            tex: `\\sum_{k=1}^{${n}} \\frac{1}{k^2} = ${r(squares, 4)}`,
                            tone: "gold",
                        },
                        { label: L("its limit", "ihr Grenzwert"), tex: "\\frac{\\pi^2}{6} \\approx 1.6449" },
                    ],
                    note:
                        n >= 30
                            ? L(
                                  "The red sums keep climbing, about as fast as $\\ln n$: slowly, but without end.",
                                  "Die roten Summen steigen weiter, etwa so schnell wie $\\ln n$: langsam, aber ohne Ende.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "Partial sums of two series whose terms both tend to 0. Orange, $\\sum \\frac{1}{k^2}$, settles below the dashed line. Red, $\\sum \\frac{1}{k}$, never stops rising. Add more terms and compare.",
                "Partialsummen zweier Reihen, deren Glieder beide gegen 0 gehen. Orange, $\\sum \\frac{1}{k^2}$, pendelt sich unter der gestrichelten Linie ein. Rot, $\\sum \\frac{1}{k}$, hört nie auf zu steigen. Nimm mehr Glieder dazu und vergleiche.",
            ),
        },
        mistakes: [
            L(
                "Concluding convergence from $a_k \\to 0$. It is only necessary: the harmonic series diverges.",
                "Aus $a_k \\to 0$ auf Konvergenz schließen. Das ist nur notwendig: Die harmonische Reihe divergiert.",
            ),
            L(
                "Drawing a conclusion from a ratio limit of exactly 1. Then the ratio test says nothing; both $\\sum \\frac{1}{k}$ and $\\sum \\frac{1}{k^2}$ give 1.",
                "Aus einem Quotienten-Grenzwert von genau 1 etwas schließen. Dann sagt das Quotientenkriterium nichts; $\\sum \\frac{1}{k}$ und $\\sum \\frac{1}{k^2}$ ergeben beide 1.",
            ),
            L(
                "Mixing up the sequence and the series: the terms $a_k$ may tend to 0 while the **sums** tend to something else or to nothing.",
                "Folge und Reihe verwechseln: Die Glieder $a_k$ können gegen 0 gehen, während die **Summen** gegen etwas anderes oder gar nicht konvergieren.",
            ),
        ],
        checks: [
            ask(
                L(
                    "$\\sum_{k=0}^{\\infty} \\left(\\frac{1}{3}\\right)^k = {?}$",
                    "$\\sum_{k=0}^{\\infty} \\left(\\frac{1}{3}\\right)^k = {?}$",
                ),
                yes("$\\frac{3}{2}$", L("$\\frac{1}{1 - \\frac{1}{3}}$.", "$\\frac{1}{1 - \\frac{1}{3}}$.")),
                no(
                    "$\\frac{1}{2}$",
                    L(
                        "That is the sum from $k = 1$; the first term 1 is missing.",
                        "Das ist die Summe ab $k = 1$; das erste Glied 1 fehlt.",
                    ),
                ),
                no(
                    "$\\infty$",
                    L("$|q| < 1$: the geometric series converges.", "$|q| < 1$: Die geometrische Reihe konvergiert."),
                ),
            ),
            ask(
                L(
                    "The terms of a series do **not** tend to 0. Then the series …",
                    "Die Glieder einer Reihe gehen **nicht** gegen 0. Dann …",
                ),
                yes(
                    L("diverges", "divergiert die Reihe"),
                    L(
                        "You keep adding amounts that do not get small.",
                        "Du addierst immer weiter Beträge, die nicht klein werden.",
                    ),
                ),
                no(
                    L("may still converge", "kann die Reihe trotzdem konvergieren"),
                    L("$a_k \\to 0$ is necessary for convergence.", "$a_k \\to 0$ ist notwendig für Konvergenz."),
                ),
            ),
        ],
        recap: [
            L(
                "A series converges when its partial sums converge.",
                "Eine Reihe konvergiert, wenn ihre Partialsummen konvergieren.",
            ),
            L("$a_k \\to 0$ is necessary, not sufficient.", "$a_k \\to 0$ ist notwendig, nicht hinreichend."),
            L(
                "Ratio test: limit below 1 converges, above 1 diverges, equal to 1 undecided.",
                "Quotientenkriterium: Grenzwert unter 1 konvergiert, über 1 divergiert, gleich 1 unentschieden.",
            ),
        ],
    },

    taylor: {
        idea: L(
            "How does a calculator know $\\sin(0.3)$? It cannot draw triangles. It can only add and multiply, and that means: polynomials. The idea of Taylor is to build a polynomial that imitates the function at one point as well as possible: same value, same slope, same curvature, and so on. Each extra derivative you match adds a term and makes the imitation good a little further out. Near the point, a few terms are often accurate to many decimal places.",
            "Woher kennt ein Taschenrechner $\\sin(0.3)$? Dreiecke zeichnen kann er nicht. Er kann nur addieren und multiplizieren, und das heißt: Polynome. Die Idee von Taylor ist, ein Polynom zu bauen, das die Funktion an einer Stelle so gut wie möglich nachahmt: gleicher Wert, gleiche Steigung, gleiche Krümmung und so weiter. Jede weitere Ableitung, die du triffst, bringt einen Term dazu und macht die Nachahmung ein Stück weiter draußen gut. Nahe der Stelle sind wenige Terme oft auf viele Nachkommastellen genau.",
        ),
        examples: [
            ex(
                L(
                    "Taylor polynomial of degree 3 for $f(x) = \\ln(1 + x)$ at $a = 0$",
                    "Taylorpolynom vom Grad 3 für $f(x) = \\ln(1 + x)$ bei $a = 0$",
                ),
                L(
                    "Derivatives: $f' = \\frac{1}{1 + x}$, $f'' = -\\frac{1}{(1 + x)^2}$, $f''' = \\frac{2}{(1 + x)^3}$.",
                    "Ableitungen: $f' = \\frac{1}{1 + x}$, $f'' = -\\frac{1}{(1 + x)^2}$, $f''' = \\frac{2}{(1 + x)^3}$.",
                ),
                L(
                    "At 0: $f(0) = 0$, $f'(0) = 1$, $f''(0) = -1$, $f'''(0) = 2$.",
                    "Bei 0: $f(0) = 0$, $f'(0) = 1$, $f''(0) = -1$, $f'''(0) = 2$.",
                ),
                L(
                    "Divide by $k!$: $T_3(x) = 0 + x - \\frac{1}{2}x^2 + \\frac{2}{6}x^3$.",
                    "Durch $k!$ teilen: $T_3(x) = 0 + x - \\frac{1}{2}x^2 + \\frac{2}{6}x^3$.",
                ),
                L(
                    "$T_3(x) = x - \\frac{x^2}{2} + \\frac{x^3}{3}$. Test: $T_3(0.1) = 0.09533$, and $\\ln(1.1) = 0.09531$.",
                    "$T_3(x) = x - \\frac{x^2}{2} + \\frac{x^3}{3}$. Test: $T_3(0.1) = 0.09533$, und $\\ln(1.1) = 0.09531$.",
                ),
            ),
        ],
        lab: {
            view: [-7, 7, -3, 3],
            sliders: [
                { name: "m", label: L("number of terms", "Anzahl der Terme"), min: 1, max: 6, step: 1, value: 2 },
            ],
            points: [{ name: "P", at: [2, 0], axis: "x", snap: 0.5, label: "x" }],
            scene: (v, p) => {
                const m = v.m!;
                const x = p.P![0];
                // cos x = 1 - x^2/2! + x^4/4! - ...
                const terms = Array.from({ length: m }, (_, k) => ({ sign: k % 2 ? -1 : 1, power: 2 * k }));
                const expr = terms.map(t => `${t.sign < 0 ? "-" : "+"} x^${t.power}/${factorial(t.power)}`).join(" ");
                const value = terms.reduce((sum, t) => sum + (t.sign * x ** t.power) / factorial(t.power), 0);
                const error = Math.abs(value - Math.cos(x));
                const shown = Math.max(-3, Math.min(3, value));
                return {
                    items: [
                        fn("cos(x)", "ink", true),
                        fn(expr.replace(/^\+ /, ""), "cyan"),
                        seg([x, Math.cos(x)], [x, shown], "coral"),
                        dot([x, Math.cos(x)], "ink"),
                        dot([x, shown], "cyan"),
                    ],
                    readouts: [
                        { label: L("degree", "Grad", "degree of a polynomial"), tex: String(2 * (m - 1)) },
                        {
                            label: L("polynomial at $x$", "Polynom bei $x$"),
                            tex: `T(${r(x)}) = ${r(value, 4)}`,
                            tone: "cyan",
                        },
                        { label: L("exact", "exakt"), tex: `\\cos(${r(x)}) = ${r(Math.cos(x), 4)}` },
                        { label: L("error", "Fehler", "error of an approximation"), tex: r(error, 4), tone: "coral" },
                    ],
                    note:
                        error < 0.001
                            ? L(
                                  "Here polynomial and function agree to three decimal places.",
                                  "Hier stimmen Polynom und Funktion auf drei Nachkommastellen überein.",
                              )
                            : error > 1
                              ? L(
                                    "Too far out for this few terms: the polynomial runs away.",
                                    "Zu weit draußen für so wenige Terme: Das Polynom läuft davon.",
                                )
                              : undefined,
                };
            },
            caption: L(
                "Dashed: $\\cos x$. Solid: its Taylor polynomial at 0. Add terms and the polynomial hugs the cosine over a wider and wider range. Move $x$ outwards and see where the red error becomes visible.",
                "Gestrichelt: $\\cos x$. Durchgezogen: sein Taylorpolynom bei 0. Nimm Terme dazu, und das Polynom schmiegt sich in einem immer breiteren Bereich an den Kosinus an. Schieb $x$ nach außen und sieh, wo der rote Fehler sichtbar wird.",
            ),
        },
        mistakes: [
            L(
                "Forgetting the factorial: the coefficient is $\\frac{f^{(k)}(a)}{k!}$, not just the derivative.",
                "Die Fakultät vergessen: Der Koeffizient ist $\\frac{f^{(k)}(a)}{k!}$, nicht nur die Ableitung.",
            ),
            L(
                "Writing powers of $x$ when the centre is not 0. Around $a$ the polynomial is in powers of $(x - a)$.",
                "Potenzen von $x$ schreiben, wenn die Entwicklungsstelle nicht 0 ist. Um $a$ herum steht das Polynom in Potenzen von $(x - a)$.",
            ),
            L(
                "Trusting the approximation far from the centre. It is a local imitation; its quality drops quickly with distance.",
                "Der Näherung weit weg von der Entwicklungsstelle trauen. Sie ist eine lokale Nachahmung; ihre Güte fällt mit dem Abstand schnell.",
            ),
        ],
        checks: [
            ask(
                L("The Taylor polynomial of degree 1 at $a$ is …", "Das Taylorpolynom vom Grad 1 bei $a$ ist …"),
                yes(
                    L("the tangent at $a$", "die Tangente bei $a$"),
                    L(
                        "$f(a) + f'(a)(x - a)$: same value, same slope.",
                        "$f(a) + f'(a)(x - a)$: gleicher Wert, gleiche Steigung.",
                    ),
                ),
                no(
                    L("the secant through 0 and $a$", "die Sekante durch 0 und $a$"),
                    L(
                        "Taylor uses only information at the one point $a$.",
                        "Taylor nutzt nur Information an der einen Stelle $a$.",
                    ),
                ),
                no(L("the constant $f(a)$", "die Konstante $f(a)$"), L("That is degree 0.", "Das ist Grad 0.")),
            ),
            ask(
                L("Coefficient of $x^3$ in the series of $e^x$?", "Koeffizient von $x^3$ in der Reihe von $e^x$?"),
                no(
                    "$1$",
                    L(
                        "All derivatives are 1 at 0, but they are divided by $3!$.",
                        "Alle Ableitungen sind bei 0 gleich 1, aber sie werden durch $3!$ geteilt.",
                    ),
                ),
                yes("$\\frac{1}{6}$", L("$\\frac{1}{3!}$.", "$\\frac{1}{3!}$.")),
                no("$\\frac{1}{3}$", L("$3! = 6$, not 3.", "$3! = 6$, nicht 3.")),
            ),
        ],
        recap: [
            L("$T_n(x) = \\sum \\frac{f^{(k)}(a)}{k!}(x - a)^k$.", "$T_n(x) = \\sum \\frac{f^{(k)}(a)}{k!}(x - a)^k$."),
            L(
                "It matches value and the first $n$ derivatives at $a$.",
                "Es trifft Wert und die ersten $n$ Ableitungen bei $a$.",
            ),
            L("Good near $a$; more terms widen the range.", "Gut nahe $a$; mehr Terme verbreitern den Bereich."),
        ],
    },

    "partial-derivatives": {
        idea: L(
            "The height of a landscape depends on two things: how far east you are and how far north. Standing on a slope, “the” steepness no longer exists; it depends on which way you walk. A partial derivative is the steepness when you walk **straight east** (or straight north) and keep the other coordinate fixed. Put both into one arrow and you get the gradient: it points uphill in the steepest direction, at right angles to the contour lines of the map.",
            "Die Höhe einer Landschaft hängt von zwei Dingen ab: wie weit östlich und wie weit nördlich du bist. Stehst du an einem Hang, gibt es „die“ Steilheit nicht mehr; sie hängt davon ab, in welche Richtung du gehst. Eine partielle Ableitung ist die Steilheit, wenn du **genau nach Osten** (oder genau nach Norden) gehst und die andere Koordinate festhältst. Steck beide in einen Pfeil, und du bekommst den Gradienten: Er zeigt bergauf in die steilste Richtung, im rechten Winkel zu den Höhenlinien der Karte.",
        ),
        examples: [
            ex(
                L(
                    "Critical point of $f(x, y) = x^2 + xy + y^2 - 3x$",
                    "Kritischer Punkt von $f(x, y) = x^2 + xy + y^2 - 3x$",
                ),
                L(
                    "$f_x = 2x + y - 3$ ($y$ treated as a constant), $f_y = x + 2y$.",
                    "$f_x = 2x + y - 3$ ($y$ wie eine Konstante behandelt), $f_y = x + 2y$.",
                ),
                L("Both zero: from $f_y = 0$ follows $x = -2y$.", "Beide null: Aus $f_y = 0$ folgt $x = -2y$."),
                L(
                    "Into $f_x = 0$: $-4y + y - 3 = 0$, so $y = -1$ and $x = 2$.",
                    "In $f_x = 0$: $-4y + y - 3 = 0$, also $y = -1$ und $x = 2$.",
                ),
                L(
                    "Hessian: $f_{xx} = 2$, $f_{yy} = 2$, $f_{xy} = 1$, so $\\det H = 2 \\cdot 2 - 1^2 = 3 > 0$ and $f_{xx} > 0$: a minimum.",
                    "Hesse-Matrix: $f_{xx} = 2$, $f_{yy} = 2$, $f_{xy} = 1$, also $\\det H = 2 \\cdot 2 - 1^2 = 3 > 0$ und $f_{xx} > 0$: ein Minimum.",
                ),
            ),
        ],
        lab: {
            view: [-7, 7, -7, 7],
            points: [{ name: "P", at: [3, 2], snap: 0.5, tone: "cyan", label: "P" }],
            scene: (_, p) => {
                const P = p.P!;
                const grad: Pt = [P[0] / 2, P[1] / 2];
                const height = (P[0] ** 2 + P[1] ** 2) / 4;
                const items: FigureItem[] = [1, 2, 3, 4, 5, 6].map(level => circle(O, level, "ink"));
                items.push(circle(O, Math.hypot(...P), "gold"));
                items.push(arrow(P, [P[0] + grad[0], P[1] + grad[1]], "coral", "∇f"));
                items.push(
                    seg(P, [P[0] + grad[0], P[1]], "cyan", true),
                    seg([P[0] + grad[0], P[1]], [P[0] + grad[0], P[1] + grad[1]], "lime", true),
                );
                return {
                    items,
                    readouts: [
                        { label: L("height", "Höhe"), tex: `f(${r(P[0])}, ${r(P[1])}) = ${r(height)}`, tone: "gold" },
                        { label: "$f_x$", tex: `\\tfrac{x}{2} = ${r(grad[0])}`, tone: "cyan" },
                        { label: "$f_y$", tex: `\\tfrac{y}{2} = ${r(grad[1])}`, tone: "lime" },
                        {
                            label: L("steepest slope", "steilster Anstieg"),
                            tex: `|\\nabla f| = ${r(Math.hypot(...grad))}`,
                            tone: "coral",
                        },
                    ],
                    note:
                        P[0] === 0 && P[1] === 0
                            ? L(
                                  "Gradient zero: a critical point. Here it is the bottom of the bowl.",
                                  "Gradient null: ein kritischer Punkt. Hier ist es der Boden der Schüssel.",
                              )
                            : L(
                                  "The gradient is at right angles to the contour line through $P$.",
                                  "Der Gradient steht im rechten Winkel zur Höhenlinie durch $P$.",
                              ),
                };
            },
            caption: L(
                "A map of the bowl $f(x, y) = \\frac{x^2 + y^2}{4}$: the circles are contour lines. The red arrow is the gradient at $P$, built from the two partial derivatives (dashed). It always points straight uphill. Where does it vanish?",
                "Eine Karte der Schüssel $f(x, y) = \\frac{x^2 + y^2}{4}$: Die Kreise sind Höhenlinien. Der rote Pfeil ist der Gradient bei $P$, zusammengesetzt aus den beiden partiellen Ableitungen (gestrichelt). Er zeigt immer genau bergauf. Wo verschwindet er?",
            ),
        },
        mistakes: [
            L(
                "Differentiating the other variable too. For $f_x$ the $y$ is a **constant**: $(x^2 y)_x = 2xy$, and $(3y^2)_x = 0$.",
                "Die andere Variable mit ableiten. Für $f_x$ ist $y$ eine **Konstante**: $(x^2 y)_x = 2xy$, und $(3y^2)_x = 0$.",
            ),
            L(
                "Declaring a critical point an extremum without the Hessian. With $\\det H < 0$ it is a saddle: up in one direction, down in another.",
                "Einen kritischen Punkt ohne Hesse-Matrix zum Extremum erklären. Bei $\\det H < 0$ ist es ein Sattel: in einer Richtung bergauf, in einer anderen bergab.",
            ),
        ],
        checks: [
            ask(
                L("$f(x, y) = x^3 y^2$. $f_y = {?}$", "$f(x, y) = x^3 y^2$. $f_y = {?}$"),
                yes(
                    "$2x^3 y$",
                    L(
                        "$x^3$ is a constant factor; $y^2$ gives $2y$.",
                        "$x^3$ ist ein konstanter Faktor; $y^2$ ergibt $2y$.",
                    ),
                ),
                no("$3x^2 y^2$", L("That is $f_x$.", "Das ist $f_x$.")),
                no(
                    "$6x^2 y$",
                    L(
                        "Only $y$ is differentiated; $x^3$ stays as it is.",
                        "Abgeleitet wird nur nach $y$; $x^3$ bleibt, wie es ist.",
                    ),
                ),
            ),
            ask(
                L("In which direction does $\\nabla f$ point?", "In welche Richtung zeigt $\\nabla f$?"),
                yes(
                    L("steepest ascent", "steilster Anstieg"),
                    L("And its length is that steepest slope.", "Und seine Länge ist diese steilste Steigung."),
                ),
                no(
                    L("along the contour line", "entlang der Höhenlinie"),
                    L(
                        "Along a contour line the height does not change; the gradient is perpendicular to it.",
                        "Entlang einer Höhenlinie ändert sich die Höhe nicht; der Gradient steht senkrecht darauf.",
                    ),
                ),
                no(
                    L("towards the minimum", "zum Minimum"),
                    L("That is the opposite direction, $-\\nabla f$.", "Das ist die Gegenrichtung, $-\\nabla f$."),
                ),
            ),
        ],
        recap: [
            L(
                "$f_x$: differentiate with respect to $x$, treat $y$ as a constant.",
                "$f_x$: nach $x$ ableiten, $y$ wie eine Konstante behandeln.",
            ),
            L(
                "$\\nabla f = (f_x, f_y)$ points in the direction of steepest ascent.",
                "$\\nabla f = (f_x, f_y)$ zeigt in Richtung des steilsten Anstiegs.",
            ),
            L(
                "Critical points: $\\nabla f = \\vec{0}$; the Hessian decides their kind.",
                "Kritische Punkte: $\\nabla f = \\vec{0}$; die Hesse-Matrix entscheidet über ihre Art.",
            ),
        ],
    },

    "multiple-integrals": {
        idea: L(
            "A single integral adds up thin strips to get an area. A double integral does the same one dimension higher: it adds up thin columns over a region to get a **volume**, like the amount of earth in a hill. The trick for calculating is to slice. Cut the hill into slices parallel to one axis, find the area of each slice with an ordinary integral, then add up the slices with a second one. One variable at a time, the other one waits as a constant.",
            "Ein einfaches Integral summiert dünne Streifen zu einer Fläche. Ein Doppelintegral tut dasselbe eine Dimension höher: Es summiert dünne Säulen über einem Gebiet zu einem **Volumen**, etwa der Erdmenge eines Hügels. Der Trick beim Rechnen ist, in Scheiben zu schneiden. Schneide den Hügel in Scheiben parallel zu einer Achse, bestimme die Fläche jeder Scheibe mit einem gewöhnlichen Integral und summiere dann die Scheiben mit einem zweiten. Eine Variable nach der anderen, die andere wartet als Konstante.",
        ),
        examples: [
            ex(
                L("$\\int_0^2 \\int_0^1 (x + 2y)\\,dx\\,dy$", "$\\int_0^2 \\int_0^1 (x + 2y)\\,dx\\,dy$"),
                L(
                    "Inner integral over $x$, with $y$ as a constant: $\\left[\\frac{x^2}{2} + 2yx\\right]_0^1$.",
                    "Inneres Integral über $x$, $y$ als Konstante: $\\left[\\frac{x^2}{2} + 2yx\\right]_0^1$.",
                ),
                L(
                    "$= \\frac{1}{2} + 2y$. This is the area of the slice at position $y$.",
                    "$= \\frac{1}{2} + 2y$. Das ist die Fläche der Scheibe an der Stelle $y$.",
                ),
                L(
                    "Outer integral: $\\int_0^2 \\left(\\frac{1}{2} + 2y\\right) dy = \\left[\\frac{y}{2} + y^2\\right]_0^2$.",
                    "Äußeres Integral: $\\int_0^2 \\left(\\frac{1}{2} + 2y\\right) dy = \\left[\\frac{y}{2} + y^2\\right]_0^2$.",
                ),
                L("$= 1 + 4 = 5$.", "$= 1 + 4 = 5$."),
            ),
        ],
        lab: {
            view: [-1, 7, -1, 5],
            grid: 1,
            sliders: [
                { name: "a", label: L("width $a$", "Breite $a$"), min: 1, max: 6, step: 1, value: 4 },
                { name: "b", label: L("depth $b$", "Tiefe $b$"), min: 1, max: 4, step: 1, value: 3 },
                { name: "y", label: L("slice at $y$", "Scheibe bei $y$"), min: 0, max: 4, step: 0.5, value: 1 },
            ],
            scene: v => {
                const [a, b] = [v.a!, v.b!];
                const y0 = Math.min(v.y!, b);
                const slice = (a * a) / 2 + a * y0;
                const total = (a * a * b) / 2 + (a * b * b) / 2;
                return {
                    items: [
                        rect(0, 0, a, b, "cyan"),
                        seg([0, y0], [a, y0], "gold"),
                        dot([0, y0], "gold"),
                        dot([a, y0], "gold"),
                    ],
                    readouts: [
                        { label: L("height above the floor", "Höhe über dem Boden"), tex: "f(x, y) = x + y" },
                        {
                            label: L("area of the slice", "Fläche der Scheibe"),
                            tex: `\\int_0^{${a}} (x + ${r(y0)})\\,dx = ${r(slice)}`,
                            tone: "gold",
                        },
                        {
                            label: L("all slices: volume", "alle Scheiben: Volumen"),
                            tex: `\\int_0^{${b}} \\left(${r((a * a) / 2)} + ${a}y\\right) dy = ${r(total)}`,
                            tone: "lime",
                        },
                    ],
                    note:
                        v.y! > b
                            ? L(
                                  "The slice cannot lie outside the region: it stops at the edge.",
                                  "Die Scheibe kann nicht außerhalb des Gebiets liegen: Sie bleibt am Rand stehen.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "Seen from above: the yellow rectangle is the floor, and above every point the roof has the height $x + y$. The orange line marks one slice. Its area comes from the inner integral; moving the slice through the whole region and adding up is the outer integral.",
                "Von oben gesehen: Das gelbe Rechteck ist der Boden, und über jedem Punkt hat das Dach die Höhe $x + y$. Die orangefarbene Linie markiert eine Scheibe. Ihre Fläche liefert das innere Integral; die Scheibe durch das ganze Gebiet zu schieben und aufzusummieren ist das äußere Integral.",
            ),
        },
        mistakes: [
            L(
                "Mixing up the order of the bounds. The inner integral belongs to the inner differential: in $\\int_c^d \\int_a^b f\\,dx\\,dy$ the bounds $a$, $b$ are for $x$.",
                "Die Zuordnung der Grenzen verwechseln. Das innere Integral gehört zum inneren Differential: In $\\int_c^d \\int_a^b f\\,dx\\,dy$ gehören $a$, $b$ zu $x$.",
            ),
            L(
                "Integrating the “constant” variable too. In the inner integral over $x$, $y$ stays untouched: $\\int y\\,dx = yx$.",
                "Die „konstante“ Variable mitintegrieren. Im inneren Integral über $x$ bleibt $y$ unangetastet: $\\int y\\,dx = yx$.",
            ),
            L(
                "Forgetting the factor $r$ in polar coordinates: $dx\\,dy = r\\,dr\\,d\\varphi$. Without it a disc of radius 1 would have the area $2\\pi$.",
                "Den Faktor $r$ in Polarkoordinaten vergessen: $dx\\,dy = r\\,dr\\,d\\varphi$. Ohne ihn hätte die Kreisscheibe mit Radius 1 die Fläche $2\\pi$.",
            ),
        ],
        checks: [
            ask(
                L("$\\int_0^3 \\int_0^2 1\\,dx\\,dy = {?}$", "$\\int_0^3 \\int_0^2 1\\,dx\\,dy = {?}$"),
                yes(
                    "$6$",
                    L(
                        "Height 1 over a 2 by 3 rectangle: just its area.",
                        "Höhe 1 über einem Rechteck 2 mal 3: einfach dessen Fläche.",
                    ),
                ),
                no("$5$", L("The sides are multiplied, not added.", "Die Seiten werden malgenommen, nicht addiert.")),
                no(
                    "$1$",
                    L("1 is the height; the floor has the area 6.", "1 ist die Höhe; der Boden hat die Fläche 6."),
                ),
            ),
            ask(
                L(
                    "$\\int_0^1 \\int_0^1 x \\cdot y\\,dx\\,dy = {?}$",
                    "$\\int_0^1 \\int_0^1 x \\cdot y\\,dx\\,dy = {?}$",
                ),
                yes(
                    "$\\frac{1}{4}$",
                    L(
                        "A product: $\\int_0^1 x\\,dx \\cdot \\int_0^1 y\\,dy = \\frac{1}{2} \\cdot \\frac{1}{2}$.",
                        "Ein Produkt: $\\int_0^1 x\\,dx \\cdot \\int_0^1 y\\,dy = \\frac{1}{2} \\cdot \\frac{1}{2}$.",
                    ),
                ),
                no(
                    "$\\frac{1}{2}$",
                    L("That is only one of the two integrals.", "Das ist nur eines der beiden Integrale."),
                ),
                no(
                    "$1$",
                    L(
                        "The roof $xy$ reaches the height 1 only in one corner.",
                        "Das Dach $xy$ erreicht die Höhe 1 nur in einer Ecke.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "A double integral is the volume under a surface.",
                "Ein Doppelintegral ist das Volumen unter einer Fläche.",
            ),
            L(
                "Inner integral first, the other variable is a constant.",
                "Erst das innere Integral, die andere Variable ist konstant.",
            ),
            L(
                "Polar coordinates: $dx\\,dy = r\\,dr\\,d\\varphi$.",
                "Polarkoordinaten: $dx\\,dy = r\\,dr\\,d\\varphi$.",
            ),
        ],
    },

    "differential-equations": {
        idea: L(
            "Often you do not know a quantity itself, but you know the **rule by which it changes**. The more bacteria, the faster they multiply. The hotter the coffee, the faster it cools. A differential equation writes down such a rule: it links a function to its own rate of change. Solving it means finding the function that obeys the rule. Picture a field of little arrows that say at every point “go this way”; a solution is a curve that follows the arrows, and the starting value picks out which one.",
            "Oft kennst du eine Größe selbst nicht, aber du kennst die **Regel, nach der sie sich ändert**. Je mehr Bakterien, desto schneller vermehren sie sich. Je heißer der Kaffee, desto schneller kühlt er ab. Eine Differentialgleichung schreibt so eine Regel auf: Sie verknüpft eine Funktion mit ihrer eigenen Änderungsrate. Sie zu lösen heißt, die Funktion zu finden, die der Regel gehorcht. Stell dir ein Feld kleiner Pfeile vor, die an jedem Punkt „hier entlang“ sagen; eine Lösung ist eine Kurve, die den Pfeilen folgt, und der Anfangswert wählt aus, welche.",
        ),
        examples: [
            ex(
                L(
                    "$y' = \\dfrac{x}{y}$ with $y(0) = 2$ (separation of variables)",
                    "$y' = \\dfrac{x}{y}$ mit $y(0) = 2$ (Trennung der Variablen)",
                ),
                L(
                    "Write $y' = \\frac{dy}{dx}$ and sort: all $y$ to the left, all $x$ to the right. $y\\,dy = x\\,dx$.",
                    "Schreibe $y' = \\frac{dy}{dx}$ und sortiere: alle $y$ nach links, alle $x$ nach rechts. $y\\,dy = x\\,dx$.",
                ),
                L(
                    "Integrate both sides: $\\frac{y^2}{2} = \\frac{x^2}{2} + C$.",
                    "Beide Seiten integrieren: $\\frac{y^2}{2} = \\frac{x^2}{2} + C$.",
                ),
                L(
                    "Initial value: $\\frac{4}{2} = 0 + C$, so $C = 2$.",
                    "Anfangswert: $\\frac{4}{2} = 0 + C$, also $C = 2$.",
                ),
                L(
                    "$y^2 = x^2 + 4$, so $y = \\sqrt{x^2 + 4}$ (positive, because $y(0) = 2$).",
                    "$y^2 = x^2 + 4$, also $y = \\sqrt{x^2 + 4}$ (positiv, weil $y(0) = 2$).",
                ),
            ),
        ],
        lab: {
            view: [-4, 4, -4, 4],
            sliders: [{ name: "k", label: L("rate $k$", "Rate $k$"), min: -1, max: 1, step: 0.25, value: 0.5 }],
            points: [
                {
                    name: "P",
                    at: [0, 1],
                    snap: 0.5,
                    tone: "gold",
                    label: L("Start", "Start", "where the curve begins"),
                },
            ],
            scene: (v, p) => {
                const k = v.k!;
                const P = p.P!;
                const items: FigureItem[] = [];
                for (let x = -3.5; x <= 3.5; x += 1) {
                    for (let y = -3.5; y <= 3.5; y += 1) {
                        const slope = k * y;
                        const run = 0.3 / Math.hypot(1, slope);
                        items.push(seg([x - run, y - run * slope], [x + run, y + run * slope], "ink"));
                    }
                }
                items.push(fn(`(${P[1]})*e^((${k})*(x - (${P[0]})))`, "cyan"));
                return {
                    items,
                    readouts: [
                        { label: L("rule", "Regel"), tex: `y' = ${r(k)} \\cdot y` },
                        {
                            label: L("slope at the start", "Steigung am Start"),
                            tex: `${r(k)} \\cdot ${br(P[1])} = ${r(k * P[1])}`,
                            tone: "gold",
                        },
                        {
                            label: L("solution", "Lösung"),
                            tex: `y = ${r(P[1])} \\cdot e^{${r(k)}(x ${plus(-P[0])})}`,
                            tone: "cyan",
                        },
                    ],
                    note:
                        P[1] === 0
                            ? L(
                                  "Start at 0: nothing is there, so nothing grows. $y = 0$ is a solution too.",
                                  "Start bei 0: Nichts ist da, also wächst nichts. Auch $y = 0$ ist eine Lösung.",
                              )
                            : k === 0
                              ? L(
                                    "Rate 0: no change, a horizontal line.",
                                    "Rate 0: keine Änderung, eine waagerechte Gerade.",
                                )
                              : k > 0
                                ? L(
                                      "Growth: the further $y$ is from 0, the steeper the lines.",
                                      "Wachstum: Je weiter $y$ von 0 weg ist, desto steiler die Striche.",
                                  )
                                : L(
                                      "Decay: every solution creeps towards 0.",
                                      "Zerfall: Jede Lösung kriecht auf 0 zu.",
                                  ),
                };
            },
            caption: L(
                "The short lines show the slope the rule $y' = ky$ demands at each point. The yellow curve is the solution through the orange start point: it follows the lines everywhere. Drag the start point and change $k$.",
                "Die kurzen Striche zeigen die Steigung, die die Regel $y' = ky$ an jedem Punkt verlangt. Die gelbe Kurve ist die Lösung durch den orangefarbenen Startpunkt: Sie folgt den Strichen überall. Zieh den Startpunkt und ändere $k$.",
            ),
        },
        mistakes: [
            L(
                "Adding the constant too late. With separation of variables, $C$ appears when you integrate, before solving for $y$: $\\ln|y| = kx + C$ gives $y = \\tilde{C} e^{kx}$, not $e^{kx} + C$.",
                "Die Konstante zu spät dazuschreiben. Bei der Trennung der Variablen entsteht $C$ beim Integrieren, vor dem Auflösen nach $y$: Aus $\\ln|y| = kx + C$ wird $y = \\tilde{C} e^{kx}$, nicht $e^{kx} + C$.",
            ),
            L(
                "Forgetting the initial value. Without it you have a whole family of solutions, not one.",
                "Den Anfangswert vergessen. Ohne ihn hast du eine ganze Schar von Lösungen, nicht eine.",
            ),
            L(
                "Not checking. Every solution can be tested by differentiating and substituting into the equation.",
                "Keine Probe machen. Jede Lösung lässt sich durch Ableiten und Einsetzen in die Gleichung prüfen.",
            ),
        ],
        checks: [
            ask(
                L("Which function solves $y' = 2y$ with $y(0) = 5$?", "Welche Funktion löst $y' = 2y$ mit $y(0) = 5$?"),
                yes(
                    "$y = 5e^{2x}$",
                    L("$y' = 10e^{2x} = 2y$, and $y(0) = 5$.", "$y' = 10e^{2x} = 2y$, und $y(0) = 5$."),
                ),
                no(
                    "$y = e^{2x} + 5$",
                    L("$y(0) = 6$, and $y' = 2e^{2x}$ is not $2y$.", "$y(0) = 6$, und $y' = 2e^{2x}$ ist nicht $2y$."),
                ),
                no("$y = 2e^{5x}$", L("Rate and start value are swapped.", "Rate und Anfangswert sind vertauscht.")),
            ),
            ask(
                L(
                    "Euler's method with step $h$ computes the next value as …",
                    "Das Euler-Verfahren mit Schrittweite $h$ berechnet den nächsten Wert als …",
                ),
                yes(
                    "$y_{n+1} = y_n + h \\cdot y'_n$",
                    L(
                        "Follow the current slope for one small step.",
                        "Der aktuellen Steigung einen kleinen Schritt folgen.",
                    ),
                ),
                no(
                    "$y_{n+1} = y_n \\cdot h$",
                    L(
                        "The slope must come in: old value plus step times slope.",
                        "Die Steigung muss vorkommen: alter Wert plus Schritt mal Steigung.",
                    ),
                ),
                no(
                    "$y_{n+1} = y'_n + h$",
                    L(
                        "That adds a step length to a slope; the units do not fit.",
                        "Das addiert eine Schrittweite zu einer Steigung; die Einheiten passen nicht.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "A differential equation links a function to its derivatives.",
                "Eine Differentialgleichung verknüpft eine Funktion mit ihren Ableitungen.",
            ),
            L(
                "$y' = ky$ has the solutions $y = Ce^{kx}$; the initial value fixes $C$.",
                "$y' = ky$ hat die Lösungen $y = Ce^{kx}$; der Anfangswert legt $C$ fest.",
            ),
            L(
                "Separation of variables: $y$ to one side, $x$ to the other, integrate both.",
                "Trennung der Variablen: $y$ auf eine Seite, $x$ auf die andere, beide integrieren.",
            ),
        ],
    },

    distributions: {
        idea: L(
            "How likely is it that a person is **exactly** 1.750000… m tall? Zero. With measured quantities, single values have no probability; only ranges do: “between 1.70 and 1.80 m”. So instead of bars there is a curve, the density, and **probability is area under it**. The most famous curve is the bell of the normal distribution. It appears whenever many small random influences add up: heights, measurement errors, exam results.",
            "Wie wahrscheinlich ist es, dass ein Mensch **genau** 1,750000… m groß ist? Null. Bei Messgrößen haben einzelne Werte keine Wahrscheinlichkeit; nur Bereiche haben eine: „zwischen 1,70 und 1,80 m“. Statt Balken gibt es also eine Kurve, die Dichte, und **Wahrscheinlichkeit ist Fläche darunter**. Die berühmteste Kurve ist die Glocke der Normalverteilung. Sie taucht immer auf, wenn sich viele kleine zufällige Einflüsse addieren: Körpergrößen, Messfehler, Prüfungsergebnisse.",
        ),
        examples: [
            ex(
                L(
                    "IQ is normal with $\\mu = 100$, $\\sigma = 15$. What share lies above 130?",
                    "Der IQ ist normalverteilt mit $\\mu = 100$, $\\sigma = 15$. Welcher Anteil liegt über 130?",
                ),
                L(
                    "z-score: $z = \\frac{130 - 100}{15} = 2$. So 130 is two standard deviations above the mean.",
                    "z-Wert: $z = \\frac{130 - 100}{15} = 2$. 130 liegt also zwei Standardabweichungen über dem Mittelwert.",
                ),
                L(
                    "About 95 % lie within $\\mu \\pm 2\\sigma$, so 5 % lie outside.",
                    "Etwa 95 % liegen in $\\mu \\pm 2\\sigma$, also 5 % außerhalb.",
                ),
                L(
                    "The bell is symmetric: half of that on each side.",
                    "Die Glocke ist symmetrisch: auf jeder Seite die Hälfte davon.",
                ),
                L("About $2.5\\,\\%$ are above 130.", "Etwa $2.5\\,\\%$ liegen über 130."),
            ),
        ],
        lab: {
            view: [-4, 4, -0.08, 0.5],
            grid: 1,
            points: [
                { name: "A", at: [-1, 0], axis: "x", snap: 0.5, tone: "cyan", label: "a" },
                { name: "B", at: [1, 0], axis: "x", snap: 0.5, tone: "gold", label: "b" },
            ],
            scene: (_, p) => {
                const [lo, hi] = [Math.min(p.A![0], p.B![0]), Math.max(p.A![0], p.B![0])];
                const density = "1/sqrt(2*pi)*e^(-x^2/2)";
                const items: FigureItem[] = [fn(density, "cyan")];
                if (hi > lo) items.push({ kind: "area", expr: density, from: lo, to: hi, tone: "lime" });
                const share = phi(hi) - phi(lo);
                return {
                    items,
                    readouts: [
                        {
                            label: L("range in standard deviations", "Bereich in Standardabweichungen"),
                            tex: `${r(lo)} \\le z \\le ${r(hi)}`,
                        },
                        {
                            label: L("probability", "Wahrscheinlichkeit"),
                            tex: `P = ${r(share * 100, 1)}\\,\\%`,
                            tone: "lime",
                        },
                    ],
                    note:
                        lo === hi
                            ? L(
                                  "A single value has no width and so no area: probability 0.",
                                  "Ein einzelner Wert hat keine Breite und damit keine Fläche: Wahrscheinlichkeit 0.",
                              )
                            : lo === -hi && hi === 1
                              ? L(
                                    "One standard deviation to each side: about 68 %.",
                                    "Eine Standardabweichung nach jeder Seite: etwa 68 %.",
                                )
                              : lo === -hi && hi === 2
                                ? L(
                                      "Two standard deviations to each side: about 95 %.",
                                      "Zwei Standardabweichungen nach jeder Seite: etwa 95 %.",
                                  )
                                : lo === -hi && hi === 3
                                  ? L(
                                        "Three standard deviations: about 99.7 %, almost everything.",
                                        "Drei Standardabweichungen: etwa 99,7 %, fast alles.",
                                    )
                                  : undefined,
                };
            },
            caption: L(
                "The standard normal curve: the x-axis counts standard deviations from the mean. Drag the bounds; the green area is the probability of landing between them. Check the 68–95–99.7 rule with $\\pm 1$, $\\pm 2$, $\\pm 3$.",
                "Die Standardnormalkurve: Die x-Achse zählt Standardabweichungen vom Mittelwert. Zieh die Grenzen; die grüne Fläche ist die Wahrscheinlichkeit, dazwischen zu landen. Prüf die 68–95–99,7-Regel mit $\\pm 1$, $\\pm 2$, $\\pm 3$.",
            ),
        },
        mistakes: [
            L(
                "Reading the height of the density as a probability. Only **areas** are probabilities; a density may even be larger than 1.",
                "Die Höhe der Dichte als Wahrscheinlichkeit lesen. Nur **Flächen** sind Wahrscheinlichkeiten; eine Dichte darf sogar größer als 1 sein.",
            ),
            L(
                "Forgetting to standardise: the 68–95–99.7 rule is about distances in units of $\\sigma$, so first compute $z = \\frac{x - \\mu}{\\sigma}$.",
                "Das Standardisieren vergessen: Die 68–95–99,7-Regel handelt von Abständen in Einheiten von $\\sigma$, also zuerst $z = \\frac{x - \\mu}{\\sigma}$ berechnen.",
            ),
            L(
                "Taking “within $\\pm 2\\sigma$” for one-sided. 95 % inside means $2.5\\,\\%$ in **each** tail.",
                "„Innerhalb $\\pm 2\\sigma$“ für einseitig halten. 95 % innen heißt $2.5\\,\\%$ in **jedem** Ausläufer.",
            ),
        ],
        checks: [
            ask(
                L(
                    "$\\mu = 20$, $\\sigma = 4$. The z-score of $x = 14$ is …",
                    "$\\mu = 20$, $\\sigma = 4$. Der z-Wert von $x = 14$ ist …",
                ),
                yes(
                    "$-1.5$",
                    L(
                        "$\\frac{14 - 20}{4}$: one and a half standard deviations below the mean.",
                        "$\\frac{14 - 20}{4}$: anderthalb Standardabweichungen unter dem Mittelwert.",
                    ),
                ),
                no(
                    "$1.5$",
                    L(
                        "14 is below the mean: the sign is negative.",
                        "14 liegt unter dem Mittelwert: Das Vorzeichen ist negativ.",
                    ),
                ),
                no(
                    "$-6$",
                    L(
                        "That is the distance; divide it by $\\sigma$.",
                        "Das ist der Abstand; teile ihn noch durch $\\sigma$.",
                    ),
                ),
            ),
            ask(
                L("The total area under every density is …", "Die Gesamtfläche unter jeder Dichte ist …"),
                yes("$1$", L("Some value certainly occurs: 100 %.", "Irgendein Wert tritt sicher ein: 100 %.")),
                no(
                    "$\\mu$",
                    L(
                        "The mean is the balance point, not the area.",
                        "Der Mittelwert ist der Schwerpunkt, nicht die Fläche.",
                    ),
                ),
                no(
                    L("it depends on $\\sigma$", "das hängt von $\\sigma$ ab"),
                    L(
                        "A wider bell is flatter; the area stays 1.",
                        "Eine breitere Glocke ist flacher; die Fläche bleibt 1.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Probability is area under the density; the total area is 1.",
                "Wahrscheinlichkeit ist Fläche unter der Dichte; die Gesamtfläche ist 1.",
            ),
            L(
                "Normal distribution: about 68 %, 95 %, 99.7 % within 1, 2, 3 standard deviations.",
                "Normalverteilung: etwa 68 %, 95 %, 99,7 % innerhalb von 1, 2, 3 Standardabweichungen.",
            ),
            L(
                "Standardise with $z = \\frac{x - \\mu}{\\sigma}$.",
                "Standardisieren mit $z = \\frac{x - \\mu}{\\sigma}$.",
            ),
        ],
    },

    "newton-method": {
        idea: L(
            "Most equations have no handy formula for their solution. $x^3 - 2x - 2 = 0$? $\\cos x = x$? Rearranging does not get you there. But computers solve them in microseconds, by clever guessing. Newton's method starts with a guess, replaces the curve by its **tangent** there (a line is easy to solve), and takes the tangent's zero as the next, better guess. Repeat. Near the solution the number of correct digits roughly doubles with every step.",
            "Für die meisten Gleichungen gibt es keine handliche Lösungsformel. $x^3 - 2x - 2 = 0$? $\\cos x = x$? Mit Umstellen kommst du nicht weiter. Aber Computer lösen sie in Mikrosekunden, durch geschicktes Raten. Das Newton-Verfahren beginnt mit einem Schätzwert, ersetzt die Kurve dort durch ihre **Tangente** (eine Gerade ist leicht zu lösen) und nimmt die Nullstelle der Tangente als nächsten, besseren Schätzwert. Wiederholen. Nahe der Lösung verdoppelt sich die Zahl der richtigen Stellen ungefähr mit jedem Schritt.",
        ),
        examples: [
            ex(
                L(
                    "$\\sqrt{10}$ as the zero of $f(x) = x^2 - 10$, starting at $x_0 = 3$",
                    "$\\sqrt{10}$ als Nullstelle von $f(x) = x^2 - 10$, Start bei $x_0 = 3$",
                ),
                L(
                    "$f'(x) = 2x$, so $x_{n+1} = x_n - \\frac{x_n^2 - 10}{2x_n}$.",
                    "$f'(x) = 2x$, also $x_{n+1} = x_n - \\frac{x_n^2 - 10}{2x_n}$.",
                ),
                L("$x_1 = 3 - \\frac{9 - 10}{6} = 3.1667$.", "$x_1 = 3 - \\frac{9 - 10}{6} = 3.1667$."),
                L(
                    "$x_2 = 3.1667 - \\frac{10.0278 - 10}{6.3333} = 3.16228$.",
                    "$x_2 = 3.1667 - \\frac{10.0278 - 10}{6.3333} = 3.16228$.",
                ),
                L(
                    "Exact: $\\sqrt{10} = 3.162278\\ldots$ Five correct decimals after two steps.",
                    "Exakt: $\\sqrt{10} = 3.162278\\ldots$ Fünf richtige Nachkommastellen nach zwei Schritten.",
                ),
            ),
        ],
        lab: {
            view: [-5, 5, -5, 5],
            sliders: [
                { name: "n", label: L("number of steps", "Anzahl der Schritte"), min: 0, max: 5, step: 1, value: 1 },
            ],
            points: [{ name: "P", at: [4, 0], axis: "x", snap: 0.5, tone: "gold", label: "x₀" }],
            scene: (v, p) => {
                const steps = v.n!;
                const f = (x: number) => 0.25 * x ** 3 - x - 1;
                const df = (x: number) => 0.75 * x * x - 1;
                const items: FigureItem[] = [fn("0.25x^3 - x - 1", "cyan")];
                const xs = [p.P![0]];
                let failed = false;
                for (let step = 0; step < steps; step += 1) {
                    const x = xs[xs.length - 1]!;
                    const slope = df(x);
                    if (Math.abs(slope) < 1e-9) {
                        failed = true;
                        break;
                    }
                    const next = x - f(x) / slope;
                    if (!Number.isFinite(next) || Math.abs(next) > 1e3) {
                        failed = true;
                        break;
                    }
                    items.push(
                        seg([x, 0], [x, f(x)], "ink", true),
                        seg([x, f(x)], [next, 0], "gold"),
                        dot([next, 0], "coral"),
                    );
                    xs.push(next);
                }
                const last = xs[xs.length - 1]!;
                return {
                    items,
                    readouts: [
                        {
                            label: L("guesses", "Schätzwerte"),
                            tex: xs
                                .map((x, index) => `x_{${index}} = ${r(x, 4)}`)
                                .slice(-3)
                                .join(",\\ "),
                        },
                        {
                            label: L("how close to zero", "wie nah an null"),
                            tex: `f(${r(last, 4)}) = ${r(f(last), 5)}`,
                            tone: Math.abs(f(last)) < 0.001 ? "lime" : "coral",
                        },
                    ],
                    note: failed
                        ? L(
                              "Horizontal tangent: it never meets the x-axis, the method breaks down here.",
                              "Waagerechte Tangente: Sie trifft die x-Achse nie, hier bricht das Verfahren ab.",
                          )
                        : Math.abs(f(last)) < 0.001
                          ? L(
                                "Arrived: the guess is a zero to three decimal places.",
                                "Angekommen: Der Schätzwert ist auf drei Nachkommastellen eine Nullstelle.",
                            )
                          : Math.abs(last) > 5
                            ? L(
                                  "The guess has jumped far away: a bad start near a flat part of the curve.",
                                  "Der Schätzwert ist weit weggesprungen: ein schlechter Start nahe einer flachen Stelle der Kurve.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "From each guess go straight up or down to the curve and follow the orange tangent back to the axis: that is the next guess. Add steps one at a time. Then move the start $x_0$ towards 1, where the curve is almost flat, and see what happens.",
                "Geh von jedem Schätzwert senkrecht nach oben oder unten bis zur Kurve und folg der orangefarbenen Tangente zurück zur Achse: Das ist der nächste Schätzwert. Nimm Schritt für Schritt dazu. Schieb dann den Start $x_0$ in Richtung 1, wo die Kurve fast flach ist, und sieh, was passiert.",
            ),
        },
        mistakes: [
            L(
                "Adding instead of subtracting: $x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}$, with a minus.",
                "Addieren statt subtrahieren: $x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}$, mit Minus.",
            ),
            L(
                "Fraction upside down: the function value is on top, the derivative below.",
                "Den Bruch verkehrt herum schreiben: Der Funktionswert steht oben, die Ableitung unten.",
            ),
            L(
                "Starting where $f'$ is (nearly) zero. The tangent is then almost horizontal and throws the next guess far away.",
                "Dort starten, wo $f'$ (fast) null ist. Die Tangente ist dann fast waagerecht und wirft den nächsten Schätzwert weit weg.",
            ),
        ],
        checks: [
            ask(
                L(
                    "$f(x) = x^2 - 5$, $x_0 = 2$. One Newton step gives $x_1 = {?}$",
                    "$f(x) = x^2 - 5$, $x_0 = 2$. Ein Newton-Schritt ergibt $x_1 = {?}$",
                ),
                yes("$2.25$", L("$2 - \\frac{4 - 5}{4} = 2 + 0.25$.", "$2 - \\frac{4 - 5}{4} = 2 + 0.25$.")),
                no(
                    "$1.75$",
                    L(
                        "$f(2) = -1$ is negative, so subtracting the fraction moves to the right.",
                        "$f(2) = -1$ ist negativ, also führt das Abziehen des Bruchs nach rechts.",
                    ),
                ),
                no(
                    "$6$",
                    L(
                        "That is $2 - \\frac{4}{-1}$: value and derivative are swapped.",
                        "Das ist $2 - \\frac{4}{-1}$: Wert und Ableitung sind vertauscht.",
                    ),
                ),
            ),
            ask(
                L(
                    "Bisection instead of Newton: what does it need to start?",
                    "Bisektion statt Newton: Was braucht sie zum Start?",
                ),
                yes(
                    L(
                        "two points where $f$ has different signs",
                        "zwei Stellen, an denen $f$ verschiedene Vorzeichen hat",
                    ),
                    L(
                        "Then a zero lies in between, and halving the interval keeps it trapped.",
                        "Dann liegt dazwischen eine Nullstelle, und Halbieren des Intervalls hält sie gefangen.",
                    ),
                ),
                no(
                    L("the derivative $f'$", "die Ableitung $f'$"),
                    L("Newton needs it; bisection does not.", "Die braucht Newton; die Bisektion nicht."),
                ),
                no(
                    L("a good first guess", "einen guten ersten Schätzwert"),
                    L(
                        "Bisection is slow but always works once the sign change is found.",
                        "Die Bisektion ist langsam, funktioniert aber immer, sobald der Vorzeichenwechsel gefunden ist.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "$x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}$: follow the tangent to the axis.",
                "$x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}$: der Tangente bis zur Achse folgen.",
            ),
            L(
                "Near a simple zero the correct digits roughly double per step.",
                "Nahe einer einfachen Nullstelle verdoppeln sich die richtigen Stellen etwa pro Schritt.",
            ),
            L(
                "It fails for $f'(x_n) = 0$ or a start too far away.",
                "Es scheitert bei $f'(x_n) = 0$ oder einem zu weit entfernten Start.",
            ),
        ],
    },
};
