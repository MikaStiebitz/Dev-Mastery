import type { Guide } from "@mastery/app/guide";

export const tangentNormalGuide: Guide = {
    slug: "tangent-and-normal-line",
    title: "Tangent and normal line: formulas and worked examples",
    description:
        "How to find the equation of a tangent and a normal line to a curve at a point: the formulas, three worked examples and the special cases of slope zero.",
    levelId: "tangent-lines",
    intro: [
        "**The tangent to a graph at a point is the straight line that touches the graph there and has the same slope as the graph. The normal is the line through the same point that is perpendicular to the tangent.** To find both you need the function value and the derivative at that point.",
        "The recipe is the same every time: compute the point, compute the slope with the derivative, then write the line in point-slope form. Below are the formulas, three worked examples and the one case where the normal needs special care.",
    ],
    sections: [
        {
            id: "formulas",
            heading: "The formulas",
            blocks: [
                {
                    kind: "p",
                    text: "Let the point be at x = a on the graph of f. Then the point is (a, f(a)) and the slope of the graph there is the derivative f'(a).",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `Tangent:  y = f(a) + f'(a) · (x − a)
Normal:   y = f(a) − (1 / f'(a)) · (x − a)      (if f'(a) ≠ 0)`,
                },
                {
                    kind: "p",
                    text: "The tangent uses the slope m = f'(a). Perpendicular lines have slopes whose product is −1, so the normal uses the **negative reciprocal**, −1/m. Both lines go through the same point.",
                },
            ],
        },
        {
            id: "steps",
            heading: "The steps",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "Find the **point**: calculate f(a).",
                        "Differentiate to get f'(x), and evaluate it at x = a. That is the **tangent slope** m.",
                        "Write the tangent: y = f(a) + m(x − a). Expand it if you need the form y = mx + b.",
                        "For the normal, replace m with −1/m and keep the same point.",
                    ],
                },
            ],
        },
        {
            id: "example-one",
            heading: "Example 1: f(x) = x² at x = 2",
            blocks: [
                {
                    kind: "code",
                    lang: "text",
                    code: `f(2)  = 4                   point (2, 4)
f'(x) = 2x   so   f'(2) = 4  slope of the tangent

Tangent: y = 4 + 4(x − 2) = 4x − 4
Normal:  slope −1/4,  y = 4 − (1/4)(x − 2) = −0.25x + 4.5`,
                },
                {
                    kind: "p",
                    text: "Check: the tangent passes through (2, 4) because 4·2 − 4 = 4. The normal does too, because −0.25·2 + 4.5 = 4. The slopes 4 and −0.25 multiply to −1.",
                },
            ],
        },
        {
            id: "example-two",
            heading: "Example 2: f(x) = √x at x = 4",
            blocks: [
                {
                    kind: "p",
                    text: "A function with a square root: the derivative is 1 / (2√x), so the slope at x = 4 is a quarter.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `f(4)  = 2                   point (4, 2)
f'(x) = 1 / (2√x)  so  f'(4) = 1/4

Tangent: y = 2 + (1/4)(x − 4) = 0.25x + 1
Normal:  slope −4,  y = 2 − 4(x − 4) = −4x + 18`,
                },
            ],
        },
        {
            id: "slope-zero",
            heading: "Special case: the tangent is horizontal",
            blocks: [
                {
                    kind: "p",
                    text: "If f'(a) = 0, the tangent is a horizontal line y = f(a). The normal formula would divide by zero, and rightly so: the line perpendicular to a horizontal line is **vertical**, with the equation x = a. A vertical line has no slope, so it cannot be written as y = mx + b.",
                },
                {
                    kind: "code",
                    lang: "text",
                    code: `f(x) = x³ − 3x  at x = 1
f(1)  = −2                   point (1, −2)
f'(x) = 3x² − 3   so   f'(1) = 0

Tangent: y = −2
Normal:  x = 1`,
                },
                {
                    kind: "tip",
                    text: "The opposite case is a vertical tangent (the derivative does not exist, as for the cube root at x = 0). Then the tangent is x = a and the normal is the horizontal line y = f(a).",
                },
            ],
        },
        {
            id: "mistakes",
            heading: "Common mistakes",
            blocks: [
                {
                    kind: "list",
                    items: [
                        "Using f'(x) instead of the number f'(a): the slope of a line is a constant, so evaluate the derivative at the point.",
                        "Forgetting the minus sign or the reciprocal for the normal. A quick check is that the two slopes multiply to −1.",
                        "Writing y = m(x − a) and leaving out f(a): the line must pass through the point (a, f(a)).",
                    ],
                },
            ],
        },
    ],
    faq: [
        {
            q: "What is the difference between a tangent and a normal line?",
            a: "The tangent touches the graph at a point and has the same slope as the graph there. The normal goes through the same point but is perpendicular to the tangent, so its slope is the negative reciprocal.",
        },
        {
            q: "What is the formula for the normal line?",
            a: "y = f(a) − (1 / f'(a)) · (x − a), as long as f'(a) is not zero. If f'(a) is zero the normal is the vertical line x = a.",
        },
        {
            q: "How do you find the slope of the normal?",
            a: "Take the slope m of the tangent, which is f'(a), flip it and change the sign: the normal has the slope −1/m. For m = 4 that is −1/4.",
        },
        {
            q: "How do I find the tangent line without calculus?",
            a: "For a circle, the tangent at a point is perpendicular to the radius to that point. For general curves you need the derivative, because it gives the slope at a single point.",
        },
        {
            q: "Can a tangent cross the graph?",
            a: "Yes. A tangent only has to touch the graph with the same slope at the point. It can cross the graph there (at an inflection point) or meet it again at another place.",
        },
    ],
    related: ["place-value-and-rounding", "midpoint-and-circle-equation"],
    updated: "2026-12-27",
};
