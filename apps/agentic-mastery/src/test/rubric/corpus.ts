/**
 * What learners write in one language: the answers `rubric.languages.test.ts` sends through the grader.
 * Each file here plays the learner in the language of its name.
 */
export interface RubricAnswers {
    /** The weak prompt as a learner of this language would write it. */
    weak: string;
    /** Honest rewrites in different words and layouts, the model answer first. Every check must be met. */
    good: readonly string[];
    /** A little better than the weak prompt; most of what the level teaches is still missing. */
    lazy: readonly string[];
    /** Rubric words with no sentence around them. */
    piles: readonly string[];
    /** One check each: does this sentence say it? */
    says: readonly (readonly [check: string, met: boolean, text: string])[];
}

export type RubricCorpus = Readonly<Record<string, RubricAnswers>>;
