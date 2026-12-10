// @vitest-environment node
import { describe, expect, it } from "vitest";

import type { ExprTask, GraphTask, NumberTask, PointsTask, SetTask } from "~/content/types";
import { gradeTask, readNumber, solutionOf, splitSet } from "~/lib/check";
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

    it("reads integers strictly", () => {
        expect(readNumber("3", "integer").value).toBe(3);
        expect(readNumber("3.0", "integer").reason).toBe("not-integer");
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
    });
});
