import { describe, expect, it } from "vitest";

import { CHALLENGES, isCorrectAnswer } from "~/components/minigames/BranchMaster";
import { COMMIT_CHALLENGES, evaluateCommitMessage } from "~/components/minigames/CommitChampion";

describe("Commit Champion grading", () => {
    it.each(COMMIT_CHALLENGES.flatMap(c => c.goodExamples.map(example => [example, c] as const)))(
        "gives full marks to its own model answer %j",
        (example, challenge) => {
            expect(evaluateCommitMessage(example, challenge)).toEqual({ isGood: true, points: 15 });
        },
    );

    it.each(COMMIT_CHALLENGES.flatMap(c => c.badExamples.map(example => [example, c] as const)))(
        "rejects the listed bad message %j",
        (example, challenge) => {
            expect(evaluateCommitMessage(example, challenge).points).toBe(0);
        },
    );

    it("does not reject a specific message just because it mentions a bad example's word", () => {
        const css = COMMIT_CHALLENGES.find(c => c.badExamples.includes("css"))!;
        expect(evaluateCommitMessage("Remove the unused .btn-old CSS class", css).isGood).toBe(true);
    });

    it("accepts a subject of exactly 72 characters, the most the field allows", () => {
        const challenge = COMMIT_CHALLENGES[0]!;
        const message = "Fix typo in README " + "x".repeat(72 - "Fix typo in README ".length);
        expect(message).toHaveLength(72);
        expect(evaluateCommitMessage(message, challenge).isGood).toBe(true);
    });

    it("ignores doubled spaces instead of matching everything", () => {
        const challenge = COMMIT_CHALLENGES[0]!;
        expect(evaluateCommitMessage("asdf  qwer zxcv", challenge).points).toBe(8);
    });
});

describe("Branch Master grading", () => {
    it("offers every accepted answer among its options", () => {
        for (const challenge of CHALLENGES) {
            expect(challenge.options).toContain(challenge.correctAnswer);
            for (const alt of challenge.alsoCorrect ?? []) expect(challenge.options).toContain(alt);
        }
    });

    it("accepts the long form of a flag as well as the short one", () => {
        const remote = CHALLENGES.find(c => c.correctAnswer === "git branch -r")!;
        expect(isCorrectAnswer(remote, "git branch --remote")).toBe(true);
        const del = CHALLENGES.find(c => c.correctAnswer === "git branch -d old-feature")!;
        expect(isCorrectAnswer(del, "git branch --delete old-feature")).toBe(true);
        const upstream = CHALLENGES.find(c => c.correctAnswer === "git branch --set-upstream-to=origin/main")!;
        expect(isCorrectAnswer(upstream, "git branch -u origin/main")).toBe(true);
    });

    it("still marks a wrong option wrong", () => {
        const force = CHALLENGES.find(c => c.correctAnswer === "git branch -D unmerged-branch")!;
        expect(isCorrectAnswer(force, "git branch -d unmerged-branch")).toBe(false);
        expect(isCorrectAnswer(force, null)).toBe(false);
    });
});
