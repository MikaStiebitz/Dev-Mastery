import { beforeEach, describe, expect, it } from "vitest";
import { costOf, LIMITS, MODE_COST, ROUND_VARIANTS, SESSION_TURNS, SNIPPET_COST } from "../../../worker/src/ai";
import { AI_MODE_COST, AI_ROUND_VARIANTS, AI_SESSION_TURNS, AI_SNIPPET_COST, aiCost } from "../src/ai";
import {
    countRound,
    dueCards,
    parseRound,
    recordAnswer,
    resetReviewDecksForTests,
    shuffled,
    type PracticeQuestion,
    type ReviewCard,
} from "../src/aiPractice";
import { aiStringsEn, createAiTranslator, loadAiStrings, type AiStringKey } from "../src/aiStrings";
import { SNIPPET_CHARS, SNIPPET_LINES, withSnippet } from "../src/code/snippet";

/** Practice rounds: reading what the model writes, and the deck of missed questions. */

const question = (q: string): PracticeQuestion => ({
    topic: "HEAD",
    q,
    options: ["a", "b", "c", "d"],
    answer: 1,
    why: "Because.",
});
const DAY = 24 * 60 * 60_000;
const deck = (app = "git") =>
    JSON.parse(window.localStorage.getItem(`dev-mastery-ai-review:${app}`) ?? "[]") as ReviewCard[];

beforeEach(() => {
    window.localStorage.clear();
    resetReviewDecksForTests();
});

it("counts and ends like the Worker", () => {
    expect(AI_MODE_COST).toEqual(MODE_COST);
    expect(AI_SESSION_TURNS).toEqual(SESSION_TURNS);
    expect(AI_ROUND_VARIANTS).toBe(ROUND_VARIANTS);
    expect(AI_SNIPPET_COST).toBe(SNIPPET_COST);
    expect([SNIPPET_LINES, SNIPPET_CHARS]).toEqual([LIMITS.codeLines, LIMITS.code]);
    for (const content of ["Hi", "What is `x`?", withSnippet("Why?", "x = 1"), withSnippet("", "x")])
        expect(aiCost("chat", content)).toBe(costOf({ mode: "chat", messages: [{ role: "user", content }] }));
});

describe("reading a round", () => {
    const text = JSON.stringify({ questions: [question("What is { in a string?"), question("Two?")] }, null, 2);

    it("has each question as soon as it is complete", () => {
        expect(parseRound(`\`\`\`json\n${text}\n\`\`\``).map(({ q }) => q)).toEqual(["What is { in a string?", "Two?"]);
        const half = text.slice(0, text.indexOf("Two?"));
        expect(parseRound(half).map(({ q }) => q)).toEqual(["What is { in a string?"]);
        expect(parseRound('{"questions": [')).toEqual([]);
        expect(parseRound("Sorry, I cannot do that.")).toEqual([]);
    });

    it("leaves out questions without a fair answer", () => {
        const broken = [
            { ...question("No such option"), answer: 4 },
            { ...question("Twice the same"), options: ["a", "a ", "c", "d"] },
            { ...question("One option"), options: ["a"], answer: 0 },
            { ...question(""), q: " " },
            question("Good"),
        ];
        expect(parseRound(JSON.stringify({ questions: broken })).map(({ q }) => q)).toEqual(["Good"]);
    });

    it("takes the model's own letters off, and mixes the options without losing the answer", () => {
        const [first] = parseRound(
            JSON.stringify({
                questions: [{ ...question("Q"), options: ["A) git log", "B) git tag", "C) x", "D) y"] }],
            }),
        );
        expect(first!.options).toEqual(["git log", "git tag", "x", "y"]);
        for (let i = 0; i < 20; i += 1) {
            const mixed = shuffled(first!);
            expect(mixed.options[mixed.answer]).toBe("git tag");
            expect([...mixed.options].sort()).toEqual([...first!.options].sort());
        }
    });

    it("gives a level its next round each time", () => {
        expect(countRound("git", "/levels/a/")).toBe(0);
        expect(countRound("git", "/levels/a/")).toBe(1);
        expect(countRound("git", "/levels/b/")).toBe(0);
    });
});

describe("the deck of missed questions", () => {
    it("brings a missed question back after one, three and seven days, then lets it go", () => {
        const now = 1_000_000;
        recordAnswer("git", question("Right the first time"), true, now);
        expect(deck()).toEqual([]);
        recordAnswer("git", question("Missed"), false, now);
        expect(dueCards(deck(), now)).toEqual([]);
        expect(dueCards(deck(), now + DAY)).toHaveLength(1);
        recordAnswer("git", question("Missed"), true, now + DAY);
        expect(deck()[0]).toMatchObject({ box: 1, due: now + 4 * DAY });
        recordAnswer("git", question("Missed"), true, now + 4 * DAY);
        expect(deck()[0]).toMatchObject({ box: 2, due: now + 11 * DAY });
        recordAnswer("git", question("Missed"), true, now + 11 * DAY);
        expect(deck()).toEqual([]);
    });

    it("starts over when it is missed again, and keeps one card per question and app", () => {
        recordAnswer("git", question("Missed"), false, 0);
        recordAnswer("git", question("Missed"), true, DAY);
        recordAnswer("git", question("Missed"), false, 4 * DAY);
        expect(deck()).toHaveLength(1);
        expect(deck()[0]).toMatchObject({ box: 0, due: 5 * DAY });
        expect(deck("sql")).toEqual([]);
    });
});

describe("the tutor's languages", () => {
    it("have every text, with the same placeholders, in all seven languages", async () => {
        const holes = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(match => match[0]).sort();
        for (const language of ["de", "es", "fa", "hi", "pt-BR", "tr"]) {
            await loadAiStrings(language);
            const t = createAiTranslator(language);
            for (const key of Object.keys(aiStringsEn) as AiStringKey[]) {
                expect(holes(t(key)), `${language} ${key}`).toEqual(holes(aiStringsEn[key]));
            }
            expect(t("actionHint")).not.toBe(aiStringsEn.actionHint);
        }
        expect(createAiTranslator("xx")("send")).toBe("Send");
    });
});
