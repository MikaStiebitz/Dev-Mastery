// @vitest-environment node
import { loadCatalogs } from "@mastery/i18n/testing";
import { textIn } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import { ALL_LEVELS } from "~/content/courses";
import { GUIDES } from "~/content/guide";
import { isLocalized, type FigureItem, type Lab, type Localized, type Pt, type Text } from "~/content/types";
import { tryParse } from "~/lib/math/expr";
import { catalogs } from "~/locales";

import { CODES, expectFormulas, expectSharedTex, formulas, shown } from "./texts";

beforeAll(() => loadCatalogs(catalogs));

/** "%70" in Turkish, "۷۰٪" in Persian: a percentage outside a formula is written with `percent`, not as a string. */
function checkPercent(text: Text, where: string) {
    if (!isLocalized(text)) expect(text.replace(/\$[^$]*\$/g, ""), `${where}: use percent()`).not.toContain("%");
}

/** A text is there in every language, has balanced $ and ** and only math KaTeX can set. */
function checkText(text: Text, where: string) {
    for (const language of CODES) {
        const version = textIn(text, language);
        expect(version.trim().length, `${where}: empty text`).toBeGreaterThan(0);
        expect(version, where).not.toMatch(/undefined|NaN|\[object|⟦/);
        const dollars = version.replace(/\\\$/g, "").split("$").length - 1;
        expect(dollars % 2, `${where}: unbalanced $ in "${version}"`).toBe(0);
        expect((version.split("**").length - 1) % 2, `${where}: unbalanced ** in "${version}"`).toBe(0);
    }
    expectFormulas(text, where);
    checkPercent(text, where);
    if (isLocalized(text)) {
        // The same formulas in both languages, give or take the decimal comma and German words.
        expect(formulas(text.de).length, `${where}: en and de differ in their number of formulas`).toBe(
            formulas(text.en).length,
        );
    }
}

const finite = (value: number) => Number.isFinite(value);
const finitePt = (point: Pt) => finite(point[0]) && finite(point[1]);

function checkItem(item: FigureItem, where: string) {
    switch (item.kind) {
        case "fn":
            expect(tryParse(item.expr), `${where}: cannot parse "${item.expr}"`).not.toBeNull();
            break;
        case "area":
            expect(tryParse(item.expr), `${where}: cannot parse "${item.expr}"`).not.toBeNull();
            if (item.lower) expect(tryParse(item.lower), `${where}: cannot parse "${item.lower}"`).not.toBeNull();
            expect(finite(item.from) && finite(item.to), where).toBe(true);
            break;
        case "point":
        case "text":
            expect(finitePt(item.at), `${where}: ${item.kind} at ${item.at}`).toBe(true);
            if (item.kind === "text") checkPercent(item.text, where);
            break;
        case "segment":
            expect(finitePt(item.from) && finitePt(item.to), `${where}: segment`).toBe(true);
            break;
        case "vector":
            expect(finitePt(item.to) && (!item.from || finitePt(item.from)), `${where}: vector`).toBe(true);
            break;
        case "polygon":
            expect(item.points.every(finitePt), `${where}: polygon`).toBe(true);
            break;
        case "circle":
            expect(finitePt(item.center) && finite(item.r) && item.r >= 0, `${where}: circle`).toBe(true);
            break;
        case "vline":
            expect(finite(item.x), `${where}: vline`).toBe(true);
            break;
    }
}

/** Every slider at its start, both ends and a few steps between; every point at its start and the corners. */
function labStates(lab: Lab): { v: Record<string, number>; p: Record<string, Pt> }[] {
    const sliders = lab.sliders ?? [];
    const points = lab.points ?? [];
    const v0 = Object.fromEntries(sliders.map(slider => [slider.name, slider.value]));
    const p0 = Object.fromEntries(points.map(point => [point.name, point.at]));
    const states = [{ v: v0, p: p0 }];
    for (const slider of sliders) {
        const steps = Math.round((slider.max - slider.min) / slider.step);
        const stride = Math.max(1, Math.floor(steps / 24));
        for (let index = 0; index <= steps; index += stride) {
            states.push({ v: { ...v0, [slider.name]: Number((slider.min + index * slider.step).toFixed(6)) }, p: p0 });
        }
        states.push({ v: { ...v0, [slider.name]: slider.max }, p: p0 });
    }
    const [xmin, xmax, ymin, ymax] = lab.view;
    for (const point of points) {
        const spots: Pt[] = [
            [xmin, ymin],
            [xmin, ymax],
            [xmax, ymin],
            [xmax, ymax],
            [0, 0],
            [(xmin + xmax) / 2, (ymin + ymax) / 2],
        ];
        for (const [x, y] of spots) {
            const at: Pt = [point.axis === "y" ? point.at[0] : x, point.axis === "x" ? point.at[1] : y];
            states.push({ v: v0, p: { ...p0, [point.name]: at } });
            // All points on the same spot is the nastiest case (zero lengths, zero areas).
            states.push({ v: v0, p: Object.fromEntries(points.map(other => [other.name, at])) });
        }
    }
    return states;
}

function checkLab(lab: Lab, where: string) {
    checkText(lab.caption, `${where} caption`);
    expect((lab.sliders?.length ?? 0) + (lab.points?.length ?? 0), `${where}: nothing to move`).toBeGreaterThan(0);
    const [xmin, xmax, ymin, ymax] = lab.view;
    for (const slider of lab.sliders ?? []) {
        expect(slider.min <= slider.value && slider.value <= slider.max, `${where}: slider ${slider.name}`).toBe(true);
        if (slider.label) checkText(slider.label, `${where} slider ${slider.name}`);
        else expectSharedTex(slider.name, `${where} slider ${slider.name}`);
    }
    for (const point of lab.points ?? []) {
        const [x, y] = point.at;
        expect(x >= xmin && x <= xmax && y >= ymin && y <= ymax, `${where}: point ${point.name} starts outside`).toBe(
            true,
        );
    }
    const seen = new Set<string>();
    for (const { v, p } of labStates(lab)) {
        const state = `${where} at ${JSON.stringify({ v, p })}`;
        const scene = lab.scene(v, p);
        expect(scene.items.length, `${state}: draws nothing`).toBeGreaterThan(0);
        for (const item of scene.items) checkItem(item, state);
        for (const readout of scene.readouts ?? []) {
            checkText(readout.label, `${state} readout`);
            expect(readout.tex, state).not.toMatch(/undefined|NaN|Infinity/);
            expectSharedTex(readout.tex, `${state} readout`);
        }
        if (scene.note) checkText(scene.note, `${state} note`);
        seen.add(JSON.stringify([scene.readouts?.map(readout => readout.tex), scene.items.length, scene.note]));
    }
    // An experiment that shows the same thing in every state is a picture, not an experiment.
    expect(seen.size, `${where}: the scene never changes`).toBeGreaterThan(1);
}

describe("the guides", () => {
    it("exist for every level, and for no level that does not exist", () => {
        const ids = ALL_LEVELS.map(entry => entry.level.id);
        expect(ids.filter(id => !GUIDES[id])).toEqual([]);
        expect(Object.keys(GUIDES).filter(id => !ids.includes(id))).toEqual([]);
    });

    it("give every level a worked example, mistakes, checks and a recap", () => {
        for (const { level } of ALL_LEVELS) {
            const guide = level.guide;
            if (!guide) continue;
            const examples = (guide.examples?.length ?? 0) + level.lesson.filter(b => b.type === "example").length;
            expect(examples, `${level.id}: no worked example`).toBeGreaterThan(0);
            expect(guide.mistakes.length, `${level.id}: mistakes`).toBeGreaterThanOrEqual(2);
            expect(guide.checks.length, `${level.id}: checks`).toBeGreaterThanOrEqual(2);
            expect(guide.recap.length, `${level.id}: recap`).toBeGreaterThanOrEqual(2);
            expect(
                guide.recap.length,
                `${level.id}: recap is a list to remember, not a second lesson`,
            ).toBeLessThanOrEqual(4);
        }
    });

    describe.each(Object.entries(GUIDES))("%s", (id, guide) => {
        it("has text that renders in every language", () => {
            checkText(guide.idea, `${id} idea`);
            const idea = guide.idea as Localized;
            expect(idea.en.length, `${id}: the idea is a paragraph, not a slogan`).toBeGreaterThan(140);
            for (const [index, example] of (guide.examples ?? []).entries()) {
                checkText(example.title, `${id} example ${index + 1}`);
                expect(example.steps.length, `${id} example ${index + 1}: steps`).toBeGreaterThanOrEqual(2);
                for (const step of example.steps) checkText(step, `${id} example ${index + 1}`);
            }
            for (const mistake of guide.mistakes) checkText(mistake, `${id} mistake`);
            for (const line of guide.recap) checkText(line, `${id} recap`);
            if (guide.sim) checkText(guide.sim.caption, `${id} sim`);
        });

        it("has checks with one right answer and a reason for every option", () => {
            for (const [index, check] of guide.checks.entries()) {
                const where = `${id} check ${index + 1}`;
                checkText(check.question, where);
                expect(check.options.length, where).toBeGreaterThanOrEqual(2);
                expect(check.options.filter(option => option.correct).length, `${where}: right answers`).toBe(1);
                for (const language of CODES) {
                    const labels = check.options.map(option => shown(option.label, language));
                    expect(new Set(labels).size, `${where}: the same option twice (${language})`).toBe(labels.length);
                }
                for (const option of check.options) {
                    checkText(option.label, where);
                    checkText(option.why, where);
                }
            }
        });

        it.runIf(guide.lab)("has an experiment that draws in every state", () => {
            checkLab(guide.lab!, `${id} lab`);
        });
    });
});
