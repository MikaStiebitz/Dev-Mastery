import type { CourseConfig, MasteryApp, Tier } from "./defineApp";
import { localize, type Localized } from "./registry";

/**
 * The placement quiz: an optional one-minute test on the first-visit question, for learners who would
 * rather show what they know than guess their level.
 *
 * Each app brings a small bank of real questions (one right answer each). The quiz samples a few per
 * tier, easiest first, so a minute covers the whole app in spot checks. The result says which topics
 * the learner already knows, which they do not, and where to start: a tier counts as known when most of
 * its questions were answered right, and the start is the first tier that is not.
 *
 * Pure functions only; `ui/PlacementQuiz.tsx` runs it with a timer.
 */

export interface QuizQuestion {
    /** Unique in the bank, a lowercase slug. */
    id: string;
    tier: Tier;
    /** The app's course it belongs to, when a tier has several (Math, Frontend). */
    course?: string;
    /** What the question checks, two or three words: listed under "you know" or "to learn". */
    topic: Localized;
    prompt: Localized;
    /** A command, query or snippet shown under the prompt, as written (not translated). */
    code?: string;
    /** Two to four choices. Keep them short: a minute is about seven seconds a question. */
    options: readonly Localized[];
    /** Index of the one right option. */
    answer: number;
}

/** How many questions per tier one run asks. */
export const QUIZ_PER_TIER: Readonly<Record<Tier, number>> = { beginner: 3, advanced: 3, pro: 2 };

/** The time limit for one run. */
export const QUIZ_SECONDS = 60;

/** The least share of a tier's questions answered right for the tier to count as known. */
export const QUIZ_PASS_SHARE = 0.6;

/** One asked question, with its options in the order shown (shuffled, so position gives nothing away). */
export interface QuizItem {
    question: QuizQuestion;
    /** `order[i]` is the index in `question.options` of the option shown at position i. */
    order: readonly number[];
}

/** Per item: the index in `question.options` the learner picked, or null for "don't know" / time up. */
export type QuizAnswers = readonly (number | null | undefined)[];

export interface QuizOutcome {
    question: QuizQuestion;
    /** What they picked, as an index in `question.options`; null when skipped or out of time. */
    picked: number | null;
    correct: boolean;
}

export interface QuizResult {
    outcomes: readonly QuizOutcome[];
    correct: number;
    total: number;
    /** The tier to start in: the first one whose questions were not mostly right. */
    tier: Tier;
    /** Tiers whose questions were mostly right. */
    knownTiers: readonly Tier[];
}

type Random = () => number;

// The tiers in order. A copy of `TIERS`, so this module imports only types from defineApp (which imports it).
const TIERS: readonly Tier[] = ["beginner", "advanced", "pro"];

function shuffled<T>(items: readonly T[], random: Random): T[] {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(random() * (index + 1));
        [copy[index], copy[swap]] = [copy[swap]!, copy[index]!];
    }
    return copy;
}

/** The key that makes two questions "the same topic", so one run does not ask twice about it. */
const topicKey = (question: QuizQuestion) => question.topic.en.toLowerCase();

/**
 * One run's questions: up to `perTier` of each tier, easiest tier first, preferring different topics
 * (and different courses, where a tier has several). Tiers without questions are left out.
 */
export function sampleQuiz(
    bank: readonly QuizQuestion[],
    random: Random = Math.random,
    perTier: Readonly<Record<Tier, number>> = QUIZ_PER_TIER,
): QuizItem[] {
    const items: QuizItem[] = [];
    for (const tier of TIERS) {
        const pool = shuffled(
            bank.filter(question => question.tier === tier),
            random,
        );
        const picked: QuizQuestion[] = [];
        const topics = new Set<string>();
        const courses = new Set<string>();
        // First pass: a new topic and a new course; second: a new topic; third: anything left.
        const passes: ((question: QuizQuestion) => boolean)[] = [
            question => !topics.has(topicKey(question)) && !(question.course && courses.has(question.course)),
            question => !topics.has(topicKey(question)),
            () => true,
        ];
        for (const accepts of passes) {
            for (const question of pool) {
                if (picked.length >= perTier[tier]) break;
                if (picked.includes(question) || !accepts(question)) continue;
                picked.push(question);
                topics.add(topicKey(question));
                if (question.course) courses.add(question.course);
            }
        }
        for (const question of picked) {
            items.push({
                question,
                order: shuffled(
                    question.options.map((_, index) => index),
                    random,
                ),
            });
        }
    }
    return items;
}

/** Scores a run. Unanswered questions (time ran out) count as not known. */
export function scoreQuiz(items: readonly QuizItem[], answers: QuizAnswers): QuizResult {
    const outcomes: QuizOutcome[] = items.map((item, index) => {
        const picked = answers[index] ?? null;
        return { question: item.question, picked, correct: picked === item.question.answer };
    });

    const knownTiers: Tier[] = [];
    for (const tier of TIERS) {
        const ofTier = outcomes.filter(outcome => outcome.question.tier === tier);
        if (ofTier.length === 0) continue;
        const right = ofTier.filter(outcome => outcome.correct).length;
        if (right / ofTier.length >= QUIZ_PASS_SHARE) knownTiers.push(tier);
    }

    // The start is the first asked tier that is not known; with every tier known, the last one.
    const asked = TIERS.filter(tier => outcomes.some(outcome => outcome.question.tier === tier));
    const tier = asked.find(candidate => !knownTiers.includes(candidate)) ?? asked[asked.length - 1] ?? "beginner";

    return {
        outcomes,
        correct: outcomes.filter(outcome => outcome.correct).length,
        total: outcomes.length,
        tier,
        knownTiers,
    };
}

/** Topics answered right and topics to learn, each once, in the order they were asked. */
export function quizTopics(result: QuizResult): { known: Localized[]; missed: Localized[] } {
    const known = new Map<string, Localized>();
    const missed = new Map<string, Localized>();
    for (const { question, correct } of result.outcomes) {
        const key = topicKey(question);
        if (correct) known.set(key, question.topic);
        else missed.set(key, question.topic);
    }
    // A topic missed once is still to learn, even if another question on it went right.
    for (const key of missed.keys()) known.delete(key);
    return { known: [...known.values()], missed: [...missed.values()] };
}

/**
 * The course a quiz result starts in. Within the recommended tier, the first course the learner did
 * not show they know: one with a missed question, or one the run did not ask about. Apps with one
 * course per tier simply get that course.
 */
export function quizStartCourse(app: MasteryApp, result: QuizResult): CourseConfig {
    const courses = app.coursesOfTier(result.tier);
    const courseOf = (question: QuizQuestion) => question.course ?? courses[0]?.id;
    for (const course of courses) {
        const asked = result.outcomes.filter(outcome => courseOf(outcome.question) === course.id);
        if (asked.length === 0 || asked.some(outcome => !outcome.correct)) return course;
    }
    return courses[0] ?? app.courses[0]!;
}

const SLUG = /^[a-z][a-z0-9-]{0,47}$/;

/**
 * Every rule a bank must follow, as a list of problems (empty when it is fine). `defineApp` throws on
 * them; Git and SQL Mastery, which keep their own placement screens, check their banks in a test.
 *
 * Pass the app's languages to check the translations too: two options that differ in English can still
 * read the same in another language. Only a test can do that, because the catalogs have to be loaded
 * (`loadCatalogs`), and at runtime they arrive after the config.
 */
export function quizBankProblems(
    bank: readonly QuizQuestion[],
    courseTier?: (courseId: string) => Tier | undefined,
    languages: readonly string[] = ["en", "de"],
): string[] {
    const problems: string[] = [];
    const ids = new Set<string>();
    for (const question of bank) {
        const name = `quiz question "${question.id}"`;
        if (!SLUG.test(question.id)) problems.push(`${name}: the id must be a lowercase slug`);
        if (ids.has(question.id)) problems.push(`${name} is used twice`);
        ids.add(question.id);
        if (!TIERS.includes(question.tier)) problems.push(`${name}: unknown tier "${question.tier}"`);
        if (question.options.length < 2 || question.options.length > 4)
            problems.push(`${name}: needs two to four options`);
        if (!Number.isInteger(question.answer) || question.answer < 0 || question.answer >= question.options.length) {
            problems.push(`${name}: the answer index is out of range`);
        }
        for (const text of [question.prompt, question.topic, ...question.options]) {
            if (!text.en.trim() || !text.de.trim()) problems.push(`${name}: a text is missing in English or German`);
        }
        for (const language of languages) {
            const labels = question.options.map(option =>
                localize(option, language).trim().toLocaleLowerCase(language),
            );
            if (new Set(labels).size !== labels.length) {
                problems.push(`${name}: two options read the same (${language})`);
            }
        }
        if (question.course !== undefined && courseTier) {
            const tier = courseTier(question.course);
            if (!tier) problems.push(`${name}: unknown course "${question.course}"`);
            else if (tier !== question.tier)
                problems.push(`${name}: course "${question.course}" is ${tier}, not ${question.tier}`);
        }
    }
    for (const tier of TIERS) {
        const count = bank.filter(question => question.tier === tier).length;
        if (count > 0 && count < QUIZ_PER_TIER[tier]) {
            problems.push(`the quiz needs at least ${QUIZ_PER_TIER[tier]} ${tier} questions, has ${count}`);
        }
    }
    return problems;
}
