import { SHARED_LANGUAGE_EXPLICIT_KEY, SHARED_LANGUAGE_KEY } from "@mastery/i18n/createI18n";
import { loadCatalogs } from "@mastery/i18n/testing";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ExerciseSwitch } from "~/components/level/LevelPage";
import { QuizView } from "~/components/level/QuizView";
import { Readout } from "~/components/widgets/Controls";
import {
    ALL_LEVELS,
    type Exercise,
    type ExerciseLevel,
    type Localized,
    type Question,
    type QuizLevel,
} from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { astarChoice, astarExpand, astarStart, correctIndexes } from "~/lib/exercises";
import { E12_VALUES, transformPoint, type Bridge } from "~/lib/robotics";
import { catalogs } from "~/locales";

import { DRIVE_REFERENCES, armAnswer, circuitAnswer } from "./solutions";

afterEach(cleanup);

// Reduced motion: the arm and the robot jump to their end pose, so the checks run at once.
beforeAll(() => {
    window.matchMedia = ((query: string) => ({
        matches: query.includes("reduce"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
    })) as typeof window.matchMedia;
});

const wrap = (ui: ReactNode) => <LanguageProvider>{ui}</LanguageProvider>;

/** What RichText shows for a content string: the `code` and **bold** markers are gone. */
const plain = (text: string) => text.replace(/`/g, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
const en = (text: Localized) => plain(text.en);

function byText(selector: string, text: string): HTMLElement {
    const hits = [...document.querySelectorAll<HTMLElement>(selector)].filter(element =>
        element.textContent?.replace(/\s+/g, " ").trim().includes(text),
    );
    if (hits.length === 0) throw new Error(`No ${selector} contains "${text}"`);
    // The innermost one: a label inside a fieldset also matches the fieldset's own text.
    return hits.find(hit => !hits.some(other => other !== hit && hit.contains(other))) ?? hits[0]!;
}

const ranges = () => [...document.querySelectorAll<HTMLInputElement>('input[type="range"]')];
/** The answer fields (NumberField), in order; the calculator's own input is not one of them. */
const fields = () => [...document.querySelectorAll<HTMLInputElement>('input[aria-describedby$="-hint"]')];
const setValue = (input: HTMLInputElement, value: number | string) =>
    fireEvent.change(input, { target: { value: String(value) } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

const BRIDGE: Record<string, Bridge> = {
    forward: { hl: true, ll: false, hr: false, lr: true },
    reverse: { hl: false, ll: true, hr: true, lr: false },
    brake: { hl: false, ll: true, hr: false, lr: true },
    coast: { hl: false, ll: false, hr: false, lr: false },
};

function solve(level: ExerciseLevel, onSolved: (mistakes: number) => void) {
    const exercise = level.exercise;
    render(wrap(<ExerciseSwitch level={level} onSolved={onSolved} />));
    switch (exercise.kind) {
        case "numeric": {
            const inputs = fields();
            expect(inputs).toHaveLength(exercise.parts.length);
            exercise.parts.forEach((part, index) => setValue(inputs[index]!, part.answer));
            click("Check");
            return;
        }
        case "circuit": {
            circuitAnswer(exercise)!.forEach((ohms, index) => setValue(ranges()[index]!, E12_VALUES.indexOf(ohms)));
            click("Check");
            return;
        }
        case "pwm": {
            const duty = Array.from({ length: 101 }, (_, d) => d).find(d => {
                const average = (exercise.supply * d) / 100;
                return average >= exercise.target[0] && average <= exercise.target[1];
            })!;
            setValue(ranges()[0]!, duty);
            click("Check");
            return;
        }
        case "hbridge": {
            for (const goal of exercise.goals) {
                const want = BRIDGE[goal]!;
                const buttons = [...document.querySelectorAll<HTMLButtonElement>("button[aria-pressed]")];
                (["hl", "hr", "ll", "lr"] as const).forEach((key, index) => {
                    if ((buttons[index]!.getAttribute("aria-pressed") === "true") !== want[key])
                        fireEvent.click(buttons[index]!);
                });
                click("Check");
            }
            return;
        }
        case "frame": {
            const theta = exercise.heading ?? 0;
            const rotated = transformPoint({ x: 0, y: 0, theta }, exercise.point);
            const [rTheta, rX, rY] = ranges();
            setValue(rTheta!, theta);
            setValue(rX!, exercise.target[0] - rotated[0]);
            setValue(rY!, exercise.target[1] - rotated[1]);
            click("Check");
            return;
        }
        case "arm": {
            exercise.targets.forEach((_, index) => {
                const angles = armAnswer(exercise, index)!;
                if (exercise.input === "sliders") {
                    angles.forEach((angle, joint) => setValue(ranges()[joint]!, angle));
                    click("Check");
                } else {
                    angles.forEach((angle, joint) => setValue(fields()[joint]!, angle.toFixed(4)));
                    click("Move and check");
                }
            });
            return;
        }
        case "diffdrive": {
            const program = DRIVE_REFERENCES[level.id]!;
            for (let i = 1; i < program.length; i++) click("Add a segment");
            program.forEach((segment, i) => {
                setValue(screen.getByLabelText(`Left wheel (m/s) ${i + 1}`) as HTMLInputElement, segment.left);
                setValue(screen.getByLabelText(`Right wheel (m/s) ${i + 1}`) as HTMLInputElement, segment.right);
                setValue(screen.getByLabelText(`Time (s) ${i + 1}`) as HTMLInputElement, segment.time.toFixed(5));
            });
            click("Drive");
            return;
        }
        case "pid": {
            const [kp, ki, kd] = ranges();
            setValue(kp!, exercise.reference.kp);
            setValue(ki!, exercise.reference.ki);
            setValue(kd!, exercise.reference.kd);
            click("Check");
            return;
        }
        case "filter": {
            setValue(ranges()[0]!, exercise.reference);
            click("Check");
            return;
        }
        case "order": {
            // Selection sort with the move buttons: bring each item to its place, from the top.
            exercise.items.forEach((item, target) => {
                for (let guard = 0; guard < 20; guard++) {
                    const rows = [...document.querySelectorAll("ol > li")];
                    const at = rows.findIndex(row => row.textContent?.includes(plain(item.text.en)));
                    if (at <= target) break;
                    fireEvent.click(within(rows[at] as HTMLElement).getByRole("button", { name: /^Move up/ }));
                }
            });
            click("Check");
            return;
        }
        case "astar": {
            let state = astarStart(exercise);
            while (!state.done) {
                const cell = [...state.open]
                    .map(key => key.split(",").map(Number) as [number, number])
                    .find(next => astarChoice(exercise, state, next).ok)!;
                click(new RegExp(`^Column ${cell[0] + 1}, row ${cell[1] + 1}: open`));
                state = astarExpand(exercise, state, cell);
            }
            return;
        }
        case "match": {
            for (const pair of exercise.pairs) {
                fireEvent.click(byText("button[aria-pressed]", plain(pair.left.en)));
                const rights = [...document.querySelectorAll<HTMLButtonElement>("button:not([aria-pressed])")];
                const right = rights.find(
                    button =>
                        !button.disabled && button.textContent?.replace(/\s+/g, " ").includes(plain(pair.right.en)),
                );
                if (!right) throw new Error(`No free partner "${pair.right.en}"`);
                fireEvent.click(right);
            }
            click("Check");
            return;
        }
    }
}

const exerciseLevels = ALL_LEVELS.flatMap(entry => (entry.level.kind === "exercise" ? [entry.level] : []));

describe("every exercise can be solved in the UI", () => {
    for (const level of exerciseLevels) {
        it(`${level.id} (${level.exercise.kind})`, async () => {
            const onSolved = vi.fn();
            solve(level, onSolved);
            await waitFor(() => expect(onSolved).toHaveBeenCalledTimes(1));
            expect(onSolved).toHaveBeenCalledWith(0);
        });
    }
});

function answerQuiz(level: QuizLevel, wrongFirst: boolean) {
    level.questions.forEach((question: Question, index) => {
        const right = new Set(correctIndexes(question));
        const target =
            wrongFirst && index === 0
                ? question.choices
                      .map((_, i) => i)
                      .filter(i => !right.has(i))
                      .slice(0, 1)
                : [...right];
        for (const choice of target) {
            const label = byText("label", plain(question.choices[choice]!.text.en));
            fireEvent.click(label.querySelector("input")!);
        }
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        fireEvent.click(
            screen.getByRole("button", { name: index === level.questions.length - 1 ? "See result" : "Next question" }),
        );
    });
}

describe("quizzes", () => {
    const quizzes = ALL_LEVELS.flatMap(entry => (entry.level.kind === "quiz" ? [entry.level] : []));
    for (const level of quizzes) {
        it(`${level.id}: all right is no mistakes, a wrong first answer is one`, () => {
            const perfect = vi.fn();
            render(wrap(<QuizView level={level} onSolved={perfect} />));
            answerQuiz(level, false);
            expect(perfect).toHaveBeenCalledWith(0);
            cleanup();

            const flawed = vi.fn();
            render(wrap(<QuizView level={level} onSolved={flawed} />));
            answerQuiz(level, true);
            expect(flawed).toHaveBeenCalledWith(1);
        });
    }
});

describe("a wrong attempt is not a solution", () => {
    const first = <K extends Exercise["kind"]>(kind: K) =>
        exerciseLevels.find(level => level.exercise.kind === kind)! as ExerciseLevel & {
            exercise: Extract<Exercise, { kind: K }>;
        };

    it("wrong numbers are marked, counted and not accepted", () => {
        const level = first("numeric");
        const onSolved = vi.fn();
        render(wrap(<ExerciseSwitch level={level} onSolved={onSolved} />));
        fields().forEach(input => setValue(input, 123456));
        click("Check");
        expect(onSolved).not.toHaveBeenCalled();
        expect(screen.getByText("Attempts: 1")).toBeTruthy();
        expect(fields().some(input => input.getAttribute("aria-invalid") === "true")).toBe(true);
    });

    it("the starting gains of a PID level do not pass", () => {
        const level = first("pid");
        const onSolved = vi.fn();
        render(wrap(<ExerciseSwitch level={level} onSolved={onSolved} />));
        click("Check");
        expect(onSolved).not.toHaveBeenCalled();
    });

    it("a short circuit in the H-bridge is called out", () => {
        const level = first("hbridge");
        const onSolved = vi.fn();
        render(wrap(<ExerciseSwitch level={level} onSolved={onSolved} />));
        const buttons = [...document.querySelectorAll<HTMLButtonElement>("button[aria-pressed]")];
        fireEvent.click(buttons[0]!); // S1, high left
        fireEvent.click(buttons[2]!); // S2, low left: shoot-through
        click("Check");
        expect(onSolved).not.toHaveBeenCalled();
        expect(screen.getByRole("status").textContent).toMatch(/short/i);
    });

    it("the H-bridge says what the motor does instead, in a whole sentence", () => {
        const level = first("hbridge");
        render(wrap(<ExerciseSwitch level={level} onSolved={vi.fn()} />));
        const buttons = [...document.querySelectorAll<HTMLButtonElement>("button[aria-pressed]")];
        fireEvent.click(buttons[0]!); // S1 alone: the circuit is not closed
        click("Check");
        expect(screen.getByRole("status").textContent).toBe("Not quite: no current flows now.");
    });
});

describe("A* by hand", () => {
    const level = exerciseLevels.find(entry => entry.exercise.kind === "astar")!;

    it("refuses a cell with a larger f, says why, and counts the attempt", () => {
        const onSolved = vi.fn();
        render(wrap(<ExerciseSwitch level={level} onSolved={onSolved} />));
        // (1, 1) has f = 6, while (2, 2) has f = 4.
        click("Column 1, row 1: open, g = 1");
        expect(screen.getByRole("status").textContent).toContain("g = 1, h = 5, f = 6");
        expect(screen.getByText("Attempts: 1")).toBeTruthy();
        click("Column 2, row 2: open, g = 1");
        expect(screen.getByRole("status").textContent).toBe("Right: g = 1, h = 3, f = 4.");
        expect(onSolved).not.toHaveBeenCalled();
    });
});

describe("number fields", () => {
    const numeric = exerciseLevels.find(level => level.exercise.kind === "numeric")! as ExerciseLevel & {
        exercise: Extract<Exercise, { kind: "numeric" }>;
    };

    it("Enter checks, and the unit may be typed along", () => {
        const onSolved = vi.fn();
        render(wrap(<ExerciseSwitch level={numeric} onSolved={onSolved} />));
        const inputs = fields();
        numeric.exercise.parts.forEach((part, index) =>
            setValue(inputs[index]!, part.unit ? `${String(part.answer).replace(".", ",")} ${part.unit}` : part.answer),
        );
        fireEvent.keyDown(inputs.at(-1)!, { key: "Enter" });
        expect(onSolved).toHaveBeenCalledWith(0);
        // The check button is gone: the focus lands on the verdict, not on the page's top.
        expect(document.activeElement?.textContent).toContain("Solved");
    });

    it("Persian digits are as good as 0-9, and need no translation back", () => {
        const onSolved = vi.fn();
        render(wrap(<ExerciseSwitch level={numeric} onSolved={onSolved} />));
        const persian = (text: string) => text.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]!).replace(".", "٫");
        numeric.exercise.parts.forEach((part, index) => setValue(fields()[index]!, persian(String(part.answer))));
        // The "= 12.5" under a field is for calculations, not for a number that is already one.
        expect(document.body.textContent).not.toMatch(/= \d/);
        click("Check");
        expect(onSolved).toHaveBeenCalledWith(0);
    });

    it("an entry that is not a number is pointed out and costs no attempt", () => {
        const onSolved = vi.fn();
        render(wrap(<ExerciseSwitch level={numeric} onSolved={onSolved} />));
        const inputs = fields();
        numeric.exercise.parts.forEach((part, index) => setValue(inputs[index]!, index === 0 ? "abc" : part.answer));
        click("Check");
        expect(onSolved).not.toHaveBeenCalled();
        expect(screen.getByRole("status").textContent).toMatch(/cannot be read as a number/);
        expect(inputs[0]!.getAttribute("aria-invalid")).toBe("true");
        expect(screen.queryByText(/^Attempts/)).toBeNull();
    });

    it("a calculator field says what it stumbles over", () => {
        const level = exerciseLevels.find(
            entry => entry.exercise.kind === "numeric" && entry.exercise.calculator,
        )! as ExerciseLevel & { exercise: Extract<Exercise, { kind: "numeric" }> };
        render(wrap(<ExerciseSwitch level={level} onSolved={vi.fn()} />));
        setValue(fields()[0]!, "sin 30");
        expect(screen.getByText("Put the value in brackets, e.g. sin(30)")).toBeTruthy();
        setValue(fields()[0]!, "hypot(3,4)");
        expect(screen.getByText(/Separate them with a semicolon/)).toBeTruthy();
    });

    it("an empty field is asked for, not called wrong", () => {
        render(wrap(<ExerciseSwitch level={numeric} onSolved={vi.fn()} />));
        click("Check");
        expect(screen.getByRole("status").textContent).toBe("Fill in every field first.");
        expect(screen.queryByText(/^Attempts/)).toBeNull();
    });
});

describe("keyboard focus in a quiz", () => {
    it("moves to the next question, and to the result at the end", () => {
        const level = ALL_LEVELS.flatMap(entry => (entry.level.kind === "quiz" ? [entry.level] : []))[0]!;
        render(wrap(<QuizView level={level} onSolved={vi.fn()} />));
        // The first question does not pull the focus away from wherever the reader is on the page.
        expect(document.activeElement).toBe(document.body);
        level.questions.forEach((question, index) => {
            for (const choice of correctIndexes(question)) {
                fireEvent.click(byText("label", plain(question.choices[choice]!.text.en)).querySelector("input")!);
            }
            click("Check");
            const last = index === level.questions.length - 1;
            click(last ? "See result" : "Next question");
            if (!last) {
                expect(document.activeElement?.tagName).toBe("LEGEND");
                expect(document.activeElement?.textContent).toContain(
                    plain(level.questions[index + 1]!.prompt.en).slice(0, 20),
                );
            }
        });
        expect(document.activeElement).toBe(screen.getByRole("status"));
    });
});

describe("in Persian", () => {
    beforeAll(() => loadCatalogs(catalogs));
    const first = (kind: Exercise["kind"]) => exerciseLevels.find(level => level.exercise.kind === kind)!;
    const show = (kind: Exercise["kind"]) => {
        localStorage.setItem(SHARED_LANGUAGE_KEY, "fa");
        localStorage.setItem(SHARED_LANGUAGE_EXPLICIT_KEY, "1");
        render(wrap(<ExerciseSwitch level={first(kind)} onSolved={vi.fn()} />));
    };
    afterEach(() => localStorage.clear());

    it("a match and an order count in Persian digits", () => {
        show("match");
        fireEvent.click(document.querySelectorAll("button[aria-pressed]")[1]!);
        expect(screen.getByRole("status").textContent).toMatch(/: ۲$/);
        cleanup();
        show("order");
        expect([...document.querySelectorAll("ol > li")].map(row => row.textContent![0]).slice(0, 3)).toEqual([
            "۱",
            "۲",
            "۳",
        ]);
    });

    it("a label with Persian words runs from right to left, also behind a Latin letter", () => {
        render(wrap(<Readout items={["p در T", "x", "0.5 A"].map(label => ({ label, value: "1" }))} />));
        expect(screen.getByText("p در T")).toHaveAttribute("dir", "rtl");
        expect(screen.getByText("x")).toHaveAttribute("dir", "ltr");
    });
});

describe("english texts are what the tests look for", () => {
    it("has the labels the helpers rely on", () => {
        expect(en({ en: "A `b` **c**", de: "" })).toBe("A b c");
    });
});
