import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { geometry, placeCurveLabels, Plane } from "~/components/math/Plane";
import { SliderGraph } from "~/components/tasks/TaskWidget";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { ALL_LEVELS } from "~/content/courses";
import type { Figure } from "~/content/types";
import { evaluate, parse } from "~/lib/math/expr";
import { resolveTask } from "~/lib/tasks";

afterEach(cleanup);

/** The formula under a slider graph: its LaTeX, and whether KaTeX set all of it (it prints the rest in red). */
function formulaUnder(expr: string, values: Record<string, number>) {
    const sliders = Object.entries(values).map(([name, value]) => ({ name, value, min: -5, max: 5, step: 0.5 }));
    const { container, unmount } = render(
        <LanguageProvider>
            <SliderGraph
                expr={expr}
                sliders={sliders}
                values={values}
                onChange={() => {}}
                view={[-5, 5, -5, 5]}
                label="graph"
            />
        </LanguageProvider>,
    );
    const line = container.querySelector("p")!;
    const tex = line.querySelector("annotation")!.textContent!.replace(/\\left|\\right/g, "");
    const red = /#cc0000/i.test(line.innerHTML);
    unmount();
    return { tex, red };
}

describe("the formula under a slider graph", () => {
    it.each([
        ["a*sin(x) + d", { a: 1, d: 0 }, "y = \\sin(x)"],
        ["a*sin(b*(x - c)) + d", { a: 2, b: 1, c: 0, d: -1 }, "y = 2 \\cdot \\sin(x) - 1"],
        ["a*sin(b*(x - c)) + d", { a: 1, b: 1, c: 1, d: 0 }, "y = \\sin(x - 1)"],
        ["2*a*(x - a) + a^2", { a: 1 }, "y = 2 \\cdot (x - 1) + 1^{2}"],
        ["2*a*(x - a) + a^2", { a: -1 }, "y = 2 \\cdot (-1) \\cdot (x + 1) + (-1)^{2}"],
        ["2*a*(x - a) + a^2", { a: 0 }, "y = 2 \\cdot 0 \\cdot x + 0^{2}"],
        ["a*(x - d)^2 + e", { a: -1, d: -1, e: 0 }, "y = -(x + 1)^{2}"],
        ["a*(x - d)^2 + e", { a: 1, d: 0, e: 0 }, "y = x^{2}"],
        ["x^2 + p*x + q", { p: 0, q: -6 }, "y = x^{2} - 6"],
        ["x^2 + p*x + q", { p: 1, q: 0 }, "y = x^{2} + x"],
    ])("%s with %o", (expr, values, tex) => {
        expect(formulaUnder(expr, values as Record<string, number>).tex).toBe(tex);
    });

    it("is whole for every slider of the lessons and tasks, also where a factor or a term vanishes", () => {
        const graphs = ALL_LEVELS.flatMap(({ level }) => [
            ...level.lesson.flatMap(block => (block.type === "explore" ? [block] : [])),
            ...level.tasks.flatMap(source => {
                const task = resolveTask(source, 1, level.id);
                return task.kind === "graph" ? [task] : [];
            }),
        ]);
        expect(graphs.length).toBeGreaterThan(5);
        for (const { expr, sliders } of graphs) {
            const start = Object.fromEntries(sliders.map(slider => [slider.name, slider.value]));
            for (const slider of sliders)
                for (const value of [slider.min, -1, 0, 1, slider.max]) {
                    if (value < slider.min || value > slider.max) continue;
                    const values = { ...start, [slider.name]: value };
                    const { tex, red } = formulaUnder(expr, values);
                    const where = `${expr} with ${JSON.stringify(values)}: ${tex}`;
                    expect(red, where).toBe(false);
                    expect(tex, where).not.toMatch(/[-+(]\s*\)|\\cdot\s*\)|x\^\{2\} \\cdot x/);
                }
        }
    }, 30_000);
});

describe("the names of the curves in a figure", () => {
    const figures: [string, Figure][] = [];
    for (const { level } of ALL_LEVELS) {
        for (const block of level.lesson) if (block.type === "figure") figures.push([level.id, block.figure]);
        for (const source of level.tasks)
            for (let seed = 1; seed <= 20; seed += 1) {
                const { figure } = resolveTask(source, seed, level.id);
                if (figure) figures.push([`${level.id}/${source.id} seed ${seed}`, figure]);
            }
    }
    const named = figures.filter(([, { items }]) => items.some(item => item.kind === "fn" && item.label));

    it("are drawn", () => {
        const [, figure] = named.find(([where]) => where === "linear-systems")!;
        const { getByText } = render(
            <LanguageProvider>
                <Plane view={figure.view} items={figure.items} label="plane" />
            </LanguageProvider>,
        );
        for (const name of ["y = x + 1", "y = -2x + 7"]) expect(getByText(name)).toBeInTheDocument();
    });

    it("stand inside the picture, beside every curve and clear of each other", () => {
        expect(named.length).toBeGreaterThan(5);
        for (const [where, { items, view }] of named) {
            const { width, height, fromPx, toPx } = geometry(view);
            const labels = placeCurveLabels(items, view, text => (typeof text === "string" ? text : text.en));
            expect(labels.length, where).toBe(items.filter(item => item.kind === "fn" && item.label).length);
            // The text as it is on a phone: 24 px high, about 12 px per letter.
            const boxes = labels.map(({ text, x, y }) => ({ x, y, w: text.length * 6, h: 10 }));
            for (const [index, box] of boxes.entries()) {
                expect(box.x - box.w >= 0 && box.x + box.w <= width, `${where}: left and right`).toBe(true);
                expect(box.y - box.h >= 0 && box.y + box.h <= height, `${where}: top and bottom`).toBe(true);
                for (const other of boxes.slice(index + 1))
                    expect(
                        Math.abs(box.x - other.x) >= box.w + other.w || Math.abs(box.y - other.y) >= box.h + other.h,
                        `${where}: two names on each other`,
                    ).toBe(true);
                for (const item of items) {
                    if (item.kind !== "fn") continue;
                    for (let px = box.x - box.w; px <= box.x + box.w; px += 1) {
                        const [, py] = toPx(0, evaluate(parse(item.expr), { x: fromPx(px, 0)[0] }));
                        expect(Math.abs(py - box.y) < box.h, `${where}: ${item.expr} runs through a name`).toBe(false);
                    }
                }
            }
        }
    });
});
