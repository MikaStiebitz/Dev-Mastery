import { describe, expect, it } from "vitest";

import { ALL_LEVELS } from "~/content";
import { looksLikeKeywordList, normalize, ruleMet } from "~/lib/rubric";

import type { RubricCorpus } from "./rubric/corpus";
import { es } from "./rubric/es";
import { fa } from "./rubric/fa";
import { grade, rewrite } from "./rubric/grade";
import { hi } from "./rubric/hi";
import { ptBR } from "./rubric/pt-BR";
import { tr } from "./rubric/tr";

/**
 * A learner may answer in any language of the app, whatever language the page is in. English and German
 * answers are in `rubric.attack.test.ts`; these are the other five, with the same demands.
 */

const REWRITES = ALL_LEVELS.filter(({ level }) => level.kind === "exercise" && level.exercise.kind === "rewrite").map(
    ({ level }) => level.id,
);

const CORPORA: Record<string, RubricCorpus> = { es, "pt-BR": ptBR, tr, fa, hi };

/** The same answer from a keyboard, or a hand in a hurry, that leaves something out or writes it another way. */
const plainLatin = (text: string) =>
    text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/ı/g, "i");
const TYPED: Record<string, readonly ((text: string) => string)[]> = {
    es: [plainLatin],
    "pt-BR": [plainLatin],
    tr: [plainLatin, text => text.toLocaleUpperCase("tr")],
    fa: [
        text => text.replace(/\u200c/g, " "),
        text => text.replace(/\u200c/g, ""),
        text => text.replace(/ی/g, "ي").replace(/ک/g, "ك"),
    ],
    hi: [text => text.normalize("NFD").replace(/\u093c/g, "")],
};

/** What a learner pastes below a prompt is English, whatever language the prompt is in. */
const PASTED = `Traceback (most recent call last):
  File "report.py", line 14, in load_sales
KeyError: 'date'

def load_sales(path):
    with open(path) as file:
        df = pd.read_csv(file)
    for row in df.itertuples():
        if row is None:
            continue
    return df.groupby("date").sum()`;

describe.each(Object.entries(CORPORA))("answers in %s", (language, corpus) => {
    it("covers every rewrite exercise", () => {
        expect(Object.keys(corpus).sort()).toEqual([...REWRITES].sort());
        for (const [id, answers] of Object.entries(corpus)) {
            expect(answers.good.length, id).toBeGreaterThanOrEqual(3);
            expect(answers.lazy.length, id).toBeGreaterThanOrEqual(1);
            expect(answers.piles.length, id).toBeGreaterThanOrEqual(1);
        }
    });

    it("reads a bug report with English code and a traceback below it", () => {
        for (const text of corpus["rewrite-bug-report"]!.good) {
            expect(grade("rewrite-bug-report", `${text}\n${PASTED}`).missing, text).toEqual([]);
        }
    });

    describe.each(Object.entries(corpus))("%s", (id, answers) => {
        it("good rewrites meet every check", () => {
            for (const text of answers.good) {
                const result = grade(id, text);
                expect(result.missing, text).toEqual([]);
                expect(result.passed, text).toBe(true);
                expect(looksLikeKeywordList(text), text).toBe(false);
            }
        });

        it("good rewrites pass without accents, half-spaces or dots, too", () => {
            for (const typed of TYPED[language]!) {
                for (const text of answers.good.map(typed)) expect(grade(id, text).missing, text).toEqual([]);
            }
        });

        it("the weak prompt fails and meets at most half the checks", () => {
            const result = grade(id, answers.weak);
            expect(result.passed).toBe(false);
            expect(result.met.length, result.met.join(", ")).toBeLessThanOrEqual(
                Math.floor(rewrite(id).checks.length / 2),
            );
        });

        it("lazy rewrites do not pass", () => {
            for (const text of answers.lazy) {
                const result = grade(id, text);
                expect(result.passed, `${text}\nmet: ${result.met.join(", ")}`).toBe(false);
            }
        });

        it("keyword piles do not pass", () => {
            for (const text of answers.piles) {
                expect(grade(id, text).passed, text).toBe(false);
                expect(looksLikeKeywordList(text), text).toBe(true);
            }
        });

        it("a check needs the statement, not a word that looks like it", () => {
            for (const [check, met, text] of answers.says) {
                expect(grade(id, text).met.includes(check), `${check}: ${text}`).toBe(met);
            }
        });
    });
});

describe("the folded text", () => {
    it("is the same for every way of typing a word", () => {
        expect(normalize("Você, ¿cuál?, AÑADIR")).toBe("voce, ¿cual?, anadir");
        expect(normalize("İSTANBUL ışık ÇÖZÜM")).toBe("istanbul isik cozum");
        // Arabic and Persian keyboards, half-space, short vowels
        expect(normalize("گزارشي كه می‌خواهم، حتماً")).toBe(normalize("گزارشی که میخواهم، حتما"));
        expect(normalize("हिन्दी में पाँच फ़ाइलें।")).toBe(normalize("हिंदी में पांच फाइलें."));
        expect(normalize("۳۰۰ ٣٠٠ ३००")).toBe("300 300 300");
    });

    it("counts a number in the learner's own digits", () => {
        const length = (text: string) => grade("rewrite-summary", text).met.includes("length");
        expect(length("حداکثر ۵ مورد بنویس.")).toBe(true);
        expect(length("अधिकतम ५ बिंदु लिखो।")).toBe(true);
        expect(length("چند مورد کوتاه بنویس.")).toBe(false);
    });

    it("knows where a word ends in every alphabet", () => {
        const says = (pattern: string, text: string) => ruleMet({ kind: "regex", pattern }, text);
        expect(says("\\bکد\\b", "این کد را ببین")).toBe(true);
        expect(says("\\bکد\\b", "کدام فایل؟")).toBe(false);
        expect(says("\\bन\\b", "टेस्ट न हटाओ")).toBe(true);
        expect(says("\\bन\\b", "नया टेस्ट")).toBe(false);
        expect(says("\\bनियम\\w*", "नियमों के साथ")).toBe(true);
    });

    it("needs the things a rule counts to be different ones", () => {
        const rule = { kind: "matches", patterns: ["\\bcausa\\b", "\\barchivos?\\b"], min: 2 } as const;
        expect(ruleMet(rule, "la causa y los archivos")).toBe(true);
        expect(ruleMet(rule, "la causa, la causa")).toBe(false);
    });
});
