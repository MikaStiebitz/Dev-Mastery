// @vitest-environment node
import { loadCatalogs } from "@mastery/i18n/testing";
import { catalogString } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import type { ExprTask, NumberTask, SetTask } from "~/content/types";
import { calculate } from "~/lib/calculator";
import { gradeTask, readCoordinate, readNumber, splitSet, stripLeftSide } from "~/lib/check";
import { evaluateString, latexOf, latinInput } from "~/lib/math/expr";
import { localizeTex } from "~/lib/math/formula";
import { catalogs } from "~/locales";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

import { CODES, typedIn } from "./texts";

/** Answers as they are typed in Spanish, Persian, Hindi, Portuguese and Turkish. */

const empty = { en: "", de: "" };

function numberTask(field: NumberTask["fields"][number]): NumberTask {
    return { id: "t", kind: "number", prompt: empty, explain: empty, fields: [field] };
}
const accepts = (field: NumberTask["fields"][number], value: string) =>
    gradeTask(numberTask(field), { kind: "number", values: [value] }).correct;

const setTask = (answer: SetTask["answer"]): SetTask => ({
    id: "t",
    kind: "set",
    prompt: empty,
    explain: empty,
    answer,
});
const solves = (answer: SetTask["answer"], value: string) =>
    gradeTask(setTask(answer), { kind: "set", value, none: false }).correct;

describe("numbers typed in every language", () => {
    it("reads Persian, Arabic and Hindi digits with their own signs", () => {
        for (const input of ["2.5", "2,5", "۲٫۵", "۲.۵", "٢٫٥", "२.५", "\u200f۲٫۵\u200f"])
            expect(accepts({ answer: 2.5 }, input), input).toBe(true);
        for (const input of ["−۱۲", "-۱۲", "–१२", "(−۱۲)"]) expect(accepts({ answer: -12 }, input), input).toBe(true);
        expect(accepts({ answer: 12500 }, "۱۲٬۵۰۰")).toBe(true);
        expect(accepts({ answer: 2.5 }, "۲٫۶")).toBe(false);
    });

    it("reads a Persian slash as the fraction and as the decimal it often stands for", () => {
        expect(accepts({ answer: "2/5", form: "fraction" }, "۲/۵")).toBe(true);
        expect(accepts({ answer: 0.4 }, "۲/۵")).toBe(true);
        expect(accepts({ answer: 2.5 }, "۲/۵")).toBe(true);
        expect(accepts({ answer: 2.5, form: "decimal" }, "۲/۵")).toBe(true);
        // Latin digits leave no doubt: 2/5 is two fifths.
        expect(accepts({ answer: 2.5 }, "2/5")).toBe(false);
    });

    it("keeps a Persian slash a fraction where a fraction is asked, unless it starts with 0", () => {
        const reason = (answer: string, value: string) =>
            gradeTask(numberTask({ answer, form: "fraction" }), { kind: "number", values: [value] }).reason;
        expect(accepts({ answer: "1/2", form: "fraction" }, "۱/۲")).toBe(true);
        expect(accepts({ answer: "6/5", form: "fraction" }, "۱/۲")).toBe(false);
        expect(reason("6/5", "۱/۲")).toBeUndefined();
        // As for "0.75": the value is right, the form is not.
        expect(reason("3/4", "۰/۷۵")).toBe("not-fraction");
        expect(reason("3/4", "۰/۸۵")).toBeUndefined();
        expect(
            gradeTask(numberTask({ answer: "sqrt(2)", form: "exact" }), { kind: "number", values: ["۱/۴۱"] }),
        ).toMatchObject({ correct: false, reason: "not-exact" });
    });

    it("takes a wrong multiple of π as a wrong answer, not as a number with a unit", () => {
        for (const input of ["6π", "36π", "6 pi"])
            expect(gradeTask(numberTask({ answer: 6, unit: "m" }), { kind: "number", values: [input] }), input).toEqual(
                {
                    correct: false,
                    wrongFields: [0],
                    reason: input === "6 pi" ? "unit" : undefined,
                    detail: undefined,
                },
            );
        expect(readNumber("12 µ").reason).toBe("unit");
    });

    it("reads the Indian way to group a large number", () => {
        expect(accepts({ answer: 1250000 }, "12,50,000")).toBe(true);
        expect(accepts({ answer: 1250000.5 }, "12,50,000.50")).toBe(true);
        expect(accepts({ answer: 1250000 }, "१२,५०,०००")).toBe(true);
    });

    it("reads a unit in the words of the language", () => {
        for (const [unit, inputs] of [
            ["%", ["25 %", "25 por ciento", "25 por cento", "%25", "yüzde 25", "۲۵٪", "۲۵ درصد", "२५ प्रतिशत"]],
            ["€", ["25 euros", "25 avro", "۲۵ یورو", "२५ यूरो"]],
            ["ℓ", ["25 litros", "25 litre", "۲۵ لیتر", "२५ लीटर"]],
            ["°", ["25 grados", "25 graus", "25 derece", "۲۵ درجه", "२५ डिग्री"]],
            ["cm²", ["25 cm²", "۲۵ cm2"]],
        ] as const)
            for (const input of inputs) expect(accepts({ answer: 25, unit }, input), input).toBe(true);
        expect(readNumber("۱۲ متر", "literal").reason).toBe("unit");
    });

    it("reads a typed coordinate", () => {
        for (const input of ["-1.5", "−1,5", "−۱٫۵", " -१.५ "]) expect(readCoordinate(input), input).toBe(-1.5);
        for (const input of ["", " ", "x", "1/2"]) expect(readCoordinate(input), input).toBeNaN();
        // A Persian slash is the decimal point where that lies on the grid, and never a fraction misread.
        expect(readCoordinate("−۱۱/۵", 0.5)).toBe(-11.5);
        expect(readCoordinate("۰/۸", 0.2)).toBe(0.8);
        expect(readCoordinate("۰/۷۵", 0.25)).toBe(0.75);
        expect(readCoordinate("۷/۵", 0.2)).toBeNaN();
        expect(readCoordinate("۳/۴", 0.25)).toBeNaN();
        expect(readCoordinate("۱۱٫۵", 1)).toBe(11.5);
    });
});

describe("terms typed in every language", () => {
    const task: ExprTask = { id: "t", kind: "expr", prompt: empty, explain: empty, answer: "2.5*x^2 - 3*x" };

    it("reads digits, decimal signs and function names as the keyboard and the schoolbook write them", () => {
        for (const value of ["2,5x² − 3x", "۲٫۵x^۲ − ۳x", "f(x) = २.५x^२ - ३x", "y = 2,5x^2 – 3x"])
            expect(gradeTask(task, { kind: "expr", value }).correct, value).toBe(true);
        expect(evaluateString("sen(0) + tg(0) + raíz(9) + karekök(4)", {})).toBe(5);
        expect(evaluateString("√۱۶ + ٪", {})).toBeNaN();
        expect(stripLeftSide("g(x) = ۲x")).toBe(" 2x");
        expect(latinInput("‎۱؛۲،۳٪")).toBe("1;2,3%");
        expect(calculate("۲٫۵ × ۴", 0, "deg").value).toBe(10);
    });

    it("reads a Persian slash as the fraction first and as the decimal point next", () => {
        const grade = (answer: string, value: string) =>
            gradeTask({ ...task, answer }, { kind: "expr", value }).correct;
        expect(grade("0.5*x^2", "۰/۵x^۲")).toBe(true);
        expect(grade("2.5*x", "۲/۵x")).toBe(true);
        expect(grade("x/2", "۱/۲x")).toBe(true);
        expect(grade("1.2*x", "۱/۲x")).toBe(true);
        expect(grade("2.5*x", "2/5x")).toBe(false);
        expect(grade("2.5*x", "۲/۶x")).toBe(false);
    });

    it("shows the preview with the decimal sign of the language", () => {
        for (const language of CODES)
            expect(latexOf(typedIn("2.5", language), language), language).toBe(
                ["de", "es", "pt-BR", "tr"].includes(language) ? "2{,}5" : "2.5",
            );
    });
});

describe("solution sets typed in every language", () => {
    beforeAll(() => loadCatalogs(catalogs));

    it("takes 'and' and 'or' of every language and the Persian signs between two solutions", () => {
        for (const input of [
            "2 y -3",
            "2 o -3",
            "x = 2 e x = -3",
            "2 ou -3",
            "2 ve -3",
            "2 veya -3",
            "2 ya da -3",
            "۲ و −۳",
            "۲ یا −۳",
            "۲؛ −۳",
            "۲، −۳",
            "x = ۲ یا x = −۳",
            "2 और -3",
            "२ या -३",
            "Ç.K. = {2; -3}",
            "Ç = {-3; 2}",
        ])
            expect(solves([2, -3], input), input).toBe(true);
        expect(solves([7, 8], "7 u 8")).toBe(true);
        expect(solves([7, 8], "7 u 9")).toBe(false);
    });

    it("reads a Persian slash in a solution as the fraction or as the decimal", () => {
        expect(solves([2.5, -3], "۲/۵؛ −۳")).toBe(true);
        expect(solves(["2/5", -3], "۲/۵؛ −۳")).toBe(true);
        expect(solves([2.5, -3], "2/5; -3")).toBe(false);
    });

    it("keeps the letters e, o, u and y where they belong to a term", () => {
        expect(splitSet("x = e")).toEqual(["x = e"]);
        expect(splitSet("1 - e + 2")).toEqual(["1 - e + 2"]);
        expect(splitSet("2e; 3")).toEqual(["2e", "3"]);
        expect(solves(["e", "-e"], "e; -e")).toBe(true);
    });

    it("knows 'no solution' in every language, also as the box beside the field says it", () => {
        for (const input of [
            "sin solución",
            "no hay solución",
            "conjunto vacío",
            "sem solução",
            "não tem solução",
            "çözüm yok",
            "Çözümü yoktur",
            "boş küme",
            "جواب ندارد",
            "بدون جواب",
            "مجموعهٔ تهی",
            "हल नहीं",
            "कोई हल नहीं है",
            "रिक्त समुच्चय",
        ]) {
            expect(solves([], input), input).toBe(true);
            expect(solves([1], input), input).toBe(false);
        }
        for (const language of CODES) {
            const box = language === "de" ? de["task.set.none"] : catalogString(language, "task.set.none");
            expect(solves([], box || en["task.set.none"]), `${language}: ${box}`).toBe(true);
        }
    });
});

describe("a formula that every language shares", () => {
    beforeAll(() => loadCatalogs(catalogs));

    it("gets the decimal sign of the language", () => {
        for (const language of ["de", "es", "pt-BR", "tr"]) expect(localizeTex("2.5x", language)).toBe("2{,}5x");
        for (const language of ["en", "fa", "hi"]) expect(localizeTex("2.5x", language)).toBe("2.5x");
        // A repeating digit stands under a line: the point in front of it is a decimal point too.
        expect(localizeTex("0.\\overline{3}", "de")).toBe("0{,}\\overline{3}");
        expect(localizeTex("0.\\overline{3}", "en")).toBe("0.\\overline{3}");
    });

    it("puts the percent sign in front of the number in Turkish", () => {
        expect(localizeTex("\\frac{12}{48} = 25\\,\\%", "tr")).toBe("\\frac{12}{48} = \\%25");
        expect(localizeTex("9.2\\,\\%", "tr")).toBe("\\%9{,}2");
        expect(localizeTex("-10\\,\\%", "tr")).toBe("-\\%10");
        expect(localizeTex("p\\,\\%", "tr")).toBe("\\%p");
        for (const language of ["en", "de", "hi"]) expect(localizeTex("25\\,\\%", language)).toBe("25\\,\\%");
    });

    it("keeps sin, cos, tan, log, ln and lim in every language", () => {
        const tex = "\\sin x + \\cos x + \\tan x + \\log x + \\ln x + \\lim_{x \\to 0} x";
        for (const language of CODES) expect(localizeTex(tex, language)).toBe(tex);
    });

    it("names gcd and lcm and the sides of a triangle in German as before", () => {
        expect(localizeTex("\\gcd(12, 18) = 6", "en")).toBe("\\gcd(12, 18) = 6");
        expect(localizeTex("\\gcd(12, 18) = 6", "de")).toBe("\\operatorname{ggT}(12, 18) = 6");
        expect(localizeTex("\\operatorname{lcm}(4, 6)", "de")).toBe("\\operatorname{kgV}(4, 6)");
        expect(localizeTex("\\frac{\\text{opposite}}{\\text{hypotenuse}}", "de")).toBe(
            "\\frac{\\text{Gegenkathete}}{\\text{Hypotenuse}}",
        );
        expect(localizeTex("25\\,\\% \\text{ of } 80", "de")).toBe("25\\,\\% \\text{ von } 80");
    });
});
