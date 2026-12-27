import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { defineApp } from "../src/defineApp";
import { quizBankProblems, quizStartCourse, quizTopics, sampleQuiz, scoreQuiz, type QuizItem } from "../src/quiz";
import { createProgressStore } from "../src/store";
import { PlacementDialog } from "../src/ui/PlacementDialog";
import { QuizDialogButton } from "../src/ui/PlacementQuiz";
import { demoApp, demoQuiz } from "./fixture";

/** A seeded generator, so a sample is the same every run. */
function seeded(seed: number) {
    let state = seed;
    return () => {
        state = (state * 1664525 + 1013904223) % 4294967296;
        return state / 4294967296;
    };
}

const rightOf = (item: QuizItem) => item.question.answer;
const wrongOf = (item: QuizItem) => (item.question.answer + 1) % item.question.options.length;

describe("sampleQuiz", () => {
    it("asks 3 beginner, 3 advanced and 2 pro questions, easiest first, each topic once", () => {
        for (let seed = 1; seed < 50; seed += 1) {
            const items = sampleQuiz(demoQuiz, seeded(seed));
            expect(items.map(item => item.question.tier)).toEqual([
                "beginner",
                "beginner",
                "beginner",
                "advanced",
                "advanced",
                "advanced",
                "pro",
                "pro",
            ]);
            const topics = items.map(item => item.question.topic.en);
            expect(new Set(topics).size).toBe(topics.length);
            for (const item of items) expect([...item.order].sort()).toEqual([0, 1, 2]);
        }
    });

    it("spreads the questions over a tier's courses before repeating one", () => {
        const bank = [
            { ...demoQuiz[0]!, id: "x1", course: "one", topic: { en: "A", de: "A" } },
            { ...demoQuiz[0]!, id: "x2", course: "one", topic: { en: "B", de: "B" } },
            { ...demoQuiz[0]!, id: "x3", course: "one", topic: { en: "C", de: "C" } },
            { ...demoQuiz[0]!, id: "x4", course: "two", topic: { en: "D", de: "D" } },
            { ...demoQuiz[0]!, id: "x5", course: "three", topic: { en: "E", de: "E" } },
        ];
        for (let seed = 1; seed < 30; seed += 1) {
            const courses = sampleQuiz(bank, seeded(seed)).map(item => item.question.course);
            expect(new Set(courses).size).toBe(3);
        }
    });
});

describe("scoreQuiz", () => {
    const items = sampleQuiz(demoQuiz, seeded(7));
    const answer = (pattern: ("right" | "wrong" | null)[]) =>
        scoreQuiz(
            items,
            pattern.map((kind, index) =>
                kind === null ? null : kind === "right" ? rightOf(items[index]!) : wrongOf(items[index]!),
            ),
        );

    it("starts at the first tier that was not mostly right", () => {
        expect(answer(["right", "wrong", "wrong", "right", "right", "right", "right", "right"]).tier).toBe("beginner");
        expect(answer(["right", "right", "wrong", "wrong", "wrong", "right", "right", "right"]).tier).toBe("advanced");
        expect(answer(["right", "right", "right", "right", "wrong", "right", "wrong", "wrong"]).tier).toBe("pro");
        expect(answer(["right", "right", "right", "right", "right", "right", "right", "right"]).tier).toBe("pro");
    });

    it("counts skipped and unanswered questions as not known", () => {
        const result = scoreQuiz(items, [rightOf(items[0]!), null]);
        expect(result.correct).toBe(1);
        expect(result.total).toBe(8);
        expect(result.tier).toBe("beginner");
        expect(result.outcomes[1]!.picked).toBeNull();
        expect(result.outcomes[5]!.correct).toBe(false);
    });

    it("lists topics known and to learn", () => {
        const result = answer(["right", "wrong", null, "right", "right", "right", "right", "right"]);
        const { known, missed } = quizTopics(result);
        expect(known).toHaveLength(6);
        expect(missed.map(topic => topic.en)).toEqual([items[1]!.question.topic.en, items[2]!.question.topic.en]);
    });
});

describe("quizStartCourse", () => {
    const app = defineApp({
        id: "multi",
        name: "Multi",
        brand: { icon: "sigma", palette: "palette-multi" },
        courses: [
            {
                id: "numbers",
                tier: "beginner",
                title: { en: "Numbers", de: "Zahlen" },
                levels: [{ id: "n1", title: { en: "n", de: "n" } }],
            },
            {
                id: "algebra",
                tier: "advanced",
                title: { en: "Algebra", de: "Algebra" },
                levels: [{ id: "a1", title: { en: "a", de: "a" } }],
            },
            {
                id: "functions",
                tier: "advanced",
                title: { en: "Functions", de: "Funktionen" },
                levels: [{ id: "f1", title: { en: "f", de: "f" } }],
            },
            {
                id: "calculus",
                tier: "pro",
                title: { en: "Calculus", de: "Analysis" },
                levels: [{ id: "c1", title: { en: "c", de: "c" } }],
            },
        ],
    });
    const outcome = (course: string, tier: "beginner" | "advanced" | "pro", correct: boolean) => ({
        question: { ...demoQuiz[0]!, id: `${course}-${String(correct)}`, course, tier },
        picked: correct ? 0 : 1,
        correct,
    });

    it("skips the tier's courses the learner showed they know", () => {
        const result = {
            outcomes: [
                outcome("numbers", "beginner", true),
                outcome("algebra", "advanced", true),
                outcome("functions", "advanced", false),
            ],
            correct: 2,
            total: 3,
            tier: "advanced" as const,
            knownTiers: ["beginner" as const],
        };
        expect(quizStartCourse(app, result).id).toBe("functions");
        expect(quizStartCourse(app, { ...result, outcomes: result.outcomes.slice(0, 2) }).id).toBe("functions");
        expect(quizStartCourse(app, { ...result, outcomes: [outcome("algebra", "advanced", false)] }).id).toBe(
            "algebra",
        );
    });
});

describe("quizBankProblems", () => {
    it("accepts the demo bank and names every broken rule", () => {
        expect(quizBankProblems(demoQuiz)).toEqual([]);
        const broken = [
            { ...demoQuiz[0]!, answer: 3 },
            { ...demoQuiz[0]!, options: [demoQuiz[0]!.options[0]!] },
            { ...demoQuiz[1]!, prompt: { en: "x", de: " " } },
            { ...demoQuiz[2]!, course: "nope" },
        ];
        const problems = quizBankProblems(broken, () => undefined);
        expect(problems.some(problem => problem.includes("answer index"))).toBe(true);
        expect(problems.some(problem => problem.includes("used twice"))).toBe(true);
        expect(problems.some(problem => problem.includes("two to four"))).toBe(true);
        expect(problems.some(problem => problem.includes("English or German"))).toBe(true);
        expect(problems.some(problem => problem.includes("unknown course"))).toBe(true);
    });

    it("finds options that only read the same in a translation", () => {
        const [first, ...rest] = demoQuiz;
        const bank = [
            {
                ...first!,
                options: [
                    { en: "Straight", de: "Gerade", tr: "İleri" },
                    { en: "Forward", de: "Vorwärts", tr: "ileri" },
                ],
                answer: 0,
            },
            ...rest,
        ];
        expect(quizBankProblems(bank)).toEqual([]);
        expect(quizBankProblems(bank, undefined, ["en", "de", "es", "tr"])).toEqual([
            `quiz question "${first!.id}": two options read the same (tr)`,
        ]);
    });

    it("makes defineApp throw on a broken bank", () => {
        expect(() =>
            defineApp({
                id: "broken",
                name: "Broken",
                brand: { icon: "bot", palette: "palette-broken" },
                courses: [
                    {
                        id: "one",
                        tier: "beginner",
                        title: { en: "One", de: "Eins" },
                        levels: [{ id: "l1", title: { en: "l", de: "l" } }],
                    },
                ],
                placement: { questions: [], quiz: [{ ...demoQuiz[0]!, answer: 9 }] },
            }),
        ).toThrow(/answer index/);
    });
});

/** Answers the question on screen: the right option when `right`, else a wrong one. */
function answerShown(right: boolean) {
    const options = screen
        .getAllByRole("button")
        .filter(button => / (right|wrong|also wrong)$/.test(button.textContent ?? ""));
    const pick = options.find(button => button.textContent!.endsWith(" right") === right)!;
    fireEvent.click(pick);
}

describe("the quiz in the first-visit dialog", () => {
    afterEach(() => vi.useRealTimers());

    it("runs eight questions, shows what is known, and starts the recommended course", () => {
        const store = createProgressStore(demoApp);
        render(<PlacementDialog store={store} language="en" levelHref={id => `/levels/${id}/`} />);
        fireEvent.click(screen.getByRole("button", { name: /Quick test, one minute/ }));

        // Beginner right, advanced right, pro wrong: start the pro course.
        for (let index = 0; index < 8; index += 1) {
            expect(screen.getByText(`Question ${index + 1} of 8`, { selector: "span" })).toBeInTheDocument();
            answerShown(index < 6);
        }
        expect(screen.getByText("6 of 8 right")).toBeInTheDocument();
        expect(screen.getByText("Our suggestion: Pro.")).toBeInTheDocument();
        const known = screen.getByRole("heading", { name: "You already know" }).parentElement!;
        expect(within(known).getAllByRole("listitem")).toHaveLength(6);

        const start = screen.getByRole("link", { name: /Start with Orchestration/ });
        expect(start).toHaveAttribute("href", "/levels/orch-1/");
        fireEvent.click(start);
        expect(store.read().placement).toMatchObject({ tier: "pro", quiz: { correct: 6, total: 8 } });
        expect(store.read().openedCourses).toEqual(["flows", "orchestra"]);
        expect(store.read().levels).toEqual({});
    });

    it("ends after a minute and counts what is left as not known", () => {
        vi.useFakeTimers();
        const store = createProgressStore(demoApp);
        render(<PlacementDialog store={store} language="de" levelHref={id => `/levels/${id}/`} />);
        fireEvent.click(screen.getByRole("button", { name: /Schnelltest, eine Minute/ }));
        answerShownDe(true);
        act(() => {
            vi.advanceTimersByTime(61_000);
        });
        expect(screen.getByText("1 von 8 richtig")).toBeInTheDocument();
        expect(screen.getByText(/Die Zeit ist um/)).toBeInTheDocument();
        expect(screen.getByText("Unser Vorschlag: Einsteiger.")).toBeInTheDocument();
        // Nothing saved until the learner follows the link.
        expect(store.read().placement).toBeUndefined();
    });

    it("ignores the second click of a double click and a held key, which would answer an unread question", () => {
        const store = createProgressStore(demoApp);
        render(<PlacementDialog store={store} language="en" levelHref={id => `/levels/${id}/`} />);
        fireEvent.click(screen.getByRole("button", { name: /Quick test, one minute/ }));

        const first = screen.getAllByRole("button").find(button => / right$/.test(button.textContent ?? ""))!;
        fireEvent.click(first, { detail: 1 });
        expect(screen.getByText("Question 2 of 8", { selector: "span" })).toBeInTheDocument();
        // The next question's options are under the pointer already when the second click lands.
        const second = screen.getAllByRole("button").find(button => / right$/.test(button.textContent ?? ""))!;
        fireEvent.click(second, { detail: 2 });
        expect(screen.getByText("Question 2 of 8", { selector: "span" })).toBeInTheDocument();

        fireEvent.keyDown(second, { key: "1", repeat: true });
        fireEvent.keyDown(second, { key: "1", ctrlKey: true });
        expect(screen.getByText("Question 2 of 8", { selector: "span" })).toBeInTheDocument();
        fireEvent.keyDown(second, { key: "1" });
        expect(screen.getByText("Question 3 of 8", { selector: "span" })).toBeInTheDocument();
    });

    it("takes the digits of a Persian and a Hindi keyboard for the options", () => {
        const store = createProgressStore(demoApp);
        render(<PlacementDialog store={store} language="en" levelHref={id => `/levels/${id}/`} />);
        fireEvent.click(screen.getByRole("button", { name: /Quick test, one minute/ }));
        for (const key of ["۱", "२", "۹"]) fireEvent.keyDown(document.activeElement!, { key });
        expect(screen.getByText("Question 3 of 8", { selector: "span" })).toBeInTheDocument();
    });

    it("puts the focus on each question, the first too, and on the score at the end", () => {
        const store = createProgressStore(demoApp);
        render(<PlacementDialog store={store} language="en" levelHref={id => `/levels/${id}/`} />);
        fireEvent.click(screen.getByRole("button", { name: /Quick test, one minute/ }));
        expect(document.activeElement).toHaveTextContent(/^b\d\?$/);
        // So the keys work at once, without a click into the question first.
        fireEvent.keyDown(document.activeElement!, { key: "2" });
        expect(screen.getByText("Question 2 of 8", { selector: "span" })).toBeInTheDocument();
        expect(document.activeElement).toHaveTextContent(/^b\d\?$/);

        for (let index = 1; index < 8; index += 1) answerShown(true);
        expect(document.activeElement).toHaveTextContent(/of 8 right$/);
    });

    it("tells a screen reader the time at 30 and at 10 seconds, not every second", () => {
        vi.useFakeTimers();
        const store = createProgressStore(demoApp);
        render(<PlacementDialog store={store} language="en" levelHref={id => `/levels/${id}/`} />);
        fireEvent.click(screen.getByRole("button", { name: /Quick test, one minute/ }));
        const call = () => screen.getByRole("status").textContent;
        expect(call()).toBe("");
        act(() => {
            vi.advanceTimersByTime(31_000);
        });
        expect(call()).toBe("30 seconds left");
        act(() => {
            vi.advanceTimersByTime(10_000);
        });
        expect(call()).toBe("30 seconds left");
        act(() => {
            vi.advanceTimersByTime(10_000);
        });
        expect(call()).toBe("10 seconds left");
    });

    it("goes back to the tier choice when the test is stopped", () => {
        const store = createProgressStore(demoApp);
        render(<PlacementDialog store={store} language="en" levelHref={id => `/levels/${id}/`} />);
        fireEvent.click(screen.getByRole("button", { name: /Quick test/ }));
        fireEvent.click(screen.getByRole("button", { name: "I don't know" }));
        fireEvent.click(screen.getByRole("button", { name: "Stop the test" }));
        expect(screen.getByRole("link", { name: /Beginner/ })).toBeInTheDocument();
    });
});

function answerShownDe(right: boolean) {
    const options = screen
        .getAllByRole("button")
        .filter(button => / (richtig|falsch|auch falsch)$/.test(button.textContent ?? ""));
    fireEvent.click(options.find(button => button.textContent!.endsWith(" richtig") === right)!);
}

describe("QuizDialogButton", () => {
    it("lets a returning learner retake the test without touching their progress", () => {
        const store = createProgressStore(demoApp);
        store.complete("basics-1", 3);
        render(<QuizDialogButton store={store} language="en" levelHref={id => `/levels/${id}/`} />);
        fireEvent.click(screen.getByRole("button", { name: "Test your level (1 min)" }));
        for (let index = 0; index < 8; index += 1) answerShown(index < 3);
        fireEvent.click(screen.getByRole("link", { name: /Start with Flows/ }));
        expect(store.read().placement?.tier).toBe("advanced");
        expect(store.read().levels["basics-1"]?.stars).toBe(3);
        expect(store.read().openedCourses).toEqual(["flows"]);
    });
});
