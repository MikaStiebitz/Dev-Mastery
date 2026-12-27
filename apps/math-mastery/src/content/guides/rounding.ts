import type { Guide } from "@mastery/app/guide";

export const roundingGuide: Guide = {
    slug: "place-value-and-rounding",
    title: "Rounding numbers: nearest ten, hundred and greatest place value",
    description:
        "Place value explained, then rounding step by step: nearest ten, hundred and thousand, rounding to the greatest place value, decimals, and the .5 rule.",
    levelId: "place-value",
    intro: [
        "**To round a number, look at the digit right after the place you are rounding to. If it is 0 to 4, keep the digit and set everything after it to zero. If it is 5 to 9, add 1 to the digit first.** So 4,725 rounded to the nearest hundred is 4,700, because the digit after the hundreds place is 2.",
        "Rounding only makes sense once you can name the places of a number. This guide starts with place value, then walks through rounding to the nearest ten, hundred and thousand, rounding to the greatest place value, and rounding decimals.",
    ],
    sections: [
        {
            id: "place-value",
            heading: "Place value: what each digit is worth",
            blocks: [
                {
                    kind: "p",
                    text: "In our number system a digit is worth more the further left it stands. In 4,725 the digit 7 stands in the hundreds place, so it is worth 700, not 7. The whole number is the sum of its digits times their place values.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `4,725 = 4 × 1,000 + 7 × 100 + 2 × 10 + 5 × 1

Place:   ten thousands | thousands | hundreds | tens | ones
Digit:         0       |     4     |    7     |  2   |  5`,
                },
                {
                    kind: "p",
                    text: "Each place is ten times the one on its right: ones, tens, hundreds, thousands, ten thousands, hundred thousands, millions. After the decimal point the places get ten times smaller: tenths, hundredths, thousandths.",
                },
            ],
        },
        {
            id: "rounding-rule",
            heading: "The rounding rule in three steps",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "**Find the place** you round to (for example the hundreds place) and underline its digit.",
                        "**Look at the digit to its right.** This is the deciding digit.",
                        "**0, 1, 2, 3, 4:** round down, the underlined digit stays. **5, 6, 7, 8, 9:** round up, the underlined digit goes up by 1. Every digit after the rounding place becomes 0.",
                    ],
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `4,725 to the nearest ten:       deciding digit 5 → up   → 4,730
4,725 to the nearest hundred:   deciding digit 2 → down → 4,700
4,725 to the nearest thousand:  deciding digit 7 → up   → 5,000`,
                },
                {
                    kind: "tip",
                    text: "A 9 that goes up carries over: 3,962 rounded to the nearest hundred is 4,000, because 9 + 1 = 10 and the carry changes the thousands digit from 3 to 4.",
                },
            ],
        },
        {
            id: "greatest-place",
            heading: "Rounding to the greatest place value",
            blocks: [
                {
                    kind: "p",
                    text: "The **greatest place value** of a number is the place of its first digit, the one furthest to the left. Rounding to the greatest place value leaves one significant digit followed by zeros. It is the quick way to estimate.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `38,274  greatest place: ten thousands   deciding digit 8 → up   → 40,000
6,499   greatest place: thousands       deciding digit 4 → down → 6,000
849     greatest place: hundreds        deciding digit 4 → down → 800
95      greatest place: tens            deciding digit 5 → up   → 100`,
                },
                {
                    kind: "p",
                    text: "Estimates are handy for checking an answer: 38,274 + 6,499 is about 40,000 + 6,000 = 46,000, and the exact answer is 44,773, which is close enough to catch a big mistake.",
                },
            ],
        },
        {
            id: "decimals",
            heading: "Rounding decimals",
            blocks: [
                {
                    kind: "p",
                    text: "The rule does not change after the decimal point. Pick the place, look at the next digit, and drop everything after the rounding place (you do not need zeros there).",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `3.14159 to 2 decimal places:  deciding digit 1 → down → 3.14
3.14159 to 3 decimal places:  deciding digit 5 → up   → 3.142
2.675   to 2 decimal places:  deciding digit 5 → up   → 2.68
0.0382  to 1 significant digit (greatest place, hundredths): → 0.04`,
                },
                {
                    kind: "p",
                    text: "Round the original number once. Do not round 2.4449 to 2.445 and then to 2.45: the original rounds to 2.44 to two decimals, because the digit after the second decimal is 4.",
                },
            ],
        },
        {
            id: "halves",
            heading: "What about exactly 5?",
            blocks: [
                {
                    kind: "p",
                    text: "In school, a deciding digit of 5 always rounds up, so 2.5 becomes 3 and 4,725 becomes 4,730 to the nearest ten. Negative numbers usually round half **away from zero**, so −2.5 becomes −3.",
                },
                {
                    kind: "p",
                    text: "Some software uses a different rule, called rounding half to even, to avoid a bias when it rounds many values: Python's `round(2.5)` gives 2 and `round(3.5)` gives 4, and `round(4725, -1)` gives 4720. If the result of a program surprises you, this is the reason.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "How do you round to the nearest hundred?",
            a: "Look at the tens digit. If it is 0 to 4, keep the hundreds digit and replace the tens and ones by zeros. If it is 5 to 9, add 1 to the hundreds digit first. 4,725 becomes 4,700; 4,750 becomes 4,800.",
        },
        {
            q: "What does round to the greatest place value mean?",
            a: "Round to the place of the leftmost digit, so only one non-zero digit is left. 38,274 becomes 40,000 and 849 becomes 800.",
        },
        {
            q: "Do you round up on exactly 5?",
            a: "Yes, in the usual school rule: 5 and above rounds up. Some programming languages round halves to the nearest even number instead, so check your tool before you rely on it.",
        },
        {
            q: "What is the difference between rounding and truncating?",
            a: "Truncating just cuts off the digits after a place, so 3.99 becomes 3. Rounding looks at the first cut-off digit and may go up, so 3.99 rounds to 4.",
        },
        {
            q: "How do I round to a decimal place?",
            a: "Count the places after the decimal point: tenths, hundredths, thousandths. Look at the next digit and apply the same rule. 7.846 rounded to one decimal place is 7.8, to two it is 7.85.",
        },
    ],
    related: ["tangent-and-normal-line", "midpoint-and-circle-equation"],
    updated: "2026-12-27",
};
