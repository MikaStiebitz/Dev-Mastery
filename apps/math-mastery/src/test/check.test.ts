// @vitest-environment node
import { describe, expect, it } from "vitest";

import type { ExprTask, GraphTask, NumberTask, PointsTask, SetTask } from "~/content/types";
import { emptyAnswer, gradeTask, isAnswered, prettyInput, readNumber, solutionOf, splitSet } from "~/lib/check";
import { parse } from "~/lib/math/expr";
import { isCollected, isExpanded, isFactored } from "~/lib/check";

const L = { en: "", de: "" };

function numberTask(answer: number | string, form?: NumberTask["fields"][number]["form"], tol?: number): NumberTask {
    return { id: "t", kind: "number", prompt: L, explain: L, fields: [{ answer, form, tol }] };
}

const typed = (task: NumberTask, ...values: string[]) => gradeTask(task, { kind: "number", values });

describe("number answers", () => {
    it("accepts plain numbers with a decimal point or comma, and fractions", () => {
        const task = numberTask(2.5);
        expect(typed(task, "2.5").correct).toBe(true);
        expect(typed(task, "2,5").correct).toBe(true);
        expect(typed(task, "5/2").correct).toBe(true);
        expect(typed(task, " x = 2,5 ").correct).toBe(true);
        expect(typed(task, "2.6").correct).toBe(false);
    });

    it("does not accept the calculation itself as the result", () => {
        const task = numberTask(14);
        expect(typed(task, "2+3*4")).toMatchObject({ correct: false, reason: "not-literal" });
        expect(typed(task, "14").correct).toBe(true);
    });

    it("insists on a reduced fraction when asked", () => {
        const task = numberTask("2/3", "fraction");
        expect(typed(task, "2/3").correct).toBe(true);
        expect(typed(task, "4/6")).toMatchObject({ correct: false, reason: "not-reduced" });
        expect(typed(task, "0.6667")).toMatchObject({ correct: false, reason: "not-fraction" });
        expect(typed(numberTask(-3, "fraction"), "-3").correct).toBe(true);
    });

    it("takes exact expressions and rounded values where the task says so", () => {
        expect(typed(numberTask("5*sqrt(2)", "exact"), "5√2").correct).toBe(true);
        expect(typed(numberTask("5*sqrt(2)", "exact"), "sqrt(50)").correct).toBe(true);
        expect(typed(numberTask("5*sqrt(2)", "exact"), "7.07").correct).toBe(false);
        expect(typed(numberTask(Math.PI * 4, "literal", 0.01), "12.57").correct).toBe(true);
        expect(typed(numberTask(Math.PI * 4, "literal", 0.01), "12.5").correct).toBe(false);
    });

    it("strips a unit", () => {
        const task: NumberTask = { ...numberTask(12), fields: [{ answer: 12, unit: "cm²" }] };
        expect(typed(task, "12 cm²").correct).toBe(true);
    });

    it("marks the wrong fields of a multi-field task", () => {
        const task: NumberTask = { ...numberTask(1), fields: [{ answer: 1 }, { answer: 2 }] };
        expect(typed(task, "1", "3")).toMatchObject({ correct: false, wrongFields: [1] });
    });

    it("reads a mixed number as a whole plus a fraction, never as one long numerator", () => {
        expect(typed(numberTask(1.5), "1 1/2").correct).toBe(true);
        expect(typed(numberTask(5.5), "1 1/2").correct).toBe(false);
        expect(typed(numberTask(-1.5), "-1 1/2").correct).toBe(true);
        expect(typed(numberTask("7/4", "fraction"), "1 3/4").correct).toBe(true);
        expect(typed(numberTask("7/4", "fraction"), "1 6/8")).toMatchObject({ correct: false, reason: "not-reduced" });
        const improper: NumberTask = { ...numberTask(1), fields: [{ answer: "7/4", form: "fraction", noMixed: true }] };
        expect(typed(improper, "1 3/4")).toMatchObject({ correct: false, reason: "not-fraction" });
        expect(typed(improper, "7/4").correct).toBe(true);
        expect(typed(numberTask("7/2", "exact"), "3 1/2").correct).toBe(true);
    });

    it("reads one-character fractions, whole numbers with zero decimals and signs anywhere in a fraction", () => {
        expect(typed(numberTask("3/4", "fraction"), "¾").correct).toBe(true);
        expect(typed(numberTask(0.5), "½").correct).toBe(true);
        expect(typed(numberTask(2.5), "2½").correct).toBe(true);
        expect(typed(numberTask(5, "integer"), "5.0").correct).toBe(true);
        expect(typed(numberTask(5, "integer"), "5,00").correct).toBe(true);
        expect(typed(numberTask(5, "integer"), "5,5").correct).toBe(false);
        for (const input of ["-3/4", "-(3/4)", "(-3)/4", "3/-4", "3/(-4)"])
            expect(typed(numberTask("-3/4", "fraction"), input).correct, input).toBe(true);
        expect(typed(numberTask("-3/4", "fraction"), "-3/-4").correct).toBe(false);
    });

    it("names the form only when the value itself is right", () => {
        expect(typed(numberTask("3/4", "fraction"), "0.75")).toMatchObject({ correct: false, reason: "not-fraction" });
        expect(typed(numberTask("2/3", "fraction"), "0,75")).toEqual({ correct: false, wrongFields: [0] });
        expect(typed(numberTask(3, "integer"), "2.5").reason).toBeUndefined();
        expect(typed(numberTask(6), "3+4").reason).toBeUndefined();
        expect(typed(numberTask(7), "3+4")).toMatchObject({ reason: "not-literal" });
    });

    it("reads scientific notation as a number, as the lesson says", () => {
        for (const input of ["4.2e-4", "4,2E-4", "4.2*10^-4", "4,2*10^(-4)", "4.2·10⁻⁴"])
            expect(typed(numberTask(0.00042), input).correct, input).toBe(true);
        expect(typed(numberTask(1000), "1e3").correct).toBe(true);
        expect(typed(numberTask(0.00042), "4.2e-5").correct).toBe(false);
        expect(typed(numberTask(7), "3+4")).toMatchObject({ correct: false, reason: "not-literal" });
    });

    it("takes every dash as a minus and brackets around a negative number", () => {
        for (const form of ["integer", "literal", "fraction"] as const) {
            expect(typed(numberTask(-7, form), "–7").correct, form).toBe(true);
            expect(typed(numberTask(-7, form), "−7").correct, form).toBe(true);
            expect(typed(numberTask(-7, form), "(-7)").correct, form).toBe(true);
        }
        expect(typed(numberTask(-7), "= -7").correct).toBe(true);
        expect(typed(numberTask(2), "x₁ = 2").correct).toBe(true);
    });

    it("reads a percent sign as hundredths, unless the field itself counts in percent", () => {
        expect(typed(numberTask(0.25), "25 %").correct).toBe(true);
        expect(typed(numberTask(0.25), "0,25 %").correct).toBe(false);
        expect(typed(numberTask("1/4", "exact"), "25%").correct).toBe(true);
        const percent: NumberTask = { ...numberTask(25), fields: [{ answer: 25, unit: "%" }] };
        expect(typed(percent, "25 %").correct).toBe(true);
        expect(typed(percent, "25").correct).toBe(true);
        expect(typed(percent, "25 Prozent").correct).toBe(true);
        expect(typed(percent, "0.25").correct).toBe(false);
    });

    it("accepts the usual spellings of a unit and names a wrong one", () => {
        const area: NumberTask = { ...numberTask(12), fields: [{ answer: 12, unit: "cm²" }] };
        for (const input of ["12 cm²", "12cm^2", "12 cm2", "12"]) expect(typed(area, input).correct, input).toBe(true);
        expect(typed(area, "12 m")).toMatchObject({ correct: false, reason: "unit" });
        const money: NumberTask = { ...numberTask(12.5), fields: [{ answer: 12.5, unit: "€" }] };
        for (const input of ["12,50 €", "12.5 Euro", "12,50 EUR"])
            expect(typed(money, input).correct, input).toBe(true);
        const litres: NumberTask = { ...numberTask(30), fields: [{ answer: 30, unit: "ℓ" }] };
        expect(typed(litres, "30 l").correct).toBe(true);
    });

    it("reads thousands separators when that reading is the answer", () => {
        expect(typed(numberTask(12500, "integer"), "12.500").correct).toBe(true);
        expect(typed(numberTask(12500, "integer"), "12,500").correct).toBe(true);
        expect(typed(numberTask(12500), "12 500").correct).toBe(true);
        expect(typed(numberTask(12500), "12'500").correct).toBe(true);
        expect(typed(numberTask(1250000), "1.250.000").correct).toBe(true);
        // … and a decimal stays a decimal.
        expect(typed(numberTask(12.5), "12.500").correct).toBe(true);
        expect(typed(numberTask(12.5), "12,500").correct).toBe(true);
        expect(typed(numberTask(12, "integer"), "12.500")).toMatchObject({ correct: false, reason: undefined });
    });

    it("says so when an exact value was rounded", () => {
        expect(typed(numberTask("sqrt(2)", "exact"), "1.41")).toMatchObject({ correct: false, reason: "not-exact" });
        expect(typed(numberTask("sqrt(2)", "exact"), "1,4142")).toMatchObject({ correct: false, reason: "not-exact" });
        expect(typed(numberTask("pi/4", "exact"), "0.785")).toMatchObject({ correct: false, reason: "not-exact" });
        // A sign error or an off-by-one in rounding is simply wrong.
        expect(typed(numberTask("sqrt(2)", "exact"), "-1.41").reason).toBeUndefined();
        expect(typed(numberTask("sqrt(2)", "exact"), "1.42").reason).toBeUndefined();
        expect(typed(numberTask("sqrt(2)", "exact"), "1.5").reason).toBeUndefined();
    });

    it("rejects near misses of a rounded answer", () => {
        const task = numberTask(Math.SQRT2, "literal", 0.005);
        expect(typed(task, "1.41").correct).toBe(true);
        expect(typed(task, "1,41").correct).toBe(true);
        expect(typed(task, "1.4").correct).toBe(false);
        expect(typed(task, "1.42").correct).toBe(false);
        expect(typed(task, "-1.41").correct).toBe(false);
    });

    it("names the letter that does not belong in a number", () => {
        expect(typed(numberTask("2*pi", "exact"), "2a")).toMatchObject({ correct: false, reason: "unit" });
        expect(typed(numberTask("2*pi", "exact"), "a+b")).toMatchObject({ reason: "unknown-var", detail: "a" });
    });

    it("shows a solution a person would type", () => {
        const shown = (task: NumberTask) => {
            const solution = solutionOf(task);
            return solution.kind === "number" ? solution.values[0] : undefined;
        };
        expect(shown(numberTask(1 / 3))).toBe("1/3");
        expect(shown(numberTask(Math.PI * 4, "literal", 0.01))).toBe("12.57");
        expect(shown(numberTask(0.875, "literal", 0.00006))).toBe("0.875");
        expect(shown(numberTask(0.25))).toBe("0.25");
        expect(prettyInput("6*a + -1*b", ["a", "b"])).toBe("6a - b");
        expect(prettyInput("1*x + 6")).toBe("x + 6");
        expect(prettyInput("-1*x^3 + -1")).toBe("-x^3 - 1");
        expect(prettyInput("(x + 2)*(x - 3)")).toBe("(x + 2)(x - 3)");
        expect(prettyInput("3*sqrt(7)")).toBe("3sqrt(7)");
    });

    it("reads integers strictly, but a zero after the point does not make a decimal", () => {
        expect(readNumber("3", "integer").value).toBe(3);
        expect(readNumber("3.0", "integer").value).toBe(3);
        expect(readNumber("3.5", "integer").reason).toBe("not-integer");
        expect(readNumber("3.01", "integer").reason).toBe("not-integer");
    });
});

describe("expression answers", () => {
    const task = (answer: string, extra: Partial<ExprTask> = {}): ExprTask => ({
        id: "t",
        kind: "expr",
        prompt: L,
        explain: L,
        answer,
        ...extra,
    });
    const typedExpr = (t: ExprTask, value: string) => gradeTask(t, { kind: "expr", value });

    it("compares by value, whatever the spelling", () => {
        expect(typedExpr(task("2x+2"), "2(x+1)").correct).toBe(true);
        expect(typedExpr(task("2x+2"), "f'(x) = 2 + 2x").correct).toBe(true);
        expect(typedExpr(task("2x+2"), "2x+3").correct).toBe(false);
        expect(typedExpr(task("x^2-1"), "(x+1)(x-1)").correct).toBe(true);
        expect(typedExpr(task("x/2"), "½x").correct).toBe(true);
        expect(typedExpr(task("x^3/3", { upToConstant: true }), "⅓x³ + C").correct).toBe(true);
        expect(typedExpr(task("2.5*x"), "2½x").correct).toBe(true);
    });

    it("reads the name in front, whatever prime or subscript it carries", () => {
        for (const input of [
            "f´(x) = 2x+2",
            "f′(x)=2x+2",
            "f'(x)=2x+2",
            "= 2x+2",
            "y=2x+2",
            "f_x = 2x+2",
            "T_2(x) = 2x+2",
        ]) {
            expect(typedExpr(task("2x+2"), input).correct, input).toBe(true);
        }
        expect(typedExpr(task("2x+2"), "2x+2=0")).toMatchObject({ correct: false, reason: "parse-at", detail: "=" });
    });

    it("takes a letter in the other case when only one of the two belongs here", () => {
        expect(typedExpr(task("x^2"), "X^2").correct).toBe(true);
        expect(typedExpr(task("x^3/3", { upToConstant: true }), "x^3/3 + c").correct).toBe(true);
        expect(typedExpr(task("2*A/h", { vars: ["A", "h"] }), "2a/h").correct).toBe(true);
        // … but not when both cases are variables of the task.
        expect(typedExpr(task("a/A", { vars: ["a", "A"] }), "A/a").correct).toBe(false);
        expect(typedExpr(task("x^2"), "y^2")).toMatchObject({ correct: false, reason: "unknown-var", detail: "y" });
    });

    it("reads functions the way they are written on paper", () => {
        expect(typedExpr(task("sin(2x)"), "sin 2x").correct).toBe(true);
        expect(typedExpr(task("sin(2x)"), "sin2x").correct).toBe(true);
        expect(typedExpr(task("sin(x)^2"), "sin^2(x)").correct).toBe(true);
        expect(typedExpr(task("sin(x)^2"), "sin²(x)").correct).toBe(true);
        expect(typedExpr(task("1/cos(x)^2", { domain: { x: [-1, 1] } }), "1/cos^2 x").correct).toBe(true);
        expect(typedExpr(task("asin(x)", { domain: { x: [-0.9, 0.9] } }), "sin^-1(x)").correct).toBe(true);
        expect(typedExpr(task("sqrt(2)*x"), "√2x").correct).toBe(true);
        expect(typedExpr(task("1/x", { domain: { x: [0.5, 3] } }), "x⁻¹").correct).toBe(true);
    });

    it("rejects unknown variables with a reason", () => {
        expect(typedExpr(task("2x"), "2y")).toMatchObject({ correct: false, reason: "unknown-var", detail: "y" });
    });

    it("checks the shape when asked", () => {
        expect(typedExpr(task("x^2+2x+1", { shape: "expanded" }), "(x+1)^2")).toMatchObject({
            correct: false,
            reason: "shape-expanded",
        });
        expect(typedExpr(task("x^2+2x+1", { shape: "expanded" }), "x^2+2x+1").correct).toBe(true);
        expect(typedExpr(task("(x+1)^2", { shape: "factored" }), "x^2+2x+1").reason).toBe("shape-factored");
        expect(typedExpr(task("5x", { shape: "collected" }), "3x+2x").reason).toBe("shape-collected");
        expect(typedExpr(task("5x", { shape: "collected" }), "5x").correct).toBe(true);
    });

    it("accepts antiderivatives up to a constant", () => {
        const t = task("x^3/3", { upToConstant: true });
        expect(typedExpr(t, "x^3/3 + C").correct).toBe(true);
        expect(typedExpr(t, "1/3x^3 + 7").correct).toBe(true);
        expect(typedExpr(t, "x^3").correct).toBe(false);
    });

    it("respects a domain for logs and roots", () => {
        const t = task("1/x", { domain: { x: [0.5, 4] } });
        expect(typedExpr(t, "x^-1").correct).toBe(true);
    });

    it("tells shapes apart", () => {
        expect(isExpanded(parse("3(x+1)"))).toBe(false);
        expect(isExpanded(parse("3x+3"))).toBe(true);
        expect(isExpanded(parse("(x-2)^2"))).toBe(false);
        expect(isCollected(parse("x^2+x+x"))).toBe(false);
        expect(isCollected(parse("x^2+2x+3"))).toBe(true);
        expect(isFactored(parse("-2x(x+3)"))).toBe(true);
        expect(isFactored(parse("2x^2+6x"))).toBe(false);
    });
});

describe("solution sets", () => {
    const task = (answer: (number | string)[]): SetTask => ({ id: "t", kind: "set", prompt: L, explain: L, answer });

    it("splits what was typed into values", () => {
        expect(splitSet("x = 2; x = -3")).toEqual(["x = 2", "x = -3"]);
        expect(splitSet("2,5 und -1")).toEqual(["2,5", "-1"]);
        expect(splitSet("2, -1")).toEqual(["2", "-1"]);
        expect(splitSet("{1; 4}")).toEqual(["1", "4"]);
    });

    it("compares sets in any order and knows the empty set", () => {
        expect(gradeTask(task([2, -3]), { kind: "set", value: "-3; 2", none: false }).correct).toBe(true);
        expect(gradeTask(task([2, -3]), { kind: "set", value: "x=2", none: false })).toMatchObject({
            correct: false,
            reason: "count",
        });
        expect(gradeTask(task([]), { kind: "set", value: "", none: true }).correct).toBe(true);
        expect(gradeTask(task([1]), { kind: "set", value: "", none: true }).correct).toBe(false);
        expect(gradeTask(task(["sqrt(2)", "-sqrt(2)"]), { kind: "set", value: "±... no", none: false }).correct).toBe(
            false,
        );
        expect(gradeTask(task(["sqrt(2)", "-sqrt(2)"]), { kind: "set", value: "√2; -√2", none: false }).correct).toBe(
            true,
        );
    });
});

describe("solution sets as they are written at school", () => {
    const task = (answer: (number | string)[], extra: Partial<SetTask> = {}): SetTask => ({
        id: "t",
        kind: "set",
        prompt: L,
        explain: L,
        answer,
        ...extra,
    });
    const typedSet = (t: SetTask, value: string) => gradeTask(t, { kind: "set", value, none: false });

    it("reads L = {…}, subscripts, 'or' signs and ±", () => {
        for (const input of [
            "L = {2; -3}",
            "L={-3;2}",
            "𝕃 = {2; -3}",
            "x ∈ {2; -3}",
            "x₁ = 2; x₂ = −3",
            "x_1=2, x_2=-3",
            "x=2 ∨ x=-3",
            "x1 = 2 oder x2 = –3",
        ]) {
            expect(typedSet(task([2, -3]), input).correct, input).toBe(true);
        }
        expect(typedSet(task([3, -3]), "±3").correct).toBe(true);
        expect(typedSet(task([3, -3]), "x = ±3").correct).toBe(true);
        expect(typedSet(task(["sqrt(2)", "-sqrt(2)"]), "±√2").correct).toBe(true);
        expect(typedSet(task([3, -3]), "±2").correct).toBe(false);
        expect(typedSet(task([3]), "±3").correct).toBe(false);
    });

    it("takes a typed empty set like the ticked box", () => {
        for (const input of ["{}", "∅", "L = {}", "keine Lösung", "no solution", "keine"]) {
            expect(typedSet(task([]), input).correct, input).toBe(true);
            expect(typedSet(task([1]), input).correct, input).toBe(false);
        }
    });

    it("says so when exact solutions were rounded", () => {
        const roots = task(["(1+sqrt(5))/2", "(1-sqrt(5))/2"]);
        expect(typedSet(roots, "1.618; -0.618")).toMatchObject({ correct: false, reason: "not-exact" });
        expect(typedSet(roots, "1.618; 0.618").reason).toBeUndefined();
        expect(typedSet(roots, "(1+√5)/2; (1-√5)/2").correct).toBe(true);
        expect(typedSet(task(["sqrt(2)", "-sqrt(2)"], { tol: 0.01 }), "1.41; -1.41").correct).toBe(true);
    });

    it("splits solutions written one after the other, and reads nothing as nothing", () => {
        expect(typedSet(task([2, -3]), "x1=2 x2=-3").correct).toBe(true);
        expect(typedSet(task([2, -3]), "x = 2 x = -3").correct).toBe(true);
        expect(typedSet(task([]), ";")).toMatchObject({ correct: false, reason: "parse" });
    });
});

describe("points and graphs", () => {
    it("compares placed points as a set", () => {
        const task: PointsTask = {
            id: "t",
            kind: "points",
            prompt: L,
            explain: L,
            view: [-5, 5, -5, 5],
            answer: [
                [1, 2],
                [-3, 0],
            ],
        };
        expect(
            gradeTask(task, {
                kind: "points",
                points: [
                    [-3, 0],
                    [1, 2],
                ],
            }).correct,
        ).toBe(true);
        expect(gradeTask(task, { kind: "points", points: [[1, 2]] }).reason).toBe("count");
    });

    it("accepts any points on a graph, and finds a model answer", () => {
        const task: PointsTask = {
            id: "t",
            kind: "points",
            prompt: L,
            explain: L,
            view: [-5, 5, -5, 5],
            onGraph: "2x-1",
            count: 2,
        };
        expect(
            gradeTask(task, {
                kind: "points",
                points: [
                    [0, -1],
                    [2, 3],
                ],
            }).correct,
        ).toBe(true);
        expect(
            gradeTask(task, {
                kind: "points",
                points: [
                    [0, -1],
                    [0, -1],
                ],
            }).correct,
        ).toBe(false);
        expect(gradeTask(task, solutionOf(task)).correct).toBe(true);
    });

    it("compares graphs, not slider values", () => {
        const task: GraphTask = {
            id: "t",
            kind: "graph",
            prompt: L,
            explain: L,
            expr: "a*(x-d)^2",
            sliders: [
                { name: "a", min: -2, max: 2, step: 0.5, value: 1 },
                { name: "d", min: -3, max: 3, step: 1, value: 0 },
            ],
            target: { a: 0, d: 2 },
            view: [-5, 5, -5, 5],
        };
        expect(gradeTask(task, { kind: "graph", values: { a: 0, d: -3 } }).correct).toBe(true);
        expect(gradeTask(task, { kind: "graph", values: { a: 1, d: 2 } }).correct).toBe(false);
        // Sliders nobody touched are no answer: the exam counts and warns with this
        expect(isAnswered(task, emptyAnswer(task))).toBe(false);
        expect(isAnswered(task, { kind: "graph", values: { a: 1, d: 1 } })).toBe(true);
    });
});

describe("answers that only repeat the question", () => {
    const expr = (answer: string, shape: ExprTask["shape"]): ExprTask => ({
        id: "t",
        kind: "expr",
        prompt: L,
        explain: L,
        answer,
        shape,
    });
    const written = (task: ExprTask, value: string) => gradeTask(task, { kind: "expr", value });

    it("wants the decimal where the decimal is asked", () => {
        const task = numberTask(0.75, "decimal");
        expect(typed(task, "0.75").correct).toBe(true);
        expect(typed(task, "0,75").correct).toBe(true);
        expect(typed(task, "3/4")).toMatchObject({ correct: false, reason: "not-decimal" });
        expect(typed(task, "75%")).toMatchObject({ correct: false, reason: "not-decimal" });
        expect(typed(task, "4/5").reason).toBeUndefined();
    });

    it("wants a root simplified where the task says so", () => {
        const task: NumberTask = {
            ...numberTask("6*sqrt(2)", "exact"),
            fields: [{ answer: "6*sqrt(2)", form: "exact", simplest: true }],
        };
        for (const good of ["6sqrt(2)", "6√2", "sqrt(2)*6"]) expect(typed(task, good).correct).toBe(true);
        for (const same of ["sqrt(72)", "72^(1/2)", "3sqrt(8)", "12/sqrt(2)"]) {
            expect(typed(task, same)).toMatchObject({ correct: false, reason: "not-simplified" });
        }
        expect(typed(task, "8.49")).toMatchObject({ correct: false, reason: "not-exact" });
    });

    it("does not take a product with 1, or a half factored term, as factored", () => {
        const square = expr("(x + 3)^2", "factored");
        for (const good of ["(x+3)^2", "(x+3)(x+3)", "(-x-3)^2"]) expect(written(square, good).correct).toBe(true);
        for (const bad of ["1*(x^2+6x+9)", "(x^2+6x+9)^1", "(x^2+6x+9)/1", "x^2+6x+9"]) {
            expect(written(square, bad)).toMatchObject({ correct: false, reason: "shape-factored" });
        }
        const out = expr("6*x*(2*x+3)", "factored");
        for (const good of ["6x(2x+3)", "-6x(-2x-3)", "x*6*(3+2x)"]) expect(written(out, good).correct).toBe(true);
        for (const bad of ["1*(12x^2+18x)", "x(12x+18)", "2(6x^2+9x)", "6(2x^2+3x)", "3x(4x+6)"]) {
            expect(written(out, bad).correct).toBe(false);
        }
    });

    it("does not take a bracket over a number as collected", () => {
        const task = expr("5*x + 3", "collected");
        expect(written(task, "3 + 5x").correct).toBe(true);
        expect(written(task, "(2x+8x)/2+3")).toMatchObject({ correct: false, reason: "shape-collected" });
        expect(written(expr("x/2 + 3", "collected"), "x/2+3").correct).toBe(true);
    });

    it("reads money with thousands separators and the sign in front", () => {
        const task: NumberTask = { ...numberTask(1234.57), fields: [{ answer: 1234.57, tol: 0.011, unit: "€" }] };
        for (const good of ["1.234,57", "1,234.57", "1.234,57 €", "€1234.57"]) {
            expect(typed(task, good).correct).toBe(true);
        }
        expect(typed(task, "1.234,90").correct).toBe(false);
    });

    it("asks for a fraction in a solution set without naming a wrong value right", () => {
        const task: SetTask = { id: "t", kind: "set", prompt: L, explain: L, answer: ["3/2"], form: "fraction" };
        const set = (value: string) => gradeTask(task, { kind: "set", value, none: false });
        expect(set("3/2").correct).toBe(true);
        expect(set("1.5")).toMatchObject({ correct: false, reason: "not-fraction" });
        expect(set("6/4")).toMatchObject({ correct: false, reason: "not-reduced" });
        expect(set("1.7").reason).toBeUndefined();
    });
});
