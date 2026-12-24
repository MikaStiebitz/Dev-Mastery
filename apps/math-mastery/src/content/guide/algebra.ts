import type { FigureItem, Guide } from "../types";
import { ask, br, dot, ex, fn, L, no, numberLine, plus, poly, r, rect, seg, txt, yes } from "./kit";

export const ALGEBRA_GUIDE: Record<string, Guide> = {
    "variables-terms": {
        idea: L(
            "A recipe says “2 eggs per person”. For 3 people that is 6, for 5 it is 10. Instead of a table for every number of guests you write $2 \\cdot p$ once. That is all a variable is: a **placeholder for a number you do not want to fix yet**. An expression is a calculation with such placeholders, and collecting like terms is ordinary counting: 3 boxes plus 5 boxes are 8 boxes, whatever is in a box.",
            "Im Rezept steht „2 Eier pro Person“. Für 3 Personen sind das 6, für 5 sind es 10. Statt einer Tabelle für jede Gästezahl schreibst du einmal $2 \\cdot p$. Mehr ist eine Variable nicht: ein **Platzhalter für eine Zahl, die du noch nicht festlegen willst**. Ein Term ist eine Rechnung mit solchen Platzhaltern, und Zusammenfassen ist gewöhnliches Zählen: 3 Kisten plus 5 Kisten sind 8 Kisten, egal was in einer Kiste steckt.",
        ),
        examples: [
            ex(
                L("Simplify $5x - 3 + 2x^2 - 8x + 7$", "Fasse zusammen: $5x - 3 + 2x^2 - 8x + 7$"),
                L(
                    "Sort by kind, each term keeps the sign in front of it: $2x^2$ | $5x - 8x$ | $-3 + 7$.",
                    "Sortiere nach Art, jeder Term behält das Vorzeichen vor sich: $2x^2$ | $5x - 8x$ | $-3 + 7$.",
                ),
                L("The $x$ terms: $5x - 8x = -3x$.", "Die $x$-Terme: $5x - 8x = -3x$."),
                L("The numbers: $-3 + 7 = 4$.", "Die Zahlen: $-3 + 7 = 4$."),
                L(
                    "$x^2$ has no partner and stays: $2x^2 - 3x + 4$.",
                    "$x^2$ hat keinen Partner und bleibt stehen: $2x^2 - 3x + 4$.",
                ),
            ),
        ],
        lab: {
            view: [0, 42, -6, 6],
            axes: false,
            grid: 0,
            sliders: [
                { name: "x", label: L("value of $x$", "Wert von $x$"), min: 0, max: 8, step: 1, value: 4 },
                { name: "a", label: L("how many $x$", "wie viele $x$"), min: 1, max: 4, step: 1, value: 3 },
                { name: "b", label: L("the number added", "die addierte Zahl"), min: 0, max: 8, step: 1, value: 2 },
            ],
            scene: v => {
                const [x, a, b] = [v.x!, v.a!, v.b!];
                const items: FigureItem[] = [...numberLine(0, 40, 1, 5)];
                for (let index = 0; index < a; index += 1) {
                    if (x > 0)
                        items.push(
                            rect(index * x, 1.2, (index + 1) * x, 3.2, "cyan"),
                            txt([(index + 0.5) * x, 4.2], "x", "cyan"),
                        );
                }
                if (b > 0)
                    items.push(rect(a * x, 1.2, a * x + b, 3.2, "gold"), txt([a * x + b / 2, 4.2], String(b), "gold"));
                return {
                    items,
                    readouts: [
                        { label: L("expression", "Term"), tex: `${a}x + ${b}` },
                        {
                            label: L("with the value", "mit dem Wert"),
                            tex: `${a} \\cdot ${x} + ${b} = ${a * x + b}`,
                            tone: "lime",
                        },
                    ],
                };
            },
            caption: L(
                "Each yellow block is one $x$, the orange block is the fixed number. Change the value of $x$: the expression stays the same, its value changes. That is the difference between an expression and a number.",
                "Jeder gelbe Block ist ein $x$, der orangefarbene Block die feste Zahl. Ändere den Wert von $x$: Der Term bleibt derselbe, sein Wert ändert sich. Das ist der Unterschied zwischen einem Term und einer Zahl.",
            ),
        },
        mistakes: [
            L(
                "Adding unlike terms: $3x + 5$ is not $8x$, and $3x + 5x^2$ is not $8x^3$. Only terms with exactly the same variable part combine.",
                "Ungleichartige Terme addieren: $3x + 5$ ist nicht $8x$, und $3x + 5x^2$ ist nicht $8x^3$. Nur Terme mit genau demselben Variablenteil lassen sich zusammenfassen.",
            ),
            L(
                "Losing a sign when sorting. The sign belongs to the term **behind** it: in $4a - a + 2b$ the second term is $-a$.",
                "Beim Sortieren ein Vorzeichen verlieren. Das Vorzeichen gehört zum Term **dahinter**: In $4a - a + 2b$ heißt der zweite Term $-a$.",
            ),
            L(
                "Substituting a negative number without brackets: for $x = -2$, $x^2$ is $(-2)^2 = 4$, not $-2^2 = -4$.",
                "Eine negative Zahl ohne Klammer einsetzen: Für $x = -2$ ist $x^2$ gleich $(-2)^2 = 4$, nicht $-2^2 = -4$.",
            ),
        ],
        checks: [
            ask(
                L("$7a - 2a + a = {?}$", "$7a - 2a + a = {?}$"),
                no(
                    "$5a$",
                    L(
                        "The single $a$ at the end is $1a$ and counts too.",
                        "Das einzelne $a$ am Ende ist $1a$ und zählt mit.",
                    ),
                ),
                yes("$6a$", L("$7 - 2 + 1 = 6$.", "$7 - 2 + 1 = 6$.")),
                no(
                    "$6a^3$",
                    L(
                        "Adding does not change the power. That would be multiplying.",
                        "Addieren ändert die Potenz nicht. Das wäre Malnehmen.",
                    ),
                ),
            ),
            ask(
                L("What is $2x^2 - 1$ for $x = -3$?", "Was ist $2x^2 - 1$ für $x = -3$?"),
                yes("$17$", L("$2 \\cdot (-3)^2 - 1 = 2 \\cdot 9 - 1$.", "$2 \\cdot (-3)^2 - 1 = 2 \\cdot 9 - 1$.")),
                no(
                    "$-19$",
                    L("$(-3)^2$ is $+9$: the minus is squared too.", "$(-3)^2$ ist $+9$: Das Minus wird mitquadriert."),
                ),
                no(
                    "$35$",
                    L(
                        "Square first, then times 2: not $(2 \\cdot (-3))^2$.",
                        "Erst quadrieren, dann mal 2: nicht $(2 \\cdot (-3))^2$.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "A variable is a placeholder for a number. An expression becomes a number once you substitute.",
                "Eine Variable ist ein Platzhalter für eine Zahl. Ein Term wird zur Zahl, sobald du einsetzt.",
            ),
            L(
                "Only like terms combine: $3x + 5x = 8x$.",
                "Nur gleichartige Terme lassen sich zusammenfassen: $3x + 5x = 8x$.",
            ),
            L(
                "Put negative numbers in brackets when you substitute.",
                "Negative Zahlen beim Einsetzen in Klammern schreiben.",
            ),
        ],
    },

    expand: {
        idea: L(
            "To work out $7 \\cdot 13$ in your head you think $7 \\cdot 10 + 7 \\cdot 3$. That is expanding a bracket: $7 \\cdot (10 + 3)$. Picture a rectangle 7 wide and $10 + 3$ long, cut into two pieces: the whole area is the sum of the parts. The same picture, read backwards, is factoring: seeing that two pieces share a side and gluing them into one rectangle.",
            "Um $7 \\cdot 13$ im Kopf zu rechnen, denkst du $7 \\cdot 10 + 7 \\cdot 3$. Das ist Ausmultiplizieren: $7 \\cdot (10 + 3)$. Stell dir ein Rechteck vor, 7 breit und $10 + 3$ lang, in zwei Stücke geschnitten: Die ganze Fläche ist die Summe der Teile. Dasselbe Bild rückwärts gelesen ist Ausklammern: sehen, dass zwei Stücke eine Seite gemeinsam haben, und sie zu einem Rechteck zusammenkleben.",
        ),
        examples: [
            ex(
                L("Expand $(2x - 3)(x + 5)$", "Multipliziere aus: $(2x - 3)(x + 5)$"),
                L(
                    "Each term of the first bracket times each of the second: four products.",
                    "Jeder Term der ersten Klammer mal jeden der zweiten: vier Produkte.",
                ),
                L("$2x \\cdot x = 2x^2$ and $2x \\cdot 5 = 10x$.", "$2x \\cdot x = 2x^2$ und $2x \\cdot 5 = 10x$."),
                L("$-3 \\cdot x = -3x$ and $-3 \\cdot 5 = -15$.", "$-3 \\cdot x = -3x$ und $-3 \\cdot 5 = -15$."),
                L(
                    "Collect: $2x^2 + 10x - 3x - 15 = 2x^2 + 7x - 15$.",
                    "Zusammenfassen: $2x^2 + 10x - 3x - 15 = 2x^2 + 7x - 15$.",
                ),
            ),
            ex(
                L("Factor $12x^2 - 8x$", "Klammere aus: $12x^2 - 8x$"),
                L(
                    "What do both terms share? The number 4 and one $x$.",
                    "Was haben beide Terme gemeinsam? Die Zahl 4 und ein $x$.",
                ),
                L(
                    "Divide each term by $4x$: $12x^2 : 4x = 3x$ and $8x : 4x = 2$.",
                    "Teile jeden Term durch $4x$: $12x^2 : 4x = 3x$ und $8x : 4x = 2$.",
                ),
                L(
                    "$12x^2 - 8x = 4x(3x - 2)$. Check by expanding again.",
                    "$12x^2 - 8x = 4x(3x - 2)$. Probe: wieder ausmultiplizieren.",
                ),
            ),
        ],
        lab: {
            view: [-1, 13, -1, 9],
            axes: false,
            grid: 1,
            sliders: [
                { name: "a", min: 1, max: 7, step: 1, value: 3 },
                { name: "b", min: 1, max: 6, step: 1, value: 4 },
                { name: "c", min: 1, max: 6, step: 1, value: 2 },
            ],
            scene: v => {
                const [a, b, c] = [v.a!, v.b!, v.c!];
                return {
                    items: [
                        rect(0, 0, b, a, "cyan"),
                        rect(b, 0, b + c, a, "gold"),
                        txt([b / 2, a / 2], `a·b = ${a * b}`, "cyan"),
                        txt([b + c / 2, a / 2], `a·c = ${a * c}`, "gold"),
                        txt([b / 2, -0.6], "b", "ink"),
                        txt([b + c / 2, -0.6], "c", "ink"),
                        txt([-0.5, a / 2], "a", "ink"),
                    ],
                    readouts: [
                        {
                            label: L("as one rectangle", "als ein Rechteck"),
                            tex: `${a} \\cdot (${b} + ${c}) = ${a * (b + c)}`,
                        },
                        {
                            label: L("as two pieces", "als zwei Stücke"),
                            tex: `${a} \\cdot ${b} + ${a} \\cdot ${c} = ${a * b + a * c}`,
                            tone: "lime",
                        },
                    ],
                };
            },
            caption: L(
                "One rectangle with height $a$ and width $b + c$, or two rectangles side by side: the area is the same. That is $a(b + c) = ab + ac$, and it holds for every choice of the sliders.",
                "Ein Rechteck mit Höhe $a$ und Breite $b + c$, oder zwei Rechtecke nebeneinander: Die Fläche ist dieselbe. Das ist $a(b + c) = ab + ac$, und es gilt für jede Stellung der Regler.",
            ),
        },
        mistakes: [
            L(
                "Multiplying only the first term: $3(x + 4)$ is $3x + 12$, not $3x + 4$. The factor goes to **every** term in the bracket.",
                "Nur den ersten Term malnehmen: $3(x + 4)$ ist $3x + 12$, nicht $3x + 4$. Der Faktor geht an **jeden** Term in der Klammer.",
            ),
            L(
                "Sign slip with a minus in front: $-(x - 2) = -x + 2$. The minus flips every sign inside.",
                "Vorzeichenfehler bei einem Minus davor: $-(x - 2) = -x + 2$. Das Minus dreht jedes Vorzeichen in der Klammer um.",
            ),
        ],
        checks: [
            ask(
                L("$-2(3x - 5) = {?}$", "$-2(3x - 5) = {?}$"),
                no("$-6x - 10$", L("$-2 \\cdot (-5) = +10$.", "$-2 \\cdot (-5) = +10$.")),
                yes(
                    "$-6x + 10$",
                    L(
                        "Minus times minus gives plus for the second term.",
                        "Minus mal minus ergibt beim zweiten Term plus.",
                    ),
                ),
                no(
                    "$-6x - 5$",
                    L("The $-5$ is multiplied by $-2$ as well.", "Auch die $-5$ wird mit $-2$ malgenommen."),
                ),
            ),
            ask(
                L("Which is $6x + 9$ factored?", "Was ist $6x + 9$ ausgeklammert?"),
                yes(
                    "$3(2x + 3)$",
                    L(
                        "3 divides both 6 and 9, and expanding gives $6x + 9$ back.",
                        "3 teilt 6 und 9, und Ausmultiplizieren ergibt wieder $6x + 9$.",
                    ),
                ),
                no(
                    "$3x(2 + 3)$",
                    L(
                        "The 9 has no $x$, so $x$ cannot be factored out.",
                        "Die 9 hat kein $x$, also kann man $x$ nicht ausklammern.",
                    ),
                ),
                no("$6(x + 9)$", L("Expanding gives $6x + 54$.", "Ausmultiplizieren ergibt $6x + 54$.")),
            ),
        ],
        recap: [
            L(
                "Expanding: multiply the factor with every term in the bracket.",
                "Ausmultiplizieren: den Faktor mit jedem Term in der Klammer malnehmen.",
            ),
            L(
                "Two brackets: every term with every term, then collect.",
                "Zwei Klammern: jeder Term mit jedem, dann zusammenfassen.",
            ),
            L(
                "Factoring is the way back. Check it by expanding.",
                "Ausklammern ist der Rückweg. Die Probe ist Ausmultiplizieren.",
            ),
        ],
    },

    binomials: {
        idea: L(
            "Squaring a sum comes up so often that it pays to know the result by heart. Draw a square with side $a + b$: it splits into a square $a^2$, a square $b^2$ and **two** rectangles $a \\cdot b$. Those two rectangles are the famous middle term $2ab$ that gets forgotten. Read backwards, the formulas turn a clumsy sum into a neat product, which is exactly what you need to solve equations.",
            "Eine Summe zu quadrieren kommt so oft vor, dass es sich lohnt, das Ergebnis auswendig zu kennen. Zeichne ein Quadrat mit der Seite $a + b$: Es zerfällt in ein Quadrat $a^2$, ein Quadrat $b^2$ und **zwei** Rechtecke $a \\cdot b$. Diese zwei Rechtecke sind das berühmte Mittelglied $2ab$, das gern vergessen wird. Rückwärts gelesen machen die Formeln aus einer sperrigen Summe ein handliches Produkt, genau das brauchst du zum Lösen von Gleichungen.",
        ),
        examples: [
            ex(
                L("Expand $(3x - 4)^2$", "Multipliziere aus: $(3x - 4)^2$"),
                L("Second formula with $a = 3x$ and $b = 4$.", "Zweite Formel mit $a = 3x$ und $b = 4$."),
                L("$a^2 = (3x)^2 = 9x^2$. The 3 is squared too.", "$a^2 = (3x)^2 = 9x^2$. Auch die 3 wird quadriert."),
                L(
                    "$2ab = 2 \\cdot 3x \\cdot 4 = 24x$, with a minus.",
                    "$2ab = 2 \\cdot 3x \\cdot 4 = 24x$, mit Minus.",
                ),
                L("$b^2 = 16$. Result: $9x^2 - 24x + 16$.", "$b^2 = 16$. Ergebnis: $9x^2 - 24x + 16$."),
            ),
            ex(
                L("Factor $4x^2 - 25$", "Faktorisiere $4x^2 - 25$"),
                L(
                    "Two squares with a minus between them: third formula.",
                    "Zwei Quadrate mit einem Minus dazwischen: dritte Formel.",
                ),
                L(
                    "$4x^2 = (2x)^2$ and $25 = 5^2$, so $a = 2x$, $b = 5$.",
                    "$4x^2 = (2x)^2$ und $25 = 5^2$, also $a = 2x$, $b = 5$.",
                ),
                L("$4x^2 - 25 = (2x + 5)(2x - 5)$.", "$4x^2 - 25 = (2x + 5)(2x - 5)$."),
            ),
        ],
        lab: {
            view: [-1, 11, -1, 11],
            axes: false,
            grid: 1,
            sliders: [
                { name: "a", min: 1, max: 6, step: 1, value: 4 },
                { name: "b", min: 1, max: 4, step: 1, value: 2 },
            ],
            scene: v => {
                const [a, b] = [v.a!, v.b!];
                return {
                    items: [
                        rect(0, 0, a, a, "cyan"),
                        rect(a, a, a + b, a + b, "gold"),
                        rect(a, 0, a + b, a, "lime"),
                        rect(0, a, a, a + b, "lime"),
                        txt([a / 2, a / 2], `a² = ${a * a}`, "cyan"),
                        txt([a + b / 2, a + b / 2], `b² = ${b * b}`, "gold"),
                        txt([a + b / 2, a / 2], `${a * b}`, "lime"),
                        txt([a / 2, a + b / 2], `a·b = ${a * b}`, "lime"),
                    ],
                    readouts: [
                        { label: L("whole square", "ganzes Quadrat"), tex: `(${a} + ${b})^2 = ${(a + b) ** 2}` },
                        {
                            label: L("the four parts", "die vier Teile"),
                            tex: `${a * a} + 2 \\cdot ${a * b} + ${b * b} = ${(a + b) ** 2}`,
                            tone: "lime",
                        },
                        {
                            label: L("without the middle term", "ohne Mittelglied"),
                            tex: `${a * a} + ${b * b} = ${a * a + b * b}`,
                            tone: "coral",
                        },
                    ],
                };
            },
            caption: L(
                "The square with side $a + b$ consists of four parts. The two green rectangles are the $2ab$. The red value is what you get if you forget them.",
                "Das Quadrat mit der Seite $a + b$ besteht aus vier Teilen. Die zwei grünen Rechtecke sind das $2ab$. Der rote Wert ist das, was herauskommt, wenn du sie vergisst.",
            ),
        },
        mistakes: [
            L(
                "Squaring term by term: $(a + b)^2$ is **not** $a^2 + b^2$. The middle term $2ab$ is missing. Test with numbers: $(2 + 3)^2 = 25$, but $4 + 9 = 13$.",
                "Gliedweise quadrieren: $(a + b)^2$ ist **nicht** $a^2 + b^2$. Es fehlt das Mittelglied $2ab$. Probe mit Zahlen: $(2 + 3)^2 = 25$, aber $4 + 9 = 13$.",
            ),
            L(
                "Squaring only the letter: $(3x)^2 = 9x^2$, not $3x^2$.",
                "Nur den Buchstaben quadrieren: $(3x)^2 = 9x^2$, nicht $3x^2$.",
            ),
            L(
                "Trying to factor a sum of squares: $x^2 + 9$ has no binomial formula. Only the **difference** $x^2 - 9 = (x + 3)(x - 3)$ factors.",
                "Eine Summe von Quadraten faktorisieren wollen: Für $x^2 + 9$ gibt es keine binomische Formel. Nur die **Differenz** $x^2 - 9 = (x + 3)(x - 3)$ zerfällt.",
            ),
        ],
        checks: [
            ask(
                L("$(x + 5)^2 = {?}$", "$(x + 5)^2 = {?}$"),
                no(
                    "$x^2 + 25$",
                    L(
                        "The middle term $2 \\cdot x \\cdot 5$ is missing.",
                        "Das Mittelglied $2 \\cdot x \\cdot 5$ fehlt.",
                    ),
                ),
                yes(
                    "$x^2 + 10x + 25$",
                    L("$a^2 + 2ab + b^2$ with $a = x$, $b = 5$.", "$a^2 + 2ab + b^2$ mit $a = x$, $b = 5$."),
                ),
                no(
                    "$x^2 + 5x + 25$",
                    L(
                        "The middle term is doubled: $2 \\cdot 5 \\cdot x$.",
                        "Das Mittelglied ist doppelt: $2 \\cdot 5 \\cdot x$.",
                    ),
                ),
            ),
            ask(
                L("$x^2 - 14x + 49$ is …", "$x^2 - 14x + 49$ ist …"),
                yes(
                    "$(x - 7)^2$",
                    L(
                        "$49 = 7^2$ and $14 = 2 \\cdot 7$, with a minus.",
                        "$49 = 7^2$ und $14 = 2 \\cdot 7$, mit Minus.",
                    ),
                ),
                no(
                    "$(x + 7)(x - 7)$",
                    L("That is $x^2 - 49$, without a middle term.", "Das ist $x^2 - 49$, ohne Mittelglied."),
                ),
                no("$(x - 49)^2$", L("Then the last term would be $49^2$.", "Dann wäre der letzte Term $49^2$.")),
            ),
        ],
        recap: [
            L(
                "$(a \\pm b)^2 = a^2 \\pm 2ab + b^2$. Never forget the $2ab$.",
                "$(a \\pm b)^2 = a^2 \\pm 2ab + b^2$. Das $2ab$ nie vergessen.",
            ),
            L(
                "$(a + b)(a - b) = a^2 - b^2$: the middle terms cancel.",
                "$(a + b)(a - b) = a^2 - b^2$: Die Mittelglieder heben sich auf.",
            ),
            L(
                "Backwards the formulas factor: look for two squares $a^2$ and $b^2$ and twice the product, $2ab$.",
                "Rückwärts faktorisieren die Formeln: Suche zwei Quadrate $a^2$ und $b^2$ und das doppelte Produkt $2ab$.",
            ),
        ],
    },

    "linear-equations": {
        idea: L(
            "An equation is a riddle: “I think of a number, multiply it by 5 and subtract 7, and get the same as when I double it and add 8.” Solving means **undoing** what was done to $x$, step by step, like unwrapping a parcel. The balance scale keeps you honest: whatever you do to one side you must do to the other, or the scale tips and the riddle changes.",
            "Eine Gleichung ist ein Rätsel: „Ich denke mir eine Zahl, nehme sie mal 5 und ziehe 7 ab, und bekomme dasselbe, wie wenn ich sie verdopple und 8 addiere.“ Lösen heißt **rückgängig machen**, was mit $x$ passiert ist, Schritt für Schritt, wie beim Auspacken eines Pakets. Die Waage hält dich ehrlich: Was du auf einer Seite tust, musst du auch auf der anderen tun, sonst kippt sie und das Rätsel ändert sich.",
        ),
        examples: [
            ex(
                L("$3(x - 2) = x + 10$", "$3(x - 2) = x + 10$"),
                L("First remove the bracket: $3x - 6 = x + 10$.", "Zuerst die Klammer auflösen: $3x - 6 = x + 10$."),
                L(
                    "All $x$ to the left, $-x$ on both sides: $2x - 6 = 10$.",
                    "Alle $x$ nach links, auf beiden Seiten $-x$: $2x - 6 = 10$.",
                ),
                L(
                    "Numbers to the right, $+6$ on both sides: $2x = 16$.",
                    "Zahlen nach rechts, auf beiden Seiten $+6$: $2x = 16$.",
                ),
                L("Divide by 2: $x = 8$.", "Durch 2 teilen: $x = 8$."),
                L(
                    "Check in the original: $3 \\cdot (8 - 2) = 18$ and $8 + 10 = 18$. Correct.",
                    "Probe im Original: $3 \\cdot (8 - 2) = 18$ und $8 + 10 = 18$. Stimmt.",
                ),
            ),
        ],
        lab: {
            view: [-2, 10, -12, 36],
            points: [{ name: "P", at: [2, 0], axis: "x", snap: 0.5, label: "x" }],
            scene: (_, p) => {
                const x = p.P![0];
                const left = 5 * x - 7;
                const right = 2 * x + 8;
                return {
                    items: [
                        fn("5x - 7", "cyan"),
                        fn("2x + 8", "gold"),
                        seg([x, left], [x, right], "coral"),
                        dot([x, left], "cyan"),
                        dot([x, right], "gold"),
                    ],
                    readouts: [
                        {
                            label: L("left side", "linke Seite"),
                            tex: `5 \\cdot ${br(x)} - 7 = ${r(left)}`,
                            tone: "cyan",
                        },
                        {
                            label: L("right side", "rechte Seite"),
                            tex: `2 \\cdot ${br(x)} + 8 = ${r(right)}`,
                            tone: "gold",
                        },
                        {
                            label: L("difference", "Unterschied"),
                            tex: r(Math.abs(left - right)),
                            tone: left === right ? "lime" : "coral",
                        },
                    ],
                    note:
                        left === right
                            ? L(
                                  "Both sides are equal: this $x$ solves the equation.",
                                  "Beide Seiten sind gleich: Dieses $x$ löst die Gleichung.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "The equation $5x - 7 = 2x + 8$. Each side is a line. Drag $x$ until both sides have the same value: the solution is where the lines cross.",
                "Die Gleichung $5x - 7 = 2x + 8$. Jede Seite ist eine Gerade. Zieh $x$, bis beide Seiten denselben Wert haben: Die Lösung liegt dort, wo sich die Geraden schneiden.",
            ),
        },
        mistakes: [
            L(
                "Doing a step on one side only. $3x = 15$ comes from $3x - 7 = 8$ by adding 7 on **both** sides.",
                "Einen Schritt nur auf einer Seite machen. $3x = 15$ entsteht aus $3x - 7 = 8$, indem man auf **beiden** Seiten 7 addiert.",
            ),
            L(
                "Sign error when moving a term: the term changes its sign when it crosses the equals sign, because you actually subtract it on both sides.",
                "Vorzeichenfehler beim Hinüberbringen: Ein Term wechselt sein Vorzeichen, wenn er über das Gleichheitszeichen wandert, denn eigentlich ziehst du ihn auf beiden Seiten ab.",
            ),
            L(
                "Dividing only one term: from $2x + 6 = 10$ dividing by 2 gives $x + 3 = 5$, not $x + 6 = 5$.",
                "Nur einen Term teilen: Aus $2x + 6 = 10$ wird beim Teilen durch 2 $x + 3 = 5$, nicht $x + 6 = 5$.",
            ),
        ],
        checks: [
            ask(
                L("What is the best first step for $4x + 9 = 1$?", "Was ist der beste erste Schritt bei $4x + 9 = 1$?"),
                yes(
                    L("subtract 9 on both sides", "auf beiden Seiten 9 abziehen"),
                    L("That leaves $4x = -8$, then divide by 4.", "Dann bleibt $4x = -8$, danach durch 4 teilen."),
                ),
                no(
                    L("divide the 4x by 4", "die 4x durch 4 teilen"),
                    L(
                        "Dividing must hit the whole side, the 9 and the 1 as well. Easier: remove the 9 first.",
                        "Teilen muss die ganze Seite treffen, auch die 9 und die 1. Einfacher: erst die 9 wegschaffen.",
                    ),
                ),
                no(
                    L("add 9 on both sides", "auf beiden Seiten 9 addieren"),
                    L(
                        "That makes $4x + 18 = 10$: the 9 does not disappear.",
                        "Dann steht da $4x + 18 = 10$: Die 9 verschwindet nicht.",
                    ),
                ),
            ),
            ask(
                L(
                    "The solving ends with $0 = 5$. What does that mean?",
                    "Das Lösen endet mit $0 = 5$. Was bedeutet das?",
                ),
                no(
                    "$x = 5$",
                    L("There is no $x$ left to equal anything.", "Es gibt kein $x$ mehr, das etwas sein könnte."),
                ),
                yes(
                    L("no solution", "keine Lösung"),
                    L(
                        "A false statement: no number makes the equation true.",
                        "Eine falsche Aussage: Keine Zahl macht die Gleichung wahr.",
                    ),
                ),
                no(
                    L("every number is a solution", "jede Zahl ist Lösung"),
                    L("That would be the true statement $0 = 0$.", "Das wäre die wahre Aussage $0 = 0$."),
                ),
            ),
        ],
        recap: [
            L(
                "Do the same on both sides until $x$ stands alone.",
                "Auf beiden Seiten dasselbe tun, bis $x$ allein steht.",
            ),
            L(
                "Order: remove brackets, collect $x$ on one side, numbers on the other, divide.",
                "Reihenfolge: Klammern auflösen, $x$ auf eine Seite, Zahlen auf die andere, teilen.",
            ),
            L(
                "Always check by substituting into the original equation.",
                "Immer die Probe machen: in die ursprüngliche Gleichung einsetzen.",
            ),
        ],
    },

    inequalities: {
        idea: L(
            "“You need at least 50 points.” “The lift carries at most 600 kg.” Real conditions are rarely “exactly equal”, they are **ranges**. An inequality describes such a range, and its solution is not one number but a whole piece of the number line. It behaves like an equation, with one trap: multiplying by a negative number mirrors the number line, and what was on the left is now on the right.",
            "„Du brauchst mindestens 50 Punkte.“ „Der Aufzug trägt höchstens 600 kg.“ Echte Bedingungen sind selten „genau gleich“, sie sind **Bereiche**. Eine Ungleichung beschreibt so einen Bereich, und ihre Lösung ist keine einzelne Zahl, sondern ein ganzes Stück der Zahlengeraden. Sie verhält sich wie eine Gleichung, mit einer Falle: Malnehmen mit einer negativen Zahl spiegelt die Zahlengerade, und was links war, ist jetzt rechts.",
        ),
        examples: [
            ex(
                L("$7 - 2x < 15$", "$7 - 2x < 15$"),
                L(
                    "Subtract 7 on both sides: $-2x < 8$. Nothing flips when adding or subtracting.",
                    "Auf beiden Seiten 7 abziehen: $-2x < 8$. Beim Addieren oder Subtrahieren dreht sich nichts.",
                ),
                L(
                    "Divide by $-2$: a negative number, so the sign flips. $x > -4$.",
                    "Durch $-2$ teilen: eine negative Zahl, also dreht sich das Zeichen. $x > -4$.",
                ),
                L(
                    "Test with a number from the solution, $x = 0$: $7 - 0 = 7 < 15$. True.",
                    "Test mit einer Zahl aus der Lösung, $x = 0$: $7 - 0 = 7 < 15$. Stimmt.",
                ),
                L(
                    "Test with one outside, $x = -5$: $7 + 10 = 17 < 15$? False, as it should be.",
                    "Test mit einer außerhalb, $x = -5$: $7 + 10 = 17 < 15$? Falsch, wie es sein soll.",
                ),
            ),
        ],
        lab: {
            view: [-9, 9, -6, 6],
            axes: false,
            grid: 0,
            points: [
                { name: "A", at: [2, 2.5], axis: "x", snap: 1, tone: "cyan", label: "a" },
                { name: "B", at: [5, 2.5], axis: "x", snap: 1, tone: "gold", label: "b" },
            ],
            scene: (_, p) => {
                const a = p.A![0];
                const b = p.B![0];
                const sign = a < b ? "<" : a > b ? ">" : "=";
                const flipped = a < b ? ">" : a > b ? "<" : "=";
                const line = (y: number): FigureItem[] =>
                    numberLine(-8, 8, 1, 2).map(item =>
                        item.kind === "segment"
                            ? { ...item, from: [item.from[0], item.from[1] + y], to: [item.to[0], item.to[1] + y] }
                            : item.kind === "text"
                              ? { ...item, at: [item.at[0], item.at[1] + y] }
                              : item,
                    );
                return {
                    items: [
                        ...line(2.5),
                        ...line(-2.5),
                        dot([-a, -2.5], "cyan", "−a"),
                        dot([-b, -2.5], "gold", "−b"),
                        seg([a, 2.5], [-a, -2.5], "cyan", true),
                        seg([b, 2.5], [-b, -2.5], "gold", true),
                    ],
                    readouts: [
                        { label: L("above", "oben", "upper line in the figure"), tex: `${r(a)} ${sign} ${r(b)}` },
                        { label: L("times $-1$", "mal $-1$"), tex: `${r(-a)} ${flipped} ${r(-b)}`, tone: "coral" },
                    ],
                    note:
                        a === b
                            ? L("Equal numbers stay equal.", "Gleiche Zahlen bleiben gleich.")
                            : L(
                                  "The order is reversed below: the sign has flipped.",
                                  "Unten ist die Reihenfolge umgekehrt: Das Zeichen hat sich gedreht.",
                              ),
                };
            },
            caption: L(
                "Drag $a$ and $b$ on the upper line. The lower line shows both multiplied by $-1$: every number jumps to the other side of zero, so the one that was further left is now further right.",
                "Zieh $a$ und $b$ auf der oberen Geraden. Die untere zeigt beide mal $-1$: Jede Zahl springt auf die andere Seite der Null, also liegt die, die weiter links war, jetzt weiter rechts.",
            ),
        },
        mistakes: [
            L(
                "Forgetting to flip the sign when multiplying or dividing by a negative number: $-3x \\ge 12$ becomes $x \\le -4$.",
                "Das Umdrehen vergessen, wenn mit einer negativen Zahl malgenommen oder durch sie geteilt wird: Aus $-3x \\ge 12$ wird $x \\le -4$.",
            ),
            L(
                "Flipping the sign when it is not needed: adding or subtracting, even a negative number, never flips it. Nor does a negative result on the other side.",
                "Das Zeichen umdrehen, wenn es nicht nötig ist: Addieren oder Subtrahieren, auch einer negativen Zahl, dreht es nie. Auch ein negatives Ergebnis auf der anderen Seite nicht.",
            ),
        ],
        checks: [
            ask(
                L("Solve $-4x > 20$.", "Löse $-4x > 20$."),
                no("$x > -5$", L("Dividing by $-4$ flips the sign.", "Teilen durch $-4$ dreht das Zeichen.")),
                yes(
                    "$x < -5$",
                    L(
                        "Divide by $-4$ and flip. Test: $x = -6$ gives $24 > 20$.",
                        "Durch $-4$ teilen und umdrehen. Test: $x = -6$ ergibt $24 > 20$.",
                    ),
                ),
                no("$x < 5$", L("$20 : (-4) = -5$, not 5.", "$20 : (-4) = -5$, nicht 5.")),
            ),
            ask(
                L("Is $x = 3$ a solution of $2x + 1 \\le 7$?", "Ist $x = 3$ eine Lösung von $2x + 1 \\le 7$?"),
                yes(
                    L("Yes", "Ja"),
                    L(
                        "$2 \\cdot 3 + 1 = 7$, and $7 \\le 7$ is true: “or equal” counts.",
                        "$2 \\cdot 3 + 1 = 7$, und $7 \\le 7$ ist wahr: „oder gleich“ zählt.",
                    ),
                ),
                no(
                    L("No", "Nein"),
                    L("$\\le$ includes equality, and $7 = 7$.", "$\\le$ schließt die Gleichheit ein, und $7 = 7$."),
                ),
            ),
        ],
        recap: [
            L(
                "Solve like an equation: the same step on both sides.",
                "Lösen wie eine Gleichung: derselbe Schritt auf beiden Seiten.",
            ),
            L(
                "Multiplying or dividing by a negative number flips the sign.",
                "Malnehmen mit einer negativen Zahl oder Teilen durch sie dreht das Zeichen um.",
            ),
            L(
                "The solution is a range. Test one number inside and one outside.",
                "Die Lösung ist ein Bereich. Teste eine Zahl darin und eine außerhalb.",
            ),
        ],
    },

    "linear-systems": {
        idea: L(
            "“Two coffees and one cake cost 9 €.” From that alone you cannot tell the price of a coffee: many combinations fit. A second fact (“one coffee and one cake cost 6 €”) pins it down. Each equation alone allows a whole line of possibilities; the solution is the one point that lies on **both** lines. Every method, substituting or adding, is a way to turn two equations with two unknowns into one equation with one.",
            "„Zwei Kaffee und ein Kuchen kosten 9 €.“ Daraus allein erfährst du den Kaffeepreis nicht: Viele Kombinationen passen. Eine zweite Tatsache („ein Kaffee und ein Kuchen kosten 6 €“) legt ihn fest. Jede Gleichung allein erlaubt eine ganze Gerade von Möglichkeiten; die Lösung ist der eine Punkt, der auf **beiden** Geraden liegt. Jedes Verfahren, Einsetzen oder Addieren, macht aus zwei Gleichungen mit zwei Unbekannten eine Gleichung mit einer.",
        ),
        examples: [
            ex(
                L(
                    "Substitution: $y = 2x - 1$ and $3x + y = 14$",
                    "Einsetzungsverfahren: $y = 2x - 1$ und $3x + y = 14$",
                ),
                L(
                    "The first equation says what $y$ is. Put that into the second: $3x + (2x - 1) = 14$.",
                    "Die erste Gleichung sagt, was $y$ ist. Setze das in die zweite ein: $3x + (2x - 1) = 14$.",
                ),
                L(
                    "Now only $x$ is left: $5x - 1 = 14$, so $x = 3$.",
                    "Jetzt ist nur noch $x$ übrig: $5x - 1 = 14$, also $x = 3$.",
                ),
                L("Back into the first: $y = 2 \\cdot 3 - 1 = 5$.", "Zurück in die erste: $y = 2 \\cdot 3 - 1 = 5$."),
                L(
                    "Check in the second: $3 \\cdot 3 + 5 = 14$. Solution $(3 \\mid 5)$.",
                    "Probe in der zweiten: $3 \\cdot 3 + 5 = 14$. Lösung $(3 \\mid 5)$.",
                ),
            ),
            ex(
                L(
                    "Elimination: $2x + 3y = 12$ and $4x - 3y = 6$",
                    "Additionsverfahren: $2x + 3y = 12$ und $4x - 3y = 6$",
                ),
                L(
                    "$+3y$ and $-3y$ cancel when the equations are added.",
                    "$+3y$ und $-3y$ heben sich auf, wenn man die Gleichungen addiert.",
                ),
                L("Sum: $6x = 18$, so $x = 3$.", "Summe: $6x = 18$, also $x = 3$."),
                L("Into the first: $6 + 3y = 12$, so $y = 2$.", "In die erste: $6 + 3y = 12$, also $y = 2$."),
            ),
        ],
        lab: {
            view: [-7, 7, -7, 7],
            sliders: [
                {
                    name: "m",
                    label: L("slope of the yellow line", "Steigung der gelben Geraden"),
                    min: -2,
                    max: 2,
                    step: 0.5,
                    value: 1,
                },
                {
                    name: "b",
                    label: L("its y-intercept", "ihr y-Achsenabschnitt"),
                    min: -5,
                    max: 5,
                    step: 1,
                    value: -1,
                },
            ],
            scene: v => {
                const [m, b] = [v.m!, v.b!];
                // Fixed second line: y = -0.5x + 2.
                const parallel = m === -0.5;
                const x = parallel ? 0 : (2 - b) / (m + 0.5);
                const y = -0.5 * x + 2;
                const items: FigureItem[] = [fn(`${m}*x + ${b}`, "cyan"), fn("-0.5x + 2", "gold")];
                if (!parallel) items.push(dot([x, y], "lime", "S"));
                return {
                    items,
                    readouts: [
                        {
                            label: L("line 1", "Gerade 1", "straight line"),
                            tex: `y = ${r(m)}x ${plus(b)}`,
                            tone: "cyan",
                        },
                        { label: L("line 2", "Gerade 2", "straight line"), tex: "y = -0.5x + 2", tone: "gold" },
                        {
                            label: L("solution", "Lösung"),
                            tex: parallel ? "\\text{—}" : `(${r(x)} \\mid ${r(y)})`,
                            tone: "lime",
                        },
                    ],
                    note: parallel
                        ? b === 2
                            ? L(
                                  "The same line twice: every point on it is a solution.",
                                  "Zweimal dieselbe Gerade: Jeder Punkt darauf ist Lösung.",
                              )
                            : L(
                                  "Same slope, different height: parallel lines, no solution.",
                                  "Gleiche Steigung, andere Höhe: parallele Geraden, keine Lösung.",
                              )
                        : undefined,
                };
            },
            caption: L(
                "Each equation is a line; the solution of the system is the crossing point $S$. Set the slope to $-0.5$: what happens to the solution, and why?",
                "Jede Gleichung ist eine Gerade; die Lösung des Systems ist der Schnittpunkt $S$. Stell die Steigung auf $-0.5$: Was passiert mit der Lösung, und warum?",
            ),
        },
        mistakes: [
            L(
                "Stopping after the first unknown. A solution of a system is a **pair**: you still need the second value.",
                "Nach der ersten Unbekannten aufhören. Die Lösung eines Systems ist ein **Paar**: Der zweite Wert fehlt noch.",
            ),
            L(
                "Substituting without brackets: with $y = 2x - 1$, the term $-y$ becomes $-(2x - 1) = -2x + 1$, not $-2x - 1$.",
                "Ohne Klammer einsetzen: Mit $y = 2x - 1$ wird aus $-y$ der Term $-(2x - 1) = -2x + 1$, nicht $-2x - 1$.",
            ),
            L(
                "Multiplying only one side of an equation before adding. To turn $x + y = 5$ into $2x + 2y = 10$, every term is doubled.",
                "Vor dem Addieren nur eine Seite einer Gleichung vervielfachen. Um aus $x + y = 5$ $2x + 2y = 10$ zu machen, wird jeder Term verdoppelt.",
            ),
        ],
        checks: [
            ask(
                L("$x + y = 10$ and $x - y = 4$. What is $x$?", "$x + y = 10$ und $x - y = 4$. Was ist $x$?"),
                yes("$7$", L("Adding gives $2x = 14$.", "Addieren ergibt $2x = 14$.")),
                no("$3$", L("3 is $y$: $7 + 3 = 10$ and $7 - 3 = 4$.", "3 ist $y$: $7 + 3 = 10$ und $7 - 3 = 4$.")),
                no("$14$", L("$2x = 14$, so halve it.", "$2x = 14$, also noch halbieren.")),
            ),
            ask(
                L(
                    "Two lines have the same slope but different y-intercepts. The system has …",
                    "Zwei Geraden haben dieselbe Steigung, aber verschiedene y-Achsenabschnitte. Das System hat …",
                ),
                yes(
                    L("no solution", "keine Lösung"),
                    L("Parallel lines never meet.", "Parallele Geraden treffen sich nie."),
                ),
                no(
                    L("exactly one solution", "genau eine Lösung"),
                    L(
                        "They would have to cross, but parallel lines do not.",
                        "Dafür müssten sie sich schneiden, parallele Geraden tun das nicht.",
                    ),
                ),
                no(
                    L("infinitely many solutions", "unendlich viele Lösungen"),
                    L(
                        "Only if they were the same line, with the same intercept too.",
                        "Nur wenn es dieselbe Gerade wäre, auch mit gleichem Abschnitt.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "The solution is the pair $(x \\mid y)$ that fits both equations: the crossing point.",
                "Die Lösung ist das Paar $(x \\mid y)$, das beide Gleichungen erfüllt: der Schnittpunkt.",
            ),
            L(
                "Substitution: solve one equation for a variable and put it into the other.",
                "Einsetzen: eine Gleichung nach einer Variablen auflösen und in die andere einsetzen.",
            ),
            L(
                "Elimination: add or subtract the equations so one variable disappears.",
                "Addieren: die Gleichungen so addieren oder subtrahieren, dass eine Variable verschwindet.",
            ),
        ],
    },

    "quadratic-equations": {
        idea: L(
            "Throw a ball: it rises, turns and falls. “When is it at 2 m height?” has **two** answers, once on the way up and once on the way down. That is the signature of quadratic equations: because of the $x^2$ they can have two solutions, one, or none. In a picture, the solutions are the places where a parabola crosses the x-axis, and every solving method finds exactly those places.",
            "Wirf einen Ball: Er steigt, kehrt um und fällt. „Wann ist er in 2 m Höhe?“ hat **zwei** Antworten, einmal auf dem Weg nach oben, einmal nach unten. Das ist das Kennzeichen quadratischer Gleichungen: Wegen des $x^2$ können sie zwei Lösungen haben, eine oder keine. Im Bild sind die Lösungen die Stellen, an denen eine Parabel die x-Achse schneidet, und jedes Lösungsverfahren findet genau diese Stellen.",
        ),
        examples: [
            ex(
                L("$x^2 - 6x + 5 = 0$ with the pq formula", "$x^2 - 6x + 5 = 0$ mit der pq-Formel"),
                L(
                    "Read off: $p = -6$ and $q = 5$ (with their signs).",
                    "Ablesen: $p = -6$ und $q = 5$ (mit Vorzeichen).",
                ),
                L(
                    "$-\\frac{p}{2} = 3$ and $\\left(\\frac{p}{2}\\right)^2 - q = 9 - 5 = 4$.",
                    "$-\\frac{p}{2} = 3$ und $\\left(\\frac{p}{2}\\right)^2 - q = 9 - 5 = 4$.",
                ),
                L("$x_{1,2} = 3 \\pm \\sqrt{4} = 3 \\pm 2$.", "$x_{1,2} = 3 \\pm \\sqrt{4} = 3 \\pm 2$."),
                L(
                    "$x_1 = 5$ and $x_2 = 1$. Check: $1 \\cdot 5 = q$ and $1 + 5 = -p$.",
                    "$x_1 = 5$ und $x_2 = 1$. Probe: $1 \\cdot 5 = q$ und $1 + 5 = -p$.",
                ),
            ),
            ex(
                L("$2x^2 = 8x$", "$2x^2 = 8x$"),
                L(
                    "Do not divide by $x$: that loses the solution $x = 0$.",
                    "Nicht durch $x$ teilen: Das verliert die Lösung $x = 0$.",
                ),
                L("Bring everything to one side: $2x^2 - 8x = 0$.", "Alles auf eine Seite: $2x^2 - 8x = 0$."),
                L("Factor: $2x(x - 4) = 0$.", "Ausklammern: $2x(x - 4) = 0$."),
                L(
                    "A product is zero when a factor is zero: $x = 0$ or $x = 4$.",
                    "Ein Produkt ist null, wenn ein Faktor null ist: $x = 0$ oder $x = 4$.",
                ),
            ),
        ],
        lab: {
            view: [-7, 7, -10, 10],
            points: [
                { name: "A", at: [-2, 0], axis: "x", snap: 1, tone: "cyan", label: "x₁" },
                { name: "B", at: [3, 0], axis: "x", snap: 1, tone: "gold", label: "x₂" },
            ],
            scene: (_, p) => {
                const x1 = p.A![0];
                const x2 = p.B![0];
                const pp = -(x1 + x2);
                const q = x1 * x2;
                return {
                    items: [
                        fn(`(x - (${x1}))*(x - (${x2}))`, "lime"),
                        dot([(x1 + x2) / 2, -((x1 - x2) ** 2) / 4], "coral", "S"),
                    ],
                    readouts: [
                        { label: L("as a product", "als Produkt"), tex: `(x ${plus(-x1)})(x ${plus(-x2)}) = 0` },
                        {
                            label: L("expanded", "ausmultipliziert"),
                            tex: `x^2 ${plus(pp)}x ${plus(q)} = 0`,
                            tone: "lime",
                        },
                        { label: "p", tex: `-(x_1 + x_2) = ${r(pp)}` },
                        { label: "q", tex: `x_1 \\cdot x_2 = ${r(q)}` },
                    ],
                    note:
                        x1 === x2
                            ? L(
                                  "Both solutions coincide: the parabola only touches the axis (one double solution).",
                                  "Beide Lösungen fallen zusammen: Die Parabel berührt die Achse nur (eine doppelte Lösung).",
                              )
                            : undefined,
                };
            },
            caption: L(
                "Here you choose the solutions and the equation follows. Drag $x_1$ and $x_2$: the parabola always crosses the axis there. Notice $p$ is minus their sum and $q$ their product.",
                "Hier wählst du die Lösungen, und die Gleichung ergibt sich. Zieh $x_1$ und $x_2$: Die Parabel schneidet die Achse immer genau dort. Beachte: $p$ ist minus ihre Summe und $q$ ihr Produkt.",
            ),
        },
        mistakes: [
            L(
                "Dividing by $x$: from $x^2 = 5x$ that gives only $x = 5$ and loses $x = 0$. Bring everything to one side and factor instead.",
                "Durch $x$ teilen: Aus $x^2 = 5x$ wird so nur $x = 5$, und $x = 0$ geht verloren. Stattdessen alles auf eine Seite bringen und ausklammern.",
            ),
            L(
                "Forgetting the second root: $x^2 = 9$ has the solutions $3$ **and** $-3$.",
                "Die zweite Lösung vergessen: $x^2 = 9$ hat die Lösungen $3$ **und** $-3$.",
            ),
            L(
                "Using the pq formula when the equation does not have the form $x^2 + px + q = 0$. First bring everything to one side so that the right side is 0, then divide so that $x^2$ stands without a number in front.",
                "Die pq-Formel anwenden, obwohl die Gleichung nicht die Form $x^2 + px + q = 0$ hat. Bring erst alles auf eine Seite, sodass rechts 0 steht, und teile dann so, dass vor $x^2$ keine Zahl mehr steht.",
            ),
        ],
        checks: [
            ask(
                L("How many solutions does $x^2 + 4 = 0$ have?", "Wie viele Lösungen hat $x^2 + 4 = 0$?"),
                yes(
                    L("none", "keine"),
                    L(
                        "$x^2 = -4$ is impossible for real numbers: a square is never negative.",
                        "$x^2 = -4$ geht mit reellen Zahlen nicht: Ein Quadrat ist nie negativ.",
                    ),
                ),
                no(
                    L("one", "eine", "number of solutions"),
                    L("That would need $x^2 = 0$.", "Dafür müsste $x^2 = 0$ sein."),
                ),
                no(
                    L("two: $2$ and $-2$", "zwei: $2$ und $-2$", "number of solutions"),
                    L("Those solve $x^2 - 4 = 0$. Here it is plus.", "Die lösen $x^2 - 4 = 0$. Hier steht ein Plus."),
                ),
            ),
            ask(
                L("$(x - 3)(x + 1) = 0$ has the solutions …", "$(x - 3)(x + 1) = 0$ hat die Lösungen …"),
                no(
                    "$-3$; $1$",
                    L(
                        "Set each bracket to 0 on its own: $x - 3 = 0$ gives $+3$.",
                        "Setze jede Klammer für sich gleich 0: $x - 3 = 0$ ergibt $+3$.",
                    ),
                ),
                yes("$3$; $-1$", L("$x - 3 = 0$ or $x + 1 = 0$.", "$x - 3 = 0$ oder $x + 1 = 0$.")),
                no(
                    "$3$",
                    L("The second bracket gives another solution.", "Die zweite Klammer liefert noch eine Lösung."),
                ),
            ),
        ],
        recap: [
            L(
                "A product is zero exactly when one factor is zero.",
                "Ein Produkt ist genau dann null, wenn ein Faktor null ist.",
            ),
            L(
                "pq formula for $x^2 + px + q = 0$: $x = -\\frac{p}{2} \\pm \\sqrt{(\\frac{p}{2})^2 - q}$.",
                "pq-Formel für $x^2 + px + q = 0$: $x = -\\frac{p}{2} \\pm \\sqrt{(\\frac{p}{2})^2 - q}$.",
            ),
            L(
                "Under the root: positive means two solutions, zero one, negative none.",
                "Unter der Wurzel: positiv heißt zwei Lösungen, null eine, negativ keine.",
            ),
        ],
    },

    "powers-roots": {
        idea: L(
            "$2^3 \\cdot 2^4$ is three twos times four twos: seven twos, $2^7$. All power rules are this kind of bookkeeping, counting factors. The surprising part is what happens when you keep the pattern going downwards: $2^3 = 8$, $2^2 = 4$, $2^1 = 2$, each step halves. So the next ones must be $2^0 = 1$ and $2^{-1} = \\frac{1}{2}$. Negative and fractional exponents are not new inventions, they are the only values that keep the pattern.",
            "$2^3 \\cdot 2^4$ sind drei Zweien mal vier Zweien: sieben Zweien, $2^7$. Alle Potenzgesetze sind diese Art Buchhaltung, Faktoren zählen. Überraschend ist, was passiert, wenn man das Muster nach unten fortsetzt: $2^3 = 8$, $2^2 = 4$, $2^1 = 2$, jeder Schritt halbiert. Also müssen die nächsten $2^0 = 1$ und $2^{-1} = \\frac{1}{2}$ sein. Negative und gebrochene Exponenten sind keine neuen Erfindungen, sondern die einzigen Werte, die das Muster fortsetzen.",
        ),
        examples: [
            ex(
                L(
                    "Simplify $\\dfrac{(x^3)^2 \\cdot x^{-1}}{x^2}$",
                    "Vereinfache $\\dfrac{(x^3)^2 \\cdot x^{-1}}{x^2}$",
                ),
                L("Power of a power: multiply. $(x^3)^2 = x^6$.", "Potenz einer Potenz: malnehmen. $(x^3)^2 = x^6$."),
                L(
                    "Same base, multiplied: add. $x^6 \\cdot x^{-1} = x^5$.",
                    "Gleiche Basis, malgenommen: addieren. $x^6 \\cdot x^{-1} = x^5$.",
                ),
                L(
                    "Same base, divided: subtract. $x^5 : x^2 = x^3$.",
                    "Gleiche Basis, geteilt: subtrahieren. $x^5 : x^2 = x^3$.",
                ),
            ),
            ex(
                L("Simplify $\\sqrt{50}$", "$\\sqrt{50}$ teilweise ziehen"),
                L(
                    "Find the largest square number that divides 50: $50 = 25 \\cdot 2$.",
                    "Suche die größte Quadratzahl, die 50 teilt: $50 = 25 \\cdot 2$.",
                ),
                L(
                    "Split the root: $\\sqrt{25 \\cdot 2} = \\sqrt{25} \\cdot \\sqrt{2}$.",
                    "Zerlege die Wurzel: $\\sqrt{25 \\cdot 2} = \\sqrt{25} \\cdot \\sqrt{2}$.",
                ),
                L("$\\sqrt{50} = 5\\sqrt{2}$.", "$\\sqrt{50} = 5\\sqrt{2}$."),
            ),
        ],
        lab: {
            view: [-4.5, 6.5, -4, 36],
            sliders: [
                { name: "a", label: L("base $a$", "Basis $a$"), min: 2, max: 5, step: 1, value: 2 },
                { name: "n", label: L("exponent $n$", "Exponent $n$"), min: -4, max: 5, step: 1, value: 3 },
            ],
            scene: v => {
                const [a, n] = [v.a!, v.n!];
                const items: FigureItem[] = [fn(`${a}^x`, "grape", true)];
                for (let k = -4; k <= 5; k += 1) items.push(dot([k, a ** k], k === n ? "gold" : "cyan"));
                const value = a ** n;
                return {
                    items,
                    readouts: [
                        {
                            label: L("power", "Potenz", "number with an exponent"),
                            tex: n < 0 ? `${a}^{${n}} = \\frac{1}{${a ** -n}}` : `${a}^{${n}} = ${value}`,
                            tone: "gold",
                        },
                        { label: L("one step right", "ein Schritt nach rechts"), tex: `\\cdot ${a}` },
                        { label: L("one step left", "ein Schritt nach links"), tex: `: ${a}` },
                    ],
                    note:
                        n === 0
                            ? L("Exponent 0: always 1, whatever the base.", "Exponent 0: immer 1, egal welche Basis.")
                            : n < 0
                              ? L(
                                    "A negative exponent does not make the number negative: it makes a fraction.",
                                    "Ein negativer Exponent macht die Zahl nicht negativ: Er macht einen Bruch.",
                                )
                              : undefined,
                };
            },
            caption: L(
                "Each dot is one power of $a$. Going right multiplies by $a$, going left divides by $a$. Follow the pattern through $n = 0$ into the negative exponents.",
                "Jeder Punkt ist eine Potenz von $a$. Nach rechts wird mit $a$ malgenommen, nach links durch $a$ geteilt. Verfolge das Muster über $n = 0$ bis in die negativen Exponenten.",
            ),
        },
        mistakes: [
            L(
                "Multiplying the exponents when multiplying powers: $x^2 \\cdot x^3 = x^5$, not $x^6$. Exponents are multiplied only for a power of a power: $(x^2)^3 = x^6$.",
                "Beim Malnehmen von Potenzen die Exponenten malnehmen: $x^2 \\cdot x^3 = x^5$, nicht $x^6$. Malgenommen werden Exponenten nur bei einer Potenz einer Potenz: $(x^2)^3 = x^6$.",
            ),
            L(
                "Reading a negative exponent as a negative number: $2^{-3} = \\frac{1}{8}$, not $-8$.",
                "Einen negativen Exponenten als negative Zahl lesen: $2^{-3} = \\frac{1}{8}$, nicht $-8$.",
            ),
            L(
                "Splitting a root over a sum: $\\sqrt{9 + 16} = \\sqrt{25} = 5$, not $3 + 4$. Roots split only over products and quotients.",
                "Eine Wurzel über eine Summe aufteilen: $\\sqrt{9 + 16} = \\sqrt{25} = 5$, nicht $3 + 4$. Wurzeln lassen sich nur bei Produkten und Quotienten aufteilen.",
            ),
        ],
        checks: [
            ask(
                L("$a^5 \\cdot a^{-2} = {?}$", "$a^5 \\cdot a^{-2} = {?}$"),
                yes("$a^3$", L("Add the exponents: $5 + (-2)$.", "Exponenten addieren: $5 + (-2)$.")),
                no(
                    "$a^{-10}$",
                    L(
                        "Exponents are added here, not multiplied.",
                        "Hier werden die Exponenten addiert, nicht malgenommen.",
                    ),
                ),
                no(
                    "$a^7$",
                    L("The second exponent is negative: $5 - 2$.", "Der zweite Exponent ist negativ: $5 - 2$."),
                ),
            ),
            ask(
                L("$9^{\\frac{1}{2}} = {?}$", "$9^{\\frac{1}{2}} = {?}$"),
                no(
                    "$4.5$",
                    L(
                        "The exponent $\\frac{1}{2}$ is a square root, not a half.",
                        "Der Exponent $\\frac{1}{2}$ ist eine Quadratwurzel, keine Hälfte.",
                    ),
                ),
                yes(
                    "$3$",
                    L("$a^{1/2} = \\sqrt{a}$, and $\\sqrt{9} = 3$.", "$a^{1/2} = \\sqrt{a}$, und $\\sqrt{9} = 3$."),
                ),
                no("$81$", L("That is $9^2$.", "Das ist $9^2$.")),
            ),
        ],
        recap: [
            L(
                "Same base: multiply means add the exponents, divide means subtract them.",
                "Gleiche Basis: Malnehmen heißt Exponenten addieren, Teilen heißt subtrahieren.",
            ),
            L(
                "$a^0 = 1$, $a^{-n} = \\frac{1}{a^n}$, $a^{1/n} = \\sqrt[n]{a}$.",
                "$a^0 = 1$, $a^{-n} = \\frac{1}{a^n}$, $a^{1/n} = \\sqrt[n]{a}$.",
            ),
            L(
                "Roots and powers split over products and quotients, never over sums.",
                "Wurzeln und Potenzen lassen sich über Produkte und Quotienten aufteilen, nie über Summen.",
            ),
        ],
    },

    rearranging: {
        idea: L(
            "The formula $v = \\frac{s}{t}$ tells you the speed. But what if you know the speed and want the time? You do not need a second formula from a book: one formula holds all of them. Rearranging is solving an equation in which the other letters play the role of numbers. Imagine they were 3 and 7, do exactly what you would do then, and write letters instead.",
            "Die Formel $v = \\frac{s}{t}$ liefert die Geschwindigkeit. Aber was, wenn du die Geschwindigkeit kennst und die Zeit suchst? Du brauchst keine zweite Formel aus dem Buch: In einer Formel stecken alle. Umstellen ist Gleichungen lösen, wobei die anderen Buchstaben die Rolle von Zahlen spielen. Stell dir vor, es wären 3 und 7, tu genau das, was du dann tun würdest, und schreib Buchstaben statt Zahlen.",
        ),
        examples: [
            ex(
                L("Solve $u = 2(a + b)$ for $b$", "Löse $u = 2(a + b)$ nach $b$ auf"),
                L(
                    "What happens to $b$? First $a$ is added, then everything is doubled.",
                    "Was passiert mit $b$? Erst wird $a$ addiert, dann alles verdoppelt.",
                ),
                L(
                    "Undo in reverse order. First the doubling: $\\frac{u}{2} = a + b$.",
                    "Rückgängig in umgekehrter Reihenfolge. Zuerst das Verdoppeln: $\\frac{u}{2} = a + b$.",
                ),
                L("Then the adding: $b = \\frac{u}{2} - a$.", "Dann das Addieren: $b = \\frac{u}{2} - a$."),
                L(
                    "Check with numbers: $a = 3$, $b = 4$ gives $u = 14$, and $\\frac{14}{2} - 3 = 4$.",
                    "Probe mit Zahlen: $a = 3$, $b = 4$ ergibt $u = 14$, und $\\frac{14}{2} - 3 = 4$.",
                ),
            ),
            ex(
                L("Solve $V = \\frac{1}{3}\\pi r^2 h$ for $r$", "Löse $V = \\frac{1}{3}\\pi r^2 h$ nach $r$ auf"),
                L("Clear the fraction: $3V = \\pi r^2 h$.", "Den Bruch beseitigen: $3V = \\pi r^2 h$."),
                L(
                    "Divide by everything next to $r^2$: $r^2 = \\frac{3V}{\\pi h}$.",
                    "Durch alles teilen, was neben $r^2$ steht: $r^2 = \\frac{3V}{\\pi h}$.",
                ),
                L(
                    "Take the root (a radius is positive): $r = \\sqrt{\\frac{3V}{\\pi h}}$.",
                    "Wurzel ziehen (ein Radius ist positiv): $r = \\sqrt{\\frac{3V}{\\pi h}}$.",
                ),
            ),
        ],
        lab: {
            view: [-1, 13, -1, 11],
            sliders: [
                {
                    name: "A",
                    label: L("area $A$ (given)", "Flächeninhalt $A$ (gegeben)"),
                    min: 4,
                    max: 40,
                    step: 2,
                    value: 20,
                },
                {
                    name: "g",
                    label: L("base $g$ (given)", "Grundseite $g$ (gegeben)"),
                    min: 4,
                    max: 12,
                    step: 1,
                    value: 8,
                },
            ],
            scene: v => {
                const [A, g] = [v.A!, v.g!];
                const h = (2 * A) / g;
                return {
                    items: [
                        poly(
                            [
                                [0, 0],
                                [g, 0],
                                [g / 3, h],
                            ],
                            "lime",
                        ),
                        seg([g / 3, 0], [g / 3, h], "gold", true, "h"),
                    ],
                    readouts: [
                        { label: L("formula", "Formel"), tex: "A = \\tfrac{1}{2} g h" },
                        { label: L("solved for $h$", "nach $h$ aufgelöst"), tex: "h = \\frac{2A}{g}", tone: "gold" },
                        { label: L("here", "hier"), tex: `h = \\frac{2 \\cdot ${A}}{${g}} = ${r(h)}`, tone: "gold" },
                    ],
                    note:
                        h > 10
                            ? L("The triangle is taller than the picture.", "Das Dreieck ist höher als das Bild.")
                            : undefined,
                };
            },
            caption: L(
                "Area and base are given, the height is wanted: that needs the formula solved for $h$. Make the base longer with the same area: what must the height do?",
                "Flächeninhalt und Grundseite sind gegeben, die Höhe ist gesucht: Dafür braucht es die nach $h$ aufgelöste Formel. Mach die Grundseite bei gleicher Fläche länger: Was muss die Höhe tun?",
            ),
        },
        mistakes: [
            L(
                "Undoing in the wrong order. Like socks and shoes: what was put on last comes off first. In $y = mx + b$ the $+b$ goes first, then the $\\cdot m$.",
                "In der falschen Reihenfolge rückgängig machen. Wie bei Socken und Schuhen: Was zuletzt angezogen wurde, kommt zuerst weg. In $y = mx + b$ zuerst das $+b$, dann das $\\cdot m$.",
            ),
            L(
                "Subtracting a factor: in $A = g \\cdot h$ the $g$ is multiplied, so it is removed by **dividing**: $h = \\frac{A}{g}$, not $A - g$.",
                "Einen Faktor abziehen: In $A = g \\cdot h$ ist $g$ ein Faktor, er verschwindet also durch **Teilen**: $h = \\frac{A}{g}$, nicht $A - g$.",
            ),
        ],
        checks: [
            ask(
                L("Solve $s = v \\cdot t$ for $v$.", "Löse $s = v \\cdot t$ nach $v$ auf."),
                yes(
                    "$v = \\frac{s}{t}$",
                    L(
                        "$t$ is a factor: divide both sides by $t$.",
                        "$t$ ist ein Faktor: beide Seiten durch $t$ teilen.",
                    ),
                ),
                no(
                    "$v = s - t$",
                    L(
                        "$t$ is multiplied, not added. Division undoes it.",
                        "$t$ wird malgenommen, nicht addiert. Rückgängig macht das die Division.",
                    ),
                ),
                no(
                    "$v = \\frac{t}{s}$",
                    L(
                        "Test with $s = 100$, $t = 2$: the speed is 50, not $0.02$.",
                        "Test mit $s = 100$, $t = 2$: Die Geschwindigkeit ist 50, nicht $0.02$.",
                    ),
                ),
            ),
            ask(
                L("Solve $y = 3x - 6$ for $x$.", "Löse $y = 3x - 6$ nach $x$ auf."),
                no(
                    "$x = \\frac{y}{3} + 6$",
                    L(
                        "Add 6 first, then divide the whole side by 3.",
                        "Erst 6 addieren, dann die ganze Seite durch 3 teilen.",
                    ),
                ),
                yes(
                    "$x = \\frac{y + 6}{3}$",
                    L("$y + 6 = 3x$, then divide by 3.", "$y + 6 = 3x$, dann durch 3 teilen."),
                ),
                no(
                    "$x = \\frac{y - 6}{3}$",
                    L("The $-6$ is undone by $+6$.", "Das $-6$ wird durch $+6$ rückgängig gemacht."),
                ),
            ),
        ],
        recap: [
            L(
                "Treat the other letters as numbers and solve as usual.",
                "Behandle die anderen Buchstaben wie Zahlen und löse wie gewohnt.",
            ),
            L(
                "Undo in reverse order: last operation first.",
                "Rückgängig in umgekehrter Reihenfolge: die letzte Rechnung zuerst.",
            ),
            L("Test the new formula with simple numbers.", "Teste die neue Formel mit einfachen Zahlen."),
        ],
    },
};
