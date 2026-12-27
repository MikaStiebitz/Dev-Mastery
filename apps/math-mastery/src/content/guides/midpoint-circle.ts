import type { Guide } from "@mastery/app/guide";

export const midpointCircleGuide: Guide = {
    slug: "midpoint-and-circle-equation",
    title: "Midpoint formula, distance formula and the equation of a circle",
    description:
        "The midpoint and distance formulas with examples, then how to use them to find the center, radius and equation of a circle from the ends of a diameter.",
    levelId: "distance-midpoint",
    intro: [
        "**The midpoint of two points is the average of their coordinates: M = ((x₁ + x₂) / 2, (y₁ + y₂) / 2).** The distance between them comes from Pythagoras: d = √((x₂ − x₁)² + (y₂ − y₁)²). A circle with center (h, k) and radius r has the equation (x − h)² + (y − k)² = r².",
        "These three formulas work together. If you know the two ends of a diameter, the midpoint is the center, half the distance is the radius, and you can write the equation straight away. This guide shows each formula and one example that uses all of them.",
    ],
    sections: [
        {
            id: "midpoint",
            heading: "The midpoint formula",
            blocks: [
                {
                    kind: "p",
                    text: "To find the point halfway between A(x₁, y₁) and B(x₂, y₂), average the x-coordinates and average the y-coordinates separately.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `A(−2, 1)   B(6, 7)

M = ( (−2 + 6) / 2 , (1 + 7) / 2 ) = (2, 4)`,
                },
                {
                    kind: "p",
                    text: "To find a missing end point, turn it around: if M is the midpoint and A one end, the other end is B = 2M − A. For M(1, 2) and A(−3, 0): B = (2·1 + 3, 2·2 − 0) = (5, 4).",
                },
            ],
        },
        {
            id: "distance",
            heading: "The distance formula",
            blocks: [
                {
                    kind: "p",
                    text: "The horizontal and vertical differences between two points are the legs of a right triangle, and the distance is its hypotenuse. That is the Pythagorean theorem in the coordinate plane.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `A(−2, 1)   B(6, 7)

d = √( (6 − (−2))² + (7 − 1)² ) = √(8² + 6²) = √100 = 10`,
                },
                {
                    kind: "tip",
                    text: "The order of the points does not matter, because the differences are squared. Watch the signs when a coordinate is negative: 6 − (−2) is 8, not 4.",
                },
            ],
        },
        {
            id: "circle",
            heading: "The equation of a circle",
            blocks: [
                {
                    kind: "p",
                    text: "A circle is all points at distance r from the center (h, k). Write the distance formula, set it equal to r and square both sides, and you get the circle equation.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `(x − h)² + (y − k)² = r²

Center (2, 4), radius 5:   (x − 2)² + (y − 4)² = 25`,
                },
                {
                    kind: "p",
                    text: "Read the center out of the brackets with the **opposite sign**: (x − 2) means the center has x = 2, and (x + 3) means x = −3. The right side is the radius **squared**, so 25 means r = 5.",
                },
                {
                    kind: "p",
                    text: "Is a point on the circle? Put it in. For (6, 7): (6 − 2)² + (7 − 4)² = 16 + 9 = 25, so it is on the circle. A result below 25 means the point is inside: (4, 5) gives 4 + 1 = 5. A result above 25 means outside: (7, 9) gives 25 + 25 = 50.",
                },
            ],
        },
        {
            id: "diameter",
            heading: "Example: a circle from the ends of a diameter",
            blocks: [
                {
                    kind: "p",
                    text: "A circle has a diameter with the end points A(−2, 1) and B(6, 7). Find its equation.",
                },
                {
                    kind: "list",
                    items: [
                        "**Center** = midpoint of AB = (2, 4).",
                        "**Diameter** = distance AB = 10, so the **radius** is 10 / 2 = 5.",
                        "**Equation:** (x − 2)² + (y − 4)² = 5² = 25.",
                    ],
                },
                {
                    kind: "p",
                    text: "Check with the other end point: A(−2, 1) gives (−2 − 2)² + (1 − 4)² = 16 + 9 = 25. Both ends of the diameter lie on the circle, as they must.",
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is the midpoint formula?",
            a: "M = ((x₁ + x₂) / 2, (y₁ + y₂) / 2). You add the x-coordinates and divide by 2, then do the same with the y-coordinates.",
        },
        {
            q: "How do you find the center of a circle from the endpoints of a diameter?",
            a: "The center is the midpoint of the diameter. Average the x-coordinates and the y-coordinates of the two end points.",
        },
        {
            q: "How do you find the radius from two points of a diameter?",
            a: "Calculate the distance between the two points with the distance formula and divide it by 2.",
        },
        {
            q: "What is the standard form of the equation of a circle?",
            a: "(x − h)² + (y − k)² = r², where (h, k) is the center and r is the radius. For center (0, 0) it is just x² + y² = r².",
        },
        {
            q: "How do I find the other end of a segment if I know the midpoint?",
            a: "Double the midpoint and subtract the known end point, coordinate by coordinate: B = 2M − A.",
        },
    ],
    related: ["tangent-and-normal-line", "place-value-and-rounding"],
    updated: "2026-12-27",
};
