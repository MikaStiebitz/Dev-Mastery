import { quizBankProblems } from "@mastery/app/quiz";
import { loadCatalogs } from "@mastery/i18n/testing";
import { loadedCatalog, localize } from "@mastery/i18n/text";
import { beforeAll, describe, expect, it } from "vitest";

import { apiApp } from "~/app.config";
import { advanced } from "~/content/advanced";
import { CHEAT_GROUPS } from "~/content/cheatsheet";
import { AUTH_LABEL, DOCS } from "~/content/docs";
import { EXAMS } from "~/content/exams";
import { API_PLACEMENT_QUIZ } from "~/content/placementQuiz";
import { pro } from "~/content/pro";
import { beginner } from "~/content/beginner";
import type { CourseDef, Localized, TaskBase } from "~/content/types";
import { runSolution } from "~/lib/grade";
import { LANGUAGES } from "~/lib/languages";
import { catalogs } from "~/locales";
import { createWorld, GENRES } from "~/sim/world";
import { de } from "~/translations/de";
import { en, type TranslationKey } from "~/translations/en";

const COURSES: CourseDef[] = [beginner, advanced, pro];
const LEVELS = COURSES.flatMap(course => course.levels);
const TASKS: TaskBase[] = [
    ...LEVELS.flatMap(level => (level.kind === "challenge" ? [level] : [])),
    ...Object.values(EXAMS).flatMap(exam => exam.pool),
];
const QUESTIONS = LEVELS.flatMap(level => (level.kind === "quiz" ? level.questions : []));

/** Every text inside a piece of content. */
function textsIn(value: unknown): Localized[] {
    if (typeof value !== "object" || value === null) return [];
    if (Array.isArray(value)) return value.flatMap(textsIn);
    if ("en" in value && "de" in value) return [value as Localized];
    return Object.values(value).flatMap(textsIn);
}

/** What stands in a text to be typed or found letter for letter. */
const TECHNICAL = [
    /https?:\/\/[^\s),]+[^\s),.:;]/g, // an address
    /(?<![\w/.:*}-])\/[a-z0-9][\w/{}-]*/g, // a path
    /[\w.]+@[\w.]+\w/g, // a login
    /\b(?:pages-\d|admin-pass|welcome-1|key_demo_123)\b/g, // a password or key
    /\b(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/g,
    /\b[1-5]\d\d\b/g, // a status code
    /\b[A-Z]\w*(?:-[A-Z]\w*)+\b/g, // a header
    /\b[a-z]+(?:_[a-z]+)+\b/g, // a field
    /\b(?:book|loan)\.[a-z]+\b/g, // an event
    /\$[a-z]+/g, // a variable
];

/** The names in the docs that a request spells the same way. */
const DOC_WORDS = [
    ...GENRES,
    ...Object.keys(createWorld("A").books[0]!),
    ...[
        "active",
        "returned",
        "member",
        "admin",
        "csv",
        "true",
        "false",
        "password",
        "data",
        "errors",
        "meta",
        "status",
        "payload",
    ],
];

const escaped = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const holds = (text: string, word: string) => new RegExp(`(?<![\\w-])${escaped(word)}(?![\\w-])`).test(text);

/** The numbers of a text, with a point where the language writes a comma. */
const numbersIn = (text: string) => (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map(number => number.replace(",", "."));

beforeAll(() => loadCatalogs(catalogs));

describe.each(LANGUAGES.map(entry => entry.code))("the texts in %s", language => {
    const read = (text: Localized) => localize(text, language);
    const label = (key: TranslationKey) =>
        language === "en" ? en[key] : language === "de" ? de[key] : (loadedCatalog(language)?.ui[key] ?? en[key]);
    /** Texts side by side that a learner has to tell apart. */
    const distinct = (texts: readonly Localized[], where: string) =>
        expect(new Set(texts.map(text => read(text).trim().toLocaleLowerCase(language))).size, where).toBe(
            texts.length,
        );

    it("are all there, with every `code` and **bold** closed", () => {
        const all = textsIn([
            COURSES,
            EXAMS,
            DOCS,
            AUTH_LABEL,
            CHEAT_GROUPS,
            API_PLACEMENT_QUIZ,
            apiApp.placement,
            apiApp.achievements,
        ]);
        expect(all.length).toBeGreaterThan(1000);
        for (const text of all) {
            const shown = read(text);
            expect(shown.trim(), text.en).not.toBe("");
            expect((shown.match(/`/g) ?? []).length % 2, shown).toBe(0);
            expect((shown.replace(/`[^`]*`/g, "").match(/\*\*/g) ?? []).length % 2, shown).toBe(0);
        }
    });

    it("tell levels, answers, steps and achievements apart", () => {
        distinct(
            COURSES.map(course => course.title),
            "courses",
        );
        for (const course of COURSES)
            distinct(
                course.levels.map(level => level.title),
                course.id,
            );
        for (const exam of Object.values(EXAMS))
            distinct(
                exam.pool.map(task => task.title),
                exam.course,
            );
        for (const task of TASKS)
            distinct(
                task.objectives.map(objective => objective.label),
                task.id,
            );
        for (const question of QUESTIONS)
            distinct(
                question.options.map(option => option.text),
                question.id,
            );
        for (const question of API_PLACEMENT_QUIZ) distinct(question.options, question.id);
        for (const question of apiApp.placement?.questions ?? [])
            distinct(
                question.answers.map(answer => answer.label),
                question.id,
            );
        distinct(
            (apiApp.achievements ?? []).map(achievement => achievement.title),
            "achievements",
        );
        distinct(
            CHEAT_GROUPS.map(group => group.title),
            "cheat sheet",
        );
    });

    it("keep the paths, codes, headers and names of a request as they are typed", () => {
        // German shows which of them belong to the words: what it changes, others may change too.
        for (const text of textsIn([COURSES, EXAMS, DOCS, AUTH_LABEL, API_PLACEMENT_QUIZ])) {
            const words = TECHNICAL.flatMap(pattern => text.en.match(pattern) ?? []);
            for (const word of words)
                if (holds(text.de, word)) expect(holds(read(text), word), `${word} in: ${read(text)}`).toBe(true);
        }
        for (const text of textsIn([DOCS])) {
            for (const word of DOC_WORDS)
                if (holds(text.en, word) && holds(text.de, word))
                    expect(holds(read(text), word), `${word} in: ${read(text)}`).toBe(true);
        }
    });

    it("write the numbers of a task the way a request does", () => {
        for (const task of TASKS) {
            for (const text of [task.goal, ...task.hints, ...task.objectives.map(objective => objective.label)]) {
                const shown = numbersIn(read(text));
                for (const number of numbersIn(text.en)) expect(shown, read(text)).toContain(number);
            }
        }
    });

    it("name the buttons and tabs by what stands on them", () => {
        const names = (id: string, key: TranslationKey) => {
            const level = LEVELS.find(entry => entry.id === id)!;
            const texts = textsIn(level).map(read);
            expect(
                texts.some(text => text.includes(`**${label(key)}**`)),
                `${id}: ${label(key)}`,
            ).toBe(true);
        };
        names("first-request", "editor.send");
        names("combine-filters", "editor.tab.params");
        names("accept-csv", "editor.tab.headers");
    });
});

describe("the placement quiz", () => {
    it("has no problems in any language", () => {
        expect(
            quizBankProblems(
                API_PLACEMENT_QUIZ,
                undefined,
                LANGUAGES.map(({ code }) => code),
            ),
        ).toEqual([]);
    });
});

describe.each(COURSES)("course $id", course => {
    it("has unique level ids", () => {
        const ids = course.levels.map(level => level.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    for (const level of course.levels) {
        if (level.kind === "quiz") {
            it(`quiz ${level.id}: every question has exactly one correct option`, () => {
                for (const question of level.questions) {
                    expect(question.options.filter(option => option.correct)).toHaveLength(1);
                }
            });
            continue;
        }
        it(`challenge ${level.id}: the reference solution solves it perfectly on both datasets`, () => {
            const onA = runSolution(level, "A");
            expect(onA.grade.done, "objectives on A").not.toContain(false);
            expect(onA.grade.mistakes, "mistakes on A").toBe(0);
            expect(onA.grade.complete, "complete").toBe(true);
            const onB = runSolution(level, "B");
            expect(onB.grade.done, "objectives on B").not.toContain(false);
        });
        it(`challenge ${level.id}: is not solved before anything is sent`, () => {
            const session = runSolution({ ...level, solve: () => undefined }, "A");
            expect(session.grade.solved).toBe(false);
        });
    }
});

describe.each(Object.values(EXAMS))("exam $course", exam => {
    it("has five slots with two variants each, worth 100 points per paper", () => {
        const slots = new Map<number, number>();
        for (const task of exam.pool) slots.set(task.slot, (slots.get(task.slot) ?? 0) + 1);
        expect([...slots.keys()].sort()).toEqual([1, 2, 3, 4, 5]);
        expect([...slots.values()].every(count => count === 2)).toBe(true);
        const bySlot = new Map(exam.pool.map(task => [task.slot, task.points]));
        expect([...bySlot.values()].reduce((sum, points) => sum + points, 0)).toBe(100);
        expect(new Set(exam.pool.map(task => task.id)).size).toBe(exam.pool.length);
    });

    for (const task of exam.pool) {
        it(`task ${task.id}: the reference solution solves it perfectly on both datasets`, () => {
            const onA = runSolution(task, "A");
            expect(onA.grade.done).not.toContain(false);
            expect(onA.grade.mistakes).toBe(0);
            expect(onA.grade.complete).toBe(true);
            expect(runSolution(task, "B").grade.done).not.toContain(false);
        });
        it(`task ${task.id}: is not solved by doing nothing`, () => {
            expect(runSolution({ ...task, solve: () => undefined }, "A").grade.solved).toBe(false);
        });
    }
});
