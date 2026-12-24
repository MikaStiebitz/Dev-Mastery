// @vitest-environment node
import { textIn } from "@mastery/i18n/text";
import { describe, expect, it } from "vitest";

import { ALL_LEVELS } from "~/content/courses";
import { isLocalized } from "~/content/types";
import { plainTex } from "~/lib/plainTex";
import { resolveTask } from "~/lib/tasks";

describe("labels for screen readers", () => {
    it("say a formula in signs instead of LaTeX", () => {
        expect(plainTex("$\\bar{x} =$")).toBe("x\u0304 =");
        expect(plainTex("Move $b$ to lift $f(x) = \\frac{1}{2}x^2 + b$.")).toBe("Move b to lift f(x) = 1/2x² + b.");
        expect(plainTex("$P(A \\mid B) \\approx 0{,}4$")).toBe("P(A | B) ≈ 0,4");
        expect(plainTex("$x_1 = \\frac{a + b}{\\sqrt{2}}$")).toBe("x₁ = (a + b)/√2");
        expect(plainTex("costs \\$5")).toBe("costs \\$5");
    });

    it("leave no LaTeX in any label, caption or description of a figure", () => {
        const seen: string[] = [];
        for (const { level } of ALL_LEVELS) {
            for (const block of level.lesson) {
                if (block.type === "figure" && block.figure.alt) seen.push(textIn(block.figure.alt, "en"));
                if ((block.type === "figure" || block.type === "explore") && block.caption)
                    seen.push(textIn(block.caption, "en"));
            }
            for (const source of level.tasks) {
                const task = resolveTask(source, 1, level.id);
                if (task.figure?.alt) seen.push(textIn(task.figure.alt, "en"));
                if (task.kind === "number")
                    for (const { label } of task.fields)
                        if (label) seen.push(isLocalized(label) ? textIn(label, "en") : label);
            }
        }
        expect(seen.length).toBeGreaterThan(100);
        expect(seen.map(plainTex).filter(text => /[\\{}$]/.test(text))).toEqual([]);
    });
});
