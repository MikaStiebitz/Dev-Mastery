// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import { SHARE_UI_KEYS } from "@mastery/ui/share/adapter";
import { SHARE_COLOR_TOKENS, hexToRgb, oklchToRgb, readOklchToken } from "@mastery/ui/share/palette";
import { describe, expect, it } from "vitest";

import { networkApp } from "~/app.config";
import { drawExam, scoreExam } from "~/components/exam/ExamPage";
import { ALL_LEVELS, COURSES, EXAM_PASS_PERCENT, EXAM_QUESTIONS } from "~/content";
import { binaryAnswer, binaryCorrect, binaryRounds, fillCorrect, prefixFor, shuffled, subnetAnswer, subnetFieldCorrect, subnetRounds } from "~/lib/exercises";
import { buildCertificateCard, buildProgressCard } from "~/lib/share/buildCards";
import { heroOf, shareText } from "~/lib/share/kinds";
import { SHARE_COLORS } from "~/lib/share/palette";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

const css = readFileSync(path.resolve(__dirname, "../styles/theme.css"), "utf8");
const NOW = "2026-12-07T10:00:00.000Z";

describe("the app config", () => {
    it("is built from the content: same courses, same level ids in the same order", () => {
        expect(networkApp.courses.map(course => course.id)).toEqual(COURSES.map(course => course.id));
        expect(networkApp.levels.map(entry => entry.level.id)).toEqual(ALL_LEVELS.map(entry => entry.level.id));
    });

    it("has an exam for every course, with the pass mark the exam screen shows", () => {
        for (const course of COURSES) {
            const exam = networkApp.exams?.find(entry => entry.course === course.id);
            expect(exam?.passPercent, course.id).toBe(EXAM_PASS_PERCENT);
        }
    });

    it("has a placement question and achievements in both languages", () => {
        expect(networkApp.placement?.questions.length).toBeGreaterThanOrEqual(3);
        for (const achievement of networkApp.achievements ?? []) {
            expect(achievement.title.de.length, achievement.id).toBeGreaterThan(0);
            expect(achievement.description.de.length, achievement.id).toBeGreaterThan(0);
        }
    });
});

describe("translations", () => {
    it("have the same keys and the same placeholders in German and English", () => {
        const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
        expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
        for (const key of Object.keys(en) as (keyof typeof en)[]) {
            expect(placeholders(de[key]), key).toEqual(placeholders(en[key]));
            expect(de[key].trim().length, key).toBeGreaterThan(0);
        }
    });

    it("have every key the share dialog reads, and every format hint", () => {
        for (const dictionary of [en, de] as Record<string, string>[]) {
            for (const key of SHARE_UI_KEYS) expect(dictionary[key], key).toBeTruthy();
            for (const format of ["landscape", "square", "story"]) {
                expect(dictionary[`share.format.${format}`]).toBeTruthy();
                expect(dictionary[`share.format.hint.${format}`]).toBeTruthy();
            }
        }
    });
});

describe("share card palette", () => {
    for (const [key, token] of Object.entries(SHARE_COLOR_TOKENS)) {
        it(`${key} matches --color-${token} in theme.css`, () => {
            const expected = oklchToRgb(readOklchToken(css, token));
            const actual = hexToRgb(SHARE_COLORS[key as keyof typeof SHARE_COLORS]);
            actual.forEach((channel, i) => expect(Math.abs(channel - expected[i]!)).toBeLessThanOrEqual(1));
        });
    }

    it("matches the browser theme colour and the manifest", () => {
        const manifest = readFileSync(path.resolve(__dirname, "../app/manifest.ts"), "utf8");
        const layout = readFileSync(path.resolve(__dirname, "../app/layout.tsx"), "utf8");
        expect(layout).toContain(`themeColor: "${SHARE_COLORS.void}"`);
        expect(manifest).toContain(`theme_color: "${SHARE_COLORS.void}"`);
    });
});

describe("share cards", () => {
    const t = (key: string) => (en as Record<string, string>)[key] ?? key;
    const pick = (text: { en: string }) => text.en;
    const done = (ids: string[]) => ({
        version: 1 as const,
        levels: Object.fromEntries(ids.map(id => [id, { stars: 3 as const, at: NOW }])),
    });

    it("the progress card counts levels and stars across the courses", () => {
        const ids = COURSES[0]!.levels.slice(0, 4).map(level => level.id);
        const card = buildProgressCard(done(ids), pick);
        expect(card.levelsDone).toBe(4);
        expect(card.stars).toBe(12);
        expect(card.stations).toHaveLength(COURSES.length);
        expect(card.current).toBe(0);
        const hero = heroOf(card, { t, language: "en" });
        for (const text of [
            hero.kicker,
            hero.title,
            ...(hero.stats ?? []).map(stat => stat.label),
            shareText(card, t, "en"),
        ]) {
            expect(text).not.toMatch(/\{\w+\}|^share\./);
        }
    });

    it("a certificate card exists only for a finished and passed course", () => {
        const beginner = COURSES[0]!;
        const ids = beginner.levels.map(level => level.id);
        expect(buildCertificateCard(done(ids), beginner.id, "Ada", pick)).toBeNull();
        const passed = { ...done(ids), exams: { [beginner.id]: { percent: 90, at: NOW } } };
        const card = buildCertificateCard(passed, beginner.id, "Ada", pick)!;
        expect(card.examPercent).toBe(90);
        expect(card.levelsTotal).toBe(beginner.levels.length);
        const hero = heroOf(card, { t, language: "en" });
        expect(hero.subtitle).toBe("Ada");
        expect(shareText(card, t, "en")).toContain("90");
        expect(shareText(card, t, "en")).not.toMatch(/\{\w+\}/);
        expect(shareText(card, t, "fa")).toContain("۹۰");
    });
});

describe("the exam", () => {
    it("draws a different set each attempt from a pool larger than the exam", () => {
        for (const course of COURSES) {
            const first = drawExam(course.exam, "a").map(question => question.id);
            const second = drawExam(course.exam, "b").map(question => question.id);
            expect(first).toHaveLength(EXAM_QUESTIONS);
            expect(new Set(first).size).toBe(EXAM_QUESTIONS);
            expect(first).not.toEqual(second);
        }
    });

    it("scores by share of right answers and passes at the pass mark", () => {
        const questions = drawExam(COURSES[0]!.exam, "x");
        const right = questions.map(question => question.choices.flatMap((choice, i) => (choice.correct ? [i] : [])));
        expect(scoreExam(questions, right).percent).toBe(100);
        expect(
            scoreExam(
                questions,
                questions.map(() => []),
            ).percent,
        ).toBe(0);
        const mostly = right.map((picked, i) => (i < 3 ? [] : picked));
        const score = scoreExam(questions, mostly);
        expect(score.right).toBe(EXAM_QUESTIONS - 3);
        expect(score.percent >= EXAM_PASS_PERCENT).toBe(true);
    });
});

describe("the drills", () => {
    it("subnet rounds are seeded, stay in range, and check every field", () => {
        const rounds = subnetRounds("seed", [24, 28], 20);
        expect(subnetRounds("seed", [24, 28], 20)).toEqual(rounds);
        for (const round of rounds) {
            expect(round.prefix).toBeGreaterThanOrEqual(24);
            expect(round.prefix).toBeLessThanOrEqual(28);
            for (const field of ["network", "broadcast", "first", "last", "hosts", "mask", "prefix", "wildcard"] as const)
                expect(subnetFieldCorrect(field, round, subnetAnswer(field, round)), field).toBe(true);
        }
        const round = rounds[0]!;
        expect(subnetFieldCorrect("prefix", round, String(round.prefix))).toBe(true);
        expect(subnetFieldCorrect("network", round, "1.2.3.4")).toBe(false);
        // A dot inside a small host count is a different number, not a thousands separator.
        expect(subnetFieldCorrect("hosts", round, subnetAnswer("hosts", round).split("").join("."))).toBe(false);
    });

    it("binary rounds accept the answer with or without spaces", () => {
        for (const round of binaryRounds("b", "mixed", 12)) {
            const answer = binaryAnswer(round);
            expect(binaryCorrect(round, answer)).toBe(true);
            expect(binaryCorrect(round, answer.replace(/\s/g, ""))).toBe(true);
        }
    });

    it("a binary drill never asks for the same octet twice", () => {
        for (let seed = 0; seed < 200; seed += 1) {
            const values = binaryRounds(String(seed), "mixed", 12).map(round => round.value);
            expect(new Set(values).size).toBe(12);
        }
    });

    it("fill answers compare by format", () => {
        expect(fillCorrect("ip", "10.0.0.1", " 10.0.0.1 ")).toBe(true);
        expect(fillCorrect("number", "8", "08")).toBe(true);
        expect(fillCorrect("text", "PATCH", "patch")).toBe(true);
        expect(fillCorrect("ip", "10.0.0.1", "10.0.0.2")).toBe(false);
        // A big whole number may be typed with thousands separators, in either language's style.
        for (const typed of ["65536", "65.536", "65,536", "65 536", "65'536"]) expect(fillCorrect("number", "65536", typed), typed).toBe(true);
        for (const typed of ["6553", "65.53", "65536x", "65.536.1", "1e3"]) expect(fillCorrect("number", "65536", typed), typed).toBe(false);
        expect(fillCorrect("number", "8", "8,0")).toBe(true);
    });

    it("picks the smallest prefix that fits the hosts", () => {
        expect(prefixFor(2)).toBe(30);
        expect(prefixFor(30)).toBe(27);
        expect(prefixFor(31)).toBe(26);
        expect(prefixFor(254)).toBe(24);
    });
});

describe("shuffling", () => {
    it("is deterministic per seed and never returns the identity", () => {
        const items = ["a", "b", "c", "d", "e"];
        expect(shuffled(items, "s")).toEqual(shuffled(items, "s"));
        for (const seed of ["1", "2", "3", "4", "5", "6", "7", "8"]) expect(shuffled(items, seed)).not.toEqual(items);
    });
});
