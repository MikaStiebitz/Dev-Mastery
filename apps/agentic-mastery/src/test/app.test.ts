// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import { SHARE_UI_KEYS } from "@mastery/ui/share/adapter";
import { SHARE_COLOR_TOKENS, hexToRgb, oklchToRgb, readOklchToken } from "@mastery/ui/share/palette";
import { describe, expect, it } from "vitest";

import { agenticApp } from "~/app.config";
import { drawExam, scoreExam } from "~/components/exam/ExamPage";
import { ALL_LEVELS, COURSES, EXAM_PASS_PERCENT, EXAM_QUESTIONS } from "~/content";
import { validateMcpJson, validateSkillMd } from "~/lib/builders";
import { gradeRewrite, normalize } from "~/lib/rubric";
import { shuffled } from "~/lib/exercises";
import { buildCertificateCard, buildProgressCard } from "~/lib/share/buildCards";
import { heroOf, shareText } from "~/lib/share/kinds";
import { SHARE_COLORS } from "~/lib/share/palette";
import { de } from "~/translations/de";
import { en } from "~/translations/en";

const css = readFileSync(path.resolve(__dirname, "../styles/theme.css"), "utf8");
const NOW = "2026-12-07T10:00:00.000Z";

describe("the app config", () => {
    it("is built from the content: same courses, same level ids in the same order", () => {
        expect(agenticApp.courses.map(course => course.id)).toEqual(COURSES.map(course => course.id));
        expect(agenticApp.levels.map(entry => entry.level.id)).toEqual(ALL_LEVELS.map(entry => entry.level.id));
    });

    it("has an exam for every course, with the pass mark the exam screen shows", () => {
        for (const course of COURSES) {
            const exam = agenticApp.exams?.find(entry => entry.course === course.id);
            expect(exam?.passPercent, course.id).toBe(EXAM_PASS_PERCENT);
        }
    });

    it("has a placement question and achievements in both languages", () => {
        expect(agenticApp.placement?.questions.length).toBeGreaterThanOrEqual(3);
        for (const achievement of agenticApp.achievements ?? []) {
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

describe("the rubric", () => {
    const exercise = {
        checks: [
            {
                id: "a",
                label: { en: "a", de: "a" },
                hint: { en: "a", de: "a" },
                rule: { kind: "any", terms: ["beispiel", "example"] },
            },
            { id: "b", label: { en: "b", de: "b" }, hint: { en: "b", de: "b" }, rule: { kind: "minWords", count: 5 } },
            {
                id: "c",
                label: { en: "c", de: "c" },
                hint: { en: "c", de: "c" },
                rule: { kind: "not", rule: { kind: "any", terms: ["bitte bitte"] } },
            },
        ],
    } as const;

    it("folds case, accents and ß", () => {
        expect(normalize("Größe ÄÖÜ Café")).toBe("grosse aou cafe");
    });

    it("counts met checks and needs all of them unless passAt is lower", () => {
        const all = gradeRewrite(exercise, "Gib mir ein BEISPIEL für diesen Fall hier");
        expect(all.passed).toBe(true);
        const some = gradeRewrite(exercise, "example");
        expect(some.met).toBe(2);
        expect(some.passed).toBe(false);
        expect(gradeRewrite({ ...exercise, passAt: 2 }, "an example for you and me").passed).toBe(true);
        // Enough checks, but no sentence around the keyword: that is a keyword list, not a prompt.
        const bare = gradeRewrite({ ...exercise, passAt: 2 }, "example");
        expect(bare.keywordList).toBe(true);
        expect(bare.passed).toBe(false);
    });
});

describe("the builders' validators", () => {
    const server = (body: string) => `{"mcpServers":{"docs":${body}}}`;

    it("accept a local server and a remote one", () => {
        expect(validateMcpJson(server('{"command":"npx","args":["-y","some-server"]}')).ok).toBe(true);
        expect(
            validateMcpJson(
                server('{"url":"https://mcp.example.com/mcp","headers":{"Authorization":"Bearer ${TOKEN}"}}'),
            ).ok,
        ).toBe(true);
    });

    it("reject broken JSON, a missing mcpServers key, both transports, a command with spaces and plain http", () => {
        for (const text of [
            "{ not json",
            '{"servers":{}}',
            server('{"command":"npx","url":"https://x.example.com"}'),
            server('{"command":"npx -y some-server"}'),
            server('{"url":"http://mcp.example.com/mcp"}'),
        ]) {
            expect(validateMcpJson(text).ok, text).toBe(false);
        }
    });

    it("reject secrets written into the file, and a whole-disk filesystem server", () => {
        expect(validateMcpJson(server('{"command":"npx","env":{"API_KEY":"abc123"}}')).issues.map(i => i.id)).toContain(
            "secret-literal",
        );
        expect(validateMcpJson(server('{"command":"npx","args":["-y","fs","/"]}')).issues.map(i => i.id)).toContain(
            "broad-path",
        );
    });

    const skill = (front: string, body = "Review the diff and list risks, one bullet each.") =>
        `---\n${front}\n---\n\n${body}\n`;

    it("accept a well-formed SKILL.md", () => {
        expect(
            validateSkillMd(
                skill("name: review-diff\ndescription: Reviews a diff for risks. Use when the user asks for a review."),
            ).ok,
        ).toBe(true);
    });

    it("reject missing frontmatter, bad names, reserved words, a missing description and an empty body", () => {
        const good = "description: Reviews a diff. Use when the user asks for a review.";
        const ids = (text: string) => validateSkillMd(text).issues.map(issue => issue.id);
        expect(ids("# just markdown")).toContain("frontmatter");
        expect(ids(skill(`name: Review Diff\n${good}`))).toContain("name-format");
        expect(ids(skill(`name: claude-helper\n${good}`))).toContain("name-reserved");
        expect(ids(skill("name: review-diff"))).toContain("description-missing");
        expect(ids(skill(`name: review-diff\n${good}`, ""))).toContain("body-empty");
    });
});

describe("shuffling", () => {
    it("is deterministic per seed and never returns the identity", () => {
        const items = ["a", "b", "c", "d", "e"];
        expect(shuffled(items, "s")).toEqual(shuffled(items, "s"));
        for (const seed of ["1", "2", "3", "4", "5", "6", "7", "8"]) expect(shuffled(items, seed)).not.toEqual(items);
    });
});
