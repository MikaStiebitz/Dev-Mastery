// @vitest-environment node
import { describe, expect, it } from "vitest";

import { evaluateString, latexOf, parse, tryParse } from "~/lib/math/expr";

const value = (input: string, vars: Record<string, number> = {}, angle?: "deg" | "rad") =>
    evaluateString(input, vars, { angle });

describe("the expression parser", () => {
    it("follows the order of operations", () => {
        expect(value("2+3*4")).toBe(14);
        expect(value("(2+3)*4")).toBe(20);
        expect(value("2^3^2")).toBe(512);
        expect(value("-3^2")).toBe(-9);
        expect(value("(-3)^2")).toBe(9);
        expect(value("2^-1")).toBe(0.5);
        expect(value("10-4-3")).toBe(3);
        expect(value("48/6/2")).toBe(4);
    });

    it("lets a slider named like a constant win over the constant", () => {
        expect(value("e")).toBeCloseTo(Math.E);
        expect(value("a*(x - d)^2 + e", { a: 1, d: 0, e: 0, x: 0 })).toBe(0);
        expect(value("-(x - 2)^2 + e", { e: -2, x: 2 })).toBe(-2);
    });

    it("reads implicit multiplication", () => {
        expect(value("2x", { x: 5 })).toBe(10);
        expect(value("3(x+1)", { x: 2 })).toBe(9);
        expect(value("(x+1)(x-1)", { x: 3 })).toBe(8);
        expect(value("2pi")).toBeCloseTo(2 * Math.PI);
        expect(value("xy", { x: 2, y: 7 })).toBe(14);
        expect(value("2x^2", { x: 3 })).toBe(18);
        expect(value("x sin(x)", { x: Math.PI / 2 })).toBeCloseTo(Math.PI / 2);
    });

    it("reads decimal commas, unicode operators and roots", () => {
        expect(value("3,5+1")).toBe(4.5);
        expect(value("2·3")).toBe(6);
        expect(value("8÷2")).toBe(4);
        expect(value("5²")).toBe(25);
        expect(value("√16")).toBe(4);
        expect(value("√2·√2")).toBeCloseTo(2);
        expect(value("−4+1")).toBe(-3);
        expect(value("3π")).toBeCloseTo(3 * Math.PI);
    });

    it("knows functions, constants and factorials", () => {
        expect(value("sin(30)", {}, "deg")).toBe(0.5);
        expect(value("cos(180)", {}, "deg")).toBe(-1);
        expect(value("tan(45)", {}, "deg")).toBe(1);
        expect(value("sin(pi)")).toBe(0);
        expect(value("ln(e)")).toBe(1);
        expect(value("lg(1000)")).toBe(3);
        expect(value("log(2;8)")).toBe(3);
        expect(value("log(2, 8)")).toBe(3);
        expect(value("log_2(8)")).toBe(3);
        expect(value("log_{10}(1000)")).toBeCloseTo(3, 12);
        expect(value("½ + ¾")).toBe(1.25);
        expect(value("2½")).toBe(2.5);
        expect(value("5!")).toBe(120);
        expect(value("nCr(5;2)")).toBe(10);
        expect(value("|-3|+abs(-2)")).toBe(5);
        expect(value("root(3;27)")).toBe(3);
        expect(value("(-8)^(1/3)")).toBe(-2);
        expect(value("asin(0.5)", {}, "deg")).toBe(30);
        expect(value("e^0")).toBe(1);
        expect(value("1.5e-3")).toBe(0.0015);
    });

    it("reads functions as they are written on paper", () => {
        expect(parse("sin 2x")).toEqual(parse("sin(2x)"));
        expect(value("sin 2x cos x", { x: 0.3 })).toBeCloseTo(Math.sin(0.6) * Math.cos(0.3));
        expect(value("sin x cos x", { x: 0.3 })).toBeCloseTo(Math.sin(0.3) * Math.cos(0.3));
        expect(value("sin^2(x) + cos^2(x)", { x: 1.234 })).toBeCloseTo(1);
        expect(value("sin²(x)", { x: 0.5 })).toBeCloseTo(Math.sin(0.5) ** 2);
        expect(value("cos^-1(0.5)", {}, "deg")).toBeCloseTo(60);
        expect(value("√2x", { x: 3 })).toBeCloseTo(3 * Math.SQRT2);
        expect(value("log10(1000)")).toBe(3);
        expect(value("log2(8)")).toBe(3);
        expect(value("log100")).toBe(2);
        expect(value("x⁻¹", { x: 4 })).toBe(0.25);
        expect(value("2¹⁰")).toBe(1024);
    });

    it("rejects what it cannot read", () => {
        for (const bad of ["", "2+", "(2+3", "2)", "*3", "sin()", "3 $ 4", "nCr(5)", "2 3", "1.5.2", "1 1/2"]) {
            expect(tryParse(bad), bad).toBeNull();
        }
    });

    it("gives NaN outside a function's domain instead of throwing", () => {
        expect(value("sqrt(-1)")).toBeNaN();
        expect(value("ln(0)")).toBeNaN();
        expect(value("1/0")).toBeNaN();
        expect(value("x+1")).toBeNaN();
    });

    it("prints LaTeX for the preview", () => {
        expect(latexOf("1/2x")).toBe("\\frac{1}{2}x");
        expect(latexOf("sqrt(x)+3")).toBe("\\sqrt{x} + 3");
        expect(latexOf("2.5", "de")).toBe("2{,}5");
        expect(latexOf("-(x+1)^2")).toBe("-\\left(x + 1\\right)^{2}");
        expect(latexOf("x^(n-1)")).toBe("x^{n - 1}");
        expect(latexOf("2*3")).toBe("2 \\cdot 3");
        expect(latexOf("a-(b-c)")).toBe("a - \\left(b - c\\right)");
        expect(parse("sin x^2")).toEqual(parse("sin(x^2)"));
    });
});
