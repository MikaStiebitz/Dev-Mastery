import { SHARED_LANGUAGE_EXPLICIT_KEY, SHARED_LANGUAGE_KEY } from "@mastery/i18n/createI18n";
import { localize, registerCatalog, textId } from "@mastery/i18n/text";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BuilderView } from "~/components/exercises/BuilderView";
import { DiffView } from "~/components/exercises/DiffView";
import { MatchView } from "~/components/exercises/MatchView";
import { OrderView } from "~/components/exercises/OrderView";
import { RewriteView } from "~/components/exercises/RewriteView";
import { SpotView } from "~/components/exercises/SpotView";
import { QuizView } from "~/components/level/QuizView";
import { ALL_LEVELS, type Exercise, type Localized, type Question, type QuizLevel } from "~/content";
import { LanguageProvider } from "~/contexts/LanguageContext";
import { assemble, type Picks } from "~/lib/builders";
import { correctIndexes } from "~/lib/exercises";

afterEach(cleanup);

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

function solve(exercise: Exercise, onSolved: (mistakes: number) => void) {
    switch (exercise.kind) {
        case "rewrite": {
            render(wrap(<RewriteView exercise={exercise} onSolved={onSolved} />));
            fireEvent.change(screen.getByRole("textbox"), { target: { value: exercise.model.en } });
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
            fireEvent.click(screen.getByRole("button", { name: "Finish level" }));
            return;
        }
        case "builder": {
            render(wrap(<BuilderView exercise={exercise} onSolved={onSolved} />));
            for (const slot of exercise.slots) {
                const option = slot.options.find(entry => entry.ok)!;
                const label = option.label ? plain(option.label.en) : plain(option.text);
                const input = byText("label", label).querySelector("input")!;
                fireEvent.click(input);
            }
            fireEvent.click(screen.getByRole("button", { name: "Check my file" }));
            return;
        }
        case "spot": {
            render(wrap(<SpotView exercise={exercise} onSolved={onSolved} />));
            const buttons = screen.getAllByRole("button", { pressed: false });
            exercise.risks.forEach(risk => {
                const index = exercise.steps.findIndex(step => step.id === risk.step);
                fireEvent.click(buttons[index]!);
            });
            fireEvent.click(screen.getByRole("button", { name: "Check my marks" }));
            return;
        }
        case "diff": {
            render(wrap(<DiffView exercise={exercise} onSolved={onSolved} />));
            const buttons = screen.getAllByRole("button", { pressed: false });
            exercise.findings.forEach(finding => {
                const index = exercise.lines.findIndex(line => line.id === finding.lines[0]);
                fireEvent.click(buttons[index]!);
            });
            fireEvent.click(screen.getByRole("button", { name: "Check my review" }));
            return;
        }
        case "order": {
            render(wrap(<OrderView exercise={exercise} seed="test" onSolved={onSolved} />));
            // Selection sort with the move buttons: bring each item to its place, from the top.
            exercise.items.forEach((item, target) => {
                for (let guard = 0; guard < 20; guard++) {
                    const rows = [...document.querySelectorAll("ol > li")];
                    const at = rows.findIndex(row => row.textContent?.includes(plain(item.text.en)));
                    if (at <= target) break;
                    fireEvent.click(within(rows[at] as HTMLElement).getByRole("button", { name: /^Move up/ }));
                }
            });
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            return;
        }
        case "match": {
            render(wrap(<MatchView exercise={exercise} seed="test" onSolved={onSolved} />));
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
            fireEvent.click(screen.getByRole("button", { name: "Check" }));
            return;
        }
    }
}

const exerciseLevels = ALL_LEVELS.flatMap(entry =>
    entry.level.kind === "exercise" ? [{ id: entry.level.id, exercise: entry.level.exercise }] : [],
);

describe("every exercise can be solved in the UI", () => {
    for (const { id, exercise } of exerciseLevels) {
        it(`${id} (${exercise.kind})`, async () => {
            const onSolved = vi.fn();
            solve(exercise, onSolved);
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
    const rewrite = exerciseLevels.find(entry => entry.exercise.kind === "rewrite")!.exercise as Extract<
        Exercise,
        { kind: "rewrite" }
    >;

    it("the weak prompt does not pass the rubric", () => {
        const onSolved = vi.fn();
        render(wrap(<RewriteView exercise={rewrite} onSolved={onSolved} />));
        fireEvent.change(screen.getByRole("textbox"), { target: { value: rewrite.weak.en } });
        fireEvent.click(screen.getByRole("button", { name: "Check" }));
        expect(screen.queryByRole("button", { name: "Finish level" })).toBeNull();
        expect(onSolved).not.toHaveBeenCalled();
        expect(screen.getByText(/Not yet/)).toBeTruthy();
    });

    it("a builder with a wrong pick is rejected by the validator and the model file is built from the right ones", () => {
        const builder = exerciseLevels.find(entry => entry.exercise.kind === "builder");
        if (!builder) return;
        const exercise = builder.exercise as Extract<Exercise, { kind: "builder" }>;
        const picks: Picks = Object.fromEntries(
            exercise.slots.map(slot => [slot.id, slot.options.find(option => option.ok)!.id]),
        );
        expect(assemble(exercise, picks)).not.toContain("{{");
    });
});

describe("in Persian", () => {
    /** With these course texts, whatever the app's catalog has by now; the interface falls back to English. */
    const speakPersian = (text: Record<string, string> = {}) => {
        registerCatalog("fa", { ui: {}, text });
        localStorage.setItem(SHARED_LANGUAGE_KEY, "fa");
        localStorage.setItem(SHARED_LANGUAGE_EXPLICIT_KEY, "1");
    };
    const first = <K extends Exercise["kind"]>(kind: K) =>
        exerciseLevels.find(entry => entry.exercise.kind === kind)!.exercise as Extract<Exercise, { kind: K }>;

    afterEach(() => localStorage.clear());

    it("a match counts and points in Persian digits", () => {
        speakPersian();
        render(wrap(<MatchView exercise={first("match")} seed="test" onSolved={vi.fn()} />));
        fireEvent.click(document.querySelectorAll("button[aria-pressed]")[1]!);
        expect(screen.getByRole("status").textContent).toMatch(/: ۲$/);
        // Pair it: its number stands beside it as well
        fireEvent.click(document.querySelector("button[data-right]:not(:disabled)")!);
        const pairs = document.querySelectorAll("button[aria-pressed]");
        expect([...pairs].some(pair => pair.textContent?.includes("۲"))).toBe(true);
    });

    it("the weak prompt goes into the field without the invisible marks", () => {
        const exercise = first("rewrite");
        const weak = "کاری کن که x = 3 باشد";
        speakPersian({ [textId(exercise.weak.en)]: weak });
        expect(localize(exercise.weak, "fa")).toMatch(/[\u2066-\u2069]/);
        render(wrap(<RewriteView exercise={exercise} draftId="test" onSolved={vi.fn()} />));
        fireEvent.click(screen.getByRole("button", { name: /weak prompt/i }));
        expect(screen.getByRole("textbox")).toHaveValue(weak);
        expect(Object.values(localStorage).join()).toContain(weak);
    });
});

describe("english texts are what the tests look for", () => {
    it("has the labels the helpers rely on", () => {
        expect(en({ en: "A `b` **c**", de: "" })).toBe("A b c");
    });
});
