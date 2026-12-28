import { describe, expect, it } from "vitest";

import { LESSONS } from "~/github/lessons";
import { LessonSession } from "~/github/session";
import { ProgressManager } from "~/models/ProgressManager";
import { SOLUTIONS, type SolutionStep } from "./solutions";

function play(session: LessonSession, step: SolutionStep): string[] {
    if (typeof step === "string") return session.run(step).output;
    const path = `/${step.file}`;
    const old = session.fileSystem.getFileContents(path) ?? "";
    session.fileSystem.writeFile(path, typeof step.content === "string" ? step.content : step.content(old));
    session.afterEdit();
    return [];
}

describe("GitHub and Actions course", () => {
    it("has three free lessons first, then the Pro ones", () => {
        expect(LESSONS).toHaveLength(17);
        expect(LESSONS.map(l => l.free)).toEqual([true, true, true, ...Array<boolean>(14).fill(false)]);
        expect(Object.keys(SOLUTIONS).sort()).toEqual(LESSONS.map(l => l.id).sort());
    });

    // Progress is stored by these ids: none may be renamed or dropped.
    it("keeps every lesson id", () => {
        expect(LESSONS.map(l => l.id)).toEqual([
            "first-pull-request",
            "review-feedback",
            "first-workflow",
            "issues",
            "review-teammate",
            "protected-main",
            "merge-conflict",
            "fork",
            "red-build",
            "triggers",
            "matrix",
            "jobs",
            "cache",
            "secrets",
            "manual-run",
            "release",
            "release-files",
        ]);
    });

    for (const lesson of LESSONS) {
        it(`can be solved: ${lesson.id}`, () => {
            const session = new LessonSession(lesson, new ProgressManager());
            expect(session.status).toBe("playing");
            expect(session.goals().some(g => !g.done)).toBe(true);
            const transcript: string[] = [];
            const steps = SOLUTIONS[lesson.id]!;
            steps.forEach((step, i) => {
                const lines = play(session, step);
                if (typeof step === "string") transcript.push(`$ ${step}`, ...lines);
                // Solved by the last step, not before it.
                if (i < steps.length - 1) {
                    expect(session.status, transcript.join("\n")).not.toBe("failed");
                }
            });
            const open = session.goals().filter(g => !g.done);
            const runs = session.github.runs.map(
                r => `${r.id} ${r.event} ${r.refName} ${r.conclusion} ${r.invalid ?? ""}`,
            );
            expect(open, [...transcript, ...runs].join("\n")).toEqual([]);
            expect(session.status).toBe("solved");
        });
    }
});
