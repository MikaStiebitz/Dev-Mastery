import { quizBankProblems } from "@mastery/app/quiz";
import { usesDecimalComma } from "@mastery/i18n/numbers";
import { loadCatalogs } from "@mastery/i18n/testing";
import { localize, type Localized } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import { formulaParts } from "~/components/level/LessonView";
import { ALL_LEVELS, COURSES, EXAM_QUESTIONS, type Exercise, type Question } from "~/content";
import { percentage } from "~/content/l";
import { ROBOTICS_PLACEMENT_QUIZ } from "~/content/placementQuiz";
import { codeParts } from "~/lib/code";
import {
    allOk,
    armChecks,
    astarChoice,
    astarExpand,
    astarHeuristic,
    astarPath,
    astarStart,
    circuitChecks,
    correctIndexes,
    driveResult,
    filterResult,
    frameChecks,
    matchCorrect,
    numericCorrect,
    readNumber,
    orderCorrect,
    pidResult,
    pwmCorrect,
    shuffled,
} from "~/lib/exercises";
import { DEG, E12_VALUES, adcReading, composePoses, divider, forwardKinematics, jacobian2, ledCircuit, poseMatrix, rcCharge, transformPoint, type Vec2 } from "~/lib/robotics";

import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";

import { DRIVE_REFERENCES, armAnswer, circuitAnswer } from "./solutions";

beforeAll(() => loadCatalogs(catalogs));

const CODES = LANGUAGES.map(language => language.code);

const SLUG = /^[a-z][a-z0-9-]{0,63}$/;

/** Every text (`l`, `value`, `same`) found anywhere in a value, with where it was found. */
function localizedTexts(value: unknown, path = "content"): { path: string; text: Localized }[] {
    if (typeof value !== "object" || value === null) return [];
    if ("en" in value || "de" in value) return [{ path, text: value as Localized }];
    return Object.entries(value).flatMap(([key, inner]) => localizedTexts(inner, `${path}.${key}`));
}

/** Texts a learner chooses between: none may read like another one, whatever the language. */
function expectDistinct(texts: readonly Localized[], where: string) {
    for (const language of CODES) {
        const shown = texts.map(text => localize(text, language).trim());
        expect(new Set(shown).size, `${where} in ${language}: ${shown.join(" | ")}`).toBe(texts.length);
    }
}

function checkQuestion(question: Question, where: string) {
    expect(question.id, where).toMatch(SLUG);
    expect(question.choices.length, `${where}: 3 to 5 choices`).toBeGreaterThanOrEqual(3);
    expect(question.choices.length, `${where}: 3 to 5 choices`).toBeLessThanOrEqual(5);
    const right = correctIndexes(question).length;
    if (question.multiple) expect(right, `${where}: multiple needs 2+ correct`).toBeGreaterThanOrEqual(2);
    else expect(right, `${where}: exactly one correct`).toBe(1);
    expect(right, `${where}: not everything is correct`).toBeLessThan(question.choices.length);
    expectDistinct(
        question.choices.map(choice => choice.text),
        where,
    );
}

function checkExercise(exercise: Exercise, where: string) {
    switch (exercise.kind) {
        case "numeric": {
            expect(exercise.parts.length, `${where}: 1 to 8 parts`).toBeGreaterThanOrEqual(1);
            expect(exercise.parts.length, `${where}: 1 to 8 parts`).toBeLessThanOrEqual(8);
            expect(new Set(exercise.parts.map(part => part.id)).size, where).toBe(exercise.parts.length);
            for (const part of exercise.parts) {
                expect(part.tolerance, `${where}.${part.id}: tolerance`).toBeGreaterThan(0);
                expect(Number.isFinite(part.answer), `${where}.${part.id}`).toBe(true);
            }
            break;
        }
        case "circuit": {
            const answer = circuitAnswer(exercise);
            expect(answer, `${where}: some E12 choice solves it`).toBeDefined();
            const start = exercise.circuit.type === "divider" ? [...exercise.circuit.start] : [exercise.circuit.start];
            for (const value of start) expect(E12_VALUES, `${where}: start is an E12 value`).toContain(value);
            expect(allOk(circuitChecks(exercise, start)), `${where}: the start is not already right`).toBe(false);
            break;
        }
        case "pwm": {
            const duties = Array.from({ length: 101 }, (_, duty) => duty).filter(duty => pwmCorrect(exercise, duty));
            expect(duties.length, `${where}: a whole-percent duty works`).toBeGreaterThan(0);
            expect(pwmCorrect(exercise, 20), `${where}: the slider's start (20 %) is wrong`).toBe(false);
            break;
        }
        case "hbridge": {
            expect(exercise.goals.length, where).toBeGreaterThanOrEqual(2);
            expect(exercise.goals[0], `${where}: the start (all open, coast) is not the first goal`).not.toBe("coast");
            break;
        }
        case "frame": {
            const theta = exercise.heading ?? 0;
            const rotated = transformPoint({ x: 0, y: 0, theta }, exercise.point);
            const pose = { x: exercise.target[0] - rotated[0], y: exercise.target[1] - rotated[1], theta };
            expect(allOk(frameChecks(exercise, pose)), `${where}: the worked solution passes`).toBe(true);
            // The sliders move x and y in steps of 0.5 between −4 and 8, θ in steps of 5°.
            for (const value of [pose.x, pose.y]) {
                expect(Math.abs(value * 2 - Math.round(value * 2)), `${where}: on the slider grid`).toBeLessThan(1e-9);
                expect(value).toBeGreaterThanOrEqual(-4);
                expect(value).toBeLessThanOrEqual(8);
            }
            expect(theta % 5, `${where}: θ on the slider grid`).toBe(0);
            expect(allOk(frameChecks(exercise, exercise.start)), `${where}: the start is not already right`).toBe(false);
            break;
        }
        case "arm": {
            expect([2, 3]).toContain(exercise.links.length);
            if (exercise.links.length === 3) expect(exercise.input, `${where}: three links are typed`).toBe("angles");
            exercise.targets.forEach((target, index) => {
                if (exercise.links.length === 3) expect(target.heading, `${where}: a three-link target has a heading`).toBeDefined();
                expect(armAnswer(exercise, index), `${where}: target ${index} is solvable`).toBeDefined();
                // The arm's start (45°, 30°, …) does not already solve it.
                const start = exercise.links.map((_, i) => (i === 0 ? 45 : 30));
                expect(allOk(armChecks(exercise, index, start)), `${where}: target ${index} not solved at the start`).toBe(false);
            });
            break;
        }
        case "diffdrive": {
            const reference = DRIVE_REFERENCES[where];
            expect(reference, `${where}: the test has a reference program`).toBeDefined();
            expect(reference!.length).toBeLessThanOrEqual(exercise.maxSegments);
            expect(allOk(driveResult(exercise, reference!).checks), `${where}: the reference program passes`).toBe(true);
            if (exercise.obstacles?.length) {
                // Driving straight ahead first (the obvious plan) runs into the obstacle.
                const straight = driveResult(exercise, [{ left: 0.2, right: 0.2, time: 5 }]);
                expect(straight.checks.find(check => check.id === "obstacles")?.ok, `${where}: the obstacle is in the way`).toBe(false);
            }
            break;
        }
        case "pid": {
            expect(allOk(pidResult(exercise, exercise.reference).checks), `${where}: the reference tuning passes`).toBe(true);
            expect(allOk(pidResult(exercise, exercise.start).checks), `${where}: the start does not`).toBe(false);
            for (const term of ["kp", "ki", "kd"] as const) {
                if (!exercise.terms.includes(term))
                    expect(exercise.reference[term], `${where}: a locked gain keeps its start value`).toBe(exercise.start[term]);
            }
            break;
        }
        case "filter": {
            expect(allOk(filterResult(exercise, exercise.reference).checks), `${where}: the reference α passes`).toBe(true);
            expect(allOk(filterResult(exercise, exercise.start).checks), `${where}: the start α does not`).toBe(false);
            expect(allOk(filterResult(exercise, 1).checks), `${where}: the pure gyro does not`).toBe(false);
            expect(allOk(filterResult(exercise, 0).checks), `${where}: the pure accelerometer does not`).toBe(false);
            break;
        }
        case "order": {
            expect(exercise.items.length, `${where}: 4 to 8 items`).toBeGreaterThanOrEqual(4);
            expect(exercise.items.length, `${where}: 4 to 8 items`).toBeLessThanOrEqual(8);
            const ids = exercise.items.map(item => item.id);
            expect(new Set(ids).size, where).toBe(ids.length);
            expect(orderCorrect(exercise, ids), where).toBe(true);
            expect(orderCorrect(exercise, shuffled(ids, where)), `${where}: the shuffle is not solved`).toBe(false);
            expectDistinct(
                exercise.items.map(item => item.text),
                where,
            );
            break;
        }
        case "astar": {
            const free = ([x, y]: readonly [number, number]) =>
                x >= 0 && y >= 0 && x < exercise.cols && y < exercise.rows && !exercise.walls.some(([a, b]) => a === x && b === y);
            expect(free(exercise.start) && free(exercise.goal), `${where}: start and goal lie on free cells`).toBe(true);
            let state = astarStart(exercise);
            for (let guard = 0; !state.done && guard < exercise.cols * exercise.rows; guard++) {
                const next = [...state.open]
                    .map(key => key.split(",").map(Number) as [number, number])
                    .find(cell => astarChoice(exercise, state, cell).ok)!;
                state = astarExpand(exercise, state, next);
            }
            expect(state.done, `${where}: the goal is reached`).toBe(true);
            break;
        }
        case "match": {
            expect(exercise.pairs.length, `${where}: 4 to 6 pairs`).toBeGreaterThanOrEqual(4);
            expect(exercise.pairs.length, `${where}: 4 to 6 pairs`).toBeLessThanOrEqual(6);
            expectDistinct(
                exercise.pairs.map(pair => pair.left),
                `${where}: left sides`,
            );
            expectDistinct(
                exercise.pairs.map(pair => pair.right),
                `${where}: right sides`,
            );
            expect(matchCorrect(exercise, Object.fromEntries(exercise.pairs.map(pair => [pair.id, pair.id]))), where).toBe(true);
            break;
        }
    }
}

describe.each(COURSES.map(course => [course.id, course] as const))("course %s", (_id, course) => {
    it("has an id equal to its tier and a sensible size", () => {
        expect(course.id).toBe(course.tier);
        expect(course.levels.length).toBeGreaterThanOrEqual(12);
        expect(course.levels.length).toBeLessThanOrEqual(26);
    });

    it("has words for every text in every language, and no untranslated copies of prose", () => {
        const texts = localizedTexts(course);
        expect(texts.length).toBeGreaterThan(100);
        for (const { path, text } of texts) {
            for (const language of ["en", "de"] as const) expect(text[language].trim(), `${path}.${language}`).not.toBe("");
            for (const language of CODES) expect(localize(text, language).trim(), `${path} in ${language}`).not.toBe("");
            if (text.en.length > 60 && !text.same) {
                expect(text.de, `${path}: German is a copy of the English`).not.toBe(text.en);
            }
        }
    });

    it("writes decimals the way each language does", () => {
        for (const { path, text } of localizedTexts(course)) {
            for (const language of CODES) {
                const shown = localize(text, language).replace(/`[^`]*`/g, "");
                // Not translated yet: the English text stands in
                if (language !== "en" && !text.same && shown === text.en.replace(/`[^`]*`/g, "")) continue;
                if (usesDecimalComma(language)) {
                    // "250.000" is a quarter of a million there, "0.25" is nothing
                    expect(shown, `${path} in ${language}`).not.toMatch(/(?<![\d.])(?:0\.\d|\d+\.\d{1,2}(?!\d))/);
                } else expect(shown, `${path} in ${language}`).not.toMatch(/(?<![\d,])(?:0,\d|\d+,\d{1,2}(?!\d))/);
            }
        }
    });

    it("has no plain string with a decimal number or a percentage: every language writes them its own way", () => {
        for (const level of course.levels) {
            const plain: unknown[] =
                level.kind === "lesson"
                    ? level.blocks.map(block => (block.type === "formula" ? block.tex : ""))
                    : level.kind === "exercise" && level.exercise.kind === "numeric"
                      ? (level.exercise.given ?? []).map(row => row.value)
                      : [];
            for (const text of plain) if (typeof text === "string") expect(text, level.id).not.toMatch(/\d[.,]\d|\d\s*%/);
        }
    });

    it("keeps formulas and code whole in every language", () => {
        for (const level of course.levels) {
            if (level.kind !== "lesson") continue;
            for (const block of level.blocks) {
                if (block.type === "formula" && typeof block.tex !== "string") {
                    const shape = (language: string) =>
                        formulaParts(localize(block.tex as Localized, language)).map(part =>
                            part.aligned ? part.text.split("\n").length : part.lines.map(line => line.length),
                        );
                    for (const language of CODES) expect(shape(language), `${level.id} in ${language}`).toEqual(shape("en"));
                }
                if (block.type !== "code") continue;
                const comments = block.comments ?? [];
                // English shows the code as it is written, and no comment with words is left out
                const parts = codeParts(block.code, comments, "en");
                expect(parts.map(part => part.text).join(""), level.id).toBe(block.code);
                expect(parts.filter(part => part.comment).length, level.id).toBe(comments.length);
                const bare = parts.map(part => (part.comment ? "" : part.text)).join("");
                for (const [comment] of bare.matchAll(/(?:\/\/|#).*$/gm)) expect(comment, level.id).not.toMatch(/[a-z]{3}/i);
                for (const language of CODES) {
                    for (const part of codeParts(block.code, comments, language)) {
                        if (part.comment) expect(part.text, `${level.id} in ${language}`).not.toMatch(/\n/);
                    }
                }
            }
        }
    });

    it("has unique, well-formed level ids and a mix of level kinds", () => {
        const ids = course.levels.map(level => level.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(SLUG);
        const kinds = new Set(course.levels.map(level => (level.kind === "exercise" ? level.exercise.kind : level.kind)));
        expect(kinds.has("lesson")).toBe(true);
        expect(kinds.has("quiz")).toBe(true);
        expect(kinds.size).toBeGreaterThanOrEqual(5);
    });

    it("never has more than two lessons in a row", () => {
        let run = 0;
        for (const level of course.levels) {
            run = level.kind === "lesson" ? run + 1 : 0;
            expect(run, `${level.id}: three lessons in a row`).toBeLessThanOrEqual(2);
        }
    });

    for (const level of course.levels) {
        it(`level ${level.id} is complete`, () => {
            const where = level.id;
            if (level.kind === "lesson") {
                expect(level.blocks.length, where).toBeGreaterThanOrEqual(4);
                expect(level.takeaways.length, where).toBeGreaterThanOrEqual(2);
                expect(level.takeaways.length, where).toBeLessThanOrEqual(5);
                for (const block of level.blocks) {
                    if (block.type === "links") for (const link of block.items) expect(link.href, where).toMatch(/^https:\/\//);
                }
            } else if (level.kind === "quiz") {
                expect(level.questions.length, where).toBeGreaterThanOrEqual(5);
                expect(level.questions.length, where).toBeLessThanOrEqual(8);
                expect(new Set(level.questions.map(question => question.id)).size, where).toBe(level.questions.length);
                level.questions.forEach(question => checkQuestion(question, `${where}.${question.id}`));
            } else {
                checkExercise(level.exercise, where);
            }
        });
    }

    it("has an exam pool of at least 15 valid questions", () => {
        expect(course.exam.length).toBeGreaterThanOrEqual(Math.max(15, EXAM_QUESTIONS));
        expect(new Set(course.exam.map(question => question.id)).size).toBe(course.exam.length);
        course.exam.forEach(question => checkQuestion(question, `exam.${question.id}`));
    });
});

describe("across the app", () => {
    it("never repeats a level id between courses", () => {
        const ids = ALL_LEVELS.map(entry => entry.level.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("has the three courses in teaching order", () => {
        expect(COURSES.map(course => course.id)).toEqual(["beginner", "advanced", "pro"]);
    });

    it("has a placement quiz without problems in any language", () => {
        expect(quizBankProblems(ROBOTICS_PLACEMENT_QUIZ, undefined, CODES)).toEqual([]);
    });

    it("writes a point with a semicolon where the comma is the decimal sign", () => {
        for (const { path, text } of localizedTexts([COURSES, ROBOTICS_PLACEMENT_QUIZ])) {
            for (const language of CODES.filter(usesDecimalComma)) {
                const shown = localize(text, language);
                // Not translated yet: the English text stands in
                if (!text.same && shown === text.en) continue;
                expect(shown, `${path} in ${language}`).not.toMatch(/\([−-]?\d+(?:,\d+)?, [−-]?\d/);
            }
        }
    });

    it("writes the percent sign where each language puts it", () => {
        const shown = (language: string) => localize(percentage("2200 mAh, 80 %"), language);
        expect(["en", "de", "es", "pt-BR", "tr"].map(shown)).toEqual([
            "2200 mAh, 80 %",
            "2200 mAh, 80 %",
            "2200 mAh, 80 %",
            "2200 mAh, 80%",
            "2200 mAh, %80",
        ]);
    });

    it("has a demo in a lesson for every widget the lessons can embed", () => {
        const used = new Set(
            ALL_LEVELS.flatMap(entry => (entry.level.kind === "lesson" ? entry.level.blocks : [])).flatMap(block =>
                block.type === "demo" ? [block.demo] : [],
            ),
        );
        for (const demo of ["ohm", "divider", "led", "pwm", "rc", "hbridge", "adc", "unit-circle", "frame", "arm-fk", "arm-ik", "diffdrive", "pid", "filter"])
            expect(used.has(demo as never), demo).toBe(true);
    });
});

/**
 * The numbers in the numeric exercises are typed in by hand. These recompute the ones that come from
 * the app's own models, so a typo in an answer cannot slip through.
 */
describe("worked answers agree with the maths", () => {
    const part = (levelId: string, partId: string) => {
        const level = ALL_LEVELS.find(entry => entry.level.id === levelId)?.level;
        if (level?.kind !== "exercise" || level.exercise.kind !== "numeric") throw new Error(`${levelId} is not numeric`);
        const found = level.exercise.parts.find(p => p.id === partId);
        if (!found) throw new Error(`${levelId}.${partId} missing`);
        return found;
    };
    const near = (levelId: string, partId: string, value: number) => {
        const p = part(levelId, partId);
        expect(Math.abs(p.answer - value), `${levelId}.${partId}: ${p.answer} vs ${value}`).toBeLessThanOrEqual(p.tolerance / 2);
    };

    it("electronics", () => {
        expect(divider(5, 1200, 2200).vout).toBeCloseTo(3.235, 3);
        expect(ledCircuit(5, 2, 220).current * 1000).toBeCloseTo(13.64, 2);
        expect(adcReading(1.65, 3.3, 10)).toBe(512);
        near("adc-readings", "half", adcReading(1.65, 3.3, 10));
        near("adc-readings", "steps", (3.3 / 1024) * 1000);
        near("adc-readings", "back", (300 * 3.3) / 1024);
    });

    it("capacitors", () => {
        near("rc-practice", "charge", 100 * 5);
        near("rc-practice", "tau", 4700 * 100e-6);
        near("rc-practice", "one-tau", rcCharge(5, 4700, 100e-6, 4700 * 100e-6));
        near("rc-practice", "one-second", rcCharge(5, 4700, 100e-6, 1));
        near("rc-practice", "cutoff", 1 / (2 * Math.PI * 1000 * 100e-9));
        near("rc-practice", "dip", (0.2 * 0.001) / 1000e-6);
    });

    it("takes capacitor answers in the forms a learner would type them", () => {
        const right = (id: string, text: string) => {
            const p = part("rc-practice", id);
            const read = readNumber(text, true, "deg", p.unit);
            return read.ok && numericCorrect(p, read.value, read.alt);
        };
        for (const [id, text] of [
            ["charge", "500"],
            ["charge", "500 µC"],
            ["charge", "500 uC"],
            ["charge", "0,5 mC"],
            ["charge", "0.0005 C"],
            ["charge", "100*5"],
            ["tau", "0,47 s"],
            ["tau", "470 ms"],
            ["tau", "4700*100e-6"],
            ["one-tau", "3.15"],
            ["one-tau", "5*(1-exp(-1))"],
            ["one-tau", "3161 mV"],
            ["one-second", "5*(1-e^(-1/0.47))"],
            ["one-second", "4,4 V"],
            ["cutoff", "1.59 kHz"],
            ["cutoff", "1,6 kHz"],
            ["cutoff", "1/(2*pi*1000*100e-9)"],
            ["dip", "200 mV"],
            ["dip", "0,2"],
        ] as const)
            expect(right(id, text), `${id}: ${text}`).toBe(true);
        for (const [id, text] of [
            ["charge", "50"],
            ["charge", "500 mC"],
            ["tau", "0.047"],
            ["tau", "47 ms"],
            ["one-tau", "1.84"],
            ["one-second", "0.6"],
            ["cutoff", "10000"],
            ["cutoff", "1592 kHz"],
            ["cutoff", "1592 s"],
            ["dip", "2"],
        ] as const)
            expect(right(id, text), `${id}: ${text}`).toBe(false);
    });

    it("chains the two transforms", () => {
        const robot = { x: 2, y: 1, theta: 30 };
        const sensor = composePoses(robot, { x: 0.4, y: 0.2, theta: 60 });
        const matrix = poseMatrix(sensor);
        const names = [["r11", "r12", "tx"], ["r21", "r22", "ty"]] as const;
        names.forEach((row, r) => row.forEach((id, c) => near("chain-matrices", id, matrix[r]![c]!)));
        const seen = transformPoint(sensor, [1.5, 0.5]);
        near("chain-matrices", "px", seen[0]);
        near("chain-matrices", "py", seen[1]);
        // With the three digits the matrices show, every entry is still accepted.
        const shown = (pose: typeof robot) => poseMatrix(pose).map(row => row.map(v => Number(v.toFixed(3))));
        const a = shown(robot);
        const b = shown({ x: 0.4, y: 0.2, theta: 60 });
        names.forEach((row, r) =>
            row.forEach((id, c) => {
                const entry = a[r]!.reduce((sum, v, k) => sum + v * b[k]![c]!, 0);
                expect(numericCorrect(part("chain-matrices", id), entry), id).toBe(true);
            }),
        );
        // The wrong order gives another translation.
        const swapped = composePoses({ x: 0.4, y: 0.2, theta: 60 }, robot);
        expect(numericCorrect(part("chain-matrices", "tx"), swapped.x)).toBe(false);
        expect(numericCorrect(part("chain-matrices", "ty"), swapped.y)).toBe(false);
    });

    it("A*: every tie may go either way, every other cell is refused, the path is a shortest one", () => {
        const level = ALL_LEVELS.find(entry => entry.level.id === "astar-steps")!.level;
        if (level.kind !== "exercise" || level.exercise.kind !== "astar") throw new Error("not A*");
        const exercise = level.exercise;
        const seen = new Set<string>();
        const lengths = new Set<number>();
        const picks = new Set<number>();
        const walk = (state: ReturnType<typeof astarStart>, count: number) => {
            if (state.done) {
                lengths.add(astarPath(exercise, state).length - 1);
                picks.add(count);
                return;
            }
            // The same open and closed cells lead to the same end.
            const id = `${count}|${[...state.closed].sort()}|${[...state.open].sort()}`;
            if (seen.has(id)) return;
            seen.add(id);
            const open = [...state.open].map(key => key.split(",").map(Number) as [number, number]);
            const f = ([x, y]: [number, number]) => state.g.get(`${x},${y}`)! + astarHeuristic(exercise, [x, y]);
            const lowest = Math.min(...open.map(f));
            for (const cell of open) {
                expect(astarChoice(exercise, state, cell).ok).toBe(f(cell) === lowest);
                if (f(cell) === lowest) walk(astarExpand(exercise, state, cell), count + 1);
            }
            // Walls, expanded cells and cells not seen yet cannot be picked.
            expect(astarChoice(exercise, state, exercise.start).ok).toBe(false);
            expect(astarChoice(exercise, state, exercise.walls[0]!).ok).toBe(false);
        };
        walk(astarStart(exercise), 0);
        expect([...lengths]).toEqual([8]);
        expect(Math.min(...picks)).toBeGreaterThanOrEqual(8);
        expect(Math.max(...picks)).toBeLessThanOrEqual(16);
    });

    it("trigonometry and rotations", () => {
        near("trig-practice", "x", 2.5 * Math.cos(40 * DEG));
        near("trig-practice", "y", 2.5 * Math.sin(40 * DEG));
        near("trig-practice", "theta", Math.atan2(4, -3) / DEG);
        const rot = (p: Vec2, deg: number) => transformPoint({ x: 0, y: 0, theta: deg }, p);
        near("rotate-points", "a-x", rot([2, 0], 30)[0]);
        near("rotate-points", "a-y", rot([2, 0], 30)[1]);
        near("rotate-points", "b-x", rot([1, 2], 90)[0]);
        near("rotate-points", "b-y", rot([1, 2], 90)[1]);
        near("rotate-points", "c-x", rot([3, 1], -45)[0]);
        near("rotate-points", "c-y", rot([3, 1], -45)[1]);
    });

    it("frames and forward kinematics", () => {
        const a = transformPoint({ x: 2, y: 1, theta: 90 }, [1.5, 0]);
        const b = transformPoint({ x: 4, y: -1, theta: 30 }, [2, 0.5]);
        near("sensor-to-world", "a-x", a[0]);
        near("sensor-to-world", "a-y", a[1]);
        near("sensor-to-world", "b-x", b[0]);
        near("sensor-to-world", "b-y", b[1]);
        const { points } = forwardKinematics([2, 1.5], [30, 45]);
        near("fk-practice", "elbow-x", points[1]![0]);
        near("fk-practice", "elbow-y", points[1]![1]);
        near("fk-practice", "tip-x", points[2]![0]);
        near("fk-practice", "tip-y", points[2]![1]);
    });

    it("the Jacobian", () => {
        const j = jacobian2(2, 1.5, [30, 60]);
        near("jacobian-practice", "j11", j[0][0]);
        near("jacobian-practice", "j12", j[0][1]);
        near("jacobian-practice", "j21", j[1][0]);
        near("jacobian-practice", "j22", j[1][1]);
        near("jacobian-practice", "vx", j[0][0] * 0.5);
        near("jacobian-practice", "vy", j[1][0] * 0.5);
        near("jacobian-practice", "det", j[0][0] * j[1][1] - j[0][1] * j[1][0]);
    });

    it("trajectories and torque", () => {
        near("trapezoid-profile", "tacc", 30 / 60);
        near("trapezoid-profile", "sacc", 30 ** 2 / (2 * 60));
        near("trapezoid-profile", "total", 2 * 0.5 + (90 - 2 * 7.5) / 30);
        near("trapezoid-profile", "a3", (-2 * 90) / 2 ** 3);
        near("trapezoid-profile", "vpeak", (1.5 * 90) / 2);
        const torque = 0.3 * 9.81 * 0.2 + 0.5 * 9.81 * 0.4;
        near("torque-practice", "torque", torque);
        near("torque-practice", "ratio", Math.ceil(torque / (0.05 * 0.8)));
        near("torque-practice", "rpm", 6000 / Math.ceil(torque / (0.05 * 0.8)));
        // "Round up to a whole number": the unrounded ratio is not accepted.
        expect(numericCorrect(part("torque-practice", "ratio"), torque / (0.05 * 0.8))).toBe(false);
    });
});
