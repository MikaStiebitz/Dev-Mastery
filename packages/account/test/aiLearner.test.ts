import { describe, expect, it } from "vitest";

import { describeLearner, levelIdFromPath, struggle, type AiLearnerSource } from "../src/aiLearner";

const level = (id: string, title: string) => ({ id, title, href: `/sql/levels/${id}/` });

function source(results: Record<string, { stars?: number; mistakes?: number; hinted?: boolean }>): AiLearnerSource {
    return {
        outline: () => [
            { title: "Basics", tier: "beginner", levels: [level("select-all", "Select all"), level("where", "Where")] },
            {
                title: "Joins",
                tier: "advanced",
                levels: [
                    level("inner-join", "Inner join"),
                    level("left-join", "Left join"),
                    level("self-join", "Self join"),
                ],
            },
        ],
        results: () => results,
        levelAt: path => levelIdFromPath(path),
    };
}

describe("what the tutor learns about the learner", () => {
    it("says where in the app a level is", () => {
        const { location } = describeLearner(source({ "select-all": { stars: 3 } }), "/sql/levels/left-join/");
        expect(location).toBe(
            "Course “Joins” (advanced), level 2 of 3: “Left join”. Not done yet. The level before it was “Inner join”.",
        );
        expect(describeLearner(source({}), "/sql/").location).toBe("");
    });

    it("lists hard levels and the next open ones as links, with counts per course", () => {
        const { progress } = describeLearner(
            source({
                "select-all": { stars: 3 },
                where: { stars: 1, mistakes: 6, hinted: true },
                "inner-join": { stars: 3 },
            }),
            "/sql/levels/inner-join/",
        );
        expect(progress).toContain("Levels done in this app: 3 of 5.");
        expect(progress).toContain("- [Where](/sql/levels/where/): 1 star, 6 errors, opened the hints");
        expect(progress).not.toContain("[Select all]");
        expect(progress).toContain("Next open levels:\n- [Left join](/sql/levels/left-join/)");
        expect(progress).toContain("- Joins (advanced): 1 of 3 done");
    });

    it("suggests the very first level to a newcomer", () => {
        const { progress } = describeLearner(source({}), "/sql/");
        expect(progress).toContain("Levels done in this app: 0 of 5.");
        expect(progress).toContain("- [Select all](/sql/levels/select-all/)");
    });

    it("rates a clean run as no struggle", () => {
        expect(struggle({ stars: 3 })).toBe(0);
        expect(struggle({ stars: 1, mistakes: 4 })).toBeGreaterThan(struggle({ stars: 2 }));
    });

    it("stays quiet when the app's data cannot be read", () => {
        const broken: AiLearnerSource = {
            outline: () => {
                throw new Error("nope");
            },
            results: () => ({}),
            levelAt: () => null,
        };
        expect(describeLearner(broken, "/")).toEqual({ location: "", progress: "" });
    });
});
