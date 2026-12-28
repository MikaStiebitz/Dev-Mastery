import type { FigureItem, Guide } from "../types";
import { arrow, ask, dot, ex, gcd, L, m, no, numberLine, r, rect, seg, txt, yes } from "./kit";

/** Dots laid out in rows of `width`: full rows in one tone, the leftover row in another. */
function dotGrid(n: number, width: number): FigureItem[] {
    const items: FigureItem[] = [];
    const full = Math.floor(n / width) * width;
    for (let index = 0; index < n; index += 1) {
        items.push(dot([(index % width) + 1, -Math.floor(index / width) - 1], index < full ? "cyan" : "coral"));
    }
    return items;
}

export const NUMBERS_GUIDE: Record<string, Guide> = {
    "place-value": {
        idea: L(
            "Ten digits are enough to write any number, because the **position** of a digit decides its value. A 7 can mean seven, seventy or seven thousand. Once you see the positions, big numbers stop being scary: you read them piece by piece, and rounding is just asking “which round number is closest?”.",
            "Zehn Ziffern reichen für jede Zahl, weil die **Stelle** einer Ziffer über ihren Wert entscheidet. Eine 7 kann sieben, siebzig oder siebentausend bedeuten. Wer die Stellen sieht, hat vor großen Zahlen keine Angst mehr: Man liest sie Stück für Stück, und Runden fragt nur: „Welche glatte Zahl liegt am nächsten?“",
        ),
        examples: [
            ex(
                L("Take $38\\,506$ apart", "Zerlege $38\\,506$"),
                L(
                    "Read the digits from the right: $6$ ones, $0$ tens, $5$ hundreds, $8$ thousands, $3$ ten thousands.",
                    "Lies die Ziffern von rechts: $6$ Einer, $0$ Zehner, $5$ Hunderter, $8$ Tausender, $3$ Zehntausender.",
                ),
                L(
                    "Write each digit with its value: $30\\,000 + 8\\,000 + 500 + 0 + 6$.",
                    "Schreibe jede Ziffer mit ihrem Wert: $30\\,000 + 8\\,000 + 500 + 0 + 6$.",
                ),
                L(
                    "The $0$ is not nothing: it holds the tens place open. Without it the number would be $3\\,856$.",
                    "Die $0$ ist nicht nichts: Sie hält die Zehnerstelle frei. Ohne sie wäre die Zahl $3\\,856$.",
                ),
            ),
            ex(
                L("Round $6\\,970$ to hundreds", "Runde $6\\,970$ auf Hunderter"),
                L(
                    "The hundreds digit is $9$. Look only at the digit to its right: $7$.",
                    "Die Hunderterziffer ist $9$. Schau nur auf die Ziffer rechts daneben: $7$.",
                ),
                L(
                    "$7 \\ge 5$, so round up: the $9$ hundreds become $10$ hundreds.",
                    "$7 \\ge 5$, also aufrunden: Aus $9$ Hundertern werden $10$ Hunderter.",
                ),
                L(
                    "$10$ hundreds are one more thousand: $6\\,970 \\approx 7\\,000$.",
                    "$10$ Hunderter sind ein Tausender mehr: $6\\,970 \\approx 7\\,000$.",
                ),
            ),
        ],
        lab: {
            view: [0, 100, -22, 22],
            axes: false,
            grid: 0,
            points: [{ name: "P", at: [37, 0], axis: "x", snap: 1, label: "" }],
            scene: (_, p) => {
                const value = p.P![0];
                const down = Math.floor(value / 10) * 10;
                const up = Math.min(100, down + 10);
                const rounded = value - down >= 5 ? up : down;
                return {
                    items: [
                        ...numberLine(0, 100, 5, 2),
                        rect(down, -3, up, 3, "grape"),
                        seg([down + 5, -6], [down + 5, 6], "coral", true),
                        arrow([value, 9], [rounded, 9], "lime"),
                        txt([value, 14], r(value), "gold"),
                    ],
                    readouts: [
                        { label: L("number", "Zahl"), tex: r(value), tone: "gold" },
                        { label: L("between", "zwischen"), tex: `${down} \\text{ … } ${up}` },
                        { label: L("rounded to tens", "auf Zehner gerundet"), tex: r(rounded), tone: "lime" },
                    ],
                    note:
                        value % 10 === 5
                            ? L(
                                  "Exactly in the middle: the rule says round up.",
                                  "Genau in der Mitte: Die Regel sagt aufrunden.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "Drag the point along the number line. The dashed line is the middle between two tens: left of it you round down, from it on you round up.",
                "Zieh den Punkt über den Zahlenstrahl. Die gestrichelte Linie ist die Mitte zwischen zwei Zehnern: links davon wird abgerundet, ab ihr aufgerundet.",
            ),
        },
        mistakes: [
            L(
                "Looking at the wrong digit: when rounding to hundreds, only the **tens** digit decides. The ones digit does not matter, so $4\\,749 \\approx 4\\,700$, not $4\\,800$.",
                "Auf die falsche Ziffer schauen: Beim Runden auf Hunderter entscheidet nur die **Zehner**ziffer. Die Einer sind egal, also $4\\,749 \\approx 4\\,700$, nicht $4\\,800$.",
            ),
            L(
                "Dropping the digits instead of replacing them by zeros: $4\\,725$ rounded to hundreds is $4\\,700$, not $47$.",
                "Die Ziffern weglassen, statt sie durch Nullen zu ersetzen: $4\\,725$ auf Hunderter gerundet ist $4\\,700$, nicht $47$.",
            ),
        ],
        checks: [
            ask(
                L("What is the digit $4$ worth in $64\\,210$?", "Wie viel ist die Ziffer $4$ in $64\\,210$ wert?"),
                no(
                    "$4$",
                    L(
                        "That is the digit, not its value. It stands in the thousands place.",
                        "Das ist die Ziffer, nicht ihr Wert. Sie steht an der Tausenderstelle.",
                    ),
                ),
                yes("$4\\,000$", L("It stands in the thousands place.", "Sie steht an der Tausenderstelle.")),
                no(
                    "$400$",
                    L(
                        "Count from the right: ones, tens, hundreds, thousands. The 4 is fourth.",
                        "Zähle von rechts: Einer, Zehner, Hunderter, Tausender. Die 4 ist die vierte.",
                    ),
                ),
            ),
            ask(
                L("Round $2\\,350$ to hundreds.", "Runde $2\\,350$ auf Hunderter."),
                no(
                    "$2\\,300$",
                    L("The tens digit is 5, and 5 rounds up.", "Die Zehnerziffer ist 5, und 5 wird aufgerundet."),
                ),
                yes("$2\\,400$", L("The tens digit is 5: round up.", "Die Zehnerziffer ist 5: aufrunden.")),
                no("$2\\,000$", L("That is rounded to thousands.", "Das ist auf Tausender gerundet.")),
            ),
        ],
        recap: [
            L(
                "The place decides the value: each step to the left is worth ten times more.",
                "Die Stelle bestimmt den Wert: Jeder Schritt nach links ist zehnmal so viel wert.",
            ),
            L(
                "Rounding: look at the one digit right of the rounding place. $0$–$4$ down, $5$–$9$ up.",
                "Runden: Schau auf die eine Ziffer rechts von der Rundungsstelle. $0$–$4$ ab, $5$–$9$ auf.",
            ),
            L("Everything behind the rounding place becomes zero.", "Alles hinter der Rundungsstelle wird null."),
        ],
    },

    "order-of-operations": {
        idea: L(
            "$2 + 3 \\cdot 4$: is that $20$ or $14$? Without an agreement both would be defensible, and a bill or a formula would mean different things to different people. So the whole world uses one order. It is not a law of nature, it is a traffic rule, and brackets are the way to overrule it on purpose.",
            "$2 + 3 \\cdot 4$: Ist das $20$ oder $14$? Ohne Absprache wäre beides vertretbar, und eine Rechnung oder Formel würde für jeden etwas anderes bedeuten. Deshalb benutzt die ganze Welt eine Reihenfolge. Sie ist kein Naturgesetz, sondern eine Verkehrsregel, und mit Klammern setzt du sie gezielt außer Kraft.",
        ),
        examples: [
            ex(
                L("$40 - 2 \\cdot (3 + 5) : 4$", "$40 - 2 \\cdot (3 + 5) : 4$"),
                L(
                    "Brackets first: $3 + 5 = 8$. Now it reads $40 - 2 \\cdot 8 : 4$.",
                    "Zuerst die Klammer: $3 + 5 = 8$. Jetzt steht da $40 - 2 \\cdot 8 : 4$.",
                ),
                L(
                    "Times and divided are equal in rank: left to right. $2 \\cdot 8 = 16$, then $16 : 4 = 4$.",
                    "Mal und geteilt sind gleichrangig: von links nach rechts. $2 \\cdot 8 = 16$, dann $16 : 4 = 4$.",
                ),
                L("Only now the minus: $40 - 4 = 36$.", "Erst jetzt das Minus: $40 - 4 = 36$."),
            ),
        ],
        mistakes: [
            L(
                "Calculating strictly from left to right: $2 + 3 \\cdot 4$ is not $5 \\cdot 4 = 20$. The multiplication goes first: $2 + 12 = 14$.",
                "Stur von links nach rechts rechnen: $2 + 3 \\cdot 4$ ist nicht $5 \\cdot 4 = 20$. Die Multiplikation kommt zuerst: $2 + 12 = 14$.",
            ),
            L(
                "Doing all the additions before the subtractions: $10 - 4 + 3$ is $9$ (left to right), not $10 - 7 = 3$.",
                "Erst alle Additionen, dann die Subtraktionen: $10 - 4 + 3$ ist $9$ (von links nach rechts), nicht $10 - 7 = 3$.",
            ),
        ],
        checks: [
            ask(
                L("Which step comes first in $18 - 6 : 3 + 1$?", "Welcher Schritt kommt in $18 - 6 : 3 + 1$ zuerst?"),
                no(
                    "$18 - 6$",
                    L(
                        "That is the leftmost, but division goes before subtraction.",
                        "Das steht am weitesten links, aber Punkt kommt vor Strich.",
                    ),
                ),
                yes("$6 : 3$", L("Division before addition and subtraction.", "Punktrechnung vor Strichrechnung.")),
                no(
                    "$3 + 1$",
                    L(
                        "Addition waits until the division is done.",
                        "Die Addition wartet, bis die Division fertig ist.",
                    ),
                ),
            ),
            ask(
                L(
                    "Where do brackets belong so that $4 + 6 \\cdot 2 = 20$?",
                    "Wohin gehören Klammern, damit $4 + 6 \\cdot 2 = 20$ gilt?",
                ),
                yes(
                    "$(4 + 6) \\cdot 2$",
                    L(
                        "The bracket forces the sum first: $10 \\cdot 2 = 20$.",
                        "Die Klammer erzwingt zuerst die Summe: $10 \\cdot 2 = 20$.",
                    ),
                ),
                no(
                    "$4 + (6 \\cdot 2)$",
                    L("That is what happens anyway: $4 + 12 = 16$.", "Das passiert sowieso: $4 + 12 = 16$."),
                ),
                no(
                    L("Nowhere, it is already 20", "Nirgends, es ist schon 20"),
                    L("Without brackets it is $4 + 12 = 16$.", "Ohne Klammern ist es $4 + 12 = 16$."),
                ),
            ),
        ],
        recap: [
            L(
                "Order: brackets, then powers, then $\\cdot$ and $:$, then $+$ and $-$.",
                "Reihenfolge: Klammern, dann Potenzen, dann $\\cdot$ und $:$, dann $+$ und $-$.",
            ),
            L("Equal rank: from left to right.", "Gleicher Rang: von links nach rechts."),
            L(
                "Rewrite the line after every step. It is slower by seconds and saves most mistakes.",
                "Schreib die Zeile nach jedem Schritt neu hin. Das kostet Sekunden und spart die meisten Fehler.",
            ),
        ],
    },

    divisibility: {
        idea: L(
            "Can 87 sweets be shared fairly among 3 children? You could divide, or you could just look: $8 + 7 = 15$, and 15 is in the 3 times table, so yes. Divisibility rules are shortcuts that answer “does it come out even?” without dividing. You will use them all the time when simplifying fractions.",
            "Lassen sich 87 Bonbons gerecht auf 3 Kinder verteilen? Du könntest dividieren, oder einfach hinschauen: $8 + 7 = 15$, und 15 steht in der Dreierreihe, also ja. Teilbarkeitsregeln sind Abkürzungen, die „geht es auf?“ ohne Division beantworten. Beim Kürzen von Brüchen brauchst du sie ständig.",
        ),
        examples: [
            ex(
                L("What divides $1\\,260$?", "Wodurch ist $1\\,260$ teilbar?"),
                L(
                    "Last digit $0$: divisible by $2$, $5$ and $10$.",
                    "Letzte Ziffer $0$: teilbar durch $2$, $5$ und $10$.",
                ),
                L(
                    "Digit sum $1 + 2 + 6 + 0 = 9$: divisible by $3$ and by $9$.",
                    "Quersumme $1 + 2 + 6 + 0 = 9$: teilbar durch $3$ und durch $9$.",
                ),
                L(
                    "Last two digits $60 = 4 \\cdot 15$: divisible by $4$.",
                    "Letzte zwei Ziffern $60 = 4 \\cdot 15$: teilbar durch $4$.",
                ),
                L(
                    "Divisible by $2$ and $3$ means divisible by $6$ as well.",
                    "Durch $2$ und $3$ teilbar heißt auch durch $6$ teilbar.",
                ),
            ),
        ],
        lab: {
            view: [0, 11, -11, 0],
            axes: false,
            grid: 0,
            sliders: [
                { name: "n", label: L("number of dots", "Anzahl Punkte"), min: 1, max: 60, step: 1, value: 26 },
                { name: "d", label: L("dots per row", "Punkte pro Reihe"), min: 2, max: 10, step: 1, value: 3 },
            ],
            scene: v => {
                const n = v.n!;
                const d = v.d!;
                const rest = n % d;
                return {
                    items: dotGrid(n, d),
                    readouts: [
                        {
                            label: L("division", "Division"),
                            tex: `${n} : ${d} = ${Math.floor(n / d)}${rest ? ` \\text{ R } ${rest}` : ""}`,
                        },
                        { label: L("remainder", "Rest"), tex: String(rest), tone: rest ? "coral" : "lime" },
                    ],
                    note: rest
                        ? L(
                              m`${rest} left over: ${n} is not divisible by ${d}.`,
                              m`${rest} bleiben übrig: ${n} ist nicht durch ${d} teilbar.`,
                          )
                        : L(
                              m`Every row is full: ${n} is divisible by ${d}.`,
                              m`Jede Reihe ist voll: ${n} ist durch ${d} teilbar.`,
                          ),
                };
            },
            caption: L(
                "Lay the dots out in rows. If the last row is full, the number is divisible. Try 3 per row and watch which numbers fit: compare with their digit sums.",
                "Lege die Punkte in Reihen. Ist die letzte Reihe voll, ist die Zahl teilbar. Probier 3 pro Reihe und beobachte, welche Zahlen aufgehen: Vergleiche mit ihren Quersummen.",
            ),
        },
        mistakes: [
            L(
                "Using the last digit for 3: $13$ ends in 3 but is not divisible by 3. For 3 and 9 only the **digit sum** counts.",
                "Bei der 3 auf die letzte Ziffer schauen: $13$ endet auf 3, ist aber nicht durch 3 teilbar. Für 3 und 9 zählt nur die **Quersumme**.",
            ),
            L(
                "Using the digit sum for 4: for 4 the **last two digits** decide. $112$: $12$ is divisible by 4, so $112$ is too.",
                "Bei der 4 die Quersumme nehmen: Bei 4 entscheiden die **letzten zwei Ziffern**. $112$: $12$ ist durch 4 teilbar, also auch $112$.",
            ),
        ],
        checks: [
            ask(
                L("Is $2\\,781$ divisible by 9?", "Ist $2\\,781$ durch 9 teilbar?"),
                yes(
                    L("Yes", "Ja"),
                    L(
                        "Digit sum $2 + 7 + 8 + 1 = 18$, and $18 = 2 \\cdot 9$.",
                        "Quersumme $2 + 7 + 8 + 1 = 18$, und $18 = 2 \\cdot 9$.",
                    ),
                ),
                no(
                    L("No", "Nein"),
                    L(
                        "Add the digits: $2 + 7 + 8 + 1 = 18$, which is divisible by 9.",
                        "Addiere die Ziffern: $2 + 7 + 8 + 1 = 18$, das ist durch 9 teilbar.",
                    ),
                ),
            ),
            ask(
                L(
                    "A number is divisible by 2 and by 5. What must its last digit be?",
                    "Eine Zahl ist durch 2 und durch 5 teilbar. Welche Endziffer muss sie haben?",
                ),
                no(
                    "$5$",
                    L(
                        "Then it would be odd, so not divisible by 2.",
                        "Dann wäre sie ungerade, also nicht durch 2 teilbar.",
                    ),
                ),
                no(
                    "$2$",
                    L(
                        "Divisible by 5 needs a last digit of 0 or 5.",
                        "Durch 5 teilbar braucht die Endziffer 0 oder 5.",
                    ),
                ),
                yes(
                    "$0$",
                    L(
                        "Even and ending in 0 or 5 leaves only 0. It is then divisible by 10.",
                        "Gerade und Endziffer 0 oder 5: bleibt nur die 0. Dann ist sie durch 10 teilbar.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "Last digit decides for $2$, $5$, $10$. Last two digits decide for $4$.",
                "Die letzte Ziffer entscheidet bei $2$, $5$, $10$. Die letzten zwei Ziffern bei $4$.",
            ),
            L("Digit sum decides for $3$ and $9$.", "Die Quersumme entscheidet bei $3$ und $9$."),
            L("Divisible by 2 and by 3 means divisible by 6.", "Durch 2 und durch 3 teilbar heißt durch 6 teilbar."),
        ],
    },

    primes: {
        idea: L(
            "Take 12 tiles: you can lay them as a $2 \\times 6$ or a $3 \\times 4$ rectangle. Take 13 tiles: only one long row works. Numbers like 13 that refuse every other rectangle are **primes**. They are the building blocks of all whole numbers, the way atoms are for matter: every whole number above 1 is a product of primes, and in only one way.",
            "Nimm 12 Fliesen: Du kannst sie als Rechteck $2 \\times 6$ oder $3 \\times 4$ legen. Nimm 13 Fliesen: Es geht nur eine lange Reihe. Zahlen wie 13, die jedes andere Rechteck verweigern, heißen **Primzahlen**. Sie sind die Bausteine aller ganzen Zahlen, wie Atome für Stoffe: Jede ganze Zahl über 1 ist ein Produkt von Primzahlen, und zwar auf genau eine Art.",
        ),
        examples: [
            ex(
                L("Prime factors of $84$", "Primfaktoren von $84$"),
                L("$84$ is even: $84 = 2 \\cdot 42$.", "$84$ ist gerade: $84 = 2 \\cdot 42$."),
                L(
                    "$42$ is even again: $84 = 2 \\cdot 2 \\cdot 21$.",
                    "$42$ ist wieder gerade: $84 = 2 \\cdot 2 \\cdot 21$.",
                ),
                L(
                    "$21$ is odd, but its digit sum is 3: $21 = 3 \\cdot 7$.",
                    "$21$ ist ungerade, aber die Quersumme ist 3: $21 = 3 \\cdot 7$.",
                ),
                L(
                    "$7$ is prime, so we are done: $84 = 2^2 \\cdot 3 \\cdot 7$.",
                    "$7$ ist prim, also fertig: $84 = 2^2 \\cdot 3 \\cdot 7$.",
                ),
            ),
        ],
        lab: {
            view: [0, 13, -13, 0],
            axes: false,
            grid: 0,
            sliders: [
                { name: "n", label: L("number", "Zahl"), min: 2, max: 48, step: 1, value: 12 },
                {
                    name: "w",
                    label: L("width of the rectangle", "Breite des Rechtecks"),
                    min: 1,
                    max: 12,
                    step: 1,
                    value: 3,
                },
            ],
            scene: v => {
                const n = v.n!;
                const w = v.w!;
                const divisors = Array.from({ length: n }, (_, index) => index + 1).filter(d => n % d === 0);
                const prime = divisors.length === 2;
                const fits = n % w === 0;
                return {
                    items: dotGrid(n, w),
                    readouts: [
                        { label: L("divisors", "Teiler"), tex: divisors.join(",\\,") },
                        {
                            label: L("rectangle", "Rechteck"),
                            tex: fits ? `${w} \\times ${n / w}` : "\\text{—}",
                            tone: fits ? "lime" : "coral",
                        },
                    ],
                    note: prime
                        ? L(
                              m`${n} only fits as one row or one column: it is prime.`,
                              m`${n} passt nur als eine Reihe oder eine Spalte: Sie ist prim.`,
                          )
                        : L(
                              m`${n} has ${divisors.length} divisors, so it is not prime.`,
                              m`${n} hat ${divisors.length} Teiler, ist also keine Primzahl.`,
                          ),
                };
            },
            caption: L(
                "Pick a number and try to lay it out as a full rectangle. A prime number only works with width 1 or its own width.",
                "Wähle eine Zahl und versuche, sie als volles Rechteck zu legen. Bei einer Primzahl klappt das nur mit Breite 1 oder der Zahl selbst.",
            ),
        },
        mistakes: [
            L(
                "Calling 1 a prime: a prime has **exactly two** divisors. 1 has only one, so it is not prime (and factorisations stay unique).",
                "Die 1 für eine Primzahl halten: Eine Primzahl hat **genau zwei** Teiler. Die 1 hat nur einen, ist also nicht prim (und Zerlegungen bleiben eindeutig).",
            ),
            L(
                "“Odd means prime”: $9 = 3 \\cdot 3$, $15 = 3 \\cdot 5$ and $21 = 3 \\cdot 7$ are odd and not prime. And 2 is prime although it is even.",
                "„Ungerade heißt prim“: $9 = 3 \\cdot 3$, $15 = 3 \\cdot 5$ und $21 = 3 \\cdot 7$ sind ungerade und nicht prim. Und die 2 ist prim, obwohl sie gerade ist.",
            ),
            L(
                "Stopping too early: $2 \\cdot 3 \\cdot 14$ is not a prime factorisation, because $14 = 2 \\cdot 7$ can still be split.",
                "Zu früh aufhören: $2 \\cdot 3 \\cdot 14$ ist keine Primfaktorzerlegung, denn $14 = 2 \\cdot 7$ lässt sich noch teilen.",
            ),
        ],
        checks: [
            ask(
                L("Which number is prime?", "Welche Zahl ist eine Primzahl?"),
                no("$51$", L("Digit sum 6: $51 = 3 \\cdot 17$.", "Quersumme 6: $51 = 3 \\cdot 17$.")),
                yes(
                    "$53$",
                    L(
                        "Not divisible by 2, 3, 5 or 7, and $11^2 > 53$.",
                        "Nicht durch 2, 3, 5 oder 7 teilbar, und $11^2 > 53$.",
                    ),
                ),
                no("$57$", L("Digit sum 12: $57 = 3 \\cdot 19$.", "Quersumme 12: $57 = 3 \\cdot 19$.")),
            ),
            ask(
                L("What is the prime factorisation of $60$?", "Wie lautet die Primfaktorzerlegung von $60$?"),
                no("$6 \\cdot 10$", L("True, but 6 and 10 are not prime.", "Stimmt, aber 6 und 10 sind nicht prim.")),
                yes(
                    "$2^2 \\cdot 3 \\cdot 5$",
                    L(
                        "$4 \\cdot 3 \\cdot 5 = 60$, and 2, 3 and 5 are prime.",
                        "$4 \\cdot 3 \\cdot 5 = 60$, und 2, 3 und 5 sind prim.",
                    ),
                ),
                no(
                    "$2 \\cdot 3 \\cdot 5$",
                    L(
                        "That is only 30. The factor 2 appears twice.",
                        "Das ist nur 30. Der Faktor 2 kommt zweimal vor.",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "A prime has exactly two divisors: 1 and itself. 1 is not prime, 2 is the only even prime.",
                "Eine Primzahl hat genau zwei Teiler: 1 und sich selbst. 1 ist nicht prim, 2 ist die einzige gerade Primzahl.",
            ),
            L(
                "Factorise by dividing by the smallest prime that fits, again and again.",
                "Zerlegen: immer wieder durch die kleinste passende Primzahl teilen.",
            ),
            L(
                "To test whether $n$ is prime, primes up to $\\sqrt{n}$ are enough.",
                "Um zu prüfen, ob $n$ prim ist, reichen Primzahlen bis $\\sqrt{n}$.",
            ),
        ],
    },

    "gcd-lcm": {
        idea: L(
            "Two questions come up again and again. “What is the largest piece that fits into both?” (cutting two ribbons of 24 cm and 36 cm into equal pieces without waste): that is the **gcd**. And “when do two rhythms meet again?” (two buses, two blinking lights): that is the **lcm**. The gcd simplifies fractions, the lcm finds common denominators.",
            "Zwei Fragen tauchen immer wieder auf. „Welches größte Stück passt in beide?“ (zwei Bänder von 24 cm und 36 cm ohne Rest in gleiche Stücke schneiden): Das ist der **ggT**. Und „wann treffen sich zwei Rhythmen wieder?“ (zwei Busse, zwei Blinklichter): Das ist das **kgV**. Mit dem ggT kürzt man Brüche, mit dem kgV findet man Hauptnenner.",
        ),
        examples: [
            ex(
                L("gcd and lcm of $18$ and $30$", "ggT und kgV von $18$ und $30$"),
                L(
                    "Factorise both: $18 = 2 \\cdot 3^2$ and $30 = 2 \\cdot 3 \\cdot 5$.",
                    "Zerlege beide: $18 = 2 \\cdot 3^2$ und $30 = 2 \\cdot 3 \\cdot 5$.",
                ),
                L(
                    "gcd: only shared primes, each with the smaller exponent: $2 \\cdot 3 = 6$.",
                    "ggT: nur gemeinsame Primzahlen, jeweils mit dem kleineren Exponenten: $2 \\cdot 3 = 6$.",
                ),
                L(
                    "lcm: every prime that appears, with the larger exponent: $2 \\cdot 3^2 \\cdot 5 = 90$.",
                    "kgV: jede vorkommende Primzahl mit dem größeren Exponenten: $2 \\cdot 3^2 \\cdot 5 = 90$.",
                ),
                L("Check: $6 \\cdot 90 = 540 = 18 \\cdot 30$.", "Probe: $6 \\cdot 90 = 540 = 18 \\cdot 30$."),
            ),
        ],
        lab: {
            view: [-4, 63, -14, 14],
            axes: false,
            grid: 0,
            sliders: [
                { name: "a", min: 2, max: 12, step: 1, value: 4 },
                { name: "b", min: 2, max: 12, step: 1, value: 6 },
            ],
            scene: v => {
                const a = v.a!;
                const b = v.b!;
                const lcm = (a * b) / gcd(a, b);
                const items: FigureItem[] = [...numberLine(0, 60, 2, 5)];
                for (let m = a; m <= 60; m += a) items.push(dot([m, 6], "cyan"));
                for (let m = b; m <= 60; m += b) items.push(dot([m, -8], "gold"));
                for (let m = lcm; m <= 60; m += lcm) items.push(seg([m, -8], [m, 6], "lime"));
                items.push(txt([-2, 5], "a", "cyan"), txt([-2, -9], "b", "gold"));
                return {
                    items,
                    readouts: [
                        { label: L("gcd", "ggT"), tex: String(gcd(a, b)) },
                        { label: L("lcm", "kgV"), tex: String(lcm), tone: "lime" },
                        {
                            label: L("check", "Probe", "test calculation"),
                            tex: `${gcd(a, b)} \\cdot ${lcm} = ${a} \\cdot ${b}`,
                        },
                    ],
                };
            },
            caption: L(
                "Top row: the multiples of $a$. Bottom row: the multiples of $b$. Green lines mark where both meet; the first one is the lcm. When are the lines far apart, when close?",
                "Obere Reihe: die Vielfachen von $a$. Untere Reihe: die Vielfachen von $b$. Grüne Linien zeigen, wo sich beide treffen; die erste ist das kgV. Wann liegen die Linien weit auseinander, wann dicht?",
            ),
        },
        mistakes: [
            L(
                "Mixing them up: the gcd is never larger than the smaller number, the lcm is never smaller than the larger one. For 4 and 6: gcd $2$, lcm $12$.",
                "Beide verwechseln: Der ggT ist nie größer als die kleinere Zahl, das kgV nie kleiner als die größere. Bei 4 und 6: ggT $2$, kgV $12$.",
            ),
            L(
                "Taking the product as the lcm: $4 \\cdot 6 = 24$ is a common multiple, but $12$ is smaller. The product is the lcm only when the gcd is 1.",
                "Das Produkt als kgV nehmen: $4 \\cdot 6 = 24$ ist ein gemeinsames Vielfaches, aber $12$ ist kleiner. Das Produkt ist nur dann das kgV, wenn der ggT 1 ist.",
            ),
        ],
        checks: [
            ask(
                L(
                    "Two lights blink every 8 and every 12 seconds. They just blinked together. When is the next time?",
                    "Zwei Lichter blinken alle 8 und alle 12 Sekunden. Gerade haben sie zusammen geblinkt. Wann wieder?",
                ),
                no(
                    L("after 4 s", "nach 4 s"),
                    L(
                        "4 is the gcd. Neither light blinks after 4 seconds.",
                        "4 ist der ggT. Nach 4 Sekunden blinkt keines der Lichter.",
                    ),
                ),
                yes(
                    L("after 24 s", "nach 24 s"),
                    L(
                        "24 is the first number in both the 8 and the 12 times table.",
                        "24 ist die erste Zahl, die in der Achter- und in der Zwölferreihe steht.",
                    ),
                ),
                no(
                    L("after 96 s", "nach 96 s"),
                    L(
                        "They do meet then, but already much earlier too.",
                        "Dann treffen sie sich auch, aber schon viel früher.",
                    ),
                ),
            ),
            ask(
                L("What is $\\gcd(7, 20)$?", "Was ist $\\gcd(7, 20)$?"),
                yes(
                    "$1$",
                    L(
                        "7 is prime and does not divide 20: they share only the 1.",
                        "7 ist prim und teilt 20 nicht: Gemeinsam ist nur die 1.",
                    ),
                ),
                no("$7$", L("7 does not divide 20.", "7 teilt 20 nicht.")),
                no("$140$", L("That is the lcm.", "Das ist das kgV.")),
            ),
        ],
        recap: [
            L(
                "gcd: the largest number that divides both. lcm: the smallest number both divide.",
                "ggT: die größte Zahl, die beide teilt. kgV: die kleinste Zahl, die beide teilen.",
            ),
            L(
                "With prime factors: gcd takes the smaller exponents, lcm the larger ones.",
                "Mit Primfaktoren: Der ggT nimmt die kleineren Exponenten, das kgV die größeren.",
            ),
            L(
                "$\\gcd(a, b) \\cdot \\operatorname{lcm}(a, b) = a \\cdot b$ is a quick check.",
                "$\\gcd(a, b) \\cdot \\operatorname{lcm}(a, b) = a \\cdot b$ ist eine schnelle Probe.",
            ),
        ],
    },

    "negative-numbers": {
        idea: L(
            "Temperatures below zero, a bank account in the red, a floor below ground level: all of these need numbers smaller than zero. Think of the number line as a street: zero is your front door, positive numbers lie to the right, negative ones to the left. Adding means walking, and the sign tells you the direction.",
            "Temperaturen unter null, ein Konto im Minus, ein Stockwerk unter der Erde: All das braucht Zahlen kleiner als null. Stell dir die Zahlengerade als Straße vor: Null ist deine Haustür, positive Zahlen liegen rechts, negative links. Addieren heißt gehen, und das Vorzeichen sagt die Richtung.",
        ),
        examples: [
            ex(
                L("$-4 - (-9)$", "$-4 - (-9)$"),
                L(
                    "Subtracting a negative number is adding its opposite: $-4 - (-9) = -4 + 9$.",
                    "Eine negative Zahl abziehen heißt ihre Gegenzahl addieren: $-4 - (-9) = -4 + 9$.",
                ),
                L(
                    "Start at $-4$ and walk $9$ steps to the right.",
                    "Starte bei $-4$ und geh $9$ Schritte nach rechts.",
                ),
                L(
                    "$4$ steps bring you to $0$, the other $5$ to $5$. So $-4 - (-9) = 5$.",
                    "$4$ Schritte bringen dich zur $0$, die übrigen $5$ zur $5$. Also $-4 - (-9) = 5$.",
                ),
            ),
        ],
        lab: {
            view: [-13, 13, -5.5, 5.5],
            axes: false,
            grid: 0,
            points: [{ name: "A", at: [-5, 0], axis: "x", snap: 1, label: "" }],
            sliders: [{ name: "k", label: L("add", "addiere"), min: -10, max: 10, step: 1, value: 8 }],
            scene: (v, p) => {
                const start = p.A![0];
                const k = v.k!;
                const end = start + k;
                return {
                    items: [
                        ...numberLine(-12, 12, 1, 2),
                        ...(k === 0 ? [] : [arrow([start, 1.6], [end, 1.6], k > 0 ? "lime" : "coral")]),
                        dot([end, 0], "cyan"),
                        txt([start, -3.3], L("Start", "Start", "where the arrow begins"), "gold"),
                    ],
                    readouts: [
                        {
                            label: L("calculation", "Rechnung"),
                            tex: `${r(start)} + ${k < 0 ? `(${k})` : k} = ${r(end)}`,
                        },
                        {
                            label: L("direction", "Richtung"),
                            tex: k > 0 ? "\\rightarrow" : k < 0 ? "\\leftarrow" : "\\cdot",
                            tone: k < 0 ? "coral" : "lime",
                        },
                    ],
                    note:
                        Math.sign(start) * Math.sign(end) < 0
                            ? L(
                                  "The walk crosses zero: the sign of the result flips.",
                                  "Der Weg geht über die Null: Das Vorzeichen des Ergebnisses wechselt.",
                              )
                            : undefined,
                };
            },
            caption: L(
                "Drag the start point, then choose what to add. A positive number walks right, a negative one left. Subtracting is walking the other way.",
                "Zieh den Startpunkt und wähle, was addiert wird. Eine positive Zahl geht nach rechts, eine negative nach links. Subtrahieren ist der Weg in die andere Richtung.",
            ),
        },
        mistakes: [
            L(
                "Thinking $-7$ is larger than $-2$ because 7 is larger than 2. Further left is smaller: $-7 < -2$ (minus 7 degrees is colder).",
                "$-7$ für größer halten als $-2$, weil 7 größer ist als 2. Weiter links ist kleiner: $-7 < -2$ (minus 7 Grad ist kälter).",
            ),
            L(
                "Reading $4 - (-3)$ as $4 - 3$. Two minus signs in a row turn into a plus: $4 - (-3) = 4 + 3 = 7$.",
                "$4 - (-3)$ als $4 - 3$ lesen. Zwei Minuszeichen hintereinander werden zu einem Plus: $4 - (-3) = 4 + 3 = 7$.",
            ),
        ],
        checks: [
            ask(
                L("Which is the smallest number?", "Welche Zahl ist die kleinste?"),
                no("$-3$", L("$-11$ lies further to the left.", "$-11$ liegt weiter links.")),
                no("$0$", L("Every negative number is smaller than 0.", "Jede negative Zahl ist kleiner als 0.")),
                yes(
                    "$-11$",
                    L(
                        "It lies furthest to the left on the number line.",
                        "Sie liegt auf der Zahlengeraden am weitesten links.",
                    ),
                ),
            ),
            ask(
                L("$-6 + 2 = {?}$", "$-6 + 2 = {?}$"),
                no(
                    "$-8$",
                    L("Adding 2 walks to the right, towards zero.", "2 addieren geht nach rechts, Richtung null."),
                ),
                yes("$-4$", L("Two steps to the right of $-6$.", "Zwei Schritte rechts von $-6$.")),
                no(
                    "$4$",
                    L("Two steps are not enough to cross zero.", "Zwei Schritte reichen nicht bis über die Null."),
                ),
            ),
        ],
        recap: [
            L(
                "Further left on the number line means smaller: $-7 < -2 < 0$.",
                "Weiter links auf der Zahlengeraden heißt kleiner: $-7 < -2 < 0$.",
            ),
            L(
                "Adding a positive number: go right. Adding a negative number: go left.",
                "Positive Zahl addieren: nach rechts. Negative Zahl addieren: nach links.",
            ),
            L(
                "Subtracting a number is adding its opposite: $a - (-b) = a + b$.",
                "Eine Zahl abziehen heißt ihre Gegenzahl addieren: $a - (-b) = a + b$.",
            ),
        ],
    },

    "integer-multiplication": {
        idea: L(
            "$3 \\cdot (-2)$ is easy to picture: three times a debt of 2 is a debt of 6. But minus times minus? Think of it as “taking away debts”: if someone removes 3 debts of 2 from you, you are 6 better off. So $(-3) \\cdot (-2) = +6$. The rule is not arbitrary, it is the only one that keeps the times tables consistent.",
            "$3 \\cdot (-2)$ kann man sich gut vorstellen: dreimal 2 Schulden sind 6 Schulden. Aber minus mal minus? Denk an „Schulden wegnehmen“: Nimmt dir jemand 3 Schulden von je 2 ab, hast du 6 mehr. Also $(-3) \\cdot (-2) = +6$. Die Regel ist nicht willkürlich, sie ist die einzige, bei der das Einmaleins stimmig bleibt.",
        ),
        examples: [
            ex(
                L("$(-4) \\cdot 3 \\cdot (-5)$", "$(-4) \\cdot 3 \\cdot (-5)$"),
                L(
                    "First without signs: $4 \\cdot 3 \\cdot 5 = 60$.",
                    "Zuerst ohne Vorzeichen: $4 \\cdot 3 \\cdot 5 = 60$.",
                ),
                L(
                    "Count the minus signs: two. An even number gives plus.",
                    "Zähle die Minuszeichen: zwei. Eine gerade Anzahl ergibt plus.",
                ),
                L("Result: $+60$.", "Ergebnis: $+60$."),
            ),
            ex(
                L("$-36 : 9$", "$-36 : 9$"),
                L("Without signs: $36 : 9 = 4$.", "Ohne Vorzeichen: $36 : 9 = 4$."),
                L(
                    "Different signs give minus: $-36 : 9 = -4$.",
                    "Verschiedene Vorzeichen ergeben minus: $-36 : 9 = -4$.",
                ),
                L(
                    "Check by multiplying back: $-4 \\cdot 9 = -36$.",
                    "Probe durch Zurückmultiplizieren: $-4 \\cdot 9 = -36$.",
                ),
            ),
        ],
        lab: {
            view: [-6, 6, -6, 6],
            points: [{ name: "P", at: [3, -2], snap: 1, label: "" }],
            scene: (_, p) => {
                const [a, b] = p.P!;
                const product = a * b;
                return {
                    items: [rect(0, 0, a, b, product < 0 ? "coral" : "lime")],
                    readouts: [
                        { label: "a", tex: r(a) },
                        { label: "b", tex: r(b) },
                        { label: "a · b", tex: r(product), tone: product < 0 ? "coral" : "lime" },
                    ],
                    note:
                        product === 0
                            ? L(
                                  "One factor is zero, so the product is zero.",
                                  "Ein Faktor ist null, also ist das Produkt null.",
                              )
                            : product > 0
                              ? L(
                                    "Same signs: the product is positive.",
                                    "Gleiche Vorzeichen: Das Produkt ist positiv.",
                                )
                              : L(
                                    "Different signs: the product is negative.",
                                    "Verschiedene Vorzeichen: Das Produkt ist negativ.",
                                ),
                };
            },
            caption: L(
                "The point has the coordinates $(a \\mid b)$; the rectangle shows $a \\cdot b$. Drag it through all four quarters: where is the product positive (green), where negative (red)?",
                "Der Punkt hat die Koordinaten $(a \\mid b)$; das Rechteck zeigt $a \\cdot b$. Zieh ihn durch alle vier Viertel: Wo ist das Produkt positiv (grün), wo negativ (rot)?",
            ),
        },
        mistakes: [
            L(
                "Carrying the addition rule over: $-3 + (-2) = -5$ stays negative, but $(-3) \\cdot (-2) = +6$. Adding and multiplying have different sign rules.",
                "Die Additionsregel übertragen: $-3 + (-2) = -5$ bleibt negativ, aber $(-3) \\cdot (-2) = +6$. Addieren und Multiplizieren haben verschiedene Vorzeichenregeln.",
            ),
            L(
                "Forgetting the sign after doing the arithmetic. Decide the sign first, write it down, then multiply the numbers.",
                "Das Vorzeichen nach dem Rechnen vergessen. Bestimme zuerst das Vorzeichen, schreib es hin, dann multipliziere die Zahlen.",
            ),
            L(
                "Overlooking the bracket: $(-3)^2 = (-3) \\cdot (-3) = 9$, but $-3^2 = -(3 \\cdot 3) = -9$. Without a bracket the minus is not squared.",
                "Die Klammer übersehen: $(-3)^2 = (-3) \\cdot (-3) = 9$, aber $-3^2 = -(3 \\cdot 3) = -9$. Ohne Klammer wird das Minus nicht mitquadriert.",
            ),
        ],
        checks: [
            ask(
                L(
                    "What is the sign of $(-2) \\cdot (-3) \\cdot (-1)$?",
                    "Welches Vorzeichen hat $(-2) \\cdot (-3) \\cdot (-1)$?",
                ),
                no(
                    L("positive", "positiv"),
                    L(
                        "Three minus signs: an odd number gives minus.",
                        "Drei Minuszeichen: Eine ungerade Anzahl ergibt minus.",
                    ),
                ),
                yes(
                    L("negative", "negativ"),
                    L(
                        "Three minus signs are odd: the product is $-6$.",
                        "Drei Minuszeichen sind ungerade: Das Produkt ist $-6$.",
                    ),
                ),
            ),
            ask(
                L("$-42 : (-6) = {?}$", "$-42 : (-6) = {?}$"),
                yes(
                    "$7$",
                    L("Same signs give plus, and $42 : 6 = 7$.", "Gleiche Vorzeichen ergeben plus, und $42 : 6 = 7$."),
                ),
                no(
                    "$-7$",
                    L(
                        "Both numbers are negative: same signs give plus.",
                        "Beide Zahlen sind negativ: Gleiche Vorzeichen ergeben plus.",
                    ),
                ),
                no("$-48$", L("That would be $-42 + (-6)$.", "Das wäre $-42 + (-6)$.")),
            ),
        ],
        recap: [
            L(
                "Same signs give plus, different signs give minus. For multiplying and dividing alike.",
                "Gleiche Vorzeichen ergeben plus, verschiedene minus. Beim Multiplizieren wie beim Dividieren.",
            ),
            L(
                "Several factors: count the minus signs. Even number: plus. Odd number: minus.",
                "Mehrere Faktoren: Zähle die Minuszeichen. Gerade Anzahl: plus. Ungerade Anzahl: minus.",
            ),
            L("Sign first, then the numbers.", "Erst das Vorzeichen, dann die Zahlen."),
        ],
    },

    "powers-squares": {
        idea: L(
            "Fold a sheet of paper in half, again and again: 2 layers, 4, 8, 16, … After 10 folds there are over a thousand layers. Repeated multiplication grows fast, and powers are the short way to write it. A **square number** is the simplest case, literally the area of a square, and the square root asks the question backwards: how long is the side?",
            "Falte ein Blatt Papier in der Mitte, immer wieder: 2 Lagen, 4, 8, 16, … Nach 10-mal Falten sind es über tausend Lagen. Wiederholtes Malnehmen wächst schnell, und Potenzen schreiben es kurz auf. Eine **Quadratzahl** ist der einfachste Fall, wörtlich die Fläche eines Quadrats, und die Wurzel fragt rückwärts: Wie lang ist die Seite?",
        ),
        examples: [
            ex(
                L("$3^4$ and $4^3$", "$3^4$ und $4^3$"),
                L(
                    "$3^4$: the base 3 four times: $3 \\cdot 3 \\cdot 3 \\cdot 3 = 9 \\cdot 9 = 81$.",
                    "$3^4$: die Basis 3 viermal: $3 \\cdot 3 \\cdot 3 \\cdot 3 = 9 \\cdot 9 = 81$.",
                ),
                L(
                    "$4^3$: the base 4 three times: $4 \\cdot 4 \\cdot 4 = 64$.",
                    "$4^3$: die Basis 4 dreimal: $4 \\cdot 4 \\cdot 4 = 64$.",
                ),
                L(
                    "So base and exponent must not be swapped: $3^4 \\ne 4^3$.",
                    "Basis und Exponent darf man also nicht vertauschen: $3^4 \\ne 4^3$.",
                ),
            ),
            ex(
                L("$3.6 \\cdot 10^4$ as an ordinary number", "$3.6 \\cdot 10^4$ als gewöhnliche Zahl"),
                L("$10^4 = 10\\,000$: a one with four zeros.", "$10^4 = 10\\,000$: eine Eins mit vier Nullen."),
                L(
                    "Multiplying by $10^4$ moves the decimal point four places to the right.",
                    "Mal $10^4$ verschiebt das Komma um vier Stellen nach rechts.",
                ),
                L(
                    "$3.6 \\to 36 \\to 360 \\to 3\\,600 \\to 36\\,000$.",
                    "$3.6 \\to 36 \\to 360 \\to 3\\,600 \\to 36\\,000$.",
                ),
            ),
        ],
        lab: {
            view: [0, 13, 0, 13],
            sliders: [{ name: "n", label: L("side length", "Seitenlänge"), min: 1, max: 12, step: 1, value: 5 }],
            scene: v => {
                const n = v.n!;
                return {
                    items: [rect(0, 0, n, n, "cyan"), ...(n < 12 ? [rect(0, 0, n + 1, n + 1, "grape", false)] : [])],
                    readouts: [
                        { label: L("square", "Quadrat", "square number"), tex: `${n}^2 = ${n * n}`, tone: "cyan" },
                        { label: L("root", "Wurzel", "square root"), tex: `\\sqrt{${n * n}} = ${n}` },
                        {
                            label: L("to the next square", "bis zum nächsten Quadrat"),
                            tex: `+ ${2 * n + 1}`,
                            tone: "grape",
                        },
                    ],
                };
            },
            caption: L(
                "The filled square has $n^2$ small squares. The outline is the next square number. Watch how much is added each time: $3, 5, 7, 9, \\dots$",
                "Das gefüllte Quadrat hat $n^2$ Kästchen. Der Rahmen ist die nächste Quadratzahl. Beobachte, wie viel jedes Mal dazukommt: $3, 5, 7, 9, \\dots$",
            ),
        },
        mistakes: [
            L(
                "Multiplying base and exponent: $2^5$ is not $2 \\cdot 5 = 10$, it is $2 \\cdot 2 \\cdot 2 \\cdot 2 \\cdot 2 = 32$.",
                "Basis mal Exponent rechnen: $2^5$ ist nicht $2 \\cdot 5 = 10$, sondern $2 \\cdot 2 \\cdot 2 \\cdot 2 \\cdot 2 = 32$.",
            ),
            L(
                "Halving instead of taking the root: $\\sqrt{36}$ is $6$, because $6 \\cdot 6 = 36$, not $18$.",
                "Halbieren statt die Wurzel zu ziehen: $\\sqrt{36}$ ist $6$, denn $6 \\cdot 6 = 36$, nicht $18$.",
            ),
        ],
        checks: [
            ask(
                L("$5^3 = {?}$", "$5^3 = {?}$"),
                no(
                    "$15$",
                    L(
                        "That is $5 \\cdot 3$. A power multiplies the base by itself.",
                        "Das ist $5 \\cdot 3$. Eine Potenz multipliziert die Basis mit sich selbst.",
                    ),
                ),
                yes("$125$", L("$5 \\cdot 5 \\cdot 5 = 25 \\cdot 5$.", "$5 \\cdot 5 \\cdot 5 = 25 \\cdot 5$.")),
                no(
                    "$243$",
                    L(
                        "That is $3^5$. Base and exponent are swapped.",
                        "Das ist $3^5$. Basis und Exponent sind vertauscht.",
                    ),
                ),
            ),
            ask(
                L(
                    "Between which whole numbers does $\\sqrt{50}$ lie?",
                    "Zwischen welchen ganzen Zahlen liegt $\\sqrt{50}$?",
                ),
                no(L("6 and 7", "6 und 7"), L("$7^2 = 49$ is still below 50.", "$7^2 = 49$ liegt noch unter 50.")),
                yes(L("7 and 8", "7 und 8"), L("$7^2 = 49 < 50 < 64 = 8^2$.", "$7^2 = 49 < 50 < 64 = 8^2$.")),
                no(
                    L("24 and 26", "24 und 26"),
                    L(
                        "That is halving. The root asks: which number times itself gives 50?",
                        "Das ist Halbieren. Die Wurzel fragt: Welche Zahl mal sich selbst ergibt 50?",
                    ),
                ),
            ),
        ],
        recap: [
            L(
                "$a^n$ means: multiply $a$ by itself, $n$ factors in total.",
                "$a^n$ heißt: $a$ mit sich selbst malnehmen, insgesamt $n$ Faktoren.",
            ),
            L(
                "$\\sqrt{a}$ is the non-negative number whose square is $a$.",
                "$\\sqrt{a}$ ist die nicht negative Zahl, deren Quadrat $a$ ist.",
            ),
            L(
                "$10^n$ is a one with $n$ zeros. Multiplying by $10^n$ moves the decimal point $n$ places to the right.",
                "$10^n$ ist eine Eins mit $n$ Nullen. Mal $10^n$ verschiebt das Komma um $n$ Stellen nach rechts.",
            ),
        ],
    },
};
